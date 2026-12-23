// Start-up, game loop and the glue between the other files.
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { PLANETS, newRule } from './planets.js';
import { Game } from './game.js';
import { Renderer } from './draw.js';
import { bindInput } from './input.js';
import * as audio from './audio.js';
import * as store from './storage.js';
import { recordWin } from './save-data.js';
import { $, buildMap, refreshMap, scrollMapTo, paintStars, showHint, hideHint } from './screens.js';

const HINTS = {
  cloud: 'Clouds hide the moon. Wait for them to pass.',
  frog: 'Frogs wake their neighbours. Settle them first.',
  sun: 'Keep sleepers out of the sun.',
};
const LEVELS = ['low', 'medium', 'high'];

const view = new Renderer($('game'));
let game = null, index = 0;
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
function applyGraphics() {
  level = store.data.graphics ?? guessLevel();
  view.setQuality(level);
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
  if (slow) { level = LEVELS[LEVELS.indexOf(level) - 1]; view.setQuality(level); }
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
  if (frame || !game || document.hidden) return;
  last = performance.now(); meter.skip = 30;
  frame = requestAnimationFrame(tick);
}
function stop() { cancelAnimationFrame(frame); frame = 0; releaseInput(); if (game) game.key = 0; }

/* ---------- playing ---------- */

const buzz = (ms) => { if (store.data.vibration) navigator.vibrate?.(ms); };

function onEvent(type, e) {
  if (type === 'sleep') { audio.play.sleep(); buzz(12); view.burst(e.house, '#fff3df'); }
  if (type === 'wake') { audio.play.wake(); buzz([25, 40, 25]); paintStars($('live-stars'), game.stars); }
  if (type === 'croak') audio.play.croak();
  if (type === 'done') setTimeout(finish, 1100, game);
}

function startPlanet(i) {
  stop();
  index = i;
  const planet = PLANETS[i];
  game = new Game(planet, onEvent);
  $('map').hidden = true; $('play').hidden = false;
  view.setPlanet(planet);
  paintStars($('live-stars'), 3);
  const first = !store.data.stars[planet.name];
  handGone = !(i === 0 && first); hand = handGone ? 0 : 1;
  hideHint();
  const rule = newRule(i);
  if (rule && first) showHint(HINTS[rule]);
  run();
}

function finish(finished) {
  if (finished !== game) return;     // the player already left
  stop();
  recordWin(store.data, index, game.stars);
  store.save();
  audio.play.win();
  hideHint();
  if ($('paused').open) $('paused').close();
  $('score-title').textContent = PLANETS[index].name;
  paintStars($('score-stars'), game.stars);
  $('score').showModal();
}

function openMap(focus = index) {
  stop();
  game = null;
  hideHint();
  $('play').hidden = true; $('map').hidden = false;
  refreshMap(store.data);
  scrollMapTo(focus);
}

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
  box.showModal();
}

const ACTIONS = {
  resume: () => $('paused').close(),
  replay: (box) => { box.dataset.next = 'none'; box.close(); startPlanet(index); },
  map: (box) => { box.dataset.next = 'none'; box.close(); openMap(); },
  // An ad break belongs here later: after Continue, before the map.
  continue: (box) => { box.dataset.next = 'none'; box.close(); openMap(Math.min(index + 1, PLANETS.length - 1)); },
  settings: openSettings,
  close: (box) => box.close(),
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
  resizeTimer = setTimeout(() => { if (game) { view.build(); view.draw(game); } }, 80);
});

if (Capacitor.isNativePlatform()) {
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
  buildMap((i) => startPlanet(i));
  const nextUp = PLANETS.findIndex((p) => !store.data.stars[p.name]);
  openMap(nextUp < 0 ? 0 : nextUp);
  document.fonts.load('600 20px Fredoka');
}
boot();

// Test hook for tools/phone.mjs. Not present in release builds.
if (import.meta.env.MODE === 'debug') {
  Object.assign(window, { hush: { get game() { return game; }, get level() { return level; }, store, view, startPlanet, openMap } });
}
