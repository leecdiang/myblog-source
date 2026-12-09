'use strict';

const assert = require('node:assert/strict');
const {test} = require('node:test');
const {setMaxListeners} = require('node:events');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../source/js/studio-research-art.js'), 'utf8');
const observations = JSON.parse(fs.readFileSync(path.join(__dirname, '../theme-assets/research/observations.json'), 'utf8'));

// Exercise the real renderer and its event lifecycle with deterministic browser
// boundaries. These tests do not substitute for Safari/device rendering checks.
function environment({reduced = false, coarse = false, observers = true, responses = [], zeroSize = false, canvasFailure} = {}) {
  let now = 0, next = 0, requests = 0;
  const frames = new Map(), timers = new Map(), intersections = [], resizes = [], warnings = [];
  function target(extra = {}) {
    const listeners = new Map();
    return Object.assign({
      addEventListener(type, listener, options = {}) {
        if (options.signal?.aborted) return;
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type).add(listener);
        if (options.signal) {
          setMaxListeners(100, options.signal);
          options.signal.addEventListener('abort', () => listeners.get(type)?.delete(listener), {once: true});
        }
      },
      emit(type, properties = {}) {
        const event = {preventDefault() { this.defaultPrevented = true; }, ...properties};
        for (const listener of listeners.get(type) || []) listener(event);
        return event;
      }
    }, extra);
  }
  const document = target({hidden: false, activeElement: null, documentElement: {dataset: {color: 'light', language: 'en'}}, currentScript: {dataset: {researchSource: '/observations.hash.json'}}});
  function node(extra = {}) {
    return target({dataset: {}, hidden: false, attributes: {}, setAttribute(name, value) {this.attributes[name] = value;}, focus() {document.activeElement = this;}, ...extra});
  }
  function makePlate(key, top) {
    const state = {paints: 0, throwRender: false, failure: key === 'refbound' ? canvasFailure : null};
    const context = new Proxy({
      clearRect() {
        if (state.throwRender) throw new Error('Simulated renderer/context failure');
        state.paints++;
      }
    }, {get(object, name) {return object[name] ?? (() => {});}});
    const canvas = node({width: 300, height: 150, getContext() {
      if (state.failure === 'throw') throw new Error('Canvas creation failed');
      return state.failure === 'null' ? null : context;
    }});
    const ratio = node();
    const button = node({hidden: true, dataset: {studyName: key}, querySelector: selector => selector === 'canvas' ? canvas : ratio});
    const fallback = node();
    const title = node();
    const captions = (key === 'asv' ? ['stability', 'transition', 'instability'] : ['constraint', 'regroup', 'finish'])
      .map(phase => node({dataset: {artPhase: phase}}));
    const box = node({clientWidth: zeroSize ? 0 : 560, clientHeight: zeroSize ? 0 : 290, top,
      getBoundingClientRect() {return {top: this.top, bottom: this.top + this.clientHeight, left: 0, right: this.clientWidth, width: this.clientWidth, height: this.clientHeight};}});
    const elements = {'.research-playback': button, '.research-window': box, '.research-fallback': fallback, '.research-title-still': title};
    const element = node({dataset: {researchArt: key}, querySelector: selector => elements[selector], querySelectorAll: () => captions});
    return {element, box, button, fallback, title, canvas, state, ratio, captions};
  }
  const plates = [makePlate('refbound', 200), makePlate('asv', 510)];
  const exhibition = {querySelectorAll: () => plates.map(plate => plate.element), getBoundingClientRect: () => ({top: 100, bottom: 850, left: 0, right: 560, width: 560, height: 750})};
  document.querySelector = selector => selector === '.about-studies' ? exhibition : null;
  class IntersectionObserver {
    constructor(callback, options) {this.callback = callback; this.options = options; this.targets = new Set(); intersections.push(this);}
    observe(element) {this.targets.add(element);}
    disconnect() {this.targets.clear();}
    emit(element, visible) {if (this.targets.has(element)) this.callback([{target: element, isIntersecting: visible, intersectionRatio: visible ? 1 : 0}]);}
  }
  class ResizeObserver {
    constructor(callback) {this.callback = callback; this.targets = new Set(); resizes.push(this);}
    observe(element) {this.targets.add(element);}
    disconnect() {this.targets.clear();}
  }
  const window = target(observers ? {IntersectionObserver, ResizeObserver} : {});
  const context = {
    document, window, AbortController, innerWidth: 1200, innerHeight: 900, devicePixelRatio: 3,
    matchMedia: query => target({matches: query.includes('pointer') ? coarse : reduced}),
    getComputedStyle: () => ({getPropertyValue: () => '#333333'}),
    performance: {now: () => now}, console: {warn: (...args) => warnings.push(args)},
    requestAnimationFrame: callback => {const id = ++next; frames.set(id, callback); return id;},
    cancelAnimationFrame: id => frames.delete(id),
    setTimeout: (callback, delay) => {const id = ++next; timers.set(id, {callback, at: now + delay}); return id;},
    clearTimeout: id => timers.delete(id),
    async fetch(url, {signal}) {
      const behavior = responses[requests++];
      if (behavior === 'network') throw new Error('Network interrupted');
      if (behavior === 'hang') return new Promise((resolve, reject) => signal.addEventListener('abort', () => reject(new Error('AbortError')), {once: true}));
      if (typeof behavior === 'function') return behavior(signal);
      return {ok: behavior !== 'http', status: behavior === 'http' ? 503 : 200, json: async () => behavior === 'invalid' ? {version: 1, asv: null} : observations};
    },
    ...(observers ? {IntersectionObserver, ResizeObserver} : {})
  };
  vm.runInNewContext(source, context, {filename: 'studio-research-art.js'});
  const flush = () => new Promise(resolve => setImmediate(resolve));
  function frame(at) {
    now = at;
    const pending = [...frames.values()];
    frames.clear();
    for (const callback of pending) callback(now);
  }
  async function advanceTimers(milliseconds) {
    const end = now + milliseconds;
    while (true) {
      const timer = [...timers].sort((a, b) => a[1].at - b[1].at)[0];
      if (!timer || timer[1].at > end) break;
      now = timer[1].at;
      timers.delete(timer[0]);
      timer[1].callback();
      await flush();
    }
    now = end;
  }
  async function enter() {
    intersections.find(observer => observer.options?.rootMargin)?.emit(exhibition, true);
    await flush();
  }
  function visible(index, value) {
    const plate = plates[index];
    plate.box.top = value ? 200 + 310 * index : 2000;
    intersections.find(observer => observer.options?.threshold)?.emit(plate.box, value);
  }
  return {document, window, plates, frames, timers, warnings, frame, flush, advanceTimers, enter, visible, requests: () => requests};
}

