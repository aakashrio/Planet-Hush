// Start-up, game loop and the glue between the other files.
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { PLANETS, newRule } from './planets.js';
import { Game } from './game.js';
import { Renderer } from './draw.js';
import { bindInput } from './input.js';
import * as audio from './audio.js';
import * as store from './storage.js';
import { AD_COINS, addCoins, buy, recordWin } from './save-data.js';
import { openPrivacyOptions, privacyOptions, showRewarded } from './ads.js';
import { askLater, findUpdate, installUpdate } from './update.js';
import { repaintBackdrop, setBackdropQuality } from './map-art.js';
import { LESSON_NAMES, lessonsFor, teach } from './tutorial.js';
import { $, buildHelpers, buildMap, buildShop, fillPolicy, paintStars, refreshGoods, refreshMap, scrollMapTo, shopNote } from './screens.js';

const REASONS = { fast: 'Too fast!', frog: 'Croak!', sun: 'Too hot!' };
const HELPERS_FROM = 3;              // helpers appear on the fourth planet
const LOADING = 'Loading ad…';
const LEVELS = ['low', 'medium', 'high'];

const view = new Renderer($('game'));
let game = null, index = 0, earned = 0;
let frame = 0, last = 0;
let hand = 0, handGone = true;
let level = 'medium';
let releaseInput = () => {};

/* ---------- graphics ---------- */

// First guess from what the phone reports. It is corrected while playing.
function guessLevel() {
  const memory = navigator.deviceMemory ?? 4, cores = navigator.hardwareConcurrency ?? 4;
  if (memory <= 2 || cores <= 4) return 'low';
  return memory >= 6 && cores >= 8 ? 'high' : 'medium';
}
function applyGraphics(next = store.data.graphics ?? guessLevel()) {
  level = next;
  view.setQuality(level);
  setBackdropQuality(level);
  document.body.dataset.graphics = level;
}

// Steps down when frames stay slow, unless the player chose a setting.
const meter = { frames: 0, time: 0, skip: 30 };
function watchSpeed(dt) {
  if (store.data.graphics || level === 'low') return;
  if (meter.skip-- > 0) return;
  meter.frames++; meter.time += dt;
  if (meter.frames < 120) return;
  const slow = meter.time / meter.frames > 1 / 45;
  Object.assign(meter, { frames: 0, time: 0, skip: slow ? 30 : 0 });
  if (slow) applyGraphics(LEVELS[LEVELS.indexOf(level) - 1]);
}

/* ---------- loop ---------- */

function tick(now) {
  frame = requestAnimationFrame(tick);
  const real = (now - last) / 1000;
  const dt = Math.min(0.05, Math.max(0.001, real));
  last = now;
  game.update(dt);
  view.step(dt);
  if (handGone) hand = Math.max(0, hand - dt * 3);
  view.draw(game, dt, hand);
  watchSpeed(Math.min(0.25, real));
}
function run() {
  if (frame || !game || document.hidden || document.querySelector('dialog[open]')) return;
  last = performance.now(); meter.skip = 30;
  frame = requestAnimationFrame(tick);
}
function stop() {
  cancelAnimationFrame(frame); frame = 0;
  releaseInput();
  // Let go of the planet, or it would jump or stick when the game goes on.
  if (game) Object.assign(game, { key: 0, held: false, pending: 0 });
}

/* ---------- playing ---------- */

const buzz = (ms) => { if (store.data.vibration) navigator.vibrate?.(ms); };

function onEvent(type, e) {
  if (type === 'sleep') { audio.play.sleep(); buzz(12); view.burst(e.house, '#fff3df'); view.ripple(e.house, '#fff3df'); }
  if (type === 'wake') {
    audio.play.wake(); buzz([25, 40, 25]); paintStars($('live-stars'), game.stars);
    view.label(e.house, REASONS[e.cause], '#ffb0a0');
  }
  if (type === 'saved') { audio.play.saved(); buzz(12); view.label(e.house, 'Safe', '#b9caff'); view.burst(e.house, '#b9caff'); }
  if (type === 'croak') { audio.play.croak(); view.ripple(e.house, '#dcf3b6'); }
  if (type === 'fly') { audio.play.fly(); buzz([40, 30, 40, 30, 80]); paintStars($('live-stars'), game.stars); }
  if (type === 'land') { audio.play.land(); buzz(15); for (const h of game.houses) view.burst(h, '#fff3df', 4); }
  if (type === 'done') {
    // Saved at once: the player may leave before the score opens.
    earned = recordWin(store.data, index, game.stars);
    store.save();
    for (const h of game.houses) view.burst(h, '#ffd66b');
    setTimeout(finish, 1300, game);
  }
}

