'use strict';
// Run after Hexo generates the site. No browser or network required.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {execFileSync} = require('node:child_process');
const {load} = require('cheerio');

const root = path.resolve(__dirname, '..');
const source = path.join(root, 'source');
const visuals = path.join(source, '_visuals');
const templates = path.join(visuals, 'templates');
const output = process.env.SITE_EDITOR_PUBLIC || path.join(root, 'public');
const read = file => fs.readFileSync(file, 'utf8');

// Rebuilding the synthetic fixtures must not modify the author's working tree.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'blog-visuals-'));
try {
  for (const file of ['build_examples.py', 'pairs.csv', 'sweep.csv']) {
    fs.copyFileSync(path.join(templates, file), path.join(tmp, file));
  }
  execFileSync('python3', [path.join(tmp, 'build_examples.py')]);
  for (const file of fs.readdirSync(tmp).filter(f => /\.(svg|html)$/.test(f))) {
    assert.equal(read(path.join(tmp, file)), read(path.join(templates, file)), `Regenerate ${file}`);
  }
} finally {
  fs.rmSync(tmp, {recursive: true, force: true});
}

const drawings = new Map();
for (const file of fs.readdirSync(visuals, {recursive: true}).filter(f => f.endsWith('.svg'))) {
  const name = file.split(path.sep).join('/').slice(0, -4);
  const raw = read(path.join(visuals, file)).trim();
  assert.match(name, /^[a-z0-9_-]+\/[a-z0-9_-]+$/);
  assert(Buffer.byteLength(raw) <= 200000, file);
  const $ = load(raw, null, false);
  const svg = $('svg').first();
  assert(svg.attr('aria-label')?.trim() && svg.attr('viewBox') && svg.attr('role') === 'img', file);
  assert.equal($('script,foreignObject').length, 0, file);
  const ids = $('[id]').map((_, e) => e.attribs.id).get();
  assert.equal(new Set(ids).size, ids.length, `Duplicate id in ${file}`);
  for (const [, id] of raw.matchAll(/(?:url\(#|href="#)([^)"]+)/g)) {
    assert(ids.includes(id), `Missing ${id} in ${file}`);
  }
  drawings.set(name, $.html(svg));
}

for (const file of ['figure.html', 'matrix.html', 'booktabs.html']) {
  const $ = load(read(path.join(templates, file)), null, false);
  assert($('figure > figcaption.v-caption').text().trim(), file);
  assert($('figure > [role=region][aria-label][tabindex]').length, file);
  if ($('table').length) {
    assert($('table caption').text().trim() && $('th[scope=row]').length && $('th[scope=col]').length, file);
    assert.equal($('th:not([scope])').length, 0, file);
  }
}

const posts = path.join(source, '_posts');
const pages = fs.readdirSync(output, {recursive:true}).filter(f => /^20\d\d\/\d\d\/\d\d\/[^/]+\/index\.html$/.test(f));
let checked = 0, articles = 0;
for (const file of fs.readdirSync(posts).filter(f => f.endsWith('.md'))) {
  const md = read(path.join(posts, file));
  const header = md.split('\n---')[0];
  if (/^published:\s*false\b/m.test(header)) continue;
  const tags = [...md.matchAll(/^{%\s*visual_svg\s+([a-z0-9_/-]+)\s*%}/gm)];
  if (!tags.length) continue;
  const slug = header.match(/^slug:\s*(\S+)/m)?.[1] || file.slice(0, -3);
  const route = pages.find(f => f.endsWith(`/${slug}/index.html`));
  assert(route, `Generate the page for ${file}`);
  const $ = load(read(path.join(output, route)));
  const figures = $('.post-body figure.v-chart-scroll');
  const published = new Set();
  const ids = new Set();
  figures.each((_, el) => {
    const view = $(el).children('.v-chart-viewport[role=region][aria-label]');
    const svg = view.children('svg');
    assert.equal(svg.length, 1, route);
    assert($(el).children('figcaption.v-caption').text().trim(), `Empty caption in ${route}`);
    svg.find('[id]').each((_, node) => {
      const id = node.attribs.id;
      assert(!ids.has(id), `Duplicate id ${id} on ${route}`);
      ids.add(id);
    });
    published.add($.html(svg));
  });
  for (const [, name] of tags) {
    assert(drawings.has(name), `Missing ${name} in ${file}`);
    assert(published.has(drawings.get(name)), `Missing or stale ${name} on ${route}`);
    checked++;
  }
  const css = $('link[rel=stylesheet]').toArray().map(el => el.attribs.href).find(h => h?.includes('/assets/studio/style.'));
  assert(css && read(path.join(output, css.split('?')[0])).includes('--v-soft-blue'), `Check the stylesheet on ${route}`);
  articles++;
}
assert(checked > 0, 'No visual_svg tags checked');
console.log(`Verified ${drawings.size} SVGs, three HTML templates and ${checked} rendered figures in ${articles} posts.`);
