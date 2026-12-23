// Repaints the app icons and every store image. Run: npm run images
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { createServer } from 'vite';
import { connect, sleep } from './cdp.mjs';

const root = resolve(import.meta.dirname, '..');
const store = resolve(root, '../store-listing/images');
const browser = [
  process.env.CHROME, `${process.env.LOCALAPPDATA}/Google/Chrome/Application/chrome.exe`,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find((p) => p && existsSync(p));
if (!browser) throw new Error('Chrome or Edge not found. Set CHROME to its path.');

const server = await createServer({ configFile: join(root, 'vite.config.js'), mode: 'debug', server: { port: 5191 }, logLevel: 'error' });
await server.listen();
const child = spawn(browser, ['--headless=new', '--remote-debugging-port=9333', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'hush-'))}`, '--hide-scrollbars', '--no-first-run', 'about:blank'], { stdio: 'ignore' });
const save = (path, base64) => { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, Buffer.from(base64, 'base64')); };

try {
  const page = await connect(9333);
  const open = async (path) => { await page.send('Page.navigate', { url: `http://localhost:5191/${path}` }); await sleep(1500); };
  await open('dev/studio.html');
  for (const [name, url] of Object.entries(await page.run('images()'))) {
    const path = name.startsWith('store/') ? join(store, name.slice(6)) : join(root, 'android/app/src/main', name);
    save(path, url.split(',')[1]);
  }

  // Real screens of the game. Google Play needs a long side of at most twice the short side.
  const shots = [
    ['1-spin', `hush.startPlanet(1); set(-0.05, [1,4], {0:.6})`],
    ['2-clouds', `hush.startPlanet(3); set(0.03, [1,2], {0:.45}); game.time = 4.35`],
    ['3-frogs', `hush.startPlanet(5); set(-2.094, [1,3], {2:.55})`],
    ['4-sun', `hush.startPlanet(9); set(0, [2,3,4], {0:.7}); game.houses[3].warm=.4; game.time = 1.2`],
    ['5-stars', `hush.startPlanet(16); set(0.785, [0,1,2,3,4,5,6], {7:.95}); game.time=1`, 4200],
    ['6-map', `hush.store.data.stars={Meadow:3,Clover:3,Ember:3,Willow:2,Coral:3,Lagoon:3,Fern:2}; hush.store.data.unlocked=['Meadow','Clover','Ember','Willow','Coral','Lagoon','Fern','Marsh']; hush.openMap(6)`],
    ['7-wind', `hush.startPlanet(23); set(0.02, [2,4], {0:.6}); game.time = 5.6; game.use('boost')`],
    ['8-raccoon', `hush.startPlanet(25); set(0.03, [1,2,3,4], {0:.5})`],
  ];
  const helper = `window.set=(rot,asleep,part)=>{const g=window.game=hush.game;g.rot=rot;g.time=2;asleep.forEach(i=>{g.houses[i].asleep=true;g.houses[i].sleep=1});for(const i in part)g.houses[i].sleep=part[i]}`;
  for (const [folder, width, height, scale] of [['phone', 405, 720, 1080 / 405], ['tablet-7', 600, 960, 2], ['tablet-10', 800, 1280, 2]]) {
    await page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: true });
    await open('index.html');
    await page.run(`localStorage.clear(); hush.store.data.seen=[...hush.lessons]; hush.store.data.coins=185; hush.store.data.graphics='high'; hush.view.setQuality('high'); ${helper}`);
    for (const [name, code, wait = 350] of shots) {
      await page.run(`document.querySelectorAll('dialog[open]').forEach(d=>{d.dataset.next='none';d.close()}); ${code}; 1`);
      await sleep(wait);
      const { data } = await page.send('Page.captureScreenshot', { format: 'jpeg', quality: 94 });
      save(join(store, folder, `${name}.jpg`), data);
    }
  }
  if (page.errors.length) console.error(page.errors);
  page.close();
  console.log(`Saved to ${store}`);
} finally {
  child.kill();
  await server.close();
}
process.exit();
