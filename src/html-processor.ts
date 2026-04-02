/**
 * Process HTML files with inline scripts and styles
 */

import * as cheerio from 'cheerio';
import { convertJavaScript } from './converter';
import { ConversionOptions, ConversionWarning } from './types';

export interface HTMLConversionResult {
  html: string;
  warnings: ConversionWarning[];
}

/**
 * Process HTML file and convert inline jQuery scripts
 */
export async function processHTML(
  html: string,
  options: ConversionOptions
): Promise<HTMLConversionResult> {
  const $ = cheerio.load(html, {
    decodeEntities: false,
    _useHtmlParser2: true
  });
  
  const warnings: ConversionWarning[] = [];
  
  // Process all script tags
  $('script').each((index, element) => {
    const $script = $(element);
    const src = $script.attr('src');
    
    // Skip external scripts
    if (src) {
      // Check if it's jQuery library
      if (src.includes('jquery')) {
        // Remove jQuery script tag
        $script.remove();
        warnings.push({
          message: `Removed jQuery library reference: ${src}`,
          severity: 'info'
        });
      }
      return;
    }
    
    // Process inline script
    const scriptContent = $script.html();
    if (!scriptContent) {
      return;
    }
    
    try {
      // Convert jQuery to vanilla JS
      const result = convertJavaScript(scriptContent, options);
      
      // Update script content
      $script.html(result.code);
      
      // Collect warnings
      warnings.push(...result.warnings);
    } catch (error) {
      warnings.push({
        message: `Failed to convert script: ${error}`,
        severity: 'error'
      });
    }
  });
  
  return {
    html: $.html(),
    warnings
  };
}

/**
 * Extract scripts from HTML for separate processing
 */
export function extractScripts(html: string): Array<{ content: string; inline: boolean }> {
  const $ = cheerio.load(html);
  const scripts: Array<{ content: string; inline: boolean }> = [];
  
  $('script').each((index, element) => {
    const $script = $(element);
    const src = $script.attr('src');
    
    if (src) {
      scripts.push({ content: src, inline: false });
    } else {
      const content = $script.html();
      if (content) {
        scripts.push({ content, inline: true });
      }
    }
  });
  
  return scripts;
}

/**
 * Check if HTML contains jQuery references
 */
export function containsJQuery(html: string): boolean {
  const $ = cheerio.load(html);
  
  // Check for jQuery script tags
  let hasJQuery = false;
  
  $('script').each((index, element) => {
    const $script = $(element);
    const src = $script.attr('src');
    
    if (src && src.includes('jquery')) {
      hasJQuery = true;
      return false; // break
    }
    
    const content = $script.html();
    if (content && (content.includes('jQuery') || content.includes('$('))) {
      hasJQuery = true;
      return false;
    }
  });
  
  return hasJQuery;
}
