#!/usr/bin/env node
// Compatibility entry point. Originals are no longer stamped or overwritten.
import importer from './tools/import-photos.cjs';
console.warn('Watermarking has been retired. Use explicit --input and --output to create compressed viewing copies.');
importer.main().catch(error => { console.error(error.message); process.exitCode = 1; });
