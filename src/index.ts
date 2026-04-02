/**
 * Main entry point for the jQuery to Vanilla JS converter
 */

import { convertJavaScript, convertJavaScriptFile } from './converter';
import { processHTML } from './html-processor';
import { readFile, writeFile, findFiles, readFiles, getOutputPath, getCommonBaseDir } from './file-utils';
import { ConversionOptions, ConversionResult, FileInput } from './types';

/**
 * Default conversion options
 */
export const DEFAULT_OPTIONS: ConversionOptions = {
  preserveComments: true,
  useES6: true,
  outputDir: './converted',
  addTodoComments: true
};

/**
 * Convert a single file
 */
export async function convertFile(
  filePath: string,
  options: Partial<ConversionOptions> = {}
): Promise<ConversionResult> {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const content = await readFile(filePath);
  
  // Determine file type
  if (filePath.endsWith('.html') || filePath.endsWith('.htm')) {
    const result = await processHTML(content, opts);
    return {
      filePath,
      code: result.html,
      warnings: result.warnings,
      success: true
    };
  } else if (filePath.endsWith('.js') || filePath.endsWith('.jsx')) {
    return await convertJavaScriptFile(filePath, content, opts);
  } else {
    return {
      filePath,
      code: content,
      warnings: [{ message: 'Unsupported file type', severity: 'warning' }],
      success: false
    };
  }
}

/**
 * Convert multiple files
 */
export async function convertFiles(
  filePaths: string[],
  options: Partial<ConversionOptions> = {}
): Promise<ConversionResult[]> {
  const results: ConversionResult[] = [];
  
  for (const filePath of filePaths) {
    const result = await convertFile(filePath, options);
    results.push(result);
  }
  
  return results;
}

/**
 * Convert files matching glob patterns
 */
export async function convertGlob(
  patterns: string[],
  options: Partial<ConversionOptions> = {}
): Promise<ConversionResult[]> {
  const filePaths = await findFiles(patterns);
  return await convertFiles(filePaths, options);
}

/**
 * Convert and write files to output directory
 */
export async function convertAndWrite(
  filePaths: string[],
  options: Partial<ConversionOptions> = {}
): Promise<ConversionResult[]> {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const results = await convertFiles(filePaths, opts);
  
  // Get common base directory
  const baseDir = getCommonBaseDir(filePaths);
  
  // Write all converted files
  for (const result of results) {
    if (result.success) {
      const outputPath = getOutputPath(result.filePath, opts.outputDir, baseDir);
      await writeFile(outputPath, result.code);
    }
  }
  
  return results;
}

/**
 * Convert string of JavaScript code
 */
export { convertJavaScript };

/**
 * Convert HTML string
 */
export { processHTML };

// Export types
export * from './types';
