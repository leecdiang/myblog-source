'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');
const cheerio = require('cheerio');

// These are public viewing copies. Camera originals belong outside source/.
const PHOTO_MAX_DIMENSION = 1920;
const PHOTO_QUALITY = 82;
// Bump this marker when the viewing-copy policy changes, so a previously staged
// page is reconsidered. File names separately hash the encoded bytes.
const PROFILE = 'web-photo-v1';
const RASTER = /\.(?:jpe?g|png|webp|avif)$/i;

async function readBytes(data) {
  if (typeof data === 'function') return readBytes(await data());
  if (Buffer.isBuffer(data)) return data;
  if (data == null) return null;
  if (data[Symbol.asyncIterator]) {
    const chunks = [];
    for await (const chunk of data) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    return Buffer.concat(chunks);
  }
  return Buffer.from(data);
}

function formatFor(route) {
  const ext = path.extname(route).toLowerCase().slice(1);
  return ext === 'jpg' ? 'jpeg' : ext;
}

async function compressImage(input, options = {}) {
  const metadata = await sharp(input).metadata();
  if ((metadata.pages || 1) > 1) throw new Error('Animated images are not photographic imports.');
  const format = options.format || metadata.format;
  const maxDimension = options.maxDimension === undefined ? PHOTO_MAX_DIMENSION : options.maxDimension;
  // rotate() applies EXIF orientation before the size limit. Sharp strips EXIF,
  // GPS, XMP and IPTC by default; do not add keepMetadata()/withMetadata().
  let pipeline = sharp(input).rotate().toColourspace('srgb');
  if (maxDimension) pipeline = pipeline.resize({
    width: options.width || maxDimension,
    height: maxDimension,
    fit: 'inside',
    withoutEnlargement: true
  });
  if (format === 'png') pipeline = pipeline.png({compressionLevel: 9, adaptiveFiltering: true});
  else if (format === 'jpeg') pipeline = pipeline.jpeg({quality: PHOTO_QUALITY, mozjpeg: true});
  else if (format === 'webp') pipeline = pipeline.webp({quality: PHOTO_QUALITY, effort: 4});
  else if (format === 'avif') pipeline = pipeline.avif({quality: 55, effort: 4});
  else throw new Error('Unsupported public image format: ' + format);
  return pipeline.toBuffer({resolveWithObject: true});
}

function localImageRoute(value, page, origin) {
  if (!value || /^(?:data|blob):/i.test(value)) return null;
  try {
    const site = new URL(origin);
    const url = new URL(value, new URL(page, site.origin + '/'));
    if (url.origin !== site.origin) return null;
    const decoded = decodeURIComponent(url.pathname).replace(/^\/+/, '');
    if (decoded.split('/').some(segment => segment === '..') || decoded.includes('\\') || !RASTER.test(decoded)) return null;
    return decoded;
  } catch { return null; }
}

// A local manifest lets the build encode each size from the approved original.
async function loadPhotoOriginals(manifest, roots) {
  const document = JSON.parse(await fs.readFile(manifest, 'utf8'));
  if (!document || typeof document !== 'object' || Array.isArray(document)) {
    throw new Error('Photo originals manifest must map public image routes to absolute file paths.');
  }
  const blocked = await Promise.all(roots.map(async root => {
    try { return await fs.realpath(root); }
    catch (error) { if (error.code === 'ENOENT') return path.resolve(root); throw error; }
  }));
  const originals = new Map();
  for (const [route, file] of Object.entries(document)) {
    if (!RASTER.test(route) || route.split('/').some(part => part === '..' || !part) || route.includes('\\') ||
        typeof file !== 'string' || !path.isAbsolute(file)) {
      throw new Error('Invalid photo original mapping for ' + route);
    }
    const actual = await fs.realpath(file);
    if (blocked.some(root => actual === root || actual.startsWith(root + path.sep))) {
      throw new Error('Photo originals must stay outside source and public: ' + route);
    }
    originals.set(route, actual);
  }
  return async route => originals.has(route) ? fs.readFile(originals.get(route)) : null;
}

function imageSizes($, img) {
  if (img.closest('.album-cover').length) {
    return '(min-width: 60em) min(60vw, 54rem), (min-width: 36em) 90vw, calc(100vw - 44px)';
  }
  if (img.closest('.photo-work--small').length) {
    return '(max-width: 900px) calc(73vw - 32px), min(38vw, 53vh)';
  }
  return '(max-width: 900px) calc(100vw - 44px), min(72vw, 98vh, 960px)';
}

