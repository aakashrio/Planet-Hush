// Planet map, stars, coins and shop. HTML only; no game rules.
import { PLANETS, WORLDS } from './planets.js';
import { ITEMS, AD_COINS } from './save-data.js';
import { itemPicture, planetPicture } from './draw.js';
import { buildBackdrop } from './map-art.js';
import policyPage from '../../docs/privacy.html?raw';

export const $ = (id) => document.getElementById(id);
const STEP = 158;       // px between two planets on the map
const GAP = 66;         // extra room for the name of each world
const TOP = 360, END = 120 + GAP;
const LAST = PLANETS.length - 1;

export function paintStars(el, count) {
  if (el.childElementCount !== 3) {
    el.innerHTML = '<svg><use href="#i-star"/></svg>'.repeat(3);
  }
  [...el.children].forEach((s, i) => s.classList.toggle('on', i < count));
  el.setAttribute('aria-label', `${count} of 3 stars`);
}

// Planet 1 is at the bottom; the path climbs towards the last one.
const curve = (points) => points.map((p, i) => {
  if (!i) return `M${p.x} ${p.y}`;
  const a = points[i - 1], mid = (a.y + p.y) / 2;
  return `C${a.x} ${mid} ${p.x} ${mid} ${p.x} ${p.y}`;
}).join('');
const spot = (i) => ({ x: 50 + 27 * Math.sin(i * 1.15 + 0.3), y: TOP + (LAST - i) * STEP + (WORLDS.length - 1 - Math.floor(i / 5)) * GAP });

export function buildMap(onPick) {
  const path = $('trail');
  const height = spot(0).y + END;
  path.style.height = `calc(${height}px + var(--bottom))`;
  const points = PLANETS.map((_, i) => spot(i));
  path.innerHTML = `<svg viewBox="0 0 100 ${height}" preserveAspectRatio="none" style="height:${height}px" aria-hidden="true"><path d="${curve(points)}"/><path id="walked"/></svg>`;
  // Each world has its own scenery, from below its first planet up to the next world.
  const PAD = 28, floor = (w) => (w < 0 ? height + 60 : w >= WORLDS.length ? -PAD : spot(w * 5).y + 141);
  buildBackdrop($('path'), WORLDS.map((_, w) => {
    const top = floor(w + 1);
    return { top: top + PAD, height: (w ? floor(w) : floor(-1)) - top };
  }));
  WORLDS.forEach((world, w) => {
    const h = document.createElement('p');
    h.className = 'world'; h.innerHTML = `<span>${world.name}<small><svg aria-hidden="true"><use href="#i-star"/></svg><i></i></small></span>`; h.style.top = `${spot(w * 5).y + 84}px`;
    path.append(h);
  });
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
  const buttons = $('trail').querySelectorAll('.planet');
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
  document.querySelectorAll('.world i').forEach((el, w) => {
    const stars = PLANETS.slice(w * 5, w * 5 + 5).reduce((sum, p) => sum + (data.stars[p.name] ?? 0), 0);
    el.textContent = `${stars}/15`;
  });
  // The part of the path that is already open is gold.
  const reached = PLANETS.reduce((far, p, i) => (data.unlocked.includes(p.name) ? i : far), 0);
  $('walked').setAttribute('d', curve(PLANETS.slice(0, reached + 1).map((_, i) => spot(i))));
  showCoins(data);
  $('total').textContent = `${Object.values(data.stars).reduce((a, b) => a + b, 0)}/${PLANETS.length * 3}`;
}

export function scrollMapTo(index) {
  const map = $('map');
  map.scrollTop = $('path').offsetTop + 28 + spot(index).y - map.clientHeight * 0.55;
}

// The same text as the web page, so there is only one policy to keep up to date.
export function fillPolicy() {
  const box = $('policy-text');
  if (box.childElementCount) return;
  const page = new DOMParser().parseFromString(policyPage, 'text/html');
  const date = page.querySelector('header p');
  box.append(date, ...page.querySelector('main').children);
  for (const a of box.querySelectorAll('a')) { a.target = '_blank'; a.rel = 'noopener'; }
}

export function showCoins(data) {
  for (const el of document.querySelectorAll('.coins')) el.textContent = data.coins;
}

/* ---------- helpers and shop ---------- */

const use = (id) => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;

export function buildHelpers(onUse) {
  for (const [key, item] of Object.entries(ITEMS)) {
    const b = document.createElement('button');
    b.className = 'helper'; b.dataset.item = key; b.dataset.name = item.name;
    b.append(itemPicture(key, 40), document.createElement('b'));
    b.addEventListener('click', () => onUse(key));
    $('helpers').append(b);
  }
}

export function buildShop(onBuy, onAd) {
  for (const [key, item] of Object.entries(ITEMS)) {
    const el = document.createElement('section');
    el.className = 'good'; el.dataset.item = key;
    el.innerHTML = `<h2>${item.name} <span></span></h2><p>${item.text}</p><div>
      <button class="buy" aria-label="Buy ${item.name} for ${item.price} coins">${use('i-coin')}${item.price}</button>
      <button class="ad" aria-label="Watch an ad for a free ${item.name}">${use('i-ad')}Free</button></div>`;
    el.prepend(itemPicture(key, 52));
    el.querySelector('.buy').addEventListener('click', () => onBuy(key));
    el.querySelector('.ad').addEventListener('click', () => onAd(key));
    $('goods').append(el);
  }
  const el = document.createElement('section');
  el.className = 'good';
  el.innerHTML = `${use('i-coin')}<h2>${AD_COINS} coins</h2><p>Finish planets to earn more</p><div>
    <button class="ad" aria-label="Watch an ad for ${AD_COINS} coins">${use('i-ad')}Free</button></div>`;
  el.querySelector('.ad').addEventListener('click', () => onAd('coins'));
  $('goods').append(el);
}

// `waiting` locks the shop while an ad loads or plays.
export function refreshGoods(data, waiting = false) {
  showCoins(data);
  for (const b of $('helpers').children) {
    const n = data.items[b.dataset.item];
    b.querySelector('b').textContent = n || '+';
    b.classList.toggle('empty', !n);
    b.setAttribute('aria-label', `${b.dataset.name}, ${n} left`);
  }
  for (const el of $('goods').children) {
    const key = el.dataset.item;
    if (key) {
      el.querySelector('h2 span').textContent = `× ${data.items[key]}`;
      el.querySelector('.buy').disabled = waiting || data.coins < ITEMS[key].price;
    }
    el.querySelector('.ad').disabled = waiting;
  }
}
export function shopNote(text) { $('shop-note').textContent = text; }
