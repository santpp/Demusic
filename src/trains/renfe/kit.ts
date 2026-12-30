// Geometry builder and the single patched material shared by both Renfe trains.
// Every part is written into a per-car buffer: colour, roughness, metalness, light group and
// motion (door leaf / wheel) are vertex attributes, so a whole car needs only a few draw calls.
import * as THREE from 'three';

/** Light groups: index into the uE uniform. Vertices in a group glow with colour * uE[group]. */
export const E = {
  none: 0, saloon: 1, head: 2, tail: 3, strip: 4, cab: 5, headR: 6, tailR: 7, paint: 8, under: 9,
  sign: 10,
  // indicator lamps: dark glass when off, see uber()
  lDoorL: 11, lDoorR: 12, lLocked: 13, lEmg: 14, lGreen: 15, lYellow: 16, lRed: 17, lHead: 18, lTail: 19, lCab: 20, lDesk: 21,
  lWip: 22, lTrac: 23, lBrk: 24, lPan: 25, lBrkr: 26, lComp: 27, lCompR: 28, lPark: 29, lSand: 30, lDyn: 31, lCruise: 32,
  lClim: 33, lAsfa: 34, lAck: 35, lRearm: 36, lVig: 37, lPedal: 38, lBat: 39, lSlip: 40,
  dial: 41, tube: 42, count: 43,
} as const;

export interface Style { c: number; r: number; m: number; k: number; s: number }
export const st = (c: number, r = .6, m = 0, k: number = E.none, s = 1): Style => ({ c, r, m, k, s });
export const tint = (s: Style, c: number): Style => ({ ...s, c });

type V2 = [number, number];
type V3 = [number, number, number];
export type Surf = (u: number, v: number) => V3;
export interface Hole { u0: number; u1: number; v0: number; v1: number; r: number }

const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _c = new THREE.Color(), _nm = new THREE.Matrix3();

export class Build {
  pos: number[] = []; nrm: number[] = []; uv: number[] = []; col: number[] = []; prm: number[] = []; mov: number[] = []; idx: number[] = [];
  /** Motion applied to new vertices: [a, b, side, mode]. mode 1 door: a = outward sign, b = slide. mode 2 wheel: a = axle y, b = axle z. */
  move: [number, number, number, number] = [0, 0, 0, 0];
  /** Segments per rounded corner; crack fillers are only worth it on finely divided surfaces. */
  arc = 4;
  /** Divisions along the long edges of rings, for frames that wrap a curved front. */
  hdiv = 1;
  private stack: THREE.Matrix4[] = [new THREE.Matrix4()];
  private sc = new Map<number, V3>();

