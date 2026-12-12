// Vinyl Rabbit — the rabbit's movement. No graphics here, so it can be tuned headless.
//
// Hold = dive (heavy: sticks to the ground, gains more on downslopes, falls faster in the air).
// Release = light (floats; leaves the ground by itself over crests, as in Tiny Wings / Haste).
// Landing along a downslope keeps the speed; landing on the beat as well is a PERFECT and adds speed.
// The needle (where the song is along the road) pulls gently on the rabbit, like a groove carrying it.

import { clamp, damp } from './math.js';
import { ROAD_HALF } from './level.js';

export const G = 26;
const DRAG = 0.00042;
const PERFECT_T = 0.075, GOOD_T = 0.12;
const PERFECT_A = 12, GOOD_A = 26;          // degrees between velocity and the slope at touchdown
const NEEDLE_TIME = 7.5;

export class Runner {
  constructor(level) {
    this.L = level;
    this.s = 0; this.x = 0; this.vx = 0;
    this.y = level.heightAt(0); this.V = 0; this.vs = 0; this.vy = 0;
    this.grounded = true; this.air = 0; this.peakAir = 0;
    this.combo = 0; this.score = 0; this.best = 0;
    this.meter = 0; this.needle = 0;           // needle drop: meter 0..1, active time left
    this.stats = { perfect: 0, great: 0, ok: 0, bad: 0, motes: 0, motesTotal: level.motes.length, scratches: 0, topSpeed: 0 };
    this.events = [];
    this.moteIdx = 0; this.scratchIdx = 0; this.ringIdx = 0;
    this.stumble = 0;
    this.finished = false;
  }

