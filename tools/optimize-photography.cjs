#!/usr/bin/env node
'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');
const {optimizeGalleryRoutes, compressImage, formatFor, RASTER} = require('../lib/photo-output.cjs');

async function optimizeStagedPhotography(directory) {
  const root = await fs.realpath(directory);
  for (const name of ['.git', 'package.json', 'source']) {
    try {
      await fs.access(path.join(root, name));
      throw new Error('Use a separate generated release directory, not a Git checkout or camera source.');
    } catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  await fs.access(path.join(root, 'photography/index.html'));
  const files = [];
  async function walk(dir) {
    for (const entry of await fs.readdir(dir, {withFileTypes: true})) {
      const file = path.join(dir, entry.name);
      if (entry.isSymbolicLink()) throw new Error('Symlinks are not allowed in a release directory: ' + file);
      if (entry.isDirectory()) await walk(file);
      else files.push(path.relative(root, file).split(path.sep).join('/'));
    }
  }
  await walk(root);
  function absolute(name) {
    const file = path.resolve(root, name);
    if (!file.startsWith(root + path.sep)) throw new Error('Invalid output route: ' + name);
    return file;
  }
  const report = await optimizeGalleryRoutes({
    list: files,
    read: async name => {
      try { return await fs.readFile(absolute(name)); }
      catch (error) { if (error.code === 'ENOENT') return null; throw error; }
    },
    write: async (name, data) => {
      const file = absolute(name);
      await fs.mkdir(path.dirname(file), {recursive: true});
      await fs.writeFile(file, data);
    }
  });
  // Also cap unreferenced exports in the public gallery folder. An image should
  // not reveal a camera original merely because it is absent from the page.
  const aliases = new Set(report.aliases);
  report.extraImages = 0;
  for (const name of files.filter(name => name.startsWith('images/photography/') && RASTER.test(name) && !aliases.has(name))) {
    const original = await fs.readFile(absolute(name));
    const metadata = await sharp(original).metadata();
    // Re-check on every run: a newly copied, unreferenced original can arrive
    // after the gallery pages were processed. Already bounded, metadata-free
    // copies need no further lossy encoding.
    if (Math.max(metadata.width, metadata.height) <= 1920 &&
        !metadata.exif && !metadata.xmp && !metadata.iptc && !metadata.icc && !metadata.orientation) continue;
    const image = await compressImage(original, {format: formatFor(name)});
    await fs.writeFile(absolute(name), image.data);
    report.extraImages++;
  }
  return report;
}

async function main() {
  const args = process.argv.slice(2);
  if (args.length !== 2 || args[0] !== '--public') {
    throw new Error('Usage: node tools/optimize-photography.cjs --public /path/to/staged-release');
  }
  const report = await optimizeStagedPhotography(args[1]);
  // The aliases are useful to the build plugin but too verbose for a CLI report.
  const {aliases, ...summary} = report;
  process.stdout.write(JSON.stringify(summary, null, 2) + '\n');
}

if (require.main === module) main().catch(error => { console.error(error.message); process.exitCode = 1; });
module.exports = {optimizeStagedPhotography};
