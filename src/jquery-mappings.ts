/**
 * Maps jQuery methods to their vanilla JavaScript equivalents
 */

import * as t from '@babel/types';

/**
 * Generate vanilla JS code for DOM selection
 */
export function convertSelector(selector: string, multiple: boolean = false): string {
  if (multiple) {
    return `document.querySelectorAll('${selector}')`;
  }
  return `document.querySelector('${selector}')`;
}

/**
 * Generate vanilla JS for element creation
 */
export function convertElementCreation(html: string): string {
  // Handle simple tag creation like $('<div>')
  const tagMatch = html.match(/^<(\w+)>$/);
  if (tagMatch) {
    return `document.createElement('${tagMatch[1]}')`;
  }
  
  // Handle HTML string
  return `(() => {
    const template = document.createElement('template');
    template.innerHTML = \`${html}\`.trim();
    return template.content.firstChild;
  })()`;
}

/**
 * Convert jQuery method to vanilla JS equivalent
 */
export function getVanillaEquivalent(
  methodName: string,
  args: t.Expression[]
): { code: string; needsTodo: boolean } {
  
  const methodMap: Record<string, (args: t.Expression[]) => { code: string; needsTodo: boolean }> = {
    // DOM Manipulation
    'append': (args) => ({
      code: args.length > 0 ? `.appendChild(${generateArgCode(args[0])})` : '',
      needsTodo: false
    }),
    'prepend': (args) => ({
      code: args.length > 0 ? `.insertBefore(${generateArgCode(args[0])}, elem.firstChild)` : '',
      needsTodo: false
    }),
    'remove': () => ({
      code: '.remove()',
      needsTodo: false
    }),
    'empty': () => ({
      code: '.innerHTML = \'\'',
      needsTodo: false
    }),
    'html': (args) => {
      if (args.length === 0) {
        return { code: '.innerHTML', needsTodo: false };
      }
      return { code: `.innerHTML = ${generateArgCode(args[0])}`, needsTodo: false };
    },
    'text': (args) => {
      if (args.length === 0) {
        return { code: '.textContent', needsTodo: false };
      }
      return { code: `.textContent = ${generateArgCode(args[0])}`, needsTodo: false };
    },
    'val': (args) => {
      if (args.length === 0) {
        return { code: '.value', needsTodo: false };
      }
      return { code: `.value = ${generateArgCode(args[0])}`, needsTodo: false };
    },
    
    // Attributes
    'attr': (args) => {
      if (args.length === 1) {
        return { code: `.getAttribute(${generateArgCode(args[0])})`, needsTodo: false };
      }
      return { code: `.setAttribute(${generateArgCode(args[0])}, ${generateArgCode(args[1])})`, needsTodo: false };
    },
    'removeAttr': (args) => ({
      code: `.removeAttribute(${generateArgCode(args[0])})`,
      needsTodo: false
    }),
    'prop': (args) => {
      if (args.length === 1) {
        return { code: `[${generateArgCode(args[0])}]`, needsTodo: false };
      }
      return { code: `[${generateArgCode(args[0])}] = ${generateArgCode(args[1])}`, needsTodo: false };
    },
    
    // CSS/Classes
    'addClass': (args) => ({
      code: `.classList.add(${generateArgCode(args[0])})`,
      needsTodo: false
    }),
    'removeClass': (args) => {
      if (args.length === 0) {
        return { code: '.className = \'\'', needsTodo: false };
      }
      return { code: `.classList.remove(${generateArgCode(args[0])})`, needsTodo: false };
    },
    'toggleClass': (args) => ({
      code: `.classList.toggle(${generateArgCode(args[0])})`,
      needsTodo: false
    }),
    'hasClass': (args) => ({
      code: `.classList.contains(${generateArgCode(args[0])})`,
      needsTodo: false
    }),
    'css': (args) => {
      if (args.length === 1 && t.isStringLiteral(args[0])) {
        return { code: `.style.${args[0].value}`, needsTodo: false };
      }
      if (args.length === 2) {
        return { code: `.style.${generateArgCode(args[0])} = ${generateArgCode(args[1])}`, needsTodo: false };
      }
      return { code: '', needsTodo: true };
    },
    
    // Events
    'on': (args) => ({
      code: `.addEventListener(${generateArgCode(args[0])}, ${generateArgCode(args[1])})`,
      needsTodo: false
    }),
    'off': (args) => ({
      code: `.removeEventListener(${generateArgCode(args[0])}, ${generateArgCode(args[1])})`,
      needsTodo: false
    }),
    'click': (args) => {
      if (args.length === 0) {
        return { code: '.click()', needsTodo: false };
      }
      return { code: `.addEventListener('click', ${generateArgCode(args[0])})`, needsTodo: false };
    },
    'submit': (args) => {
      if (args.length === 0) {
        return { code: '.submit()', needsTodo: false };
      }
      return { code: `.addEventListener('submit', ${generateArgCode(args[0])})`, needsTodo: false };
    },
    'change': (args) => ({
      code: `.addEventListener('change', ${generateArgCode(args[0])})`,
      needsTodo: false
    }),
    'keyup': (args) => ({
      code: `.addEventListener('keyup', ${generateArgCode(args[0])})`,
      needsTodo: false
    }),
    'keydown': (args) => ({
      code: `.addEventListener('keydown', ${generateArgCode(args[0])})`,
      needsTodo: false
    }),
    
    // Traversal
    'find': (args) => ({
      code: `.querySelectorAll(${generateArgCode(args[0])})`,
      needsTodo: false
    }),
    'parent': () => ({
      code: '.parentElement',
      needsTodo: false
    }),
    'parents': (args) => ({
      code: `.closest(${generateArgCode(args[0])})`,
      needsTodo: false
    }),
    'closest': (args) => ({
      code: `.closest(${generateArgCode(args[0])})`,
      needsTodo: false
    }),
    'children': () => ({
      code: '.children',
      needsTodo: false
    }),
    'siblings': () => ({
      code: '',
      needsTodo: true // Complex, needs custom implementation
    }),
    'next': () => ({
      code: '.nextElementSibling',
      needsTodo: false
    }),
    'prev': () => ({
      code: '.previousElementSibling',
      needsTodo: false
    }),
    
    // Effects/Display
    'show': () => ({
      code: `.style.display = ''`,
      needsTodo: false
    }),
    'hide': () => ({
      code: `.style.display = 'none'`,
      needsTodo: false
    }),
    'toggle': () => ({
      code: `.style.display = elem.style.display === 'none' ? '' : 'none'`,
      needsTodo: false
    }),
    'fadeIn': () => ({
      code: '',
      needsTodo: true // Requires animation implementation
    }),
    'fadeOut': () => ({
      code: '',
      needsTodo: true
    }),
    'slideDown': () => ({
      code: '',
      needsTodo: true
    }),
    'slideUp': () => ({
      code: '',
      needsTodo: true
    }),
    
    // AJAX
    'ajax': () => ({
      code: '',
      needsTodo: true // Complex, needs fetch API implementation
    }),
    'get': () => ({
      code: '',
      needsTodo: true
    }),
    'post': () => ({
      code: '',
      needsTodo: true
    }),
    'load': () => ({
      code: '',
      needsTodo: true
    }),
    
    // Utilities
    'each': (args) => ({
      code: `.forEach(${generateArgCode(args[0])})`,
      needsTodo: false
    }),
    'map': (args) => ({
      code: `.map(${generateArgCode(args[0])})`,
      needsTodo: false
    }),
    'filter': (args) => ({
      code: `.filter(${generateArgCode(args[0])})`,
      needsTodo: false
    }),
    'eq': (args) => ({
      code: `[${generateArgCode(args[0])}]`,
      needsTodo: false
    }),
    'first': () => ({
      code: '[0]',
      needsTodo: false
    }),
    'last': () => ({
      code: '[elem.length - 1]',
      needsTodo: false
    }),
  };
  
  const converter = methodMap[methodName];
  if (converter) {
    return converter(args);
  }
  
  // Unknown method
  return {
    code: `.${methodName}(${args.map(generateArgCode).join(', ')})`,
    needsTodo: true
  };
}

