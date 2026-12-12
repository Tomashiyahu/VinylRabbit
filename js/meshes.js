// Vinyl Rabbit — geometry builders.
import { ROAD_HALF } from './level.js';

export function sphere(seg = 24, rings = 16) {
  const pos = [], normal = [], uv = [], index = [];
  for (let j = 0; j <= rings; j++) {
    const v = j / rings, th = v * Math.PI;
    for (let i = 0; i <= seg; i++) {
      const u = i / seg, ph = u * Math.PI * 2;
      const x = Math.sin(th) * Math.cos(ph), y = Math.cos(th), z = Math.sin(th) * Math.sin(ph);
      pos.push(x, y, z); normal.push(x, y, z); uv.push(u, v);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + seg + 1;
    index.push(a, b, a + 1, b, b + 1, a + 1);
  }
  return { pos, normal, uv, index };
}

/// A square in the xy plane facing +z, side 2·half, uv 0..1.
export function plane(half = 1) {
  return {
    pos: [-half, -half, 0, half, -half, 0, half, half, 0, -half, half, 0],
    normal: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1],
    uv: [0, 0, 1, 0, 1, 1, 0, 1],
    index: [0, 1, 2, 0, 2, 3],
  };
}

/// The inside of a room: floor, back wall, side walls, ceiling, uv in metres along each surface.
export function room(w, h, d0, d1) {
  const pos = [], normal = [], uv = [], index = [];
  const quad = (p, n, u) => {
    const b = pos.length / 3;
    for (let k = 0; k < 4; k++) { pos.push(...p[k]); normal.push(...n); uv.push(...u[k]); }
    index.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  const x0 = -w / 2, x1 = w / 2;
  // floor (y = 0), boards run along z
  quad([[x0, 0, d1], [x1, 0, d1], [x1, 0, d0], [x0, 0, d0]], [0, 1, 0], [[d1, x0], [d1, x1], [d0, x1], [d0, x0]].map(([a, b]) => [-a, b]));
  // back wall (z = d0), boards horizontal
  quad([[x0, 0, d0], [x1, 0, d0], [x1, h, d0], [x0, h, d0]], [0, 0, 1], [[x0, 0], [x1, 0], [x1, h], [x0, h]]);
  // left wall (x = x0)
  quad([[x0, 0, d1], [x0, 0, d0], [x0, h, d0], [x0, h, d1]], [1, 0, 0], [[d1, 0], [d0, 0], [d0, h], [d1, h]].map(([a, b]) => [-a, b]));
  // right wall
  quad([[x1, 0, d0], [x1, 0, d1], [x1, h, d1], [x1, h, d0]], [-1, 0, 0], [[d0, 0], [d1, 0], [d1, h], [d0, h]].map(([a, b]) => [-a, b]));
  // ceiling
  quad([[x0, h, d0], [x1, h, d0], [x1, h, d1], [x0, h, d1]], [0, -1, 0], [[-d0, x0], [-d0, x1], [-d1, x1], [-d1, x0]]);
  return { pos, normal, uv, index };
}

/// The road from the level: a ribbon with raised lips and an outer wall falling away into the cloud.
export function road(L) {
  // lateral profile: u (−1..1 on the road, beyond = lips and walls), y offset
  const prof = [];
  const W = ROAD_HALF;
  prof.push([-1.5, -16]); prof.push([-1.06, -1.2]); prof.push([-1.02, 0.55]); prof.push([-1.0, 0.75]);
  for (const u of [-0.95, -0.88, -0.8, -0.65, -0.5, -0.35, -0.2, -0.08, 0, 0.08, 0.2, 0.35, 0.5, 0.65, 0.8, 0.88, 0.95]) {
    const au = Math.abs(u);
    prof.push([u, 0.75 * Math.pow(Math.max(0, (au - 0.8) / 0.2), 2)]);
  }
  prof.push([1.0, 0.75]); prof.push([1.02, 0.55]); prof.push([1.06, -1.2]); prof.push([1.5, -16]);
  const cols = prof.length;
  const rows = L.n;
  const pos = new Float32Array(rows * cols * 3), uv = new Float32Array(rows * cols * 2), extra = new Float32Array(rows * cols * 4);
  for (let r = 0; r < rows; r++) {
    const s = r;
    const f = L.frame(s);
    const m = f.slope, inv = 1 / Math.sqrt(1 + m * m);
    const T = [f.fwd[0] * inv, m * inv, f.fwd[2] * inv];
    for (let c = 0; c < cols; c++) {
      const [u, dy] = prof[c];
      const lat = Math.max(-1.08, Math.min(1.08, u)) * W + (Math.abs(u) > 1.08 ? Math.sign(u) * (Math.abs(u) - 1.08) * 6 : 0);
      const k = (r * cols + c);
      pos[k * 3] = f.pos[0] + f.right[0] * lat;
      pos[k * 3 + 1] = f.pos[1] + dy;
      pos[k * 3 + 2] = f.pos[2] + f.right[2] * lat;
      uv[k * 2] = u; uv[k * 2 + 1] = s;
      extra[k * 4] = T[0]; extra[k * 4 + 1] = T[1]; extra[k * 4 + 2] = T[2];
    }
  }
  // normals from the grid
  const normal = new Float32Array(rows * cols * 3);
  const P = (r, c) => { const k = (Math.min(rows - 1, Math.max(0, r)) * cols + Math.min(cols - 1, Math.max(0, c))) * 3; return [pos[k], pos[k + 1], pos[k + 2]]; };
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const a = P(r + 1, c), b = P(r - 1, c), cc = P(r, c + 1), d = P(r, c - 1);
    const t = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], bt = [cc[0] - d[0], cc[1] - d[1], cc[2] - d[2]];
    let n = [bt[1] * t[2] - bt[2] * t[1], bt[2] * t[0] - bt[0] * t[2], bt[0] * t[1] - bt[1] * t[0]];
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    if (n[1] < 0 && Math.abs(prof[c][0]) < 1) n = n.map((v) => -v);
    const k = (r * cols + c) * 3;
    normal[k] = n[0] / l; normal[k + 1] = n[1] / l; normal[k + 2] = n[2] / l;
  }
  const index = new Uint32Array((rows - 1) * (cols - 1) * 6);
  let o = 0;
  for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) {
    const a = r * cols + c, b = a + cols;
    index[o++] = a; index[o++] = a + 1; index[o++] = b; index[o++] = a + 1; index[o++] = b + 1; index[o++] = b;
  }
  return { pos, normal, uv, extra, index, cols, rows };
}