  nearestBeat(t) {
    const b = this.L.beats;
    let lo = 0, hi = b.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (b[m] < t) lo = m; else hi = m; }
    return Math.abs(b[lo] - t) < Math.abs(b[hi] - t) ? b[lo] : b[hi];
  }

  activateNeedle() {
    if (this.meter < 1 || this.needle > 0) return false;
    this.meter = 0; this.needle = NEEDLE_TIME;
    this.events.push({ type: 'needle' });
    return true;
  }

  step(dt, input, t) {
    const L = this.L;
    const dive = !!input.dive;
    const e = L.energyAt(Math.min(t, L.duration));
    const ideal = L.idealSpeed(Math.min(t, L.duration));
    const gap = L.needleAt(t) - this.s;          // >0: the needle is ahead of us
    // free inside a window around the needle, a firm leash outside it
    const ag = Math.abs(gap), W = 9;
    let band = ag < W ? 0.3 * gap : Math.sign(gap) * (0.3 * W + 1.6 * (ag - W));
    band = clamp(band, -16, 18);
    const boost = this.needle > 0 ? 5 : 0;
    if (this.needle > 0) this.needle = Math.max(0, this.needle - dt);
    this.stumble = Math.max(0, this.stumble - dt);

    // lateral steering
    const maxLat = 11 + 0.12 * this.vs;
    this.vx = damp(this.vx, clamp(input.steer || 0, -1, 1) * maxLat, 0.11, dt);
    this.x += this.vx * dt;
    const edge = ROAD_HALF - 1.1;
    if (Math.abs(this.x) > edge) { this.x = Math.sign(this.x) * edge; this.vx *= -0.2; }

    if (this.grounded) {
      const m = L.slopeAt(this.s);
      const cos = 1 / Math.sqrt(1 + m * m), sin = m * cos;
      const g = G * (dive ? 1.75 : 0.62);
      let a = -g * sin - DRAG * this.V * this.V + band + boost;
      const vRun = 13 + 5 * e;
      if (this.V < vRun) a += 9 * (vRun - this.V) / vRun;
      if (this.stumble > 0) a -= 6;
      this.V = Math.max(2, this.V + a * dt);
      this.vs = this.V * cos;
      this.s += this.vs * dt;
      this.y = L.heightAt(this.s);
      // leaving the ground over a crest (only when light)
      const k = L.curvAt(this.s);
      const m2 = L.slopeAt(this.s);
      if (!dive && k < 0 && this.V * this.V * -k > G * 0.62 / Math.sqrt(1 + m2 * m2) * 1.0 && this.V > 8) {
        const c2 = 1 / Math.sqrt(1 + m2 * m2);
        this.vs = this.V * c2; this.vy = this.V * m2 * c2;
        this.grounded = false; this.air = 0; this.peakAir = 0; this.launchY = this.y;
        this.events.push({ type: 'launch', speed: this.V });
      }
    } else {
      this.air += dt;
      const g = G * (dive ? 2.7 : 1.0);
      this.vy -= g * dt;
      this.vs = Math.max(2, this.vs + (0.45 * band + boost - DRAG * 0.6 * this.vs * this.vs) * dt);
      this.s += this.vs * dt;
      this.y += this.vy * dt;
      const h = L.heightAt(this.s);
      this.peakAir = Math.max(this.peakAir, this.y - h);
      if (this.y <= h) this.land(h, t, dive);
    }
    this.stats.topSpeed = Math.max(this.stats.topSpeed, this.speed);

    this.collect(t);
    this.momentum = clamp(this.speed / Math.max(8, ideal), 0, 1.6);
    this.score += this.vs * dt * 0.2 * (this.needle > 0 ? 2 : 1);
    if (t > L.duration + 0.5 && !this.finished) { this.finished = true; this.events.push({ type: 'finish' }); }
  }

  get speed() { return this.grounded ? this.V : Math.hypot(this.vs, this.vy); }

  land(h, t, dive) {
    const L = this.L;
    const m = L.slopeAt(this.s);
    const vMag = Math.hypot(this.vs, this.vy);
    const cosd = clamp((this.vs + this.vy * m) / (vMag * Math.sqrt(1 + m * m) + 1e-6), -1, 1);
    const angle = Math.acos(cosd) * 180 / Math.PI;
    const along = vMag * Math.max(0, cosd);
    this.y = h; this.grounded = true;
    const hop = this.air < 0.28 && this.peakAir < 1.2;
    let grade = 'hop';
    if (!hop) {
      const dtBeat = Math.abs(t - this.nearestBeat(t));
      if (angle < PERFECT_A && dtBeat < PERFECT_T && m < 0.02) grade = 'perfect';
      else if (angle < GOOD_A && dtBeat < GOOD_T) grade = 'great';
      else if (angle < GOOD_A + 8) grade = 'ok';
      else grade = 'bad';
    }
    if (grade === 'perfect') {
      this.V = along * 1.05 + 2.2; this.combo++; this.stats.perfect++;
      this.meter = Math.min(1, this.meter + 0.13);
      this.score += 100 * Math.min(8, 1 + this.combo * 0.5) * (this.needle > 0 ? 2 : 1);
    } else if (grade === 'great') {
      this.V = along * 1.01 + 0.6; this.stats.great++;
      this.meter = Math.min(1, this.meter + 0.06);
      this.score += 50 * Math.min(8, 1 + this.combo * 0.5) * (this.needle > 0 ? 2 : 1);
    } else if (grade === 'ok') {
      this.V = along * 0.97; this.stats.ok++; this.combo = 0;
    } else if (grade === 'bad') {
      this.V = Math.max(along, vMag * 0.35) * 0.82; this.combo = 0; this.stats.bad++; this.stumble = 0.35;
    } else {
      this.V = Math.max(along, this.vs * 0.98);
    }
    this.best = Math.max(this.best, this.combo);
    if (grade !== 'hop') this.events.push({ type: 'land', grade, angle, air: this.air, impact: Math.abs(this.vy), t });
    // ring flash for the landing beat we were aiming at
    const rings = L.rings;
    while (this.ringIdx < rings.length && rings[this.ringIdx].s < this.s - 30) this.ringIdx++;
    for (let i = this.ringIdx; i < Math.min(rings.length, this.ringIdx + 3); i++) {
      if (Math.abs(rings[i].t - t) < 0.25 && grade !== 'hop') rings[i].hit = grade === 'perfect' ? 2 : grade === 'great' ? 1.5 : grade === 'bad' ? -1 : 1;
    }
  }

  collect(t) {
    const L = this.L;
    const motes = L.motes;
    while (this.moteIdx < motes.length && motes[this.moteIdx].s < this.s - 3) this.moteIdx++;
    for (let i = this.moteIdx; i < motes.length && motes[i].s < this.s + 1.5; i++) {
      const mo = motes[i];
      if (mo.got || mo.s > this.s + 1.5) continue;
      const above = this.y - L.heightAt(mo.s);
      if (Math.abs(this.x - mo.x) < 1.9 && above < 6.5) {
        mo.got = true; this.stats.motes++;
        this.meter = Math.min(1, this.meter + 0.012);
        this.score += 10 * (this.needle > 0 ? 2 : 1);
        this.events.push({ type: 'mote', x: mo.x, s: mo.s });
      }
    }
    const sc = L.scratches;
    while (this.scratchIdx < sc.length && sc[this.scratchIdx].s < this.s - 3) this.scratchIdx++;
    for (let i = this.scratchIdx; i < sc.length && sc[i].s < this.s + 1.5; i++) {
      const c = sc[i];
      if (c.hit) continue;
      if (Math.abs(this.s - c.s) < 1.6 && Math.abs(this.x - c.x) < 2.1 && this.y - L.heightAt(c.s) < 0.7) {
        c.hit = true;
        if (this.needle > 0) { this.events.push({ type: 'shatter', x: c.x, s: c.s }); continue; }
        this.V *= 0.7; this.vs *= 0.7; this.combo = 0; this.stats.scratches++; this.stumble = 0.4;
        this.events.push({ type: 'scratch', x: c.x, s: c.s });
      }
    }
  }
}