  get tris() { return this.idx.length / 3; }
  with(m: THREE.Matrix4, f: () => void) { this.stack.push(this.stack[this.stack.length - 1].clone().multiply(m)); f(); this.stack.pop(); }
  at(x: number, y: number, z: number, f: () => void, rx = 0, ry = 0, rz = 0) {
    this.with(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)), f);
  }
  private lin(c: number): V3 {
    let v = this.sc.get(c); if (!v) { _c.set(c); v = [_c.r, _c.g, _c.b]; this.sc.set(c, v); } return v;
  }
  vert(p: V3, n: V3, s: Style, u = 0, v = 0): number {
    const m = this.stack[this.stack.length - 1];
    _v.set(...p).applyMatrix4(m); _n.set(...n).applyMatrix3(_nm.setFromMatrix4(m)).normalize();
    this.pos.push(_v.x, _v.y, _v.z); this.nrm.push(_n.x, _n.y, _n.z); this.uv.push(u, v);
    this.col.push(...this.lin(s.c)); this.prm.push(s.r, s.m, s.k / 255, s.s); this.mov.push(...this.move);
    return this.pos.length / 3 - 1;
  }
  tri(a: V3, b: V3, c: V3, s: Style, n?: V3) {
    n ??= faceN(a, b, c); const i = this.vert(a, n, s); this.vert(b, n, s); this.vert(c, n, s); this.idx.push(i, i + 1, i + 2);
  }
  /** Counter-clockwise quad seen from outside. uv maps a=(0,0), b=(1,0), c=(1,1), d=(0,1) into the given rect. */
  quad(a: V3, b: V3, c: V3, d: V3, s: Style, uv: [number, number, number, number] = [0, 0, 1, 1], n?: V3) {
    n ??= faceN(a, b, c); const i = this.vert(a, n, s, uv[0], uv[1]);
    this.vert(b, n, s, uv[2], uv[1]); this.vert(c, n, s, uv[2], uv[3]); this.vert(d, n, s, uv[0], uv[3]);
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  /** Axis-aligned box from two corners. skip: any of x X y Y z Z (lower case = negative face). */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, s: Style, skip = '') {
    const q = (k: string, a: V3, b: V3, c: V3, d: V3) => { if (!skip.includes(k)) this.quad(a, b, c, d, s); };
    q('Z', [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); q('z', [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
    q('X', [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]); q('x', [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
    q('Y', [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); q('y', [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
  }
  /** Box by centre and size. */
  cbox(x: number, y: number, z: number, w: number, h: number, d: number, s: Style, skip = '') {
    this.box(x - w / 2, y - h / 2, z - d / 2, x + w / 2, y + h / 2, z + d / 2, s, skip);
  }
  geo(g: THREE.BufferGeometry, s: Style, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    this.at(x, y, z, () => {
      const p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv, b = this.pos.length / 3;
      for (let i = 0; i < p.count; i++) this.vert([p.getX(i), p.getY(i), p.getZ(i)], [n.getX(i), n.getY(i), n.getZ(i)], s, t ? t.getX(i) : 0, t ? t.getY(i) : 0);
      if (g.index) for (let i = 0; i < g.index.count; i++) this.idx.push(b + g.index.getX(i)); else for (let i = 0; i < p.count; i++) this.idx.push(b + i);
    }, rx, ry, rz);
    g.dispose();
  }
  /** Rounded-edge box: chamfer c, extruded along its longest-looking axis (z). */
  rbox(x: number, y: number, z: number, w: number, h: number, d: number, c: number, s: Style, seg = 2, rx = 0, ry = 0, rz = 0) {
    const a = w / 2, b = h / 2, pts: V2[] = [];
    for (const [cx, cy, a0] of [[a - c, b - c, 0], [-a + c, b - c, 1], [-a + c, -b + c, 2], [a - c, -b + c, 3]])
      for (let i = 0; i <= seg; i++) { const t = (a0 + i / seg) * Math.PI / 2; pts.push([cx + Math.cos(t) * c, cy + Math.sin(t) * c]); }
    this.at(x, y, z, () => this.prism(pts, -d / 2, d / 2, s, true), rx, ry, rz);
  }
  /** Extrudes a CCW convex-ish outline (x, y) from z0 to z1, with caps. smooth: averaged side normals. */
  prism(pts: V2[], z0: number, z1: number, s: Style, smooth = false, caps = true) {
    const N = pts.length, en: V2[] = pts.map((p, i) => { const q = pts[(i + 1) % N], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; });
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N, p = pts[i], q = pts[j]; let a = en[i], b = en[i];
      if (smooth) { const h = en[(i + N - 1) % N], k = en[j]; a = [h[0] + en[i][0], h[1] + en[i][1]]; b = [k[0] + en[i][0], k[1] + en[i][1]]; }
      const o = this.vert([p[0], p[1], z1], [a[0], a[1], 0], s, 0, 1); this.vert([p[0], p[1], z0], [a[0], a[1], 0], s, 0, 0);
      this.vert([q[0], q[1], z0], [b[0], b[1], 0], s, 1, 0); this.vert([q[0], q[1], z1], [b[0], b[1], 0], s, 1, 1);
      this.idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
    if (!caps) return;
    const f = THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(...p)), []);
    for (const [z, d] of [[z1, 1], [z0, -1]] as V2[]) {
      const o = this.pos.length / 3; for (const p of pts) this.vert([p[0], p[1], z], [0, 0, d], s, p[0], p[1]);
      for (const t of f) d > 0 ? this.idx.push(o + t[0], o + t[1], o + t[2]) : this.idx.push(o + t[0], o + t[2], o + t[1]);
    }
  }
  /** Side profile given as (z, y) outline extruded across x. */
  prismX(pts: V2[], x0: number, x1: number, s: Style, smooth = false) {
    // rotate +90deg about y: local x -> -z, local z -> +x
    this.with(new THREE.Matrix4().makeRotationY(Math.PI / 2), () => this.prism(pts.map(([z, y]) => [-z, y] as V2).reverse(), x0, x1, s, smooth));
  }
  cyl(x: number, y: number, z: number, r: number, h: number, axis: 'x' | 'y' | 'z', s: Style, seg = 12, r2 = r, open = false) {
    this.geo(new THREE.CylinderGeometry(r2, r, h, seg, 1, open), s, x, y, z, axis === 'z' ? Math.PI / 2 : 0, 0, axis === 'x' ? -Math.PI / 2 : 0);
  }
  tube(pts: V3[], r: number, s: Style, seg = 6, steps = pts.length * 3, smooth = true) {
    const v = pts.map(p => new THREE.Vector3(...p));
    if (smooth) this.geo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(v, false, 'catmullrom', .3), steps, r, seg), s);
    else for (let i = 1; i < v.length; i++) this.rod(pts[i - 1], pts[i], r, s, seg);
  }
  rod(a: V3, b: V3, r: number, s: Style, seg = 6, open = true) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    this.with(new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), q, new THREE.Vector3(1, 1, 1)), () => this.geo(new THREE.CylinderGeometry(r, r, l, seg, 1, open), s));
  }

  /**
   * Meshes the parametric surface S over a grid, leaving rounded rectangular holes. `out` = 1 when
   * dS/du x dS/dv points outward, else -1. off: offset along the outward normal. style(u, v) per cell.
   * uvf optionally maps parameters to texture coordinates.
   */
  patch(S: Surf, us: number[], vs: number[], o: { holes?: Hole[]; out?: 1 | -1; off?: number; style: Style | ((u: number, v: number) => Style); uvf?: (u: number, v: number) => V2; flip?: boolean }) {
    const holes = o.holes ?? [], out = o.out ?? 1, off = o.off ?? 0, sty = typeof o.style === 'function' ? o.style : () => o.style as Style;
    us = brk([...us, ...holes.flatMap(h => [h.u0, h.u1])], Math.min(...us), Math.max(...us)); vs = brk([...vs, ...holes.flatMap(h => [h.v0, h.v1])], Math.min(...vs), Math.max(...vs));
    const inward = o.flip ? -1 : 1, put = (u: number, v: number, s: Style) => {
      const [p, n] = surfPN(S, u, v, out, off); if (o.flip) n.forEach((_, i) => n[i] = -n[i]);
      const t = o.uvf ? o.uvf(u, v) : [0, 0]; return this.vert(p, n, s, t[0], t[1]);
    };
    const ccw = out * inward > 0;
    for (let i = 0; i + 1 < us.length; i++) for (let j = 0; j + 1 < vs.length; j++) {
      const u0 = us[i], u1 = us[i + 1], v0 = vs[j], v1 = vs[j + 1], uc = (u0 + u1) / 2, vc = (v0 + v1) / 2;
      if (holes.some(h => uc > h.u0 && uc < h.u1 && vc > h.v0 && vc < h.v1)) continue;
      const s = sty(uc, vc), a = put(u0, v0, s), b = put(u1, v0, s), c = put(u1, v1, s), d = put(u0, v1, s);
      ccw ? this.idx.push(a, b, c, a, c, d) : this.idx.push(a, c, b, a, d, c);
    }
    for (const h of holes) if (h.r > 0) for (const [cu, cv, su, sv] of [[h.u0, h.v0, 1, 1], [h.u1, h.v0, -1, 1], [h.u1, h.v1, -1, -1], [h.u0, h.v1, 1, -1]]) {
      const N = this.arc, s = sty(cu - su * 1e-4, cv + sv * h.r), k = put(cu, cv, s), ids: number[] = [];
      for (let i = 0; i <= N; i++) { const t = i / N * Math.PI / 2; ids.push(put(cu + su * h.r * (1 - Math.sin(t)), cv + sv * h.r * (1 - Math.cos(t)), s)); }
      // slivers between the straight fan sides and the curved neighbours, so no daylight shows through
      const bu = us.filter(a => (a - cu) * su >= -1e-6 && (a - cu) * su <= h.r + 1e-6).sort((a, b) => (a - b) * su), bv = vs.filter(a => (a - cv) * sv >= -1e-6 && (a - cv) * sv <= h.r + 1e-6).sort((a, b) => (a - b) * sv);
      const ev = [...bv.map(a => put(cu, a, s)), put(cu, cv + sv * h.r, s)];
      if (N > 2) for (const l of [[...bu.map(a => put(a, cv, s)), put(cu + su * h.r, cv, s)], ev]) for (let i = 0; i + 1 < l.length; i++) this.idx.push(k, l[i], l[i + 1], k, l[i + 1], l[i]);
      for (let i = 0; i < N; i++) (su * sv > 0) === ccw ? this.idx.push(k, ids[i], ids[i + 1]) : this.idx.push(k, ids[i + 1], ids[i]);
    }
  }
  /** Strip between two offsets/insets of a rounded-rect outline on S: used for seals and reveals. */
  ring(S: Surf, h: Hole, a: { in: number; off: number }, b: { in: number; off: number }, s: Style, out: 1 | -1 = 1, seg = 3, vdiv = 4) {
    const A = outline(h, a.in, seg, vdiv, this.hdiv), B = outline(h, b.in, seg, vdiv, this.hdiv), P = A.map(p => surfPN(S, p[0], p[1], out, a.off)[0]), Q = B.map(p => surfPN(S, p[0], p[1], out, b.off)[0]);
    for (let i = 0; i < A.length; i++) { const j = (i + 1) % A.length; out > 0 ? this.quad(P[i], P[j], Q[j], Q[i], s) : this.quad(P[j], P[i], Q[i], Q[j], s); }
  }
  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry(), n = this.pos.length / 3;
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    const i8 = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) i8[i * 4 + k] = Math.round(this.nrm[i * 3 + k] * 127);
    const nb = new THREE.InterleavedBuffer(i8, 4); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(nb, 3, 0, true));
    const c16 = new Uint16Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) c16[i * 4 + k] = Math.round(Math.min(1, this.col[i * 3 + k]) * 65535);
    const cb = new THREE.InterleavedBuffer(c16, 4); g.setAttribute('color', new THREE.InterleavedBufferAttribute(cb, 3, 0, true));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('aP', new THREE.BufferAttribute(Uint8Array.from(this.prm, v => Math.round(Math.min(1, v) * 255)), 4, true));
    if (this.mov.some(v => v)) g.setAttribute('aD', new THREE.Float32BufferAttribute(this.mov, 4));
    g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
  /** Appends another buffer turned half a revolution about y: used for the trailing cab car. */
  addTurned(b: Build) {
    const o = this.pos.length / 3, sw: Record<number, number> = { [E.head]: E.headR, [E.tail]: E.tailR };
    for (let i = 0; i < b.pos.length; i += 3) { this.pos.push(-b.pos[i], b.pos[i + 1], -b.pos[i + 2]); this.nrm.push(-b.nrm[i], b.nrm[i + 1], -b.nrm[i + 2]); }
    for (const v of b.uv) this.uv.push(v); for (const v of b.col) this.col.push(v); for (const i of b.idx) this.idx.push(i + o);
    for (let i = 0; i < b.prm.length; i += 4) { const k = Math.round(b.prm[i + 2] * 255); this.prm.push(b.prm[i], b.prm[i + 1], (sw[k] ?? k) / 255, b.prm[i + 3]); }
    for (let i = 0; i < b.mov.length; i += 4) b.mov[i + 3] === 1 ? this.mov.push(-b.mov[i], -b.mov[i + 1], 1 - b.mov[i + 2], 1) : this.mov.push(b.mov[i], -b.mov[i + 1], b.mov[i + 2], b.mov[i + 3]);
    return this;
  }
}

