// Vinyl Rabbit — offline song analysis (runs in a Worker on the decoded file).
// Finds what the stage is built from: the beat grid (tempo + dynamic-programming beat tracking), onsets per
// band (kick, bass, snare, hat — the same four voices Docktave's BeatAnalyzer listens for), the energy curve,
// bar energies, drops and calm passages.

const clamp01 = (x) => Math.min(1, Math.max(0, x));

function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang), half = len >> 1;
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < half; k++) {
        const a = i + k, b = a + half;
        const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
      }
    }
  }
}

function movingStat(x, w) {
  // mean and std over a centred window of half-width w (prefix sums)
  const n = x.length, s = new Float64Array(n + 1), s2 = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) { s[i + 1] = s[i] + x[i]; s2[i + 1] = s2[i] + x[i] * x[i]; }
  const mean = new Float32Array(n), std = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - w), b = Math.min(n, i + w + 1), c = b - a;
    const m = (s[b] - s[a]) / c;
    mean[i] = m; std[i] = Math.sqrt(Math.max(0, (s2[b] - s2[a]) / c - m * m));
  }
  return { mean, std };
}

function smoothZeroPhase(x, tauFrames) {
  const a = 1 - Math.exp(-1 / Math.max(1, tauFrames));
  const y = Float32Array.from(x);
  for (let i = 1; i < y.length; i++) y[i] = y[i - 1] + a * (y[i] - y[i - 1]);
  for (let i = y.length - 2; i >= 0; i--) y[i] = y[i + 1] + a * (y[i] - y[i + 1]);
  return y;
}

function quantile(arr, q) {
  const a = Float32Array.from(arr).sort();
  return a[Math.min(a.length - 1, Math.max(0, Math.floor(q * (a.length - 1))))];
}