function startPlanet(i) {
  stop();
  index = i;
  const planet = PLANETS[i];
  game = new Game(planet, onEvent);
  $('map').hidden = true; $('play').hidden = false;
  view.setPlanet(planet);
  paintStars($('live-stars'), 3);
  handGone = !(i === 0 && !store.data.stars[planet.name]); hand = handGone ? 0 : 1;
  $('helpers').hidden = i < HELPERS_FROM;
  refreshGoods(store.data);
  view.draw(game);
  introduce(game, lessonsFor(i, newRule(i)).filter((name) => !store.data.seen.includes(name)));
}

// New rules are explained once, before the planet starts.
async function introduce(started, lessons) {
  if (lessons.length) {
    await teach(lessons);
    store.data.seen.push(...lessons);
    store.save();
  }
  if (started === game) run();
}

function useHelper(item) {
  if (!game || !frame) return;
  if (!store.data.items[item]) { openShop(); return; }
  if (!game.use(item)) { audio.play.no(); return; }
  store.data.items[item]--;
  store.save();
  if (item !== 'lullaby') audio.play.power();
  buzz(20);
  refreshGoods(store.data);
}

/* ---------- shop ---------- */

let adBusy = false;                  // stays true when the shop is closed and opened again

function openShop() {
  stop();
  shopNote(adBusy ? LOADING : '');
  refreshGoods(store.data, adBusy);
  $('shop').showModal();
}
function buyHelper(item) {
  if (!buy(store.data, item)) { audio.play.no(); return; }
  audio.play.coin();
  store.save();
  refreshGoods(store.data);
}
// The reward is given only after the ad reports that it was earned.
async function watchAd(reward) {
  adBusy = true;
  refreshGoods(store.data, true);
  shopNote(LOADING);
  const result = await showRewarded(() => $('shop').open && !document.hidden);
  adBusy = false;
  if (result === 'earned') {
    if (reward === 'coins') addCoins(store.data, AD_COINS); else store.data.items[reward]++;
    store.save();
    audio.play.coin();
  }
  shopNote({ earned: 'Thank you!', closed: '', none: 'No ad right now. Try again later.' }[result]);
  refreshGoods(store.data);
}

function finish(finished) {
  if (finished !== game || $('score').open) return;     // already left, or already shown
  stop();
  audio.play.win();
  if ($('paused').open) $('paused').close();
  $('score-title').textContent = PLANETS[index].name;
  if ($('shop').open) $('shop').close();
  paintStars($('score-stars'), game.stars);
  $('earned').textContent = `+${earned}`;
  $('score').showModal();
}

function openMap(focus = index) {
  stop();
  game = null;
  view.release();
  $('play').hidden = true; $('map').hidden = false;
  refreshMap(store.data);
  scrollMapTo(focus);
  repaintBackdrop();
  offerUpdate();
}

/* ---------- new version ---------- */

let update = null;
// Only ever asked on the map, never during a planet.
function offerUpdate() {
  if (!update || game || document.querySelector('dialog[open]')) return;
  $('update').showModal();
}
async function checkUpdate() { update = await findUpdate(); offerUpdate(); }

function pause() {
  if (!game || document.querySelector('dialog[open]')) return;
  stop();
  if (game.done) return;             // the score is about to open
  $('paused-title').textContent = PLANETS[index].name;
  $('paused').showModal();
}

/* ---------- buttons ---------- */

function openSettings() {
  const box = $('settings');
  for (const k of ['sound', 'music', 'vibration']) box.querySelector(`[name=${k}]`).checked = store.data[k];
  box.querySelector(`[value=${level}]`).checked = true;
  $('ad-privacy').hidden = !privacyOptions();
  box.showModal();
}

