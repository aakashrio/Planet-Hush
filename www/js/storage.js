// Saved progress on the phone (or localStorage in a desktop browser).
import { Preferences } from '@capacitor/preferences';
import { clean, defaults } from './save-data.js';

const KEY = 'planet-hush';

export let data = defaults();

export async function load() {
  try {
    data = clean((await Preferences.get({ key: KEY })).value);
  } catch (e) {
    console.warn('Progress could not be read', e);
  }
  return data;
}

export function save() {
  Preferences.set({ key: KEY, value: JSON.stringify(data) })
    .catch((e) => console.warn('Progress could not be saved', e));
}

export function resetProgress() {
  const fresh = defaults();
  for (const k of ['stars', 'unlocked', 'coins', 'items', 'seen']) data[k] = fresh[k];
  save();
}
