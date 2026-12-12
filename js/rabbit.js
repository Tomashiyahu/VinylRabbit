// Vinyl Rabbit — the white rabbit: soft ellipsoids, a hop cycle, an air pose, and a liquid side.
import { Program, Mesh } from './gl.js';
import { sphere } from './meshes.js';
import { RABBIT_VS, RABBIT_FS } from './shaders.js';
import { mul, trs, translate, rotX, rotY, rotZ } from './math.js';

const WHITE = [0.96, 0.95, 0.98], PINK = [1.0, 0.72, 0.78], DARK = [0.05, 0.04, 0.08];

export class Rabbit {
  constructor(gl) {
    this.gl = gl;
    this.prog = new Program(gl, RABBIT_VS, RABBIT_FS, 'rabbit');
    this.mesh = new Mesh(gl, sphere(28, 18));
    this.pose = { phase: 0, run: 0, air: 0, stretch: 0, earBack: 0.2, headPitch: 0, headYaw: 0, squash: 0, crouch: 0, lean: 0 };
    this.liquid = 0;
  }

  /// Local part matrices for the current pose. Forward is −z, up +y, about 1.3 m long.
  parts() {
    const P = this.pose, ph = P.phase * Math.PI * 2;
    const run = P.run, air = P.air;
    // hop cycle: a bound — hind legs push, body arcs, front paws reach
    const bob = run * (0.5 - 0.5 * Math.cos(ph)) * 0.22 * (1 - air);
    const pitch = run * Math.sin(ph) * 0.18 * (1 - air) + air * -0.12 * P.stretch + P.lean;
    const sq = 1 + P.squash * 0.25;
    const st = 1 + P.stretch * 0.18 * air;
    const crouch = P.crouch;
    const root = mul(translate([0, bob - crouch * 0.12, 0]), rotX(pitch));
    const L = [];
    const add = (m, tint) => L.push({ m: mul(root, m), tint });
    const ell = (p, s, r = [0, 0, 0]) => trs(p, r, s);
    // body and haunches
    add(ell([0, 0.55, 0.08], [0.42 / Math.sqrt(sq), 0.40 * sq / st, 0.6 * st]), WHITE);
    add(ell([0.25, 0.47, 0.34], [0.2, 0.3, 0.32]), WHITE);
    add(ell([-0.25, 0.47, 0.34], [0.2, 0.3, 0.32]), WHITE);
    add(ell([0, 0.66, -0.25], [0.32, 0.33, 0.36]), WHITE);              // chest
    // head (pitch / yaw for looking around)
    const head = mul(translate([0, 0.92, -0.48]), mul(rotY(P.headYaw), rotX(P.headPitch)));
    const H = (m, t) => L.push({ m: mul(root, mul(head, m)), tint: t });
    H(ell([0, 0.04, 0], [0.29, 0.27, 0.32]), WHITE);
    H(ell([0, -0.04, -0.25], [0.15, 0.13, 0.12]), WHITE);              // muzzle
    H(ell([0, 0.0, -0.36], [0.035, 0.028, 0.025]), PINK);              // nose
    H(ell([0.17, 0.08, -0.17], [0.045, 0.06, 0.04]), DARK);            // eyes
    H(ell([-0.17, 0.08, -0.17], [0.045, 0.06, 0.04]), DARK);
    // ears: hinge at the top of the head, swept back with speed, flopping with the hop
    const flop = Math.sin(ph + 1.2) * 0.12 * run;
    for (const side of [-1, 1]) {
      const back = 0.25 + P.earBack * 0.9 + flop + air * 0.25;
      const m = mul(translate([0.1 * side, 0.22, 0.04]), mul(rotZ(-0.12 * side), mul(rotX(back), translate([0, 0.3, 0]))));
      H(mul(m, trs([0, 0, 0], [0, 0, 0], [0.085, 0.34, 0.05])), WHITE);
      H(mul(m, trs([0, 0.02, -0.02], [0, 0, 0], [0.045, 0.26, 0.03])), PINK);
    }
    // tail
    add(ell([0, 0.66, 0.68], [0.15, 0.15, 0.15]), WHITE);
    // front paws: reach forward in the air phase of the bound
    const fr = run * Math.sin(ph - 0.6) * 0.22 + air * -0.22 * P.stretch;
    for (const side of [-1, 1]) {
      add(ell([0.15 * side, 0.18 + Math.max(0, fr) * 0.3 + air * 0.08, -0.38 + fr], [0.08, 0.17, 0.1], [fr * 1.2, 0, 0]), WHITE);
    }
    // hind feet: push back, then tuck
    const hr = run * Math.sin(ph + 2.2) * 0.26 + air * 0.32 * P.stretch;
    for (const side of [-1, 1]) {
      add(ell([0.24 * side, 0.09 + Math.max(0, -hr) * 0.15 + air * 0.06, 0.32 + hr], [0.1, 0.075, 0.27], [hr * 0.8, 0, 0]), WHITE);
    }
    return L;
  }

  draw(world, vp, cam, u) {
    const gl = this.gl, p = this.prog.use();
    p.set('uVP', vp).set('uCam', cam).set('uLiquid', this.liquid).set('uTime', u.time).set('uWorld', u.world)
      .set('uRim', u.rim).set('uLightPos', u.lightPos).set('uLightCol', u.lightCol).set('uRoom', u.room).set('uFade', u.fade ?? 1);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    for (const part of this.parts()) {
      p.set('uM', mul(world, part.m)).set('uTint', part.tint);
      this.mesh.draw();
    }
  }
}
