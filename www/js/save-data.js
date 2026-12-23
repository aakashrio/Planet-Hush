// Shape of the saved progress. Pure functions, covered by tests.
import { PLANETS } from './planets.js';

export const GRAPHICS = ['low', 'medium', 'high'];

export const defaults = () => ({
  version: 1,
  stars: {},
  unlocked: [PLANETS[0].name],
  sound: true,
  music: true,
  vibration: true,
  graphics: null,          // null: not chosen by the player, the game picks
});

// Turns anything (missing, damaged, edited) into safe data.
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
  for (const k of ['sound', 'music', 'vibration']) if (typeof data[k] === 'boolean') out[k] = data[k];
  if (GRAPHICS.includes(data.graphics)) out.graphics = data.graphics;
  return out;
}

export function unlock(data, index) {
  const name = PLANETS[index]?.name;
  if (name && !data.unlocked.includes(name)) data.unlocked.push(name);
}

export function recordWin(data, index, stars) {
  const { name } = PLANETS[index];
  data.stars[name] = Math.max(stars, data.stars[name] ?? 0);
  unlock(data, index + 1);
}
