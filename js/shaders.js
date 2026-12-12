// Vinyl Rabbit — shaders.
import { LIQUID_GLSL } from './fluid.js';

const H = `#version 300 es
precision highp float;
precision highp sampler2D;
`;

const NOISE = `
float hash13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vnoise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash13(i), hash13(i + vec3(1,0,0)), f.x), mix(hash13(i + vec3(0,1,0)), hash13(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash13(i + vec3(0,0,1)), hash13(i + vec3(1,0,1)), f.x), mix(hash13(i + vec3(0,1,1)), hash13(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
vec3 pal(float h) {
  h = fract(h) * 5.0;
  vec3 c0 = vec3(0.33, 0.56, 1.00), c1 = vec3(0.64, 0.46, 1.00), c2 = vec3(1.00, 0.48, 0.72), c3 = vec3(1.00, 0.68, 0.42), c4 = vec3(0.40, 0.84, 1.00);
  float f = fract(h);
  if (h < 1.0) return mix(c0, c1, f); if (h < 2.0) return mix(c1, c2, f); if (h < 3.0) return mix(c2, c3, f); if (h < 4.0) return mix(c3, c4, f); return mix(c4, c0, f);
}`;

/// The dream sky: deep indigo, banks of cloud in the palette, and the liquid light swirling through it.
const SKY_COMMON = LIQUID_GLSL + NOISE + `
uniform sampler2D uSky;
uniform vec2 uSkyTexel;
uniform float uTime;
uniform float uEnergy;
uniform float uWorld;     // 0 room only ... 1 dream fully around us
uniform float uHueShift;
vec2 skyUv(vec3 d) {
  float az = atan(d.x, -d.z);
  float el = asin(clamp(d.y, -1.0, 1.0));
  return vec2(az / 6.2831853 + 0.5, (el + 0.30) / 1.35);
}
vec3 skyColor(vec3 d) {
  float el = d.y;
  float az = atan(d.x, -d.z);
  vec3 deep = vec3(0.035, 0.03, 0.09);
  vec3 horizon = mix(vec3(0.20, 0.12, 0.36), vec3(0.32, 0.16, 0.36), 0.5 + 0.5 * sin(az * 1.0 + uTime * 0.03));
  vec3 c = mix(deep, horizon, exp(-abs(el) * 3.2));
  // cloud banks: soft folds of light along the horizon, drifting
  float band = exp(-pow((el - 0.02) / 0.32, 2.0));
  float cl = fbm(vec3(az * 2.6, el * 7.0 - uTime * 0.02, uTime * 0.025));
  float cl2 = fbm(vec3(az * 6.0 + 3.0, el * 14.0, uTime * 0.04));
  vec3 cloudTint = pal(az * 0.159 + uHueShift + 0.15 * cl);
  c += cloudTint * smoothstep(0.42, 0.85, cl) * band * (0.35 + 0.35 * uEnergy);
  c += vec3(0.9, 0.85, 1.0) * smoothstep(0.62, 0.9, cl2) * band * 0.08;
  // the cloud sea below
  if (el < 0.0) {
    float sea = fbm(vec3(d.x / (-el + 0.06) * 0.35, d.z / (-el + 0.06) * 0.35, uTime * 0.05));
    c = mix(c, pal(sea * 0.6 + uHueShift + 0.3) * 0.32 + vec3(0.05, 0.04, 0.1), smoothstep(-0.02, -0.3, el) * 0.75);
    c *= 1.0 - 0.45 * smoothstep(-0.2, -0.9, el);
  }
  // the liquid light itself
  vec2 uv = skyUv(d);
  if (uv.y > 0.0 && uv.y < 1.0) {
    vec4 ll = liquidLight(uSky, uv, uSkyTexel);
    float edge = smoothstep(0.0, 0.08, uv.y) * smoothstep(1.0, 0.75, uv.y);
    c = c * (1.0 - 0.5 * ll.a * edge) + ll.rgb * 1.0 * edge;
  }
  // a reflection of the liquid in the sea
  if (el < 0.0) {
    vec2 ru = skyUv(vec3(d.x, -d.y * 0.6, d.z));
    vec4 lr = liquidLight(uSky, ru + vec2(0.0, 0.01 * sin(d.x * 40.0 + uTime)), uSkyTexel);
    c += lr.rgb * 0.35 * smoothstep(0.0, -0.08, el) * smoothstep(-0.6, -0.1, el);
  }
  // tiny sparkles high up
  vec3 sp = floor(d * 160.0);
  float star = step(0.9975, hash13(sp)) * smoothstep(0.05, 0.4, el);
  c += vec3(0.9, 0.9, 1.0) * star * (0.5 + 0.5 * sin(uTime * 3.0 + hash13(sp + 3.0) * 30.0));
  return c;
}
vec3 skyCheap(vec3 d) {
  float el = d.y;
  vec3 c = mix(vec3(0.035, 0.03, 0.09), vec3(0.24, 0.14, 0.36), exp(-abs(el) * 3.2));
  vec2 uv = skyUv(d);
  if (uv.y > 0.0 && uv.y < 1.0) c += llTone(texture(uSky, uv).rgb) * 1.1;
  return c;
}`;

