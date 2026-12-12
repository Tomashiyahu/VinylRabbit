// Vinyl Rabbit — sound: the song (through a low-pass that follows the rabbit's momentum), vinyl crackle and
// whir for the intro, a record scratch for crashes, a soft chime for perfect landings.

export class Sound {
  constructor() {
    this.ctx = null;
    this.buffer = null;
    this.src = null;
    this.t0 = 0;
    this.offset = 0;      // user calibration (s)
  }
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC({ latencyHint: 'interactive' });
      const c = this.ctx;
      this.master = c.createGain(); this.master.gain.value = 0.9; this.master.connect(c.destination);
      this.filter = c.createBiquadFilter(); this.filter.type = 'lowpass'; this.filter.frequency.value = 20000; this.filter.Q.value = 0.9;
      this.songGain = c.createGain(); this.songGain.gain.value = 1;
      this.filter.connect(this.songGain); this.songGain.connect(this.master);
      this.fx = c.createGain(); this.fx.gain.value = 0.6; this.fx.connect(this.master);
      const n = c.sampleRate * 2, nb = c.createBuffer(1, n, c.sampleRate), d = nb.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      this.noise = nb;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }
  async decode(arrayBuffer) {
    const c = this.ensure();
    this.buffer = await new Promise((res, rej) => {
      const p = c.decodeAudioData(arrayBuffer, res, rej);
      if (p && p.then) p.then(res, rej);
    });
    return this.buffer;
  }
  /// Mono copy of the decoded song for the analysis.
  mono() {
    const b = this.buffer, n = b.length, out = new Float32Array(n);
    for (let ch = 0; ch < b.numberOfChannels; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) out[i] += d[i]; }
    const k = 1 / b.numberOfChannels;
    for (let i = 0; i < n; i++) out[i] *= k;
    return out;
  }
  get latency() { const c = this.ctx; return (c.outputLatency || 0) + (c.baseLatency || 0); }
  play(at = 0) {
    const c = this.ensure();
    this.stop();
    const s = c.createBufferSource();
    s.buffer = this.buffer;
    s.connect(this.filter);
    const start = c.currentTime + 0.06;
    s.start(start, at);
    this.src = s;
    this.t0 = start - at;
    this.playing = true;
  }
  stop() { if (this.src) { try { this.src.stop(); } catch (e) { /* already stopped */ } this.src.disconnect(); this.src = null; } this.playing = false; }
  /// The song's position as heard right now.
  get time() { if (!this.ctx || !this.playing) return 0; return this.ctx.currentTime - this.t0 - this.latency + this.offset; }

  /// momentum 0..1+: below ~0.9 the song closes in (muffled), as if heard from inside the record.
  setMomentum(m, dip = 0) {
    if (!this.ctx) return;
    const x = Math.max(0, Math.min(1, (m - 0.42) / 0.5));
    const f = 450 * Math.pow(20000 / 450, x * x) * (1 - 0.7 * dip);
    this.filter.frequency.setTargetAtTime(Math.max(200, f), this.ctx.currentTime, 0.06);
  }
  fadeOut(sec = 1.5) { if (this.ctx) this.songGain.gain.setTargetAtTime(0, this.ctx.currentTime, sec / 4); }
  fadeIn() { if (this.ctx) { this.songGain.gain.cancelScheduledValues(this.ctx.currentTime); this.songGain.gain.setValueAtTime(1, this.ctx.currentTime); } }

  // ---- effects ----
  noiseSrc() { const s = this.ctx.createBufferSource(); s.buffer = this.noise; s.loop = true; s.loopStart = Math.random(); return s; }

  /// Vinyl crackle + motor whir, for the spin-up. Returns a handle with set(speed 0..1) and stop().
  spinLoop() {
    const c = this.ensure();
    const crack = this.noiseSrc();
    const cf = c.createBiquadFilter(); cf.type = 'highpass'; cf.frequency.value = 2500;
    const cg = c.createGain(); cg.gain.value = 0;
    crack.connect(cf); cf.connect(cg); cg.connect(this.fx);
    const whir = c.createOscillator(); whir.type = 'sawtooth'; whir.frequency.value = 40;
    const wf = c.createBiquadFilter(); wf.type = 'lowpass'; wf.frequency.value = 300; wf.Q.value = 4;
    const wg = c.createGain(); wg.gain.value = 0;
    whir.connect(wf); wf.connect(wg); wg.connect(this.fx);
    const air = this.noiseSrc();
    const af = c.createBiquadFilter(); af.type = 'bandpass'; af.frequency.value = 600; af.Q.value = 0.7;
    const ag = c.createGain(); ag.gain.value = 0;
    air.connect(af); af.connect(ag); ag.connect(this.fx);
    crack.start(); whir.start(); air.start();
    const now = () => c.currentTime;
    return {
      set: (v) => {
        cg.gain.setTargetAtTime(0.02 + 0.03 * v, now(), 0.1);
        whir.frequency.setTargetAtTime(30 + 220 * v * v, now(), 0.2);
        wf.frequency.setTargetAtTime(200 + 1800 * v, now(), 0.2);
        wg.gain.setTargetAtTime(0.03 * v, now(), 0.2);
        af.frequency.setTargetAtTime(400 + 3000 * v * v, now(), 0.2);
        ag.gain.setTargetAtTime(0.12 * v * v, now(), 0.2);
      },
      stop: (t = 0.6) => {
        for (const g of [cg, wg, ag]) g.gain.setTargetAtTime(0, now(), t / 3);
        setTimeout(() => { try { crack.stop(); whir.stop(); air.stop(); } catch (e) { /* */ } }, t * 1000 + 300);
      },
    };
  }

  scratch(strength = 1) {
    const c = this.ensure(), t = c.currentTime;
    const s = this.noiseSrc();
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 3;
    f.frequency.setValueAtTime(2200, t); f.frequency.exponentialRampToValueAtTime(300, t + 0.12); f.frequency.exponentialRampToValueAtTime(1500, t + 0.22);
    const g = c.createGain(); g.gain.setValueAtTime(0.0, t); g.gain.linearRampToValueAtTime(0.5 * strength, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    s.connect(f); f.connect(g); g.connect(this.fx); s.start(t); s.stop(t + 0.35);
    // the song itself dips, like a hand on the record
    this.filter.frequency.cancelScheduledValues(t);
    this.filter.frequency.setValueAtTime(Math.min(this.filter.frequency.value, 5000), t);
    this.filter.frequency.exponentialRampToValueAtTime(300, t + 0.08);
  }

  chime(pitch = 0, strength = 1) {
    const c = this.ensure(), t = c.currentTime;
    const base = 880 * Math.pow(2, pitch / 12);
    for (const [mult, amp] of [[1, 0.06], [2, 0.025], [3.01, 0.012]]) {
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = base * mult;
      const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp * strength, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      o.connect(g); g.connect(this.fx); o.start(t); o.stop(t + 0.65);
    }
  }

  whoosh(strength = 1) {
    const c = this.ensure(), t = c.currentTime;
    const s = this.noiseSrc();
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(2400, t + 0.5);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.12 * strength, t + 0.15); g.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
    s.connect(f); f.connect(g); g.connect(this.fx); s.start(t); s.stop(t + 0.85);
  }
}
