'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// Deterministic browser-lifecycle model. These tests verify event behavior;
// browser cache reuse, rendering and actual iOS navigation need device review.
function environment({reduced = false, connection, stalledAnimation = false} = {}) {
  let now = 0, serial = 0;
  const timers = new Map(), docEvents = new Map(), winEvents = new Map();
  const requests = [], links = [], navigations = [], animations = [];
  const stored = new Map();
  const location = {href: 'https://site.test/', origin: 'https://site.test', pathname: '/', search: '', assign: href => navigations.push(href)};
  const root = {dataset: {input: 'pointer'}, hasAttribute: attr => attr.replace(/^data-/, '').replace(/-([a-z])/g, (_, c) => c.toUpperCase()) in root.dataset};
  const setTimeout = (fn, delay = 0) => { const id = ++serial; timers.set(id, {at: now + delay, fn}); return id; };
  const clearTimeout = id => timers.delete(id);
  const register = map => (type, fn) => { if (!map.has(type)) map.set(type, []); map.get(type).push(fn); };
  const main = {
    getAnimations() { this.lastEntry = root.dataset.routeEnter; return []; },
    animate(frames, options) {
      let resolve, reject;
      const animation = {frames, options, finished: new Promise((a, b) => { resolve = a; reject = b; }), cancel: () => reject(new Error('cancelled')), finish: () => resolve()};
      animations.push(animation);
      if (!stalledAnimation) setTimeout(resolve, options.duration);
      return animation;
    }
  };
  const document = {
    documentElement: root, hidden: false, readyState: 'complete', head: {append: node => links.push(node)},
    getElementById: () => main, querySelectorAll: () => [{href: 'https://site.test/assets/studio/style.shared.css'}],
    addEventListener: register(docEvents),
    createElement(tag) {
      if (tag !== 'template') return {};
      return {innerHTML: '', content: {querySelectorAll: () => [
        {getAttribute: () => '/assets/studio/style.shared.css'},
        {getAttribute: () => '/assets/studio/about.unique.css'},
        {getAttribute: () => 'https://foreign.test/style.css'}
      ]}};
    }
  };
  const fetch = (href, options) => new Promise((resolve, reject) => {
    requests.push({href, options, resolve, reject});
    options.signal.addEventListener('abort', () => reject(new Error('aborted')));
  });
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../source/js/studio-navigation.js'), 'utf8'), {
    document, location, window: {addEventListener: register(winEvents)}, navigator: {connection},
    sessionStorage: {getItem: k => stored.get(k), setItem: (k, v) => stored.set(k, v), removeItem: k => stored.delete(k)},
    matchMedia: () => ({matches: reduced, addEventListener() {}}),
    fetch, URL, AbortController, TextDecoder, setTimeout, clearTimeout, Date
  });
  async function flush() { for (let i = 0; i < 8; i++) await Promise.resolve(); }
  async function tick(ms) {
    const end = now + ms;
    while (true) {
      const next = [...timers].sort((a, b) => a[1].at - b[1].at)[0];
      if (!next || next[1].at > end) break;
      now = next[1].at; timers.delete(next[0]); next[1].fn(); await flush();
    }
    now = end; await flush();
  }
  function event(type, href = '/about/', props = {}, win = false) {
    const anchor = {href: new URL(href, location.href).href, target: '', hasAttribute: () => false, contains: () => false, ...props.anchor};
    const evt = {type, button: 0, defaultPrevented: false, relatedTarget: null, target: {closest: () => anchor}, preventDefault() { this.defaultPrevented = true; }, ...props};
    for (const fn of (win ? winEvents : docEvents).get(type) || []) fn(evt);
    return evt;
  }
  async function resolve(index = requests.length - 1, changes = {}) {
    let read = false;
    const bytes = new TextEncoder().encode('<html><head></head><body class="studio-site"><img src="/big-photo.jpg"></body></html>');
    requests[index].resolve({ok: true, url: requests[index].href, headers: {get: key => key === 'content-type' ? 'text/html; charset=utf-8' : null},
      body: {getReader: () => ({read: async () => { if (read) return {done: true}; read = true; return {value: bytes, done: false}; }, releaseLock() {}})},
      text: async () => '<html><head></head><body class="studio-site"><img src="/big-photo.jpg"></body></html>', ...changes});
    await flush();
  }
  async function warm(href = '/about/') { event('pointerover', href); await tick(90); await resolve(); }
  return {main, event, tick, resolve, warm, requests, links, navigations, animations, document, root, stored, flush};
}