const ACTIONS = {
  resume: () => $('paused').close(),
  replay: (box) => { box.dataset.next = 'none'; box.close(); startPlanet(index); },
  map: (box) => { box.dataset.next = 'none'; box.close(); openMap(); },
  // An ad break belongs here later: after Continue, before the map.
  continue: (box) => { box.dataset.next = 'none'; box.close(); openMap(Math.min(index + 1, PLANETS.length - 1)); },
  settings: openSettings,
  shop: openShop,
  lessons: () => teach(LESSON_NAMES.filter((n) => store.data.seen.includes(n) || n === 'spin')),
  'ad-privacy': openPrivacyOptions,
  policy: () => { fillPolicy(); $('policy').showModal(); $('policy').scrollTop = 0; },
  update: (box) => { const found = update; box.close(); installUpdate(found); },
  close: (box) => box.close(),
  next: (box) => box.close('next'),
  'ask-reset': () => $('reset').showModal(),
  reset: (box) => {
    store.resetProgress(); index = 0;
    box.close(); $('settings').close();
    if ($('paused').open) { $('paused').dataset.next = 'none'; $('paused').close(); }
    openMap(0);
  },
};
document.addEventListener('click', (e) => {
  const button = e.target.closest('button');
  if (!button) return;
  audio.play.tap();
  ACTIONS[button.dataset.do]?.(button.closest('dialog'));
});
$('pause').addEventListener('click', pause);
$('map-settings').addEventListener('click', openSettings);

// Closing with the back gesture or Esc must not leave the game frozen.
$('paused').addEventListener('close', (e) => { if (e.target.dataset.next !== 'none') run(); delete e.target.dataset.next; });
$('score').addEventListener('close', (e) => {
  if (e.target.dataset.next !== 'none') openMap(Math.min(index + 1, PLANETS.length - 1));
  delete e.target.dataset.next;
});

$('shop').addEventListener('close', run);
// Also "Later", the back button and Esc.
$('update').addEventListener('close', () => { if (update) askLater(update); update = null; });

$('settings').addEventListener('change', (e) => {
  const { name, value, checked } = e.target;
  if (name === 'graphics') {
    store.data.graphics = value;
    applyGraphics();
    if (game) view.draw(game);
  } else {
    store.data[name] = checked;
    audio.setAudio({ sound: store.data.sound, music: store.data.music });
    if (name === 'vibration') buzz(30);
  }
  store.save();
});

/* ---------- phone events ---------- */

function toBackground() { pause(); stop(); audio.suspend(); }
function toForeground() {
  audio.resume();
  if (game?.done && !$('score').open) finish(game);
}
document.addEventListener('visibilitychange', () => (document.hidden ? toBackground() : toForeground()));
document.addEventListener('pointerup', audio.unlockAudio);
document.addEventListener('keyup', audio.unlockAudio);
document.addEventListener('contextmenu', (e) => e.preventDefault());

let resizeTimer;
addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => { if (game) { view.build(); view.draw(game); } else repaintBackdrop(); }, 80);
});

if (Capacitor.isNativePlatform()) {
  // Android says this at once; the page itself hears it up to a second later.
  App.addListener('pause', toBackground);
  App.addListener('resume', toForeground);
  App.addListener('backButton', () => {
    const open = [...document.querySelectorAll('dialog[open]')].pop();
    if (open) open.close();
    else if (game) openMap();
    else App.exitApp();
  });
}

/* ---------- start ---------- */

async function boot() {
  await store.load();
  audio.setAudio({ sound: store.data.sound, music: store.data.music });
  applyGraphics();
  releaseInput = bindInput($('game'), view, () => (frame ? game : null), () => { handGone = true; });
  buildHelpers(useHelper);
  buildShop(buyHelper, watchAd);
  buildMap((i) => startPlanet(i));
  const nextUp = PLANETS.findIndex((p) => !store.data.stars[p.name]);
  openMap(nextUp < 0 ? 0 : nextUp);
  document.fonts.load('600 20px Fredoka');
  if (Capacitor.isNativePlatform()) App.getInfo().then(({ version }) => { $('version').textContent = `Version ${version}`; }).catch(() => {});
  checkUpdate();
}
boot();

// Test hook for tools/phone.mjs. Not present in release builds.
if (import.meta.env.MODE === 'debug') {
  Object.assign(window, { hush: { get game() { return game; }, get level() { return level; }, store, view, startPlanet, openMap, lessons: LESSON_NAMES, offerUpdate(info) { update = info; offerUpdate(); } } });
}
