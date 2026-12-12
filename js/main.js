// Vinyl Rabbit — the game: a dark wooden room with a floating record; drop a song on it, the record spins up
// while the stage is built from the song, melts into liquid light, a white rabbit hops in, jumps onto it,
// and the record opens into a dream of cloud and light: the road is the song.

import { createGL, Program, Mesh, Quad, QuadBatch, Target, QUAD_VS, texture } from './gl.js';
import { LiquidLight } from './fluid.js';
import * as S from './shaders.js';
import { Level, ROAD_HALF } from './level.js';
import { Runner } from './sim.js';
import { Rabbit } from './rabbit.js';
import { Sound } from './audio.js';
import { plane, room as roomGeo, road as roadGeo } from './meshes.js';
import {
  clamp, lerp, smooth, damp, easeInOut, easeOut, perspective, lookAt, mul, invert, trs, basis, add, sub, scale, norm,
  cross, len, mix3, paletteAt, rng,
} from './math.js';

const $ = (id) => document.getElementById(id);
const canvas = $('gl');
const gl = createGL(canvas);
if (!gl) {
  $('nogl').hidden = false;
  throw new Error('WebGL2 not available');
}
const isTouch = matchMedia('(pointer: coarse)').matches;
const DEBUG = +(new URLSearchParams(location.search).get('debug') || 0);
const quad = new Quad(gl);

// ---- programs, meshes, targets -------------------------------------------------------------------------
const P = {
  sky: new Program(gl, S.SKY_VS, S.SKY_FS, 'sky'),
  road: new Program(gl, S.ROAD_VS, S.ROAD_FS, 'road'),
  room: new Program(gl, S.ROOM_VS, S.ROOM_FS, 'room'),
  vinyl: new Program(gl, S.VINYL_VS, S.VINYL_FS, 'vinyl'),
  glow: new Program(gl, S.GLOW_VS, S.GLOW_FS, 'glow'),
  decal: new Program(gl, S.GLOW_VS, S.DECAL_FS, 'decal'),
  bright: new Program(gl, QUAD_VS, S.BRIGHT_FS, 'bright'),
  blur: new Program(gl, QUAD_VS, S.BLUR_FS, 'blur'),
  compose: new Program(gl, QUAD_VS, S.COMPOSE_FS, 'compose'),
};
const ROOM = { w: 12, h: 6.5, d0: -14, d1: 9 };
const roomMesh = new Mesh(gl, roomGeo(ROOM.w, ROOM.h, ROOM.d0, ROOM.d1));
const vinylMesh = new Mesh(gl, plane(1));
const glowBatch = new QuadBatch(gl, 3500);
const decalBatch = new QuadBatch(gl, 128);
const rabbit = new Rabbit(gl);
const sound = new Sound();
const vinylInk = new LiquidLight(gl, quad, { simW: 96, simH: 96, dyeW: 320, dyeH: 320, scale: [3.5, 3.5] });
vinylInk.buoyancy = 0;
const skyInk = new LiquidLight(gl, quad, { simW: 256, simH: 80, dyeW: 1024, dyeH: 320, wrapX: true, scale: [14, 4] });
skyInk.inkLife = 4.5;
skyInk.buoyancy = 10;

const labelTex = makeLabel();

let RS = 1;           // render scale
let W = 1, Hh = 1;
let scene, bloomA, bloomB, bloomC, bloomD;
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, isTouch ? 1.6 : 2) * RS;
  W = Math.max(1, Math.round(innerWidth * dpr)); Hh = Math.max(1, Math.round(innerHeight * dpr));
  canvas.width = W; canvas.height = Hh;
  for (const t of [scene, bloomA, bloomB, bloomC, bloomD]) t && t.dispose();
  scene = new Target(gl, W, Hh, { float: true, depth: true });
  const bw = Math.max(1, W >> 2), bh = Math.max(1, Hh >> 2);
  bloomA = new Target(gl, bw, bh); bloomB = new Target(gl, bw, bh);
  bloomC = new Target(gl, Math.max(1, bw >> 1), Math.max(1, bh >> 1)); bloomD = new Target(gl, Math.max(1, bw >> 1), Math.max(1, bh >> 1));
}
resize();
addEventListener('resize', resize);

// ---- the label of the record ------------------------------------------------------------------------------
function makeLabel() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(256, 256, 20, 256, 256, 256);
  grd.addColorStop(0, '#f6eadb'); grd.addColorStop(1, '#e7d2bb');
  g.fillStyle = grd; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = 'rgba(120,80,60,0.35)'; g.lineWidth = 3;
  g.beginPath(); g.arc(256, 256, 236, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(256, 256, 222, 0, Math.PI * 2); g.stroke();
  // rabbit silhouette
  g.fillStyle = '#3a2440';
  const e = (x, y, rx, ry, r = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, r, 0, Math.PI * 2); g.fill(); };
  e(256, 300, 70, 46); e(206, 262, 34, 30); e(190, 205, 10, 44, -0.25); e(214, 200, 10, 46, 0.1); e(320, 296, 18, 18);
  g.fillStyle = '#f6eadb'; e(196, 258, 5, 6);
  g.fillStyle = '#3a2440';
  g.font = '700 46px "Avenir Next", "Helvetica Neue", Arial, sans-serif';
  g.textAlign = 'center';
  g.fillText('VINYL RABBIT', 256, 130);
  g.font = '500 22px "Avenir Next", "Helvetica Neue", Arial, sans-serif';
  g.fillText('33⅓  ·  SIDE A', 256, 410);
  g.font = '400 18px "Avenir Next", "Helvetica Neue", Arial, sans-serif';
  g.fillText('by Tomash', 256, 440);
  const t = texture(gl, 512, 512, { internal: gl.RGBA8, format: gl.RGBA, type: gl.UNSIGNED_BYTE, filter: gl.LINEAR, wrapS: gl.CLAMP_TO_EDGE, wrapT: gl.CLAMP_TO_EDGE });
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c);
  return t;
}

// ---- state ----------------------------------------------------------------------------------------------
const ORIGIN = [0, 1.0, 0];         // where the road begins: the record's centre once it lies flat
const st = {
  mode: 'idle',       // idle → loading → cutscene → play → results
  time: 0,
  modeTime: 0,
  progress: 0,
  shown: 0,           // smoothed progress
  spin: 0.5, angle: 0,
  dissolve: 0, inkAmt: 0.0, ring: 1, press: 0,
  vinylPos: [0, 1.85, 0], vinylRot: [0, 0, 0], vinylScale: 1, vinylFade: 1,
  roomFade: 1, roomDissolve: 0, world: 0,
  light: 0.35,
  rabbitOn: false, rabbitPos: [0, 0, -11], rabbitYaw: Math.PI, rabbitPitch: 0,
  reveal: 0,
  flash: 0, shake: 0, muffle: 0, pulse: 0, hue: 0,
  cam: { pos: [0, 1.75, 6.5], target: [0, 1.8, 0], fov: 50 },
  level: null, roadMesh: null, runner: null,
  playClock: 0,
};
const input = { dive: false, steer: 0, keys: new Set(), touchSteer: 0, tilt: 0, tiltOn: false };
let particles = [];
const streaks = [];
const pending = { analysis: null };

