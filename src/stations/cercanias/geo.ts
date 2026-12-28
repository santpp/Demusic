import * as THREE from 'three';
import type { StationCtx } from '../../types';

/** Station coordinates: d = right of the player's track, y = above rail top, a = metres ahead of the station centre. */
export type P3 = [d: number, y: number, a: number];
export type RGB = [number, number, number];
export type Prof = [d: number, y: number, u?: number, c?: number][];
export type Dir = 'L' | 'R' | 'F' | 'B' | 'U' | 'D';
export interface Lamp { d: number; y: number; a0: number; a1: number; i: number }
/** Rectangle in an atlas, 0..1, y down. */
export type UV = [x0: number, y0: number, x1: number, y1: number];
export const rgb = (h: number, k = 1): RGB => [((h >> 16) & 255) / 255 * k, ((h >> 8) & 255) / 255 * k, (h & 255) / 255 * k];
export const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const lin = (c: number) => (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
const LIN = new Uint8Array(1025); for (let i = 0; i < 1025; i++) LIN[i] = Math.round(lin(i / 1024) * 255);

const STEP = 1, HALF = 340;
/** Track-following space with cached frames. */
export class Space {
  private f: Float64Array; private k: Float32Array; private lock: number[] | null = null; /** Lets unbend work inside rigid as well. */ exact = false; readonly n = Math.round((2 * HALF) / STEP) + 1;
  constructor(readonly c: StationCtx) {
    this.f = new Float64Array(this.n * 6); this.k = new Float32Array(this.n);
    for (let i = 0; i < this.n; i++) { const f = c.frame(c.station.s - HALF + i * STEP), rl = Math.hypot(f.r.x, f.r.z) || 1; this.f.set([f.p.x, f.p.y, f.p.z, f.r.x / rl, f.r.z / rl, 0], i * 6); }
    const w = 12; for (let i = 0; i < this.n; i++) { const a = Math.max(0, i - w) * 6, b = Math.min(this.n - 1, i + w) * 6, f = this.f; this.k[i] = Math.atan2(f[a + 3] * f[b + 4] - f[a + 4] * f[b + 3], f[a + 3] * f[b + 3] + f[a + 4] * f[b + 4]) / ((b - a) / 6 * STEP); }
  }
  /** Curvature of the player's track, 1 / radius, positive when it turns right. */
  bend(a: number) { return this.k[Math.min(this.n - 1, Math.max(0, Math.round((a + HALF) / STEP)))]; }
  /** Tightest curvature between two points. */
  sharp(a0: number, a1: number) { let m = 0; for (let a = a0; a < a1 + 4; a += 4) m = Math.max(m, Math.abs(this.bend(Math.min(a, a1)))); return m; }
  /** Longest straight piece that still looks round. */
  chord(a0: number, a1: number) { const k = this.sharp(a0, a1); return k > 1 / 700 ? 2 : k > 1 / 1600 ? 10 / 3 : 5; }
  /** Everything built inside f stands on straight axes, tangent to the track at a: buildings and bridges are not bent. */
  rigid(a: number, f: () => void) { const o = [0, 0, 0, 0, 0], p = [0, 0, 0, 0, 0]; this.lock = null; this.at(0, 0, a + 2, p); this.at(0, 0, a, o); this.lock = [...o, a, (p[1] - o[1]) / 2]; f(); this.lock = null; }
  /** The same, in small steps. */
  *rigidly(a: number, f: () => Generator<void, void>): Generator<void, void> { const o = [0, 0, 0, 0, 0], p = [0, 0, 0, 0, 0]; this.lock = null; this.at(0, 0, a + 2, p); this.at(0, 0, a, o); this.lock = [...o, a, (p[1] - o[1]) / 2]; yield* f(); this.lock = null; }
  /** Bent coordinates of a point given on the straight axes through a. */
  /** Origin of the straight axes in use, for stations that ask for exact places. */
  get origin() { return this.exact && this.lock ? this.lock[5] : undefined; }
  unbend(d: number, a: number, at: number): [d: number, a: number] { if (this.exact && this.lock) at = this.lock[5];
    const L = this.lock; if (this.exact) this.lock = null; const o = [0, 0, 0, 0, 0], q = [0, 0, 0, 0, 0]; this.at(0, 0, at, o); const x = o[0] + o[3] * d + o[4] * (a - at), z = o[2] + o[4] * d - o[3] * (a - at); let s = a;
    for (let i = 0; i < 4; i++) { this.at(0, 0, s, q); s += (x - q[0]) * q[4] - (z - q[2]) * q[3]; } this.at(0, 0, s, q); this.lock = L; return [(x - q[0]) * q[3] + (z - q[2]) * q[4], s];
  }
  /** World position. out receives x, y, z, rx, rz. */
  at(d: number, y: number, a: number, o: number[]) {
    const L = this.lock; if (L) { const w = a - L[5]; o[0] = L[0] + L[3] * d + L[4] * w; o[1] = L[1] + L[6] * w + y; o[2] = L[2] + L[4] * d - L[3] * w; o[3] = L[3]; o[4] = L[4]; return; }
    const u = Math.min(this.n - 1.001, Math.max(0, (a + HALF) / STEP)), i = Math.floor(u), t = u - i, f = this.f, k = i * 6;
    const rx = f[k + 3] + (f[k + 9] - f[k + 3]) * t, rz = f[k + 4] + (f[k + 10] - f[k + 4]) * t;
    o[0] = f[k] + (f[k + 6] - f[k]) * t + rx * d; o[1] = f[k + 1] + (f[k + 7] - f[k + 1]) * t + y; o[2] = f[k + 2] + (f[k + 8] - f[k + 2]) * t + rz * d; o[3] = rx; o[4] = rz;
  }
}

/** Small reusable mesh in local metres: x right, y up, z towards the rear of the train. */
export interface Tmpl { p: number[]; n: number[]; uv: number[]; c: number[]; i: number[] }
class Part { p: number[] = []; n: number[] = []; uv: number[] = []; c: number[] = []; l: number[] = []; i: number[] = []; get nv() { return this.p.length / 3; } }
export interface Opt { col?: RGB; lit?: number; uv?: UV; cols?: RGB[] }

export class Builder {
  readonly parts = new Map<string, Part>(); private o = [0, 0, 0, 0, 0]; private o2 = [0, 0, 0, 0, 0];
  /** While true, new faces ignore the sun and use only their baked light. */
  indoor = false; /** Rounded edges and fine parts, for what the player sees from close by. */ fine = false; inside: ((a: number, y: number) => boolean) | null = null; ambient = .3; readonly lamps: Lamp[] = []; private grid = new Map<number, Lamp[]>();
  /** Name boards hung so far: across, along, half their length along the platform. */ readonly names: [number, number, number][] = [];
  constructor(readonly sp: Space, readonly q: number) {}
  addLamp(l: Lamp) { this.lamps.push(l); for (let k = Math.floor((l.a0 - 16) / 12); k <= Math.floor((l.a1 + 16) / 12); k++) { let g = this.grid.get(k); if (!g) this.grid.set(k, (g = [])); g.push(l); } }
  /** Baked light from strip lamps running along the track. */
  light(d: number, y: number, a: number, nd: number, ny: number, na = 0) {
    let e = this.ambient * (.8 + .2 * ny); const g = this.grid.get(Math.floor(a / 12)); if (!g) return e;
    for (const l of g) {
      const x = l.d - d, h = l.y - y, r2 = x * x + h * h + .25, over = a < l.a0 ? l.a0 - a : a > l.a1 ? a - l.a1 : 0, r = Math.sqrt(r2);
      const cos = (x * nd + h * ny) / r, f = 1 / (1 + (over * over) / 9);
      e += l.i * f * (Math.max(0, cos) * .85 + .15 + (na && !cos ? .35 : 0)) / (r + over * .4 + .6);
    }
    return Math.min(1.5, e);
  }
  part(m: string) { let p = this.parts.get(m); if (!p) this.parts.set(m, (p = new Part())); return p; }
  /** `own`: light given by hand; from .65 up it is a lamp, a sign or a window rather than a lit surface, marked by adding 8. */
  private col(p: Part, c: RGB, own: number | undefined, lit: () => number, a: number, y: number) { for (let k = 0; k < 3; k++) p.c.push(LIN[Math.round(Math.min(1, Math.max(0, c[k])) * 1024)]); const l = own !== undefined && own >= .65 ? Math.min(3, own) + 8 : Math.min(3, Math.max(0, own ?? lit())); p.l.push(this.indoor || this.inside?.(a, y) ? -l - .001 : l); }
  /** Quad, counter-clockwise when seen from its front. */
  quad(m: string, A: P3, B: P3, C: P3, D: P3, o: Opt = {}) {
    const p = this.part(m), b = p.nv, uv = o.uv ?? [0, 0, 1, 1], pts = [A, B, C, D], w: number[] = [], tmp = this.o;
    for (const q of pts) { this.sp.at(q[0], q[1], q[2], tmp); w.push(tmp[0], tmp[1], tmp[2]); }
    let ux = w[3] - w[0], uy = w[4] - w[1], uz = w[5] - w[2]; const vx = w[9] - w[0], vy = w[10] - w[1], vz = w[11] - w[2];
    if (Math.abs(ux) + Math.abs(uy) + Math.abs(uz) < 1e-6) { ux = w[6] - w[0]; uy = w[7] - w[1]; uz = w[8] - w[2]; }
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const nd = nx * tmp[3] + nz * tmp[4], na = nx * tmp[4] - nz * tmp[3];
    const U = [uv[0], uv[2], uv[2], uv[0]], V = [uv[3], uv[3], uv[1], uv[1]];
    for (let k = 0; k < 4; k++) { const q = pts[k]; p.p.push(w[k * 3], w[k * 3 + 1], w[k * 3 + 2]); p.n.push(nx, ny, nz); p.uv.push(U[k], 1 - V[k]); this.col(p, o.cols?.[k] ?? o.col ?? [1, 1, 1], o.lit, () => this.light(q[0], q[1], q[2], nd, ny, na), q[2], q[1]); }
    p.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  /** Extrude a cross-section along the track. The visible side is on the left when walking along the profile (looking ahead, right is +d). */
  sweep(m: string, prof: Prof | ((a: number) => Prof), a0: number, a1: number, o: { col?: RGB; step?: number; vs?: number; v0?: number; smooth?: boolean; lit?: number; wall?: boolean } = {}) {
    if (a1 - a0 < .01) return; const fn = typeof prof === 'function' ? prof : () => prof, P = this.part(m), st = Math.min(o.step ?? 5, this.q < 1 ? 5 : this.sp.chord(a0, a1)) * (this.q < 1 ? 1.8 : 1), cut = [a0], vs = o.vs ?? .25, col = o.col ?? [1, 1, 1], tmp = this.o;
    for (let k = Math.floor(a0 / st) + 1; k * st < a1 - st * .15; k++) if (k * st > a0 + st * .15) cut.push(k * st); cut.push(a1); // common grid, so that neighbouring strips share their corners
    const base = P.nv, seg = cut.length - 1; let row = 0;
    for (let s = 0; s <= seg; s++) {
      const a = cut[s], q = fn(a), n = q.length, N: [number, number][] = [];
      for (let k = 0; k + 1 < n; k++) { const x = q[k + 1][0] - q[k][0], y = q[k + 1][1] - q[k][1], l = Math.hypot(x, y) || 1; N.push([-y / l, x / l]); }
      const ring = n > 3 && Math.hypot(q[0][0] - q[n - 1][0], q[0][1] - q[n - 1][1]) < 1e-4; let u = 0; row = 0;
      for (let k = 0; k + 1 < n; k++) for (let e = 0; e < 2; e++) {
        const c = q[k + e]; let nn = N[k];
        if (o.smooth) { const z = e ? k + 1 : k - 1, m2 = N[ring ? (z + n - 1) % (n - 1) : Math.min(n - 2, Math.max(0, z))], x = nn[0] + m2[0], y = nn[1] + m2[1], l = Math.hypot(x, y) || 1; nn = [x / l, y / l]; }
        if (e) u += Math.hypot(c[0] - q[k][0], c[1] - q[k][1]) * vs;
        this.sp.at(c[0], c[1], a, tmp); P.p.push(tmp[0], tmp[1], tmp[2]); P.n.push(nn[0] * tmp[3], nn[1], nn[0] * tmp[4]); if (o.wall) P.uv.push(a * vs, c[2] ?? c[1] * vs); else P.uv.push(c[2] ?? u, (a + (o.v0 ?? 0)) * vs);
        const kc = c[3] ?? 1; this.col(P, [col[0] * kc, col[1] * kc, col[2] * kc], o.lit, () => this.light(c[0], c[1], a, nn[0], nn[1]), a, c[1]); row++;
      }
      if (s) for (let k = 0; k < row; k += 2) { const p0 = base + (s - 1) * row + k, p1 = base + s * row + k; P.i.push(p0, p0 + 1, p1 + 1, p0, p1 + 1, p1); }
    }
  }
  /** Add a template with its origin at the given point; ry in radians (0 faces the way the train travels). */
  add(m: string, t: Tmpl, d: number, y: number, a: number, o: { ry?: number; sc?: number | [number, number, number]; col?: RGB; lit?: number } = {}) {
    const P = this.part(m), b = P.nv, w = this.o2, c = Math.cos(o.ry ?? 0), s = Math.sin(o.ry ?? 0), S = typeof o.sc === 'number' ? [o.sc, o.sc, o.sc] : o.sc ?? [1, 1, 1], T = o.col ?? [1, 1, 1];
    this.sp.at(d, y, a, w); const rx = w[3], rz = w[4], ox = w[0], oy = w[1], oz = w[2]; // right = (rx, rz), back = (-rz, rx)
    for (let k = 0; k < t.p.length; k += 3) {
      const x0 = t.p[k] * S[0], y0 = t.p[k + 1] * S[1], z0 = t.p[k + 2] * S[2], x = x0 * c + z0 * s, z = -x0 * s + z0 * c, nx0 = t.n[k], nz0 = t.n[k + 2], nx = nx0 * c + nz0 * s, nz = -nx0 * s + nz0 * c, ny = t.n[k + 1];
      P.p.push(ox + x * rx - z * rz, oy + y0, oz + x * rz + z * rx); P.n.push(nx * rx - nz * rz, ny, nx * rz + nz * rx);
      this.col(P, [t.c[k] * T[0], t.c[k + 1] * T[1], t.c[k + 2] * T[2]], o.lit, () => this.light(d + x, y + y0, a - z, nx, ny, nz), a - z, y + y0);
    }
    for (const u of t.uv) P.uv.push(u); for (const i of t.i) P.i.push(b + i);
  }
  /** Axis-aligned box; y is its base. uvs in metres * us. */
  box(m: string, d: number, y: number, a: number, w: number, h: number, l: number, o: { col?: RGB; ry?: number; lit?: number; us?: number; skip?: string } = {}) { this.add(m, boxT(w, h, l, o.us ?? 0, o.skip ?? ''), d, y, a, o); }
  /** Beam between two points in station coordinates. */
  beam(m: string, A: P3, B: P3, w: number, h: number, o: { col?: RGB; lit?: number } = {}) {
    const lat = Math.abs(B[0] - A[0]) >= Math.abs(B[2] - A[2]), e = w / 2, k = h / 2, s = (p: P3, x: number, y: number): P3 => (lat ? [p[0], p[1] + y, p[2] + x] : [p[0] + x, p[1] + y, p[2]]);
    const vert = Math.abs(B[1] - A[1]) > Math.max(Math.abs(B[0] - A[0]), Math.abs(B[2] - A[2])) * 2.2, f = vert ? (p: P3, x: number, y: number): P3 => [p[0] + x, p[1], p[2] + y] : s;
    const c: P3[] = [], C: [number, number][] = [[-e, -k], [e, -k], [e, k], [-e, k]]; for (const [x, y] of C) c.push(f(A, x, y)); for (const [x, y] of C) c.push(f(B, x, y));
    // orient so that faces point outwards
    const ax = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], u = [c[1][0] - c[0][0], c[1][1] - c[0][1], c[1][2] - c[0][2]], v = [c[3][0] - c[0][0], c[3][1] - c[0][1], c[3][2] - c[0][2]];
    const det = ax[0] * (u[1] * v[2] - u[2] * v[1]) - ax[1] * (u[0] * v[2] - u[2] * v[0]) + ax[2] * (u[0] * v[1] - u[1] * v[0]);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; if (det < 0) this.quad(m, c[i], c[j], c[j + 4], c[i + 4], o); else this.quad(m, c[j], c[i], c[i + 4], c[j + 4], o); }
  }
  /** Round tube through station points, following the curve between them if told to. */
  pipe(m: string, P: P3[], rad: number, o: { col?: RGB; lit?: number; seg?: number; bend?: boolean } = {}) {
    if (this.q < 1) { for (let i = 0; i + 1 < P.length; i++) this.beam(m, P[i], P[i + 1], rad * 2, rad * 2, o); return; }
    if (o.bend) { const q: P3[] = [P[0]]; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], n = Math.max(1, Math.ceil(Math.abs(b[2] - a[2]) / this.sp.chord(Math.min(a[2], b[2]), Math.max(a[2], b[2])) - .01)); for (let k = 1; k <= n; k++) q.push([0, 1, 2].map(j => a[j] + (b[j] - a[j]) * k / n) as P3); } P = q; }
    const w = this.o2, O = P[0], W = P.map(p => { this.sp.at(p[0], p[1], p[2], w); return [w[0], w[1], w[2]] as [number, number, number]; }), t = pipeT(W, rad, o.seg ?? (this.fine ? (rad > .035 ? 16 : 12) : 6)), g = this.part(m), b = g.nv, per = t.p.length / 3 / W.length; this.sp.at(O[0], O[1], O[2], w);
    for (let k = 0; k < t.p.length / 3; k++) { const p = P[Math.min(P.length - 1, Math.floor(k / per))], nx = t.n[k * 3], ny = t.n[k * 3 + 1], nz = t.n[k * 3 + 2]; g.p.push(t.p[k * 3], t.p[k * 3 + 1], t.p[k * 3 + 2]); g.n.push(nx, ny, nz); g.uv.push(0, 0); this.col(g, o.col ?? [1, 1, 1], o.lit, () => this.light(p[0], p[1], p[2], nx * w[3] + nz * w[4], ny, nx * w[4] - nz * w[3]), p[2], p[1]); }
    for (const i of t.i) g.i.push(b + i);
  }
  /** Box with rounded edges at high quality, a plain one otherwise. */
  rbox(m: string, d: number, y: number, a: number, w: number, h: number, l: number, o: { col?: RGB; ry?: number; lit?: number; r?: number } = {}) { this.add(m, this.fine ? bevT(w, h, l, o.r) : boxT(w, h, l), d, y, a, o); }
  /** Tube along the track. */
  tube(m: string, d: (a: number) => number, y: number, a0: number, a1: number, rad: number, o: { col?: RGB; seg?: number } = {}) { const n = this.fine ? o.seg ?? 10 : this.q ? 6 : 4; this.sweep(m, a => Array.from({ length: n + 1 }, (_, i) => { const t = Math.PI * (1 - 2 * i / n) + (n < 5 ? Math.PI / 4 : 0); return [d(a) + Math.cos(t) * rad, y + Math.sin(t) * rad]; }), a0, a1, { col: o.col, smooth: n > 5 }); }
  /** Upright flat panel centred on (d, y, a) facing a direction. */
  panel(m: string, d: number, y: number, a: number, w: number, h: number, dir: Dir, o: Opt = {}) {
    const e = w / 2, k = h / 2;
    if (dir === 'R') this.quad(m, [d, y - k, a - e], [d, y - k, a + e], [d, y + k, a + e], [d, y + k, a - e], o);
    else if (dir === 'L') this.quad(m, [d, y - k, a + e], [d, y - k, a - e], [d, y + k, a - e], [d, y + k, a + e], o);
    else if (dir === 'B') this.quad(m, [d - e, y - k, a], [d + e, y - k, a], [d + e, y + k, a], [d - e, y + k, a], o);
    else if (dir === 'F') this.quad(m, [d + e, y - k, a], [d - e, y - k, a], [d - e, y + k, a], [d + e, y + k, a], o);
    else if (dir === 'U') this.quad(m, [d - e, y, a - k], [d + e, y, a - k], [d + e, y, a + k], [d - e, y, a + k], o);
    else this.quad(m, [d + e, y, a - k], [d - e, y, a - k], [d - e, y, a + k], [d + e, y, a + k], o);
  }
  both(m: string, d: number, y: number, a: number, w: number, h: number, dir: Dir, o: Opt = {}, gap = .06) {
    const op: Dir = dir === 'R' ? 'L' : dir === 'L' ? 'R' : dir === 'F' ? 'B' : 'F', s = dir === 'R' ? [1, 0] : dir === 'L' ? [-1, 0] : dir === 'F' ? [0, 1] : [0, -1], g = gap / 2;
    this.panel(m, d + s[0] * g, y, a + s[1] * g, w, h, dir, o); this.panel(m, d - s[0] * g, y, a - s[1] * g, w, h, op, o);
  }
  tris() { let n = 0; for (const p of this.parts.values()) n += p.i.length / 3; return n; }
  *meshes(mat: (k: string) => THREE.Material | null, shadow: (k: string) => boolean): Generator<void, THREE.Mesh[]> {
    const out: THREE.Mesh[] = [];
    for (const [k, p] of this.parts) {
      const m = mat(k); if (!m || !p.i.length) continue; const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p.p), 3)); const n = new Int8Array(p.n.length); for (let i = 0; i < n.length; i++) n[i] = Math.round(p.n[i] * 127);
      g.setAttribute('normal', new THREE.BufferAttribute(n, 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.uv), 2));
      g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(p.c), 3, true)); g.setAttribute('lit', new THREE.BufferAttribute(new Float32Array(p.l), 1));
      g.setIndex(p.nv > 65535 ? new THREE.BufferAttribute(new Uint32Array(p.i), 1) : new THREE.BufferAttribute(new Uint16Array(p.i), 1)); g.computeBoundingSphere();
      for (const x of p.i.length > 90000 ? slices(g, p.i, 60) : [g]) { const me = new THREE.Mesh(x, m); me.name = k; me.castShadow = shadow(k); me.receiveShadow = true; me.matrixAutoUpdate = false; out.push(me); }
      yield;
    }
    return out;
  }
}

