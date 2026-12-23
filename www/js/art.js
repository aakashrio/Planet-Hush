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
  } else if (type === 'bear') {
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
  if (type === 'owl') {
    c.fillStyle = f.pale; for (const s of [-1, 1]) circle(c, s * 5.2, -1, 6.2);
    eyes(c, 5.2, -1, 3.1, closed);
    c.fillStyle = '#f3a53c'; soft(c, 1, -2, 2.6, 2, 2.6, 0, 6);
    return;
  }
  c.fillStyle = f.pale;
  if (type === 'fox') { for (const s of [-1, 1]) oval(c, s * 6, 5, 6, 4.8, s * -0.35); }
  else if (type !== 'bunny') oval(c, 0, 5, 5.6, 4.2);
  eyes(c, 5.6, -0.6, 2.1, closed);
  c.fillStyle = 'rgba(240,120,120,.4)'; for (const s of [-1, 1]) oval(c, s * 9, 3.6, 2.2, 1.5);
  c.fillStyle = type === 'bunny' ? '#ef8fa0' : INK; oval(c, 0, 3, 2, 1.5);
}

// Whole animal: sitting up when awake, curled up when asleep.
export function animal(c, type, asleep, blink = false) {
  const f = FUR[type];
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
  c.fillStyle = roof; c.fillRect(6, -44, 6, 12);
  c.fillStyle = '#fff3e4'; c.beginPath(); c.roundRect(-14, -27, 28, 38, 3); c.fill();
  c.fillStyle = 'rgba(43,22,70,.08)'; c.fillRect(6, -27, 8, 38);
  c.fillStyle = roof; soft(c, 5, -17, -26, 17, -26, 0, -43);
  c.fillStyle = 'rgba(255,255,255,.16)'; shape(c, -17, -27, -2, -27, 0, -43);
  c.fillStyle = '#8b5a4a'; c.beginPath(); c.roundRect(3, -14, 8, 24, [4, 4, 0, 0]); c.fill();
}
export function windowLight(c, asleep) {
  c.fillStyle = asleep ? '#4a3d6e' : '#ffd66b';
  c.beginPath(); c.roundRect(-10, -20, 10, 11, 3); c.fill();
  c.fillStyle = '#fff3e4'; c.fillRect(-5.6, -20, 1.2, 11); c.fillRect(-10, -15, 10, 1.2);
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

export function moon(c, r) {
  c.fillStyle = CREAM; circle(c, 0, 0, r);
  c.fillStyle = '#f0dcc0';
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
  c.save(); c.fillStyle = p.ground; circle(c, 0, 0, R);
  c.beginPath(); c.arc(0, 0, R, 0, TAU); c.clip();
  c.fillStyle = p.deep; c.globalAlpha = 0.4; circle(c, 0, 0, R * 0.8);
  c.globalAlpha = 0.45;
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, d = R * (0.12 + 0.075 * i), r = R * (0.1 + ((i * 7) % 5) * 0.022);
    oval(c, d * Math.cos(a), d * Math.sin(a), r * 1.25, r, a);
  }
  c.fillStyle = p.accent; c.globalAlpha = 0.28;
  for (let i = 0; i < 7; i++) { const a = i * 1.9 + 0.6, d = R * (0.25 + 0.09 * i); circle(c, d * Math.cos(a), d * Math.sin(a), R * 0.035); }
  c.restore();
  if (!withHouses) return;
  p.animals.forEach((_, i) => {
    c.save(); c.rotate(((i + 0.5) * TAU) / n); c.translate(0, -R); c.scale(s, s); decoration(c, p.decor, p, i); c.restore();
    c.save(); c.rotate((i * TAU) / n); c.translate(0, -R); c.scale(s, s); c.translate(-17, 0); house(c, i); c.restore();
  });
  // Cover the foundations with a rim of ground.
  c.strokeStyle = p.ground; c.lineWidth = 14 * s; c.beginPath(); c.arc(0, 0, R - 5 * s, 0, TAU); c.stroke();
}
