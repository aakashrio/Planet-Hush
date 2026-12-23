// Animals, houses and decorations. Every function draws around a local origin
// that sits on the ground, with up being -y. Units are "house" units (~1 css px).
const TAU = Math.PI * 2;
export const INK = '#2b1646';
export const CREAM = '#fff3df';

// Android WebViews older than version 99 have no roundRect.
CanvasRenderingContext2D.prototype.roundRect ??= function (x, y, w, h, radii) {
  const [a, b = a, d = a, e = b] = [radii].flat();
  this.moveTo(x + a, y);
  this.arcTo(x + w, y, x + w, y + h, b); this.arcTo(x + w, y + h, x, y + h, d);
  this.arcTo(x, y + h, x, y, e); this.arcTo(x, y, x + w, y, a);
  this.closePath();
};

const circle = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const oval = (c, x, y, rx, ry, a = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fill(); };
const shape = (c, ...p) => {
  c.beginPath(); c.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.closePath(); c.fill();
};
// Triangle with rounded corners.
const soft = (c, r, ...p) => {
  c.lineJoin = 'round'; c.lineWidth = r; c.strokeStyle = c.fillStyle;
  shape(c, ...p); c.stroke();
};

const FUR = {
  fox: { main: '#f2843f', pale: '#fff1e0', dark: '#8c3f2a' },
  bunny: { main: '#fbeee9', pale: '#ffffff', dark: '#f3b3bd' },
  bear: { main: '#a9704e', pale: '#e3bd98', dark: '#7c4d38' },
  cat: { main: '#6f6796', pale: '#e9e3f6', dark: '#4d4670' },
  owl: { main: '#b98a5e', pale: '#f6e2c0', dark: '#8a5f42' },
  frog: { main: '#74c365', pale: '#dcf3b6', dark: '#4b9450' },
  raccoon: { main: '#8d93a8', pale: '#eef0f6', dark: '#454a63' },
};
export const ANIMALS = Object.keys(FUR);

function ears(c, type, f, closed) {
  c.fillStyle = f.main;
  if (type === 'fox' || type === 'cat') {
    const h = type === 'fox' ? 20 : 17;
    for (const s of [-1, 1]) {
      c.fillStyle = f.main; soft(c, 3, s * 10, -4, s * 9.5, -h, s * 2, -10);
      c.fillStyle = type === 'fox' ? f.dark : '#e8a9bd'; soft(c, 1, s * 8.4, -8, s * 8.2, -h + 4.5, s * 5, -10);
    }
  } else if (type === 'bunny') {
    for (const s of [-1, 1]) {
      const tilt = closed ? s * 1.35 : s * 0.16;
      c.save(); c.translate(s * 4.5, -8); c.rotate(tilt);
      c.fillStyle = f.main; oval(c, 0, -9, 4, 11);
      c.fillStyle = f.dark; oval(c, 0, -9, 1.9, 7.5);
      c.restore();
    }
  } else if (type === 'bear' || type === 'raccoon') {
    for (const s of [-1, 1]) {
      c.fillStyle = f.main; circle(c, s * 9, -9, 5);
      c.fillStyle = f.pale; circle(c, s * 9, -9, 2.6);
    }
  } else if (type === 'owl') {
    for (const s of [-1, 1]) { c.fillStyle = f.dark; soft(c, 2, s * 11, -5, s * 11, -15, s * 3, -10); }
  }
}

function eyes(c, x, y, r, closed) {
  if (closed) {
    c.strokeStyle = INK; c.lineWidth = 1.6; c.lineCap = 'round';
    for (const s of [-1, 1]) { c.beginPath(); c.arc(s * x, y - 0.8, 2.7, 0.25, Math.PI - 0.25); c.stroke(); }
    return;
  }
  for (const s of [-1, 1]) {
    c.fillStyle = INK; circle(c, s * x, y, r);
    c.fillStyle = '#fff'; circle(c, s * x + r * 0.35, y - r * 0.35, r * 0.36);
  }
}

