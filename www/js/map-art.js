// The painted background of the planet map: one tall picture for each world,
// joined by banks of cloud, with the moon above the last planet.
import * as art from './art.js';
import { PLANETS, WORLDS } from './planets.js';
import { paintWorld, mix } from './scenes.js';

const TAU = Math.PI * 2;
const MARGIN = '100% 0px';      // paint this far ahead of the screen
const RATIO = { low: 1, medium: 1.25, high: 2 };
let bands = [], ratio = 1;

// The same puffs are painted at the bottom of one world and the top of the next.
function cloudBank(c, W, y, w) {
  const { sky } = WORLDS[w];
  for (const [layer, color, rise, size] of [[0, mix(sky[1], '#ffffff', 0.3), -16, 40], [1, mix(sky[1], '#ffffff', 0.12), 6, 36], [2, sky[0], 34, 38]]) {
    c.fillStyle = color;
    for (let x = -20, i = 0; x < W + 50; x += size * 1.15, i++) {
      const r = size * (0.75 + 0.45 * Math.abs(Math.sin(i * 2.1 + layer * 1.7 + w)));
      c.beginPath(); c.arc(x, y + rise + 6 * Math.sin(i * 1.3 + w), r, 0, TAU); c.fill();
    }
  }
}

function paint(band) {
  const { canvas, w, height } = band, W = canvas.parentElement.clientWidth;
  if (!W || band.painted === `${W} ${ratio}`) return;
  band.painted = `${W} ${ratio}`;
  canvas.width = Math.round(W * ratio); canvas.height = Math.round(height * ratio);
  const c = canvas.getContext('2d');
  c.scale(ratio, ratio);
  paintWorld(c, W, height, w, PLANETS[w * 5]);
  if (w < WORLDS.length - 1) cloudBank(c, W, 0, w); else {
    // The moon is what the whole path climbs towards.
    const y = 235, g = c.createRadialGradient(W / 2, y, 30, W / 2, y, 170);
    g.addColorStop(0, 'rgba(255,243,223,.5)'); g.addColorStop(1, 'rgba(255,243,223,0)');
    c.fillStyle = g; c.fillRect(W / 2 - 170, y - 170, 340, 340);
    c.save(); c.translate(W / 2, y); art.moon(c, 58); c.restore();
  }
  if (w) cloudBank(c, W, height, w - 1);
}
function clear(band) { band.painted = ''; band.canvas.width = band.canvas.height = 0; }

const map = document.getElementById('map');
const watcher = new IntersectionObserver((entries) => {
  if (map.hidden) return;       // keep them while playing
  for (const e of entries) {
    const band = bands.find((b) => b.canvas === e.target);
    if (!band) continue;
    band.near = e.isIntersecting;
    band.near ? paint(band) : clear(band);
  }
}, { root: map, rootMargin: MARGIN });

// `spans` holds { top, height } for each world, in px inside `parent`.
export function buildBackdrop(parent, spans) {
  bands = spans.map(({ top, height }, w) => {
    const canvas = document.createElement('canvas');
    canvas.className = 'band'; canvas.setAttribute('aria-hidden', 'true');
    canvas.style.top = `${top}px`; canvas.style.height = `${height}px`;
    parent.prepend(canvas);
    watcher.observe(canvas);
    return { canvas, w, height, near: false, painted: '' };
  });
}
export function setBackdropQuality(level) {
  ratio = Math.min(RATIO[level], devicePixelRatio || 1);
  repaintBackdrop();
}
// The watcher sleeps while the map is hidden, so look again where the map is now.
export function repaintBackdrop() {
  if (map.hidden) return;
  const room = map.clientHeight;
  for (const b of bands) {
    const { top, bottom } = b.canvas.getBoundingClientRect();
    b.near = bottom > -room && top < room * 2;
    b.near ? paint(b) : clear(b);
  }
}
