// What the drawing remembers between frames, run in node on a canvas that takes any call and draws nothing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../public/core.js';
import { createView } from '../public/view.js';
import { hung, box, gem } from '../public/levels.js';

// anything may be read, called or constructed on it; where a number is wanted it is 0
const any = () => new Proxy(function () {}, {
  get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k in t && k !== 'prototype' && k !== 'length' && k !== 'name' ? t[k] : (t[k] = any())),
  set: (t, k, v) => Reflect.set(t, k, v),
  apply: () => any(),
  construct: () => any(),
});
globalThis.document = { createElement: () => any() };
globalThis.Path2D = any();
globalThis.DOMMatrix = any();

function show(items) {
  const g = new Game({ shots: ['ball'], items }), view = createView();
  const c = { cv: { style: {} }, ctx: any(), dpr: 1 };
  view.layout(c, { w: 390, h: 844 }, { ...c, cv: { style: {} } });
  view.setLevel(g.def);
  const frame = () => { view.onEvents(g.events, 0); g.events.length = 0; view.draw(c, g, { time: 0, dt: 0 }); };
  frame();
  return { g, view, frame };
}
const items = () => [hung(box('wood', 8, 2, 0.8, 0.8), 2), hung(box('wood', 10, 2, 0.8, 0.8), 2), gem(12, 0)];

test('view: the rope of a broken piece is forgotten', () => {
  const { g, view, frame } = show(items()), [a, b] = g.ropes;
  assert.deepEqual(view.ropes, [a.id, b.id]);
  g.breakUp(a.o);
  frame();
  assert.deepEqual(view.ropes, [b.id]);
});

test('view: a cut takes its own rope, not one that broke in the same frame', () => {
  const { g, view, frame } = show(items()), [a, b] = g.ropes;
  g.breakUp(a.o);
  g.cut(b, a.ax, a.ay - 1);   // (the point is on the gone rope: only the id tells whose cut it is)
  frame();
  assert.deepEqual(view.ropes, []);
});