test('research art loads on approach and plays with OS reduced motion; native pause stays enabled', async () => {
  const e = environment({reduced: true});
  assert.equal(e.requests(), 0);
  await e.enter();
  assert.equal(e.requests(), 1);
  for (const {button, fallback} of e.plates) {
    assert.equal(button.hidden, false);
    assert.equal(button.disabled, false);
    assert.equal(fallback.hidden, true);
    assert.match(button.attributes['aria-label'], /^Pause /);
    button.emit('click');
    assert.equal(button.dataset.playback, 'paused');
    assert.match(button.attributes['aria-label'], /^Play /);
  }
  assert.equal(e.frames.size, 0);
  e.plates[0].button.emit('click');
  assert.equal(e.frames.size, 1);
});

test('120 Hz callbacks paint at most 60 fps; coarse-pointer devices paint at most 30 fps', async () => {
  for (const coarse of [false, true]) {
    const e = environment({coarse});
    await e.enter();
    const initial = e.plates[0].state.paints;
    for (let frame = 0; frame <= 120; frame++) e.frame(frame * 1000 / 120);
    const paints = e.plates[0].state.paints - initial;
    assert.ok(paints <= (coarse ? 31 : 61), `${paints} paints`);
    assert.ok(paints >= (coarse ? 29 : 59));
    assert.equal(e.plates[0].canvas.width, coarse ? 840 : 1120);
  }
});

