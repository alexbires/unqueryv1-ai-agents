/**
 * Core types for jQuery to Vanilla JS conversion
 */

export interface ConversionOptions {
  /** Preserve original comments */
  preserveComments: boolean;
  /** Use modern ES6+ features */
  useES6: boolean;
  /** Output directory for converted files */
  outputDir: string;
  /** Add TODO comments for manual conversion */
  addTodoComments: boolean;
}

export interface ConversionResult {
  /** Original file path */
  filePath: string;
  /** Converted code */
  code: string;
  /** Warnings during conversion */
  warnings: ConversionWarning[];
  /** Whether conversion was successful */
  success: boolean;
}

export interface ConversionWarning {
  /** Line number where issue occurred */
  line?: number;
  /** Column number where issue occurred */
  column?: number;
  /** Warning message */
  message: string;
  /** Severity level */
  severity: 'info' | 'warning' | 'error';
}

export interface FileInput {
  /** File path */
  path: string;
  /** File content */
  content: string;
  /** File type */
  type: 'html' | 'js' | 'css';
}
