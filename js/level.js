// Vinyl Rabbit — turns the song analysis into a stage.
//
// The stage is laid out in time first. Each moment of the song has an "ideal speed" (calm = slower, intense =
// faster, as in Audiosurf), and integrating it gives S(t): where the needle — the song's own position — is
// along the path at time t. Hills are then cut so that, at the needle's pace, every landing beat falls on a
// downslope (as in Haste, a landing on a downslope keeps and adds speed). Intense passages tilt the whole road
// downhill, calm ones climb. Drops get a big kicker before them. Hats and snares place light motes to steer
// into; in hot passages some snares leave scratches in the groove to steer around.

import { clamp, lerp, smooth, noise1, rng } from './math.js';

export const ROAD_HALF = 9;          // half width of the road (m)
export const LANE = 4.6;             // lateral spacing of motes / scratches
const DS = 1;                        // path sample spacing (m)
const LEAD_IN = 2.2;                 // seconds of flat run before the hills
export const G_LEVEL = 26;           // must match sim.js G (undived gravity)

export class Level {
  constructor(a) {
    this.a = a;
    this.duration = a.duration;
    this.beats = a.beats;
    this.bpm = a.bpm;
    this.seed = Math.floor(a.duration * 1000 + a.bpm * 7) >>> 0;
    this.buildNeedle();
    this.buildHeights();
    this.buildPath();
    this.buildObjects();
  }

  // ---- curves -------------------------------------------------------------------------------------------
  curve(arr, t) {
    const r = this.a.curveRate, x = clamp(t * r, 0, arr.length - 1.001);
    const i = Math.floor(x), f = x - i;
    return arr[i] * (1 - f) + arr[Math.min(arr.length - 1, i + 1)] * f;
  }
  energyAt(t) { return this.curve(this.a.energy, t); }
  brightAt(t) { return this.curve(this.a.bright, t); }
  idealSpeed(t) {
    const e = this.energyAt(t);
    const v = 19 + 25 * Math.pow(e, 1.15);
    return v * smooth(-0.6, LEAD_IN + 0.4, t) * 0.75 + v * 0.25 * smooth(-0.3, 0.6, t) + 2;
  }