test('cold click remains native and never starts a blocking fetch', async () => {
  const e = environment();
  const click = e.event('click');
  await e.tick(1000);
  assert.equal(click.defaultPrevented, false);
  assert.equal(e.requests.length, 0);
  assert.equal(e.navigations.length, 0);
});

test('an unresolved pointer-intent fetch does not delay a tap', async () => {
  const e = environment();
  e.event('pointerdown');
  const click = e.event('click');
  assert.equal(e.requests.length, 1);
  assert.equal(click.defaultPrevented, false);
  assert.equal(e.animations.length, 0);
});

test('brief hover is ignored; deliberate intent requests only local HTML and low-priority CSS', async () => {
  const e = environment();
  e.event('pointerover'); await e.tick(89);
  assert.equal(e.requests.length, 0);
  e.event('pointerout'); await e.tick(20);
  assert.equal(e.requests.length, 0);
  await e.warm();
  assert.equal(e.requests[0].options.priority, 'low');
  assert.deepEqual(e.links.map(l => [l.rel, l.as, l.href]), [['prefetch', 'style', 'https://site.test/assets/studio/about.unique.css']]);
});

test('moving from a link icon to its text preserves the original hover intent', async () => {
  const e = environment();
  e.event('pointerover'); await e.tick(50);
  e.event('pointerover', '/about/', {anchor: {contains: () => true}, relatedTarget: {}});
  await e.tick(40);
  assert.equal(e.requests.length, 1);
});

test('ordinary warm navigation retains the short departure', async () => {
  const e = environment(); await e.warm();
  const click = e.event('click');
  assert.equal(click.defaultPrevented, true);
  await e.tick(149); assert.equal(e.navigations.length, 0);
  await e.tick(1); assert.deepEqual(e.navigations, ['https://site.test/about/']);
  assert.equal(JSON.parse(e.stored.get('studio-route-entry')).path, '/about/');
  assert.equal(e.stored.has('studio-edge-about'),false);
});

test('a committed edge hands off immediately with the same forward arrival on cold and warm links', async () => {
  for (const warm of [false, true]) {
    const e = environment();
    if (warm) await e.warm();
    e.root.dataset.edgeAbout = '';
    assert.equal(e.event('click').defaultPrevented, false);
    assert.equal(e.animations.length, 0);
    const {path, edge} = JSON.parse(e.stored.get('studio-route-entry'));
    assert.deepEqual({path, edge}, {path:'/about/', edge:'forward'});
    assert.ok(e.stored.has('studio-edge-about'));
  }
});

test('animation completion loss cannot strand a warmed link', async () => {
  const e = environment({stalledAnimation: true}); await e.warm();
  e.event('click'); await e.tick(180);
  assert.deepEqual(e.navigations, ['https://site.test/about/']);
});

test('Escape cancels departure and clears transient states', async () => {
  const e = environment(); await e.warm();
  e.event('click'); e.event('keydown', '/', {key: 'Escape'}); await e.tick(300);
  assert.equal(e.navigations.length, 0);
  assert.equal(e.root.hasAttribute('data-route-leaving'), false);
});

test('a cold second click cancels an earlier warmed departure', async () => {
  const e = environment(); await e.warm();
  e.event('click'); const second = e.event('click', '/archives/'); await e.tick(300);
  assert.equal(second.defaultPrevented, false);
  assert.equal(e.navigations.length, 0);
  assert.equal(e.root.hasAttribute('data-route-leaving'), false);
});

test('keyboard and reduced-motion navigation remain instant while research art has its own policy', async () => {
  for (const mode of ['keyboard', 'reduced']) {
    const e = environment({reduced: mode === 'reduced'}); await e.warm();
    if (mode === 'keyboard') e.root.dataset.input = 'keyboard';
    assert.equal(e.event('click').defaultPrevented, false);
    assert.equal(e.animations.length, 0);
  }
});

test('modifier keys, downloads, external links and same-document anchors stay native', async () => {
  const e = environment(); await e.warm();
  for (const [href, props] of [['/about/', {metaKey: true}], ['/about/', {ctrlKey: true}], ['/about/', {anchor: {target: '_blank'}}], ['/about/', {anchor: {hasAttribute: k => k === 'download'}}], ['https://other.test/about/', {}], ['/#research', {}]]) {
    assert.equal(e.event('click', href, props).defaultPrevented, false);
  }
  assert.equal(e.animations.length, 0);
});