/** Optimize rendered galleries without deciding their order or arrangement. */
async function optimizeGalleryRoutes({list, read, write, readOriginal, origin = 'https://leecdiang.com'}) {
  const photos = new Map();
  const report = {pages: 0, images: 0, sourceBytes: 0, viewingBytes: 0, coverBytes: 0, coverOriginalBytes: 0, derivatives: 0, originals: 0, aliases: []};
  const countedCovers = new Set();
  for (const page of list.filter(name => /^photography\//.test(name) && name.endsWith('.html'))) {
    const raw = await read(page);
    if (!raw) continue;
    const $ = cheerio.load(raw.toString(), {decodeEntities: false});
    let changed = false;
    for (const node of $('.photo-wall .photo-print img, .album-cover img').toArray()) {
      const img = $(node);
      // A second pass must not compound lossy encoding in a staged release.
      if (img.attr('data-photo-output') === PROFILE) {
        const alias = localImageRoute(img.attr('data-photo-source'), page, origin);
        if (alias && !report.aliases.includes(alias)) report.aliases.push(alias);
        continue;
      }
      const source = localImageRoute(img.attr('src') || img.attr('data-src'), page, origin);
      if (!source) continue;
      if (!photos.has(source)) {
        const original = await readOriginal?.(source);
        const input = original || await read(source);
        if (!input) throw new Error('Missing gallery photo ' + source + ' in ' + page);
        const base = await compressImage(input, {format: formatFor(source)});
        const widths = [...new Set([640, 960, 1440, 1920].filter(width => width < base.info.width).concat(base.info.width))];
        const candidates = [];
        for (const width of widths) {
          const image = await compressImage(input, {format: 'webp', width});
          // Hash the actual output bytes, so changing an encoder or profile
          // never overwrites an immutable URL with different image content.
          const hash = crypto.createHash('sha256').update(image.data).digest('hex').slice(0, 16);
          const file = `assets/photos/${hash}-${image.info.width}.webp`;
          await write(file, image.data);
          candidates.push({src: '/' + file, width: image.info.width, height: image.info.height, bytes: image.data.length});
        }
        // Keep old references valid while preventing a camera-sized public alias.
        await write(source, base.data);
        photos.set(source, {candidates, bytes: input.length});
        report.images++;
        report.sourceBytes += input.length;
        if (original) report.originals++;
        report.viewingBytes += candidates.at(-1).bytes;
        report.derivatives += candidates.length;
        report.aliases.push(source);
      }
      const photo = photos.get(source);
      const isCover = img.closest('.album-cover').length > 0;
      const candidates = isCover ? photo.candidates.filter(candidate => candidate.width <= 960) : photo.candidates;
      if (!candidates.length) candidates.push(photo.candidates[0]);
      const fallback = candidates.filter(candidate => candidate.width <= 960).at(-1) || candidates[0];
      const full = photo.candidates.at(-1);
      img.attr({
        src: fallback.src,
        srcset: candidates.map(candidate => `${candidate.src} ${candidate.width}w`).join(', '),
        sizes: imageSizes($, img),
        width: full.width,
        height: full.height,
        decoding: 'async',
        'data-photo-output': PROFILE,
        'data-photo-source': '/' + source.split('/').map(encodeURIComponent).join('/')
      }).removeAttr('data-src').removeAttr('data-srcset');
      if (!img.attr('fetchpriority') && !img.attr('loading')) img.attr('loading', 'lazy');
      const viewerLink = img.closest('.photo-print');
      if (viewerLink.length) viewerLink.attr('href', full.src);
      if (isCover && !countedCovers.has(source)) {
        report.coverOriginalBytes += photo.bytes;
        report.coverBytes += fallback.bytes;
        countedCovers.add(source);
      }
      changed = true;
    }
    if (changed) {
      await write(page, Buffer.from($.html()));
      report.pages++;
    }
  }
  return report;
}

module.exports = {PHOTO_MAX_DIMENSION, PHOTO_QUALITY, PROFILE, RASTER, compressImage, formatFor, localImageRoute, loadPhotoOriginals, optimizeGalleryRoutes, readBytes};
