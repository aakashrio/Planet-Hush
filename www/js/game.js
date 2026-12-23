// Rules, timers and win check. Pure logic: no drawing, sound or browser code,
// so tests can play every planet without a phone.
import { TUNING } from './planets.js';

const TAU = Math.PI * 2;
const STEP = 1 / 60;        // longest simulation step
const DRAIN = 0.35;         // how fast an unfinished sleep ring empties
const FRICTION = 2.4;       // inertia after the finger lifts
const KEY_SPEED = 1.15;     // rad/s with the arrow keys
const BOOST_TIME = 20;      // s a Moonlight Boost lasts; sleep fills twice as fast
const SHAKE_PAUSE = 1.2;    // s between two wake-ups caused by fast spinning

// Hidden surprise: about three wild turns in a row throw every animal off the planet.
const WILD = 6;             // rad/s that counts as wild
const WILD_TURN = 18;       // rad of wild spinning needed
export const FLIGHT = 5.5;  // s until everyone is home again

// Angle folded into -PI..PI. 0 is straight up, under the moon.
export const wrap = (a) => a - TAU * Math.round(a / TAU);

export const starsFor = (wakes) => (wakes === 0 ? 3 : wakes <= 2 ? 2 : 1);

export class Game {
  constructor(planet, emit = () => {}) {
    this.planet = planet;
    this.tune = { ...TUNING, ...planet.tune };
    this.emit = emit;
    const n = planet.animals.length;
    this.houses = planet.animals.map((type, i) => ({
      type,
      angle: (i * TAU) / n,
      sleep: 0,            // 0..1
      asleep: false,
      warm: 0,             // 0..1
      croak: this.tune.CROAK,
      changed: -9,         // time of the last sleep/wake, for animation
    }));
    this.rot = Math.PI / n;  // start between two houses
    this.vel = 0;
    this.time = 0;
    this.wakes = 0;
    this.done = false;
    this.held = false;
    this.key = 0;
    this.pending = 0;
    this.shakeWait = 0;
    this.hasCloud = planet.rules.includes('cloud');
    this.hasSun = planet.rules.includes('sun');
    this.hasWind = planet.rules.includes('wind');
    this.boost = 0;          // s of Moonlight Boost left
    this.wild = 0;           // rad of wild spinning so far
    this.flight = null;      // { t, dir, rot } while the animals fly
    this.shield = false;     // a blanket stops the next wake-up
  }

  get speed() { return Math.abs(this.vel); }
  get stars() { return starsFor(this.wakes); }

  drag(delta) { this.pending += delta; }

  // Cloud position: -1..1 while crossing the sky, 0 is right on the moon.
  get cloudX() {
    const t = ((this.time + this.tune.CLOUD * 0.35) % this.tune.CLOUD) / this.tune.CLOUD;
    return t * 2 - 1;
  }
  get moonHidden() {
    return this.hasCloud && Math.abs(this.cloudX) < this.tune.COVER / this.tune.CLOUD;
  }

  // Gust strength, -1..1. The sign is the direction, which alternates.
  get wind() {
    if (!this.hasWind) return 0;
    const { WIND, GUST } = this.tune;
    const n = Math.floor(this.time / WIND), t = this.time - n * WIND - (WIND - GUST);
    return t < 0 ? 0 : Math.sin((t / GUST) * Math.PI) * (n % 2 ? -1 : 1);
  }

  // A raccoon only settles when every other animal is asleep.
  waiting(house) {
    return house.type === 'raccoon' && this.houses.some((h) => h.type !== 'raccoon' && !h.asleep);
  }

  // Helpers from the shop. Returns false when the helper would be wasted.
  use(item) {
    if (this.done || this.flight) return false;
    if (item === 'boost') {
      if (this.boost > 0) return false;
      this.boost = BOOST_TIME;
    } else if (item === 'blanket') {
      if (this.shield) return false;
      this.shield = true;
    } else if (item === 'lullaby') {
      const h = this.houses.filter((x) => !x.asleep && !this.waiting(x))
        .sort((a, b) => Math.abs(this.place(a)) - Math.abs(this.place(b)))[0];
      if (!h) return false;
      this.#settle(h);
      this.#checkDone();
    } else return false;
    return true;
  }

  place(house) { return wrap(house.angle + this.rot); }

