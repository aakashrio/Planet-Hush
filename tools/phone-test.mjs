// Plays planets on the connected phone with real touches and reports the frame
// rate of each graphics setting. Run after `npm run phone`. The app must be open.
// Progress on the phone is put back afterwards.
//   npm run phone:test                  planets 1 and 40, then all three settings
//   npm run phone:test -- 6 21          only these planets
//   npm run phone:test -- browser       the same in Chrome on the phone
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { connect, sleep } from './cdp.mjs';

const props = readFileSync(resolve(import.meta.dirname, '../android/local.properties'), 'utf8');
const sdk = props.match(/^sdk\.dir=(.*)$/m)[1].replace(/\\(.)/g, '$1').trim();
const adb = (...a) => execFileSync(`${sdk}/platform-tools/adb.exe`, a, { encoding: 'utf8' }).trim();
// "browser" tests in Chrome on the phone instead (needs `npm run dev`), without installing the app.
const inBrowser = process.argv.includes('browser');
if (inBrowser) {
  adb('reverse', 'tcp:5178', 'tcp:5178');
  adb('shell', 'am', 'start', '-a', 'android.intent.action.VIEW', '-d', 'http://localhost:5178/', 'com.android.chrome');
  await sleep(4000);
}
const socket = inBrowser ? 'chrome_devtools_remote' : `webview_devtools_remote_${adb('shell', 'pidof', 'com.aakashrio.planethush')}`;
adb('forward', 'tcp:9444', `localabstract:${socket}`);
const page = await connect(9444, (t) => t.type === 'page' && t.url.startsWith(inBrowser ? 'http://localhost:5178' : 'https://localhost'));
for (let i = 0; i < 40 && !(await page.run("typeof hush === 'object' && !!document.querySelector('.planet')")); i++) await sleep(500);
const saved = await page.run('JSON.stringify(hush.store.data)');

const touch = (type, x, y) => page.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
const clear = `document.querySelectorAll('dialog[open]').forEach(d=>{d.dataset.next='none';d.close()});`;
// Which way and how far to turn: awake frogs first, then the shortest turn.
const PLAN = `(()=>{const g=hush.game;if(!g)return{over:true};const w=a=>a-Math.PI*2*Math.round(a/(Math.PI*2));
 const cost=h=>(h.type==='raccoon'?100:0)+Math.abs(g.place(h))+(h.type==='frog'?0:10)+(g.hasSun&&g.houses.some(o=>o.asleep&&Math.PI-Math.abs(w(o.angle-h.angle))<g.tune.SUN)?1:0);
 if(!window.goal||window.goal.g!==g||window.goal.h.asleep||g.waiting(window.goal.h)){const h=g.houses.filter(h=>!h.asleep).sort((a,b)=>cost(a)-cost(b))[0];window.goal=h&&{g,h}}
 return{over:g.done,gap:window.goal?-g.place(window.goal.h):0,wakes:g.wakes,time:g.time}})()`;

async function playPlanet(i) {
  await page.run(`${clear} hush.startPlanet(${i}); 1`);
  const v = await page.run('({x:hush.view.cx,y:hush.view.cy,r:hush.view.R*0.7})');
  let a = -Math.PI / 2, last = performance.now(), state;
  const at = () => [v.x + v.r * Math.cos(a), v.y + v.r * Math.sin(a)];
  await touch('touchStart', ...at());
  const until = performance.now() + 75000;
  while (!(state = await page.run(PLAN)).over && performance.now() < until) {
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    a += Math.sign(state.gap) * Math.min(1.2, Math.abs(state.gap) * 5) * dt;
    await touch('touchMove', ...at());
  }
  await touch('touchEnd');
  await sleep(1700);
  const r = await page.run(`({score:document.getElementById('score').open,stars:hush.game?.stars,wakes:hush.game?.wakes,time:Math.round(hush.game?.time)})`);
  console.log(`planet ${i + 1}:`, JSON.stringify(r));
  return r.score;
}

async function speed(level) {
  await page.run(`${clear} hush.store.data.graphics='${level}'; hush.view.setQuality('${level}'); hush.startPlanet(39); hush.game.houses.forEach((h,i)=>{h.asleep=i%2>0;h.sleep=+h.asleep}); 1`);
  await sleep(600);
  const r = await page.run(`new Promise(ok=>{const t=[];let p=performance.now();const f=n=>{t.push(n-p);p=n;hush.game.vel=0.8;t.length<300?requestAnimationFrame(f):ok(t.slice(5))};requestAnimationFrame(f)})`);
  r.sort((a, b) => a - b);
  const avg = r.reduce((a, b) => a + b) / r.length;
  const cost = await page.run(`(()=>{const a=performance.now();for(let i=0;i<60;i++)hush.view.draw(hush.game,0.016);return (performance.now()-a)/60})()`);
  console.log(`${level.padEnd(6)} ${(1000 / avg).toFixed(0)} fps, slowest 1%: ${r[Math.floor(r.length * 0.99)].toFixed(1)} ms, script per frame: ${cost.toFixed(2)} ms`);
}

try {
  console.log('phone:', await page.run('`${innerWidth}x${innerHeight} @${devicePixelRatio}, memory ${navigator.deviceMemory}, cores ${navigator.hardwareConcurrency}, picked ${hush.level}`'));
  await page.run('hush.store.data.seen=[...hush.lessons]; 1');
  const picked = process.argv.slice(2).map(Number).filter(Boolean);
  let ok = true;
  for (const n of picked.length ? picked : [1, 40]) ok = (await playPlanet(n - 1)) && ok;
  if (!picked.length) for (const level of ['low', 'medium', 'high']) await speed(level);
  console.log(ok ? 'all planets finished' : 'A PLANET WAS NOT FINISHED', '| errors:', page.errors.length ? page.errors : 'none');
} finally {
  await page.run(`${clear} Object.assign(hush.store.data, ${saved}); hush.store.save(); hush.view.setQuality(hush.level); hush.openMap(0); 1`);
  page.close();
  adb('forward', '--remove', 'tcp:9444');
  if (inBrowser) adb('reverse', '--remove', 'tcp:5178');
}
process.exit();