function faceN(a: V3, b: V3, c: V3): V3 {
  const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], p = c[0] - a[0], q = c[1] - a[1], r = c[2] - a[2];
  const n: V3 = [y * r - z * q, z * p - x * r, x * q - y * p], l = Math.hypot(...n) || 1; return [n[0] / l, n[1] / l, n[2] / l];
}
/** Point and outward normal on a parametric surface by finite differences. */
export function surfPN(S: Surf, u: number, v: number, out: number, off: number, e = 2e-3): [V3, V3] {
  const p = S(u, v), a = S(u - e, v), b = S(u + e, v), c = S(u, v - e), d = S(u, v + e);
  const n = faceN([0, 0, 0], [b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - c[0], d[1] - c[1], d[2] - c[2]]).map(k => k * out) as V3;
  return [[p[0] + n[0] * off, p[1] + n[1] * off, p[2] + n[2] * off], n];
}
export function brk(a: number[], lo: number, hi: number): number[] {
  const s = a.filter(v => v >= lo - 1e-6 && v <= hi + 1e-6).sort((x, y) => x - y), r: number[] = [];
  for (const v of s) if (!r.length || v - r[r.length - 1] > 1e-4) r.push(v); return r;
}
export const lin = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
function outline(h: Hole, inset: number, seg: number, vdiv: number, hdiv: number): V2[] {
  const u0 = h.u0 + inset, u1 = h.u1 - inset, v0 = h.v0 + inset, v1 = h.v1 - inset, r = Math.max(.001, h.r - inset * .6), p: V2[] = [];
  const arc = (cu: number, cv: number, a: number) => { for (let i = 0; i <= seg; i++) { const t = (a + i / seg) * Math.PI / 2; p.push([cu + Math.cos(t) * r, cv + Math.sin(t) * r]); } };
  const side = (u: number, a: number, b: number) => { for (let i = 1; i < vdiv; i++) p.push([u, a + (b - a) * i / vdiv]); };
  const flat = (v: number, a: number, b: number) => { for (let i = 1; i < hdiv; i++) p.push([a + (b - a) * i / hdiv, v]); };
  arc(u0 + r, v0 + r, 2); flat(v0, u0 + r, u1 - r); arc(u1 - r, v0 + r, 3); side(u1, v0 + r, v1 - r); arc(u1 - r, v1 - r, 0); flat(v1, u1 - r, u0 + r); arc(u0 + r, v1 - r, 1); side(u0, v1 - r, v0 + r); return p;
}