// Head centred on the origin, radius about 12.
export function head(c, type, closed) {
  const f = FUR[type];
  ears(c, type, f, closed);
  c.fillStyle = f.main;
  if (type === 'frog') {
    for (const s of [-1, 1]) circle(c, s * 6.5, -8, 5.6);
    oval(c, 0, 0, 13.5, 10.5);
    if (!closed) { c.fillStyle = '#fff'; for (const s of [-1, 1]) circle(c, s * 6.5, -8.5, 4); }
    eyes(c, 6.5, -8.2, 2.5, closed);
    c.fillStyle = '#f7a8a0'; for (const s of [-1, 1]) oval(c, s * 9, 1.5, 2.3, 1.5);
    c.strokeStyle = f.dark; c.lineWidth = 1.6; c.lineCap = 'round';
    c.beginPath(); c.arc(0, -2.5, 7, 0.5, Math.PI - 0.5); c.stroke();
    return;
  }
  oval(c, 0, 0, 13, 11.8);
  c.fillStyle = 'rgba(255,255,255,.14)'; oval(c, -2.5, -6, 7.5, 4, -0.2);
  if (type === 'owl') {
    c.fillStyle = f.pale; for (const s of [-1, 1]) circle(c, s * 5.2, -1, 6.2);
    eyes(c, 5.2, -1, 3.1, closed);
    c.fillStyle = '#f3a53c'; soft(c, 1, -2, 2.6, 2, 2.6, 0, 6);
    return;
  }
  c.fillStyle = f.pale;
  if (type === 'fox') { for (const s of [-1, 1]) oval(c, s * 6, 5, 6, 4.8, s * -0.35); }
  else if (type !== 'bunny') oval(c, 0, 5, 5.6, 4.2);
  if (type === 'raccoon') { // the mask
    c.fillStyle = f.dark; for (const s of [-1, 1]) oval(c, s * 6, -0.4, 5.6, 4, s * 0.35);
    c.fillStyle = f.pale; for (const s of [-1, 1]) oval(c, s * 6, -6, 4, 1.6, s * 0.3);
    if (closed) { c.strokeStyle = f.pale; c.lineWidth = 1.5; c.lineCap = 'round'; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 5.6, -1.4, 2.7, 0.25, Math.PI - 0.25); c.stroke(); } }
    else { c.fillStyle = f.pale; for (const s of [-1, 1]) circle(c, s * 5.6, -0.6, 2.9); eyes(c, 5.6, -0.6, 2.1, false); }
  } else eyes(c, 5.6, -0.6, 2.1, closed);
  if (type === 'cat' || type === 'fox') { // whiskers
    c.strokeStyle = 'rgba(43,22,70,.35)'; c.lineWidth = 0.7;
    for (const s of [-1, 1]) for (const k of [-1, 1]) { c.beginPath(); c.moveTo(s * 9, 4 + k); c.lineTo(s * 15, 3.6 + k * 2.4); c.stroke(); }
  }
  c.fillStyle = 'rgba(240,120,120,.4)'; for (const s of [-1, 1]) oval(c, s * 9, 3.6, 2.2, 1.5);
  c.fillStyle = type === 'bunny' ? '#ef8fa0' : INK; oval(c, 0, 3, 2, 1.5);
}

// Whole animal: sitting up when awake, curled up when asleep.
export function animal(c, type, asleep, blink = false) {
  const f = FUR[type];
  c.fillStyle = 'rgba(43,22,70,.2)'; oval(c, asleep ? 4 : 0, -0.5, asleep ? 20 : 14, 3);
  if (type === 'raccoon') { // ringed tail
    const [x, y, a] = asleep ? [15, -5, 1.4] : [12, -9, 0.55];
    c.save(); c.translate(x, y); c.rotate(a);
    c.fillStyle = f.main; oval(c, 0, 0, 5, 11);
    c.beginPath(); c.ellipse(0, 0, 5, 11, 0, 0, TAU); c.clip();
    c.fillStyle = f.dark; for (const k of [-9, -3, 3]) c.fillRect(-6, k, 12, 2.8);
    c.restore();
  }
  if (asleep) {
    c.fillStyle = f.main;
    if (type === 'fox' || type === 'cat') {
      oval(c, 14, -5, 8, 4.6, -0.3);
      c.fillStyle = type === 'fox' ? f.pale : f.dark; oval(c, 18.5, -6.5, 3.6, 3, -0.3);
      c.fillStyle = f.main;
    }
    oval(c, 5, -9, 14, 9.5);
    c.fillStyle = type === 'owl' ? f.dark : f.pale;
    c.globalAlpha = 0.45; oval(c, 8, -7, 8, 5.5); c.globalAlpha = 1;
    c.save(); c.translate(-5, -10.5); c.rotate(-0.12); c.scale(0.95, 0.95); head(c, type, true); c.restore();
    return;
  }
  c.fillStyle = f.main;
  if (type === 'fox') {
    oval(c, 12, -10, 5, 10, 0.5); c.fillStyle = f.pale; oval(c, 15, -16.5, 3.4, 4.4, 0.5); c.fillStyle = f.main;
  } else if (type === 'cat') {
    c.strokeStyle = f.main; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(8, -3); c.quadraticCurveTo(18, -4, 14, -15); c.stroke();
  } else if (type === 'bunny') { c.fillStyle = '#fff'; circle(c, 10.5, -5, 4); c.fillStyle = f.main; }
  oval(c, 0, -10, 10.5, 11);
  c.fillStyle = 'rgba(43,22,70,.1)'; oval(c, 5, -8, 5, 9);
  c.fillStyle = f.pale; oval(c, 0, -8, 6.4, 7.6);
  if (type === 'owl') { c.fillStyle = f.dark; for (const s of [-1, 1]) oval(c, s * 9.5, -11, 3.6, 8, s * 0.15); }
  c.fillStyle = type === 'owl' ? '#f3a53c' : type === 'fox' || type === 'bear' ? f.dark : f.main;
  for (const s of [-1, 1]) oval(c, s * 5, -1.2, 4, 2.4);
  c.save(); c.translate(0, -26); head(c, type, blink); c.restore();
}