  update(dt) {
    const steps = Math.max(1, Math.ceil(dt / STEP));
    const pending = this.pending;
    this.pending = 0;
    for (let i = 0; i < steps && !this.done; i++) this.#step(dt / steps, pending / steps);
    if (!this.done) return;
    // Everyone sleeps: only glide to a stop and keep the picture alive.
    this.time += dt;
    this.vel *= Math.exp(-FRICTION * dt);
    this.rot += this.vel * dt;
  }

  #step(dt, moved) {
    this.time += dt;
    if (this.held) {
      this.rot += moved;
      this.vel += (moved / dt - this.vel) * (1 - Math.exp(-dt / 0.07));
    } else {
      if (this.key) this.vel += (this.key * KEY_SPEED - this.vel) * (1 - Math.exp(-dt / 0.12));
      else this.vel *= Math.exp(-FRICTION * dt);
      this.rot += this.vel * dt;
    }
    // The wind moves the planet but never counts as spinning too fast.
    this.rot += this.wind * this.tune.PUSH * dt;
    if (this.#fly(dt)) return;       // nobody is home to fall asleep or wake up
    this.boost = Math.max(0, this.boost - dt);
    this.#checkSpeed(dt);

    const t = this.tune;
    const calm = this.speed < t.TOO_FAST * 0.6;
    const hidden = this.moonHidden;
    for (const h of this.houses) {
      const at = this.place(h);
      if (h.asleep) {
        const inSun = this.hasSun && Math.PI - Math.abs(at) < t.SUN;
        h.warm = Math.max(0, h.warm + (inSun ? dt : -dt) / t.WARM);
        if (h.warm >= 1) this.#wake(h, 'sun');
      } else if (Math.abs(at) < t.BEAM) {
        if (calm && !hidden && !this.waiting(h)) h.sleep += (dt * (this.boost > 0 ? 2 : 1)) / t.SLEEP;
        if (h.sleep >= 1) this.#settle(h);
      } else {
        h.sleep = Math.max(0, h.sleep - (dt * DRAIN) / t.SLEEP);
      }
    }
    this.houses.forEach((h, i) => { if (h.type === 'frog' && !h.asleep) this.#frog(h, i, dt); });

    this.#checkDone();
  }

  #checkDone() {
    if (this.done || !this.houses.every((h) => h.asleep)) return;
    this.done = true;
    this.emit('done', { stars: this.stars });
  }

  // Returns true while the animals are in the air.
  #fly(dt) {
    if (this.flight) {
      this.flight.t += dt;
      if (this.flight.t < FLIGHT) return true;
      this.flight = null;
      this.wild = 0;
      for (const h of this.houses) h.changed = this.time;
      this.emit('land');
      return false;
    }
    this.wild = this.speed > WILD ? this.wild + this.speed * dt : Math.max(0, this.wild - 5 * dt);
    if (this.wild < WILD_TURN) return false;
    // All sleepers wake together, and it counts as one wake-up.
    if (this.houses.some((h) => h.asleep)) this.wakes++;
    for (const h of this.houses) Object.assign(h, { asleep: false, sleep: 0, warm: 0, croak: this.tune.CROAK });
    this.flight = { t: 0, dir: Math.sign(this.vel) || 1, rot: this.rot };
    this.emit('fly');
    return true;
  }

  #checkSpeed(dt) {
    this.shakeWait -= dt;
    if (this.speed < this.tune.TOO_FAST || this.shakeWait > 0) return;
    const nearest = this.houses.filter((h) => h.asleep)
      .sort((a, b) => Math.abs(this.place(a)) - Math.abs(this.place(b)))[0];
    if (!nearest) return;
    this.shakeWait = SHAKE_PAUSE;
    this.#wake(nearest, 'fast');
  }

  #frog(frog, i, dt) {
    frog.croak -= dt;
    if (frog.croak > 0) return;
    frog.croak = this.tune.CROAK;
    const n = this.houses.length;
    const neighbour = [this.houses[(i + 1) % n], this.houses[(i + n - 1) % n]].find((h) => h.asleep);
    this.emit('croak', { house: frog });
    if (neighbour) this.#wake(neighbour, 'frog');
  }

  #settle(h) {
    Object.assign(h, { asleep: true, sleep: 1, warm: 0, changed: this.time });
    this.emit('sleep', { house: h });
  }

  #wake(h, cause) {
    if (this.shield) {
      this.shield = false;
      h.warm = 0;
      this.emit('saved', { house: h, cause });
      return;
    }
    Object.assign(h, { asleep: false, sleep: 0, warm: 0, croak: this.tune.CROAK, changed: this.time, cause });
    this.wakes++;
    this.emit('wake', { house: h, cause });
  }
}
