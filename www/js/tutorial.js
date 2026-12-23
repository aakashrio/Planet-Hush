// Short lessons. Each one is a tiny real game that plays itself in a loop,
// so the picture always matches the rules.
import { Game, wrap } from './game.js';
import { PLANETS } from './planets.js';
import { itemPicture, Renderer } from './draw.js';

const W = 278, H = 236;
const TOP = { W, H, R: 92, cy: 226, moonY: 36, sunY: 999 };       // moon side of the planet
const LOW = { W, H, R: 92, cy: 6, moonY: -300, sunY: 206 };       // sun side
const look = (name) => PLANETS.find((p) => p.name === name);

// scene: planet to borrow the look from. at(t, game): where house 0 should be,
// as an angle from the moon, or null to let go of the planet.
const LESSONS = {
  spin: { title: 'Spin', text: 'Drag to turn the planet. Hold a house in the moonlight until its animal sleeps.', scene: 'Meadow', animals: ['bunny', 'cat', 'fox', 'bear'], loop: 5.5, hand: true,
    at: (t) => -0.95 + 0.95 * ease(t, 0.5, 1.6) },
  fast: { title: 'Gently!', text: 'Spinning too fast wakes a sleeping animal.', scene: 'Clover', animals: ['cat', 'fox', 'bear', 'owl'], loop: 4.6, asleep: [0],
    at: (t) => -0.2 + 0.2 * ease(t, 0, 1) + 1.2 * ease(t, 1.7, 0.45) - 1.2 * ease(t, 2.6, 1.6) },
  cloud: { title: 'Clouds', text: 'A cloud hides the moon. Wait there: nothing is lost.', scene: 'Ember', animals: ['bear', 'owl', 'fox', 'cat'], rules: ['cloud'], tune: { CLOUD: 5.5, COVER: 1.7, SLEEP: 3.4 }, loop: 5.6, at: () => 0 },
  frog: { title: 'Frogs', text: 'An awake frog croaks and wakes a neighbour. Put frogs to sleep first.', scene: 'Lagoon', animals: ['bunny', 'frog', 'cat', 'bear', 'fox', 'owl'], rules: ['frog'], tune: { CROAK: 2.2, SLEEP: 1.6 }, loop: 6.4, asleep: [0],
    at: (t) => -0.45 - 0.6 * ease(t, 3.2, 0.9) },
  sun: { title: 'The sun', text: 'Sunlight warms sleepers and wakes them. Turn them away before the orange ring is full.', scene: 'Dune', animals: ['fox', 'cat', 'bear', 'owl', 'bunny'], rules: ['sun'], tune: { WARM: 2.6 }, loop: 5, asleep: [0], layout: LOW,
    at: () => Math.PI },
  items: { title: 'Helpers', text: 'Tap a helper when a planet is hard. Get more in the shop with coins or by watching an ad.', items: true },
  wind: { title: 'Wind', text: 'A gust pushes the planet. Turn against it to stay in the moonlight.', scene: 'Breeze', animals: ['owl', 'fox', 'cat', 'bunny'], rules: ['wind'], tune: { WIND: 3.4, GUST: 2.2, PUSH: 0.9, SLEEP: 9 }, loop: 6.8, at: () => null },
  raccoon: { title: 'The raccoon', text: 'Raccoons stay up late. They only sleep after everyone else.', scene: 'Hollow', animals: ['raccoon', 'fox', 'cat', 'bear'], rules: ['raccoon'], tune: { SLEEP: 1.3 }, loop: 8, asleep: [2, 3],
    at: (t) => -1.571 * ease(t, 1.5, 1.2) + 1.571 * ease(t, 4.4, 1.2) },
};
function ease(t, from, len) { const k = Math.min(1, Math.max(0, (t - from) / len)); return k * k * (3 - 2 * k); }

export const LESSON_NAMES = Object.keys(LESSONS);

// The lessons a planet needs before it is played.
export function lessonsFor(index, rule) {
  if (index === 0) return ['spin'];
  if (index === 1) return ['fast'];
  if (index === 3) return ['items'];
  return rule ? [rule] : [];
}

const box = document.getElementById('lesson');
const canvas = document.getElementById('lesson-picture');
const row = document.getElementById('lesson-items');
let frame = 0, view = null;

function animate(lesson) {
  view = new Renderer(canvas, lesson.layout ?? TOP);
  view.level = 'medium';
  const planet = { ...look(lesson.scene), animals: lesson.animals, rules: lesson.rules ?? [], tune: lesson.tune };
  view.setPlanet(planet);
  let game, last = performance.now();
  const restart = () => {
    game = new Game(planet, (type, e) => {
      if (type === 'wake') view.label(e.house, 'Awake!', '#ff9a8a');
      if (type === 'croak') view.ripple(e.house, '#dcf3b6');
      if (type === 'sleep') view.burst(e.house, '#fff3df', 8);
    });
    for (const i of lesson.asleep ?? []) Object.assign(game.houses[i], { asleep: true, sleep: 1 });
    game.rot = lesson.at(0, game) ?? 0;
    game.held = true;
    view.particles = []; view.labels = []; view.ripples = [];
  };
  restart();
  const tick = (now) => {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now;
    const goal = lesson.at(game.time, game);
    if (goal !== null) game.drag(wrap(goal - game.place(game.houses[0])));
    game.update(dt);
    view.step(dt);
    view.draw(game, dt, lesson.hand ? 1 - ease(game.time, 2.2, 0.4) : 0);
    if (game.time > lesson.loop) restart();
  };
  frame = requestAnimationFrame(tick);
}

function show(name) {
  const lesson = LESSONS[name];
  document.getElementById('lesson-title').textContent = lesson.title;
  document.getElementById('lesson-text').textContent = lesson.text;
  canvas.hidden = !!lesson.items; row.hidden = !lesson.items;
  if (lesson.items) row.replaceChildren(...['boost', 'blanket', 'lullaby'].map((k) => itemPicture(k, 74)));
  else animate(lesson);
  if (!box.open) box.showModal();
}
const stop = () => { cancelAnimationFrame(frame); frame = 0; view?.release(); view = null; };

// Shows lessons one after another. Resolves after the last one, or when the
// player leaves with the back button.
export async function teach(names) {
  for (const name of names) {
    stop();
    box.returnValue = '';
    show(name);
    await new Promise((ok) => { box.addEventListener('close', ok, { once: true }); });
    if (box.returnValue !== 'next') break;
  }
  stop();
}
