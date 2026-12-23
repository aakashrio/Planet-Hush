// Draws the play screen. Still parts are painted once into small canvases and
// reused, so each frame is mostly image copies. That keeps slow phones smooth.
import * as art from './art.js';

const TAU = Math.PI * 2;
export const SKY = ['#1d1747', '#4a2f7a', '#a9558c', '#f08d86', '#ffc79c'];

// What each graphics setting turns on.
export const QUALITY = {
  low: { ratio: 1, stars: 30, twinkle: false, glow: false, motes: 0, particles: 0, breathe: false },
  medium: { ratio: 1.5, stars: 60, twinkle: false, glow: true, motes: 0, particles: 6, breathe: true },
  high: { ratio: 2, stars: 110, twinkle: true, glow: true, motes: 16, particles: 14, breathe: true },
};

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
  constructor(canvas) {
    this.canvas = canvas;
    this.c = canvas.getContext('2d', { alpha: false });
    this.level = 'medium';
    this.planet = null;
    this.particles = [];
  }

  setQuality(level) { this.level = level; this.build(); }
  setPlanet(planet) { this.planet = planet; this.particles = []; this.build(); }

  // Recalculates the layout and repaints every cached picture.
  build() {
    const W = innerWidth, H = innerHeight;
    if (!this.planet || !W || !H) return;
    const q = (this.q = QUALITY[this.level]);
    const ratio = (this.ratio = Math.min(devicePixelRatio || 1, q.ratio));
    this.canvas.width = Math.round(W * ratio); this.canvas.height = Math.round(H * ratio);
    const R = (this.R = Math.min(W * 0.32, H * 0.155));
    this.W = W; this.H = H; this.cx = W / 2; this.cy = H * 0.565;
    const s = (this.s = R / 124);
    this.moonR = 34 * s; this.moonY = this.cy - R * 2.5;
    this.sunR = 26 * s; this.sunY = Math.min(this.cy + R * 2.25, H - this.sunR * 1.8);

    this.sky = sprite(W, H, ratio, (c) => {
      c.translate(-W / 2, -H / 2);
      const g = c.createLinearGradient(0, 0, 0, H);
      SKY.forEach((col, i) => g.addColorStop(i / (SKY.length - 1), col));
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      this.stars = Array.from({ length: q.stars }, (_, i) => ({
        x: ((i * 0.618034) % 1) * W, y: ((i * 0.754878 + 0.13) % 1) ** 1.4 * H * 0.7, r: 0.6 + (i % 4) * 0.35,
      }));
      c.fillStyle = art.CREAM;
      for (const st of this.stars) { c.globalAlpha = 0.75 * (1 - st.y / (H * 0.75)); c.beginPath(); c.arc(st.x, st.y, st.r, 0, TAU); c.fill(); }
      c.globalAlpha = 0.1;
      for (const [x, y, w] of [[0.15, 0.72, 0.6], [0.85, 0.8, 0.7], [0.4, 0.92, 0.8]]) { c.beginPath(); c.ellipse(x * W, y * H, w * W * 0.5, H * 0.035, 0, 0, TAU); c.fill(); }
    });
    const size = 2 * (R + 56 * s);
    this.body = sprite(size, size, ratio, (c) => art.planetBody(c, this.planet, R, s));
    this.pets = {};
    for (const type of new Set(this.planet.animals)) {
      const pose = (asleep, blink) => sprite(64 * s, 104 * s, ratio * 1.15, (c) => { c.scale(s, s); art.animal(c, type, asleep, blink); });
      this.pets[type] = { awake: pose(false), blink: pose(false, true), asleep: pose(true) };
    }
    const lit = (on) => sprite(14 * s, 48 * s, ratio, (c) => { c.scale(s, s); c.translate(5, 0); art.windowLight(c, !on); });
    this.lightOn = lit(true); this.lightOff = lit(false);
    const glowing = (r, color, paint) => sprite(r * 6, r * 6, ratio, (c) => {
      if (q.glow) {
        const g = c.createRadialGradient(0, 0, r * 0.8, 0, 0, r * 3);
        g.addColorStop(0, color); g.addColorStop(1, 'rgba(255,220,170,0)');
        c.fillStyle = g; c.fillRect(-r * 3, -r * 3, r * 6, r * 6);
      }
      paint(c, r);
    });
    this.moon = glowing(this.moonR, 'rgba(255,243,223,.42)', art.moon);
    this.sun = glowing(this.sunR, 'rgba(255,190,90,.5)', art.sun);
    this.cloud = sprite(this.moonR * 3.6, this.moonR * 2.4, ratio, (c) => art.cloud(c, this.moonR * 1.05));
  }

  burst(house, color) {
    if (still.matches) return;
    for (let i = 0; i < this.q.particles; i++) {
      this.particles.push({ house, color, x: (Math.random() - 0.5) * 40, y: -20 - Math.random() * 20, vx: (Math.random() - 0.5) * 26, vy: -18 - Math.random() * 26, life: 1 });
    }
  }

  // A cone of light from (0, from) down to the planet surface, clipped by it.
  #beam(width, from, color, strength) {
    const { c, R, s, q } = this;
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
    this.#beam(game.tune.BEAM, this.moonY - cy, '255,243,223', this.shade);
    if (game.hasSun) {
      c.save(); c.rotate(Math.PI); this.#beam(game.tune.SUN, cy - this.sunY, '255,176,72', 0.9); c.restore();
      c.save(); c.translate(0, this.sunY - cy); if (!calm) c.rotate(t * 0.12); put(c, this.sun); c.restore();
    }
    c.save(); c.translate(0, this.moonY - cy); put(c, this.moon); c.restore();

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
    if (q.glow) { // night side
      c.globalAlpha = 0.14; c.fillStyle = art.INK;
      c.beginPath(); c.arc(0, 0, R, 0, Math.PI); c.bezierCurveTo(-R * 0.75, R * 0.85, R * 0.75, R * 0.85, R, 0); c.fill();
      c.globalAlpha = 1;
    }
    if (danger > 0) {
      c.globalAlpha = danger * 0.9; c.strokeStyle = '#ff6b6b'; c.lineWidth = (2 + 4 * danger) * s;
      c.beginPath(); c.arc(0, 0, R * 0.9, 0, TAU); c.stroke(); c.globalAlpha = 1;
    }
    for (const h of game.houses) this.#house(game, h, t, danger, calm);
    c.restore();

    if (game.hasCloud) {
      c.save(); c.translate(cx + game.cloudX * (W / 2 + this.moonR * 2.2), this.moonY + this.moonR * 0.1);
      c.globalAlpha = 0.95; put(c, this.cloud); c.restore();
    }
    if (hint > 0) this.#hand(hint, calm);
  }

  #house(game, h, t, danger, calm) {
    const { c, s, R, q } = this;
    const at = game.place(h), age = t - h.changed;
    c.save(); c.rotate(at); c.translate(0, -R);
    c.save(); c.translate(-22 * s, 0); put(c, h.asleep ? this.lightOff : this.lightOn); c.restore();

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

    if (!h.asleep && age < 1.1 && h.changed > 0) {
      c.globalAlpha = Math.min(1, (1.1 - age) * 3); c.fillStyle = '#ff6b6b'; c.textAlign = 'center';
      c.font = `600 ${24 * s}px Fredoka, sans-serif`; c.fillText('!', 17 * s, -50 * s); c.globalAlpha = 1;
    }
    for (const p of this.particles) {
      if (p.house !== h) continue;
      c.globalAlpha = p.life; c.fillStyle = p.color;
      c.beginPath(); c.arc((17 + p.x) * s, p.y * s, 2.4 * s * p.life + 0.5, 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
    c.restore();
  }

  #ring(part, color) {
    const { c, s } = this;
    c.lineCap = 'round'; c.lineWidth = 4.5 * s;
    c.strokeStyle = 'rgba(43,22,70,.35)'; c.beginPath(); c.arc(17 * s, -58 * s, 9 * s, 0, TAU); c.stroke();
    c.strokeStyle = color; c.beginPath(); c.arc(17 * s, -58 * s, 9 * s, -Math.PI / 2, -Math.PI / 2 + TAU * part); c.stroke();
  }

  step(dt) {
    for (const p of this.particles) { p.life -= dt * 0.9; p.x += p.vx * dt; p.y += p.vy * dt; }
    this.particles = this.particles.filter((p) => p.life > 0);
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
  });
  return s.el;
}