// ---- UI -----------------------------------------------------------------------------------------------
const ui = {
  prompt: $('prompt'), status: $('status'), hud: $('hud'), score: $('score'), combo: $('combo'), judge: $('judge'),
  meter: $('meter'), meterFill: $('meterFill'), progress: $('progressFill'), results: $('results'), file: $('file'),
  hint: $('hint'), skip: $('skip'), err: $('err'),
};
function showPrompt(on) { ui.prompt.classList.toggle('show', on); }
function setStatus(t) { ui.status.textContent = t; ui.status.classList.toggle('show', !!t); }
function judge(text, cls) {
  ui.judge.textContent = text;
  ui.judge.className = 'judge ' + cls;
  void ui.judge.offsetWidth;
  ui.judge.classList.add('pop');
}

// ---- loading a song ------------------------------------------------------------------------------------
function openPicker() {
  sound.ensure();
  requestTilt();
  ui.file.value = '';
  ui.file.click();
}
ui.file.addEventListener('change', () => { const f = ui.file.files && ui.file.files[0]; if (f) loadSong(f); });
addEventListener('dragover', (e) => { e.preventDefault(); if (st.mode === 'idle') st.press = 1; });
addEventListener('drop', (e) => {
  e.preventDefault();
  const f = e.dataTransfer.files && e.dataTransfer.files[0];
  if (f && st.mode === 'idle') { sound.ensure(); loadSong(f); }
});

async function loadSong(file) {
  setMode('loading');
  showPrompt(false);
  ui.err.textContent = '';
  st.songName = file.name.replace(/\.[^.]+$/, '');
  setStatus(st.songName);
  st.spinSound = sound.spinLoop();
  try {
    const buf = await file.arrayBuffer();
    st.progress = 0.08;
    await sound.decode(buf);
    st.progress = 0.25;
    const mono = sound.mono();
    const result = await new Promise((res, rej) => {
      const w = new Worker(new URL('./analysis-worker.js', import.meta.url));
      w.onmessage = (e) => {
        const m = e.data;
        if (m.type === 'progress') st.progress = 0.25 + 0.65 * m.p;
        else if (m.type === 'done') { w.terminate(); res(m.result); }
        else if (m.type === 'error') { w.terminate(); rej(new Error(m.message)); }
      };
      w.onerror = (e) => { w.terminate(); rej(e); };
      w.postMessage({ samples: mono, rate: sound.buffer.sampleRate }, [mono.buffer]);
    });
    st.progress = 0.92;
    await new Promise((r) => setTimeout(r, 30));
    const level = new Level(result);
    st.level = level;
    if (st.roadMesh) { /* the old one is garbage-collected with its buffers */ }
    const geo = roadGeo(level);
    for (let i = 0; i < geo.pos.length; i += 3) { geo.pos[i] += ORIGIN[0]; geo.pos[i + 1] += ORIGIN[1]; geo.pos[i + 2] += ORIGIN[2]; }
    st.roadMesh = new Mesh(gl, geo);
    st.roadCols = geo.cols; st.roadRows = geo.rows;
    st.progress = 1;
    pending.ready = true;
  } catch (err) {
    console.error(err);
    st.spinSound && st.spinSound.stop();
    ui.err.textContent = "That file couldn't be played — try an MP3, M4A, WAV or OGG song.";
    setStatus('');
    setMode('idle');
    showPrompt(true);
  }
}

function setMode(m) { st.mode = m; st.modeTime = 0; document.body.dataset.mode = m; }

