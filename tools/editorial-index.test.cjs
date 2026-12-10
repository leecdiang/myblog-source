'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const cheerio = require('cheerio');
const nunjucks = require('nunjucks');
const yaml = require('js-yaml');
const moment = require('moment');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const collection = values => ({length: values.length, toArray: () => [...values], sort: (key, order) => collection([...values].sort((a, b) => order * (a[key] - b[key])))});
const posts = fs.readdirSync(path.join(root, 'source/_posts')).filter(file => file.endsWith('.md')).flatMap(file => {
  const match = read('source/_posts/' + file).match(/^---\s*\n([\s\S]*?)\n---/);
  if (!match) return [];
  const data = yaml.load(match[1]);
  if (data.published === false || !data.date) return [];
  const slug = file.slice(0, -3);
  return [{...data, slug, date: moment(data.date), path: moment(data.date).format('YYYY/MM/DD/') + slug + '/',
    categories: collection([data.categories || []].flat(Infinity).map(name => ({name}))),
    tags: collection([data.tags || []].flat(Infinity).map(name => ({name})))}];
});

function template(year, editorial = yaml.load(read('source/_data/editorial.yml'))) {
  const helpers = {};
  vm.runInNewContext(read('scripts/studio-design.js'), {hexo: {
    locals: {get: name => name === 'data' ? {editorial} : collection(posts)},
    extend: {helper: {register: (name, fn) => { helpers[name] = fn; }}}
  }});
  const env = new nunjucks.Environment(new nunjucks.FileSystemLoader(path.join(root, 'themes/next/layout')), {autoescape: true});
  const visible = year ? posts.filter(post => post.date.year() === year) : posts;
  const content = env.render('_studio/archive.njk', {
    ...helpers, page: {posts: collection(visible), year, path: year ? 'archives/' + year + '/' : 'archives/'}, moment,
    date: (date, format) => moment(date).format(format),
    url_for: url => url.startsWith('/') ? url : '/' + url,
    __: value => value
  });
  return '<!doctype html><html lang="zh-CN" data-language="zh"><head><title>文章 | LEEcDiang</title><meta name="theme-color"></head><body>' +
    '<button id="color-mode"></button><button id="language-mode"><span class="language-code">EN</span></button>' +
    '<main class="studio-main btc-archive-index" id="main-content">' + content + '</main></body></html>';
}

