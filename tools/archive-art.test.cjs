'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../source/js/studio-archive-art.js'), 'utf8');

function environment({intersection = true} = {}) {
  const events = new Map();
  const frames = new Map();
  let nextFrame = 0;
  let intersect;
  let english = false;
  const root = (top = 100) => {
    const attrs = new Map();
    const listeners = new Map();
    const button = {hidden: true, setAttribute: (name, value) => attrs.set(name, value), addEventListener: (event, listener) => listeners.set(event, listener)};
    const node = {
      dataset: {}, top, attrs, button, listeners,
      hasAttribute: name => name === 'data-art-ready' && 'artReady' in node.dataset,
      querySelector: () => button,
      getBoundingClientRect: () => ({top: node.top, bottom: node.top + 200, left: 0, right: 400})
    };
    return node;
  };
  const roots = [root(), root(1200)];
  const document = {
    hidden: false,
    querySelectorAll: () => roots,
    addEventListener: (event, listener) => events.set(event, listener)
  };
  const window = {
    innerWidth: 1000, innerHeight: 800,
    addEventListener: (event, listener) => events.set(event, listener),
    StudioLanguage: {t: text => english ? ({'播放图解动画': 'Play diagram animation', '暂停图解动画': 'Pause diagram animation'})[text] : text}
  };
  if (intersection) window.IntersectionObserver = class {
    constructor(callback) { intersect = callback; }
    observe() {}
  };
  const context = vm.createContext({
    document, window, IntersectionObserver: window.IntersectionObserver,
    requestAnimationFrame: callback => { frames.set(++nextFrame, callback); return nextFrame; },
    cancelAnimationFrame: id => frames.delete(id)
  });
  vm.runInContext(source, context);
  return {
    roots, document, events, frames,
    intersection: (i, visible) => intersect([{target: roots[i], isIntersecting: visible}]),
    click: i => roots[i].listeners.get('click')(),
    language: () => { english = true; events.get('studio:language')(); },
    flush: () => { const work = [...frames.values()]; frames.clear(); work.forEach(callback => callback()); },
    runAgain: () => vm.runInContext(source, context)
  };
}

test('illustrations run independently only in view and preserve manual pause across tab and page restores', () => {
  const env = environment();
  const [first, second] = env.roots;
  assert.equal(first.dataset.artRunning, 'false');
  env.intersection(0, true);
  env.intersection(1, true);
  assert.equal(first.dataset.artRunning, 'true');
  assert.equal(second.dataset.artRunning, 'true');
  env.click(0);
  assert.equal(first.dataset.artRunning, 'false');
  assert.equal(second.dataset.artRunning, 'true');
  assert.equal(first.attrs.get('aria-label'), '播放图解动画');

  env.document.hidden = true;
  env.events.get('visibilitychange')();
  assert.equal(second.dataset.artRunning, 'false');
  second.top = 100;
  env.document.hidden = false;
  env.events.get('visibilitychange')();
  assert.equal(first.dataset.artRunning, 'false');
  assert.equal(second.dataset.artRunning, 'true');
  env.events.get('pagehide')();
  assert.equal(second.dataset.artRunning, 'false');
  env.events.get('pageshow')();
  assert.equal(first.dataset.artRunning, 'false');
  assert.equal(second.dataset.artRunning, 'true');
  env.click(0);
  assert.equal(first.dataset.artRunning, 'true');
  env.intersection(0, false);
  assert.equal(first.dataset.artRunning, 'false');
  assert.equal(env.frames.size, 0, 'IntersectionObserver mode never schedules animation frames');
});

test('without IntersectionObserver, scroll is coalesced and leaving a page cancels pending geometry work', () => {
  const env = environment({intersection: false});
  const [first, second] = env.roots;
  assert.equal(first.dataset.artRunning, 'true');
  assert.equal(second.dataset.artRunning, 'false');
  first.top = -300;
  second.top = 200;
  env.events.get('scroll')();
  env.events.get('scroll')();
  env.events.get('resize')();
  assert.equal(env.frames.size, 1);
  env.flush();
  assert.equal(first.dataset.artRunning, 'false');
  assert.equal(second.dataset.artRunning, 'true');
  env.events.get('scroll')();
  env.events.get('pagehide')();
  assert.equal(env.frames.size, 0);
  assert.equal(second.dataset.artRunning, 'false');
  env.events.get('scroll')();
  assert.equal(env.frames.size, 0);
  env.events.get('pageshow')();
  assert.equal(second.dataset.artRunning, 'true');
});

test('language changes keep pause intent, and a duplicate script does not reset it', () => {
  const env = environment();
  env.intersection(0, true);
  env.click(0);
  env.language();
  assert.equal(env.roots[0].attrs.get('aria-label'), 'Play diagram animation');
  assert.equal(env.roots[1].attrs.get('aria-label'), 'Pause diagram animation');
  env.runAgain();
  assert.equal(env.roots[0].dataset.artPaused, 'true');
  assert.equal(env.roots[0].dataset.artRunning, 'false');
});
