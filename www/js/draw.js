// Draws the play screen. Still parts are painted once into small canvases and
// reused, so each frame is mostly image copies. That keeps slow phones smooth.
import * as art from './art.js';
import { drawWeather, paintScene } from './scenes.js';
import { FLIGHT, wrap } from './game.js';

const TAU = Math.PI * 2;
// What each graphics setting turns on.
export const QUALITY = {
  low: { ratio: 1, stars: 30, twinkle: false, glow: false, weather: 0, motes: 0, particles: 0, breathe: false },
  medium: { ratio: 1.5, stars: 60, twinkle: false, glow: true, weather: 14, motes: 0, particles: 8, breathe: true },
  high: { ratio: 2, stars: 110, twinkle: true, glow: true, weather: 34, motes: 16, particles: 16, breathe: true },
};

const smooth = (k) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x); };
const still = matchMedia('(prefers-reduced-motion: reduce)');

function sprite(w, h, ratio, paint) {
  const el = document.createElement('canvas');
  el.width = Math.ceil(w * ratio); el.height = Math.ceil(h * ratio);
  const c = el.getContext('2d');
  c.scale(ratio, ratio); c.translate(w / 2, h / 2);
  paint(c);
  return { el, w, h };
}
const put = (c, s) => c.drawImage(s.el, -s.w / 2, -s.h / 2, s.w, s.h);

export class Renderer {
  // `layout` fixes the size and position for the small tutorial pictures.
  constructor(canvas, layout = null) {
    this.canvas = canvas;
    this.layout = layout;
    this.c = canvas.getContext('2d', { alpha: false });
    this.level = 'medium';
    this.planet = null;
    this.made = [];          // cached pictures
    this.clear();
  }

  clear() { this.particles = []; this.labels = []; this.ripples = []; this.sky = null; }

  setQuality(level) { this.level = level; this.build(); }
  setPlanet(planet) { this.planet = planet; this.clear(); this.build(); }