const ROOFS = ['#d9607a', '#5b78c7', '#e08a4a', '#7d62b8', '#4c9c94', '#c9577f', '#c98d3a', '#5f8f58'];

// House without its window light, so the still parts can be cached.
export function house(c, i) {
  const roof = ROOFS[i % ROOFS.length];
  c.fillStyle = 'rgba(43,22,70,.18)'; oval(c, 2, 0, 20, 3.5);
  c.fillStyle = '#b9786a'; c.fillRect(6, -45, 6.5, 13); c.fillStyle = '#d99a86'; c.fillRect(5, -47, 8.5, 3);
  c.fillStyle = '#fff3e4'; c.beginPath(); c.roundRect(-14, -27, 28, 38, 3); c.fill();
  c.fillStyle = 'rgba(43,22,70,.09)'; c.fillRect(6, -27, 8, 38); c.fillRect(-14, -26, 28, 3);
  c.fillStyle = 'rgba(180,140,120,.35)'; for (const [x, y] of [[-12, -5], [-8, -2], [-12, 0], [9, -23], [11, -20]]) c.fillRect(x, y, 3.4, 1.5);
  c.fillStyle = roof; soft(c, 5, -17, -26, 17, -26, 0, -43);
  c.save(); c.beginPath(); c.moveTo(-19, -25); c.lineTo(19, -25); c.lineTo(0, -45); c.clip(); // roof tiles
  c.strokeStyle = 'rgba(43,22,70,.16)'; c.lineWidth = 1.1;
  for (let y = 0; y < 4; y++) for (let x = -5; x < 6; x++) { c.beginPath(); c.arc(x * 5 + (y % 2) * 2.5, -30 - y * 4, 2.6, 0, Math.PI); c.stroke(); }
  c.restore();
  c.fillStyle = 'rgba(255,255,255,.18)'; shape(c, -17, -27, -2, -27, 0, -43);
  c.fillStyle = '#7a4c3f'; c.beginPath(); c.roundRect(2.2, -15, 9.6, 25, [5, 5, 0, 0]); c.fill();
  c.fillStyle = '#a06a55'; c.beginPath(); c.roundRect(3.4, -13.6, 7.2, 24, [4, 4, 0, 0]); c.fill();
  c.fillStyle = '#ffd66b'; circle(c, 9, -6, 0.9);
}
export function windowLight(c, asleep) {
  if (!asleep) {
    const g = c.createRadialGradient(-5, -14, 3, -5, -14, 17);
    g.addColorStop(0, 'rgba(255,214,107,.55)'); g.addColorStop(1, 'rgba(255,214,107,0)');
    c.fillStyle = g; c.fillRect(-23, -32, 36, 36);
  }
  c.fillStyle = '#c99a7c'; c.beginPath(); c.roundRect(-11.4, -21.4, 12.8, 13.6, 3.5); c.fill();
  c.fillStyle = asleep ? '#4a3d6e' : '#ffd66b';
  c.beginPath(); c.roundRect(-10, -20, 10, 11, 2.6); c.fill();
  c.fillStyle = '#fff3e4'; c.fillRect(-5.6, -20, 1.2, 11); c.fillRect(-10, -15, 10, 1.2);
  c.fillStyle = '#7fb36a'; c.beginPath(); c.roundRect(-12, -8.6, 14, 2.6, 1.3); c.fill(); // flower box
  c.fillStyle = '#ff9fb8'; circle(c, -9.5, -9.4, 1.5); circle(c, -5, -9.8, 1.6); circle(c, -0.6, -9.4, 1.5);
}