// ---- input --------------------------------------------------------------------------------------------
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  input.keys.add(e.code);
  if (st.mode === 'play' && ['KeyE', 'Enter', 'ShiftLeft', 'ShiftRight'].includes(e.code)) tryNeedle();
  if (st.mode === 'cutscene' && (e.code === 'Space' || e.code === 'Enter')) skipCutscene();
  if (st.mode === 'idle' && (e.code === 'Space' || e.code === 'Enter')) openPicker();
  if (['Space', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowUp'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', (e) => input.keys.delete(e.code));
addEventListener('blur', () => { input.keys.clear(); input.dive = false; });

let mouseDown = false;
const touches = new Map();
canvas.addEventListener('click', (e) => {
  if (st.mode !== 'idle') return;
  // the record: a tap near the centre of the screen (a click, so the file picker may open)
  const r = canvas.getBoundingClientRect();
  const dx = (e.clientX - r.left) / r.width - 0.5, dy = (e.clientY - r.top) / r.height - 0.42;
  if (Math.hypot(dx * r.width, dy * r.height) < Math.min(r.width, r.height) * 0.45) { st.press = 1; openPicker(); }
});
canvas.addEventListener('pointerdown', (e) => {
  if (st.mode === 'idle') { st.press = 1; return; }
  if (st.mode === 'cutscene') { skipCutscene(); return; }
  if (st.mode !== 'play') return;
  if (e.pointerType === 'mouse') { mouseDown = true; return; }
  touches.set(e.pointerId, { x0: e.clientX, y0: e.clientY, x: e.clientX, t0: performance.now(), mode: 'pending', steer0: input.touchSteer });
  if (touches.size >= 2) tryNeedle();
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  const t = touches.get(e.pointerId);
  if (!t) return;
  t.x = e.clientX;
  const dx = t.x - t.x0;
  if (t.mode === 'pending' && Math.abs(dx) > 14 && performance.now() - t.t0 < 150) t.mode = 'steer';
  input.touchSteer = clamp(t.steer0 * 0 + dx / (innerWidth * 0.16), -1, 1);
});
const endTouch = (e) => { if (e.pointerType === 'mouse') mouseDown = false; touches.delete(e.pointerId); if (!touches.size) input.touchSteer = 0; };
canvas.addEventListener('pointerup', endTouch);
canvas.addEventListener('pointercancel', endTouch);
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
ui.meter.addEventListener('pointerdown', (e) => { e.stopPropagation(); tryNeedle(); });
ui.skip.addEventListener('click', () => skipCutscene());
$('again').addEventListener('click', () => restart());
$('newsong').addEventListener('click', () => backToRoom());

function requestTilt() {
  const DOE = window.DeviceOrientationEvent;
  if (!isTouch || !DOE) return;
  const on = () => {
    input.tiltOn = true;
    addEventListener('deviceorientation', (e) => {
      // steer by rolling the phone: gamma in portrait, beta in landscape
      const landscape = Math.abs(window.orientation || (screen.orientation && screen.orientation.angle) || 0) === 90;
      let v = landscape ? (e.beta || 0) * Math.sign(window.orientation || screen.orientation.angle || 90) : (e.gamma || 0);
      input.tilt = clamp(v / 22, -1, 1);
    });
  };
  if (typeof DOE.requestPermission === 'function') DOE.requestPermission().then((r) => r === 'granted' && on()).catch(() => {});
  else on();
}

function readInput() {
  const k = input.keys;
  let touchDive = false;
  for (const t of touches.values()) {
    if (t.mode === 'pending' && performance.now() - t.t0 >= 150) t.mode = 'dive';
    if (t.mode === 'dive') touchDive = true;
  }
  input.dive = mouseDown || touchDive || k.has('Space') || k.has('ArrowDown') || k.has('KeyS');
  let steer = (k.has('ArrowRight') || k.has('KeyD') ? 1 : 0) - (k.has('ArrowLeft') || k.has('KeyA') ? 1 : 0);
  if (touches.size) steer = input.touchSteer;
  else if (input.tiltOn && steer === 0) steer = Math.abs(input.tilt) > 0.08 ? input.tilt : 0;
  input.steer = steer;
}

function tryNeedle() {
  if (st.runner && st.runner.activateNeedle()) {
    sound.whoosh(1.4);
    st.flash = 0.6;
    for (let i = 0; i < 6; i++) skyInk.plume(skyU(rand() * 1.2 - 0.6), 0.25, paletteAt(rand()), 1.4, 0.006);
  }
}

// ---- helpers ---------------------------------------------------------------------------------------------
const rand = rng(12345);
function roadPoint(s, x = 0, up = 0) { const p = st.level.point(s, x, up); return [p[0] + ORIGIN[0], p[1] + ORIGIN[1], p[2] + ORIGIN[2]]; }
/// The sky texture's x for a direction relative to where the camera looks.
function skyU(relAz) {
  const f = sub(st.cam.target, st.cam.pos);
  const az = Math.atan2(f[0], -f[2]) + relAz;
  return az / (Math.PI * 2) + 0.5;
}

// ---- the cutscene ------------------------------------------------------------------------------------------
const CUT = { melt: 0, enterStart: 0.9, enterEnd: 3.5, turnEnd: 4.3, flipStart: 4.0, flipEnd: 5.3, jumpStart: 5.3, jumpEnd: 6.2, open: 6.35 };
const RABBIT_FLOOR = 0;
function updateCutscene(dt) {
  const T = st.modeTime;
  // spin to light: faster and faster, the vinyl melts into its own liquid
  st.spin = lerp(st.spin, 34, 1 - Math.exp(-dt * 1.4));
  st.inkAmt = Math.min(1.2, st.inkAmt + dt * 0.8);
  st.dissolve = easeInOut(clamp(T / 1.7, 0, 1));
  st.light = lerp(0.9, 2.2, smooth(0, 1.6, T));
  st.ring = Math.max(0, st.ring - dt * 3);
  // rabbit enters from the back of the room, hopping towards the camera
  if (T > CUT.enterStart) {
    st.rabbitOn = true;
    const u = clamp((T - CUT.enterStart) / (CUT.enterEnd - CUT.enterStart), 0, 1);
    const z = lerp(-11, 2.7, easeOut(u * 0.98 + 0.02 * u));
    const hops = 7;
    const hp = (u * hops) % 1;
    st.rabbitPos = [Math.sin(u * 3) * 0.3 * (1 - u), RABBIT_FLOOR + Math.sin(hp * Math.PI) * 0.45 * (1 - u * 0.4) * (u < 1 ? 1 : 0), z];
    st.rabbitYaw = Math.PI;
    rabbit.pose.run = u < 1 ? 1 : 0;
    rabbit.pose.phase = (u * hops + 0.5) % 1;
    rabbit.pose.air = 0;
    rabbit.pose.headPitch = 0;
  }
  // stops, turns round, looks up at the light
  if (T > CUT.enterEnd) {
    const u = clamp((T - CUT.enterEnd) / (CUT.turnEnd - CUT.enterEnd), 0, 1);
    st.rabbitYaw = lerp(Math.PI, 0, easeInOut(u));
    rabbit.pose.run = Math.max(0, rabbit.pose.run - dt * 4);
    rabbit.pose.headPitch = lerp(0, 0.55, easeInOut(clamp((T - CUT.enterEnd - 0.3) / 0.6, 0, 1)));
    rabbit.pose.earBack = lerp(0.2, -0.15, easeInOut(u));
  }
  // the cloud-record turns on its x axis to lie flat, and sinks to the rabbit
  if (T > CUT.flipStart) {
    const u = easeInOut(clamp((T - CUT.flipStart) / (CUT.flipEnd - CUT.flipStart), 0, 1));
    st.vinylRot = [-Math.PI / 2 * u, 0, 0];
    st.vinylPos = [0, lerp(1.85, ORIGIN[1], u), lerp(0, ORIGIN[2], u)];
    st.vinylScale = lerp(1, 1.25, u);
    st.dissolve = lerp(1, 0.82, u);         // a little body comes back: it must carry a rabbit
  }
  // the jump: crouch, leap up and onto the record, back to the camera
  if (T > CUT.jumpStart - 0.3 && T < CUT.jumpStart) rabbit.pose.crouch = easeOut((T - CUT.jumpStart + 0.3) / 0.3);
  if (T > CUT.jumpStart) {
    const u = clamp((T - CUT.jumpStart) / (CUT.jumpEnd - CUT.jumpStart), 0, 1);
    const a = [0, RABBIT_FLOOR, 2.7], b = [0, ORIGIN[1] + 0.02, 0.15];
    st.rabbitPos = [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + Math.sin(u * Math.PI) * 2.0, lerp(a[2], b[2], u)];
    rabbit.pose.crouch = Math.max(0, 1 - u * 6) + (u > 0.92 ? (u - 0.92) * 8 : 0);
    rabbit.pose.air = u < 0.95 ? 1 : 0;
    rabbit.pose.stretch = Math.sin(u * Math.PI);
    rabbit.pose.headPitch = lerp(0.55, -0.1, u);
    rabbit.pose.earBack = lerp(-0.15, 0.6, u);
  }
  // camera: from the front of the room, down behind the rabbit, then up behind it on the record
  const k1 = { pos: [0, 1.75, 6.5], target: [0, 1.8, 0], fov: 50 };
  const k2 = { pos: [0.3, 1.25, 6.4], target: [0, 1.25, -1], fov: 48 };
  const k3 = { pos: [0.5, 0.7, 5.6], target: [0, 1.75, 0], fov: 52 };
  const k4 = { pos: [0, 2.6, 5.4], target: [0, 1.1, -2.5], fov: 56 };
  let c;
  const blend = (A, B, u) => ({ pos: mix3(A.pos, B.pos, u), target: mix3(A.target, B.target, u), fov: lerp(A.fov, B.fov, u) });
  if (T < CUT.enterStart) c = k1;
  else if (T < CUT.enterEnd) c = blend(k1, k2, easeInOut((T - CUT.enterStart) / (CUT.enterEnd - CUT.enterStart)));
  else if (T < CUT.flipStart + 0.6) c = blend(k2, k3, easeInOut(clamp((T - CUT.enterEnd) / 1.0, 0, 1)));
  else c = blend(k3, k4, easeInOut(clamp((T - CUT.flipStart - 0.6) / 1.4, 0, 1)));
  st.cam.pos = c.pos; st.cam.target = c.target; st.cam.fov = c.fov;
  if (st.spinSound) st.spinSound.set(clamp(st.spin / 30, 0, 1));
  if (T > CUT.open) startPlay();
}

function skipCutscene() {
  if (st.mode !== 'cutscene') return;
  st.modeTime = CUT.open;
  st.vinylRot = [-Math.PI / 2, 0, 0]; st.vinylPos = ORIGIN.slice(); st.dissolve = 0.82; st.vinylScale = 1.25;
  st.rabbitOn = true; st.rabbitPos = [0, ORIGIN[1], 0.15]; st.rabbitYaw = 0;
  startPlay();
}

// ---- play -----------------------------------------------------------------------------------------------
function startPlay() {
  setMode('play');
  st.spinSound && st.spinSound.stop(0.8);
  st.spinSound = null;
  st.runner = new Runner(st.level);
  st.camPosS = null; st.camTgtS = null; st.lastSimT = null; st.rabbitPitchS = 0;
  const f0 = st.level.frame(0);
  st.rabbitFwd = f0.fwd; st.rabbitRight = f0.right;
  st.openT = 0;
  st.reveal = 0;
  st.kickIdx = 0; st.snareIdx = 0; st.dropIdx = 0;
  particles = [];
  sound.fadeIn();
  sound.play(0);
  st.playClock = 0;
  ui.hud.classList.add('show');
  ui.hint.classList.add('show');
  setTimeout(() => ui.hint.classList.remove('show'), 6500);
  setStatus('');
  // seed the dream with light
  for (let i = 0; i < 10; i++) skyInk.plume(skyU(rand() * 2 - 1), 0.15 + rand() * 0.4, paletteAt(rand()), 0.7, 0.006);
  for (const c of st.level.rings) c.hit = 0;
  for (const m of st.level.motes) m.got = false;
  for (const c of st.level.scratches) c.hit = false;
  rabbit.pose.crouch = 0; rabbit.pose.stretch = 0;
}

function restart() {
  ui.results.classList.remove('show');
  st.world = 1; st.roomFade = 0; st.vinylFade = 0;
  st.rabbitOn = true;
  startPlay();
  st.reveal = 1e9; st.openT = 10;
}

function backToRoom() {
  ui.results.classList.remove('show');
  ui.hud.classList.remove('show');
  sound.stop();
  Object.assign(st, {
    spin: 0.5, dissolve: 0, inkAmt: 0, ring: 1, vinylPos: [0, 1.85, 0], vinylRot: [0, 0, 0], vinylScale: 1, vinylFade: 1,
    roomFade: 1, roomDissolve: 0, world: 0, light: 0.35, rabbitOn: false, reveal: 0, runner: null,
    cam: { pos: [0, 1.75, 6.5], target: [0, 1.8, 0], fov: 50 },
  });
  vinylInk.fade(0);
  setMode('idle');
  showPrompt(true);
}

function updatePlay(dt) {
  const L = st.level, R = st.runner;
  st.openT += dt;
  const O = st.openT;
  // the opening: the record flies apart forward into the road, the room dissolves into the dream
  st.vinylScale = 1.25 + Math.pow(O, 2.2) * 40;
  st.vinylPos = [0, ORIGIN[1] - Math.min(1, O) * 0.4, -Math.pow(O, 1.6) * 60];
  st.vinylFade = clamp(1 - O / 1.1, 0, 1);
  st.reveal = Math.max(st.reveal, Math.pow(O, 1.4) * 700);
  st.roomDissolve = clamp(O / 1.3, 0, 1);
  st.roomFade = clamp(1 - (O - 1.0) / 0.6, 0, 1);
  st.world = smooth(0.0, 1.2, O);
  st.light = lerp(2.2, 0.0, smooth(0, 1.2, O));

  // time = the song as heard
  let t = sound.time;
  if (!sound.playing) t = st.playClock;
  st.playClock += dt;
  if (t < 0) t = 0;
  readInput();
  if (O < 0.25) { input.dive = false; }
  // physics in small steps
  let rem = dt, simT = st.lastSimT ?? t;
  const steps = Math.ceil(dt / (1 / 120));
  for (let i = 0; i < steps; i++) {
    const h = rem / (steps - i);
    simT = lerp(simT, t, 1 / (steps - i));
    R.step(h, input, simT);
    rem -= h;
  }
  st.lastSimT = t;
  st.songT = t;

  // events → feedback
  for (const e of R.events) handleEvent(e, t);
  R.events.length = 0;

  // music → sky: kicks raise plumes on the horizon, snares burst higher, drops flood it
  const on = L.a.onsets;
  while (st.kickIdx < on.kick.length && on.kick[st.kickIdx] < t) {
    const s = on.kick[st.kickIdx + 1];
    if (s > 0.25) skyInk.plume(skyU((rand() - 0.5) * 1.6), 0.13 + rand() * 0.08, paletteAt(st.hue + rand() * 0.4), 0.3 + 0.45 * s, 0.002 + 0.0025 * s);
    st.pulse = Math.max(st.pulse, s);
    st.kickIdx += 2;
  }
  while (st.snareIdx < on.snare.length && on.snare[st.snareIdx] < t) {
    const s = on.snare[st.snareIdx + 1];
    if (s > 0.45 && rand() < 0.6) skyInk.burst(skyU((rand() - 0.5) * 2.2), 0.35 + rand() * 0.3, paletteAt(st.hue + 0.5 + rand() * 0.3), 0.4 * s, 0.003);
    st.snareIdx += 2;
  }
  while (st.dropIdx < L.drops.length && L.drops[st.dropIdx] < t) {
    for (let i = 0; i < 9; i++) skyInk.plume(skyU((i / 8 - 0.5) * 2.4), 0.1, paletteAt(st.hue + i / 9), 1.8, 0.01);
    st.flash = 0.5; st.shake = Math.max(st.shake, 0.6);
    st.dropIdx++;
  }
  st.pulse = Math.max(0, st.pulse - dt * 4);
  const e = L.energyAt(Math.min(t, L.duration));
  st.hue += dt * (0.01 + 0.03 * e);
  st.energy = e;

  // the rabbit in the world
  const f = L.frame(R.s);
  const pos = roadPoint(R.s, R.x, 0);
  pos[1] = R.y + ORIGIN[1];
  const pitch = R.grounded ? Math.atan(f.slope) : Math.atan2(R.vy, R.vs);
  st.rabbitPitchS = damp(st.rabbitPitchS ?? 0, pitch, R.grounded ? 0.05 : 0.12, dt);
  st.rabbitPos = pos;
  st.rabbitFwd = f.fwd; st.rabbitRight = f.right;
  const sp = R.speed;
  const P = rabbit.pose;
  P.run = R.grounded ? 1 : damp(P.run, 0, 0.1, dt);
  P.phase = (P.phase + dt * (1.6 + sp * 0.07)) % 1;
  P.air = damp(P.air, R.grounded ? 0 : 1, 0.06, dt);
  P.stretch = clamp(1 - R.air * 0.6, 0.2, 1);
  P.earBack = damp(P.earBack, clamp(sp / 45, 0, 1), 0.2, dt);
  P.headPitch = damp(P.headPitch, R.grounded ? -0.05 : clamp(-st.rabbitPitchS * 0.5, -0.4, 0.3), 0.15, dt);
  P.headYaw = damp(P.headYaw, -R.vx * 0.03, 0.1, dt);
  P.squash = Math.max(0, P.squash - dt * 5);
  P.lean = input.dive ? 0.12 : 0;
  P.crouch = damp(P.crouch, input.dive && R.grounded ? 0.5 : 0, 0.05, dt);
  const needleOn = R.needle > 0;
  const liquidTarget = needleOn ? 1 : clamp(0.18 + 0.75 * smooth(0.75, 1.25, R.momentum), 0, 0.95);
  rabbit.liquid = damp(rabbit.liquid, Math.min(liquidTarget, 0.25 + O * 0.6), 0.25, dt);

  // smoke: the rabbit trails its own liquid light, more with momentum
  const rate = 10 + 70 * rabbit.liquid * clamp(sp / 35, 0.2, 1.5);
  st.smokeAcc = (st.smokeAcc || 0) + rate * dt;
  while (st.smokeAcc > 1) {
    st.smokeAcc -= 1;
    const back = scale(f.fwd, -0.4 - rand() * 0.4);
    const p0 = add(add(pos, back), [(rand() - 0.5) * 0.6, 0.35 + rand() * 0.5, (rand() - 0.5) * 0.6]);
    const v = add(scale(f.fwd, sp * (0.55 + rand() * 0.25)), [(rand() - 0.5) * 2, 0.5 + rand() * 1.5, (rand() - 0.5) * 2]);
    particles.push({ p: p0, v, life: 0, max: 0.5 + rand() * 0.7, size: 0.22 + rand() * 0.25, grow: 1.8, c: paletteAt(st.hue + rand() * 0.35), a: 0.1 * (0.25 + rabbit.liquid), kind: 0, drag: 2.5 });
  }

  // audio: momentum opens or muffles the song
  st.muffle = damp(st.muffle, clamp((0.85 - R.momentum) / 0.4, 0, 1), 0.3, dt);
  sound.setMomentum(needleOn ? 1.2 : R.momentum, 0);

  // camera: behind and above, looking down the road ahead
  const ahead = L.frame(R.s + 14 + sp * 0.25);
  const mom = clamp(R.momentum, 0, 1.4);
  const dist = 4.4 + 1.6 * mom + (needleOn ? 1.2 : 0);
  const hgt = 1.9 + 0.6 * (R.grounded ? 0 : 1) * Math.min(1, R.air);
  const camFwd = norm(add(scale(f.fwd, 1), scale(ahead.fwd, 0.6)));
  const lateral = R.x * 0.75;
  let cpos = add(roadPoint(R.s, lateral, 0), add(scale(camFwd, -dist), [0, hgt, 0]));
  cpos[1] = Math.max(cpos[1], R.y + ORIGIN[1] + 1.4, L.heightAt(Math.max(0, R.s - dist)) + ORIGIN[1] + 1.2);
  const tgt = add(roadPoint(R.s + 12 + sp * 0.2, lateral * 0.6, 0), [0, 0.6 + Math.min(2, (R.y - L.heightAt(R.s))) * 0.25, 0]);
  const blendIn = smooth(0, 1.4, O);
  const tau = 0.08;
  st.camPosS = st.camPosS ? mix3(st.camPosS, cpos, 1 - Math.exp(-dt / tau)) : cpos;
  st.camTgtS = st.camTgtS ? mix3(st.camTgtS, tgt, 1 - Math.exp(-dt / 0.06)) : tgt;
  st.cam.pos = mix3(st.cutCam.pos, st.camPosS, blendIn);
  st.cam.target = mix3(st.cutCam.target, st.camTgtS, blendIn);
  st.cam.fov = lerp(st.cutCam.fov, 60 + 18 * smooth(0.5, 1.4, mom) + (needleOn ? 6 : 0), blendIn);

  updateStreaks(dt, f, sp);
  updateHud(t);
  if (R.finished && st.mode === 'play') finish();
}

function handleEvent(e, t) {
  const R = st.runner;
  if (e.type === 'land') {
    const P = rabbit.pose;
    P.squash = clamp(e.impact / 25, 0.2, 1);
    if (e.grade === 'perfect') {
      judge('PERFECT', 'perfect'); sound.chime(Math.min(12, R.combo) * 1, 1);
      st.flash = 0.18; st.shake = Math.max(st.shake, 0.15);
      for (let i = 0; i < 3; i++) skyInk.plume(skyU((rand() - 0.5) * 1.2), 0.12, paletteAt(st.hue + rand() * 0.3), 1.1, 0.006);
      burstAt(st.rabbitPos, 26, 1.0, 1);
    } else if (e.grade === 'great') {
      judge('GREAT', 'great'); burstAt(st.rabbitPos, 12, 0.7, 0);
    } else if (e.grade === 'ok') {
      judge('OK', 'ok');
    } else if (e.grade === 'bad') {
      judge('OOF', 'bad'); st.shake = Math.max(st.shake, 0.5); sound.scratch(0.5);
    }
  } else if (e.type === 'mote') {
    const p = roadPoint(e.s, e.x, 1.2);
    burstAt(p, 5, 0.5, 1);
    sound.chime(-12 + Math.round(e.x / 4.6) * 5, 0.25);
  } else if (e.type === 'scratch') {
    sound.scratch(1); st.shake = Math.max(st.shake, 0.8); judge('SCRATCH', 'bad');
    const p = roadPoint(e.s, e.x, 0.3);
    for (let i = 0; i < 18; i++) particles.push({ p: p.slice(), v: [(rand() - 0.5) * 10, rand() * 6, (rand() - 0.5) * 10], life: 0, max: 0.5, size: 0.12, grow: 0.5, c: [1, 0.3, 0.35], a: 1, kind: 1, drag: 3 });
  } else if (e.type === 'shatter') {
    burstAt(roadPoint(e.s, e.x, 0.4), 16, 1, 1);
  } else if (e.type === 'needle') {
    judge('NEEDLE DROP', 'needle');
  }
}

function burstAt(p, n, strength, kind) {
  for (let i = 0; i < n; i++) {
    const a = rand() * Math.PI * 2, u = rand() * 2 - 1, sp = (3 + rand() * 7) * strength;
    const d = [Math.cos(a) * Math.sqrt(1 - u * u), Math.abs(u), Math.sin(a) * Math.sqrt(1 - u * u)];
    particles.push({ p: add(p, [0, 0.5, 0]), v: scale(d, sp), life: 0, max: 0.5 + rand() * 0.5, size: kind ? 0.18 : 0.3, grow: 0.6, c: paletteAt(st.hue + rand() * 0.5), a: 1, kind, drag: 2.2 });
  }
}

function updateStreaks(dt, f, sp) {
  // motes of light hanging in the air: they stream past, stretched by speed
  const cam = st.cam.pos;
  while (streaks.length < 140) streaks.push({ p: null });
  for (const k of streaks) {
    const rel = k.p ? sub(k.p, cam) : null;
    const fwdDist = rel ? rel[0] * f.fwd[0] + rel[2] * f.fwd[2] : -1;
    if (!k.p || fwdDist < -2 || len(rel) > 160) {
      const dd = 20 + rand() * 120;
      const side = (rand() - 0.5) * 2;
      const lateral = side * (12 + rand() * 50);
      const h = (rand() - 0.35) * 30;
      k.p = add(add(cam, scale(f.fwd, dd)), add(scale(f.right, lateral), [0, h, 0]));
      k.c = paletteAt(rand());
      k.w = 0.05 + rand() * 0.1;
    }
  }
}

function updateHud(t) {
  const R = st.runner, L = st.level;
  ui.score.textContent = Math.floor(R.score).toLocaleString();
  ui.combo.textContent = R.combo >= 2 ? `${R.combo}× combo` : '';
  ui.progress.style.transform = `scaleX(${clamp(t / L.duration, 0, 1)})`;
  ui.meterFill.style.setProperty('--fill', R.needle > 0 ? R.needle / 7.5 : R.meter);
  ui.meter.classList.toggle('ready', R.meter >= 1 && R.needle <= 0);
  ui.meter.classList.toggle('active', R.needle > 0);
}

function finish() {
  setMode('results');
  const R = st.runner;
  sound.fadeOut(2.5);
  const s = R.stats;
  const lands = s.perfect + s.great + s.ok + s.bad;
  $('rTitle').textContent = st.songName || 'Side A';
  $('rScore').textContent = Math.floor(R.score).toLocaleString();
  $('rPerfect').textContent = s.perfect;
  $('rGreat').textContent = s.great;
  $('rCombo').textContent = R.best;
  $('rMotes').textContent = `${s.motes}/${s.motesTotal}`;
  $('rSpeed').textContent = `${Math.round(s.topSpeed * 3.6)} km/h`;
  $('rAcc').textContent = lands ? `${Math.round(100 * (s.perfect + 0.6 * s.great + 0.25 * s.ok) / lands)}%` : '—';
  setTimeout(() => ui.results.classList.add('show'), 1200);
}

// ---- idle / loading ---------------------------------------------------------------------------------------
function updateRoom(dt) {
  if (st.mode === 'idle') {
    st.spin = damp(st.spin, 0.5, 0.8, dt);
    st.ring = damp(st.ring, 1, 0.3, dt);
    st.light = damp(st.light, 0.45, 0.5, dt);
    st.inkAmt = damp(st.inkAmt, 0.12, 1, dt);
  } else if (st.mode === 'loading') {
    st.shown = damp(st.shown, st.progress, 0.35, dt);
    const minT = clamp(st.modeTime / 2.8, 0, 1);       // at least a moment of spinning, even for a short song
    const p = Math.min(st.shown, minT);
    st.spin = lerp(0.5, 9, p * p);
    st.ring = damp(st.ring, 0, 0.4, dt);
    st.inkAmt = lerp(0.12, 1, p);
    st.light = lerp(0.45, 1.0, p);
    if (st.spinSound) st.spinSound.set(p * 0.6);
    setStatus(`${st.songName}  ·  ${Math.round(p * 100)}%`);
    if (pending.ready && p > 0.985) { pending.ready = false; setMode('cutscene'); setStatus(''); ui.skip.classList.add('show'); setTimeout(() => ui.skip.classList.remove('show'), 4000); }
  }
  st.press = Math.max(0, st.press - dt * 3);
  // the record's ink: spun by the record, fed with colour as it spins up
  const spinN = clamp(st.spin / 20, 0, 1);
  vinylInk.swirl = [0.5, 0.5, 40 + 900 * spinN, 0.48];
  st.inkAcc = (st.inkAcc || 0) + dt * (3 + 40 * Math.max(st.inkAmt - 0.1, 0));
  while (st.inkAcc > 1) {
    st.inkAcc -= 1;
    const a = rand() * Math.PI * 2, r = 0.12 + rand() * 0.28;
    vinylInk.ink(0.5 + Math.cos(a) * r, 0.5 + Math.sin(a) * r, paletteAt(st.time * 0.05 + rand() * 0.4), 0.16 + 0.42 * st.inkAmt, 0.0018 + 0.0035 * rand());
  }
  // gentle bob; the angle follows the spin
  st.angle += st.spin * dt;
  if (st.mode === 'idle' || st.mode === 'loading') {
    st.vinylPos = [0, 1.85 + Math.sin(st.time * 1.3) * 0.06, 0];
    st.vinylRot = [Math.sin(st.time * 0.7) * 0.04, Math.sin(st.time * 0.5) * 0.05, 0];
  }
}

// ---- frame ----------------------------------------------------------------------------------------------
let last = performance.now();
let perfAcc = 0, perfN = 0;
let lastErr = '';
function frame(now) {
  try { tick(now); } catch (err) {
    if (String(err) !== lastErr) { lastErr = String(err); console.error(err); }
  }
  requestAnimationFrame(frame);
}
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  st.time += dt; st.modeTime += dt;
  if (st.mode === 'idle' || st.mode === 'loading') updateRoom(dt);
  else if (st.mode === 'cutscene') { updateRoom(dt); updateCutscene(dt); st.cutCam = { pos: st.cam.pos.slice(), target: st.cam.target.slice(), fov: st.cam.fov }; }
  else if (st.mode === 'play') updatePlay(dt);
  else if (st.mode === 'results') { updatePlayIdle(dt); }
  st.flash = Math.max(0, st.flash - dt * 2.5);
  st.shake = Math.max(0, st.shake - dt * 2.2);

  // simulate the liquids that are on screen
  if (st.mode !== 'play' && st.mode !== 'results' || st.vinylFade > 0) vinylInk.step(dt, clamp(st.spin / 30, 0, 1));
  if (st.world > 0 || st.mode === 'cutscene') skyInk.step(dt, st.energy ?? 0.4);

  render(dt);
  // adaptive quality: keep phones smooth
  perfAcc += dt; perfN++;
  if (perfAcc > 2.5) {
    const avg = perfAcc / perfN;
    if (avg > 1 / 42 && RS > 0.55) { RS = Math.max(0.55, RS - 0.15); resize(); }
    else if (avg < 1 / 58 && RS < 1) { RS = Math.min(1, RS + 0.05); resize(); }
    perfAcc = 0; perfN = 0;
  }
}