  // Gives the memory of the pictures back at once. Waiting for the browser to
  // do it costs hundreds of MB after a few planets.
  release() { this.#free(); this.planet = null; this.clear(); this.canvas.width = this.canvas.height = 0; }
  #free() { for (const p of this.made) p.el.width = p.el.height = 0; this.made = []; }

  // Recalculates the layout and repaints every cached picture.
  build() {
    const { W, H } = this.layout ?? { W: innerWidth, H: innerHeight };
    if (!this.planet || !W || !H) return;
    this.#free();
    const make = (...a) => { const p = sprite(...a); this.made.push(p); return p; };
    const q = (this.q = QUALITY[this.level]);
    const ratio = (this.ratio = Math.min(devicePixelRatio || 1, q.ratio));
    this.canvas.width = Math.round(W * ratio); this.canvas.height = Math.round(H * ratio);
    const R = (this.R = this.layout?.R ?? Math.min(W * 0.32, H * 0.155));
    this.W = W; this.H = H; this.cx = W / 2; this.cy = this.layout?.cy ?? H * 0.565;
    const s = (this.s = R / 124);
    this.moonR = 34 * s; this.moonY = this.layout?.moonY ?? this.cy - R * 2.5;
    this.sunR = 26 * s; this.sunY = this.layout?.sunY ?? Math.min(this.cy + R * 2.25, H - this.sunR * 1.8);

    this.sky = make(W, H, ratio, (c) => {
      c.translate(-W / 2, -H / 2);
      this.stars = paintScene(c, W, H, this.planet, { stars: q.stars, glow: q.glow, focus: { x: this.cx, y: this.cy, r: R } });
    });
    const size = 2 * (R + 56 * s);
    this.body = make(size, size, ratio, (c) => art.planetBody(c, this.planet, R, s));
    this.shadeCover = make(R * 2 + 2, R * 2 + 2, ratio, (c) => art.planetShade(c, R));
    this.air = q.glow && make(R * 3, R * 3, ratio * 0.5, (c) => { // a thin glow of air around the planet
      const g = c.createRadialGradient(0, 0, R * 0.96, 0, 0, R * 1.42);
      g.addColorStop(0, 'rgba(255,243,223,.5)'); g.addColorStop(0.25, 'rgba(255,243,223,.2)'); g.addColorStop(1, 'rgba(255,243,223,0)');
      c.fillStyle = g; c.fillRect(-R * 1.5, -R * 1.5, R * 3, R * 3);
    });
    this.pets = {};
    for (const type of new Set(this.planet.animals)) {
      const pose = (asleep, blink) => make(64 * s, 104 * s, ratio * 1.15, (c) => { c.scale(s, s); art.animal(c, type, asleep, blink); });
      this.pets[type] = { awake: pose(false), blink: pose(false, true), asleep: pose(true) };
    }
    const lit = (on) => make(40 * s, 72 * s, ratio, (c) => { c.scale(s, s); c.translate(5, 0); art.windowLight(c, !on); });
    this.lightOn = lit(true); this.lightOff = lit(false);
    const glowing = (r, color, paint) => make(r * 6, r * 6, ratio, (c) => {
      if (q.glow) {
        const g = c.createRadialGradient(0, 0, r * 0.8, 0, 0, r * 3);
        g.addColorStop(0, color); g.addColorStop(1, 'rgba(255,220,170,0)');
        c.fillStyle = g; c.fillRect(-r * 3, -r * 3, r * 6, r * 6);
      }
      paint(c, r);
    });
    this.moon = glowing(this.moonR, 'rgba(255,243,223,.42)', art.moon);
    this.sun = glowing(this.sunR, 'rgba(255,190,90,.5)', art.sun);
    this.cloud = make(this.moonR * 3.6, this.moonR * 2.4, ratio, (c) => art.cloud(c, this.moonR * 1.05));
  }

  burst(house, color, n = this.q.particles) {
    if (still.matches) return;
    for (let i = 0; i < n; i++) {
      this.particles.push({ house, color, x: (Math.random() - 0.5) * 40, y: -20 - Math.random() * 20, vx: (Math.random() - 0.5) * 34, vy: -18 - Math.random() * 30, life: 1 });
    }
  }
  // A word that floats above a house, always upright.
  label(house, text, color) { this.labels.push({ house, text, color, life: 1 }); }
  // Rings that spread from a house, such as the sound of a croak.
  ripple(house, color) { if (!still.matches) this.ripples.push({ house, color, life: 1 }); }

  // A cone of light from (0, from) down to the planet surface, clipped by it.
  #beam(width, from, color, strength) {
    const { c, R, s, q } = this;
    if (q.glow) { // soft edge
      c.globalAlpha = strength * 0.35; c.fillStyle = `rgba(${color},.35)`;
      const w = width * 1.18, x = Math.sin(w) * (R + 10 * s), y = -Math.cos(w) * (R + 10 * s);
      c.beginPath(); c.moveTo(-x * 0.36, from); c.lineTo(x * 0.36, from); c.lineTo(x, y); c.lineTo(-x, y); c.closePath(); c.fill();
    }
    const a = Math.sin(width) * (R + 10 * s), b = -Math.cos(width) * (R + 10 * s);
    c.globalAlpha = strength;
    if (q.glow) {
      const g = c.createLinearGradient(0, from, 0, -R * 0.8);
      g.addColorStop(0, `rgba(${color},.55)`); g.addColorStop(1, `rgba(${color},.2)`);
      c.fillStyle = g;
    } else c.fillStyle = `rgba(${color},.3)`;
    c.beginPath(); c.moveTo(-a * 0.35, from); c.lineTo(a * 0.35, from); c.lineTo(a, b);
    c.arc(0, 0, R + 10 * s, -Math.PI / 2 + width, -Math.PI / 2 - width, true);
    c.closePath(); c.fill();
    c.globalAlpha = 1;
  }