export function decoration(c, kind, p, k) {
  const v = 0.85 + (k % 3) * 0.12;
  c.save(); c.scale(v, v);
  switch (kind) {
    case 'flower':
      c.strokeStyle = p.deep; c.lineWidth = 2;
      for (const [x, h] of [[-6, 12], [4, 17]]) {
        c.beginPath(); c.moveTo(x, 3); c.lineTo(x, -h); c.stroke();
        c.fillStyle = p.accent; for (let i = 0; i < 5; i++) circle(c, x + 3.4 * Math.cos(i * 1.257), -h + 3.4 * Math.sin(i * 1.257), 2.6);
        c.fillStyle = '#ffc646'; circle(c, x, -h, 2.1);
      } break;
    case 'tree':
      c.fillStyle = '#8b5a4a'; c.fillRect(-2, -14, 4, 18);
      c.fillStyle = p.deep; circle(c, 0, -22, 10); c.fillStyle = p.accent; c.globalAlpha = 0.55; circle(c, -3, -25, 6); break;
    case 'pine':
      c.fillStyle = '#8b5a4a'; c.fillRect(-2, -6, 4, 10);
      c.fillStyle = p.deep; soft(c, 3, -9, -6, 9, -6, 0, -20); soft(c, 3, -7, -15, 7, -15, 0, -28);
      c.fillStyle = p.accent; c.globalAlpha = 0.7; soft(c, 2, -3.4, -23, 3.4, -23, 0, -29); break;
    case 'mushroom':
      c.fillStyle = '#fff3e4'; c.beginPath(); c.roundRect(-3, -12, 6, 16, 3); c.fill();
      c.fillStyle = p.deep; c.beginPath(); c.arc(0, -11, 10, Math.PI, 0); c.closePath(); c.fill();
      c.fillStyle = p.accent; circle(c, -4, -15, 2); circle(c, 3, -17, 1.7); circle(c, 6, -13, 1.3); break;
    case 'coral':
      c.strokeStyle = p.accent; c.lineWidth = 4; c.lineCap = 'round';
      for (const [x, y] of [[-8, -15], [0, -21], [8, -13]]) { c.beginPath(); c.moveTo(0, 3); c.quadraticCurveTo(x, -4, x, y); c.stroke(); } break;
    case 'reed':
      c.strokeStyle = p.deep; c.lineWidth = 2;
      for (const [x, h] of [[-5, 17], [1, 24], [6, 14]]) {
        c.beginPath(); c.moveTo(x * 0.5, 3); c.lineTo(x, -h); c.stroke();
        c.fillStyle = '#8b5a4a'; oval(c, x, -h, 2.2, 5);
      } break;
    case 'cactus':
      c.strokeStyle = p.accent; c.lineWidth = 6; c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(0, 3); c.lineTo(0, -21); c.stroke(); c.lineWidth = 4;
      c.beginPath(); c.moveTo(0, -7); c.lineTo(8, -7); c.lineTo(8, -14); c.moveTo(0, -10); c.lineTo(-8, -10); c.lineTo(-8, -16); c.stroke();
      c.fillStyle = '#ff9fb0'; circle(c, 0, -24, 2.6); break;
    case 'crystal':
      c.fillStyle = p.accent; shape(c, -4, 4, -8, -12, -3, -20, 2, -11, 1, 4);
      c.globalAlpha = 0.7; shape(c, 1, 4, 4, -9, 8, -13, 10, -7, 7, 4);
      c.fillStyle = '#fff'; c.globalAlpha = 0.45; shape(c, -4, 4, -8, -12, -3, -20); break;
    default:
      c.fillStyle = p.deep; oval(c, -2, -2, 10, 8); c.fillStyle = p.accent; c.globalAlpha = 0.5; oval(c, -4, -5, 5, 3);
  }
  c.restore();
}

