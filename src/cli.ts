#!/usr/bin/env node

/**
 * CLI for jQuery to Vanilla JS converter
 */

import { Command } from 'commander';
import * as path from 'path';
import { convertAndWrite, convertFile, DEFAULT_OPTIONS } from './index';
import { findFiles } from './file-utils';
import { ConversionResult } from './types';

const program = new Command();

program
  .name('jquery-to-vanilla')
  .description('Convert jQuery code to vanilla JavaScript')
  .version('1.0.0');

program
  .argument('[files...]', 'Files or glob patterns to convert')
  .option('-o, --output <dir>', 'Output directory', './converted')
  .option('-nc, --no-comments', 'Do not preserve comments')
  .option('--no-es6', 'Do not use ES6+ features')
  .option('--no-todo', 'Do not add TODO comments')
  .action(async (files: string[], options) => {
    try {
      // Use current directory if no files specified
      const patterns = files.length > 0 ? files : ['./**/*.{html,js,jsx}'];
      
      console.log('🔍 Finding files...');
      const filePaths = await findFiles(patterns);
      
      if (filePaths.length === 0) {
        console.log('❌ No files found matching patterns');
        process.exit(1);
      }
      
      console.log(`📁 Found ${filePaths.length} file(s)`);
      
      // Build options
      const conversionOptions = {
        ...DEFAULT_OPTIONS,
        outputDir: options.output,
        preserveComments: options.comments,
        useES6: options.es6,
        addTodoComments: options.todo
      };
      
      console.log('⚙️  Converting files...');
      const results = await convertAndWrite(filePaths, conversionOptions);
      
      // Print summary
      printSummary(results, conversionOptions.outputDir);
      
    } catch (error) {
      console.error('❌ Error:', error);
      process.exit(1);
    }
  });

program
  .command('file <path>')
  .description('Convert a single file and print to stdout')
  .option('--no-comments', 'Do not preserve comments')
  .option('--no-es6', 'Do not use ES6+ features')
  .action(async (filePath: string, options) => {
    try {
      const conversionOptions = {
        ...DEFAULT_OPTIONS,
        preserveComments: options.comments,
        useES6: options.es6
      };
      
      const result = await convertFile(filePath, conversionOptions);
      
      if (result.success) {
        console.log(result.code);
        
        if (result.warnings.length > 0) {
          console.error('\n⚠️  Warnings:');
          for (const warning of result.warnings) {
            const location = warning.line ? `:${warning.line}:${warning.column}` : '';
            console.error(`  ${warning.severity.toUpperCase()}${location} - ${warning.message}`);
          }
        }
      } else {
        console.error('❌ Conversion failed');
        for (const warning of result.warnings) {
          console.error(`  ${warning.message}`);
        }
        process.exit(1);
      }
    } catch (error) {
      console.error('❌ Error:', error);
      process.exit(1);
    }
  });

/**
 * Print conversion summary
 */
function printSummary(results: ConversionResult[], outputDir: string): void {
  const successful = results.filter(r => r.success).length;
  const failed = results.filter(r => !r.success).length;
  const totalWarnings = results.reduce((sum, r) => sum + r.warnings.length, 0);
  
  console.log('\n📊 Conversion Summary');
  console.log('═'.repeat(50));
  console.log(`✅ Successful: ${successful}`);
  console.log(`❌ Failed: ${failed}`);
  console.log(`⚠️  Total warnings: ${totalWarnings}`);
  console.log(`📂 Output directory: ${path.resolve(outputDir)}`);
  
  // Show warnings by severity
  const errors = results.flatMap(r => 
    r.warnings.filter(w => w.severity === 'error')
  );
  const warnings = results.flatMap(r => 
    r.warnings.filter(w => w.severity === 'warning')
  );
  const infos = results.flatMap(r => 
    r.warnings.filter(w => w.severity === 'info')
  );
  
  if (errors.length > 0) {
    console.log(`\n🚨 Errors: ${errors.length}`);
    errors.slice(0, 5).forEach(e => {
      console.log(`  • ${e.message}`);
    });
    if (errors.length > 5) {
      console.log(`  ... and ${errors.length - 5} more`);
    }
  }
  
  if (warnings.length > 0) {
    console.log(`\n⚠️  Warnings: ${warnings.length}`);
    warnings.slice(0, 5).forEach(w => {
      console.log(`  • ${w.message}`);
    });
    if (warnings.length > 5) {
      console.log(`  ... and ${warnings.length - 5} more`);
    }
  }
  
  if (infos.length > 0) {
    console.log(`\nℹ️  Info: ${infos.length}`);
  }
  
  console.log('═'.repeat(50));
  
  if (totalWarnings > 0) {
    console.log('\n💡 Tip: Review files with TODO comments for manual conversion');
  }
  
  console.log('\n✨ Done!');
}

// Parse CLI arguments
program.parse();