  /// S(t) sampled at 50 Hz, extended past the end for the outro.
  buildNeedle() {
    const rate = 50, n = Math.ceil((this.duration + 8) * rate) + 2;
    const S = new Float32Array(n);
    let s = 0;
    for (let i = 1; i < n; i++) { const t = (i - 0.5) / rate; s += this.idealSpeed(Math.min(t, this.duration)) / rate; S[i] = s; }
    this.S = S; this.sRate = rate;
    this.length = S[n - 1] + 120;
  }
  needleAt(t) {
    const x = clamp(t * this.sRate, 0, this.S.length - 1.001), i = Math.floor(x), f = x - i;
    return this.S[i] * (1 - f) + this.S[i + 1] * f;
  }
  /// time at which the needle reaches s (binary search)
  timeAtS(s) {
    let lo = 0, hi = this.S.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (this.S[m] < s) lo = m; else hi = m; }
    const a = this.S[lo], b = this.S[hi];
    return (lo + (b > a ? (s - a) / (b - a) : 0)) / this.sRate;
  }

  // ---- height profile -----------------------------------------------------------------------------------
  buildHeights() {
    // Each hill is a small ski jump timed to the song:
    //   valley -> concave ramp -> lip (launch) -> flight over a dip -> landing point on the beat -> downslope -> valley
    // Between lip and landing, the ground lies under the ballistic arc the rabbit flies at the needle's pace
    // without diving, and meets it at the landing point with the same slope: an undived jump at the song's
    // pace lands on the beat, along the slope. Faster or slower, the player dives in the air to land on time.
    const n = Math.ceil(this.length / DS) + 2;
    const H = new Float32Array(n);
    const dur = this.duration;
    const beats = Array.from(this.beats).filter((t) => t > LEAD_IN + 0.3 && t < dur + 0.1);
    const drops = this.a.drops || [];
    const period = this.a.period;
    const hills = [];
    const hermite = (k0, k1, y0, m0, y1, m1) => {
      const L = (k1 - k0) * DS;
      for (let k = Math.max(0, k0); k <= Math.min(n - 1, k1); k++) {
        const u = L > 0 ? (k - k0) * DS / L : 0, u2 = u * u, u3 = u2 * u;
        H[k] = (2 * u3 - 3 * u2 + 1) * y0 + (u3 - 2 * u2 + u) * L * m0 + (-2 * u3 + 3 * u2) * y1 + (u3 - u2) * L * m1;
      }
    };
    // pick landing beats: hills span 1, 2, 4 or 8 beats, sized to the jump the pace allows
    let bi = 0, prevP = 0, prevY = 0, prevK = 0;
    const landBeats = [], landS = [];
    while (bi < beats.length) {
      const tb = beats[bi];
      const V = this.idealSpeed(tb);
      const e = this.energyAt(tb);
      const isDrop = drops.some((d) => Math.abs(d - tb) < period * 0.6);
      const dropSoon = drops.some((d) => d > tb + 0.05 && d - tb < period * 8.5);
      const thMax = (isDrop ? 31 : 14 + 16 * e) * Math.PI / 180;
      const dNat = 2 * V * V * Math.cos(thMax) ** 2 * Math.tan(thMax) / G_LEVEL;
      const beatLen = (beats[bi + 1] ?? tb + period) - tb;
      const want = dNat / 0.5 / (V * beatLen);
      let k = [1, 2, 4, 8].reduce((best, c) => (Math.abs(Math.log(c / want)) < Math.abs(Math.log(best / want)) ? c : best), 1);
      if (isDrop) k = Math.max(k, 4);
      if (dropSoon) {   // land exactly on the drop: shorten the step to the drop beat
        const d = drops.find((d) => d > tb + 0.05 && d - tb < period * 8.5);
        const toDrop = Math.round((d - tb) / period);
        if (toDrop > 0 && toDrop < k) k = toDrop;
      }
      if (landBeats.length === 0) k = Math.max(k, 2);
      const next = beats[bi + k] ?? tb + k * period;
      // this hill ends with the landing on beat `next`
      const p = this.needleAt(next);
      const v0 = landBeats.length ? prevP : this.needleAt(LEAD_IN);
      const L = p - v0 + 0.0;
      if (next > dur + 0.1 || L < 6) break;
      const Vn = this.idealSpeed(next);
      const eN = this.energyAt(next);
      const dropHere = drops.some((d) => Math.abs(d - next) < period * 0.6);
      let th = (dropHere ? 30 : 14 + 16 * eN) * Math.PI / 180;
      // flight distance: as much of the hill as the pace allows
      let d = Math.min(0.55 * L, 2 * Vn * Vn * Math.cos(th) ** 2 * Math.tan(th) / G_LEVEL);
      d = Math.max(Math.min(L * 0.55, 7), d);
      // solve the launch angle for that distance (land as low as the lip: symmetric arc)
      for (let it = 0; it < 6; it++) { const vh = Vn * Math.cos(th); th = Math.atan(G_LEVEL * d / (2 * vh * vh) * 1.04); }
      th = Math.min(th, 34 * Math.PI / 180);
      const tanT = Math.tan(th), vh = Vn * Math.cos(th);
      const lip = p - d;
      const ramp = Math.max(4, lip - v0 - 0.12 * L);  // a short flat before the ramp
      const rampStart = lip - ramp;
      const yV = prevY;
      const yLip = yV + tanT * ramp * 0.5;
      const yLand = yLip + d * tanT - G_LEVEL * d * d / (2 * vh * vh);
      const mLand = tanT - G_LEVEL * d / (vh * vh);
      hills.push({ v0, rampStart, lip, p, yV, yLip, yLand, mLand, tanT, vh, t: next, e: eN, drop: dropHere });
      landBeats.push(next); landS.push(p);
      prevP = p; prevY = yLand; prevK = 0;
      bi += k;
    }
    // trend + downslope after each landing: intense passages run downhill, calm ones climb
    for (let j = 0; j < hills.length; j++) {
      const h = hills[j], nx = hills[j + 1];
      const after = nx ? nx.rampStart - h.p : 60;
      h.after = after;
    }
    // write the profile: lead-in flat, then each hill; the downslope after a landing eases into the next flat
    let k = 0;
    const k0 = Math.round((hills[0]?.v0 ?? 40) / DS);
    for (; k <= k0 && k < n; k++) H[k] = 0;
    let base = 0;     // valleys sink or rise with the trend
    for (let j = 0; j < hills.length; j++) {
      const h = hills[j];
      const shift = base - h.yV;
      // ramp (the flat before it was written by the previous downslope)
      const kr = Math.round(h.rampStart / DS), kl = Math.round(h.lip / DS), kp = Math.round(h.p / DS);
      for (let q = Math.round(h.v0 / DS); q <= kr; q++) if (q >= 0 && q < n && j === 0) H[q] = base;
      hermite(kr, kl, h.yV + shift, 0, h.yLip + shift, h.tanT);
      // the dip under the arc: the ground falls away at the lip (launch), stays under the arc, and comes back
      // to just below it at the landing point, steeper than the arc: an undived jump lands a touch late, a
      // dive brings the rabbit down on the beat, along the slope.
      const d = h.p - h.lip;
      const arc = (x) => h.yLip + x * h.tanT - G_LEVEL * x * x / (2 * h.vh * h.vh);
      const arcSlope = (x) => h.tanT - G_LEVEL * x / (h.vh * h.vh);
      const D = Math.max(0.8, Math.min(0.3 * d * Math.max(0.2, h.tanT), 5));
      const x1 = 0.3 * d;
      const delta = Math.min(0.9, 0.035 * d + 0.2);
      const mP = Math.min(h.mLand * 1.3, h.mLand - 0.06);
      for (let q = kl; q <= Math.round((h.lip + x1) / DS) && q < n; q++) {
        const x = (q - kl) * DS;
        H[q] = arc(x) + shift - D * Math.pow(Math.sin(Math.PI * 0.5 * Math.min(1, x / x1)), 0.8);
      }
      hermite(Math.round((h.lip + x1) / DS), kp, arc(x1) + shift - D, arcSlope(x1), arc(d) + shift - delta, mP);
      h.yLand = arc(d) - delta; h.mLand = mP;
      // downslope after the landing into the next valley, following the trend
      const nx = hills[j + 1];
      const tEnd = nx ? this.timeAtS(nx.rampStart) : dur;
      const trend = 0.03 - 0.16 * this.energyAt(h.t);
      const span = nx ? nx.rampStart - h.p : 60;
      const yNext = Math.min(h.yLand + shift + trend * span, h.yLand + shift - 0.35 * span * Math.abs(h.mLand) * 0.5);
      const kn = Math.round((h.p + span) / DS);
      const kEase = Math.round((h.p + Math.min(span, Math.max(10, span * 0.7))) / DS);
      hermite(kp, kEase, h.yLand + shift, h.mLand, yNext, 0);
      for (let q = kEase; q <= kn && q < n; q++) H[q] = yNext;
      base = yNext;
      h.shift = shift;
      void tEnd;
    }
    // the outro: one last long rise and launch into the light
    const last = hills[hills.length - 1];
    let kEnd = last ? Math.round((last.p + 60) / DS) : k0;
    let y = H[Math.min(n - 1, kEnd)] || 0;
    for (let q = kEnd; q < n; q++) {
      const x = (q - kEnd) * DS;
      H[q] = y + 18 * Math.sin(Math.min(1, x / 70) * Math.PI * 0.5) - Math.max(0, x - 80) * 0.5;
    }
    // smooth the joints a touch (not the lips: they are the launch)
    const Hs = Float32Array.from(H);
    for (let q = 2; q < n - 2; q++) Hs[q] = (H[q - 2] + 4 * H[q - 1] + 6 * H[q] + 4 * H[q + 1] + H[q + 2]) / 16;
    this.H = Hs;
    this.n = n;
    this.hills = hills;
    this.landBeats = landBeats;
    this.landS = landS;
  }

  /// The height of the arc a jump of the hill at s follows (for motes), or null outside a flight.
  arcAt(s) {
    let lo = 0, hi = this.hills.length - 1;
    if (hi < 0) return null;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (this.hills[m].lip <= s) lo = m; else hi = m; }
    for (const h of [this.hills[lo], this.hills[hi]]) {
      if (s >= h.lip && s <= h.p) {
        const x = s - h.lip;
        return h.yLip + h.shift + x * h.tanT - G_LEVEL * x * x / (2 * h.vh * h.vh);
      }
    }
    return null;
  }

  // ---- path in 3D ---------------------------------------------------------------------------------------
  buildPath() {
    const n = this.n;
    this.X = new Float32Array(n); this.Z = new Float32Array(n); this.Y = this.H; this.psi = new Float32Array(n);
    let x = 0, z = 0, psi = 0;
    for (let k = 0; k < n; k++) {
      const s = k * DS;
      const t = this.timeAtS(s);
      const e = this.energyAt(Math.min(t, this.duration));
      // gentle curves: wider and lazier when calm, livelier when intense
      const kappa = (0.0036 * noise1(s / 230, this.seed) + 0.0016 * noise1(s / 70, this.seed + 3)) * (0.6 + 0.6 * e) * smooth(0, 120, s);
      psi += kappa * DS;
      this.X[k] = x; this.Z[k] = z; this.psi[k] = psi;
      x += -Math.sin(psi) * DS;  // heading 0 = -z
      z += -Math.cos(psi) * DS;
    }
    this.start = [0, 0, 0];
  }

  /// Everything about the road at arc length s.
  frame(s) {
    const x = clamp(s / DS, 0, this.n - 2.001), k = Math.floor(x), f = x - k;
    const X = this.X[k] + (this.X[k + 1] - this.X[k]) * f;
    const Z = this.Z[k] + (this.Z[k + 1] - this.Z[k]) * f;
    const psi = this.psi[k] + (this.psi[k + 1] - this.psi[k]) * f;
    const y = this.heightAt(s);
    const dy = this.slopeAt(s);
    const fx = -Math.sin(psi), fz = -Math.cos(psi);   // horizontal forward
    return { pos: [X, y, Z], fwd: [fx, 0, fz], right: [-fz, 0, fx], slope: dy, psi };
  }
  heightAt(s) {
    const x = clamp(s / DS, 0, this.n - 2.001), k = Math.floor(x), f = x - k;
    // Catmull-Rom for smooth slopes
    const p0 = this.H[Math.max(0, k - 1)], p1 = this.H[k], p2 = this.H[k + 1], p3 = this.H[Math.min(this.n - 1, k + 2)];
    return p1 + 0.5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0)));
  }
  slopeAt(s) { return (this.heightAt(s + 0.25) - this.heightAt(s - 0.25)) / 0.5; }
  curvAt(s) {
    const h0 = this.heightAt(s - 0.6), h1 = this.heightAt(s), h2 = this.heightAt(s + 0.6);
    const d2 = (h2 - 2 * h1 + h0) / 0.36, d1 = (h2 - h0) / 1.2;
    return d2 / Math.pow(1 + d1 * d1, 1.5);
  }
  /// world position of road coordinate (s, lateral x, height above road)
  point(s, lx = 0, up = 0) {
    const f = this.frame(s);
    return [f.pos[0] + f.right[0] * lx, f.pos[1] + up, f.pos[2] + f.right[2] * lx];
  }

  // ---- motes and scratches ------------------------------------------------------------------------------
  buildObjects() {
    const rand = rng(this.seed + 11);
    const motes = [], scratches = [];
    const hat = this.a.onsets.hat, snare = this.a.onsets.snare, bass = this.a.onsets.bass;
    // a snake of motes that drifts between lanes, one mote per hat (thinned when dense)
    let lane = 0, laneTarget = 0, lastT = -1;
    const addMote = (t, strength, kind) => {
      if (t < LEAD_IN + 0.5 || t > this.duration - 1) return;
      const e = this.energyAt(t);
      if (t - lastT < 0.2 - 0.08 * e) return;
      lastT = t;
      if (rand() < 0.08) laneTarget = Math.round((rand() * 2 - 1) * 1.4);
      lane += clamp(laneTarget - lane, -0.34, 0.34);
      const s = this.needleAt(t);
      motes.push({ t, s, x: lane * LANE, kind, strength, got: false });
    };
    const src = hat.length / 2 > this.duration * 0.6 ? hat : (snare.length / 2 > this.duration * 0.4 ? snare : bass);
    for (let i = 0; i < src.length; i += 2) addMote(src[i], src[i + 1], 0);
    // scratches on strong snares in hot passages, in a lane the motes are not using
    for (let i = 0; i < snare.length; i += 2) {
      const t = snare[i], st = snare[i + 1];
      if (t < LEAD_IN + 4 || t > this.duration - 2) continue;
      const e = this.energyAt(t);
      if (e < 0.55 || st < 0.45 || rand() > 0.35 + 0.4 * (e - 0.55)) continue;
      const s = this.needleAt(t);
      // the lane farthest from nearby motes
      let near = 0, cnt = 0;
      for (const m of motes) if (Math.abs(m.s - s) < 18) { near += m.x; cnt++; }
      const mx = cnt ? near / cnt : 0;
      const x = mx > 1 ? -LANE : mx < -1 ? LANE : (rand() < 0.5 ? -LANE : LANE);
      if (scratches.length && s - scratches[scratches.length - 1].s < 14) continue;
      scratches.push({ t, s, x, hit: false });
    }
    this.motes = motes;
    this.scratches = scratches;
    // landing rings: one per landing beat (where the beat sits on the downslope)
    this.rings = this.landBeats.map((t, i) => ({ t, s: this.landS[i], hit: 0 }));
    // drops (for the sky and the camera)
    this.drops = (this.a.drops || []).slice();
  }
}
