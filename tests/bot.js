// Automatic player. `skill` 1 is careful; lower values are clumsier.
import { Game, wrap } from '../www/js/game.js';

export function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function play(planet, { clumsy = 0, seed = 1, limit = 300 } = {}) {
  const rnd = random(seed);
  const causes = {};
  const game = new Game(planet, (type, e) => {
    if (type === 'wake') causes[e.cause] = (causes[e.cause] ?? 0) + 1;
  });
  const dt = 1 / 60;
  let target = null, top = 0, wait = 0, aim = 0, v = 0;
  game.held = true;
  while (!game.done && game.time < limit) {
    if (!target || target.asleep || game.waiting(target)) {
      // Awake frogs first, then the shortest turn.
      // Avoid parking a sleeper in the sun when there is another choice.
      const heated = (h) => game.hasSun && game.houses.some((o) => o.asleep
        && Math.PI - Math.abs(wrap(o.angle - h.angle)) < game.tune.SUN);
      const cost = (h) => Math.abs(game.place(h)) + (h.type === 'frog' ? 0 : 10) + (heated(h) ? 1 : 0)
        + (h.type === 'raccoon' ? 100 : 0);
      target = game.houses.filter((h) => !h.asleep).sort((a, b) => cost(a) - cost(b))[0];
      wait = clumsy * (0.3 + rnd() * 1.2);                        // slow to react
      top = 1.35 + clumsy * rnd() * 1.6;                          // hasty swipes
      aim = clumsy * (rnd() - 0.5) * 0.7;                         // off-centre
    }
    wait -= dt;
    const gap = wrap(-game.place(target) + aim);
    const want = wait > 0 ? 0 : Math.sign(gap) * Math.min(top, Math.abs(gap) * 6);
    v += Math.max(-9 * dt, Math.min(9 * dt, want - v));
    game.drag(v * dt);
    game.update(dt);
  }
  return { done: game.done, time: game.time, wakes: game.wakes, causes, game };
}