/** Cross-section curve: x(y-ordered points) resampled by arc length from sill to roof centre. */
export class Prof {
  len: number; private p: V2[] = []; private l: number[] = [];
  constructor(pts: V2[], div = 60) {
    const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal');
    for (let i = 0; i <= div * 4; i++) { const q = c.getPoint(i / (div * 4)); this.p.push([q.x, q.y]); }
    let s = 0; this.l = this.p.map((q, i) => i ? s += Math.hypot(q[0] - this.p[i - 1][0], q[1] - this.p[i - 1][1]) : 0); this.len = s;
  }
  at(v: number): V2 {
    if (v <= 0) { const a = this.p[0], b = this.p[1], k = v / (this.l[1] || 1); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
    if (v >= this.len) { const q = this.p[this.p.length - 1]; return [q[0] - (v - this.len), q[1]]; }
    let lo = 0, hi = this.l.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; this.l[m] <= v ? lo = m : hi = m; }
    const k = (v - this.l[lo]) / (this.l[hi] - this.l[lo] || 1), a = this.p[lo], b = this.p[hi]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  }
  /** Arc length at which the side reaches height y. */
  vy(y: number): number { let lo = 0, hi = this.p.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; this.p[m][1] <= y ? lo = m : hi = m; } const a = this.p[lo], b = this.p[hi]; return this.l[lo] + (this.l[hi] - this.l[lo]) * THREE.MathUtils.clamp((y - a[1]) / (b[1] - a[1] || 1), 0, 1); }
  xy(y: number): number { return this.at(this.vy(y))[0]; }
  /** Closed right-to-left outline for bulkheads and gangway frames, inset by d. */
  outline(n: number, d = 0): V2[] { const r: V2[] = []; for (let i = 0; i <= n; i++) { const [x, y] = this.at(this.len * i / n); r.push([Math.max(0, x - d), i === 0 ? y : y - d * (y > 3 ? 1 : 0)]); } const l = r.slice(0, -1).reverse().map(([x, y]) => [-x, y] as V2); return [...r, ...l]; }
}

