import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, wrap, starsFor } from '../www/js/game.js';
import { TUNING } from '../www/js/planets.js';
import { clean, defaults, recordWin } from '../www/js/save-data.js';

const make = (animals, rules = [], tune) => {
  const log = [];
  const g = new Game({ animals, rules, tune }, (type, e) => log.push([type, e.cause]));
  g.log = log;
  return g;
};
const run = (g, s) => { for (let i = 0; i < Math.round(s * 60); i++) g.update(1 / 60); };
const put = (g, i, at) => { g.rot = at - g.houses[i].angle; g.vel = 0; };
const four = ['fox', 'cat', 'bear', 'owl'];

test('sleeps after SLEEP seconds in the moonlight, not before', () => {
  const g = make(four); put(g, 0, 0);
  run(g, TUNING.SLEEP - 0.1); assert.equal(g.houses[0].asleep, false);
  run(g, 0.2); assert.equal(g.houses[0].asleep, true);
});

test('an unfinished ring empties slowly outside the moonlight', () => {
  const g = make(four); put(g, 0, 0); run(g, 1.3);
  const before = g.houses[0].sleep; put(g, 0, 0.8); run(g, 1);
  assert.ok(g.houses[0].sleep < before && g.houses[0].sleep > 0);
});

test('spinning too fast wakes the sleeper nearest the moon', () => {
  const g = make(four); put(g, 0, 0); run(g, 2.7);
  g.vel = 3; run(g, 0.05);
  assert.equal(g.houses[0].asleep, false); assert.equal(g.wakes, 1);
  assert.deepEqual(g.log.at(-1), ['wake', 'fast']);
});

test('a cloud pauses the ring without emptying it', () => {
  const g = make(four, ['cloud']); put(g, 0, 0);
  while (!g.moonHidden) g.update(1 / 60);
  const before = g.houses[0].sleep; let t = 0;
  while (g.moonHidden) { g.update(1 / 60); t += 1 / 60; }
  assert.ok(Math.abs(g.houses[0].sleep - before) < 0.02);
  assert.ok(Math.abs(t - TUNING.COVER) < 0.1, `hidden for ${t}`);
});

test('an awake frog wakes one sleeping neighbour', () => {
  const g = make(['fox', 'frog', 'cat', 'bear'], ['frog']); put(g, 0, 0);
  run(g, 3); assert.ok(g.houses[0].asleep);
  run(g, 3.2); assert.equal(g.houses[0].asleep, false);
  assert.deepEqual(g.log.at(-1), ['wake', 'frog']);
});

test('the sun wakes a sleeper left there', () => {
  const g = make(four, ['sun']); put(g, 0, 0); run(g, 2.7);
  put(g, 0, Math.PI); run(g, 5); assert.ok(g.houses[0].asleep);
  run(g, 0.7); assert.deepEqual(g.log.filter((e) => e[0] === 'wake'), [['wake', 'sun']]);
});

test('result does not depend on frame rate', () => {
  const at = (fps) => { const g = make(four); put(g, 0, 0); g.vel = 1.5; for (let i = 0; i < fps * 2; i++) g.update(1 / fps); return g; };
  const a = at(30), b = at(120);
  assert.ok(Math.abs(a.rot - b.rot) < 0.03 && Math.abs(a.houses[0].sleep - b.houses[0].sleep) < 0.03);
});

test('helpers', () => {
  assert.ok(Math.abs(wrap(Math.PI * 4 + 0.1) - 0.1) < 1e-9);
  assert.deepEqual([0, 1, 2, 3, 9].map(starsFor), [3, 2, 2, 1, 1]);
});

test('damaged or missing saves fall back to safe defaults', () => {
  for (const bad of [null, undefined, '', '{', '[]', '7', '"x"', '{"stars":null,"unlocked":5}'])
    assert.deepEqual(clean(bad), defaults());
  const d = clean('{"stars":{"Meadow":9,"Clover":2,"Nope":3},"graphics":"ultra","sound":"no"}');
  assert.deepEqual(d.stars, { Clover: 2 });
  assert.ok(d.unlocked.includes('Ember') && d.sound === true && d.graphics === null);
});

test('winning unlocks the next planet and keeps the best stars', () => {
  const d = defaults(); recordWin(d, 0, 3); recordWin(d, 0, 1);
  assert.equal(d.stars.Meadow, 3); assert.deepEqual(d.unlocked, ['Meadow', 'Clover']);
  recordWin(d, 19, 2); assert.equal(d.stars.Stardust, 2);
});
