/**
 * Babel AST transformer to convert jQuery calls to vanilla JS
 */

import traverse, { NodePath } from '@babel/traverse';
import * as t from '@babel/types';
import { getVanillaEquivalent, convertSelector, convertElementCreation, isJQueryPseudoSelector } from './jquery-mappings';
import { ConversionWarning } from './types';

export class JQueryTransformer {
  private warnings: ConversionWarning[] = [];
  
  /**
   * Transform jQuery AST to vanilla JS AST
   */
  transform(ast: t.File): t.File {
    this.warnings = [];
    
    traverse(ast, {
      // Handle $(...) calls
      CallExpression: (path) => {
        this.transformJQueryCall(path);
      },
      
      // Handle $.ajax, $.each, etc.
      MemberExpression: (path) => {
        this.transformJQueryStatic(path);
      }
    });
    
    return ast;
  }
  
  /**
   * Get warnings from last transformation
   */
  getWarnings(): ConversionWarning[] {
    return this.warnings;
  }
  
  /**
   * Add a warning message
   */
  private addWarning(message: string, node: t.Node, severity: 'info' | 'warning' | 'error' = 'warning'): void {
    this.warnings.push({
      line: node.loc?.start.line,
      column: node.loc?.start.column,
      message,
      severity
    });
  }
  
  /**
   * Transform jQuery $(...) calls
   */
  private transformJQueryCall(path: NodePath<t.CallExpression>): void {
    const callee = path.node.callee;
    
    // Check if it's a $ or jQuery call
    if (!this.isJQueryIdentifier(callee)) {
      return;
    }
    
    const args = path.node.arguments;
    if (args.length === 0) {
      return;
    }
    
    const firstArg = args[0];
    
    // Handle $(selector)
    if (t.isStringLiteral(firstArg)) {
      this.transformSelectorCall(path, firstArg.value);
      return;
    }
    
    // Handle $(element)
    if (t.isIdentifier(firstArg)) {
      // Just remove the $() wrapper, as it's already a DOM element
      path.replaceWith(firstArg);
      return;
    }
    
    // Handle $(document).ready() or $(function() {})
    if (t.isFunctionExpression(firstArg) || t.isArrowFunctionExpression(firstArg)) {
      this.transformDocumentReady(path, firstArg);
      return;
    }
    
    // Handle $('<div>') - element creation
    if (t.isStringLiteral(firstArg) && firstArg.value.trim().startsWith('<')) {
      this.transformElementCreation(path, firstArg.value);
      return;
    }
  }
  
  /**
   * Transform selector-based jQuery calls
   */
  private transformSelectorCall(path: NodePath<t.CallExpression>, selector: string): void {
    // Check if this is followed by method calls
    const parent = path.parentPath;
    
    if (parent.isMemberExpression()) {
      // This is something like $('#id').method()
      const memberParent = parent.parentPath;
      
      if (memberParent.isCallExpression()) {
        // We have $('#id').method(args)
        this.transformJQueryChain(memberParent as NodePath<t.CallExpression>, selector);
      } else {
        // Just property access like $('#id').length
        this.transformSimpleSelector(path, selector, false);
      }
    } else {
      // Standalone selector
      this.transformSimpleSelector(path, selector, false);
    }
  }
  
  /**
   * Transform simple selector without method chaining
   */
  private transformSimpleSelector(
    path: NodePath<t.CallExpression>,
    selector: string,
    multiple: boolean
  ): void {
    const vanillaCode = convertSelector(selector, multiple);
    
    // Parse the vanilla code and replace
    const vanillaAst = t.callExpression(
      t.memberExpression(
        t.identifier('document'),
        t.identifier(multiple ? 'querySelectorAll' : 'querySelector')
      ),
      [t.stringLiteral(selector)]
    );
    
    path.replaceWith(vanillaAst);
  }
  
  /**
   * Transform jQuery method chains like $('#id').addClass('foo').show()
   */
  private transformJQueryChain(path: NodePath<t.CallExpression>, selector: string): void {
    const chain = this.extractMethodChain(path);
    
    if (chain.length === 0) {
      return;
    }
    
    // Generate vanilla JS statements
    const statements: t.Statement[] = [];
    
    // Create element variable
    const elemId = path.scope.generateUidIdentifier('elem');
    
    // const elem = document.querySelector(selector)
    statements.push(
      t.variableDeclaration('const', [
        t.variableDeclarator(
          elemId,
          t.callExpression(
            t.memberExpression(
              t.identifier('document'),
              t.identifier('querySelector')
            ),
            [t.stringLiteral(selector)]
          )
        )
      ])
    );
    
    // Add null check
    const chainStatements: t.Statement[] = [];
    
    // Convert each method call
    for (const method of chain) {
      const vanillaEquiv = getVanillaEquivalent(method.name, method.args);
      
      if (vanillaEquiv.needsTodo) {
        this.addWarning(
          `TODO: Manual conversion needed for .${method.name}()`,
          method.node
        );
        
        // Add TODO comment
        const comment: t.CommentLine = {
          type: 'CommentLine',
          value: ` TODO: Convert jQuery .${method.name}() to vanilla JS`
        };
        
        chainStatements.push(
          t.expressionStatement(
            t.callExpression(
              t.memberExpression(elemId, t.identifier(method.name)),
              method.args
            )
          )
        );
        
        // Add comment to the statement
        if (chainStatements.length > 0) {
          const lastStmt = chainStatements[chainStatements.length - 1];
          if (!lastStmt.leadingComments) {
            lastStmt.leadingComments = [];
          }
          lastStmt.leadingComments.push(comment);
        }
      } else {
        // Generate the vanilla equivalent
        const vanillaStmt = this.generateVanillaStatement(elemId, method.name, method.args, vanillaEquiv.code);
        if (vanillaStmt) {
          chainStatements.push(vanillaStmt);
        }
      }
    }
    
    // Wrap in if (elem) { ... }
    if (chainStatements.length > 0) {
      statements.push(
        t.ifStatement(
          elemId,
          t.blockStatement(chainStatements)
        )
      );
    }
    
    // Replace the entire chain with the statements
    const blockPath = path.findParent(p => p.isBlockStatement() || p.isProgram());
    if (blockPath) {
      path.replaceWithMultiple(statements);
    }
  }
  
