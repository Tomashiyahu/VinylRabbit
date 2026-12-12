// Vinyl Rabbit — thin WebGL2 helpers: programs, meshes, render targets, a dynamic quad batch.

export function createGL(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;
  gl.floatRT = !!gl.getExtension('EXT_color_buffer_float');
  gl.getExtension('EXT_color_buffer_half_float');
  gl.getExtension('OES_texture_float_linear');
  return gl;
}

export class Program {
  constructor(gl, vs, fs, name = '') {
    this.gl = gl;
    const sh = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        const log = gl.getShaderInfoLog(s);
        console.error(`[${name}] shader error`, log, src.split('\n').map((l, i) => `${i + 1}: ${l}`).join('\n'));
        throw new Error(`${name}: ${log}`);
      }
      return s;
    };
    const p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'aPos');
    gl.bindAttribLocation(p, 1, 'aNormal');
    gl.bindAttribLocation(p, 2, 'aUv');
    gl.bindAttribLocation(p, 3, 'aColor');
    gl.bindAttribLocation(p, 4, 'aExtra');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`${name}: ${gl.getProgramInfoLog(p)}`);
    this.p = p;
    this.loc = {};
    this.units = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    let unit = 0;
    for (let i = 0; i < n; i++) {
      const info = gl.getActiveUniform(p, i);
      const nm = info.name.replace(/\[0\]$/, '');
      this.loc[nm] = gl.getUniformLocation(p, info.name);
      if (info.type === gl.SAMPLER_2D) this.units[nm] = unit++;
    }
  }
  use() { this.gl.useProgram(this.p); return this; }
  set(name, v) {
    const gl = this.gl, l = this.loc[name];
    if (l === undefined || l === null) return this;
    if (typeof v === 'number') gl.uniform1f(l, v);
    else if (v instanceof WebGLTexture) { const u = this.units[name]; gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(l, u); }
    else if (v.length === 16) gl.uniformMatrix4fv(l, false, v);
    else if (v.length === 2) gl.uniform2fv(l, v);
    else if (v.length === 3) gl.uniform3fv(l, v);
    else if (v.length === 4) gl.uniform4fv(l, v);
    else gl.uniform1fv(l, v);
    return this;
  }
  setInt(name, v) { const l = this.loc[name]; if (l) this.gl.uniform1i(l, v); return this; }
}

/// A static indexed mesh: { pos, normal?, uv?, color? (vec4), extra? (vec4), index }.
export class Mesh {
  constructor(gl, d) {
    this.gl = gl;
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    const attr = (loc, data, size) => {
      if (!data) return;
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, data instanceof Float32Array ? data : new Float32Array(data), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
    };
    attr(0, d.pos, 3); attr(1, d.normal, 3); attr(2, d.uv, 2); attr(3, d.color, 4); attr(4, d.extra, 4);
    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    const idx = d.index instanceof Uint32Array ? d.index : new Uint32Array(d.index);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    this.count = idx.length;
    gl.bindVertexArray(null);
  }
  draw(first = 0, count = this.count) {
    const gl = this.gl;
    gl.bindVertexArray(this.vao);
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, first * 4);
    gl.bindVertexArray(null);
  }
}

/// A full-screen triangle.
export class Quad {
  constructor(gl) {
    this.gl = gl;
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
  }
  draw() { const gl = this.gl; gl.bindVertexArray(this.vao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); }
}