// Execute the actual templates and runtime scripts with a small DOM/event model.
// This checks application state and navigation contracts, not browser layout.
function environment({url = 'https://site.test/archives/', language = 'zh', year} = {}) {
  const $ = cheerio.load(template(year));
  const listeners = new WeakMap(), enhanced = new WeakSet(), historyCalls = [], transitions = [];
  const location = new URL(url);
  const history = Object.fromEntries(['pushState', 'replaceState'].map(method => [method, (_, __, url) => {
    historyCalls.push({method, url: String(url)}); location.href = String(url);
  }]));
  const listen = (node, type, fn) => {
    if (!listeners.has(node)) listeners.set(node, new Map());
    const events = listeners.get(node);
    if (!events.has(type)) events.set(type, []);
    events.get(type).push(fn);
  };
  function fire(node, type, props = {}) {
    const event = {type, target: node, currentTarget: node, defaultPrevented: false, button: 0,
      preventDefault() { this.defaultPrevented = true; }, ...props};
    for (const fn of listeners.get(node)?.get(type) || []) fn(event);
    return event;
  }
  const attribute = (node, key, value) => value === undefined ? ($(node).attr(key) ?? null) : $(node).attr(key, String(value));
  const camelAttribute = key => 'data-' + key.replace(/[A-Z]/g, c => '-' + c.toLowerCase());
  let document;
  function enhance(node) {
    if (!node || enhanced.has(node)) return node || null;
    enhanced.add(node);
    Object.defineProperty(node, 'parentElement', {get: () => node.parent?.nodeType === 1 ? enhance(node.parent) : null});
    Object.defineProperty(node, 'textContent', {get: () => $.text([node]), set: value => { $(node).text(String(value)); }});
    if (node.nodeType === 3) {
      Object.defineProperty(node, 'nodeValue', {get: () => node.data, set: value => { node.data = value; }});
      return node;
    }
    if (node.nodeType !== 1) return node;
    Object.defineProperty(node, 'childNodes', {get: () => node.children.map(enhance)});
    Object.defineProperty(node, 'dataset', {value: new Proxy({}, {
      get: (_, key) => $(node).attr(camelAttribute(key)),
      set: (_, key, value) => { $(node).attr(camelAttribute(key), String(value)); return true; },
      deleteProperty: (_, key) => { $(node).removeAttr(camelAttribute(key)); return true; }
    })});
    for (const prop of ['id', 'className', 'title', 'lang', 'content', 'dateTime']) {
      const name = {className: 'class', dateTime: 'datetime'}[prop] || prop;
      Object.defineProperty(node, prop, {get: () => attribute(node, name) || '', set: value => attribute(node, name, value)});
    }
    Object.defineProperty(node, 'value', {get: () => attribute(node, 'value') || '', set: value => attribute(node, 'value', value)});
    Object.defineProperty(node, 'hidden', {get: () => node.hasAttribute('hidden'), set: value => value ? node.setAttribute('hidden', '') : node.removeAttribute('hidden')});
    Object.defineProperty(node, 'innerHTML', {get: () => $(node).html(), set: value => { $(node).html(value); }});
    node.getAttribute = key => attribute(node, key);
    node.setAttribute = (key, value) => attribute(node, key, value);
    node.hasAttribute = key => $(node).attr(key) !== undefined;
    node.removeAttribute = key => $(node).removeAttr(key);
    node.querySelector = selector => enhance($(node).find(selector).get(0));
    node.querySelectorAll = selector => $(node).find(selector).toArray().map(enhance);
    node.closest = selector => enhance($(node).closest(selector).get(0));
    node.matches = selector => $(node).is(selector);
    node.append = child => $(node).append(child);
    node.after = child => $(node).after(child);
    node.addEventListener = (type, fn) => listen(node, type, fn);
    node.dispatchEvent = event => fire(node, event.type, event);
    node.click = () => fire(node, 'click');
    node.focus = options => { document.activeElement = node; node.focusOptions = options; };
    node.scrollIntoView = options => { node.scrollOptions = options; };
    node.classList = {
      contains: name => $(node).hasClass(name), add: name => $(node).addClass(name), remove: name => $(node).removeClass(name),
      toggle: (name, on) => $(node).toggleClass(name, on)
    };
    return node;
  }
  document = {
    documentElement: enhance($('html').get(0)), body: enhance($('body').get(0)), title: '文章 | LEEcDiang', styleSheets: [],
    querySelector: selector => enhance($(selector).get(0)),
    querySelectorAll: selector => $(selector).toArray().map(enhance),
    getElementById: id => enhance($('[id]').filter((_, node) => node.attribs.id === id).get(0)),
    createElement: tag => enhance($('<' + tag + '>').get(0)),
    addEventListener(type, fn) { listen(this, type, fn); },
    createTreeWalker(root, _, filter) {
      const queue = [];
      function walk(node) {
        for (const raw of node.children || []) {
          const child = enhance(raw);
          if (![1, 3].includes(child.nodeType)) continue;
          if (filter.acceptNode(child) === 2) continue;
          queue.push(child); walk(child);
        }
      }
      walk(root);
      return {currentNode: root, nextNode() { this.currentNode = queue.shift(); return Boolean(this.currentNode); }};
    }
  };
  document.documentElement.dataset.language = language;
  document.documentElement.lang = language === 'en' ? 'en' : 'zh-CN';
  const window = {
    StudioThemeState: {preference: 'light', select() {}, sync() {}},
    StudioLanguagePreference: {key: 'leecdiang-language', read: () => language},
    StudioMotion: {instant: () => false, transitionList(container, mutate) { transitions.push(container); mutate(); }},
    addEventListener(type, fn) { listen(this, type, fn); },
    dispatchEvent(event) { return fire(this, event.type, event); }
  };
  const context = vm.createContext({window, document, location, history, URL, URLSearchParams,
    Node: {TEXT_NODE: 3}, NodeFilter: {SHOW_ELEMENT: 1, SHOW_TEXT: 4, FILTER_ACCEPT: 1, FILTER_REJECT: 2},
    matchMedia: () => ({matches: false, addEventListener() {}}), getComputedStyle: () => ({getPropertyValue: () => '#ffffff'}),
    setTimeout, clearTimeout, localStorage: {setItem() {}},
    Event: class { constructor(type) { this.type = type; } },
    CustomEvent: class { constructor(type, props) { this.type = type; Object.assign(this, props); } }
  });
  vm.runInContext(read('source/js/site-language.js'), context);
  vm.runInContext(read('source/js/studio.js'), context);
  vm.runInContext(read('source/js/studio-archive.js'), context);
  fire(document, 'DOMContentLoaded');
  const query = selector => document.querySelector(selector);
  const all = selector => document.querySelectorAll(selector);
  return {document, window, location, historyCalls, transitions, fire, query, all,
    input: query('#archive-query'), output: query('.register-status'),
    visible: () => all('.register-year li').filter(row => !row.hidden),
    inputText(value, props) { const input = query('#archive-query'); input.value = value; return fire(input, 'input', props); },
    pop(url) { location.href = new URL(url, location).href; fire(window, 'popstate'); }
  };
}

