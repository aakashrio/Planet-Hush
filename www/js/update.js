// Google Play tells the app when a newer version is ready. No own server.
// Apps that were not installed from Google Play get no answer, and see nothing.
import { Capacitor } from '@capacitor/core';

const WAIT = 3 * 24 * 60 * 60 * 1000;     // after "Later", ask again in three days
const KEY = 'update-later';
const AVAILABLE = 2, IN_PROGRESS = 3;     // values of AppUpdateAvailability

// Never return the plugin itself from an async function: see ads.js.
const load = () => import('@capawesome/capacitor-app-update');

export function shouldAsk(info, later, now) {
  if (info?.updateAvailability !== AVAILABLE) return false;
  return !(later && later.version === info.availableVersionCode && now - later.time < WAIT);
}

const readLater = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };

// Resolves to the waiting version, or null when there is nothing to ask.
export async function findUpdate() {
  if (!Capacitor.isNativePlatform()) return null;
  try {
    const { AppUpdate } = await load();
    const info = await AppUpdate.getAppUpdateInfo();
    if (info.updateAvailability === IN_PROGRESS) { await AppUpdate.performImmediateUpdate(); return null; }
    return shouldAsk(info, readLater(), Date.now()) ? info : null;
  } catch { return null; }                // offline, or not from Google Play
}
export function askLater(info) {
  localStorage.setItem(KEY, JSON.stringify({ version: info.availableVersionCode, time: Date.now() }));
}
// Google Play shows its own screen, installs the update and restarts the game.
export async function installUpdate(info) {
  try {
    const { AppUpdate } = await load();
    if (info.immediateUpdateAllowed) await AppUpdate.performImmediateUpdate();
    else await AppUpdate.openAppStore();
  } catch (e) { console.warn('Update could not start', e); }
}