// Light from above and shade below. Drawn over the planet without turning with it.
export function planetShade(c, R) {
  c.beginPath(); c.arc(0, 0, R, 0, TAU); c.clip();
  let g = c.createRadialGradient(0, -R * 0.95, R * 0.1, 0, -R * 0.95, R * 1.15);
  g.addColorStop(0, 'rgba(255,248,228,.42)'); g.addColorStop(1, 'rgba(255,248,228,0)');
  c.fillStyle = g; c.fillRect(-R, -R, R * 2, R * 2);
  g = c.createRadialGradient(0, -R * 0.45, R * 0.7, 0, -R * 0.45, R * 1.5);
  g.addColorStop(0, 'rgba(30,14,62,0)'); g.addColorStop(1, 'rgba(30,14,62,.52)');
  c.fillStyle = g; c.fillRect(-R, -R, R * 2, R * 2);
}

// Held by a flying animal; (0, 0) is where the strings meet.
export function parachute(c, i) {
  const [a, b] = [['#e8718a', '#fff3df'], ['#5fa8c9', '#ffe2a8'], ['#f3a948', '#fff3df'], ['#8a6fd0', '#ffd3e0']][i % 4];
  c.strokeStyle = 'rgba(255,243,223,.85)'; c.lineWidth = 1.3; c.beginPath();
  for (const x of [-25, -9, 9, 25]) { c.moveTo(0, 0); c.lineTo(x, -34); }
  c.stroke();
  c.fillStyle = a; c.beginPath(); c.arc(0, -34, 26, Math.PI, 0); c.closePath(); c.fill();
  c.fillStyle = b; c.beginPath(); c.ellipse(0, -34, 9.5, 26, 0, Math.PI, 0); c.closePath(); c.fill();
}

export function moon(c, r) {
  const g = c.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.2, 0, 0, r);
  g.addColorStop(0, '#fffaf0'); g.addColorStop(0.75, CREAM); g.addColorStop(1, '#ecd3b8');
  c.fillStyle = g; circle(c, 0, 0, r);
  c.fillStyle = '#f0dcc0'; circle(c, r * 0.62, -r * 0.45, r * 0.09); circle(c, -r * 0.66, r * 0.3, r * 0.1);
  circle(c, -r * 0.35, -r * 0.3, r * 0.2); circle(c, r * 0.38, r * 0.02, r * 0.14); circle(c, -r * 0.05, r * 0.5, r * 0.17);
  c.strokeStyle = '#a98a86'; c.lineWidth = r * 0.055; c.lineCap = 'round';
  for (const s of [-1, 1]) { c.beginPath(); c.arc(s * r * 0.24, r * 0.12, r * 0.11, 0.3, Math.PI - 0.3); c.stroke(); }
  c.beginPath(); c.arc(0, r * 0.26, r * 0.09, 0.3, Math.PI - 0.3); c.stroke();
}
export function sun(c, r) {
  c.fillStyle = '#ffb648';
  for (let i = 0; i < 12; i++) { c.save(); c.rotate((i * TAU) / 12); soft(c, 3, -r * 0.16, -r * 1.1, r * 0.16, -r * 1.1, 0, -r * 1.36); c.restore(); }
  c.fillStyle = '#ffcb5c'; circle(c, 0, 0, r);
  c.fillStyle = '#ffdd8c'; circle(c, -r * 0.15, -r * 0.15, r * 0.7);
  c.fillStyle = INK; for (const s of [-1, 1]) circle(c, s * r * 0.3, -r * 0.05, r * 0.08);
  c.strokeStyle = INK; c.lineWidth = r * 0.07; c.lineCap = 'round'; c.beginPath(); c.arc(0, r * 0.08, r * 0.22, 0.4, Math.PI - 0.4); c.stroke();
}
export function cloud(c, r) {
  c.fillStyle = '#e8d9ee';
  circle(c, -r * 0.95, r * 0.15, r * 0.55); circle(c, r * 0.95, r * 0.18, r * 0.52);
  circle(c, -r * 0.35, -r * 0.2, r * 0.75); circle(c, r * 0.42, -r * 0.08, r * 0.66);
  c.beginPath(); c.roundRect(-r * 1.4, r * 0.1, r * 2.8, r * 0.62, r * 0.31); c.fill();
  c.fillStyle = 'rgba(255,255,255,.5)'; circle(c, -r * 0.45, -r * 0.35, r * 0.42);
}

