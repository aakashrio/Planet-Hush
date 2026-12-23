// Random players on every planet: swipes, wild spins, helpers and uneven frames.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../www/js/game.js';
import { PLANETS } from '../www/js/planets.js';
import { random } from './bot.js';

test('random play never breaks a rule', () => {
  let flights = 0, finished = 0;
  PLANETS.forEach((planet, i) => {
    for (let seed = 1; seed <= 12; seed++) {
      const rnd = random(i * 100 + seed), log = [];
      const game = new Game(planet, (type) => log.push(type));
      for (let t = 0, speed = 0; t < 4000 && !game.done; t++) {
        const k = rnd();
        if (k < 0.02) { game.held = rnd() < 0.7; speed = (rnd() - 0.5) * (seed % 2 && rnd() < 0.15 ? 60 : seed % 2 ? 5 : 1); }   // every other player is calm
        if (k > 0.997) game.use(['boost', 'blanket', 'lullaby', 'nothing'][Math.floor(rnd() * 4)]);
        const dt = [1 / 120, 1 / 60, 1 / 30, 0.05][Math.floor(rnd() * 4)];
        if (game.held) game.drag(speed * dt);
        const wakes = game.wakes;
        game.update(dt);
        assert.ok(Number.isFinite(game.rot) && Number.isFinite(game.vel));
        assert.ok(game.wakes >= wakes);
        for (const h of game.houses) {
          assert.ok(h.sleep >= 0 && h.sleep < 1.1 && h.warm >= 0 && h.warm <= 1.1);
          if (game.flight) assert.ok(!h.asleep);
        }
        assert.equal(game.done, game.houses.every((h) => h.asleep));
      }
      const count = (x) => log.filter((y) => y === x).length;
      assert.ok(count('done') === Number(game.done));
      assert.ok(count('fly') - count('land') === Number(!!game.flight));
      assert.ok(game.stars >= 1 && game.stars <= 3);
      flights += count('fly'); finished += game.done;
    }
  });
  assert.ok(flights > 50 && finished > 20, `only ${flights} flights, ${finished} finished`);
});