  draw(game, dt = 0, hint = 0) {
    const { c, q, s, R, cx, cy, W, H } = this;
    const t = game.time, calm = still.matches;
    c.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    c.drawImage(this.sky.el, 0, 0, W, H);
    if (!calm) drawWeather(c, W, H, this.planet, t, q.weather, game.wind);
    if (q.twinkle && !calm) {
      c.fillStyle = '#fff';
      for (let i = 0; i < 18; i++) {
        const st = this.stars[i * 5]; const a = Math.sin(t * 1.3 + i * 2.1);
        if (a > 0) { c.globalAlpha = a * 0.8 * (1 - st.y / H); c.beginPath(); c.arc(st.x, st.y, st.r * 1.7, 0, TAU); c.fill(); }
      }
      c.globalAlpha = 1;
    }

    // How close the spin is to waking someone: 0 calm, 1 too fast.
    const danger = Math.min(1, Math.max(0, game.speed / game.tune.TOO_FAST - 0.6) / 0.4);
    const hidden = game.moonHidden;
    this.shade = (this.shade ?? 1) + ((hidden ? 0.18 : 1) - (this.shade ?? 1)) * Math.min(1, dt * 7);

    c.save(); c.translate(cx, cy);
    if (this.air) put(c, this.air);
    const boosted = game.boost > 0;
    this.#beam(game.tune.BEAM, this.moonY - cy, boosted ? '255,214,107' : '255,243,223', this.shade);
    if (game.hasSun) {
      c.save(); c.rotate(Math.PI); this.#beam(game.tune.SUN, cy - this.sunY, '255,176,72', calm ? 0.9 : 0.8 + 0.15 * Math.sin(t * 2.2)); c.restore();
      if (q.glow && !calm) this.#heat(t, cy);
      c.save(); c.translate(0, this.sunY - cy); if (!calm) c.rotate(t * 0.12); put(c, this.sun); c.restore();
    }
    c.save(); c.translate(0, this.moonY - cy); put(c, this.moon);
    if (boosted) { // time left on the boost
      c.strokeStyle = '#ffd66b'; c.lineWidth = 4 * s; c.lineCap = 'round';
      c.beginPath(); c.arc(0, 0, this.moonR * 1.22, -Math.PI / 2, -Math.PI / 2 + (TAU * game.boost) / 20); c.stroke();
    }
    c.restore();

    if (q.motes && !calm) {
      c.fillStyle = art.CREAM;
      for (let i = 0; i < q.motes; i++) {
        const p = (t * 0.09 + i * 0.618) % 1;
        const y = this.moonY - cy + (-R - this.moonY + cy) * p;
        c.globalAlpha = Math.sin(p * Math.PI) * 0.55 * this.shade;
        c.beginPath(); c.arc(Math.sin(i * 9 + t * 0.5) * R * (0.1 + p * 0.25), y, 1.3 * s, 0, TAU); c.fill();
      }
      c.globalAlpha = 1;
    }

    c.save(); c.rotate(game.rot); put(c, this.body); c.restore();
    c.save(); put(c, this.shadeCover); c.restore();
    if (danger > 0) {
      c.globalAlpha = danger * 0.9; c.strokeStyle = '#ff6b6b'; c.lineWidth = (2 + 4 * danger) * s;
      c.beginPath(); c.arc(0, 0, R * 0.9, 0, TAU); c.stroke(); c.globalAlpha = 1;
    }
    for (const h of game.houses) this.#house(game, h, t, danger, calm);
    if (game.shield) { // the blanket: a soft dome over the houses
      const r = R + 66 * s; c.globalAlpha = 0.16; c.fillStyle = '#8fa8ea'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
      c.globalAlpha = 0.75; c.strokeStyle = '#b9caff'; c.lineWidth = 2.5 * s; c.setLineDash([9 * s, 7 * s]); c.lineDashOffset = calm ? 0 : -t * 9;
      c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
    }
    c.restore();
    if (game.wind && !calm) this.#gust(game.wind, t);

    if (game.hasCloud) {
      c.save(); c.translate(cx + game.cloudX * (W / 2 + this.moonR * 2.2), this.moonY + this.moonR * 0.1);
      c.globalAlpha = 0.95; put(c, this.cloud); c.restore();
    }
    if (game.flight) this.#flying(game, t, calm);
    this.#floating(game);
    if (hint > 0) this.#hand(hint, calm);
  }

  #house(game, h, t, danger, calm) {
    const { c, s, R, q } = this;
    const at = game.place(h), age = t - h.changed;
    c.save(); c.rotate(at); c.translate(0, -R);
    c.save(); c.translate(-22 * s, 0); put(c, h.asleep ? this.lightOff : this.lightOn); c.restore();

