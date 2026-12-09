'use strict';

// Retain this historical filename so existing checkouts automatically stop
// watermarking. All output remains compressed; source files are never modified.
const {compressImage, formatFor, RASTER, readBytes} = require('../lib/photo-output.cjs');
const crypto = require('node:crypto');
const sharp = require('sharp');
const encoded = new Set();
const digest = bytes => crypto.createHash('sha256').update(bytes).digest('hex');

// The former watermark step generated these four JPEG URLs referenced by the
// film article. Keep the published URLs using the actual PNG source plates.
const filmAssets = '2026/11/01/film-emulation-pipelines/assets/';
const filmPlates = [
  'clock-single-frame-with-inset3',
  'clock-merged-with-inset3',
  'spektrafilm_v010_pro400h_endura',
  'spektrafilm_v010_portra400_endura'
];


hexo.extend.filter.register('after_generate', async function () {
  const route = this.route || hexo.route;
  const gallery = this._studioCompressedPhotos || new Set();
  let count = 0;
  for (const plate of filmPlates) {
    const target = filmAssets + plate + '.jpg';
    if (route.get(target)) continue;
    const source = await readBytes(route.get(filmAssets + plate + '.png'));
    if (!source) continue;
    const result = await compressImage(source, {format: 'jpeg', maxDimension: 1600});
    route.set(target, result.data);
    encoded.add('jpeg:1600:' + digest(result.data));
    count++;
  }
  for (const name of route.list()) {
    if (!RASTER.test(name) || gallery.has(name) || name.startsWith('assets/') ||
        name.startsWith('images/') && !name.startsWith('images/photography/')) continue;
    const input = await readBytes(route.get(name));
    if (!input) continue;
    // PNG diagrams and transparent screenshots keep their format, dimensions,
    // and alpha. Photo JPEG/WebP/AVIF routes remain bounded viewing copies.
    const format = formatFor(name);
    const photo = name.startsWith('images/photography/');
    const maxDimension = photo ? 1920 : format === 'png' ? null : 1600;
    const profile = format + ':' + maxDimension + ':';
    if (encoded.has(profile + digest(input))) continue;
    try {
      // Animated article illustrations retain their frames. Album imports are
      // still photographs and are validated strictly by the gallery pass.
      if (!photo && (await sharp(input).metadata()).pages > 1) continue;
      const result = await compressImage(input, {format, maxDimension});
      route.set(name, result.data);
      encoded.add(profile + digest(result.data));
      count++;
    } catch (error) {
      // Do not silently publish an uncompressed original after an encoder error.
      throw new Error('[Images] Cannot prepare ' + name + '. Re-export this source as a supported still JPEG, PNG or WebP before publishing; its extension must match its encoded format. ' + error.message);
    }
  }
  (this.log || hexo.log).info(`[Images] Compressed ${count} images without watermarks; image URLs and PNG transparency retained.`);
}, 25);