export const SKY_VS = `#version 300 es
layout(location=0) in vec2 aPos;
out vec2 vNdc;
void main() { vNdc = aPos; gl_Position = vec4(aPos, 0.9999, 1.0); }`;

export const SKY_FS = H + SKY_COMMON + `
in vec2 vNdc;
out vec4 o;
uniform mat4 uInvVP;
uniform vec3 uCam;
void main() {
  vec4 p = uInvVP * vec4(vNdc, 1.0, 1.0);
  vec3 d = normalize(p.xyz / p.w - uCam);
  o = vec4(skyColor(d) * uWorld, 1.0);
}`;

/// The road: the record became a vast groove. Black lacquer, fine grooves along the travel direction catching
/// an anisotropic sheen, glowing lips where the cloud laps at the edges, fading into the sky far ahead.
export const ROAD_VS = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec2 aUv;
layout(location=4) in vec4 aExtra;   // tangent xyz
uniform mat4 uVP;
out vec3 vPos; out vec3 vN; out vec2 vUv; out vec3 vT;
void main() { vPos = aPos; vN = aNormal; vUv = aUv; vT = aExtra.xyz; gl_Position = uVP * vec4(aPos, 1.0); }`;

export const ROAD_FS = H + SKY_COMMON + `
in vec3 vPos; in vec3 vN; in vec2 vUv; in vec3 vT;
out vec4 o;
uniform vec3 uCam;
uniform float uS;          // the rabbit's arc length
uniform float uReveal;     // road visible up to this arc length
uniform float uPulse;      // kick pulse
uniform float uFar;
uniform float uLiquid;     // rabbit's momentum (the road answers with more sheen)
uniform float uDebug;
void main() {
  float s = vUv.y, u = vUv.x;
  if (s > uReveal + 2.0) discard;
  vec3 n = normalize(vN);
  vec3 V = normalize(uCam - vPos);
  vec3 T = normalize(vT);
  float au = abs(u);
  // grooves: fine lines along the road, in bands like a record's tracks
  float gf = u * 9.0 * 2.6;
  float gaa = 1.0 - smoothstep(0.25, 0.7, fwidth(gf));           // grooves fade before they alias
  float gr = sin(gf * 6.2831) * gaa;
  float tf = u * 2.25 + 0.5;
  float track = mix(1.0, smoothstep(0.0, 0.03, abs(fract(tf) - 0.5)), 1.0 - smoothstep(0.02, 0.08, fwidth(tf)));
  vec3 L1 = normalize(vec3(0.3, 0.8, -0.5));
  vec3 Hh = normalize(L1 + V);
  // anisotropic sheen (Kajiya-Kay) across the grooves
  float th = dot(T, Hh);
  float aniso = pow(sqrt(max(0.0, 1.0 - th * th)), 40.0) * (0.8 + 0.2 * gr);
  float hue = u * 0.18 + s * 0.0015 + uTime * 0.03 + uHueShift;
  vec3 sheen = mix(vec3(0.9, 0.92, 1.0), pal(hue), 0.65) * aniso * (0.35 + 0.35 * uLiquid);
  vec3 base = vec3(0.018, 0.016, 0.03) * (0.6 + 0.4 * track);
  // a broad soft reflection of the sky in the lacquer
  vec3 R = reflect(-V, n);
  vec3 refl = skyCheap(normalize(vec3(R.x, abs(R.y) * 0.8 + 0.05, R.z)));
  float fres = 0.04 + 0.5 * pow(1.0 - max(0.0, dot(n, V)), 4.0);
  vec3 c = base + refl * fres * 0.8 + sheen;
  // lips: the cloud laps at the edges of the groove
  float lip = smoothstep(0.86, 1.0, au) * step(au, 1.02);
  vec3 lapC = pal(s * 0.003 + sign(u) * 0.2 + uTime * 0.05 + uHueShift);
  float lap = 0.6 + 0.4 * sin(s * 0.15 - uTime * 3.0 + sign(u) * 1.7);
  c += lapC * lip * lap * (0.55 + 0.6 * uPulse);
  // the outer wall: dark, glowing faintly at the top
  float wall = smoothstep(1.02, 1.06, au);
  c = mix(c, lapC * 0.25 * smoothstep(1.6, 1.05, au), wall);
  // a centre line of light, like the shine of a groove's floor
  c += vec3(0.7, 0.75, 1.0) * exp(-pow(u / 0.012, 2.0)) * 0.12;
  // reveal front during the intro: a band of light racing ahead
  float front = exp(-pow((s - uReveal) / 6.0, 2.0));
  c += vec3(0.95, 0.9, 1.0) * front * 1.4;
  // distance fog into the sky
  float dist = length(vPos - uCam);
  if (uDebug > 0.5 && uDebug < 1.5) c = base * 20.0;
  if (uDebug > 1.5 && uDebug < 2.5) c = refl * fres;
  if (uDebug > 2.5 && uDebug < 3.5) c = sheen;
  if (uDebug > 3.5) c = n * 0.5 + 0.5;
  float fog = smoothstep(uFar * 0.3, uFar, dist);
  o = vec4(c * uWorld, (1.0 - fog) * uWorld);
}`;

/// Soft white rabbit. Wrap lighting, warm rim from the dream, and the liquid: with momentum it dissolves into
/// smoke at its edges and its colour runs to the palette.
export const RABBIT_VS = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
uniform mat4 uVP; uniform mat4 uM;
uniform float uLiquid; uniform float uTime;
out vec3 vPos; out vec3 vN; out vec3 vLocal;
float h(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
void main() {
  vec3 p = aPos;
  float wob = sin(p.x * 7.0 + uTime * 6.0) * sin(p.y * 6.0 - uTime * 5.0) * sin(p.z * 8.0 + uTime * 4.0);
  p += aNormal * wob * 0.09 * uLiquid;
  vec4 w = uM * vec4(p, 1.0);
  vPos = w.xyz; vLocal = aPos;
  vN = normalize(mat3(uM) * aNormal);
  gl_Position = uVP * w;
}`;