export const QUAD_VS = `#version 300 es
layout(location=0) in vec2 aPos;
out vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

export function texture(gl, w, h, { internal, format, type, filter, wrapS, wrapT, data = null } = {}) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, data);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapS);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrapT);
  return t;
}

/// Colour target (+ optional depth). float = RGBA16F when renderable.
export class Target {
  constructor(gl, w, h, { float = true, depth = false, filter, wrapS, wrapT } = {}) {
    this.gl = gl; this.w = w; this.h = h;
    const f = float && gl.floatRT;
    this.tex = texture(gl, w, h, {
      internal: f ? gl.RGBA16F : gl.RGBA8, format: gl.RGBA, type: f ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE,
      filter: filter ?? gl.LINEAR, wrapS: wrapS ?? gl.CLAMP_TO_EDGE, wrapT: wrapT ?? gl.CLAMP_TO_EDGE,
    });
    this.fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tex, 0);
    if (depth) {
      this.depth = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, this.depth);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.depth);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  bind() { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0, 0, this.w, this.h); }
  dispose() { const gl = this.gl; gl.deleteTexture(this.tex); gl.deleteFramebuffer(this.fb); if (this.depth) gl.deleteRenderbuffer(this.depth); }
}

/// Two targets to ping-pong.
export class Swap {
  constructor(gl, w, h, opts) { this.a = new Target(gl, w, h, opts); this.b = new Target(gl, w, h, opts); this.w = w; this.h = h; }
  get read() { return this.a; }
  get write() { return this.b; }
  swap() { const t = this.a; this.a = this.b; this.b = t; }
}

/// Dynamic quads: position (3), uv (2), color (4), extra (4) per vertex, 4 vertices per quad.
export class QuadBatch {
  constructor(gl, maxQuads = 4096) {
    this.gl = gl; this.max = maxQuads;
    this.stride = 13;
    this.data = new Float32Array(maxQuads * 4 * this.stride);
    this.n = 0;
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    this.vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    const S = this.stride * 4;
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, S, 0);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, S, 12);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, S, 20);
    gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.FLOAT, false, S, 36);
    const idx = new Uint32Array(maxQuads * 6);
    for (let i = 0; i < maxQuads; i++) { const v = i * 4, k = i * 6; idx[k] = v; idx[k + 1] = v + 1; idx[k + 2] = v + 2; idx[k + 3] = v; idx[k + 4] = v + 2; idx[k + 5] = v + 3; }
    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
  }
  begin() { this.n = 0; }
  /// p0..p3: corners (counter-clockwise), uv corners fixed (0,0)(1,0)(1,1)(0,1).
  quad(p0, p1, p2, p3, c, e = [0, 0, 0, 0]) {
    if (this.n >= this.max) return;
    const d = this.data, S = this.stride;
    let o = this.n * 4 * S;
    const P = [p0, p1, p2, p3], U = [[0, 0], [1, 0], [1, 1], [0, 1]];
    for (let k = 0; k < 4; k++) {
      d[o] = P[k][0]; d[o + 1] = P[k][1]; d[o + 2] = P[k][2];
      d[o + 3] = U[k][0]; d[o + 4] = U[k][1];
      d[o + 5] = c[0]; d[o + 6] = c[1]; d[o + 7] = c[2]; d[o + 8] = c[3];
      d[o + 9] = e[0]; d[o + 10] = e[1]; d[o + 11] = e[2]; d[o + 12] = e[3];
      o += S;
    }
    this.n++;
  }
  /// Camera-facing sprite at p with size w×h (right/up are camera axes).
  sprite(p, w, h, right, up, c, e) {
    const rx = right[0] * w, ry = right[1] * w, rz = right[2] * w, ux = up[0] * h, uy = up[1] * h, uz = up[2] * h;
    this.quad([p[0] - rx - ux, p[1] - ry - uy, p[2] - rz - uz], [p[0] + rx - ux, p[1] + ry - uy, p[2] + rz - uz],
      [p[0] + rx + ux, p[1] + ry + uy, p[2] + rz + uz], [p[0] - rx + ux, p[1] - ry + uy, p[2] - rz + uz], c, e);
  }
  draw() {
    if (!this.n) return;
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, this.n * 4 * this.stride);
    gl.bindVertexArray(this.vao);
    gl.drawElements(gl.TRIANGLES, this.n * 6, gl.UNSIGNED_INT, 0);
    gl.bindVertexArray(null);
  }
}
