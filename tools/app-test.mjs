// Checks phone behaviour of the installed app: back button, pausing in the
// background, and progress that survives a restart. Progress is put back afterwards.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { connect, sleep } from './cdp.mjs';

const ID = 'com.aakashrio.planethush';
const props = readFileSync(resolve(import.meta.dirname, '../android/local.properties'), 'utf8');
const sdk = props.match(/^sdk\.dir=(.*)$/m)[1].replace(/\\(.)/g, '$1').trim();
const adb = (...a) => execFileSync(`${sdk}/platform-tools/adb.exe`, a, { encoding: 'utf8' }).trim();
const open = async () => {
  adb('shell', 'am', 'start', '-n', `${ID}/.MainActivity`); await sleep(3500);
  adb('forward', 'tcp:9445', `localabstract:webview_devtools_remote_${adb('shell', 'pidof', ID)}`);
  return connect(9445, (t) => t.type === 'page' && t.url.startsWith('https://localhost'));
};
const key = async (k) => { adb('shell', 'input', 'keyevent', k); await sleep(1200); };
const front = () => adb('shell', 'dumpsys window | grep mCurrentFocus').includes(ID);
const check = (name, ok, more = '') => { console.log(ok ? 'ok  ' : 'FAIL', name, more); if (!ok) process.exitCode = 1; };
// Real screen pictures: pass a folder to save them. (The browser's own capture shows the canvas black in a WebView.)
const shot = (name) => {
  if (process.argv[2]) writeFileSync(`${process.argv[2]}/${name}.png`, execFileSync(`${sdk}/platform-tools/adb.exe`, ['exec-out', 'screencap', '-p'], { maxBuffer: 5e7 }));
};

let page = await open();
const saved = await page.run('JSON.stringify(hush.store.data)');
try {
  console.log('safe area:', await page.run(`getComputedStyle(document.querySelector('#map header')).paddingTop + ', screen ' + innerWidth + 'x' + innerHeight`));
  shot('map');
  // A new player sees the first lesson, and the planet waits for it.
  await page.run('hush.store.data.seen=[]; hush.startPlanet(0); 1'); await sleep(1500);
  shot('lesson');
  check('lesson opens and the planet waits', await page.run(`document.getElementById('lesson').open && hush.game.time === 0`));
  await key('KEYCODE_BACK');
  check('the planet starts after the lesson', await page.run(`!document.querySelector('dialog[open]') && hush.game.time > 0 && hush.store.data.seen.includes('spin')`));
  shot('play');
  await key('KEYCODE_HOME');
  const t1 = await page.run('hush.game.time'); await sleep(1000);
  check('pauses in the background', t1 === await page.run('hush.game.time'));
  adb('shell', 'am', 'start', '-n', `${ID}/.MainActivity`); await sleep(1500);
  check('shows the pause box on return', await page.run(`document.getElementById('paused').open`));
  await key('KEYCODE_BACK');
  check('back closes the pause box', await page.run(`!document.querySelector('dialog[open]') && !!hush.game`));
  await key('KEYCODE_BACK');
  check('back goes from play to the map', await page.run(`!hush.game && !document.getElementById('map').hidden`));
  await page.run(`hush.store.data.stars={}; hush.store.data.coins=0; hush.startPlanet(0); hush.game.houses.forEach(h=>{h.asleep=true}); 1`); await sleep(1900);
  await page.run(`document.querySelector('#score [data-do=continue]').click(); 1`); await sleep(600);
  await key('KEYCODE_BACK');
  check('back on the map leaves the app', !front());
  // Capacitor tries to set the margins once before the page exists. It repeats it later.
  const errors = page.errors.filter((e) => !e.includes('safe area CSS'));
  check('no errors', !errors.length, errors);
  page.close();
  adb('shell', 'am', 'force-stop', ID);
  page = await open();
  check('stars and coins survive a restart', await page.run(`hush.store.data.stars.Meadow === 3 && hush.store.data.coins === 65 && !document.querySelectorAll('.planet')[1].disabled`));
} finally {
  await page.run(`Object.assign(hush.store.data, ${saved}); hush.store.save(); hush.openMap(0); 1`);
  await sleep(500);
  page.close(); adb('forward', '--remove', 'tcp:9445');
}
process.exit();