// Planet ground with its patches, houses and decorations. Origin at the centre.
export function planetBody(c, p, R, s, withHouses = true) {
  const n = p.animals.length;
  c.save();
  // Tufts along the edge.
  c.fillStyle = p.deep;
  for (let i = 0; i < 64; i++) {
    c.save(); c.rotate((i * TAU) / 64 + (i % 3) * 0.02); const h = (2.5 + ((i * 7) % 5) * 0.9) * s;
    shape(c, -2.6 * s, -R + 2 * s, 0, -R - h, 2.6 * s, -R + 2 * s); c.restore();
  }
  c.fillStyle = p.ground; circle(c, 0, 0, R);
  c.beginPath(); c.arc(0, 0, R, 0, TAU); c.clip();
  // Layers of soil, darker towards the middle.
  c.fillStyle = p.deep;
  for (const [d, a] of [[0.86, 0.22], [0.7, 0.2], [0.5, 0.16]]) {
    c.globalAlpha = a; c.beginPath();
    for (let i = 0; i <= 90; i++) { const t = (i * TAU) / 90, w = R * (d + 0.018 * Math.sin(t * 9 + d * 20) + 0.012 * Math.sin(t * 5)); c.lineTo(w * Math.cos(t), w * Math.sin(t)); }
    c.fill();
  }
  for (let i = 0; i < 10; i++) { // hollows with a lit edge
    const a = i * 2.4 + n, d = R * (0.12 + 0.07 * i), r = R * (0.075 + ((i * 7) % 5) * 0.019), x = d * Math.cos(a), y = d * Math.sin(a);
    c.globalAlpha = 0.5; c.fillStyle = p.deep; oval(c, x, y, r * 1.25, r, a);
    c.globalAlpha = 0.22; c.fillStyle = '#2b1646'; oval(c, x - r * 0.1, y - r * 0.1, r, r * 0.76, a);
    c.globalAlpha = 0.35; c.strokeStyle = p.accent; c.lineWidth = R * 0.012; c.beginPath(); c.ellipse(x, y, r * 1.2, r * 0.95, a, 0.2, 2.2); c.stroke();
  }
  c.fillStyle = p.accent;
  for (let i = 0; i < 46; i++) { const a = i * 2.39996 + 0.6, d = R * Math.sqrt((i + 1) / 47) * 0.94; c.globalAlpha = 0.16 + (i % 4) * 0.08; circle(c, d * Math.cos(a), d * Math.sin(a), R * (0.008 + (i % 5) * 0.004)); }
  c.restore();
  if (!withHouses) return;
  p.animals.forEach((_, i) => {
    if (n < 7) for (const k of [0.29, 0.71]) { // small plants beside the big ones
      c.save(); c.rotate(((i + k) * TAU) / n); c.translate(0, -R); c.scale(s * 0.5, s * 0.5); decoration(c, p.decor, p, i + 1); c.restore();
    }
    c.save(); c.rotate(((i + 0.5) * TAU) / n); c.translate(0, -R); c.scale(s, s); decoration(c, p.decor, p, i); c.restore();
    c.save(); c.rotate((i * TAU) / n); c.translate(0, -R); c.scale(s, s); c.translate(-17, 0); house(c, i); c.restore();
  });
  // Cover the foundations with a rim of ground.
  c.strokeStyle = p.ground; c.lineWidth = 14 * s; c.beginPath(); c.arc(0, 0, R - 5 * s, 0, TAU); c.stroke();
}

/* ---------- small pictures for buttons ---------- */

export function icon(c, name) { // fits a circle of radius 20
  c.lineCap = c.lineJoin = 'round';
  if (name === 'boost') {
    c.fillStyle = '#4a2f7a'; circle(c, 0, 0, 20);
    c.fillStyle = 'rgba(255,214,107,.75)'; shape(c, -5, -6, 5, -6, 13, 17, -13, 17);
    c.save(); c.translate(0, -7); moon(c, 10); c.restore();
  } else if (name === 'blanket') {
    c.fillStyle = '#5b78c7'; c.beginPath(); c.roundRect(-15, -11, 30, 25, 6); c.fill();
    c.fillStyle = '#8fa8ea'; c.beginPath(); c.roundRect(-15, -11, 30, 8, [6, 6, 2, 2]); c.fill();
    c.fillStyle = '#ffd66b'; for (const [x, y] of [[-8, 4], [1, 8], [9, 3]]) { c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 1.4 : 3.3, a = (i * TAU) / 10 - Math.PI / 2; c.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); } c.fill(); }
  } else {
    c.strokeStyle = c.fillStyle = '#a9558c'; c.lineWidth = 3.4;
    c.beginPath(); c.moveTo(-6, 9); c.lineTo(-6, -11); c.lineTo(11, -14); c.lineTo(11, 6); c.stroke();
    oval(c, -10, 9.5, 5.6, 4.4, -0.3); oval(c, 7, 6.5, 5.6, 4.4, -0.3);
  }
}
