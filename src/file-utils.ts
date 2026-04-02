/**
 * File system utilities for reading and writing files
 */

import * as fs from 'fs/promises';
import * as path from 'path';
import { glob } from 'glob';
import { FileInput } from './types';

/**
 * Read file content
 */
export async function readFile(filePath: string): Promise<string> {
  return await fs.readFile(filePath, 'utf-8');
}

/**
 * Write file content
 */
export async function writeFile(filePath: string, content: string): Promise<void> {
  // Ensure directory exists
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });
  
  await fs.writeFile(filePath, content, 'utf-8');
}

/**
 * Get file type from extension
 */
export function getFileType(filePath: string): 'html' | 'js' | 'css' | 'unknown' {
  const ext = path.extname(filePath).toLowerCase();
  
  switch (ext) {
    case '.html':
    case '.htm':
      return 'html';
    case '.js':
    case '.jsx':
      return 'js';
    case '.css':
      return 'css';
    default:
      return 'unknown';
  }
}

/**
 * Find all files matching patterns
 */
export async function findFiles(patterns: string[]): Promise<string[]> {
  const allFiles: string[] = [];
  
  for (const pattern of patterns) {
    const files = await glob(pattern, {
      ignore: ['**/node_modules/**', '**/dist/**', '**/build/**'],
      nodir: true
    });
    allFiles.push(...files);
  }
  
  // Remove duplicates
  return [...new Set(allFiles)];
}

/**
 * Read multiple files
 */
export async function readFiles(filePaths: string[]): Promise<FileInput[]> {
  const files: FileInput[] = [];
  
  for (const filePath of filePaths) {
    const content = await readFile(filePath);
    const type = getFileType(filePath);
    
    if (type !== 'unknown') {
      files.push({
        path: filePath,
        content,
        type
      });
    }
  }
  
  return files;
}

/**
 * Generate output file path
 */
export function getOutputPath(
  inputPath: string,
  outputDir: string,
  inputBaseDir?: string
): string {
  if (inputBaseDir) {
    // Preserve directory structure
    const relativePath = path.relative(inputBaseDir, inputPath);
    return path.join(outputDir, relativePath);
  }
  
  // Just put in output directory
  const fileName = path.basename(inputPath);
  return path.join(outputDir, fileName);
}

/**
 * Copy file
 */
export async function copyFile(src: string, dest: string): Promise<void> {
  const dir = path.dirname(dest);
  await fs.mkdir(dir, { recursive: true });
  await fs.copyFile(src, dest);
}

/**
 * Check if file exists
 */
export async function fileExists(filePath: string): Promise<boolean> {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Get common base directory for multiple paths
 */
export function getCommonBaseDir(filePaths: string[]): string {
  if (filePaths.length === 0) {
    return '';
  }
  
  if (filePaths.length === 1) {
    return path.dirname(filePaths[0]);
  }
  
  const resolvedPaths = filePaths.map(p => path.resolve(p));
  const parts = resolvedPaths.map(p => p.split(path.sep));
  
  let commonParts: string[] = [];
  const minLength = Math.min(...parts.map(p => p.length));
  
  for (let i = 0; i < minLength; i++) {
    const part = parts[0][i];
    if (parts.every(p => p[i] === part)) {
      commonParts.push(part);
    } else {
      break;
    }
  }
  
  return commonParts.join(path.sep);
}
