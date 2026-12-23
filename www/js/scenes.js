// Backgrounds: sky, one picture in the sky, a landscape and the weather.
// The sky and landscape are painted once per planet; only the weather moves.
import { WORLDS, PLANETS, worldOf } from './planets.js';

const TAU = Math.PI * 2;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, k) => {
  const x = rgb(a), y = rgb(b);
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join('')}`;
};
// Same numbers every time, so a planet always looks the same.
function dice(seed) {
  let s = seed * 9301 + 49297;
  return () => { s = (s * 16807) % 2147483647; return (s & 0xfffff) / 0x100000; };
}
const dot = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const poly = (c, ...p) => { c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); };

/* ---------- landscapes ---------- */

// Rolling ground from height y to the bottom. Returns the surface height at x.
function ridge(c, W, H, y, size, seed, color) {
  const at = (x) => y + size * (Math.sin((x / W) * 5 + seed) * 0.6 + Math.sin((x / W) * 11 + seed * 2.3) * 0.28);
  c.fillStyle = color; c.beginPath(); c.moveTo(0, H);
  for (let x = 0; x <= W + 8; x += 8) c.lineTo(x, at(x));
  c.lineTo(W, H); c.closePath(); c.fill();
  return at;
}
const roundTree = (c, x, y, s) => { c.fillRect(x - s * 0.07, y - s * 0.5, s * 0.14, s * 0.55); dot(c, x, y - s * 0.75, s * 0.36); dot(c, x - s * 0.22, y - s * 0.56, s * 0.25); dot(c, x + s * 0.22, y - s * 0.56, s * 0.25); };
const pine = (c, x, y, s) => { c.fillRect(x - s * 0.05, y - s * 0.2, s * 0.1, s * 0.25); for (let i = 0; i < 3; i++) poly(c, x - s * (0.32 - i * 0.07), y - s * (0.12 + i * 0.25), x + s * (0.32 - i * 0.07), y - s * (0.12 + i * 0.25), x, y - s * (0.55 + i * 0.25)); };
const row = (rnd, W, n, f) => { for (let i = 0; i < n; i++) f(((i + 0.2 + rnd() * 0.6) / n) * W, rnd()); };
const glints = (c, W, y0, y1, rnd, color) => {
  c.fillStyle = color;
  for (let i = 0; i < 26; i++) { const y = y0 + (y1 - y0) * rnd(), w = 10 + rnd() * W * 0.13; c.globalAlpha = 0.12 + rnd() * 0.25; c.beginPath(); c.roundRect(W * rnd() - w / 2, y, w, 2.2, 1); c.fill(); }
  // Moonlight on the water.
  for (let i = 0; i < 9; i++) { const y = y0 + (y1 - y0) * (i / 9), w = W * (0.07 + 0.02 * i + rnd() * 0.05); c.globalAlpha = 0.4 - i * 0.03; c.beginPath(); c.roundRect(W / 2 - w / 2 + (rnd() - 0.5) * 10, y, w, 2.6, 1); c.fill(); }
  c.globalAlpha = 1;
};

const LAND = {
  hills(c, W, H, k, rnd, p) {
    const a = ridge(c, W, H, H * 0.74, H * 0.03, 1 + rnd() * 5, k.far); c.fillStyle = k.far; row(rnd, W, 7, (x, r) => roundTree(c, x, a(x), 14 + r * 14));
    const b = ridge(c, W, H, H * 0.82, H * 0.03, 3 + rnd() * 5, k.mid); c.fillStyle = k.mid; row(rnd, W, 5, (x, r) => roundTree(c, x, b(x), 24 + r * 18));
    const x = W * 0.8, y = b(x); // windmill
    c.fillStyle = k.near; poly(c, x - 9, y + 4, x + 9, y + 4, x + 5, y - 34, x - 5, y - 34); c.strokeStyle = k.near; c.lineWidth = 3;
    for (let i = 0; i < 4; i++) { const t = 0.5 + (i * TAU) / 4; c.beginPath(); c.moveTo(x, y - 34); c.lineTo(x + Math.cos(t) * 23, y - 34 + Math.sin(t) * 23); c.stroke(); }
    const d = ridge(c, W, H, H * 0.92, H * 0.02, rnd() * 5, k.near); c.fillStyle = mix(p.accent, k.near, 0.45); row(rnd, W, 22, (px, r) => dot(c, px, d(px) + 6 + r * H * 0.05, 1.6 + r * 1.6));
  },
  forest(c, W, H, k, rnd) {
    const kind = rnd() < 0.5 ? pine : roundTree;
    [[0.75, k.far, 12, 34], [0.83, k.mid, 9, 52], [0.93, k.near, 7, 74]].forEach(([y, col, n, s], i) => {
      const at = ridge(c, W, H, H * y, H * 0.018, i * 2 + rnd() * 4, col); c.fillStyle = col; row(rnd, W, n, (x, r) => (r < 0.5 ? kind : pine)(c, x, at(x) + 3, s * (0.75 + r * 0.6)));
    });
  },
  volcano(c, W, H, k, rnd) {
    const x = W * (0.2 + rnd() * 0.08), top = H * 0.68, base = H * 0.86;
    const g = c.createRadialGradient(x, top, 2, x, top, W * 0.3); g.addColorStop(0, 'rgba(255,150,80,.65)'); g.addColorStop(1, 'rgba(255,150,80,0)');
    c.fillStyle = g; c.fillRect(x - W * 0.3, top - W * 0.3, W * 0.6, W * 0.6);
    c.fillStyle = k.far; poly(c, x - W * 0.34, base, x - 20, top, x + 20, top, x + W * 0.38, base);
    c.fillStyle = k.mid; poly(c, W * 0.6, base, W * 0.86, H * 0.74, W * 1.2, base);
    c.strokeStyle = '#ff8a4c'; c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(x - 17, top + 1); c.lineTo(x + 17, top + 1); c.moveTo(x - 6, top); c.lineTo(x - 13, top + H * 0.05); c.lineTo(x - 5, top + H * 0.09); c.moveTo(x + 9, top); c.lineTo(x + 18, top + H * 0.07); c.stroke();
    ridge(c, W, H, H * 0.84, H * 0.02, 2, k.mid); const d = ridge(c, W, H, H * 0.92, H * 0.02, 5, k.near);
    row(rnd, W, 6, (px, r) => { c.fillStyle = k.near; poly(c, px - 14, d(px) + 6, px - 4, d(px) - 10 - r * 16, px + 8, d(px) - 4, px + 16, d(px) + 6); });
  },
  lake(c, W, H, k, rnd) {
    ridge(c, W, H, H * 0.73, H * 0.025, rnd() * 6, k.far); const b = ridge(c, W, H, H * 0.77, H * 0.012, rnd() * 6, k.mid); c.fillStyle = k.mid; row(rnd, W, 9, (x, r) => (r < 0.5 ? pine : roundTree)(c, x, b(x) + 2, 22 + r * 20));
    c.fillStyle = mix(k.sky[2], k.sky[1], 0.35); c.fillRect(0, H * 0.79, W, H); glints(c, W, H * 0.8, H * 0.96, rnd, '#fff3df');
    const d = ridge(c, W, H, H * 0.95, H * 0.012, 2, k.near); reeds(c, W, d, k.near, rnd, 12);
  },
  marsh(c, W, H, k, rnd) {
    const a = ridge(c, W, H, H * 0.75, H * 0.014, 2, k.far); c.fillStyle = k.far; row(rnd, W, 6, (x, r) => roundTree(c, x, a(x) + 2, 26 + r * 26));
    c.fillStyle = mix(k.mid, k.sky[3], 0.25); c.fillRect(0, H * 0.79, W, H); glints(c, W, H * 0.8, H * 0.95, rnd, '#e8f5c8');
    row(rnd, W, 7, (x, r) => { const y = H * (0.83 + r * 0.09); c.fillStyle = k.mid; c.beginPath(); c.ellipse(x, y, 17, 5, 0, 0.35, TAU - 0.1); c.lineTo(x, y); c.fill(); if (r > 0.5) { c.fillStyle = '#ffc9dc'; dot(c, x - 3, y - 4, 3.6); } });
    const d = ridge(c, W, H, H * 0.94, H * 0.014, 5, k.near); reeds(c, W, d, k.near, rnd, 18);
  },
  reef(c, W, H, k, rnd, p) {
    ridge(c, W, H, H * 0.75, H * 0.025, rnd() * 6, k.far); ridge(c, W, H, H * 0.84, H * 0.02, rnd() * 6, k.mid);
    row(rnd, W, 9, (x, r) => { // sea fans and weed
      const y = H * (0.87 + r * 0.05), s = 24 + r * 30; c.strokeStyle = r < 0.5 ? mix(p.ground, k.mid, 0.35) : k.near; c.lineWidth = 5; c.lineCap = 'round';
      for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + i * s * 0.1, y - s * 0.6, x + i * s * 0.26, y - s * (1 - Math.abs(i) * 0.14)); c.stroke(); }
    });
    ridge(c, W, H, H * 0.93, H * 0.015, rnd() * 6, k.near); c.fillStyle = mix(p.accent, k.near, 0.35);
    row(rnd, W, 5, (x, r) => { const y = H * (0.95 + r * 0.02); c.save(); c.translate(x, y); c.rotate(r * 6); for (let i = 0; i < 5; i++) { c.rotate(TAU / 5); c.beginPath(); c.ellipse(0, -5, 2.6, 6, 0, 0, TAU); c.fill(); } c.restore(); });
  },
  dunes(c, W, H, k, rnd) {
    c.fillStyle = k.far; poly(c, W * 0.06, H * 0.78, W * 0.2, H * 0.69, W * 0.34, H * 0.78); c.fillStyle = mix(k.far, k.mid, 0.4); poly(c, W * 0.2, H * 0.69, W * 0.34, H * 0.78, W * 0.23, H * 0.78);
    [[0.76, k.far, 0.03], [0.83, k.mid, 0.035], [0.92, k.near, 0.025]].forEach(([y, col, z], i) => {
      const at = ridge(c, W, H, H * y, H * z, i * 2.4 + rnd() * 3, col); c.strokeStyle = 'rgba(255,235,200,.22)'; c.lineWidth = 2; c.beginPath(); for (let x = 0; x <= W; x += 8) c.lineTo(x, at(x) + 1); c.stroke();
      if (i) row(rnd, W, 3, (x, r) => { const s = 16 + r * 16; c.strokeStyle = i === 1 ? k.near : k.mid; c.lineWidth = s * 0.26; c.lineCap = 'round'; const py = at(x) + 3; c.beginPath(); c.moveTo(x, py); c.lineTo(x, py - s * 1.5); c.moveTo(x, py - s * 0.6); c.lineTo(x + s * 0.5, py - s * 0.6); c.lineTo(x + s * 0.5, py - s); c.moveTo(x, py - s * 0.45); c.lineTo(x - s * 0.45, py - s * 0.45); c.lineTo(x - s * 0.45, py - s * 0.8); c.stroke(); });
    });
  },
  canyon(c, W, H, k, rnd) {
    [[0.7, k.far, 4, 0.2], [0.79, k.mid, 3, 0.26]].forEach(([y, col, n, w]) => row(rnd, W, n, (x, r) => {
      const h = H * (y + r * 0.035), s = W * w * (0.7 + r * 0.5); c.fillStyle = col; poly(c, x - s * 0.62, H, x - s * 0.5, h + 26, x - s * 0.4, h, x + s * 0.4, h, x + s * 0.5, h + 26, x + s * 0.62, H);
      c.fillStyle = 'rgba(255,220,190,.1)'; for (let i = 0; i < 3; i++) c.fillRect(x - s * 0.42, h + 9 + i * 15, s * 0.84, 4);
    }));
    const d = ridge(c, W, H, H * 0.92, H * 0.02, 2, k.near); c.fillStyle = k.near; row(rnd, W, 5, (x, r) => { c.beginPath(); c.ellipse(x, d(x), 12 + r * 16, 10 + r * 8, 0, 0, TAU); c.fill(); });
  },
  peaks(c, W, H, k, rnd) {
    [[0.68, k.far, 4], [0.77, k.mid, 3]].forEach(([y, col, n]) => row(rnd, W, n, (x, r) => {
      const t = H * (y + r * 0.04), s = W * (0.24 + r * 0.08), b = H * 0.95; c.fillStyle = col; poly(c, x - s, b, x, t, x + s, b);
      const q = 0.2; c.fillStyle = 'rgba(255,255,255,.55)'; const yy = t + (b - t) * q; poly(c, x, t, x + s * q, yy, x + s * q * 0.4, yy - 7, x, yy + 5, x - s * q * 0.45, yy - 6, x - s * q, yy);
    }));
    const snow = mix(k.mid, '#ffffff', 0.28), d = ridge(c, W, H, H * 0.88, H * 0.018, 3, snow); c.fillStyle = k.near; row(rnd, W, 9, (x, r) => pine(c, x, d(x) + 5, 28 + r * 26)); ridge(c, W, H, H * 0.95, H * 0.012, 1, mix(k.mid, '#ffffff', 0.4));
  },
  blossom(c, W, H, k, rnd) {
    ridge(c, W, H, H * 0.75, H * 0.03, rnd() * 5, k.far); const b = ridge(c, W, H, H * 0.84, H * 0.025, rnd() * 5, k.mid);
    row(rnd, W, 5, (x, r) => { const s = 42 + r * 26, y = b(x) + 4; c.strokeStyle = k.near; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 5, y - s * 0.4, x, y - s * 0.7); c.moveTo(x + 2, y - s * 0.4); c.lineTo(x + s * 0.28, y - s * 0.7); c.stroke(); c.fillStyle = mix('#ff9ec4', k.sky[2], 0.25); dot(c, x, y - s * 0.85, s * 0.33); dot(c, x + s * 0.32, y - s * 0.76, s * 0.25); dot(c, x - s * 0.28, y - s * 0.72, s * 0.25); c.fillStyle = 'rgba(255,225,238,.4)'; dot(c, x - s * 0.06, y - s * 0.95, s * 0.18); });
    const d = ridge(c, W, H, H * 0.93, H * 0.015, 4, k.near); c.fillStyle = '#ff9ec4'; row(rnd, W, 26, (x, r) => { c.globalAlpha = 0.5; dot(c, x, d(x) + 5 + r * 26, 1.8); }); c.globalAlpha = 1;
  },
  mushrooms(c, W, H, k, rnd, p) {
    [[0.77, k.far, 6, 44], [0.86, k.mid, 4, 74]].forEach(([y, col, n, s], i) => {
      const at = ridge(c, W, H, H * y, H * 0.018, i * 3 + rnd(), col);
      row(rnd, W, n, (x, r) => { const z = s * (0.65 + r * 0.6), g = at(x) + 4; c.fillStyle = mix(col, '#ffffff', 0.12); c.beginPath(); c.roundRect(x - z * 0.09, g - z * 0.8, z * 0.18, z * 0.85, z * 0.08); c.fill(); c.fillStyle = col; c.beginPath(); c.ellipse(x, g - z * 0.74, z * 0.48, z * 0.4, 0, Math.PI, 0); c.closePath(); c.fill(); c.fillStyle = mix(p.accent, col, 0.3); dot(c, x - z * 0.2, g - z * 0.88, z * 0.055); dot(c, x + z * 0.08, g - z * 0.98, z * 0.07); dot(c, x + z * 0.27, g - z * 0.83, z * 0.045); });
    });
    ridge(c, W, H, H * 0.94, H * 0.014, 2, k.near);
  },
  crystals(c, W, H, k, rnd, p) {
    [[0.78, k.far, 7, 56], [0.87, k.mid, 5, 84]].forEach(([y, col, n, s]) => {
      const at = ridge(c, W, H, H * y, H * 0.018, rnd() * 5, col);
      row(rnd, W, n, (x, r) => { const g = at(x) + 6; for (const [o, z, l] of [[-0.24, 0.6, -0.16], [0, 1, 0], [0.24, 0.7, 0.14]]) { const h = s * z * (0.6 + r * 0.5), bx = x + o * s * 0.5, tx = bx + l * h; c.fillStyle = mix(col, p.accent, 0.22); poly(c, bx - h * 0.13, g, tx - h * 0.15, g - h * 0.75, tx, g - h, tx + h * 0.15, g - h * 0.75, bx + h * 0.13, g); c.fillStyle = 'rgba(255,255,255,.2)'; poly(c, bx - h * 0.13, g, tx - h * 0.15, g - h * 0.75, tx, g - h, bx, g); } });
    });
    ridge(c, W, H, H * 0.94, H * 0.014, 3, k.near);
  },
  islands(c, W, H, k, rnd) {
    for (const [x, y, s, col] of [[0.13, 0.72, 60, k.far], [0.88, 0.76, 74, k.mid], [0.3, 0.88, 92, k.mid], [0.8, 0.94, 80, k.near]]) {
      const px = W * x, py = H * y; c.fillStyle = col; c.beginPath(); c.moveTo(px - s, py); c.quadraticCurveTo(px - s * 0.5, py + s * 0.35, px - s * 0.1, py + s * 0.75); c.quadraticCurveTo(px + s * 0.4, py + s * 0.4, px + s, py); c.quadraticCurveTo(px, py - s * 0.28, px - s, py); c.fill();
      row(rnd, s * 1.2, 3, (t, r) => (r < 0.5 ? pine : roundTree)(c, px - s * 0.6 + t, py - 3, s * (0.4 + r * 0.25)));
      c.fillStyle = 'rgba(255,255,255,.13)'; c.beginPath(); c.ellipse(px, py - s * 0.05, s * 0.8, s * 0.09, 0, 0, TAU); c.fill();
    }
    c.fillStyle = 'rgba(255,255,255,.12)'; row(rnd, W, 6, (x, r) => { const y = H * (0.8 + r * 0.19); c.beginPath(); c.ellipse(x, y, 60 + r * 40, 12, 0, 0, TAU); c.fill(); });
  },
  ocean(c, W, H, k, rnd) {
    c.fillStyle = mix(k.sky[2], k.sky[1], 0.3); c.fillRect(0, H * 0.76, W, H); glints(c, W, H * 0.77, H * 0.88, rnd, '#fff3df');
    const x = W * 0.85, y = H * 0.79; c.fillStyle = k.near; c.beginPath(); c.ellipse(x, y + 5, 46, 13, 0, 0, TAU); c.fill(); // lighthouse
    c.fillStyle = 'rgba(255,236,170,.2)'; poly(c, x, y - 64, x - W * 0.6, y - 92, x - W * 0.6, y - 40);
    c.fillStyle = '#fff3df'; poly(c, x - 9, y, x + 9, y, x + 6, y - 56, x - 6, y - 56); c.fillStyle = '#d9607a'; c.fillRect(x - 8, y - 20, 16, 9); c.fillRect(x - 7, y - 42, 14, 9); c.fillStyle = '#ffe08a'; c.fillRect(x - 5, y - 69, 10, 13); c.fillStyle = '#d9607a'; poly(c, x - 8, y - 69, x + 8, y - 69, x, y - 80);
    const bx = W * 0.16, by = H * 0.82; c.fillStyle = k.near; poly(c, bx - 22, by, bx + 24, by, bx + 15, by + 11, bx - 14, by + 11); c.fillStyle = '#fff3df'; poly(c, bx, by - 4, bx, by - 40, bx + 19, by - 4); c.globalAlpha = 0.7; poly(c, bx - 3, by - 4, bx - 3, by - 31, bx - 17, by - 4); c.globalAlpha = 1;
    [[0.89, k.mid], [0.94, k.near]].forEach(([v, col], i) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, H); for (let q = 0; q <= W; q += 6) c.lineTo(q, H * v - Math.abs(Math.sin(q / 26 + i)) * 9); c.lineTo(W, H); c.fill(); });
  },
  town(c, W, H, k, rnd) {
    [[0.79, k.far, 8, 26], [0.88, k.mid, 6, 38]].forEach(([y, col, n, s]) => {
      const at = ridge(c, W, H, H * y, H * 0.014, rnd() * 5, col);
      row(rnd, W, n, (x, r) => { const w = s * (0.8 + r * 0.5), h = s * (0.9 + r * 1.1), g = at(x) + 8; c.fillStyle = col; c.fillRect(x - w / 2, g - h, w, h); if (r < 0.6) poly(c, x - w * 0.62, g - h, x + w * 0.62, g - h, x, g - h - s * 0.6); else { dot(c, x, g - h, w / 2); poly(c, x - 3, g - h - w * 0.4, x + 3, g - h - w * 0.4, x, g - h - w * 0.95); } c.fillStyle = '#ffd66b'; for (let i = 0; i < 4; i++) if (rnd() > 0.35) { c.beginPath(); c.roundRect(x - w * 0.28 + (i % 2) * w * 0.34, g - h + 7 + (i >> 1) * s * 0.42, w * 0.2, s * 0.24, 2); c.fill(); } });
    });
    ridge(c, W, H, H * 0.94, H * 0.012, 2, k.near);
  },
};
function reeds(c, W, at, color, rnd, n) {
  c.strokeStyle = color; c.lineCap = 'round';
  row(rnd, W, n, (x, r) => { const h = 26 + r * 34, y = at(x) + 4, lean = (r - 0.5) * 14; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x, y - h * 0.6, x + lean, y - h); c.stroke(); if (r > 0.35) { c.lineWidth = 6; c.beginPath(); c.moveTo(x + lean, y - h); c.lineTo(x + lean * 0.8, y - h + 11); c.stroke(); } });
}

/* ---------- pictures in the sky ---------- */

const SKY = {
  none() {},
  birds(c, W, H, k, rnd) { c.strokeStyle = k.sky[0]; c.lineWidth = 2.2; c.lineCap = 'round'; c.globalAlpha = 0.75; for (let i = 0; i < 6; i++) { const x = W * (0.09 + rnd() * 0.24), y = H * (0.24 + rnd() * 0.12), s = 5 + rnd() * 5; c.beginPath(); c.moveTo(x - s, y - s * 0.3); c.quadraticCurveTo(x - s * 0.4, y - s * 0.8, x, y); c.quadraticCurveTo(x + s * 0.4, y - s * 0.8, x + s, y - s * 0.3); c.stroke(); } },
  balloon(c, W, H) { for (const [x, y, s, a, b] of [[0.15, 0.27, 1, '#e8718a', '#ffd9a0'], [0.28, 0.17, 0.5, '#5fa8c9', '#fff3df']]) { c.save(); c.translate(W * x, H * y); c.scale(s, s); c.fillStyle = a; dot(c, 0, 0, 24); poly(c, -20, 13, 20, 13, 6, 32, -6, 32); c.fillStyle = b; c.beginPath(); c.ellipse(0, 0, 9, 24, 0, 0, TAU); c.fill(); poly(c, -7, 15, 7, 15, 2.5, 32, -2.5, 32); c.fillStyle = '#8b5a4a'; c.beginPath(); c.roundRect(-6, 38, 12, 9, 2); c.fill(); c.strokeStyle = '#8b5a4a'; c.lineWidth = 1; c.beginPath(); c.moveTo(-5, 32); c.lineTo(-5, 38); c.moveTo(5, 32); c.lineTo(5, 38); c.stroke(); c.restore(); } },
  rings(c, W, H, k, rnd, p) { c.save(); c.translate(W * 0.16, H * 0.27); c.rotate(-0.35); const g = c.createLinearGradient(0, -26, 0, 26); g.addColorStop(0, mix(p.accent, k.sky[2], 0.2)); g.addColorStop(1, k.sky[1]); c.strokeStyle = mix(p.accent, k.sky[2], 0.35); c.lineWidth = 5; c.beginPath(); c.ellipse(0, 0, 44, 12, 0, Math.PI, TAU); c.stroke(); c.fillStyle = g; dot(c, 0, 0, 25); c.beginPath(); c.ellipse(0, 0, 44, 12, 0, 0, Math.PI); c.stroke(); c.restore(); },
  comet(c, W, H) { for (const [x, y, s] of [[0.13, 0.3, 1], [0.3, 0.13, 0.5]]) { c.save(); c.translate(W * x, H * y); c.rotate(-0.55); c.scale(s, s); const g = c.createLinearGradient(0, 0, 120, 0); g.addColorStop(0, 'rgba(210,235,255,.85)'); g.addColorStop(1, 'rgba(210,235,255,0)'); c.fillStyle = g; poly(c, 0, -8, 125, -2, 125, 2, 0, 8); c.fillStyle = '#fff'; dot(c, 0, 0, 9); c.restore(); } },
  aurora(c, W, H) { ['rgba(120,255,200,', 'rgba(140,200,255,', 'rgba(210,150,255,'].forEach((col, i) => { const top = H * (0.12 + i * 0.05); for (let x = 0; x < W; x += 3) { const y = top + Math.sin(x / 47 + i * 2) * 20 + Math.sin(x / 21 + i) * 7, h = H * 0.17 * (0.65 + 0.35 * Math.sin(x / 33 + i * 1.7)); const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, `${col}0)`); g.addColorStop(0.65, `${col}.17)`); g.addColorStop(1, `${col}0)`); c.fillStyle = g; c.fillRect(x, y, 3, h); } }); },
  nebula(c, W, H, k, rnd, p) { [['#ff8fd0', 0.12, 0.25], [p.accent, 0.3, 0.33], ['#8fb0ff', 0.8, 0.2], [p.ground, 0.92, 0.42]].forEach(([col, x, y], i) => { const r = W * (0.34 - i * 0.03), [a, b, d] = rgb(col), g = c.createRadialGradient(W * x, H * y, 0, W * x, H * y, r); g.addColorStop(0, `rgba(${a},${b},${d},.34)`); g.addColorStop(1, `rgba(${a},${b},${d},0)`); c.fillStyle = g; c.fillRect(W * x - r, H * y - r, r * 2, r * 2); }); },
  constellation(c, W, H, k, rnd) { c.strokeStyle = c.fillStyle = '#fff3df'; const P = Array.from({ length: 7 }, (_, i) => [W * (0.05 + i * 0.045 + rnd() * 0.03), H * (0.16 + rnd() * 0.17)]); c.globalAlpha = 0.35; c.lineWidth = 1.3; c.beginPath(); P.forEach((q) => c.lineTo(...q)); c.stroke(); c.globalAlpha = 0.95; for (const [x, y] of P) dot(c, x, y, 1.8 + rnd() * 1.6); },
  twin(c, W, H, k, rnd, p) { c.fillStyle = mix(p.accent, '#ffffff', 0.35); c.globalAlpha = 0.85; dot(c, W * 0.17, H * 0.28, 20); c.fillStyle = mix(p.accent, k.sky[1], 0.4); dot(c, W * 0.155, H * 0.275, 4.5); dot(c, W * 0.185, H * 0.29, 3); c.fillStyle = mix(p.ground, '#ffffff', 0.3); dot(c, W * 0.29, H * 0.2, 8); },
  lanterns(c, W, H, k, rnd) { for (let i = 0; i < 9; i++) { const x = W * (i % 3 === 2 ? 0.86 + rnd() * 0.1 : 0.04 + rnd() * 0.27), y = H * (0.17 + rnd() * 0.24), s = 5 + rnd() * 6; const g = c.createRadialGradient(x, y, 1, x, y, s * 3.4); g.addColorStop(0, 'rgba(255,190,90,.5)'); g.addColorStop(1, 'rgba(255,190,90,0)'); c.fillStyle = g; c.fillRect(x - s * 4, y - s * 4, s * 8, s * 8); c.fillStyle = '#ffb45c'; c.beginPath(); c.roundRect(x - s * 0.7, y - s, s * 1.4, s * 2, s * 0.45); c.fill(); c.fillStyle = '#ffe6a0'; c.beginPath(); c.roundRect(x - s * 0.35, y - s * 0.2, s * 0.7, s * 1.1, 2); c.fill(); } },
  kites(c, W, H) { for (const [x, y, s, col] of [[0.14, 0.26, 21, '#e8718a'], [0.29, 0.17, 13, '#5fc2b5']]) { const px = W * x, py = H * y; c.strokeStyle = 'rgba(255,243,223,.7)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(px, py + s); c.bezierCurveTo(px + 22, py + s * 2.2, px - 20, py + s * 3, px + 4, py + s * 4.3); c.stroke(); c.fillStyle = col; poly(c, px, py - s, px + s * 0.75, py, px, py + s * 1.15, px - s * 0.75, py); c.fillStyle = 'rgba(255,255,255,.35)'; poly(c, px, py - s, px, py + s * 1.15, px - s * 0.75, py); c.fillStyle = col; for (let i = 1; i < 4; i++) { const q = py + s * (1.4 + i * 0.75); poly(c, px - 5, q - 3, px + 5, q + 3, px + 5, q - 3, px - 5, q + 3); } } },
};

// Paints the whole background and returns the stars, so some can twinkle.
export function paintScene(c, W, H, planet, { stars = 60, glow = true, focus } = {}) {
  const index = Math.max(0, PLANETS.findIndex((p) => p.name === planet.name));
  const [land, picture] = planet.view ?? ['hills', 'none'];
  const sky = (worldOf(index) ?? WORLDS[0]).sky.map((col, i) => mix(col, planet.ground, [0.02, 0.1, 0.2, 0.16, 0.1][i]));
  const k = { sky, far: mix(sky[3], sky[2], 0.55), mid: mix(sky[2], sky[1], 0.6), near: mix(sky[1], sky[0], 0.6) };
  const rnd = dice(index + 3);
  const g = c.createLinearGradient(0, 0, 0, H * 0.86);
  sky.forEach((col, i) => g.addColorStop([0, 0.28, 0.56, 0.8, 1][i], col));
  c.fillStyle = g; c.fillRect(0, 0, W, H);

  const list = Array.from({ length: stars }, (_, i) => ({ x: ((i * 0.618034 + index * 0.13) % 1) * W, y: ((i * 0.754878 + 0.13) % 1) ** 1.4 * H * 0.66, r: 0.6 + (i % 4) * 0.35 }));
  c.fillStyle = '#fff3df';
  for (const s of list) { c.globalAlpha = 0.85 * (1 - s.y / (H * 0.7)); dot(c, s.x, s.y, s.r); }
  c.globalAlpha = 1;
  c.save(); SKY[picture](c, W, H, k, rnd, planet); c.restore();
  // Thin clouds near the horizon add depth.
  c.fillStyle = 'rgba(255,255,255,.09)';
  for (let i = 0; i < 5; i++) { const x = W * rnd(), y = H * (0.5 + rnd() * 0.2), w = W * (0.16 + rnd() * 0.2); c.beginPath(); c.ellipse(x, y, w, H * 0.012, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(x + w * 0.3, y - H * 0.011, w * 0.5, H * 0.012, 0, 0, TAU); c.fill(); }
  c.save(); LAND[land](c, W, H, k, rnd, planet); c.restore();

  if (glow && focus) {
    // Light behind the planet and darker corners keep the eye on the planet.
    const a = c.createRadialGradient(focus.x, focus.y, focus.r * 0.8, focus.x, focus.y, focus.r * 2.2);
    a.addColorStop(0, 'rgba(255,243,223,.3)'); a.addColorStop(1, 'rgba(255,243,223,0)'); c.fillStyle = a; c.fillRect(0, 0, W, H);
    const v = c.createRadialGradient(focus.x, focus.y, focus.r * 2, focus.x, focus.y, Math.hypot(W, H) * 0.62);
    v.addColorStop(0, 'rgba(12,8,35,0)'); v.addColorStop(1, 'rgba(12,8,35,.5)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
  }
  return list;
}

/* ---------- planet map ---------- */

// Landscape and two sky pictures for each world on the map.
const MAP = [
  ['hills', 'birds', 'balloon'], ['lake', 'balloon', 'constellation'], ['peaks', 'lanterns', 'birds'], ['mushrooms', 'comet', 'rings'],
  ['ocean', 'kites', 'birds'], ['forest', 'lanterns', 'constellation'], ['crystals', 'nebula', 'twin'], ['town', 'aurora', 'comet'],
];
const puff = (c, x, y, s) => { c.beginPath(); c.arc(x - s * 0.8, y, s * 0.5, 0, TAU); c.arc(x, y - s * 0.3, s * 0.75, 0, TAU); c.arc(x + s * 0.8, y, s * 0.5, 0, TAU); c.rect(x - s * 0.8, y, s * 1.6, s * 0.5); c.fill(); };

export function paintWorld(c, W, H, w, planet) {
  const { sky } = WORLDS[w], [land, one, two] = MAP[w], rnd = dice(w + 11);
  const k = { sky, far: mix(sky[3], sky[2], 0.55), mid: mix(sky[2], sky[1], 0.6), near: mix(sky[1], sky[0], 0.6) };
  const g = c.createLinearGradient(0, 0, 0, H * 0.9);
  sky.forEach((col, i) => g.addColorStop([0, 0.25, 0.52, 0.78, 1][i], col));
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = '#fff3df';
  for (let i = 0; i < W * 0.3; i++) { const y = rnd() ** 1.3 * H * 0.7; c.globalAlpha = (0.3 + rnd() * 0.6) * (1 - y / (H * 0.75)); dot(c, rnd() * W, y, 0.6 + rnd() * 1.3); }
  c.globalAlpha = 0.9;
  c.save(); SKY[one](c, W, H, k, rnd, planet); c.restore();
  c.save(); c.translate(W, H * 0.24); c.scale(-1, 1); SKY[two](c, W, H, k, rnd, planet); c.restore();
  for (let i = 0; i < 6; i++) { c.fillStyle = '#ffffff'; c.globalAlpha = 0.09 + rnd() * 0.1; puff(c, W * (i % 2 ? 0.8 + rnd() * 0.2 : rnd() * 0.2), H * (0.2 + i * 0.09), 20 + rnd() * 22); }
  c.globalAlpha = 1;
  c.save(); LAND[land](c, W, H, k, rnd, planet); c.restore();
}

/* ---------- weather ---------- */

const WEATHER = {
  petal: { color: '#ffc4dc', fall: 26, sway: 26, size: 3.6, flat: true },
  leaf: { color: '#f3b45e', fall: 32, sway: 34, size: 4, flat: true },
  snow: { color: '#ffffff', fall: 34, sway: 14, size: 2.4 },
  dust: { color: '#ffe2b0', fall: 6, sway: 60, size: 1.7 },
  ember: { color: '#ffab5e', fall: -36, sway: 16, size: 2.2, blink: 1 },
  bubble: { color: '#d8f4ff', fall: -26, sway: 12, size: 4, ring: true },
  firefly: { color: '#f4ff9c', fall: -5, sway: 40, size: 2.4, blink: 2 },
  spark: { color: '#fff3c4', fall: 5, sway: 12, size: 2, blink: 2.6 },
};
export function drawWeather(c, W, H, planet, t, n, wind = 0) {
  const w = WEATHER[planet.view?.[2]];
  if (!w || !n) return;
  c.fillStyle = c.strokeStyle = w.color; c.lineWidth = 1.2;
  for (let i = 0; i < n; i++) {
    const a = (i * 0.618034) % 1, b = (i * 0.754878) % 1, speed = 0.7 + a * 0.6;
    const y = (((b * H + t * w.fall * speed) % H) + H) % H;
    const x = (((a * W + Math.sin(t * 0.6 * speed + i * 2) * w.sway + wind * 70) % W) + W) % W;
    const r = w.size * (0.6 + b * 0.7);
    c.globalAlpha = (0.35 + a * 0.45) * (w.blink ? 0.5 + 0.5 * Math.sin(t * w.blink + i * 1.7) : 1);
    c.beginPath();
    if (w.flat) c.ellipse(x, y, r, r * (0.35 + 0.3 * Math.abs(Math.sin(t * 1.4 + i))), t * 0.7 + i, 0, TAU); else c.arc(x, y, r, 0, TAU);
    w.ring ? c.stroke() : c.fill();
  }
  c.globalAlpha = 1;
}