export const RABBIT_FS = H + NOISE + `
in vec3 vPos; in vec3 vN; in vec3 vLocal;
out vec4 o;
uniform vec3 uCam; uniform float uLiquid; uniform float uTime; uniform float uWorld; uniform vec3 uRim; uniform vec3 uTint;
uniform vec3 uLightPos; uniform vec3 uLightCol; uniform float uRoom; uniform float uFade;
void main() {
  vec3 n = normalize(vN);
  vec3 V = normalize(uCam - vPos);
  vec3 L = normalize(vec3(-0.4, 0.9, 0.35));
  float wrap = max(0.0, (dot(n, L) + 0.45) / 1.45);
  float rim = pow(1.0 - max(0.0, dot(n, V)), 2.5);
  vec3 fur = uTint * (0.25 + 0.75 * wrap);
  // the room: lit by the record's glow
  vec3 lp = uLightPos - vPos;
  float ld = length(lp);
  float pl = max(0.0, dot(n, lp / ld)) / (1.0 + ld * ld * 0.08);
  vec3 roomLit = uTint * (uLightCol * pl * 2.6 + vec3(0.16, 0.13, 0.17) * (0.5 + 0.5 * wrap) + uLightCol * 0.12);
  vec3 c = mix(fur * (0.55 + 0.5 * uWorld), roomLit, uRoom);
  c += uRim * rim * (0.35 + 1.2 * uLiquid);
  // liquid: colour runs through the fur, edges dissolve into smoke
  float nz = fbm(vLocal * 3.5 + vec3(0.0, -uTime * 1.2, uTime * 0.6));
  vec3 flow = pal(nz * 1.3 + uTime * 0.08);
  c = mix(c, c * 0.5 + flow * (0.8 + rim), uLiquid * 0.55 * smoothstep(0.3, 0.75, nz + rim * 0.5));
  float cut = rim * 0.9 + (nz - 0.5) * 0.9;
  float dissolve = uLiquid * 0.75;
  if (cut > 1.0 - dissolve * 0.6 && uLiquid > 0.05) discard;
  c += flow * smoothstep(1.0 - dissolve * 0.6 - 0.12, 1.0 - dissolve * 0.6, cut) * 1.5 * uLiquid;
  o = vec4(c * uFade, 1.0);
}`;