function updatePlayIdle(dt) {
  // after the song: the rabbit keeps running a little, the dream keeps moving
  const R = st.runner;
  if (R && st.level) {
    R.step(dt, { dive: false, steer: 0 }, st.level.duration + 1 + st.modeTime);
    R.events.length = 0;
    const pos = roadPoint(R.s, R.x, 0); pos[1] = R.y + ORIGIN[1];
    st.rabbitPos = pos;
  }
}

// ---- rendering --------------------------------------------------------------------------------------------
function render(dt) {
  const aspect = W / Hh;
  // shake
  const sh = st.shake * st.shake * 0.25;
  const jitter = [(rand() - 0.5) * sh, (rand() - 0.5) * sh, (rand() - 0.5) * sh];
  const camPos = add(st.cam.pos, jitter);
  const fovY = (st.cam.fov * Math.PI / 180) * (aspect < 0.8 ? 1.25 : 1);   // phones in portrait see wider
  const proj = perspective(fovY, aspect, 0.1, 1600);
  const view = lookAt(camPos, st.cam.target);
  const vp = mul(proj, view);
  const inv = invert(vp);
  const camR = [view[0], view[4], view[8]], camU = [view[1], view[5], view[9]];

  scene.bind();
  gl.clearColor(0, 0, 0, 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.disable(gl.CULL_FACE);

  const time = st.time;
  const skyCommon = (p) => p.set('uSky', skyInk.texture).set('uSkyTexel', skyInk.texel).set('uTime', time).set('uEnergy', st.energy ?? 0.4)
    .set('uWorld', st.world).set('uHueShift', st.hue);

  // sky
  if (st.world > 0.001) {
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.disable(gl.BLEND);
    skyCommon(P.sky.use()).set('uInvVP', inv).set('uCam', camPos);
    quad.draw();
    gl.depthMask(true);
  }

  // room
  const lightCol = mix3([1.0, 0.66, 0.5], paletteAt(time * 0.04), clamp(st.inkAmt, 0, 1) * 0.7);
  const lightPos = add(st.vinylPos, [0, 0, 0.6]);
  if (st.roomFade > 0.001) {
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    P.room.use().set('uVP', vp).set('uLightPos', lightPos).set('uLightCol', lightCol).set('uLightPow', st.light * 3.2)
      .set('uFade', st.roomFade).set('uCam', camPos).set('uTime', time).set('uDissolve', st.roomDissolve);
    roomMesh.draw();
  }

  // road
  if (st.roadMesh && st.world > 0.001 && (st.mode === 'play' || st.mode === 'results')) {
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    const R = st.runner;
    const s0 = clamp(Math.floor((R ? R.s : 0) - 40), 0, st.roadRows - 2);
    const s1 = clamp(Math.floor((R ? R.s : 0) + 950), s0 + 1, st.roadRows - 1);
    skyCommon(P.road.use()).set('uVP', vp).set('uCam', camPos).set('uS', R ? R.s : 0).set('uReveal', st.reveal)
      .set('uPulse', st.pulse).set('uFar', 900).set('uLiquid', rabbit.liquid).set('uDebug', DEBUG);
    const per = (st.roadCols - 1) * 6;
    st.roadMesh.draw(s0 * per, (s1 - s0) * per);
    gl.disable(gl.BLEND);
    drawDecals(vp);
  }

  // rabbit
  if (st.rabbitOn) {
    let world;
    if (st.mode === 'play' || st.mode === 'results') {
      const fwd = st.rabbitFwd, right = st.rabbitRight;
      const pt = st.rabbitPitchS || 0;
      const f3 = norm([fwd[0] * Math.cos(pt), Math.sin(pt), fwd[2] * Math.cos(pt)]);
      const up = norm(cross(right, f3));
      world = mul(basis(right, up, scale(f3, -1), st.rabbitPos), trs([0, 0, 0], [0, 0, 0], [1.35, 1.35, 1.35]));
      // a little roll into steering
      world = mul(world, trs([0, 0, 0], [0, 0, -(st.runner?.vx || 0) * 0.02], [1, 1, 1]));
    } else {
      world = trs(st.rabbitPos, [0, st.rabbitYaw, 0], [1, 1, 1]);
    }
    const rim = mix3([0.8, 0.7, 1.0], paletteAt(st.hue), 0.6);
    const inRoom = st.mode === 'play' ? 1 - st.world : (st.mode === 'results' ? 0 : 1);
    rabbit.draw(world, vp, camPos, { time, world: st.world, rim: scale(rim, inRoom ? 0.35 + 0.4 * st.dissolve : 0.8), lightPos, lightCol: scale(lightCol, st.light), room: inRoom });
  }

  // the record (and its cloud)
  if (st.vinylFade > 0.001 && st.mode !== 'results') {
    gl.enable(gl.DEPTH_TEST); gl.depthMask(false);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const R = 1.15 * st.vinylScale;
    const M = trs(st.vinylPos, st.vinylRot, [R * 1.6, R * 1.6, 1]);
    P.vinyl.use().set('uVP', vp).set('uM', M).set('uInk', vinylInk.texture).set('uInkTexel', vinylInk.texel).set('uLabel', labelTex)
      .set('uAngle', st.angle).set('uSpin', clamp(st.spin / 12, 0, 1)).set('uDissolve', st.dissolve).set('uInkAmt', st.inkAmt)
      .set('uRing', st.ring).set('uTime', time).set('uCam', camPos).set('uFade', st.vinylFade).set('uPress', st.press);
    vinylMesh.draw();
    gl.depthMask(true);
  }

  // additive light
  drawGlow(dt, vp, camR, camU, camPos);

  // post
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
  bloomA.bind(); P.bright.use().set('uSrc', scene.tex).set('uTexel', [1 / W, 1 / Hh]); quad.draw();
  for (let i = 0; i < 2; i++) {
    bloomB.bind(); P.blur.use().set('uSrc', bloomA.tex).set('uDir', [1 / bloomA.w, 0]); quad.draw();
    bloomA.bind(); P.blur.use().set('uSrc', bloomB.tex).set('uDir', [0, 1 / bloomA.h]); quad.draw();
  }
  bloomC.bind(); P.blur.use().set('uSrc', bloomA.tex).set('uDir', [1 / bloomC.w, 0]); quad.draw();
  bloomD.bind(); P.blur.use().set('uSrc', bloomC.tex).set('uDir', [0, 1 / bloomC.h]); quad.draw();
  bloomC.bind(); P.blur.use().set('uSrc', bloomD.tex).set('uDir', [2 / bloomC.w, 0]); quad.draw();
  bloomD.bind(); P.blur.use().set('uSrc', bloomC.tex).set('uDir', [0, 2 / bloomC.h]); quad.draw();
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, W, Hh);
  P.compose.use().set('uScene', scene.tex).set('uBloom', bloomA.tex).set('uBloom2', bloomD.tex).set('uTime', time)
    .set('uFlash', st.flash * st.flash).set('uMuffle', st.muffle).set('uExposure', 1.0);
  quad.draw();
}