    if (!h.asleep && q.breathe && !calm) { // chimney smoke
      c.fillStyle = art.CREAM;
      for (let i = 0; i < 3; i++) { const p = (t * 0.28 + i / 3 + h.angle) % 1; c.globalAlpha = 0.34 * (1 - p); c.beginPath(); c.arc((-7.5 + Math.sin(p * 5 + i) * 3) * s, (-49 - p * 20) * s, (2 + p * 3.6) * s, 0, TAU); c.fill(); }
      c.globalAlpha = 1;
    }
    if (game.flight) { c.restore(); return; }     // out flying
    const pet = this.pets[h.type];
    const puff = h.type === 'frog' && !h.asleep ? Math.max(0, 1 - h.croak / 1.4) : 0;
    let sx = 1, sy = 1, tilt = 0;
    if (!calm) {
      if (age < 0.5) { const k = Math.sin(age * 12) * (0.5 - age) * 0.5; sx += k; sy -= k; }
      if (h.asleep) { if (q.breathe) sy += Math.sin(t * 1.8 + h.angle * 3) * 0.03; if (danger) tilt = Math.sin(t * 40) * 0.07 * danger; }
      else if (q.breathe) sy += Math.sin(t * 3 + h.angle * 5) * 0.018;
    }
    c.save(); c.translate(17 * s, 2 * s); c.rotate(tilt);
    if (puff) { // the throat swells before a croak
      c.fillStyle = '#dcf3b6'; c.beginPath(); c.arc(0, -15 * s, (6 + 9 * puff) * s, 0, TAU); c.fill();
    }
    c.scale(sx, sy);
    put(c, h.asleep ? pet.asleep : (t * 0.9 + h.angle * 7) % 4 < 0.14 ? pet.blink : pet.awake);
    c.restore();

    if (h.asleep) {
      if (h.warm > 0.05) this.#ring(h.warm, '#ff9a3c');
      c.fillStyle = art.CREAM; c.font = `600 ${11 * s}px Fredoka, sans-serif`; c.textAlign = 'center';
      for (let i = 0; i < 2; i++) {
        const p = calm ? 0.4 + i * 0.3 : (t * 0.35 + i * 0.5 + h.angle) % 1;
        c.globalAlpha = Math.sin(p * Math.PI) * 0.9;
        c.fillText('z', (12 + p * 12) * s, (-26 - p * 24) * s);
      }
      c.globalAlpha = 1;
    } else if (h.sleep > 0.01) this.#ring(h.sleep, '#fff3df');