test('save-data, slow connections and hidden pages suppress speculation', async () => {
  for (const connection of [{saveData: true}, {effectiveType: '3g'}]) {
    const e = environment({connection}); e.event('pointerover'); await e.tick(100); e.event('pointerdown');
    assert.equal(e.requests.length, 0);
  }
  const e = environment(); e.document.hidden = true; e.event('focusin'); await e.tick(1);
  assert.equal(e.requests.length, 0);
});

test('prefetch concurrency and per-document network budget are bounded', async () => {
  const e = environment();
  for (let i = 0; i < 4; i++) e.event('pointerdown', `/route-${i}/`);
  assert.equal(e.requests.length, 2);
  await e.resolve(0); await e.resolve(1);
  for (let i = 2; i < 10; i++) { e.event('pointerdown', `/route-${i}/`); if (e.requests.length <= 6) await e.resolve(); }
  assert.equal(e.requests.length, 6);
});

test('timeout, failed fetch and non-HTML responses never make a link wait', async () => {
  const e = environment(); e.event('pointerdown'); await e.tick(5000);
  assert.equal(e.requests[0].options.signal.aborted, true);
  assert.equal(e.event('click').defaultPrevented, false);
  e.event('pointerdown'); await e.resolve(1, {ok: false});
  assert.equal(e.event('click').defaultPrevented, false);
  e.event('pointerdown'); await e.resolve(2, {headers: {get: () => 'application/pdf'}});
  assert.equal(e.event('click').defaultPrevented, false);
});

test('rejected response headers abort the body before it is read', async () => {
  const e = environment(); e.event('pointerdown');
  await e.resolve(0, {headers: {get: key => key === 'content-type' ? 'text/html' : '2000000'}, text: () => assert.fail('Body must not be consumed')});
  assert.equal(e.requests[0].options.signal.aborted, true);
  assert.equal(e.event('click').defaultPrevented, false);
});

test('browsers without readable response streams keep native navigation', async () => {
  const e = environment(); e.event('pointerdown');
  await e.resolve(0, {body: null, text: () => assert.fail('Unbounded body must not be consumed')});
  assert.equal(e.requests[0].options.signal.aborted, true);
  assert.equal(e.event('click').defaultPrevented, false);
});

test('streamed HTML over the byte budget is cancelled even without Content-Length', async () => {
  const e = environment(); e.event('pointerdown');
  let reads = 0, cancelled = false, released = false;
  await e.resolve(0, {body: {getReader: () => ({
    read: async () => ({value: new Uint8Array(700000), done: ++reads > 3}),
    cancel: async () => { cancelled = true; }, releaseLock: () => { released = true; }
  })}});
  assert.equal(reads, 2);
  assert.ok(cancelled && released);
  assert.equal(e.requests[0].options.signal.aborted, true);
  assert.equal(e.event('click').defaultPrevented, false);
});

test('small complete streamed HTML warms a link without waiting for styles', async () => {
  const e = environment(); e.event('pointerdown');
  let reads = 0;
  const html = new TextEncoder().encode('<html><head></head><body class="studio-site">完整页面</body></html>');
  await e.resolve(0, {body: {getReader: () => ({
    read: async () => ++reads === 1 ? {value: html, done: false} : {done: true},
    releaseLock() {}
  })}});
  assert.equal(e.requests[0].options.signal.aborted, false);
  assert.equal(e.event('click').defaultPrevented, true);
  await e.tick(150);
  assert.equal(e.navigations.length, 1);
});

test('hidden/pagehide cancels pending work and bfcache restore removes leave state', async () => {
  const e = environment(); e.event('pointerdown'); e.document.hidden = true; e.event('visibilitychange'); await e.flush();
  assert.equal(e.requests[0].options.signal.aborted, true);
  e.document.hidden = false; await e.warm(); e.event('click');
  e.event('pagehide', '/', {}, true); e.event('pageshow', '/', {persisted: true}, true); await e.tick(300);
  assert.equal(e.root.hasAttribute('data-route-leaving'), false);
  assert.equal(e.navigations.length, 0);
});

test('history restoration consumes the mirror arrival once', () => {
  const e = environment();
  e.stored.set('studio-route-entry', JSON.stringify({path:'/', at:Date.now(), edge:'back'}));
  e.event('pageshow', '/', {persisted:true}, true);
  assert.equal(e.main.lastEntry, 'back');
  assert.equal(e.stored.has('studio-route-entry'), false);
  assert.equal(e.root.hasAttribute('data-route-enter'), false);
});
