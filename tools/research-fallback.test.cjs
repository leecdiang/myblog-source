'use strict';

const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {gzipSync} = require('node:zlib');
const {load} = require('cheerio');
const sharp = require('sharp');
const {compactPublicationSVG} = require('../lib/research-fallback.cjs');
const nunjucks = require('nunjucks');

const read = name => fs.readFileSync(path.join(__dirname, '../source/images/about', name), 'utf8');
const original = read('asv-gain-pairs.svg');
const compact = compactPublicationSVG(original);

function marks(svg) {
  const $ = load(svg, {xml: true});
  return $('use').toArray().filter(element => /^#reuse-[456]$/.test($(element).attr('xlink:href'))).map(element => {
    const mark = $(element);
    const attributes = {...element.attribs, transform: mark.attr('transform') || mark.parent().attr('transform')};
    return Object.fromEntries(Object.entries(attributes).sort());
  });
}

function fixedPalette(svg, theme) {
  const colors = {};
  for (const [, name, value] of svg.matchAll(/--([\w-]+):\s*(#[\da-fA-F]+)\s*;/g)) colors['--' + name] = value;
  // Resolve the publication's own two palettes explicitly for librsvg. Keep all
  // CSS sizing, paths, text, clipping, stroke and opacity in both comparisons.
  return svg.replace(/var\((--[\w-]+)(?:,[^)]*)?\)/g, (expression, key) => colors[key + '-' + theme] || colors[key] || expression);
}

test('ASV compaction preserves every published mark, transform, style and metadata', () => {
  const $before = load(original, {xml: true});
  const $after = load(compact, {xml: true});
  assert.equal(marks(original).length, 1004);
  assert.deepEqual(marks(compact), marks(original));
  assert.equal($after('title').text(), $before('title').text());
  assert.equal($after('style').text(), $before('style').text());
  assert.equal($after('path').length, $before('path').length);
  assert.deepEqual($after('path').map((_, element) => element.attribs).get(), $before('path').map((_, element) => element.attribs).get());
  assert.equal($after('clipPath').length, $before('clipPath').length - 1004 + 3);
  assert.ok(compact.includes('arXiv:2607.04419v5'));
  assert.ok(Buffer.byteLength(compact) < Buffer.byteLength(original) * .72);
  assert.ok(gzipSync(compact).length < gzipSync(original).length * .70);
});

test('ASV original and compact fallback rasterize identically at three scales in both palettes', async () => {
  for (const theme of ['day', 'night']) {
    for (const width of [240, 560, 1120]) {
      const render = svg => sharp(Buffer.from(fixedPalette(svg, theme)), {density: 72 * width / 235.27016})
        .resize({width}).ensureAlpha().raw().toBuffer();
      const [before, after] = await Promise.all([render(original), render(compact)]);
      assert.ok(before.equals(after), `${theme} at ${width}px must preserve every raster channel`);
    }
  }
});

test('RefBound remains byte-for-byte because it has no matching per-mark clip pattern', () => {
  const refbound = read('refbound-query-flow.svg');
  assert.equal(compactPublicationSVG(refbound), refbound);
});

test('different transforms, shared source references and non-default clip units are not rewritten', () => {
  const wrap = (clipAttributes, clipTransform, groups) => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"><defs><clipPath id="clip"${clipAttributes}><use xlink:href="#rect" transform="${clipTransform}"/></clipPath></defs>${groups}</svg>`;
  const group = '<g clip-path="url(#clip)"><use xlink:href="#mark" transform="translate(10 20)"/></g>';
  for (const svg of [wrap('', 'translate(11 20)', group), wrap('', 'translate(10 20)', group + group), wrap(' clipPathUnits="objectBoundingBox"', 'translate(10 20)', group)]) {
    assert.equal(compactPublicationSVG(svg), svg);
  }
});

test('imported research macro renders a hashed image without relying on Hexo context leakage', () => {
  const env = new nunjucks.Environment(new nunjucks.FileSystemLoader(path.join(__dirname, '../themes/next/layout')));
  const fallbackURL = '/assets/studio/research-fallback-asv.123456789abc.svg';
  const html = env.renderString('{% import "_studio/research-art.njk" as art %}{{ art.study(p, fallbackURL) }}', {
    fallbackURL,
    p: {key: 'asv', name: 'Agent Step Value', image: 'asv-gain-pairs.svg', width: 235, height: 210,
      alt: 'Published gain pairs', publication: 'REALM 2026', authors: ['Andrew Zhang', 'Chengzhan Li'],
      paperURL: 'https://aclanthology.org/2026.realm-1.12/', extraURL: '/2026/10/14/agent-step-value/'}
  });
  const $ = load(html);
  assert.equal($('.research-fallback img').attr('src'), fallbackURL);
  assert.equal($('.research-fallback').attr('href'), '/images/about/asv-gain-pairs.svg#figure');
});
