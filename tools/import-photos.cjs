#!/usr/bin/env node
'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const {compressImage} = require('../lib/photo-output.cjs');

const INPUT = /\.(?:jpe?g|png|webp|tiff?|avif|heic|heif)$/i;

// Resolve existing ancestors before mkdir so aliases such as macOS /var
// cannot lead us to create an output directory inside the originals.
async function resolveOutput(directory) {
  try {
    return await fs.realpath(directory);
  } catch (error) {
    const parent = path.dirname(directory);
    if (error.code !== 'ENOENT' || parent === directory) throw error;
    return path.join(await resolveOutput(parent), path.basename(directory));
  }
}

function assertSeparate(output, inputDir) {
  if (output === inputDir || output.startsWith(inputDir + path.sep)) {
    throw new Error('Choose a separate output directory, outside the original photo directory.');
  }
}

async function importPhotos(inputPath, outputPath) {
  const input = await fs.realpath(inputPath);
  const output = await resolveOutput(path.resolve(outputPath));
  const info = await fs.stat(input);
  // Never overwrite a camera file or recurse into our own output.
  const inputDir = info.isDirectory() ? input : path.dirname(input);
  assertSeparate(output, inputDir);
  const files = info.isDirectory()
    ? (await fs.readdir(input, {withFileTypes: true})).filter(entry => entry.isFile() && INPUT.test(entry.name)).map(entry => path.join(input, entry.name)).sort()
    : INPUT.test(input) ? [input] : [];
  if (!files.length) throw new Error('No supported still images found.');
  const entries = files.map(file => ({file, name: path.basename(file, path.extname(file)) + '.webp'}));
  const names = entries.map(entry => entry.name.toLowerCase());
  if (new Set(names).size !== names.length) throw new Error('Two source files have the same output name. Rename them before import.');
  await fs.mkdir(output, {recursive: true});
  const resolvedOutput = await fs.realpath(output);
  assertSeparate(resolvedOutput, inputDir);
  for (const entry of entries) {
    try {
      await fs.access(path.join(resolvedOutput, entry.name));
      throw new Error('Refusing to overwrite existing image: ' + entry.name);
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  const report = [];
  for (const entry of entries) {
    const original = await fs.readFile(entry.file);
    const image = await compressImage(original, {format: 'webp'});
    // Exclusive creation also prevents a file written since preflight from
    // being overwritten. Only the encoded copy enters the publishing source.
    await fs.writeFile(path.join(resolvedOutput, entry.name), image.data, {flag: 'wx'});
    report.push({name: entry.name, width: image.info.width, height: image.info.height, bytes: image.data.length});
  }
  return report;
}

async function main(args = process.argv.slice(2)) {
  if (args.length !== 4 || args[0] !== '--input' || args[2] !== '--output') {
    throw new Error('Usage: node tools/import-photos.cjs --input /private/originals --output source/images/photography/album');
  }
  const report = await importPhotos(args[1], args[3]);
  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
}

if (require.main === module) main().catch(error => { console.error(error.message); process.exitCode = 1; });
module.exports = {importPhotos, main};