export interface Uni { uE: { value: Float32Array }; uDoor: { value: THREE.Vector2 }; uWheel: { value: number }; uOut: { value: number } }
/** Tiling height map: R moulded plastic grain, G woven fabric, B anti-slip floor studs. */
let detailTex: THREE.CanvasTexture | null = null, detailUsers = 0;
export function detail(): THREE.CanvasTexture {
  if (detailTex) return detailTex;
  const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d')!, im = g.createImageData(N, N); let r = 12345; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  // grain: distance to scattered points on a torus (worley), which reads as leather-moulded ABS
  const G = 32, pt = Array.from({ length: G * G }, () => [rnd(), rnd()]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const cx = x / N * G, cy = y / N * G, ix = Math.floor(cx), iy = Math.floor(cy); let d1 = 9, d2 = 9;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const q = pt[((iy + j + G) % G) * G + (ix + i + G) % G], d = Math.hypot(ix + i + q[0] - cx, iy + j + q[1] - cy); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    const wx = Math.sin(x / N * Math.PI * 64), wy = Math.sin(y / N * Math.PI * 64), w = ((x >> 2) + (y >> 2)) & 1 ? wx * wx : wy * wy, sx = (x % 64) - 32, sy = (y % 64) - 32, k = (y * N + x) * 4;
    im.data[k] = Math.min(1, (d2 - d1) * 1.8) * 255; im.data[k + 1] = w * 255; im.data[k + 2] = THREE.MathUtils.clamp((22 - Math.hypot(sx, sy)) / 5, 0, 1) * 255; im.data[k + 3] = 255;
  }
  g.putImageData(im, 0, 0); detailTex = new THREE.CanvasTexture(cv); detailTex.wrapS = detailTex.wrapT = THREE.RepeatWrapping; detailTex.anisotropy = 4; return detailTex;
}
export const retainDetail = () => { detailUsers++; };
export const releaseDetail = () => { if (--detailUsers <= 0 && detailTex) { detailTex.dispose(); detailTex = null; detailUsers = 0; } };
export const makeUniforms = (): Uni => ({ uE: { value: new Float32Array(E.count) }, uDoor: { value: new THREE.Vector2() }, uWheel: { value: 0 }, uOut: { value: .06 } });

