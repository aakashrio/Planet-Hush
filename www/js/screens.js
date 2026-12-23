// Planet map, score, pause and settings. HTML only; no game rules.
import { PLANETS } from './planets.js';
import { planetPicture } from './draw.js';

export const $ = (id) => document.getElementById(id);
const STEP = 158;       // px between two planets on the map
const TOP = 90, END = 120;

export function paintStars(el, count) {
  if (el.childElementCount !== 3) {
    el.innerHTML = '<svg><use href="#i-star"/></svg>'.repeat(3);
  }
  [...el.children].forEach((s, i) => s.classList.toggle('on', i < count));
  el.setAttribute('aria-label', `${count} of 3 stars`);
}

// Planet 1 is at the bottom; the path climbs towards the last one.
const spot = (i) => ({ x: 50 + 27 * Math.sin(i * 1.15 + 0.3), y: TOP + (PLANETS.length - 1 - i) * STEP });

export function buildMap(onPick) {
  const path = $('path');
  const height = TOP + (PLANETS.length - 1) * STEP + END;
  path.style.height = `calc(${height}px + var(--bottom))`;
  const points = PLANETS.map((_, i) => spot(i));
  const d = points.map((p, i) => {
    if (!i) return `M${p.x} ${p.y}`;
    const a = points[i - 1], mid = (a.y + p.y) / 2;
    return `C${a.x} ${mid} ${p.x} ${mid} ${p.x} ${p.y}`;
  }).join('');
  path.innerHTML = `<svg viewBox="0 0 100 ${height}" preserveAspectRatio="none" style="height:${height}px" aria-hidden="true"><path d="${d}"/></svg>`;
  PLANETS.forEach((planet, i) => {
    const b = document.createElement('button');
    b.className = 'planet';
    b.style.left = `${points[i].x}%`; b.style.top = `${points[i].y}px`;
    b.innerHTML = `<svg class="lock"><use href="#i-lock"/></svg><b>${i + 1} ${planet.name}</b><span class="stars"></span>`;
    b.prepend(planetPicture(planet, 104, Math.min(devicePixelRatio || 1, 2)));
    b.addEventListener('click', () => onPick(i));
    path.append(b);
  });
}

export function refreshMap(data) {
  const buttons = $('path').querySelectorAll('.planet');
  const next = PLANETS.findIndex((p) => data.unlocked.includes(p.name) && !data.stars[p.name]);
  buttons.forEach((b, i) => {
    const { name } = PLANETS[i], open = data.unlocked.includes(name), stars = data.stars[name] ?? 0;
    b.disabled = !open;
    b.classList.toggle('next', i === next);
    b.querySelector('.lock').toggleAttribute('hidden', open);
    const row = b.querySelector('.stars');
    paintStars(row, stars);
    row.style.visibility = stars ? '' : 'hidden';
    b.setAttribute('aria-label', `${i + 1} ${name}, ${open ? `${stars} of 3 stars` : 'locked'}`);
  });
  $('total').textContent = `${Object.values(data.stars).reduce((a, b) => a + b, 0)}/${PLANETS.length * 3}`;
}

export function scrollMapTo(index) {
  const map = $('map');
  map.scrollTop = $('path').offsetTop + spot(index).y - map.clientHeight * 0.55;
}

let hintTimer;
export function showHint(text) {
  const el = $('hint');
  el.textContent = text; el.classList.add('show');
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => el.classList.remove('show'), 5000);
}
export function hideHint() { clearTimeout(hintTimer); $('hint').classList.remove('show'); }