/**
 * Helper to generate code from AST expression
 */
function generateArgCode(arg: t.Expression): string {
  if (t.isStringLiteral(arg)) {
    return `'${arg.value}'`;
  }
  if (t.isNumericLiteral(arg)) {
    return String(arg.value);
  }
  if (t.isIdentifier(arg)) {
    return arg.name;
  }
  if (t.isFunctionExpression(arg) || t.isArrowFunctionExpression(arg)) {
    return 'fn'; // Placeholder, actual generation happens in transformer
  }
  return 'arg';
}

/**
 * Check if a selector is a jQuery-specific pseudo-selector
 */
export function isJQueryPseudoSelector(selector: string): boolean {
  const jqueryPseudos = [':visible', ':hidden', ':selected', ':checked', ':disabled', ':enabled'];
  return jqueryPseudos.some(pseudo => selector.includes(pseudo));
}

/**
 * Convert jQuery pseudo-selectors to vanilla equivalents
 */
export function convertJQueryPseudoSelector(selector: string): { selector: string; needsFilter: boolean } {
  let needsFilter = false;
  let convertedSelector = selector;
  
  // Handle :visible
  if (selector.includes(':visible')) {
    convertedSelector = selector.replace(':visible', '');
    needsFilter = true;
  }
  
  // Handle :hidden
  if (selector.includes(':hidden')) {
    convertedSelector = selector.replace(':hidden', '');
    needsFilter = true;
  }
  
  return { selector: convertedSelector, needsFilter };
}
