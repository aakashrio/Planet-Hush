// AdMob only. The game calls showRewarded() and nothing else about ads.
import { Capacitor } from '@capacitor/core';
import { ADS } from './ads-config.js';

const native = Capacitor.isNativePlatform();
const LOAD_LIMIT = 15000;     // ms to wait for an ad before giving up
let ready = null;             // set once consent and start-up are done
let privacyNeeded = localStorage.getItem('ad-privacy') === '1';
let busy = false;

const limit = (promise, ms) => Promise.race([
  promise, new Promise((_, no) => { setTimeout(() => no(new Error('Ad timed out')), ms); }),
]);

// Returns { AdMob }, never AdMob itself: a promise that resolves to a Capacitor
// plugin calls plugin.then() and hangs for ever.
async function start() {
  const { AdMob } = await import('@capacitor-community/admob');
  // Consent comes first. Outside the EEA and UK this normally shows nothing.
  try {
    let info = await limit(AdMob.requestConsentInfo(), LOAD_LIMIT);
    if (!info.canRequestAds && info.isConsentFormAvailable) info = await AdMob.showConsentForm();
    privacyNeeded = info.privacyOptionsRequirementStatus === 'REQUIRED';
    localStorage.setItem('ad-privacy', privacyNeeded ? '1' : '0');
    if (!info.canRequestAds) throw new Error('No consent for ads');
  } catch (e) {
    if (!ADS.testing) throw e;  // test IDs have no consent message set up
  }
  await limit(AdMob.initialize({ maxAdContentRating: 'Teen' }), LOAD_LIMIT);
  return { AdMob };
}

async function plugin() {
  ready ??= start();
  try { return await ready; } catch (e) { ready = null; throw e; }
}

// Resolves to 'earned', 'closed' (stopped early) or 'none' (no ad available).
// `wanted` is asked again after loading, so an ad never opens over play.
export async function showRewarded(wanted = () => true) {
  if (busy) return 'closed';
  busy = true;
  const listeners = [];
  try {
    if (!native) return await pretend();
    const { AdMob } = await plugin();
    if (!wanted()) return 'closed';
    let earned = false, finish;
    const closed = new Promise((ok) => { finish = ok; });
    listeners.push(
      await AdMob.addListener('onRewardedVideoAdReward', () => { earned = true; }),
      await AdMob.addListener('onRewardedVideoAdDismissed', () => setTimeout(finish, 250, true)),
      await AdMob.addListener('onRewardedVideoAdFailedToShow', () => finish(false)),
    );
    await limit(AdMob.prepareRewardVideoAd({ adId: ADS.rewarded, isTesting: ADS.testing }), LOAD_LIMIT);
    if (!wanted()) return 'closed';
    AdMob.showRewardVideoAd().catch(() => finish(false));
    const shown = await closed;
    return earned ? 'earned' : shown ? 'closed' : 'none';
  } catch (e) {
    console.warn('Ad not available', e);
    return 'none';
  } finally {
    for (const l of listeners) l.remove();
    busy = false;
  }
}

// A stand-in for the desktop browser, where AdMob does not exist.
const pretend = () => new Promise((ok) => { setTimeout(ok, 1200, 'earned'); });

// People who were asked for consent must be able to change their answer.
export const privacyOptions = () => privacyNeeded;
export async function openPrivacyOptions() {
  try { await (await plugin()).AdMob.showPrivacyOptionsForm(); } catch (e) { console.warn('No privacy form', e); }
}
