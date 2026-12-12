// Vinyl Rabbit — the liquid light, on the GPU.
// The same idea as Docktave's InkFluid (Jos Stam's stable fluids carrying coloured ink, kept moving by a slowly
// changing curl-noise swirl that grows with the music; beats stir it, they don't paint on it), moved from a
// 160×14 CPU grid to fragment shaders so it can fill a sky, a record and a rabbit.

import { Program, Swap, QUAD_VS } from './gl.js';

const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 vUv;
out vec4 o;
`;

const NOISE = `
float h3(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vnoise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z);
}`;

const ADVECT = HEAD + `
uniform sampler2D uVel; uniform sampler2D uSrc;
uniform vec2 uVelTexel; uniform float uDt; uniform float uKeep;
void main() {
  vec2 v = texture(uVel, vUv).xy;
  vec2 c = vUv - uDt * v * uVelTexel;
  o = texture(uSrc, c) * uKeep;
}`;

const FORCE = HEAD + NOISE + `
uniform sampler2D uVel; uniform sampler2D uDye;
uniform vec2 uTexel; uniform float uDt; uniform float uTime; uniform float uStrength; uniform float uBuoy;
uniform vec2 uScale;           // noise scale per axis
uniform vec4 uSwirl;           // centre xy, angular strength, radius
uniform vec2 uWind;
void main() {
  vec2 v = texture(uVel, vUv).xy;
  vec2 g = vUv * uScale;
  float e = 0.35;
  float tz = uTime;
  float dpdy = vnoise(vec3(g.x, g.y + e, tz)) - vnoise(vec3(g.x, g.y - e, tz));
  float dpdx = vnoise(vec3(g.x + e, g.y, tz)) - vnoise(vec3(g.x - e, g.y, tz));
  vec3 ink = texture(uDye, vUv).rgb;
  float inkHere = (ink.r + ink.g + ink.b) * 0.33;
  vec2 f = vec2(dpdy * uStrength * 0.6, -dpdx * uStrength * 0.6 + uBuoy * inkHere) + uWind;
  if (uSwirl.w > 0.0) {
    vec2 d = vUv - uSwirl.xy;
    float r = length(d);
    float w = smoothstep(uSwirl.w, uSwirl.w * 0.2, r);
    f += vec2(-d.y, d.x) / max(r, 0.02) * uSwirl.z * w;
  }
  o = vec4(v + f * uDt, 0.0, 1.0);
}`;

const SPLAT = HEAD + `
uniform sampler2D uSrc; uniform vec2 uPoint; uniform vec3 uValue; uniform float uRadius; uniform float uAspect; uniform float uWrap;
void main() {
  vec2 d = vUv - uPoint;
  if (uWrap > 0.5) d.x = d.x - floor(d.x + 0.5);
  d.x *= uAspect;
  vec3 base = texture(uSrc, vUv).xyz;
  o = vec4(base + exp(-dot(d, d) / uRadius) * uValue, 1.0);
}`;

const CURL = HEAD + `
uniform sampler2D uVel; uniform vec2 uTexel;
void main() {
  float L = texture(uVel, vUv - vec2(uTexel.x, 0.0)).y, R = texture(uVel, vUv + vec2(uTexel.x, 0.0)).y;
  float B = texture(uVel, vUv - vec2(0.0, uTexel.y)).x, T = texture(uVel, vUv + vec2(0.0, uTexel.y)).x;
  o = vec4(0.5 * (R - L - T + B), 0.0, 0.0, 1.0);
}`;

const VORT = HEAD + `
uniform sampler2D uVel; uniform sampler2D uCurl; uniform vec2 uTexel; uniform float uEps; uniform float uDt;
void main() {
  float L = texture(uCurl, vUv - vec2(uTexel.x, 0.0)).x, R = texture(uCurl, vUv + vec2(uTexel.x, 0.0)).x;
  float B = texture(uCurl, vUv - vec2(0.0, uTexel.y)).x, T = texture(uCurl, vUv + vec2(0.0, uTexel.y)).x;
  float C = texture(uCurl, vUv).x;
  vec2 f = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
  f /= length(f) + 1e-4;
  f *= uEps * C; f.y *= -1.0;
  o = vec4(texture(uVel, vUv).xy + f * uDt, 0.0, 1.0);
}`;

const DIV = HEAD + `
uniform sampler2D uVel; uniform vec2 uTexel;
void main() {
  float L = texture(uVel, vUv - vec2(uTexel.x, 0.0)).x, R = texture(uVel, vUv + vec2(uTexel.x, 0.0)).x;
  float B = texture(uVel, vUv - vec2(0.0, uTexel.y)).y, T = texture(uVel, vUv + vec2(0.0, uTexel.y)).y;
  o = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0);
}`;

const PRESSURE = HEAD + `
uniform sampler2D uP; uniform sampler2D uDiv; uniform vec2 uTexel;
void main() {
  float L = texture(uP, vUv - vec2(uTexel.x, 0.0)).x, R = texture(uP, vUv + vec2(uTexel.x, 0.0)).x;
  float B = texture(uP, vUv - vec2(0.0, uTexel.y)).x, T = texture(uP, vUv + vec2(0.0, uTexel.y)).x;
  o = vec4((L + R + B + T - texture(uDiv, vUv).x) * 0.25, 0.0, 0.0, 1.0);
}`;

const GRAD = HEAD + `
uniform sampler2D uP; uniform sampler2D uVel; uniform vec2 uTexel; uniform float uDamp;
void main() {
  float L = texture(uP, vUv - vec2(uTexel.x, 0.0)).x, R = texture(uP, vUv + vec2(uTexel.x, 0.0)).x;
  float B = texture(uP, vUv - vec2(0.0, uTexel.y)).x, T = texture(uP, vUv + vec2(0.0, uTexel.y)).x;
  vec2 v = texture(uVel, vUv).xy - 0.5 * vec2(R - L, T - B);
  o = vec4(v * uDamp, 0.0, 1.0);
}`;

const CLEAR = HEAD + `uniform sampler2D uSrc; uniform float uKeep; void main() { o = texture(uSrc, vUv) * uKeep; }`;

/// GLSL for drawing the ink as light — Docktave's look: tone(k) = 1 - exp(-1.7k), a glow around dense ink,
/// glints on its surface, alpha = brightness (so it is light on darkness, not paint).
export const LIQUID_GLSL = `
vec3 llTone(vec3 k) { return 1.0 - exp(-k * 1.7); }
float llLuma(vec3 c) { return max(c.r, max(c.g, c.b)); }
vec4 liquidLight(sampler2D ink, vec2 g, vec2 ex) {
  vec3 col = llTone(texture(ink, g).rgb);
  vec3 glow = (llTone(texture(ink, g + vec2(4.0 * ex.x, 0.0)).rgb) + llTone(texture(ink, g - vec2(4.0 * ex.x, 0.0)).rgb)
             + llTone(texture(ink, g + vec2(0.0, 4.0 * ex.y)).rgb) + llTone(texture(ink, g - vec2(0.0, 4.0 * ex.y)).rgb)) * 0.25;
  float gx = llLuma(llTone(texture(ink, g + vec2(ex.x, 0.0)).rgb)) - llLuma(llTone(texture(ink, g - vec2(ex.x, 0.0)).rgb));
  float gy = llLuma(llTone(texture(ink, g + vec2(0.0, ex.y)).rgb)) - llLuma(llTone(texture(ink, g - vec2(0.0, ex.y)).rgb));
  vec3 n = normalize(vec3(-gx * 4.0, -gy * 4.0, 1.0));
  vec3 L = normalize(vec3(-0.35, 0.65, 0.68));
  float glint = pow(max(0.0, dot(reflect(-L, n), vec3(0.0, 0.0, 1.0))), 26.0) * (0.35 + llLuma(col));
  vec3 rgb = col * 0.85 + glow * 0.3 + vec3(1.0) * glint * 0.32;
  return vec4(rgb, clamp(llLuma(rgb), 0.0, 1.0));
}`;

export class LiquidLight {
  constructor(gl, quad, { simW, simH, dyeW, dyeH, wrapX = false, scale = [3, 3] }) {
    this.gl = gl; this.quad = quad;
    const wrapS = wrapX ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    const opt = { float: true, wrapS, wrapT: gl.CLAMP_TO_EDGE };
    this.vel = new Swap(gl, simW, simH, opt);
    this.dye = new Swap(gl, dyeW, dyeH, opt);
    this.prs = new Swap(gl, simW, simH, opt);
    this.div = new Swap(gl, simW, simH, opt);
    this.curl = new Swap(gl, simW, simH, opt);
    this.simTexel = [1 / simW, 1 / simH];
    this.dyeTexel = [1 / dyeW, 1 / dyeH];
    this.aspect = (dyeW / dyeH);
    this.wrap = wrapX ? 1 : 0;
    this.time = 0;
    this.scale = scale;
    this.inkLife = 3.2;
    this.buoyancy = 14;
    this.swirl = [0.5, 0.5, 0, 0];
    this.wind = [0, 0];
    this.p = {
      advect: new Program(gl, QUAD_VS, ADVECT, 'advect'), force: new Program(gl, QUAD_VS, FORCE, 'force'),
      splat: new Program(gl, QUAD_VS, SPLAT, 'splat'), curl: new Program(gl, QUAD_VS, CURL, 'curl'),
      vort: new Program(gl, QUAD_VS, VORT, 'vort'), div: new Program(gl, QUAD_VS, DIV, 'div'),
      pressure: new Program(gl, QUAD_VS, PRESSURE, 'pressure'), grad: new Program(gl, QUAD_VS, GRAD, 'grad'),
      clear: new Program(gl, QUAD_VS, CLEAR, 'clear'),
    };
  }
  get texture() { return this.dye.read.tex; }
  get texel() { return this.dyeTexel; }

  pass(prog, target) { target.bind(); this.quad.draw(); }

  step(rawDt, energy = 0.3) {
    const gl = this.gl, P = this.p, dt = Math.min(rawDt, 1 / 30);
    this.time += dt;
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    // forces: the never-still swirl, buoyancy of the ink, the record's spin
    P.force.use().set('uVel', this.vel.read.tex).set('uDye', this.dye.read.tex).set('uTexel', this.simTexel)
      .set('uDt', dt).set('uTime', this.time * (0.12 + 0.35 * energy)).set('uStrength', 18 + 90 * energy)
      .set('uBuoy', this.buoyancy).set('uScale', this.scale).set('uSwirl', this.swirl).set('uWind', this.wind);
    this.pass(P.force, this.vel.write); this.vel.swap();
    // vorticity confinement
    P.curl.use().set('uVel', this.vel.read.tex).set('uTexel', this.simTexel);
    this.pass(P.curl, this.curl.write); this.curl.swap();
    P.vort.use().set('uVel', this.vel.read.tex).set('uCurl', this.curl.read.tex).set('uTexel', this.simTexel).set('uEps', 1.6).set('uDt', dt);
    this.pass(P.vort, this.vel.write); this.vel.swap();
    // projection
    P.div.use().set('uVel', this.vel.read.tex).set('uTexel', this.simTexel);
    this.pass(P.div, this.div.write); this.div.swap();
    P.clear.use().set('uSrc', this.prs.read.tex).set('uKeep', 0.8);
    this.pass(P.clear, this.prs.write); this.prs.swap();
    P.pressure.use().set('uDiv', this.div.read.tex).set('uTexel', this.simTexel);
    for (let i = 0; i < 16; i++) { P.pressure.set('uP', this.prs.read.tex); this.pass(P.pressure, this.prs.write); this.prs.swap(); }
    P.grad.use().set('uP', this.prs.read.tex).set('uVel', this.vel.read.tex).set('uTexel', this.simTexel).set('uDamp', Math.exp(-dt * 1.3));
    this.pass(P.grad, this.vel.write); this.vel.swap();
    // advection
    P.advect.use().set('uVel', this.vel.read.tex).set('uSrc', this.vel.read.tex).set('uVelTexel', this.simTexel).set('uDt', dt).set('uKeep', 1);
    this.pass(P.advect, this.vel.write); this.vel.swap();
    P.advect.use().set('uVel', this.vel.read.tex).set('uSrc', this.dye.read.tex).set('uVelTexel', this.simTexel).set('uDt', dt).set('uKeep', Math.exp(-dt / this.inkLife));
    this.pass(P.advect, this.dye.write); this.dye.swap();
  }

  /// Push the liquid at (x, y) in 0..1 with velocity (vx, vy) in cells/s.
  push(x, y, vx, vy, radius = 0.004) {
    const P = this.p.splat.use();
    P.set('uSrc', this.vel.read.tex).set('uPoint', [x, y]).set('uValue', [vx, vy, 0]).set('uRadius', radius).set('uAspect', this.aspect).set('uWrap', this.wrap);
    this.pass(P, this.vel.write); this.vel.swap();
  }
  /// Add coloured ink.
  ink(x, y, color, amount = 1, radius = 0.003) {
    const P = this.p.splat.use();
    P.set('uSrc', this.dye.read.tex).set('uPoint', [x, y]).set('uValue', [color[0] * amount, color[1] * amount, color[2] * amount])
      .set('uRadius', radius).set('uAspect', this.aspect).set('uWrap', this.wrap);
    this.pass(P, this.dye.write); this.dye.swap();
  }
  /// A plume: ink plus an upward push (Docktave's beat plumes).
  plume(x, y, color, strength = 1, radius = 0.004) {
    this.ink(x, y, color, 0.9 * strength, radius);
    this.push(x, y, (Math.random() - 0.5) * 30 * strength, 60 * strength, radius * 1.6);
  }
  burst(x, y, color, strength = 1, radius = 0.006) {
    this.ink(x, y, color, 0.7 * strength, radius);
    const n = 5;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random();
      this.push(x + Math.cos(a) * 0.01, y + Math.sin(a) * 0.02, Math.cos(a) * 70 * strength, Math.sin(a) * 70 * strength, radius * 0.6);
    }
  }
  fade(keep) {
    const P = this.p.clear.use().set('uSrc', this.dye.read.tex).set('uKeep', keep);
    this.gl.disable(this.gl.BLEND);
    this.pass(P, this.dye.write); this.dye.swap();
  }
}
