'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const zlib = require('node:zlib');

const root = path.resolve(__dirname, '..');
const variants = Object.fromEntries(['light', 'dark'].flatMap(color =>
  ['landscape', 'portrait'].map(orientation => [color + '-' + orientation,
    '/assets/studio/ambient-' + color + '-' + orientation + '.000000000000.webp'])));

function environment({color = 'light', portrait = false, home = false, hiddenHome = false} = {}) {
  const appended = [];
  const queries = new Map();
  const events = new Map();
  let observer;
  const media = (matches = false) => ({matches, addEventListener: (_, callback) => events.set(matches ? 'portrait' : 'landscape', callback)});
  // Distinct listeners let the test reproduce orientation and viewport changes.
  for (const [query, matches] of [
    ['(orientation: portrait)', portrait],
    ['(max-width: 700px) and (orientation: landscape)', hiddenHome]
  ]) {
    const value = media(matches);
    value.addEventListener = (_, callback) => { value.change = callback; };
    queries.set(query, value);
  }
  const document = {
    documentElement: {dataset: {color}},
    currentScript: {hasAttribute: name => home && name === 'data-studio-home'},
    createElement: name => { assert.equal(name, 'link'); return {dataset: {}}; },
    head: {append: element => appended.push(element)}
  };
  const context = vm.createContext({
    document,
    matchMedia: query => { assert.ok(queries.has(query), query); return queries.get(query); },
    MutationObserver: class {
      constructor(callback) { observer = callback; }
      observe(target, options) {
        assert.equal(target, document.documentElement);
        assert.equal(JSON.stringify(options.attributeFilter), '["data-color"]');
      }
    },
    window: {addEventListener: (name, callback) => events.set(name, callback)}
  });
  vm.runInContext(fs.readFileSync(path.join(root, 'source/js/studio-ambient.js'), 'utf8'), context)(variants);
  return {document, appended, queries, events, theme: value => {
    document.documentElement.dataset.color = value;
    observer();
  }};
}

test('early preload selects one actual theme and orientation, then deduplicates switches', () => {
  for (const color of ['light', 'dark']) for (const portrait of [false, true]) {
    const env = environment({color, portrait});
    const key = color + '-' + (portrait ? 'portrait' : 'landscape');
    assert.equal(env.appended.length, 1);
    assert.equal(env.appended[0].href, variants[key]);
    assert.equal(env.appended[0].rel, 'preload');
    assert.equal(env.appended[0].as, 'image');
    env.events.get('pageshow')();
    env.theme(color);
    assert.equal(env.appended.length, 1);
    env.theme(color === 'dark' ? 'light' : 'dark');
    assert.equal(env.appended.length, 2);
    env.theme(color);
    assert.equal(env.appended.length, 2);
    assert.equal(env.document.documentElement.dataset.ambientSeen.split(' ').length, 2);
  }
});

test('orientation changes fetch only the selected theme, retaining old layers for transitions', () => {
  const env = environment({color: 'dark'});
  const query = env.queries.get('(orientation: portrait)');
  query.matches = true;
  query.change();
  assert.deepEqual(env.appended.map(item => item.href), [variants['dark-landscape'], variants['dark-portrait']]);
  query.matches = false;
  query.change();
  assert.equal(env.appended.length, 2);
});

test('the hidden mobile landscape home halo does not preload an unused image', () => {
  const env = environment({home: true, hiddenHome: true});
  assert.equal(env.appended.length, 0);
  env.queries.get('(orientation: portrait)').matches = true;
  const query = env.queries.get('(max-width: 700px) and (orientation: landscape)');
  query.matches = false;
  query.change();
  assert.equal(env.appended.length, 1);
  assert.equal(env.appended[0].href, variants['light-portrait']);
});

test('build preserves original image bytes, separates About CSS and emits real content hashes', async () => {
  const filters = new Map();
  const generators = new Map();
  const helpers = new Map();
  const register = map => ({register: (name, callback) => map.set(name, callback)});
  const context = vm.createContext({
    require, process: {env: {}},
    hexo: {base_dir: root, extend: {
      filter: register(filters), generator: register(generators), helper: register(helpers)
    }}
  });
  vm.runInContext(fs.readFileSync(path.join(root, 'scripts/studio-assets.js'), 'utf8'), context);
  await filters.get('before_generate')();
  const output = generators.get('studio-assets')();
  const asset = name => output.find(value => '/' + value.path === helpers.get('studio_asset')(name));
  const images = [];
  for (const color of ['light', 'dark']) for (const orientation of ['landscape', 'portrait']) {
    const key = color + '-' + orientation;
    const image = asset('ambient-' + key);
    assert.ok(image, key);
    const original = fs.readFileSync(path.join(root, 'source/images/ambient/halo-' + key + '-' + (color === 'light' ? 'white-pure-v1' : 'v2') + '.webp'));
    assert.deepEqual(image.data, original);
    const hash = crypto.createHash('sha256').update(original).digest('hex').slice(0, 12);
    assert.equal(image.path, 'assets/studio/ambient-' + key + '.' + hash + '.webp');
    images.push({key, bytes: original.length});
  }
  const style = asset('style').data;
  const about = asset('about').data;
  assert.ok(!style.includes('data:image/webp;base64,'));
  assert.ok(!style.includes('.research-window'));
  assert.ok(about.includes('.research-window'));
  assert.ok(about.includes('.portrait-motion'));
  assert.ok(!about.includes('prefers-reduced-motion:no-preference'));
  assert.ok(Buffer.byteLength(style) < 150000, 'shared CSS should exclude artwork and About rules');
  for (const image of images) assert.ok(style.includes(helpers.get('studio_asset')('ambient-' + image.key)));
  assert.ok(helpers.get('studio_theme_bootstrap')().includes('data-studio-home'));
  const template = fs.readFileSync(path.join(root, 'themes/next/layout/_layout-studio.njk'), 'utf8');
  assert.ok(template.indexOf('data-studio-about-style') < template.indexOf('data-studio-style'));
  console.log('Asset output bytes (uncompressed/gzip)', {
    common: [Buffer.byteLength(style), zlib.gzipSync(style).length],
    about: [Buffer.byteLength(about), zlib.gzipSync(about).length],
    images
  });
});
