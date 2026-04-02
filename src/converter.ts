/**
 * Main converter for JavaScript files
 */

import { parse } from '@babel/parser';
import generate from '@babel/generator';
import { JQueryTransformer } from './transformer';
import { ConversionOptions, ConversionResult } from './types';

/**
 * Convert jQuery JavaScript code to vanilla JS
 */
export function convertJavaScript(
  code: string,
  options: ConversionOptions
): ConversionResult {
  try {
    // Parse JavaScript with Babel
    const ast = parse(code, {
      sourceType: 'module',
      plugins: ['jsx', 'typescript'],
      attachComment: options.preserveComments
    });
    
    // Transform jQuery to vanilla JS
    const transformer = new JQueryTransformer();
    const transformedAst = transformer.transform(ast);
    
    // Generate code from transformed AST
    const output = generate(
      transformedAst,
      {
        comments: options.preserveComments,
        compact: false,
        retainLines: false
      },
      code
    );
    
    return {
      filePath: '',
      code: output.code,
      warnings: transformer.getWarnings(),
      success: true
    };
  } catch (error) {
    return {
      filePath: '',
      code: code,
      warnings: [
        {
          message: `Failed to parse JavaScript: ${error}`,
          severity: 'error'
        }
      ],
      success: false
    };
  }
}

/**
 * Convert a JavaScript file
 */
export async function convertJavaScriptFile(
  filePath: string,
  content: string,
  options: ConversionOptions
): Promise<ConversionResult> {
  const result = convertJavaScript(content, options);
  result.filePath = filePath;
  return result;
}

/**
 * Check if code contains jQuery
 */
export function containsJQuery(code: string): boolean {
  return (
    code.includes('jQuery') ||
    code.includes('$(') ||
    code.includes('$.') ||
    /\$\s*\(/.test(code)
  );
}