/// Room surfaces: dark wooden planks, lit only by the record.
export const ROOM_VS = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec2 aUv;
uniform mat4 uVP;
out vec3 vPos; out vec3 vN; out vec2 vUv;
void main() { vPos = aPos; vN = aNormal; vUv = aUv; gl_Position = uVP * vec4(aPos, 1.0); }`;

export const ROOM_FS = H + NOISE + `
in vec3 vPos; in vec3 vN; in vec2 vUv;
out vec4 o;
uniform vec3 uLightPos; uniform vec3 uLightCol; uniform float uLightPow; uniform float uFade; uniform vec3 uCam; uniform float uTime;
uniform float uDissolve;
void main() {
  vec3 n = normalize(vN);
  // planks: 0.22 m wide boards with staggered joints, grain along them
  vec2 p = vUv;
  float row = floor(p.y / 0.22);
  float off = hash13(vec3(row, 1.0, 2.0)) * 3.0;
  float plankLen = 2.4;
  float col = floor((p.x + off) / plankLen);
  vec2 q = vec2(fract((p.x + off) / plankLen), fract(p.y / 0.22));
  float id = hash13(vec3(row, col, 7.0));
  float grain = fbm(vec3(p.x * 1.2 + id * 10.0, p.y * 30.0, id)) ;
  float rings = sin((p.y * 40.0 + grain * 6.0 + id * 20.0)) * 0.5 + 0.5;
  vec3 wood = mix(vec3(0.30, 0.17, 0.09), vec3(0.45, 0.27, 0.14), grain) * (0.75 + 0.35 * id);
  wood *= 0.85 + 0.15 * rings;
  float seam = smoothstep(0.0, 0.02, q.y) * smoothstep(1.0, 0.98, q.y) * smoothstep(0.0, 0.004, q.x) * smoothstep(1.0, 0.996, q.x);
  wood *= 0.35 + 0.65 * seam;
  // the record's light
  vec3 lp = uLightPos - vPos;
  float d = length(lp);
  float diff = max(0.0, dot(n, lp / d));
  float att = uLightPow / (1.0 + d * d * 0.12);
  vec3 V = normalize(uCam - vPos);
  float spec = pow(max(0.0, dot(n, normalize(lp / d + V))), 30.0) * 0.15;
  vec3 c = wood * uLightCol * diff * att + uLightCol * spec * att + wood * 0.012;
  // dissolving into the dream: a wave of light eats the walls from the centre outward
  // the back wall goes first (the record opens forward), then the room peels away towards the camera
  float r = (vPos.z + 14.0) * 0.9 + abs(vPos.x) * 0.35 + vPos.y * 0.15;
  float edge = uDissolve * 30.0 - r - 3.0 + fbm(vPos * 0.8 + uTime * 0.3) * 3.0;
  if (uDissolve > 0.0 && edge > 0.0) discard;
  c += pal(r * 0.05 + uTime * 0.1) * exp(-edge * edge * 0.6) * step(0.001, uDissolve) * 1.2;
  o = vec4(c * uFade, 1.0);
}`;

/// The record: black vinyl with grooves and a rainbow sheen, a cream label, the upload ring — and its
/// dissolving into a cloud of liquid light (the record's own fluid shown as light, spilling past its rim).
export const VINYL_VS = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=2) in vec2 aUv;
uniform mat4 uVP; uniform mat4 uM;
out vec2 vUv; out vec3 vPos; out vec3 vN;
void main() { vUv = aUv; vec4 w = uM * vec4(aPos, 1.0); vPos = w.xyz; vN = normalize(mat3(uM) * vec3(0.0, 0.0, 1.0)); gl_Position = uVP * w; }`;

