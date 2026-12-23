// Tests the screens in a hidden desktop browser: awkward moments, screen sizes,
// every sound, and random tapping. Run: npm run ui:test
//   npm run ui:test -- logic sound     only these parts (logic, sizes, sound, monkey)
//   npm run ui:test -- shots=folder    also saves pictures of every screen size
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createServer } from 'vite';
import { connect, sleep } from './cdp.mjs';

const args = process.argv.slice(2);
const shots = args.find((a) => a.startsWith('shots='))?.slice(6);
const parts = args.filter((a) => !a.includes('='));
const wants = (part) => !parts.length || parts.includes(part);
const browser = [
  process.env.CHROME, `${process.env.LOCALAPPDATA}/Google/Chrome/Application/chrome.exe`,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find((p) => p && existsSync(p));
if (!browser) throw new Error('Chrome or Edge not found. Set CHROME to its path.');

const base = 5200 + (process.pid % 300), debug = base + 4200;
const server = await createServer({ configFile: resolve(import.meta.dirname, '../vite.config.js'), mode: 'debug', server: { port: base, hmr: false }, logLevel: 'error' });
await server.listen();
const child = spawn(browser, ['--headless=new', `--remote-debugging-port=${debug}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'hush-'))}`,
  '--hide-scrollbars', '--no-first-run', '--mute-audio', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
let bad = 0;
const at = [];             // addresses visited
const check = (name, ok, more = '') => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', name, ok ? '' : more); };

// Runs inside the page before the game starts.
const SPY = `(() => {
  window.tones = [];
  const Real = window.OscillatorNode;
  window.OscillatorNode = class extends Real { constructor(c, o) { super(c, o); window.tones.push({ f: o.frequency, type: o.type, at: performance.now() }); } };
  window.away = false;
  Object.defineProperty(document, 'hidden', { get: () => window.away });
  window.leave = (v) => { window.away = v; document.dispatchEvent(new Event('visibilitychange')); };
  window.wait = (ms) => new Promise((r) => setTimeout(r, ms));
  window.shut = () => document.querySelectorAll('dialog[open]').forEach((d) => { d.dataset.next = 'none'; d.close(); });
  window.fresh = () => { shut(); Object.assign(hush.store.data, { stars: {}, unlocked: ['Meadow'], coins: 0, items: { boost: 1, blanket: 1, lullaby: 1 }, seen: [...hush.lessons], graphics: null }); };
  window.win = () => hush.game.houses.forEach((h) => { h.asleep = true; });
  window.tap = (q) => document.querySelector(q).click();
})()`;

try {
  const page = await connect(debug);
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: SPY });
  const size = (width, height) => page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true });
  const open = async () => {
    await page.send('Page.navigate', { url: `http://127.0.0.1:${base}/` });
    for (let i = 0; i < 60 && !(await page.run("typeof hush === 'object' && !!document.querySelector('.planet')").catch(() => false)); i++) await sleep(250);
    await page.send('Page.resetNavigationHistory');     // a swipe must not go back: the app has no page before this one
    await sleep(300);
  };
  page.on('Page.frameNavigated', (e) => { if (!e.frame.parentId) at.push(e.frame.url); });
  await size(393, 852);
  await open();

  if (wants('logic')) {
    let r = await page.run(`(async () => { fresh(); hush.startPlanet(0); win(); while (!hush.game.done) await wait(20); hush.openMap(); await wait(1800);
      return [hush.store.data.stars.Meadow, hush.store.data.coins, hush.store.data.unlocked.length, !!document.querySelector('#score[open]')] })()`);
    check('a win counts when the player leaves at once', r[0] === 3 && r[1] === 65 && r[2] === 2 && !r[3], r);

    r = await page.run(`(async () => { fresh(); hush.startPlanet(0); win(); await wait(300); leave(true); await wait(100); leave(false); await wait(1800);
      const out = [hush.store.data.coins, !!document.querySelector('#score[open]'), document.getElementById('earned').textContent]; shut(); return out })()`);
    check('a win is paid once when a call comes in at that moment', r[0] === 65 && r[1] && r[2] === '+65', r);

    r = await page.run(`(async () => { fresh(); hush.startPlanet(5); await wait(200); const c = document.getElementById('game'); c.setPointerCapture = () => {};
      const e = (t, x, y) => c.dispatchEvent(new PointerEvent(t, { pointerId: 7, isPrimary: true, clientX: x, clientY: y, bubbles: true }));
      e('pointerdown', 200, 300); await wait(50); const before = hush.game.held; e('pointermove', 290, 330); tap('#pause'); const rot = hush.game.rot; await wait(100); tap('[data-do=resume]'); await wait(60);
      return [before, hush.game.held, Math.abs(hush.game.rot - rot)] })()`);
    check('pausing lets go of the planet and does not make it jump', r[0] && !r[1] && r[2] < 0.05, r);

    r = await page.run(`(async () => { fresh(); hush.startPlanet(5); await wait(100); tap('.helper'); tap('.helper'); tap('.helper[data-item=boost]'); await wait(50); shut(); await wait(50);
      tap('#map-settings'); shut(); hush.store.data.items.boost = 0; hush.openMap(); tap('.purse'); await wait(50); tap('#goods .ad'); await wait(200); tap('#shop .close'); await wait(100); tap('.purse'); await wait(50);
      const locked = document.querySelector('#goods .ad').disabled, note = document.getElementById('shop-note').textContent; await wait(1500);
      const out = [locked, note, hush.store.data.items.boost, document.querySelector('#goods .ad').disabled]; shut(); return out })()`);
    check('the shop stays locked when it is reopened while an ad loads', r[0] && r[1] === 'Loading ad…' && r[2] === 1 && !r[3], r);

    r = await page.run(`(async () => { fresh(); hush.openMap(0); document.dispatchEvent(new Event('pointerup')); await wait(300); tones.length = 0;
      for (let i = 0; i < 12; i++) { await wait(700); document.dispatchEvent(new Event('pointerup')); } return tones.filter((t) => t.type === 'triangle').length })()`);
    check('music goes on while the player taps', r >= 3, `${r} notes of the chords in 8 s`);

    r = await page.run(`(async () => { fresh(); hush.startPlanet(0); win(); await wait(400); const a = hush.game.time; await wait(300); const b = hush.game.time; await wait(900); shut(); return b - a })()`);
    check('the picture keeps moving after the last animal sleeps', r > 0.15, r);

    r = await page.run(`(async () => { fresh(); hush.store.data.sound = false; hush.startPlanet(3); await wait(100); leave(true); leave(false); await wait(100);
      const paused = document.getElementById('paused').open; tap('#paused [data-do=settings]'); tap('[data-do=ask-reset]'); tap('[data-do=reset]'); await wait(100);
      const out = [paused, !document.querySelector('dialog[open]'), document.getElementById('play').hidden, hush.store.data.sound, hush.store.data.coins]; hush.store.data.sound = true; return out })()`);
    check('reset from the pause box goes to the map and keeps the settings', r[0] && r[1] && r[2] && r[3] === false && r[4] === 0, r);
  }

  if (wants('logic')) {
    const r = await page.run(`(async () => { fresh(); hush.openMap(0); tap('#map-settings'); tap('[data-do=lessons]'); await wait(50); const box = document.getElementById('lesson'), title = () => document.getElementById('lesson-title').textContent;
      const first = title(); tap('[data-do=next]'); await wait(50); const second = title(), open = box.open; box.close(); await wait(50); const out = [first !== second, open, box.open]; shut(); return out })()`);
    check('Got it shows the next lesson, back leaves the lessons', r[0] && r[1] && !r[2], r);
  }

  if (wants('sizes')) {
    const SIZES = [[320, 480], [320, 568], [360, 640], [393, 852], [412, 915], [393, 420], [600, 960], [800, 1280], [1280, 800], [852, 393]];
    for (const big of [false, true]) for (const [w, h] of SIZES) {
      if (big && w > 412) continue;
      await size(w, h); await open();
      // Phones with large text: WebView multiplies every font size.
      if (big) await page.run(`(() => { const all = [...document.querySelectorAll('body, body *')].map((e) => [e, parseFloat(getComputedStyle(e).fontSize)]); for (const [e, f] of all) if (e.style) e.style.fontSize = f * 1.3 + 'px'; })()`);
      const label = `${w}x${h}${big ? ' large text' : ''}`;
      const r = await page.run(`(async () => { fresh(); const wrong = []; await document.fonts.ready;
        const inside = (el, name) => { const b = el.getBoundingClientRect(); if (b.width && (b.left < -0.5 || b.right > innerWidth + 0.5)) wrong.push(name + ' leaves the screen sideways'); };
        const boxes = (root, name) => { for (const b of root.querySelectorAll('button, .line, .choice label')) { const q = b.getBoundingClientRect(); if (!q.width) continue; inside(b, name + ' ' + (b.textContent.trim() || b.ariaLabel)); if (q.height < 43.5) wrong.push(name + ' small button ' + b.textContent + ' ' + q.height);
          if (b.scrollWidth > b.clientWidth + 1) wrong.push(name + ' text too wide: ' + b.textContent.trim()); } };
        hush.openMap(0); await wait(60); boxes(document.querySelector('#map header'), 'map'); document.querySelectorAll('.planet b, .world span').forEach((e) => inside(e, 'map ' + e.textContent));
        const dialogs = { settings: () => tap('#map-settings'), shop: () => tap('.purse'), policy: () => tap('[data-do=policy]'), update: () => hush.offerUpdate({ updateAvailability: 2, availableVersionCode: '2' }), reset: () => tap('[data-do=ask-reset]'), lesson: () => tap('[data-do=lessons]'),
          score: () => document.getElementById('score').showModal(), paused: () => document.getElementById('paused').showModal() };
        for (const [id, show] of Object.entries(dialogs)) { show(); await wait(20); const d = document.getElementById(id); d.getAnimations().forEach((a) => a.finish()); const b = d.getBoundingClientRect();
          if (b.top < 0 || b.bottom > innerHeight + 0.5) wrong.push(id + ' is taller than the screen'); inside(d, id); if (d.scrollWidth > d.clientWidth) wrong.push(id + ' scrolls sideways'); boxes(d, id); shut(); await wait(20); }
        localStorage.removeItem('update-later'); hush.startPlanet(39); await wait(80); const v = hush.view, out = v.R + 56 * v.s;
        if (v.cx - out < 0 || v.cx + out > innerWidth) wrong.push('houses leave the screen sideways'); if (v.cy + out > innerHeight) wrong.push('houses leave the screen below');
        if (v.moonY - v.moonR < 0) wrong.push('moon is cut off'); if (v.sunY + v.sunR > innerHeight) wrong.push('sun is cut off'); if (v.sunY - v.sunR < v.cy + v.R) wrong.push('sun touches the planet');
        for (const b of [...document.querySelectorAll('.helper'), document.getElementById('pause')]) { const q = b.getBoundingClientRect(); const dx = Math.max(q.left - v.cx, 0, v.cx - q.right), dy = Math.max(q.top - v.cy, 0, v.cy - q.bottom); if (Math.hypot(dx, dy) < v.R + 40 * v.s) wrong.push((b.dataset.name || 'pause') + ' covers the houses'); if (q.bottom > innerHeight) wrong.push(b.dataset.name + ' is below the screen'); const m = Math.hypot(Math.max(q.left - v.cx, 0, v.cx - q.right), Math.max(q.top - v.moonY, 0, v.moonY - q.bottom)); if (m < v.moonR) wrong.push((b.dataset.name || 'pause') + ' covers the moon'); }
        return [...new Set(wrong)] })()`);
      check(`screen ${label}`, !r.length, r);
      if (shots) {
        const snap = async (n) => writeFileSync(`${shots}/${w}x${h}${big ? 'L' : ''}-${n}.jpg`, Buffer.from((await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 80 })).data, 'base64'));
        await snap('play'); await page.run('hush.openMap(2); wait(300)'); await snap('map'); await page.run(`tap('.purse'); wait(300)`); await snap('shop'); await page.run('shut(); 1');
      }
    }
    await size(393, 852);
  }

  if (wants('sound')) {
    await open();
    // Each sound is drawn into memory, faster than real time, and measured.
    const r = await page.run(`(async () => { const out = []; const Off = OfflineAudioContext;
      const names = Object.keys((await import('/js/audio.js')).play);
      const cases = [...names.map((n) => [n, (p) => p[n]()]), ['three frogs and a wake-up', (p) => { p.croak(); p.croak(); p.croak(); p.wake(); }], ['quick taps', (p) => { for (let i = 0; i < 8; i++) p.tap(); }]];
      for (const [name, run] of cases) { let ctx; const keep = window.AudioContext;
        window.AudioContext = function () { ctx = new Off(1, 48000 * 4, 48000); Object.defineProperty(ctx, 'state', { get: () => 'running' }); ctx.resume = async () => {}; return ctx; };
        const audio = await import('/js/audio.js?test=' + encodeURIComponent(name)); audio.unlockAudio(); audio.suspend === undefined; run(audio.play); window.AudioContext = keep;
        const d = (await ctx.startRendering()).getChannelData(0); let peak = 0, jump = 0, sum = 0, broken = 0, end = 0;
        for (let i = 1; i < d.length; i++) { const a = Math.abs(d[i]); if (!Number.isFinite(d[i])) broken++; peak = Math.max(peak, a); jump = Math.max(jump, Math.abs(d[i] - d[i - 1])); sum += a * a; if (a > 0.001) end = i; }
        out.push({ name, peak: +peak.toFixed(3), jump: +jump.toFixed(3), length: +(end / 48000).toFixed(2), broken }); }
      return out })()`);
    console.table(r);
    for (const s of r) check(`sound: ${s.name}`, s.peak > 0.02 && s.peak < 0.95 && s.jump < 0.2 && !s.broken && s.length < 3.5, s);
  }

  if (wants('monkey')) {
    await open(); await page.run(`fresh(); hush.store.data.unlocked = [...document.querySelectorAll('.planet b')].map((b) => b.textContent.replace(/^\\d+ /, '')); hush.openMap(0); 1`);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const until = Date.now() + 25000; let steps = 0, planets = 0;
    while (Date.now() < until) {
      steps++; const k = rnd();
      if (k < 0.5) { // press any visible button of the top dialog or screen
        planets += await page.run(`(() => { const d = [...document.querySelectorAll('dialog[open]')].pop() ?? document; const all = [...d.querySelectorAll('button:not(:disabled), input')].filter((b) => b.checkVisibility() && b.dataset.do !== 'reset'); const b = all[Math.floor(${rnd()} * all.length)]; b?.click(); return +!!b?.classList.contains('planet') })()`);
      } else if (k < 0.85) {
        const x = 30 + rnd() * 330, y = 120 + rnd() * 650, touch = (type, dx, dy) => page.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: x + dx, y: y + dy }] });
        await touch('touchStart', 0, 0); for (let i = 1; i < 6; i++) await touch('touchMove', i * (rnd() - 0.5) * 60, i * (rnd() - 0.5) * 60); await touch('touchEnd');
      } else if (k < 0.93) await page.run(`leave(true); wait(30).then(() => leave(false))`);
      else await page.run(`if (hush.game && !document.querySelector('dialog[open]')) win(); 1`);
      if (steps % 40 === 0) await size(300 + Math.floor(rnd() * 500), 400 + Math.floor(rnd() * 600));
    }
    const state = await page.run(`(async () => { shut(); hush.startPlanet(0); await wait(100); const a = hush.game.time; await wait(300); return hush.game.time > a })()`);
    check(`random tapping: ${steps} actions, ${planets} planets opened, still running`, state);
  }
  check('no errors in the page', !page.errors.length, page.errors);
} catch (e) { bad++; console.log('FAIL the test stopped', e.message, at.slice(-3)); } finally { child.kill(); await server.close(); }
console.log(bad ? `${bad} PROBLEMS` : 'everything passed');
process.exit(bad ? 1 : 0);