/** The one material recipe. Extra options select map, transparency and so on. */
export function uber(u: Uni, o: THREE.MeshStandardMaterialParameters & { glass?: boolean; moves?: boolean; bump?: boolean } = {}): THREE.MeshStandardMaterial {
  const { glass, moves, bump, ...p } = o, m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, ...(glass ? { transparent: true, depthWrite: false } : {}), ...p });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); if (bump) s.uniforms.uDet = { value: detail() };
    const mv = moves ? 1 : 0;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aP; ${mv ? 'attribute vec4 aD; uniform vec2 uDoor; uniform float uWheel, uOut;' : ''} uniform float uE[${E.count}];
      varying vec4 vP; varying vec3 vL, vN; varying float vEm;`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      ${mv ? 'float wc = 1., ws = 0.; if (aD.w > 1.5) { wc = cos(uWheel); ws = sin(uWheel); objectNormal.yz = vec2(wc * objectNormal.y - ws * objectNormal.z, ws * objectNormal.y + wc * objectNormal.z); }' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      ${mv ? `if (aD.w > 1.5) { vec2 q = transformed.yz - aD.xy; transformed.yz = aD.xy + vec2(wc * q.x - ws * q.y, ws * q.x + wc * q.y); }
      else if (aD.w > .5) { float op = aD.z > .5 ? uDoor.y : uDoor.x; transformed.x += aD.x * uOut * smoothstep(0., .14, op); transformed.z += aD.y * smoothstep(uOut > 0. ? .1 : 0., 1., op); }` : ''}
      int kd = int(aP.z * 255. + .5); vEm = uE[kd] * aP.w; vP = aP; vL = position; vN = normal;
      if (kd == ${E.saloon}) vEm *= .8 + .2 * normal.y + .05 * normal.z;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vP; varying vec3 vL, vN; varying float vEm; ${bump ? 'uniform sampler2D uDet;' : ''}
      float h2(vec2 p) { p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
      float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + 1.), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float kd = floor(vP.z * 255. + .5), rAdd = 0.;
      vec3 em0 = diffuseColor.rgb; if (kd > 10.5 && kd < 40.5) diffuseColor.rgb *= mix(.13, .35, clamp(vEm, 0., 1.));
      ${glass ? 'diffuseColor.a = vP.w;' : `
      if (kd == ${E.paint}.) {
        float g = n2(vec2(vL.z * 9., vL.y * .7 + vL.x)) * .6 + n2(vec2(vL.z * 1.3, vL.y * 2.5)) * .4;
        float lo = smoothstep(1.35, .45, vL.y), hi = smoothstep(3.4, 3.8, vL.y);
        float d = lo * (.10 + .55 * g * g) + hi * (.10 + .3 * g) + .05 * g; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.10, .085, .07), d * .75); rAdd = d * .5;
      } else if (kd == ${E.under}.) {
        float g = n2(vec2(vL.z * 6. + vL.x * 3., vL.y * 6.)) * .6 + n2(vec2(vL.z * 1.1, vL.y * 1.7 + vL.x)) * .4;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.07, .057, .045), .12 + .28 * g); rAdd = .15 * g;
      }`}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vP.x + rAdd, .04, 1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vP.y;')
      .replace('#include <normal_fragment_maps>', bump ? `#include <normal_fragment_maps>
      if ((kd == ${E.cab}. || kd == ${E.saloon}.) && vP.x > .58 && vP.y < .5) {
        vec3 an = abs(vN); vec2 q = an.y > an.x && an.y > an.z ? vL.xz : an.x > an.z ? vL.zy : vL.xy;
        bool cloth = vP.x > .83 && vP.x < .87, flr = vP.x > .885; vec4 ch = cloth ? vec4(0, 1, 0, 0) : flr ? vec4(0, 0, 1, 0) : vec4(1, 0, 0, 0); q *= cloth ? 9. : flr ? 11. : 7.;
        float k = cloth ? .0011 : flr ? .0010 : .00035, h0 = dot(texture2D(uDet, q), ch); vec2 dh = k * vec2(dot(texture2D(uDet, q + dFdx(q)), ch) - h0, dot(texture2D(uDet, q + dFdy(q)), ch) - h0);
        vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1);
        normal = normalize(abs(dt) * normal - sign(dt) * (dh.x * r1 + dh.y * r2)); diffuseColor.rgb *= .93 + .1 * h0;
      }` : '#include <normal_fragment_maps>')
      .replace('#include <emissivemap_fragment>', glass ? '' : 'totalEmissiveRadiance += (kd > 10.5 && kd < 40.5 ? em0 : diffuseColor.rgb) * vEm;')
      .replace('#include <aomap_fragment>', `float occ = kd == ${E.saloon}. ? .42 : kd == ${E.cab}. ? .5 : 1.;
      reflectedLight.directDiffuse *= occ; reflectedLight.indirectDiffuse *= occ; reflectedLight.directSpecular *= occ; reflectedLight.indirectSpecular *= occ;`);
  };
  m.customProgramCacheKey = () => `renfe-${glass ? 1 : 0}${moves ? 1 : 0}${bump ? 1 : 0}`;
  return m;
}

/** Canvas with a texture. draw() repaints and uploads. */
export class Paint {
  cv: HTMLCanvasElement; g: CanvasRenderingContext2D; tex: THREE.CanvasTexture;
  constructor(public w: number, public h: number, mip = true) {
    this.cv = document.createElement('canvas'); this.cv.width = w; this.cv.height = h; this.g = this.cv.getContext('2d', { willReadFrequently: !mip })!; // repainted all the time: kept in main memory, so that a half-drawn picture never reaches the train
    this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    
  }
  /** uv rect [u0, v0, u1, v1] for a pixel rect, for Build.quad. */
  uv(x: number, y: number, w: number, h: number): [number, number, number, number] { return [x / this.w, 1 - (y + h) / this.h, (x + w) / this.w, 1 - y / this.h]; }
}
export function text(g: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, c: string, o: { a?: CanvasTextAlign; w?: number; max?: number; f?: string; i?: boolean } = {}) {
  g.font = `${o.i ? 'italic ' : ''}${o.w ?? 600} ${px}px ${o.f ?? '"Helvetica Neue", Arial, sans-serif'}`; g.textAlign = o.a ?? 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x, y, o.max);
}
/** Cercanías roundel: red disc with the white reversed-C arrow. */
export function cercanias(g: CanvasRenderingContext2D, x: number, y: number, r: number, fg = '#e2231a', bg = '#ffffff') {
  g.save(); g.translate(x, y); g.fillStyle = fg; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
  g.strokeStyle = bg; g.lineWidth = r * .3; g.beginPath(); g.arc(0, r * .04, r * .46, -Math.PI * .5, Math.PI * .98); g.stroke();
  g.fillStyle = bg; g.beginPath(); g.moveTo(-r * .48, -r * .42); g.lineTo(r * .06, -r * .78); g.lineTo(r * .06, -r * .06); g.closePath(); g.fill();
  g.restore();
}
/** Hand-drawn approximation of the lower-case Renfe wordmark, width about 3.1 h. */
export function renfeLogo(g: CanvasRenderingContext2D, x: number, y: number, h: number, c: string) {
  g.save(); g.translate(x, y); g.scale(h / 10, h / 10); g.strokeStyle = c; g.lineWidth = 1.5; g.lineCap = 'butt'; g.lineJoin = 'round';
  const p = (f: () => void) => { g.beginPath(); f(); g.stroke(); };
  p(() => { g.moveTo(-15, 4); g.lineTo(-15, -1); g.quadraticCurveTo(-15, -3.2, -12.6, -3.2); g.lineTo(-11.4, -3.2); });
  p(() => { g.moveTo(-9.6, .3); g.lineTo(-3.8, .3); g.bezierCurveTo(-3.8, -4.6, -9.8, -4.4, -9.8, .4); g.bezierCurveTo(-9.8, 4.4, -6, 3.8, -4.2, 3.2); });
  p(() => { g.moveTo(-1.6, 4); g.lineTo(-1.6, -1); g.bezierCurveTo(-1.6, -4.1, 4, -4.1, 4, -.6); g.lineTo(4, 4); });
  p(() => { g.moveTo(5.4, 7); g.bezierCurveTo(8, 7.4, 8, 4, 8, 1); g.lineTo(8, -3); g.bezierCurveTo(8, -7, 9.6, -7.4, 11.6, -7); g.moveTo(5.9, -2.6); g.lineTo(11, -2.6); });
  p(() => { g.moveTo(11.8, .3); g.lineTo(17.6, .3); g.bezierCurveTo(17.6, -4.6, 11.6, -4.4, 11.6, .4); g.bezierCurveTo(11.6, 4.4, 15.4, 3.8, 17.2, 3.2); }); g.restore();
}
