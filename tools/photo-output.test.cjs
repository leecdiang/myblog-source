'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const {createRequire} = require('node:module');
const sharp = require('sharp');
const cheerio = require('cheerio');
const {compressImage, optimizeGalleryRoutes, localImageRoute, loadPhotoOriginals} = require('../lib/photo-output.cjs');
const {importPhotos} = require('./import-photos.cjs');
const {optimizeStagedPhotography} = require('./optimize-photography.cjs');

const solid = (width, height, background = '#c9c9c9') => sharp({create: {width, height, channels: 4, background}});

test('viewing copy applies orientation, bounds both edges and removes metadata without a watermark', async () => {
  const original = await solid(3000, 2000).jpeg({quality: 95}).withMetadata({orientation: 6}).withExifMerge({IFD0: {Artist: 'Private photographer', Copyright: 'Private original'}}).toBuffer();
  const result = await compressImage(original, {format: 'webp'});
  const meta = await sharp(result.data).metadata();
  assert.deepEqual([meta.width, meta.height], [1280, 1920]);
  assert.equal(meta.exif, undefined);
  assert.equal(meta.icc, undefined);
  assert.equal(meta.xmp, undefined);
  assert.equal(meta.orientation, undefined);
  const stats = await sharp(result.data).stats();
  assert.ok(stats.channels.every(channel => channel.max - channel.min <= 2), 'A uniform source must stay uniform, including the old watermark corner.');
  assert.ok(result.data.length < original.length);
});

test('PNG diagrams retain dimensions and transparency, and small images are never enlarged', async () => {
  const png = await solid(2200, 400, {r: 20, g: 70, b: 140, alpha: 0.25}).png().toBuffer();
  const lossless = await compressImage(png, {format: 'png', maxDimension: null});
  const meta = await sharp(lossless.data).metadata();
  assert.deepEqual([meta.width, meta.height, meta.hasAlpha], [2200, 400, true]);
  assert.deepEqual(await sharp(lossless.data).raw().toBuffer(), await sharp(png).raw().toBuffer());
  const tiny = await compressImage(await solid(120, 80).png().toBuffer(), {format: 'webp'});
  assert.deepEqual([tiny.info.width, tiny.info.height], [120, 80]);
});

test('gallery output caps direct URLs, shares responsive copies, preserves layout and is idempotent', async () => {
  const source = 'images/photography/a%25/b.jpg';
  const original = await solid(3000, 2000).jpeg().withMetadata().toBuffer();
  const inline = 'window.example = "< > &";';
  const html = `<html><head><meta http-equiv="Content-Security-Policy" content="script-src 'sha256-unchanged'"><script>${inline}</script></head><body><div class="photo-wall"><figure class="photo-work"><a class="photo-print" href="/${source}"><img src="/${source.replace('%', '%25')}" alt="A" width="3000" height="2000" fetchpriority="high"></a><figcaption>Caption A</figcaption></figure></div></body></html>`;
  const index = `<html><body><div class="album-spread"><a class="album-cover" href="/photography/a/"><img src="/${source.replace('%', '%25')}" alt="A" loading="lazy"></a></div></body></html>`;
  const files = new Map([[source, original], ['photography/a/index.html', Buffer.from(html)], ['photography/index.html', Buffer.from(index)], ['images/favicon-32x32.png', Buffer.from('favicon')]]);
  const adapter = {list: [...files.keys()], read: async name => files.get(name), write: async (name, value) => files.set(name, value)};
  const report = await optimizeGalleryRoutes(adapter);
  assert.equal(report.images, 1);
  assert.equal(report.pages, 2);
  assert.equal(report.derivatives, 4);
  const base = await sharp(files.get(source)).metadata();
  assert.deepEqual([base.width, base.height], [1920, 1280]);
  assert.equal(base.exif, undefined);
  const $ = cheerio.load(files.get('photography/a/index.html').toString());
  const img = $('.photo-print img');
  assert.equal(img.attr('fetchpriority'), 'high');
  assert.equal(img.attr('alt'), 'A');
  assert.equal($('figcaption').text(), 'Caption A');
  assert.equal($('.photo-work').length, 1);
  assert.equal($('script').text(), inline);
  assert.match(img.attr('srcset'), /640w.*960w.*1440w.*1920w/);
  assert.match($('.photo-print').attr('href'), /-1920.webp$/);
  for (const [name, bytes] of files) {
    if (name.startsWith('assets/photos/')) assert.ok(name.includes(crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 16)), 'Derivative URLs must hash the encoded bytes.');
  }
  const cover = cheerio.load(files.get('photography/index.html').toString())('.album-cover img');
  assert.match(cover.attr('srcset'), /640w.*960w$/);
  assert.equal(cover.attr('loading'), 'lazy');
  assert.equal(files.get('images/favicon-32x32.png').toString(), 'favicon');
  const snapshot = new Map(files);
  const again = await optimizeGalleryRoutes({...adapter, list: [...files.keys()]});
  assert.equal(again.images, 0);
  assert.deepEqual(files, snapshot);
});