test('server-rendered register has one topic navigation, three text-only selections and complete chronological article links', () => {
  const $ = cheerio.load(template());
  assert.equal($('.register-tools[inert]').length, 1);
  assert.equal($('.register-categories').length, 1);
  assert.deepEqual($('.register-categories a').map((_, a) => $(a).attr('data-section')).get(), ['all', 'technology', 'everyday', 'photography']);
  assert.deepEqual($('.register-selected li').map((_, li) => $(li).text().trim()).get(), ['四种 RDMA 操作', '大模型推理', '八千里路']);
  assert.equal($('.register-selected img,.register-selected svg,.register-selected iframe,.archive-month').length, 0);
  assert.equal($('.register-selected a[href]').length, 3);
  assert.equal($('.register-year h2').length, new Set(posts.map(post => post.date.year())).size);
  assert.equal($('.register-year li:not([hidden]) a[href]').length, posts.length);
  assert.equal($('.register-year li .archive-copy[lang]').length, posts.length);
  const dates = $('.register-row time').map((_, el) => Date.parse($(el).attr('datetime'))).get();
  assert.deepEqual(dates, [...dates].sort((a, b) => b - a));
});

test('a missing curated article fails rendering instead of publishing a broken selection', () => {
  assert.throws(() => template(undefined, {selected: [{slug: 'no-such-published-post'}]}), /does not match a published article/);
});

test('year archives omit featured articles while retaining their own searchable index', () => {
  const e = environment({year: 2025, url: 'https://site.test/archives/2025/'});
  assert.equal(e.all('.register-selected li').length, 0);
  assert.ok(e.visible().length > 0);
  assert.ok(e.visible().every(row => row.querySelector('time').dateTime.startsWith('2025')));
});

test('initial category and search combine, and descriptions remain searchable without visible excerpts', () => {
  const e = environment({url: 'https://site.test/archives/?category=technology&q=4%20KiB'});
  assert.equal(e.visible().length, 1);
  assert.match(e.visible()[0].textContent, /四种 RDMA 操作/);
  assert.equal(e.all('.archive-excerpt').length, 0);
  assert.equal(e.query('.register-categories [data-section="technology"]').getAttribute('aria-current'), 'true');
  assert.match(e.output.textContent, /1/);
  assert.equal(e.historyCalls.length, 0);
});

test('Chinese IME text waits for compositionend, then updates result and URL once', () => {
  const e = environment();
  const initial = e.visible().length;
  e.fire(e.input, 'compositionstart');
  e.inputText('八千', {isComposing: true});
  assert.equal(e.visible().length, initial);
  assert.equal(e.historyCalls.length, 0);
  e.input.value = '八千里路';
  e.fire(e.input, 'compositionend');
  assert.equal(e.visible().length, 1);
  assert.match(e.visible()[0].textContent, /八千里路/);
  assert.equal(e.location.searchParams.get('q'), '八千里路');
  assert.equal(e.historyCalls[0].method, 'replaceState');
  e.fire(e.input, 'input');
  assert.equal(e.historyCalls.length, 1);
});

test('full-width query searches real article metadata; unmatched input exposes a reset', () => {
  const e = environment();
  e.query('.register-search-toggle').click();
  e.inputText('４　ＫｉＢ');
  assert.equal(e.visible().length, 1);
  assert.match(e.visible()[0].textContent, /四种 RDMA 操作/);
  e.inputText('no such article xyz');
  assert.equal(e.visible().length, 0);
  assert.equal(e.query('.register-empty').hidden, false);
  e.query('.register-empty button').click();
  assert.equal(e.visible().length, posts.length);
  assert.equal(e.input.value, '');
  assert.equal(e.document.activeElement, e.input);
  assert.equal(e.location.searchParams.has('q'), false);
});

test('category links combine with the current query and keep all curated links available', () => {
  const e = environment({url: 'https://site.test/archives/?q=胶片'});
  const event = e.fire(e.query('.register-categories [data-section="photography"]'), 'click');
  assert.equal(event.defaultPrevented, true);
  assert.ok(e.visible().length > 0);
  assert.ok(e.visible().every(row => row.dataset.section === 'photography'));
  assert.equal(e.location.searchParams.get('category'), 'photography');
  assert.equal(e.location.searchParams.get('q'), '胶片');
  assert.equal(e.transitions.at(-1), e.query('.register-results'));
  assert.equal(new URL(e.query('.register-categories [data-section="everyday"]').getAttribute('href')).searchParams.get('q'), '胶片');
  assert.equal(e.all('.register-selected li').length, 3);
});

