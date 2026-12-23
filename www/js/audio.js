// Every sound is generated here. No audio files.
let ctx, fx, music, timer, beat = 0;
const on = { sound: true, music: true };

function start() {
  if (ctx) return;
  ctx = new AudioContext({ latencyHint: 'interactive' });
  const master = new DynamicsCompressorNode(ctx, { threshold: -14, ratio: 6 });
  master.connect(ctx.destination);
  fx = new GainNode(ctx, { gain: on.sound ? 0.5 : 0 }); fx.connect(master);
  music = new GainNode(ctx, { gain: on.music ? 0.3 : 0 }); music.connect(master);
}

// Browsers only allow sound after a touch, so this runs on the first one.
export function unlockAudio() { start(); resume(); }

export function resume() {
  if (!ctx) return;
  ctx.resume().catch(() => {});
  timer ??= setInterval(tune, 1600);     // every touch comes here: never restart the music
}
export function suspend() {
  clearInterval(timer); timer = undefined;
  ctx?.suspend().catch(() => {});
}
export function setAudio(next) {
  Object.assign(on, next);
  if (!ctx) return;
  fx.gain.setTargetAtTime(on.sound ? 0.5 : 0, ctx.currentTime, 0.03);
  music.gain.setTargetAtTime(on.music ? 0.3 : 0, ctx.currentTime, 0.2);
}

function note(freq, { at = 0, len = 0.4, vol = 0.3, type = 'sine', to = freq, attack = 0.01, out = fx } = {}) {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime + at;
  const o = new OscillatorNode(ctx, { type, frequency: freq });
  const g = new GainNode(ctx, { gain: 0 });
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.05);
}

// Slow music box: one soft chord every four beats and a few high notes.
const CHORDS = [[196, 246.9, 293.7], [164.8, 196, 246.9], [130.8, 164.8, 196], [146.8, 220, 293.7]];
const SCALE = [587.3, 659.3, 784, 880, 987.8, 1174.7];
function tune() {
  if (!on.music || !ctx) return;
  if (beat % 4 === 0) for (const f of CHORDS[(beat / 4) % 4]) note(f, { len: 7, vol: 0.16, type: 'triangle', attack: 1.6, out: music });
  if (Math.random() < 0.75) note(SCALE[Math.floor(Math.random() * SCALE.length)], { at: Math.random() * 0.5, len: 2.2, vol: 0.13, out: music });
  beat++;
}

let croaked = -1;       // frogs that croak together make one sound, not a loud buzz
export const play = {
  tap: () => note(660, { len: 0.12, vol: 0.18 }),
  sleep: () => { note(784, { len: 0.7, vol: 0.28 }); note(587.3, { at: 0.16, len: 0.8, vol: 0.28 }); note(392, { at: 0.34, len: 1.2, vol: 0.28 }); },
  wake: () => { note(330, { len: 0.16, vol: 0.32, type: 'triangle', to: 620 }); note(500, { at: 0.13, len: 0.2, vol: 0.28, type: 'triangle', to: 820 }); },
  croak: () => { if (!ctx || ctx.currentTime - croaked < 0.1 && croaked >= 0) return; croaked = ctx.currentTime; for (let i = 0; i < 5; i++) note(125, { at: i * 0.045, len: 0.06, vol: 0.24, type: 'sawtooth', to: 85 }); },
  fly: () => { note(300, { len: 0.7, vol: 0.3, type: 'triangle', to: 1300 }); [784, 988, 1175, 1568].forEach((f, i) => note(f, { at: 0.35 + i * 0.09, len: 0.3, vol: 0.18 })); },
  land: () => [523, 440, 392].forEach((f, i) => note(f, { at: i * 0.1, len: 0.25, vol: 0.22 })),
  saved: () => { note(523, { len: 0.5, vol: 0.26 }); note(784, { at: 0.08, len: 0.7, vol: 0.26 }); },
  coin: () => { note(988, { len: 0.12, vol: 0.2 }); note(1319, { at: 0.08, len: 0.4, vol: 0.2 }); },
  power: () => [523, 659, 784, 1047].forEach((f, i) => note(f, { at: i * 0.07, len: 0.6, vol: 0.2 })),
  no: () => note(196, { len: 0.2, vol: 0.26, type: 'triangle', to: 150 }),
  win: () => [392, 493.9, 587.3, 784, 987.8].forEach((f, i) => note(f, { at: i * 0.14, len: 1.4, vol: 0.24 })),
};