function drawDecals(vp) {
  const L = st.level, R = st.runner;
  if (!R) return;
  decalBatch.begin();
  for (let i = R.scratchIdx; i < L.scratches.length; i++) {
    const c = L.scratches[i];
    if (c.s > R.s + 500) break;
    if (c.s < R.s - 10) continue;
    if (c.s > st.reveal) continue;
    const a = c.hit ? 0.35 : 1;
    const p = (ds, dx) => roadPoint(c.s + ds, c.x + dx, 0.06);
    decalBatch.quad(p(-1.3, -2.0), p(-1.3, 2.0), p(1.3, 2.0), p(1.3, -2.0), [0, 0, 0, a * 0.92], [0, (c.s * 0.37) % 1, 1, 0]);
  }
  if (!decalBatch.n) return;
  gl.enable(gl.DEPTH_TEST); gl.depthMask(false);
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  P.decal.use().set('uVP', vp);
  decalBatch.draw();
  gl.depthMask(true); gl.disable(gl.BLEND);
}

function drawGlow(dt, vp, camR, camU, camPos) {
  glowBatch.begin();
  // particles
  const keep = [];
  for (const p of particles) {
    p.life += dt;
    if (p.life > p.max) continue;
    const k = Math.exp(-dt * p.drag);
    p.v = scale(p.v, k);
    p.p = add(p.p, scale(p.v, dt));
    const u = p.life / p.max;
    const size = p.size * (1 + p.grow * u);
    const a = p.a * (1 - u) * smooth(0, 0.1, u);
    glowBatch.sprite(p.p, size, size, camR, camU, [p.c[0], p.c[1], p.c[2], a], [p.kind, 0, 0, 0]);
    keep.push(p);
  }
  particles = keep.length > 2500 ? keep.slice(-2500) : keep;

  if ((st.mode === 'play' || st.mode === 'results') && st.level && st.runner) {
    const L = st.level, R = st.runner, t = st.songT ?? 0;
    const sp = R.speed;
    // streaks of light rushing past
    const f = L.frame(R.s);
    const stretch = 0.6 + sp * 0.09;
    for (const k of streaks) {
      if (!k.p) continue;
      const a = 0.5 * st.world * smooth(10, 30, sp);
      if (a < 0.01) continue;
      const tail = scale(f.fwd, stretch * 2);
      const view = norm(sub(k.p, camPos));
      const side = scale(norm(cross(tail, view)), k.w);
      const p0 = k.p, p1 = add(k.p, tail);
      glowBatch.quad(sub(p0, side), add(p0, side), add(p1, side), sub(p1, side), [k.c[0], k.c[1], k.c[2], a], [3, 0, 0, 0]);
    }
    // landing rings: bands of light across the road where the beat sits on the downslope
    for (let i = R.ringIdx; i < L.rings.length; i++) {
      const c = L.rings[i];
      if (c.s > R.s + 420) break;
      if (c.s < R.s - 20 || c.s > st.reveal) continue;
      const near = Math.exp(-Math.pow((c.t - t) / 0.35, 2));
      const hit = c.hit > 0 ? c.hit : 0;
      const col = c.hit > 1.8 ? [1, 0.95, 1] : c.hit < 0 ? [0.5, 0.2, 0.3] : paletteAt(st.hue + i * 0.07);
      const a = (0.28 + 0.9 * near + 0.8 * hit * near) * st.world;
      const w = ROAD_HALF * 1.0;
      const q = (ds, dx) => roadPoint(c.s + ds, dx, 0.1);
      const thick = 1.0 + near * 0.8 + hit * 0.8;
      glowBatch.quad(q(-thick, -w), q(-thick, w), q(thick, w), q(thick, -w), [col[0], col[1], col[2], a], [2, 0, 0, 0]);
    }
    // motes
    for (let i = R.moteIdx; i < L.motes.length; i++) {
      const m = L.motes[i];
      if (m.s > R.s + 380) break;
      if (m.got || m.s > st.reveal) continue;
      const arc = L.arcAt(m.s);
      const ground = L.heightAt(m.s);
      const h = arc !== null ? Math.max(ground + 0.8, arc + 0.6) - ground : 1.2;
      const p = roadPoint(m.s, m.x, h);
      const tw = 0.5 + 0.5 * Math.cos((t - m.t) * 9);
      const near = Math.exp(-Math.pow((m.t - t) / 0.2, 2));
      const c = paletteAt(st.hue + m.x * 0.03 + 0.1);
      const sz = 0.45 + 0.25 * tw + near * 0.4;
      glowBatch.sprite(p, sz, sz, camR, camU, [c[0] * 0.6 + 0.4, c[1] * 0.6 + 0.4, c[2] * 0.6 + 0.4, 0.9 * st.world], [1, 0, 0, 0]);
      glowBatch.sprite(p, sz * 2.6, sz * 2.6, camR, camU, [c[0], c[1], c[2], 0.25 * st.world], [0, 0, 0, 0]);
    }
    // the needle: the song's own place on the road, a light running ahead when you fall behind
    const ns = L.needleAt(t);
    if (ns > R.s + 3 && ns < R.s + 200) {
      const p = roadPoint(ns, 0, 0.9 + 0.2 * Math.sin(st.time * 6));
      const a = smooth(3, 12, ns - R.s) * st.world;
      glowBatch.sprite(p, 0.7, 0.7, camR, camU, [1, 0.95, 1, a], [1, 0, 0, 0]);
      glowBatch.sprite(p, 2.4, 2.4, camR, camU, [0.7, 0.6, 1, 0.35 * a], [0, 0, 0, 0]);
      const back = roadPoint(ns - 6, 0, 0.9);
      const view = norm(sub(p, camPos));
      const side = scale(norm(cross(sub(p, back), view)), 0.18);
      glowBatch.quad(sub(back, side), add(back, side), add(p, side), sub(p, side), [0.8, 0.75, 1, 0.5 * a], [3, 0, 0, 0]);
    }
  }
  // the room: dust in the record's light
  if (st.roomFade > 0.01) {
    const lc = mix3([1.0, 0.75, 0.6], paletteAt(st.time * 0.04), clamp(st.inkAmt, 0, 1) * 0.6);
    for (let i = 0; i < 60; i++) {
      const sx = Math.sin(i * 12.9898) * 43758.5453, sy = Math.sin(i * 78.233) * 12345.678;
      const fx = sx - Math.floor(sx), fy = sy - Math.floor(sy);
      const p = [(fx - 0.5) * 7, ((fy + st.time * 0.01 * (0.5 + fx)) % 1) * 4.2 + 0.2, (Math.sin(i * 3.1) * 0.5) * 6 + 1];
      const d = len(sub(p, st.vinylPos));
      const a = 0.5 * st.light * st.roomFade / (1 + d * d * 0.5);
      glowBatch.sprite(p, 0.025, 0.025, camR, camU, [lc[0], lc[1], lc[2], a], [0, 0, 0, 0]);
    }
  }
  if (!glowBatch.n) return;
  gl.enable(gl.DEPTH_TEST); gl.depthMask(false);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  P.glow.use().set('uVP', vp);
  glowBatch.draw();
  gl.depthMask(true); gl.disable(gl.BLEND);
}

// ---- go ----------------------------------------------------------------------------------------------
document.addEventListener('visibilitychange', () => {
  if (!sound.ctx) return;
  if (document.hidden) sound.ctx.suspend(); else sound.ctx.resume();
});
setMode('idle');
showPrompt(true);
st.cutCam = { pos: st.cam.pos.slice(), target: st.cam.target.slice(), fov: st.cam.fov };
requestAnimationFrame(frame);
// for testing from the console
window.__vr = { st, sound, loadSong };
