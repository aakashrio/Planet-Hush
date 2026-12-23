// Shape of the saved progress, coins and shop. Pure functions, covered by tests.
import { PLANETS } from './planets.js';

export const GRAPHICS = ['low', 'medium', 'high'];

// Helpers sold in the shop. Prices are in coins.
export const ITEMS = {
  boost: { price: 40, name: 'Moonlight', text: 'Sleep comes twice as fast for 20 seconds' },
  blanket: { price: 50, name: 'Blanket', text: 'Stops the next wake-up' },
  lullaby: { price: 70, name: 'Lullaby', text: 'One animal falls asleep right away' },
};
export const AD_COINS = 40;
const COINS = { first: 20, star: 5, newStar: 10 };
const MAX = 99999;

export const defaults = () => ({
  version: 2,
  stars: {},
  unlocked: [PLANETS[0].name],
  coins: 0,
  items: { boost: 1, blanket: 1, lullaby: 1 },
  seen: [],                // tutorials already shown
  sound: true,
  music: true,
  vibration: true,
  graphics: null,          // null: not chosen by the player, the game picks
});

const count = (v, otherwise) => (Number.isInteger(v) && v >= 0 ? Math.min(v, MAX) : otherwise);

// Turns anything (missing, damaged, edited, from an older version) into safe data.
export function clean(raw) {
  const out = defaults();
  let data;
  try { data = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch { return out; }
  if (!data || typeof data !== 'object') return out;
  PLANETS.forEach((p, i) => {
    const s = data.stars?.[p.name];
    if (![1, 2, 3].includes(s)) return;
    out.stars[p.name] = s;
    unlock(out, i + 1);
  });
  if (Array.isArray(data.unlocked)) {
    PLANETS.forEach((p, i) => { if (data.unlocked.includes(p.name)) unlock(out, i); });
  }
  out.coins = count(data.coins, 0);
  for (const k in ITEMS) out.items[k] = count(data.items?.[k], out.items[k]);
  if (Array.isArray(data.seen)) out.seen = [...new Set(data.seen.filter((x) => typeof x === 'string'))];
  for (const k of ['sound', 'music', 'vibration']) if (typeof data[k] === 'boolean') out[k] = data[k];
  if (GRAPHICS.includes(data.graphics)) out.graphics = data.graphics;
  return out;
}

export function unlock(data, index) {
  const name = PLANETS[index]?.name;
  if (name && !data.unlocked.includes(name)) data.unlocked.push(name);
}

export const addCoins = (data, n) => { data.coins = Math.min(MAX, data.coins + n); };

// Saves the best stars and pays coins: a bonus the first time, a bonus for each
// new star, and a little for every finish. Returns the coins earned.
export function recordWin(data, index, stars) {
  const { name } = PLANETS[index];
  const best = data.stars[name] ?? 0;
  const earned = (best ? 0 : COINS.first) + stars * COINS.star + Math.max(0, stars - best) * COINS.newStar;
  data.stars[name] = Math.max(stars, best);
  unlock(data, index + 1);
  addCoins(data, earned);
  return earned;
}

export function buy(data, item) {
  const { price } = ITEMS[item];
  if (data.coins < price) return false;
  data.coins -= price;
  data.items[item]++;
  return true;
}