test('image URLs remain scoped and a missing gallery original fails the build', async () => {
  assert.equal(localImageRoute('https://example.com/a.jpg', 'photography/x/index.html', 'https://leecdiang.com'), null);
  assert.equal(localImageRoute('/%2e%2e%2fprivate.jpg', 'photography/x/index.html', 'https://leecdiang.com'), null);
  assert.equal(localImageRoute('/images/2.png?x=1', 'photography/x/index.html', 'https://leecdiang.com'), 'images/2.png');
  await assert.rejects(optimizeGalleryRoutes({
    list: ['photography/index.html'],
    read: async name => name.endsWith('.html') ? Buffer.from('<a class="album-cover"><img src="/absent.jpg"></a>') : null,
    write: async () => {}
  }), /Missing gallery photo/);
});

test('private originals supply gallery aliases and responsive outputs without entering the published tree', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'photo-private-'));
  t.after(() => fs.rm(root, {recursive: true, force: true}));
  const original = path.join(root, 'camera.png');
  const source = path.join(root, 'source');
  const manifest = path.join(root, 'originals.json');
  const alias = 'images/photography/photo.webp';
  await fs.mkdir(source);
  await solid(2400, 1600, '#417acc').png().toFile(original);
  await fs.writeFile(manifest, JSON.stringify({[alias]: original}));
  const readOriginal = await loadPhotoOriginals(manifest, [source, path.join(root, 'public')]);
  const page = 'photography/index.html';
  const files = new Map([[page, Buffer.from('<a class="album-cover"><img src="/' + alias + '"></a>')]]);
  const report = await optimizeGalleryRoutes({
    list: [page], read: async name => files.get(name), readOriginal,
    write: async (name, value) => files.set(name, value)
  });
  assert.equal(report.originals, 1);
  assert.equal((await sharp(files.get(alias)).metadata()).width, 1920);
  assert.equal(files.has('camera.png'), false);
  const linked = path.join(source, 'wrong.webp');
  await fs.copyFile(original, linked);
  await fs.writeFile(manifest, JSON.stringify({[alias]: linked}));
  await assert.rejects(loadPhotoOriginals(manifest, [source]), /outside source and public/);
});