/** Cuts a big mesh into lengths of about `step` metres that share their vertices, so that the view and the shadow map skip what lies outside them. */
function slices(g: THREE.BufferGeometry, ix: number[], step: number) {
  const P = g.attributes.position.array, box = new THREE.Box3().setFromBufferAttribute(g.attributes.position as THREE.BufferAttribute), k = box.max.x - box.min.x > box.max.z - box.min.z ? 0 : 2, cut = new Map<number, number[]>(), v = new THREE.Vector3();
  for (let i = 0; i < ix.length; i += 3) { const c = Math.floor((P[ix[i] * 3 + k] + P[ix[i + 1] * 3 + k] + P[ix[i + 2] * 3 + k]) / 3 / step); let l = cut.get(c); if (!l) cut.set(c, (l = [])); l.push(ix[i], ix[i + 1], ix[i + 2]); }
  return [...cut.values()].map(l => { const o = new THREE.BufferGeometry(); for (const n in g.attributes) o.setAttribute(n, g.attributes[n]); o.setIndex(P.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(l), 1) : new THREE.BufferAttribute(new Uint16Array(l), 1)); const b = new THREE.Box3(); for (const i of l) b.expandByPoint(v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])); const s = b.getBoundingSphere(new THREE.Sphere()); s.radius += .5; o.boundingSphere = s; return o; });
}
const boxCache = new Map<string, Tmpl>();
/** Box template with its base at y = 0. skip lists faces to omit: u d l r f b. */
export function boxT(w: number, h: number, l: number, us = 0, skip = ''): Tmpl {
  const key = `${w.toFixed(3)},${h.toFixed(3)},${l.toFixed(3)},${us},${skip}`, hit = boxCache.get(key); if (hit) return hit;
  const x = w / 2, z = l / 2, t: Tmpl = { p: [], n: [], uv: [], c: [], i: [] };
  const F: [string, number[], number[], number, number][] = [
    ['b', [0, 0, 1], [-x, 0, z, x, 0, z, x, h, z, -x, h, z], w, h], ['f', [0, 0, -1], [x, 0, -z, -x, 0, -z, -x, h, -z, x, h, -z], w, h],
    ['r', [1, 0, 0], [x, 0, z, x, 0, -z, x, h, -z, x, h, z], l, h], ['l', [-1, 0, 0], [-x, 0, -z, -x, 0, z, -x, h, z, -x, h, -z], l, h],
    ['u', [0, 1, 0], [-x, h, z, x, h, z, x, h, -z, -x, h, -z], w, l], ['d', [0, -1, 0], [-x, 0, -z, x, 0, -z, x, 0, z, -x, 0, z], w, l]];
  for (const [k, n, p, a, b] of F) {
    if (skip.includes(k)) continue; const o = t.p.length / 3; t.p.push(...p); for (let i = 0; i < 4; i++) { t.n.push(...n); t.c.push(1, 1, 1); }
    const U = us ? a * us : 1, V = us ? b * us : 1; t.uv.push(0, 0, U, 0, U, V, 0, V); t.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  if (boxCache.size > 4000) boxCache.clear(); boxCache.set(key, t); return t;
}
/** Box with rounded edges of radius r: the normals run round the corners. Base at y = 0. */
export function bevT(w: number, h: number, l: number, r = .012): Tmpl {
  r = Math.min(r, w * .3, h * .3, l * .3); const key = `r${w.toFixed(3)},${h.toFixed(3)},${l.toFixed(3)},${r.toFixed(4)}`, hit = boxCache.get(key); if (hit) return hit;
  const H = [w / 2, h / 2, l / 2], t: Tmpl = { p: [], n: [], uv: [], c: [], i: [] }, id = (x: number, s: number[]) => x * 8 + (s[0] > 0 ? 1 : 0) + (s[1] > 0 ? 2 : 0) + (s[2] > 0 ? 4 : 0);
  for (let x = 0; x < 3; x++) for (let c = 0; c < 8; c++) { const s = [c & 1 ? 1 : -1, c & 2 ? 1 : -1, c & 4 ? 1 : -1]; t.p.push(...s.map((v, i) => v * (i === x ? H[i] : H[i] - r) + (i === 1 ? H[1] : 0))); t.n.push(...s.map((v, i) => (i === x ? v : 0))); t.uv.push(0, 0); t.c.push(1, 1, 1); }
  const tri = (a: number, b: number, c: number) => { const P = (i: number) => new THREE.Vector3(t.p[i * 3], t.p[i * 3 + 1] - H[1], t.p[i * 3 + 2]), A = P(a), B = P(b), C = P(c); if (B.clone().sub(A).cross(C.clone().sub(A)).dot(A.add(B).add(C)) > 0) t.i.push(a, b, c); else t.i.push(a, c, b); }, four = (a: number, b: number, c: number, d: number) => { tri(a, b, c); tri(a, c, d); };
  for (let x = 0; x < 3; x++) { const y = (x + 1) % 3, z = (x + 2) % 3; for (const s of [-1, 1]) { const S = (u: number, v: number) => { const o = [0, 0, 0]; o[x] = s; o[y] = u; o[z] = v; return o; }; four(id(x, S(-1, -1)), id(x, S(1, -1)), id(x, S(1, 1)), id(x, S(-1, 1))); for (const u of [-1, 1]) four(id(x, S(u, -1)), id(x, S(u, 1)), id(y, S(u, 1)), id(y, S(u, -1))); } }
  for (let c = 0; c < 8; c++) { const s = [c & 1 ? 1 : -1, c & 2 ? 1 : -1, c & 4 ? 1 : -1]; tri(id(0, s), id(1, s), id(2, s)); }
  if (boxCache.size > 4000) boxCache.clear(); boxCache.set(key, t); return t;
}
/** Lathe template: profile [radius, y] bottom to top. Gentle bends in the profile are shaded smooth. */
export function latheT(prof: [number, number][], seg = 10, flat = false, c: RGB = [1, 1, 1]): Tmpl {
  const t: Tmpl = { p: [], n: [], uv: [], c: [], i: [] }, N = prof.slice(1).map(([r1, y1], k): [number, number] => { const [r0, y0] = prof[k], sl = Math.hypot(y1 - y0, r0 - r1) || 1; return [(y1 - y0) / sl, (r0 - r1) / sl]; });
  const ease = (k: number, o: number): [number, number] => { const a = N[k], b = N[k + o]; if (flat || !b || a[0] * b[0] + a[1] * b[1] < .7) return a; const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return [x / l, y / l]; };
  for (let k = 0; k + 1 < prof.length; k++) {
    const [r0, y0] = prof[k], [r1, y1] = prof[k + 1], m = [ease(k, -1), ease(k, 1)], b = t.p.length / 3;
    for (let s = 0; s <= seg; s++) { const a = (s / seg) * Math.PI * 2, x = Math.cos(a), z = Math.sin(a); t.p.push(x * r0, y0, z * r0, x * r1, y1, z * r1); for (let q = 0; q < 2; q++) { t.n.push(x * m[q][0], m[q][1], z * m[q][0]); t.c.push(...c); } t.uv.push(s / seg * 2, y0 * .5, s / seg * 2, y1 * .5); }
    for (let s = 0; s < seg; s++) { const o = b + s * 2; if (r0 > 1e-4) t.i.push(o, o + 1, o + 2); if (r1 > 1e-4) t.i.push(o + 1, o + 3, o + 2); }
  }
  return t;
}
/** Round tube through points, mitred at the bends and closed at both ends. */
export function pipeT(P: [number, number, number][], r: number, seg = 8): Tmpl {
  const t: Tmpl = { p: [], n: [], uv: [], c: [], i: [] }, V = P.map(p => new THREE.Vector3(...p)), X = new THREE.Vector3(), Y = new THREE.Vector3(), T = new THREE.Vector3(), n = new THREE.Vector3();
  const dir = (i: number) => V[Math.min(V.length - 1, i + 1)].clone().sub(V[Math.max(0, Math.min(V.length - 2, i))]).normalize(); X.set(0, 1, 0); if (Math.abs(dir(0).y) > .9) X.set(1, 0, 0);
  V.forEach((v, i) => { const a = dir(Math.max(0, i - 1)), b = dir(Math.min(V.length - 2, i)); T.copy(a).add(b).normalize(); const k = 1 / Math.max(.5, T.dot(b)); X.addScaledVector(T, -X.dot(T)).normalize(); Y.crossVectors(T, X); for (let s = 0; s <= seg; s++) { const A = (s / seg) * Math.PI * 2, c = Math.cos(A), d = Math.sin(A); n.set(0, 0, 0).addScaledVector(X, c).addScaledVector(Y, d); t.p.push(v.x + n.x * r * k, v.y + n.y * r * k, v.z + n.z * r * k); t.n.push(n.x, n.y, n.z); t.uv.push(0, 0); t.c.push(1, 1, 1); } });
  for (let i = 0; i + 1 < V.length; i++) for (let s = 0; s < seg; s++) { const o = i * (seg + 1) + s, u = o + seg + 1; t.i.push(o, o + 1, u + 1, o, u + 1, u); }
  for (const e of [0, V.length - 1]) { const b = t.p.length / 3, d = dir(e ? V.length - 2 : 0).multiplyScalar(e ? 1 : -1), o = e * (seg + 1); for (let s = 0; s < seg; s++) { t.p.push(...t.p.slice((o + s) * 3, (o + s) * 3 + 3)); t.n.push(d.x, d.y, d.z); t.uv.push(0, 0); t.c.push(1, 1, 1); } for (let s = 1; s + 1 < seg; s++) if (e) t.i.push(b, b + s, b + s + 1); else t.i.push(b, b + s + 1, b + s); }
  return t;
}
/** Bent sheet: a profile of [z, y] points carried across the width w, with real thickness. The seen side is on the left walking along the profile. */
export function sheetT(prof: [number, number][], w: number, th: number): Tmpl {
  const t: Tmpl = { p: [], n: [], uv: [], c: [], i: [] }, N = prof.map((_, i) => { const a = prof[Math.max(0, i - 1)], b = prof[Math.min(prof.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }), x = w / 2, V = (X: number, i: number, k: number, n: number[]) => { t.p.push(X, prof[i][1] - N[i][1] * th * k, prof[i][0] - N[i][0] * th * k); t.n.push(...n); t.uv.push(0, 0); t.c.push(1, 1, 1); };
  const face = (a: [number, number, number], b: [number, number, number], n: (i: number) => number[], flip: boolean) => { const o = t.p.length / 3; for (let i = 0; i < prof.length; i++) { V(a[0], i, a[1], n(i)); V(b[0], i, b[1], n(i)); } for (let i = 0; i + 1 < prof.length; i++) { const q = o + i * 2; if (flip) t.i.push(q, q + 2, q + 3, q, q + 3, q + 1); else t.i.push(q, q + 1, q + 3, q, q + 3, q + 2); } };
  face([-x, 0, 0], [x, 0, 0], i => [0, N[i][1], N[i][0]], true); face([-x, 1, 0], [x, 1, 0], i => [0, -N[i][1], -N[i][0]], false); face([x, 0, 0], [x, 1, 0], () => [1, 0, 0], true); face([-x, 0, 0], [-x, 1, 0], () => [-1, 0, 0], false);
  for (const e of [0, prof.length - 1]) { const o = t.p.length / 3, a = prof[e], b = prof[e ? e - 1 : 1], l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, n = [0, (a[1] - b[1]) / l, (a[0] - b[0]) / l]; V(-x, e, 0, n); V(x, e, 0, n); V(x, e, 1, n); V(-x, e, 1, n); if (e) t.i.push(o, o + 2, o + 1, o, o + 3, o + 2); else t.i.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  return t;
}
export function merge(list: { t: Tmpl; x?: number; y?: number; z?: number; ry?: number; rx?: number; s?: [number, number, number]; c?: RGB }[]): Tmpl {
  const o: Tmpl = { p: [], n: [], uv: [], c: [], i: [] }, m = new THREE.Matrix4(), v = new THREE.Vector3(), nm = new THREE.Matrix3(), e = new THREE.Euler();
  for (const L of list) {
    const b = o.p.length / 3, s = L.s ?? [1, 1, 1]; m.compose(v.set(L.x ?? 0, L.y ?? 0, L.z ?? 0), new THREE.Quaternion().setFromEuler(e.set(L.rx ?? 0, L.ry ?? 0, 0)), new THREE.Vector3(...s)); nm.getNormalMatrix(m); const c = L.c ?? [1, 1, 1];
    for (let k = 0; k < L.t.p.length; k += 3) { v.set(L.t.p[k], L.t.p[k + 1], L.t.p[k + 2]).applyMatrix4(m); o.p.push(v.x, v.y, v.z); v.set(L.t.n[k], L.t.n[k + 1], L.t.n[k + 2]).applyMatrix3(nm).normalize(); o.n.push(v.x, v.y, v.z); o.c.push(L.t.c[k] * c[0], L.t.c[k + 1] * c[1], L.t.c[k + 2] * c[2]); }
    o.uv.push(...L.t.uv); for (const i of L.t.i) o.i.push(b + i);
  }
  return o;
}