test('foreground 250 ms frames advance the clock and downgrade cost instead of freezing', async () => {
  const e = environment();
  await e.enter();
  e.frame(0);
  for (let t = 250; t <= 4500; t += 250) e.frame(t);
  assert.equal(e.plates[0].element.dataset.phase, 'finish');
  assert.equal(e.plates[0].button.dataset.clock, 'running');
  assert.equal(e.plates[0].canvas.width, 840);
  assert.equal(e.plates[1].element.dataset.phase, 'instability');
});

test('hidden, offscreen and paused studies do no drawing; bfcache return preserves pause and time', async () => {
  const e = environment();
  await e.enter();
  e.frame(0);
  e.frame(500);
  e.plates[1].button.emit('click');
  e.document.hidden = true;
  e.document.emit('visibilitychange');
  const before = e.plates.map(plate => plate.state.paints);
  e.window.emit('studio:theme');
  e.frame(60000);
  assert.deepEqual(e.plates.map(plate => plate.state.paints), before);
  assert.equal(e.frames.size, 0);
  e.window.emit('pagehide', {persisted: true});
  e.document.hidden = false;
  e.window.emit('pageshow', {persisted: true});
  e.frame(60010);
  assert.equal(e.plates[0].element.dataset.phase, 'constraint');
  assert.equal(e.plates[1].button.dataset.playback, 'paused');
  e.visible(0, false);
  assert.equal(e.frames.size, 0);
  const offscreen = e.plates[0].state.paints;
  e.window.emit('studio:theme');
  e.frame(90000);
  assert.equal(e.plates[0].state.paints, offscreen);
  e.visible(0, true);
  e.frame(90010);
  assert.equal(e.plates[0].element.dataset.phase, 'constraint');
  assert.equal(e.frames.size, 1);
});

test('HTTP and malformed-data failures retain figures and retry successfully', async () => {
  const e = environment({responses: ['http', 'invalid']});
  await e.enter();
  assert.equal(e.plates[0].fallback.hidden, false);
  await e.advanceTimers(1000);
  assert.equal(e.requests(), 2);
  await e.advanceTimers(4000);
  assert.equal(e.requests(), 3);
  assert.equal(e.plates[0].fallback.hidden, true);
  assert.equal(e.plates[1].fallback.hidden, true);
  assert.equal(e.warnings.length, 2);
});

test('automatic retries are bounded, and returning online enables another attempt', async () => {
  const e = environment({responses: ['network', 'network', 'network']});
  await e.enter();
  await e.advanceTimers(30000);
  assert.equal(e.requests(), 3);
  assert.equal(e.timers.size, 0);
  e.window.emit('online');
  await e.flush();
  assert.equal(e.requests(), 4);
  assert.equal(e.plates[0].button.hidden, false);
});

test('overflowing normalized values and unknown sign classes keep the fallback and can retry', async () => {
  for (const malformed of ['scale', 'sign']) {
    const data = JSON.parse(JSON.stringify(observations));
    if (malformed === 'scale') data.asv.coordinateScale = 1e-308;
    else data.asv.pairs[0][2] = 2;
    const e = environment({responses: [() => ({ok: true, json: async () => data})]});
    await e.enter();
    assert.equal(e.plates[0].fallback.hidden, false);
    assert.equal(e.plates[1].fallback.hidden, false);
    assert.equal(e.warnings.length, 1);
    await e.advanceTimers(1000);
    assert.equal(e.plates[0].fallback.hidden, true);
    assert.equal(e.plates[1].fallback.hidden, true);
  }
});

test('a stalled fetch times out; leaving the page aborts work and clears retry timers', async () => {
  const e = environment({responses: ['hang', 'hang']});
  await e.enter();
  await e.advanceTimers(12000);
  assert.equal(e.warnings.length, 1);
  await e.advanceTimers(1000);
  assert.equal(e.requests(), 2);
  e.window.emit('pagehide', {persisted: false});
  await e.flush();
  assert.equal(e.frames.size, 0);
  assert.equal(e.timers.size, 0);
  await e.advanceTimers(30000);
  e.window.emit('online');
  assert.equal(e.requests(), 2);
});

