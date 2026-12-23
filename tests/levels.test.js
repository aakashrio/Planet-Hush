import test from 'node:test';
import assert from 'node:assert/strict';
import { PLANETS, WORLDS, newRule } from '../www/js/planets.js';
import { play } from './bot.js';

test('there are 40 planets, each with its own name and background', () => {
  assert.equal(PLANETS.length, 40);
  assert.equal(WORLDS.length, 8);
  assert.equal(new Set(PLANETS.map((p) => p.name)).size, 40);
  assert.equal(new Set(PLANETS.map((p) => p.view.slice(0, 2).join())).size, 40);
});

test('each planet adds at most one new rule, and frogs match the rules', () => {
  const seen = new Set();
  PLANETS.forEach((p, i) => {
    const fresh = p.rules.filter((r) => !seen.has(r));
    assert.ok(fresh.length <= 1, `${p.name} adds ${fresh}`);
    assert.equal(newRule(i), fresh[0] ?? null);
    p.rules.forEach((r) => seen.add(r));
    assert.equal(p.animals.includes('frog'), p.rules.includes('frog'), p.name);
    assert.equal(p.animals.includes('raccoon'), p.rules.includes('raccoon'), p.name);
    p.animals.forEach((a, k) => {
      const next = p.animals[(k + 1) % p.animals.length];
      assert.ok(!(a === 'frog' && next === 'frog'), `${p.name}: frogs side by side`);
    });
  });
});

for (const [i, planet] of PLANETS.entries()) {
  test(`${i + 1} ${planet.name}: 3 stars are possible`, () => {
    const r = play(planet);
    assert.ok(r.done, 'not finished');
    assert.equal(r.wakes, 0, JSON.stringify(r.causes));
    assert.ok(r.time < 180, `took ${r.time}s`);
  });
}

// Average wake-ups of a clumsy player on five planets in a row.
const effort = (from) => {
  let wakes = 0;
  for (const p of PLANETS.slice(from, from + 5)) {
    for (let seed = 1; seed <= 40; seed++) wakes += play(p, { clumsy: 0.6, seed }).wakes;
  }
  return wakes / 200;
};
// Planet 21 starts a calmer second half, so each half rises on its own.
for (const [name, start] of [['first', 0], ['second', 20]]) {
  test(`difficulty rises through the ${name} half`, () => {
    const groups = [0, 5, 10, 15].map((k) => effort(start + k));
    for (let i = 1; i < 4; i++) assert.ok(groups[i] > groups[i - 1], groups.join());
  });
}