export const VINYL_FS = H + NOISE + LIQUID_GLSL + `
in vec2 vUv; in vec3 vPos; in vec3 vN;
out vec4 o;
uniform sampler2D uInk; uniform vec2 uInkTexel; uniform sampler2D uLabel;
uniform float uAngle;      // spin angle
uniform float uSpin;       // spin speed 0..1 (motion blur of the grooves)
uniform float uDissolve;   // 0 solid ... 1 all liquid light
uniform float uInkAmt;     // how much of the fluid shows on the vinyl
uniform float uRing;       // the upload prompt ring
uniform float uTime; uniform vec3 uCam; uniform float uFade; uniform float uPress;
void main() {
  vec2 p = vUv * 2.0 - 1.0;          // quad spans 1.6 radii: p in -1.6..1.6 radii
  p *= 1.6;
  float r = length(p);
  float a = atan(p.y, p.x);
  vec3 V = normalize(uCam - vPos);
  // rotate into the record's own frame for the label and grooves
  float ca = cos(uAngle), sa = sin(uAngle);
  vec2 q = vec2(ca * p.x + sa * p.y, -sa * p.x + ca * p.y);
  float disc = smoothstep(1.0, 0.993, r);
  // grooves: fine rings; spinning fast blurs them into smooth sheen
  float g = sin(r * 420.0) * (1.0 - uSpin * 0.85);
  float bands = smoothstep(0.0, 0.006, abs(fract(r * 7.0) - 0.5) - 0.42);
  // the rainbow sheen: two opposite lobes facing the light
  float lobe = pow(abs(cos(a - 0.9)), 18.0) * smoothstep(0.36, 0.5, r);
  vec3 sheen = mix(vec3(0.85), pal(r * 1.4 + 0.2), 0.7) * lobe * (0.55 + 0.25 * g);
  vec3 c = vec3(0.025) * (0.7 + 0.3 * bands) + sheen * 0.6 + vec3(0.06) * pow(1.0 - abs(dot(vN, V)), 3.0);
  // label
  float lab = smoothstep(0.335, 0.33, r);
  vec2 luv = q / 0.66 + 0.5;
  vec3 lc = texture(uLabel, vec2(luv.x, 1.0 - luv.y)).rgb;
  c = mix(c, lc, lab);
  // spindle hole
  c = mix(c, vec3(0.0), smoothstep(0.028, 0.022, r));
  // the record's fluid shows through as light, more as it spins up
  vec2 iu = clamp(p / 3.2 + 0.5, 0.0, 1.0);
  vec4 ll = liquidLight(uInk, iu, uInkTexel);
  float alpha = disc;
  c += ll.rgb * uInkAmt * disc * (1.0 - lab * 0.7);
  // dissolve: the vinyl melts away from the rim inward, leaving its liquid as a cloud past the edge
  float nz = fbm(vec3(p * 2.5, uTime * 0.4));
  float melt = uDissolve * 1.9 - (1.0 - r * 0.7) - nz * 0.5;
  float solid = disc * (1.0 - smoothstep(-0.05, 0.05, melt));
  vec3 cloud = ll.rgb * (1.2 + 1.5 * uDissolve);
  float cloudA = ll.a * smoothstep(1.6, 0.6, r * (1.15 - 0.3 * uDissolve)) * uDissolve;
  vec3 hot = vec3(1.0, 0.95, 1.0) * exp(-melt * melt * 80.0) * disc * step(0.001, uDissolve) * 0.9;
  vec3 col = c * solid + cloud * cloudA + hot;
  float a2 = max(solid, cloudA);
  // upload prompt: a soft ring breathing around the record
  float ring = exp(-pow((r - 1.07 - 0.02 * sin(uTime * 2.2)) / 0.012, 2.0)) * uRing * (0.55 + 0.45 * sin(uTime * 2.2));
  col += vec3(0.85, 0.82, 1.0) * ring * (1.0 + uPress);
  a2 = max(a2, ring);
  o = vec4(col * uFade, a2 * uFade);
}`;