test('one rendering failure restores its focused fallback and does not stop the other study', async () => {
  const e = environment();
  await e.enter();
  const [first, second] = e.plates;
  first.button.focus();
  first.state.throwRender = true;
  const before = second.state.paints;
  e.frame(0);
  assert.equal(first.button.hidden, true);
  assert.equal(first.fallback.hidden, false);
  assert.equal(e.document.activeElement, first.fallback);
  assert.equal(first.title.attributes['aria-hidden'], 'false');
  assert.ok(first.captions.every(caption => caption.attributes['aria-hidden'] === 'true'));
  e.frame(100);
  assert.ok(second.state.paints > before);
  first.state.throwRender = false;
  e.window.emit('studio:theme');
  assert.equal(first.button.hidden, false);
  assert.equal(e.document.activeElement, first.button);
});

test('Canvas context loss recovers without a reload, retaining user pause', async () => {
  const e = environment();
  await e.enter();
  const plate = e.plates[0];
  plate.button.emit('click');
  assert.equal(plate.canvas.emit('contextlost').defaultPrevented, true);
  assert.equal(plate.fallback.hidden, false);
  plate.canvas.emit('contextrestored');
  assert.equal(plate.fallback.hidden, true);
  assert.equal(plate.button.dataset.playback, 'paused');
});

test('unavailable Canvas on one study leaves the other independent, then recovers on resize', async () => {
  for (const canvasFailure of ['throw', 'null']) {
    const e = environment({canvasFailure});
    await e.enter();
    assert.equal(e.plates[0].fallback.hidden, false);
    assert.equal(e.plates[1].fallback.hidden, true);
    e.plates[0].state.failure = null;
    e.window.emit('resize');
    assert.equal(e.plates[0].fallback.hidden, true);
  }
});

test('zero-size first layout keeps the figure until a usable layout is available', async () => {
  const e = environment({zeroSize: true});
  await e.enter();
  assert.equal(e.plates[0].fallback.hidden, false);
  assert.equal(e.frames.size, 0);
  for (const plate of e.plates) Object.assign(plate.box, {clientWidth: 560, clientHeight: 290});
  e.window.emit('resize');
  assert.equal(e.plates[0].fallback.hidden, true);
  assert.equal(e.frames.size, 1);
});

test('missing observer APIs still allow playback and scroll visibility control', async () => {
  const e = environment({observers: false});
  await e.flush();
  assert.equal(e.plates[0].fallback.hidden, true);
  for (const plate of e.plates) plate.box.top = 2000;
  e.window.emit('scroll');
  e.frame(100);
  assert.equal(e.frames.size, 0);
});

test('a data response received in the background does not paint until foreground restoration', async () => {
  let resolve;
  const e = environment({responses: [() => new Promise(done => {resolve = done;})]});
  await e.enter();
  e.document.hidden = true;
  e.document.emit('visibilitychange');
  resolve({ok: true, json: async () => observations});
  await e.flush();
  assert.ok(e.plates.every(plate => plate.state.paints === 0 && !plate.fallback.hidden));
  e.document.hidden = false;
  e.document.emit('visibilitychange');
  assert.ok(e.plates.every(plate => plate.fallback.hidden));
});

test('theme and language refreshes preserve the animation phase and pause state', async () => {
  const e = environment();
  await e.enter();
  e.frame(0);
  e.frame(3000);
  e.plates[1].button.emit('click');
  e.document.documentElement.dataset.color = 'dark';
  e.document.documentElement.dataset.language = 'zh';
  e.window.emit('studio:theme');
  e.window.emit('studio:language');
  assert.equal(e.plates[0].element.dataset.phase, 'regroup');
  assert.equal(e.plates[1].element.dataset.phase, 'instability');
  assert.match(e.plates[1].button.attributes['aria-label'], /^播放 /);
  assert.equal(e.plates[1].button.dataset.playback, 'paused');
});