test('modified and middle portal clicks retain native navigation without mutating current filters', () => {
  for (const props of [{button: 1}, {ctrlKey: true}, {metaKey: true}, {shiftKey: true}, {altKey: true}]) {
    const e = environment();
    const before = e.location.href;
    const event = e.fire(e.query('.register-categories [data-section="photography"]'), 'click', props);
    assert.equal(event.defaultPrevented, false);
    assert.equal(e.location.href, before);
    assert.equal(e.historyCalls.length, 0);
    assert.equal(e.visible().length, posts.length);
  }
});

test('browser history restores query, selected entrance, counts and empty-year visibility', () => {
  const e = environment();
  e.query('.register-categories [data-section="everyday"]').click();
  const practiceCount = e.visible().length;
  assert.ok(practiceCount > 0 && practiceCount < posts.length);
  e.pop('/archives/?category=photography&q=八千里路');
  assert.equal(e.input.value, '八千里路');
  assert.equal(e.visible().length, 1);
  assert.equal(e.query('.register-categories [data-section="photography"]').getAttribute('aria-current'), 'true');
  const oldYear = e.query('#archive-year-2025').parentElement;
  assert.equal(oldYear.hidden, true);
  assert.equal(e.query('#archive-year-2026').parentElement.hidden, false);
  assert.equal(e.query('#register-search').hidden, false);
  e.pop('/archives/');
  assert.equal(e.visible().length, posts.length);
  assert.equal(oldYear.hidden, false);
  assert.equal(e.query('.register-categories [data-section="all"]').getAttribute('aria-current'), 'true');
  assert.equal(e.all('.register-categories [aria-current]').length, 1);
  assert.equal(e.query('#register-search').hidden, true);
});

test('language switching translates curated copy and live counts while preserving original article titles', () => {
  const e = environment({url: 'https://site.test/archives/?category=technology&q=4%20KiB'});
  const original = e.visible()[0].querySelector('.archive-copy').textContent;
  e.window.StudioLanguage.set('en');
  assert.equal(e.query('#selected-heading').textContent, 'Selected Works');
  assert.equal(e.query('.register-selected a').textContent, 'Four RDMA operations');
  assert.equal(e.query('.register-categories [data-section="everyday"]').textContent, 'Practice');
  assert.match(e.output.textContent, /^1 articles? found$/);
  assert.equal(e.visible()[0].querySelector('.archive-copy').textContent, original);
  e.window.StudioLanguage.set('zh');
  assert.equal(e.query('.register-selected a').textContent, '四种 RDMA 操作');
  assert.equal(e.visible().length, 1);
  assert.equal(e.location.searchParams.get('q'), '4 KiB');
  assert.equal(e.historyCalls.length, 0);
});

test('English first load has complete UI labels and Chinese original-content language', () => {
  const e = environment({language: 'en'});
  assert.equal(e.query('.register-categories [data-section="photography"]').textContent, 'Photography');
  assert.equal(e.query('.archive-copy').getAttribute('lang'), 'zh-CN');
  assert.equal(e.input.getAttribute('placeholder'), 'Search articles');
});

test('search toggles, Escape respects IME, and closing clears only the query and restores focus', () => {
  const e = environment({language: 'en', url: 'https://site.test/archives/?category=technology'});
  const toggle = e.query('.register-search-toggle');
  assert.equal(e.query('.register-tools').hasAttribute('inert'), false);
  assert.equal(toggle.getAttribute('aria-expanded'), 'false');
  assert.equal(e.all('#archive-query').length, 1);
  toggle.click();
  assert.equal(e.document.activeElement, e.input);
  assert.equal(toggle.getAttribute('aria-label'), 'Close search');
  e.inputText('RDMA');
  e.fire(e.input, 'keydown', {key: 'Escape', isComposing: true});
  assert.equal(e.input.value, 'RDMA');
  e.fire(e.input, 'keydown', {key: 'Escape'});
  assert.equal(e.input.value, '');
  assert.equal(e.document.activeElement, toggle);
  assert.equal(toggle.getAttribute('aria-expanded'), 'false');
  assert.equal(toggle.getAttribute('aria-label'), 'Search articles');
  assert.equal(e.location.searchParams.get('category'), 'technology');
  assert.equal(e.location.searchParams.has('q'), false);
});

test('filtering a dated route preserves its pathname and unrelated URL parameters', () => {
  const e = environment({year: 2026, url: 'https://site.test/archives/2026/?ref=example'});
  e.query('.register-categories [data-section="technology"]').click();
  e.inputText('RDMA');
  assert.equal(e.location.pathname, '/archives/2026/');
  assert.equal(e.location.searchParams.get('ref'), 'example');
  assert.equal(e.location.searchParams.get('category'), 'technology');
  assert.equal(e.location.searchParams.get('q'), 'RDMA');
});