function analyze(samples, rate, progress) {
  // 1. down to ~22 kHz (averaging)
  const f = Math.max(1, Math.round(rate / 22050));
  const r = rate / f;
  const n = Math.floor(samples.length / f);
  const x = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < f; k++) s += samples[i * f + k]; x[i] = s / f; }
  progress(0.05);

  // 2. STFT
  const N = 1024, hop = 256, hopSec = hop / r;
  const t0 = (N / 2) / r;                 // a frame's time is its centre
  const frames = Math.max(1, Math.floor((n - N) / hop));
  const win = new Float32Array(N);
  for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1));
  const binHz = r / N;
  const band = (lo, hi) => [Math.max(1, Math.round(lo / binHz)), Math.min(N / 2 - 1, Math.round(hi / binHz))];
  const BANDS = [band(30, 110), band(110, 260), band(1700, 5200), band(6000, 10800)]; // kick, bass, snare, hat
  const bandE = BANDS.map(() => new Float32Array(frames));
  const flux = new Float32Array(frames);
  const rms = new Float32Array(frames);
  const centroid = new Float32Array(frames);
  const re = new Float32Array(N), im = new Float32Array(N);
  let prev = new Float32Array(N / 2), cur = new Float32Array(N / 2);
  for (let t = 0; t < frames; t++) {
    const o = t * hop;
    let e = 0;
    for (let i = 0; i < N; i++) { const v = x[o + i]; re[i] = v * win[i]; im[i] = 0; e += v * v; }
    rms[t] = Math.sqrt(e / N);
    fft(re, im);
    let fl = 0, cw = 0, cs = 0;
    for (let k = 1; k < N / 2; k++) {
      const m = Math.hypot(re[k], im[k]);
      const lm = Math.log1p(1000 * m);
      cur[k] = lm;
      const d = lm - prev[k];
      if (d > 0) fl += d;
      cw += m * k; cs += m;
    }
    flux[t] = fl;
    centroid[t] = cs > 0 ? cw / cs * binHz : 0;
    for (let b = 0; b < 4; b++) {
      const [lo, hi] = BANDS[b];
      let s = 0;
      for (let k = lo; k <= hi; k++) s += Math.exp(cur[k]) - 1;
      bandE[b][t] = s / (hi - lo + 1);
    }
    const tmp = prev; prev = cur; cur = tmp;
    if ((t & 1023) === 0) progress(0.05 + 0.45 * t / frames);
  }

  // 3. onsets per band
  const GAPS = [0.11, 0.1, 0.09, 0.055];
  const onsets = [];
  for (let b = 0; b < 4; b++) {
    const E = bandE[b];
    const L = new Float32Array(frames);
    for (let t = 0; t < frames; t++) L[t] = Math.log(1e-6 + E[t]);
    const d = new Float32Array(frames);
    for (let t = 2; t < frames; t++) d[t] = Math.max(0, L[t] - Math.min(L[t - 1], L[t - 2]));
    const { mean, std } = movingStat(d, Math.round(0.35 / hopSec));
    const top = quantile(d, 0.985) || 1;
    const gap = Math.round(GAPS[b] / hopSec);
    // a band too quiet to matter (e.g. no hats in a piano song) gives no onsets
    const loud = quantile(E, 0.9);
    const list = [];
    let last = -1e9;
    for (let t = 3; t < frames - 3; t++) {
      const thr = mean[t] + 1.3 * std[t] + 0.08 * top;
      if (d[t] <= thr) continue;
      if (d[t] < d[t - 1] || d[t] < d[t + 1] || d[t] < d[t - 2] || d[t] < d[t + 2]) continue;
      if (E[t] < loud * 0.12) continue;
      if (t - last < gap) continue;
      last = t;
      list.push(t * hopSec + t0, clamp01((d[t] - thr) / (top - thr + 1e-6) * 0.8 + 0.2));
    }
    onsets.push(Float32Array.from(list));
  }
  progress(0.6);

  // 4. tempo: autocorrelation of the onset envelope with a log-Gaussian preference around 120 BPM
  const env = new Float32Array(frames);
  {
    const { mean } = movingStat(flux, Math.round(1.0 / hopSec));
    let s = 0;
    for (let t = 0; t < frames; t++) { env[t] = Math.max(0, flux[t] - mean[t]); s += env[t] * env[t]; }
    const sd = Math.sqrt(s / frames) || 1;
    for (let t = 0; t < frames; t++) env[t] /= sd;
  }
  const minLag = Math.floor(60 / 200 / hopSec), maxLag = Math.ceil(60 / 60 / hopSec);
  let bestLag = Math.round(0.5 / hopSec), bestScore = -1;
  const ac = new Float32Array(maxLag + 2);
  for (let lag = minLag; lag <= maxLag + 1; lag++) {
    let s = 0;
    for (let t = lag; t < frames; t++) s += env[t] * env[t - lag];
    ac[lag] = s / (frames - lag);
  }
  for (let lag = minLag; lag <= maxLag; lag++) {
    const bpm = 60 / (lag * hopSec);
    const w = Math.exp(-0.5 * Math.pow(Math.log2(bpm / 120) / 0.9, 2));
    // reward lags whose double also correlates (metrical support)
    const sc = w * (ac[lag] + 0.5 * (ac[lag * 2] || 0) + 0.25 * (ac[Math.round(lag / 2)] || 0));
    if (sc > bestScore) { bestScore = sc; bestLag = lag; }
  }
  // parabolic refinement
  let period = bestLag;
  if (bestLag > minLag && bestLag < maxLag) {
    const a = ac[bestLag - 1], b = ac[bestLag], c = ac[bestLag + 1], den = a - 2 * b + c;
    if (den < 0) period = bestLag + 0.5 * (a - c) / den;
  }
  let bpm = 60 / (period * hopSec);
  // keep the playable range: fold very slow / very fast tempi
  while (bpm < 75) { bpm *= 2; period /= 2; }
  while (bpm > 175) { bpm /= 2; period *= 2; }
  progress(0.7);

  // 5. beats: Ellis' dynamic programming tracker
  const alpha = 400;
  const C = new Float32Array(frames), P = new Int32Array(frames).fill(-1);
  const pmin = Math.round(period * 0.5), pmax = Math.round(period * 2);
  for (let t = 0; t < frames; t++) {
    let best = 0, bi = -1;
    for (let p = t - pmax; p <= t - pmin; p++) {
      if (p < 0) continue;
      const l = Math.log((t - p) / period);
      const sc = C[p] - alpha * l * l;
      if (bi < 0 || sc > best) { best = sc; bi = p; }
    }
    C[t] = env[t] + (bi >= 0 ? Math.max(0, best) : 0);
    P[t] = bi >= 0 && best > 0 ? bi : -1;
    if ((t & 4095) === 0) progress(0.7 + 0.15 * t / frames);
  }
  // backtrace from the best score in the final period
  let end = frames - 1, bestEnd = -1e9;
  for (let t = Math.max(0, frames - Math.round(period)); t < frames; t++) if (C[t] > bestEnd) { bestEnd = C[t]; end = t; }
  const beatFrames = [];
  for (let t = end; t >= 0; t = P[t]) { beatFrames.push(t); if (P[t] < 0) break; }
  beatFrames.reverse();
  // extend the grid to the song's edges at the found period, so the stage has beats everywhere
  const beats = [];
  if (beatFrames.length) {
    for (let t = beatFrames[0] - period; t > 0; t -= period) beats.unshift(t * hopSec + t0);
    for (const t of beatFrames) beats.push(t * hopSec + t0);
    for (let t = beatFrames[beatFrames.length - 1] + period; t < frames; t += period) beats.push(t * hopSec + t0);
  } else {
    for (let t = 0; t < frames; t += period) beats.push(t * hopSec + t0);
  }
  progress(0.88);

  // 6. downbeat phase: the beat position (mod 4) where kicks + bass hit hardest
  const kicks = onsets[0], basses = onsets[1];
  const near = (list, t, w) => { let s = 0; for (let i = 0; i < list.length; i += 2) { const d = Math.abs(list[i] - t); if (d < w) s += list[i + 1]; } return s; };
  const phase = [0, 0, 0, 0];
  for (let i = 0; i < beats.length; i++) phase[i % 4] += near(kicks, beats[i], 0.06) + 0.5 * near(basses, beats[i], 0.06) + 0.3 * env[Math.min(frames - 1, Math.round((beats[i] - t0) / hopSec))];
  const downbeat = phase.indexOf(Math.max(...phase));

  // 7. energy: loudness in dB, normalised by percentiles, smoothed (zero phase)
  const db = new Float32Array(frames);
  for (let t = 0; t < frames; t++) db[t] = 20 * Math.log10(rms[t] + 1e-6);
  const lo = quantile(db, 0.06), hi = quantile(db, 0.97);
  const raw = new Float32Array(frames);
  for (let t = 0; t < frames; t++) raw[t] = clamp01((db[t] - lo) / Math.max(3, hi - lo));
  // onset density adds to the felt intensity
  const dens = smoothZeroPhase(env.map((v) => Math.min(3, v)), Math.round(1.2 / hopSec));
  const dmax = quantile(dens, 0.98) || 1;
  const feel = new Float32Array(frames);
  for (let t = 0; t < frames; t++) feel[t] = clamp01(0.72 * raw[t] + 0.28 * dens[t] / dmax);
  const energy = smoothZeroPhase(feel, Math.round(0.7 / hopSec));
  // brightness (spectral centroid), smoothed, 0..1
  const cen = smoothZeroPhase(centroid, Math.round(0.8 / hopSec));
  const clo = quantile(cen, 0.05), chi = quantile(cen, 0.95);
  // resample the curves to 20 Hz for the main thread
  const rateOut = 20, outN = Math.ceil(frames * hopSec * rateOut);
  const energy20 = new Float32Array(outN), bright20 = new Float32Array(outN);
  for (let i = 0; i < outN; i++) {
    const t = Math.min(frames - 1, Math.round(i / rateOut / hopSec));
    energy20[i] = energy[t];
    bright20[i] = clamp01((cen[t] - clo) / Math.max(1, chi - clo));
  }

  // 8. bars, drops and calm passages
  const bars = [];
  for (let i = downbeat; i + 4 <= beats.length; i += 4) {
    const a = Math.round((beats[i] - t0) / hopSec), b = Math.min(frames, Math.round(beats[i + 4 - 1] / hopSec + period));
    let s = 0; for (let t = a; t < b; t++) s += energy[t];
    bars.push({ t: beats[i], end: b * hopSec, e: s / Math.max(1, b - a) });
  }
  const drops = [];
  for (let i = 2; i < bars.length; i++) {
    const before = Math.min(bars[i - 1].e, (bars[i - 1].e + bars[i - 2].e) / 2);
    if (bars[i].e > 0.55 && bars[i].e - before > 0.2) {
      if (!drops.length || bars[i].t - drops[drops.length - 1] > 12) drops.push(bars[i].t);
    }
  }
  progress(1);

  return {
    duration: samples.length / rate,
    bpm, period: period * hopSec, downbeat,
    beats: Float32Array.from(beats),
    onsets: { kick: onsets[0], bass: onsets[1], snare: onsets[2], hat: onsets[3] },
    energy: energy20, bright: bright20, curveRate: rateOut,
    bars: bars.map((b) => [b.t, b.e]),
    drops,
  };
}

self.onmessage = (e) => {
  const { samples, rate } = e.data;
  try {
    let lastP = 0;
    const result = analyze(samples, rate, (p) => { if (p - lastP > 0.02 || p === 1) { lastP = p; self.postMessage({ type: 'progress', p }); } });
    self.postMessage({ type: 'done', result });
  } catch (err) {
    self.postMessage({ type: 'error', message: String(err && err.stack || err) });
  }
};