/// Additive light: soft blobs (smoke, motes), sparkles, bands (beat rings), streaks (speed).
export const GLOW_VS = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=2) in vec2 aUv;
layout(location=3) in vec4 aColor;
layout(location=4) in vec4 aExtra;
uniform mat4 uVP;
out vec2 vUv; out vec4 vColor; out vec4 vExtra;
void main() { vUv = aUv; vColor = aColor; vExtra = aExtra; gl_Position = uVP * vec4(aPos, 1.0); }`;

export const GLOW_FS = H + `
in vec2 vUv; in vec4 vColor; in vec4 vExtra;
out vec4 o;
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float k = vExtra.x;
  float a;
  if (k < 0.5) { a = exp(-dot(p, p) * 3.2); }                                         // soft blob
  else if (k < 1.5) { float r = length(p); a = exp(-r * r * 9.0) + 0.6 * exp(-abs(p.x) * 30.0) * exp(-p.y * p.y * 3.0) + 0.6 * exp(-abs(p.y) * 30.0) * exp(-p.x * p.x * 3.0); } // sparkle
  else if (k < 2.5) { a = exp(-pow(p.y / 0.35, 2.0)) * smoothstep(1.0, 0.85, abs(p.x)); } // band across
  else if (k < 3.5) { a = exp(-p.x * p.x * 6.0) * smoothstep(1.0, 0.2, abs(p.y)); }        // streak
  else { float r = length(p); a = exp(-pow((r - 0.75) / 0.12, 2.0)); }                       // ring
  o = vec4(vColor.rgb * a * vColor.a, 0.0);
}`;

/// Dark decals (scratches on the road): normal blending.
export const DECAL_FS = H + NOISE + `
in vec2 vUv; in vec4 vColor; in vec4 vExtra;
out vec4 o;
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float crack = 0.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float y = p.y * 2.2 + sin(p.x * (5.0 + fi * 3.0) + vExtra.y * 10.0 + fi) * 0.35;
    crack += exp(-pow((y - (fi - 1.0) * 0.6) / (0.07 - 0.02 * abs(p.x)), 2.0));
  }
  float m = smoothstep(1.0, 0.6, length(p * vec2(1.0, 1.4)));
  float a = clamp(crack, 0.0, 1.0) * m;
  vec3 edge = vec3(1.0, 0.25, 0.35) * pow(a, 3.0) * vExtra.z;
  o = vec4(vec3(0.0) + edge, a * vColor.a);
}`;

/// Bloom and the final picture.
export const BRIGHT_FS = H + `
in vec2 vUv; out vec4 o; uniform sampler2D uSrc; uniform vec2 uTexel;
void main() {
  vec3 c = vec3(0.0);
  for (int i = 0; i < 4; i++) { vec2 off = vec2(float(i & 1), float(i >> 1)) - 0.5; c += texture(uSrc, vUv + off * uTexel).rgb; }
  c *= 0.25;
  float l = max(c.r, max(c.g, c.b));
  o = vec4(c * smoothstep(0.55, 1.4, l), 1.0);
}`;

export const BLUR_FS = H + `
in vec2 vUv; out vec4 o; uniform sampler2D uSrc; uniform vec2 uDir;
void main() {
  vec3 c = texture(uSrc, vUv).rgb * 0.227;
  c += (texture(uSrc, vUv + uDir * 1.385).rgb + texture(uSrc, vUv - uDir * 1.385).rgb) * 0.316;
  c += (texture(uSrc, vUv + uDir * 3.231).rgb + texture(uSrc, vUv - uDir * 3.231).rgb) * 0.070;
  o = vec4(c, 1.0);
}`;

export const COMPOSE_FS = H + `
in vec2 vUv; out vec4 o;
uniform sampler2D uScene; uniform sampler2D uBloom; uniform sampler2D uBloom2;
uniform float uTime; uniform float uFlash; uniform float uMuffle; uniform float uExposure;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 c2 = vUv - 0.5;
  // a little chromatic spread at speed edges
  vec3 c = texture(uScene, vUv).rgb;
  vec3 b = texture(uBloom, vUv).rgb * 0.9 + texture(uBloom2, vUv).rgb * 0.7;
  c += b;
  c *= uExposure;
  c += vec3(1.0, 0.97, 1.0) * uFlash;
  c = 1.0 - exp(-c * 1.15);                       // soft shoulder
  c = pow(c, vec3(0.95));
  float vig = smoothstep(1.05, 0.25, length(c2 * vec2(1.1, 1.0)));
  c *= mix(1.0, vig, 0.55 + 0.3 * uMuffle);
  c = mix(c, vec3(dot(c, vec3(0.33))), uMuffle * 0.35);
  c += (hash(vUv * 900.0 + uTime) - 0.5) * 0.018;
  o = vec4(c, 1.0);
}`;