  /**
   * Generate vanilla JS statement for a method
   */
  private generateVanillaStatement(
    elemId: t.Identifier,
    methodName: string,
    args: t.Expression[],
    vanillaCode: string
  ): t.Statement | null {
    // Parse the vanilla code pattern
    if (vanillaCode.startsWith('.')) {
      // It's a method call or property access
      const methodMatch = vanillaCode.match(/\.(\w+)\((.*)\)/);
      
      if (methodMatch) {
        const method = methodMatch[1];
        const argsStr = methodMatch[2];
        
        return t.expressionStatement(
          t.callExpression(
            t.memberExpression(elemId, t.identifier(method)),
            args
          )
        );
      }
      
      // It's a property assignment
      const assignMatch = vanillaCode.match(/\.(\w+)\s*=\s*(.+)/);
      if (assignMatch) {
        const prop = assignMatch[1];
        const value = args[0] || t.stringLiteral('');
        
        return t.expressionStatement(
          t.assignmentExpression(
            '=',
            t.memberExpression(elemId, t.identifier(prop)),
            value
          )
        );
      }
    }
    
    return null;
  }
  
  /**
   * Extract method chain from jQuery call
   */
  private extractMethodChain(path: NodePath<t.CallExpression>): Array<{
    name: string;
    args: t.Expression[];
    node: t.Node;
  }> {
    const chain: Array<{ name: string; args: t.Expression[]; node: t.Node }> = [];
    let currentPath: NodePath | null = path;
    
    // Walk up the chain
    while (currentPath && currentPath.isCallExpression()) {
      const callee = currentPath.node.callee;
      
      if (t.isMemberExpression(callee) && t.isIdentifier(callee.property)) {
        const methodName = callee.property.name;
        chain.unshift({
          name: methodName,
          args: currentPath.node.arguments as t.Expression[],
          node: currentPath.node
        });
        
        // Move to the parent member expression
        const memberPath = currentPath.get('callee');
        if (memberPath.isMemberExpression()) {
          currentPath = memberPath.get('object') as NodePath;
        } else {
          break;
        }
      } else {
        break;
      }
    }
    
    return chain;
  }
  
  /**
   * Transform $(document).ready() or $(function() {})
   */
  private transformDocumentReady(
    path: NodePath<t.CallExpression>,
    handler: t.FunctionExpression | t.ArrowFunctionExpression
  ): void {
    // Convert to DOMContentLoaded
    const vanillaAst = t.callExpression(
      t.memberExpression(
        t.identifier('document'),
        t.identifier('addEventListener')
      ),
      [
        t.stringLiteral('DOMContentLoaded'),
        handler
      ]
    );
    
    path.replaceWith(vanillaAst);
  }
  
  /**
   * Transform element creation like $('<div>')
   */
  private transformElementCreation(path: NodePath<t.CallExpression>, html: string): void {
    const vanillaCode = convertElementCreation(html);
    
    // For simple tags, use createElement
    const tagMatch = html.match(/^<(\w+)>$/);
    if (tagMatch) {
      const vanillaAst = t.callExpression(
        t.memberExpression(
          t.identifier('document'),
          t.identifier('createElement')
        ),
        [t.stringLiteral(tagMatch[1])]
      );
      path.replaceWith(vanillaAst);
    } else {
      // For complex HTML, add a TODO
      this.addWarning(
        'TODO: Complex HTML creation needs manual review',
        path.node
      );
    }
  }
  
  /**
   * Transform static jQuery methods like $.ajax, $.each
   */
  private transformJQueryStatic(path: NodePath<t.MemberExpression>): void {
    const object = path.node.object;
    
    if (!this.isJQueryIdentifier(object)) {
      return;
    }
    
    const property = path.node.property;
    if (!t.isIdentifier(property)) {
      return;
    }
    
    const methodName = property.name;
    
    // Handle $.each -> Array.forEach or Object.keys().forEach
    if (methodName === 'each') {
      this.addWarning(
        'TODO: $.each() needs context-specific conversion',
        path.node
      );
    }
    
    // Handle $.ajax -> fetch
    if (methodName === 'ajax' || methodName === 'get' || methodName === 'post') {
      this.addWarning(
        `TODO: $.${methodName}() should be converted to fetch API`,
        path.node
      );
    }
    
    // Handle $.extend -> Object.assign
    if (methodName === 'extend') {
      path.node.object = t.identifier('Object');
      path.node.property = t.identifier('assign');
    }
  }
  
  /**
   * Check if identifier is $ or jQuery
   */
  private isJQueryIdentifier(node: t.Node): boolean {
    return (
      t.isIdentifier(node) &&
      (node.name === '$' || node.name === 'jQuery')
    );
  }
}
