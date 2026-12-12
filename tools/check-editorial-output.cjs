'use strict';

// Run after hexo generate. Checks published HTML and emitted bytes, not layout.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const cheerio = require('cheerio');
const sharp = require('sharp');

const output = path.resolve(__dirname, '../public');
const page = name => cheerio.load(fs.readFileSync(path.join(output, name), 'utf8'));
const archive = page('archives/index.html');
const links = page('links/index.html');

function localFile(href) {
  const url = new URL(href, 'https://leecdiang.com/');
  assert.equal(url.origin, 'https://leecdiang.com', 'expected a same-origin asset or page');
  const file = path.resolve(output, '.' + decodeURIComponent(url.pathname));
  assert.ok(file.startsWith(output + path.sep), 'path stays in generated output');
  const resolved = url.pathname.endsWith('/') ? path.join(file, 'index.html') : file;
  assert.ok(fs.existsSync(resolved) && fs.statSync(resolved).isFile(), 'generated target exists: ' + href);
  return {file: resolved, hash: url.hash.slice(1)};
}

function immutable(href, kind, extension) {
  const {file} = localFile(href);
  const expected = new RegExp('^' + kind + '\\.([a-f0-9]{12})\\.' + extension + '$');
  const match = path.basename(file).match(expected);
  assert.ok(match, 'page loads the immutable ' + kind + ' bundle');
  const bytes = fs.readFileSync(file);
  assert.equal(crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 12), match[1], 'name matches actual delivered bytes');
  return bytes.length;
}

function idReferences($) {
  const ids = $('[id]').toArray().map(element => $(element).attr('id'));
  assert.equal(new Set(ids).size, ids.length, 'no duplicate DOM IDs');
  for (const attribute of ['aria-controls', 'aria-describedby', 'aria-labelledby']) {
    $('[' + attribute + ']').each((_, element) => {
      for (const id of ($(element).attr(attribute) || '').split(/\s+/).filter(Boolean)) {
        assert.ok(ids.includes(id), attribute + ' resolves: ' + id);
      }
    });
  }
}

async function check() {
  assert.equal(archive('[data-editorial-index]').length, 1, 'new archive marker exists');
  assert.equal(archive('.register-selected li').length, 3);
  assert.equal(archive('.register-categories a').length, 4);
  assert.equal(archive('.archive-month,.register-selected :is(img,iframe,figure,svg,time,p)').length, 0);
  assert.equal(archive('.archive-excerpt').length, 0, 'full list stays concise');
  assert.ok(archive('.register-year li').length > 0);
  assert.equal(archive('.register-year li').length, archive('.register-year .archive-copy[lang]').length, 'original article content retains its language');
  assert.equal(archive('script[src*="/archive-art."], [src*="/archive-cover-"]').length, 0, 'register loads no featured media or animation bundle');
  idReferences(archive);
  idReferences(links);

  const home = page('home/index.html');
  const anatomy = home('#digital-anatomy');
  assert.equal(anatomy.length, 1, 'old bookmarks still resolve on /home/');
  const feed = anatomy.next('.custom-post-feed');
  const categoryHref = feed.next().find('a.glass-more-btn').attr('href');
  assert.equal(categoryHref, '/categories/Everyday-Anatomy/');
  const category = cheerio.load(fs.readFileSync(localFile(categoryHref).file, 'utf8'));
  assert.equal(anatomy.text().trim(), category('.cat-list-title').text().trim());
  const latest = category('a.cat-list-item').slice(0, 4).map((_, el) => category(el).attr('href')).get();
  assert.ok(latest.length > 0, 'the legacy home feed has articles to show');
  assert.deepEqual(feed.find('a.post-link').map((_, el) => home(el).attr('href')).get(), latest);
  for (const href of latest) localFile(href);

  for (const element of archive('.register-selected a,.register-row').toArray()) {
    const href = archive(element).attr('href');
    if (/^https?:/.test(href) && !href.startsWith('https://leecdiang.com/')) continue;
    const {file, hash} = localFile(href);
    if (hash) {
      const target = cheerio.load(fs.readFileSync(file, 'utf8'));
      assert.ok(target('[id]').toArray().some(node => target(node).attr('id') === decodeURIComponent(hash)), 'real generated diagram anchor exists: ' + href);
    }
  }
  // Independent viewing copies remain available to old pages and other consumers.
  const assets = path.join(output, 'assets/studio');
  const covers = fs.readdirSync(assets).filter(name => /^archive-cover-(480|960)\.[a-f0-9]{12}\.webp$/.test(name));
  for (const width of [480, 960]) {
    assert.ok(covers.some(name => name.startsWith('archive-cover-' + width + '.')));
  }
  for (const name of covers) {
    const metadata = await sharp(path.join(assets, name)).metadata();
    const width = Number(name.split('-')[2].split('.')[0]);
    assert.equal(metadata.format, 'webp');
    assert.ok(metadata.width <= width && metadata.height <= width);
    assert.ok(!metadata.exif && !metadata.xmp && !metadata.iptc);
  }
  const bytes = {
    archiveCSS: immutable(archive('[data-studio-archive-style]').attr('href'), 'archive', 'css'),
    archiveFilterJS: immutable(archive('script[src*="/archive-filter."]').attr('src'), 'archive-filter', 'js'),
    linksCSS: immutable(links('[data-studio-links-style]').attr('href'), 'links', 'css'),
    monetJS: immutable(links('script[src*="/monet-links."]').attr('src'), 'monet-links', 'js'),
    coreJS: immutable(archive('script[src*="/core."]').attr('src'), 'core', 'js')
  };
  for (const route of ['index.html', 'about/index.html', 'photography/index.html', '2026/11/25/rdma-four-operations/index.html']) {
    const $ = page(route);
    assert.equal($('[data-studio-archive-style],script[src*="/archive-filter."],script[src*="/archive-art."],[data-studio-links-style],script[src*="/monet-links."]').length, 0, 'page-specific assets do not load on ' + route);
  }
  for (const route of ['archives/2025/index.html', 'archives/2026/index.html']) {
    const $ = page(route);
    assert.equal($('.register-selected').length, 0, 'dated archives omit main curation');
    assert.ok($('.register-year li').length > 0);
    assert.equal($('[data-studio-archive-style]').attr('href'), archive('[data-studio-archive-style]').attr('href'), 'all archives share the verified stylesheet');
  }

  assert.equal(links('.monet-caption h1').text(), 'Water Lilies');
  assert.equal(links('.monet-caption').attr('translate'), 'no');
  assert.equal(links('.monet-details:not([open]) .monet-credit').length, 1, 'detailed attribution remains available in closed details');
  assert.equal(links('.monet-description[data-site-dynamic]').length, 1);
  assert.equal(links('.monet-stop').length, links('.monet-note[hidden]').length);
  assert.equal(links('.monet-pin').length, links('.monet-stop').length);
  assert.equal(links('.monet-credit a').attr('href'), 'https://www.artic.edu/artworks/16568/water-lilies');
  assert.equal(links('.monet-tool[data-orrery-open]').length, 1, 'orrery remains reachable');
  assert.equal(links('.monet-tool[href^="mailto:"]').length, 1);
  console.log(JSON.stringify({passed: true, articles: archive('.register-year li').length, curated: 3, links: links('.monet-stop').length, bytes}, null, 2));
}

check().catch(error => { console.error(error); process.exitCode = 1; });