test('general compression keeps identical filenames and never rewrites favicon or another directory', async () => {
  const hookFile = path.resolve(__dirname, '../scripts/hexo-watermark.js');
  const hooks = [];
  const png = await solid(600, 400, {r: 0, g: 20, b: 90, alpha: 0.5}).png().toBuffer();
  const html = Buffer.from('<img src="/post/2.png"><img src="/other/2.png"><link href="/images/favicon-32x32.png">');
  const film = '2026/11/01/film-emulation-pipelines/assets/clock-single-frame-with-inset3';
  const filmSource = await solid(1900, 1200).png().toBuffer();
  const files = new Map([
    ['post/2.png', png], ['other/2.png', png], ['images/favicon-32x32.png', Buffer.from('icon')],
    ['post/index.html', html], [film + '.png', filmSource]
  ]);
  const route = {list: () => [...files.keys()], get: name => files.get(name), set: (name, data) => files.set(name, data)};
  const hexo = {extend: {filter: {register: (...args) => hooks.push(args)}}, route, log: {info() {}}};
  vm.runInNewContext(await fs.readFile(hookFile, 'utf8'), {require: createRequire(hookFile), hexo, Buffer, Set});
  await hooks[0][1].call(hexo);
  assert.deepEqual(files.get('post/index.html'), html);
  assert.equal(files.has('post/2.jpg'), false);
  const generatedFilm = await sharp(files.get(film + '.jpg')).metadata();
  assert.equal(generatedFilm.format, 'jpeg');
  assert.equal(generatedFilm.width, 1600);
  assert.equal((await sharp(files.get(film + '.png')).metadata()).width, 1900);
  assert.equal(files.get('images/favicon-32x32.png').toString(), 'icon');
  assert.equal((await sharp(files.get('post/2.png')).metadata()).hasAlpha, true);
  const first = new Map(files);
  await hooks[0][1].call(hexo);
  assert.deepEqual(files, first, 'Repeated preview generation must not compound encoding.');
});

test('import produces bounded WebP copies and refuses existing outputs or overlapping original directory', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'photo-import-'));
  t.after(() => fs.rm(root, {recursive: true, force: true}));
  const originals = path.join(root, 'originals');
  const output = path.join(root, 'public-copies');
  await fs.mkdir(originals);
  const input = await solid(4000, 2000).jpeg({quality: 95}).withMetadata().toBuffer();
  await fs.writeFile(path.join(originals, 'a.jpg'), input);
  const report = await importPhotos(originals, output);
  assert.deepEqual([report[0].width, report[0].height], [1920, 960]);
  assert.deepEqual(await fs.readFile(path.join(originals, 'a.jpg')), input);
  assert.equal((await sharp(path.join(output, 'a.webp')).metadata()).exif, undefined);
  await assert.rejects(importPhotos(originals, output), /Refusing to overwrite/);
  await assert.rejects(importPhotos(originals, path.join(originals, 'web')), /separate output/);
  const alias = path.join(root, 'originals-alias');
  await fs.symlink(originals, alias, 'dir');
  await assert.rejects(importPhotos(originals, path.join(alias, 'nested/web')), /separate output/);
  await assert.deepEqual(await fs.readdir(originals), ['a.jpg']);
  await fs.writeFile(path.join(originals, 'a.png'), await solid(10, 10).png().toBuffer());
  await assert.rejects(importPhotos(originals, path.join(root, 'other-output')), /same output name/);
});

test('a later staging pass also caps newly copied unreferenced gallery images', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'photo-staging-'));
  t.after(() => fs.rm(root, {recursive: true, force: true}));
  await fs.mkdir(path.join(root, 'photography'), {recursive: true});
  await fs.mkdir(path.join(root, 'images/photography'), {recursive: true});
  await fs.writeFile(path.join(root, 'photography/index.html'), '<a class="album-cover"><img src="/images/photography/a.jpg"></a>');
  await fs.writeFile(path.join(root, 'images/photography/a.jpg'), await solid(2400, 1600).jpeg().toBuffer());
  await optimizeStagedPhotography(root);
  await fs.writeFile(path.join(root, 'images/photography/new.jpg'), await solid(4000, 2000).jpeg().withMetadata().toBuffer());
  const report = await optimizeStagedPhotography(root);
  assert.equal(report.images, 0);
  assert.equal(report.extraImages, 1);
  const image = await sharp(path.join(root, 'images/photography/new.jpg')).metadata();
  assert.deepEqual([image.width, image.height], [1920, 960]);
  assert.equal(image.exif, undefined);
  assert.equal((await optimizeStagedPhotography(root)).extraImages, 0);
});
