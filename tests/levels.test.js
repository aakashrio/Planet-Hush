import test from 'node:test';
import assert from 'node:assert/strict';
import { PLANETS, newRule } from '../www/js/planets.js';
import { play } from './bot.js';

test('there are 20 planets with unique names', () => {
  assert.equal(PLANETS.length, 20);
  assert.equal(new Set(PLANETS.map((p) => p.name)).size, 20);
});

test('each planet adds at most one new rule, and frogs match the rules', () => {
  const seen = new Set();
  PLANETS.forEach((p, i) => {
    const fresh = p.rules.filter((r) => !seen.has(r));
    assert.ok(fresh.length <= 1, `${p.name} adds ${fresh}`);
    assert.equal(newRule(i), fresh[0] ?? null);
    p.rules.forEach((r) => seen.add(r));
    assert.equal(p.animals.includes('frog'), p.rules.includes('frog'), p.name);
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

test('difficulty rises from the first planets to the last', () => {
  const group = (from) => {
    let wakes = 0, time = 0;
    for (const p of PLANETS.slice(from, from + 5)) {
      for (let seed = 1; seed <= 40; seed++) {
        const r = play(p, { clumsy: 0.6, seed });
        wakes += r.wakes; time += r.time;
      }
    }
    return { wakes: wakes / 200, time: time / 200 };
  };
  const groups = [0, 5, 10, 15].map(group);
  for (let i = 1; i < 4; i++) {
    assert.ok(groups[i].wakes > groups[i - 1].wakes, JSON.stringify(groups));
    assert.ok(groups[i].time > groups[i - 1].time, JSON.stringify(groups));
  }
});
