'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const script = fs.readFileSync(path.join(__dirname, '../source/js/monet-links.js'), 'utf8');

function element(children = []) {
  const classes = new Set();
  const listeners = new Map();
  return {
    children, hidden: false, textContent: '', checked: false, attributes: {},
    classList: {toggle(name, active) { if (active) classes.add(name); else classes.delete(name); }, contains(name) { return classes.has(name); }},
    setAttribute(name, value) { this.attributes[name] = value; },
    addEventListener(name, listener) { if (!listeners.has(name)) listeners.set(name, []); listeners.get(name).push(listener); },
    contains(other) { return this === other || children.some(child => child.contains(other)); },
    fire(name, properties = {}) {
      const event = {prevented: false, preventDefault() { this.prevented = true; }, ...properties};
      for (const listener of listeners.get(name) || []) listener(event);
      return event;
    },
    listeners
  };
}

function environment() {
  const pins = [element(), element(), element()];
  const links = [element(), element(), element()];
  const names = links.map(link => element([link]));
  const notes = ['First description', 'Second description', 'Third description'].map(text => Object.assign(element(), {textContent: text, hidden: true}));
  const stops = names.map((name, index) => Object.assign(element(), {querySelector: query => ({'.monet-name': name, '.monet-note': notes[index]})[query]}));
  const lines = [element(), element(), element()];
  const overlay = element(pins);
  const paintingOnly = element();
  const view = Object.assign(element(), {hidden: true, querySelector: () => paintingOnly});
  const description = element();
  const room = Object.assign(element(), {
    querySelector: query => ({'.monet-pins': overlay, '.monet-view': view, '.monet-description': description, '.monet-lines': element(lines)})[query],
    querySelectorAll: query => query === '.monet-stop' ? stops : []
  });
  const window = Object.assign(element(), {StudioLanguage: {t: text => text}});
  vm.runInNewContext(script, {window, document: {querySelector: () => room}});
  return {pins, names, links, notes, stops, lines, overlay, paintingOnly, view, description, room, window};
}

test('hover previews exactly one description and corresponding line without exposing original notes', () => {
  const e = environment();
  assert.equal(e.view.hidden, false);
  assert.equal(e.description.textContent, '');
  e.names[1].fire('pointerenter', {pointerType: 'mouse'});
  assert.equal(e.description.textContent, 'Second description');
  assert.deepEqual(e.lines.map(line => line.classList.contains('is-located')), [false, true, false]);
  assert.ok(e.notes.every(note => note.hidden));
  e.names[1].fire('pointerleave', {pointerType: 'mouse'});
  assert.equal(e.description.textContent, '');
  assert.equal(e.room.classList.contains('has-location'), false);
});

test('keyboard focus supersedes stale mouse hover and Escape dismisses without moving focus', () => {
  const e = environment();
  e.names[0].fire('pointerenter', {pointerType: 'mouse'});
  e.names[2].fire('focusin');
  assert.equal(e.description.textContent, 'Third description');
  const escape = e.room.fire('keydown', {key: 'Escape'});
  assert.equal(escape.prevented, true);
  assert.equal(e.description.textContent, '');
  e.names[2].fire('focusout', {relatedTarget: null});
  e.names[1].fire('focusin');
  assert.equal(e.description.textContent, 'Second description');
});

test('touch selects and toggles pins, ignoring emulated hover and stale focus', () => {
  const e = environment();
  e.names[0].fire('focusin');
  e.pins[1].fire('pointerenter', {pointerType: 'touch'});
  e.pins[1].fire('click');
  assert.equal(e.description.textContent, 'Second description');
  assert.equal(e.pins[1].attributes['aria-pressed'], 'true');
  e.pins[1].fire('click');
  assert.equal(e.description.textContent, '');
  assert.equal(e.pins[1].attributes['aria-pressed'], 'false');
  e.pins[2].fire('click');
  assert.equal(e.description.textContent, 'Third description');
});

test('external links retain ordinary click navigation and their accessible description', () => {
  const e = environment();
  for (const name of e.names) assert.equal(name.listeners.has('click'), false);
  for (const link of e.links) assert.equal(link.listeners.has('click'), false);
  e.names[0].fire('focusin');
  assert.equal(e.notes[0].textContent, 'First description');
});

test('painting-only clears state; re-enabling and page return do not resurrect stale highlights', () => {
  const e = environment();
  e.pins[0].fire('click');
  e.paintingOnly.checked = true;
  e.paintingOnly.fire('change');
  assert.equal(e.overlay.hidden, true);
  assert.equal(e.description.textContent, '');
  assert.ok(e.pins.every(pin => pin.attributes['aria-pressed'] === 'false'));
  e.paintingOnly.checked = false;
  e.paintingOnly.fire('change');
  assert.equal(e.overlay.hidden, false);
  assert.equal(e.description.textContent, '');
  e.names[2].fire('pointerenter', {pointerType: 'mouse'});
  e.window.fire('pagehide');
  assert.equal(e.description.textContent, '');
});

test('an active description follows language changes without a second hover', () => {
  const e = environment();
  e.names[1].fire('pointerenter', {pointerType: 'mouse'});
  e.window.StudioLanguage.t = text => 'Translated: ' + text;
  e.window.fire('studio:language');
  assert.equal(e.description.textContent, 'Translated: Second description');
});

test('page restoration synchronizes a restored checkbox value without a change event', () => {
  const e = environment();
  e.pins[1].fire('click');
  e.window.fire('pagehide');
  e.paintingOnly.checked = true;
  e.window.fire('pageshow', {persisted: true});
  assert.equal(e.overlay.hidden, true);
  assert.equal(e.room.classList.contains('is-painting-only'), true);
  assert.equal(e.room.classList.contains('has-location'), false);
  assert.equal(e.description.textContent, '');
  assert.ok(e.pins.every(pin => pin.attributes['aria-pressed'] === 'false'));

  e.paintingOnly.checked = false;
  e.window.fire('pageshow', {persisted: true});
  assert.equal(e.overlay.hidden, false);
  assert.equal(e.room.classList.contains('is-painting-only'), false);
  assert.equal(e.description.textContent, '');
});