    if (game.waiting(h) && Math.abs(at) < game.tune.BEAM) { // not yet
      c.fillStyle = art.CREAM; c.beginPath(); c.roundRect(4 * s, -66 * s, 26 * s, 15 * s, 7 * s); c.fill();
      c.fillStyle = art.INK; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc((11 + i * 6) * s, -58.5 * s, 1.8 * s, 0, TAU); c.fill(); }
    }
    for (const p of this.ripples) {
      if (p.house !== h) continue;
      c.strokeStyle = p.color; c.lineWidth = 2.4 * s; c.globalAlpha = p.life * 0.8;
      for (const k of [0, 14]) { c.beginPath(); c.arc(17 * s, -22 * s, (14 + k + (1 - p.life) * 52) * s, 0, TAU); c.stroke(); }
    }
    for (const p of this.particles) {
      if (p.house !== h) continue;
      c.globalAlpha = p.life; c.fillStyle = p.color;
      c.beginPath(); c.arc((17 + p.x) * s, p.y * s, 2.4 * s * p.life + 0.5, 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
    c.restore();
  }

  // The hidden surprise: up, once around the planet, and home by parachute.
  #flying(game, t, calm) {
    const { c, s, R, W, cx, cy } = this, { t: f, dir, rot } = game.flight;
    const away = smooth(f / 0.8) * (1 - smooth((f - 3.6) / (FLIGHT - 3.6)));
    const lap = calm ? 0 : dir * TAU * smooth(f / 4.4), tumble = calm ? 0 : dir * TAU * 3 * smooth(f / 2.8);
    const open = smooth((f - 2.4) / 0.6) * (1 - smooth((f - FLIGHT + 0.35) / 0.35));
    const rx = Math.min(W / 2 - 30 * s, R * 1.75), ry = R * 1.95;
    game.houses.forEach((h, i) => {
      const at = game.place(h), a = h.angle + rot + lap, far = 0.9 + (i % 3) * 0.07;
      const homeX = Math.sin(at) * (R + 20 * s) + Math.cos(at) * 17 * s, homeY = -Math.cos(at) * (R + 20 * s) + Math.sin(at) * 17 * s;
      const skyX = Math.sin(a) * rx * far, skyY = -Math.cos(a) * ry * far + (calm ? 0 : Math.sin(t * 3 + i) * 7 * s);
      const swing = calm ? 0 : open * Math.sin(t * 3.2 + i * 1.3) * 0.22;
      c.save();
      c.translate(cx + homeX + (skyX - homeX) * away, cy + homeY + (skyY - homeY) * away);
      c.rotate(tumble + wrap(at) * (1 - away) + swing);
      if (open > 0.01) { c.save(); c.translate(0, -16 * s); c.scale(s * open, s * open); art.parachute(c, i); c.restore(); }
      c.translate(0, 20 * s);
      const pet = this.pets[h.type];
      put(c, (t * 0.9 + h.angle * 7) % 4 < 0.14 ? pet.blink : pet.awake);
      c.restore();
      if (!calm && f < 2.6 && this.q.particles) { // a trail of sparkles
        c.fillStyle = '#ffd66b';
        for (let k = 1; k < 5; k++) { const b = a - dir * k * 0.11; c.globalAlpha = away * (0.75 - k * 0.15); c.beginPath(); c.arc(cx + Math.sin(b) * rx * far, cy - Math.cos(b) * ry * far, (3.4 - k * 0.5) * s, 0, TAU); c.fill(); }
        c.globalAlpha = 1;
      }
    });
    const word = smooth(f / 0.25) * (1 - smooth((f - 1.7) / 0.5));
    if (word > 0) {
      c.save(); c.translate(cx, cy); if (!calm) { c.rotate(Math.sin(t * 9) * 0.06); c.scale(0.6 + 0.4 * word, 0.6 + 0.4 * word); }
      c.globalAlpha = word; c.textAlign = 'center'; c.lineJoin = 'round'; c.font = `600 ${46 * s}px Fredoka, sans-serif`;
      c.strokeStyle = art.INK; c.lineWidth = 9 * s; c.strokeText('Wheee!', 0, 15 * s); c.fillStyle = '#ffd66b'; c.fillText('Wheee!', 0, 15 * s); c.restore();
    }
  }

  #ring(part, color) {
    const { c, s } = this;
    c.lineCap = 'round'; c.lineWidth = 4.5 * s;
    c.strokeStyle = 'rgba(43,22,70,.35)'; c.beginPath(); c.arc(17 * s, -58 * s, 9 * s, 0, TAU); c.stroke();
    c.strokeStyle = color; c.beginPath(); c.arc(17 * s, -58 * s, 9 * s, -Math.PI / 2, -Math.PI / 2 + TAU * part); c.stroke();
  }

  step(dt) {
    for (const p of this.particles) { p.life -= dt * 0.9; p.x += p.vx * dt; p.y += p.vy * dt; }
    for (const p of this.labels) p.life -= dt * 0.6;
    for (const p of this.ripples) p.life -= dt * 1.1;
    for (const k of ['particles', 'labels', 'ripples']) if (this[k].length) this[k] = this[k].filter((p) => p.life > 0);
  }

  // Warm air wobbling in the sunlight.
  #heat(t, cy) {
    const { c, R, s } = this, end = this.sunY - cy - this.sunR * 1.5, from = R + 18 * s;
    c.strokeStyle = 'rgba(255,228,170,.5)'; c.lineWidth = 2 * s; c.lineCap = 'round';
    for (let i = -1; i < 2; i++) {
      c.beginPath();
      for (let k = 0; k <= 8; k++) { const y = from + ((end - from) * k) / 8; c.lineTo(i * R * 0.17 + Math.sin(k * 1.3 - t * 4 + i) * 4 * s, y); }
      c.stroke();
    }
  }

  // Streaks of wind in the direction it pushes the planet.
  #gust(wind, t) {
    const { c, W, H, s, cx, cy, R } = this, way = Math.sign(wind);
    c.strokeStyle = art.CREAM; c.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      const p = (t * (0.5 + (i % 4) * 0.12) + i * 0.618) % 1, x = way > 0 ? p * (W + 160) - 80 : W + 80 - p * (W + 160);
      const y = this.moonY + (H * 0.9 - this.moonY) * ((i * 0.754) % 1), len = (34 + (i % 3) * 22) * s;
      c.globalAlpha = Math.abs(wind) * 0.55 * Math.sin(p * Math.PI); c.lineWidth = (1.6 + (i % 3) * 0.7) * s;
      c.beginPath(); c.moveTo(x - way * len, y); c.quadraticCurveTo(x - way * len * 0.4, y - 7 * s, x, y);
      if (i % 3 === 0) c.arc(x, y - 6 * s, 6 * s, Math.PI / 2, way > 0 ? -Math.PI * 0.7 : Math.PI * 1.7, way > 0);
      c.stroke();
    }
    c.globalAlpha = Math.abs(wind) * 0.8; c.lineWidth = 3.5 * s; // arrow around the planet
    const r = R * 0.62, a = -Math.PI / 2, d = way * 0.55;
    c.beginPath(); c.arc(cx, cy, r, a - d, a + d, way < 0); c.stroke();
    const ex = cx + r * Math.cos(a + d), ey = cy + r * Math.sin(a + d), q = a + d + way * Math.PI / 2;
    c.beginPath(); c.moveTo(ex - 10 * s * Math.cos(q - 0.6), ey - 10 * s * Math.sin(q - 0.6)); c.lineTo(ex, ey); c.lineTo(ex - 10 * s * Math.cos(q + 0.6), ey - 10 * s * Math.sin(q + 0.6)); c.stroke();
    c.globalAlpha = 1;
  }

  #floating(game) {
    const { c, s, R, cx, cy, W } = this;
    c.textAlign = 'center'; c.lineJoin = 'round';
    c.font = `600 ${Math.max(15, 17 * s)}px Fredoka, sans-serif`;
    for (const l of this.labels) {
      const at = game.place(l.house) + 0.13, r = R + 84 * s;
      const half = c.measureText(l.text).width / 2 + 8;
      const x = Math.min(W - half, Math.max(half, cx + Math.sin(at) * r)), y = cy - Math.cos(at) * r - (1 - l.life) * 18 * s;
      c.globalAlpha = Math.min(1, l.life * 3); c.strokeStyle = art.INK; c.lineWidth = 5; c.strokeText(l.text, x, y);
      c.fillStyle = l.color; c.fillText(l.text, x, y);
    }
    c.globalAlpha = 1;
  }

  // Finger showing how to spin, until the player tries it.
  #hand(alpha, calm) {
    const { c, s, R, cx, cy } = this;
    const sway = calm ? 0 : Math.sin(performance.now() / 650) * 0.5;
    c.save(); c.globalAlpha = alpha * 0.95; c.translate(cx, cy); c.rotate(sway); c.translate(0, -R * 0.45); c.rotate(-sway);
    c.strokeStyle = 'rgba(255,243,223,.7)'; c.lineWidth = 3 * s; c.beginPath(); c.arc(0, 0, 15 * s, 0, TAU); c.stroke();
    c.fillStyle = art.CREAM; c.rotate(-0.25);
    c.beginPath(); c.roundRect(-6 * s, -6 * s, 12 * s, 40 * s, 6 * s); c.fill();
    c.beginPath(); c.roundRect(-10 * s, 20 * s, 34 * s, 30 * s, 11 * s); c.fill();
    c.restore();
  }
}

// Picture of a shop helper.
export const itemPicture = (name, size) => sprite(size, size, Math.min(devicePixelRatio || 1, 2), (c) => { c.scale(size / 46, size / 46); art.icon(c, name); }).el;

// Small picture of a planet for the map.
export function planetPicture(planet, size, ratio) {
  const s = sprite(size, size, ratio, (c) => {
    const R = size * 0.3;
    art.planetBody(c, planet, R, R / 124 * 1.5, false);
    planet.animals.forEach((_, i) => {
      c.save(); c.rotate((i * TAU) / planet.animals.length); c.translate(0, -R); c.scale(R / 78, R / 78);
      i % 2 ? art.decoration(c, planet.decor, planet, i) : (art.house(c, i), art.windowLight(c, false)); c.restore();
    });
    c.strokeStyle = planet.ground; c.lineWidth = R * 0.14; c.beginPath(); c.arc(0, 0, R * 0.94, 0, TAU); c.stroke();
    art.planetShade(c, R);
  });
  return s.el;
}
