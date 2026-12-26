import * as THREE from 'three';
import type { Quality } from '../types';
import { type Pose, TRAM, Trams } from '../trains/citadis';
import { ML2_AT, ML2_MID } from './pozuelo';
import { canvas, rng } from './textures';

/*
 * Light railway ML2 at Aravaca: its tracks in concrete, platforms, overhead line and trams, from the two terminal roads beside the
 * station up the hill to the tunnel of Berna. Course and crossover are mapped; both tracks are laid 3.6 m apart where the map has them
 * between 3.3 and 3.9. Coordinates: metres along the C-7 towards Madrid (a) and right of it (d), from the middle of the station.
 */
type AD = [number, number]; type V3 = [number, number, number]; type RGB = [number, number, number];
const FOOT = -1.6, HALF = 1.8, WIRE = 5.57, PORTAL = 46.6, sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hex = (h: number): RGB => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
/** Track of the pair, k metres to the right of the middle as seen when leaving Aravaca. */
const beside = (k: number): AD[] => ML2_MID.map(([a, d], i) => { const p = ML2_MID[Math.max(0, i - 1)], q = ML2_MID[Math.min(ML2_MID.length - 1, i + 1)], u = q[0] - p[0], v = q[1] - p[1], l = Math.hypot(u, v); return [a - v / l * k, d + u / l * k]; });
const N0: AD[] = [[-3.6, 18.1], [-36.4, 17.6], [-54.6, 17.2], [-59, 17.6], [-63.2, 18.5], [-74.2, 22.7], [-77.5, 24.1], [-80.9, 25.2], [-84.4, 25.9], [-88.7, 26.4]], S0: AD[] = [[-6.4, 29.75], [-36.8, 29.2], [-71.7, 28.5], [-77.3, 28.7], [-82.6, 29.1], [-88.6, 29.8]], X1: AD[] = [[-95.6, 27.8], [-98.1, 28.5], [-105.7, 31.1]], X2: AD[] = [[-95.2, 29.8], [-100.7, 29.4], [-107.4, 28.9]];
const SIDING: AD[] = [[-57.4, 36.4], [-115.2, 38.9], [-131.4, 39.5], [-146.7, 40.8], [-169.3, 43.4], [-223.1, 49.7], [-237.3, 51.6], [-249, 53.7], [-259, 56], [-268.1, 58.6], [-285.2, 64.1], [-294.2, 66.3]], X3: AD[] = [[-169.3, 43.4], [-160.6, 41], [-152.6, 37.7]];

/** Line through points, smoothed and cut into metres, with rail levels. */
class Line {
  readonly a: Float64Array; readonly d: Float64Array; readonly y: Float64Array; readonly n: number;
  constructor(P: AD[], sigma = 3) {
    const R: AD[] = []; let left = 0; for (let i = 0; i + 1 < P.length; i++) { const [a, d] = P[i], [b, e] = P[i + 1], L = Math.hypot(b - a, e - d); for (; left < L; left++) R.push([a + (b - a) * left / L, d + (e - d) * left / L]); left -= L; }
    const n = R.length, w = Math.ceil(sigma * 3), G = Array.from({ length: 2 * w + 1 }, (_, i) => Math.exp(-((i - w) ** 2) / (2 * sigma * sigma))), S: AD[] = R.map((_, i) => { const m = Math.min(w, i, n - 1 - i); let a = 0, d = 0, k = 0; for (let j = -m; j <= m; j++) { const g = G[j + w]; a += R[i + j][0] * g; d += R[i + j][1] * g; k += g; } return [a / k, d / k]; });
    this.n = n; this.a = Float64Array.from(S, p => p[0]); this.d = Float64Array.from(S, p => p[1]); const y = S.map(p => level(p[0], p[1])); this.y = Float64Array.from(y, (_, i) => { let s = 0, k = 0; for (let j = -6; j <= 6; j++) { const q = y[Math.max(0, Math.min(n - 1, i + j))]; s += q; k++; } return s / k; });
  }
  get length() { return this.n - 1; }
  at(s: number): V3 { s = Math.max(0, Math.min(this.n - 1.0001, s)); const i = s | 0, t = s - i; return [this.a[i] + (this.a[i + 1] - this.a[i]) * t, this.d[i] + (this.d[i + 1] - this.d[i]) * t, this.y[i] + (this.y[i + 1] - this.y[i]) * t]; }
  /** Unit direction towards higher s, in (a, d). */
  dir(s: number): AD { const p = this.at(Math.max(0, s - 1)), q = this.at(Math.min(this.n - 1.001, s + 1)), l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; }
  find(a: number) { let b = 1e9, k = 0; for (let i = 0; i < this.n; i++) if (Math.abs(this.a[i] - a) < b) { b = Math.abs(this.a[i] - a); k = i; } return k; }
}
/** Position along the pair of tracks as a number of its points, and the rail level there. */
const place = (a: number, d: number): [number, number] => { let b = 1e18, k = 0, h = FOOT; for (let i = 0; i + 1 < ML2_MID.length; i++) { const [a0, d0, h0] = ML2_MID[i], [a1, d1, h1] = ML2_MID[i + 1], u = a1 - a0, v = d1 - d0, t = Math.max(0, Math.min(1, ((a - a0) * u + (d - d0) * v) / (u * u + v * v))), q = (a - a0 - u * t) ** 2 + (d - d0 - v * t) ** 2; if (q < b) { b = q; k = i + t; h = h0 + (h1 - h0) * t; } } return [k, h]; };
const level = (a: number, d: number) => (a > -113 && d < 60 ? FOOT : place(a, d)[1]);
const lines = () => { const n = beside(HALF), s = beside(-HALF); return { N: new Line([...N0, ...n]), S: new Line([...S0, ...s]), AIN: new Line([...N0, ...X1, ...s]), BOUT: new Line([...S0, ...X2, ...n]), SD: new Line([...SIDING, ...s.slice(17)]), X3: new Line([...X3, s[3], s[2]], 2) }; };

// ---- timetable
/** Speeds over a line from where the tram stops at x0: metres reached after so many seconds from the stop (the same run serves both ways). */
class Run {
  private t: Float64Array; readonly total: number;
  constructor(readonly l: Line, readonly x0: number, x1: number, points: boolean) {
    const n = Math.floor(x1 - x0), v = new Float64Array(n + 1), g = Math.sqrt; for (let i = 0; i <= n; i++) { const s = x0 + i; let r = 1e4; for (let k = 0; k < TRAM.length; k += 4) { const p = l.dir(s + k), q = l.dir(s + k + 6), c = Math.abs(p[0] * q[1] - p[1] * q[0]) / 6; r = Math.min(r, 1 / Math.max(c, 1e-4)); } v[i] = Math.min(12.5, g(.75 * r), s < x0 + 95 && points ? 5.6 : s < x0 + 95 ? 8.3 : 99); }
    v[0] = 0; for (let i = 1; i <= n; i++) v[i] = Math.min(v[i], g(v[i - 1] ** 2 + 2 * .95)); for (let i = n - 1; i >= 0; i--) v[i] = Math.min(v[i], g(v[i + 1] ** 2 + 2 * .95)); this.t = new Float64Array(n + 1); for (let i = 1; i <= n; i++) this.t[i] = this.t[i - 1] + 2 / Math.max(.3, v[i] + v[i - 1]); this.total = this.t[n];
  }
  /** Metres from the buffer after t seconds of leaving, or t seconds before arriving. */
  pos(t: number) { const T = this.t; if (t <= 0) return this.x0; if (t >= this.total) return this.x0 + T.length - 1; let a = 0, b = T.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (T[m] <= t) a = m; else b = m; } const k = (t - T[a]) / (T[b] - T[a]); return this.x0 + a + (a ? k : k * k); }
}
const CYCLE = 320, DWELL = 95;
export interface TramState { line: Line; x: number; dwell: number; dest: number; front: 0 | 1; on: boolean; doors: [number, number]; asleep?: boolean }
/** What each tram does at a given second: the first uses the road beside the hall, the second the one beside the car park, the third rests on the siding. */
export class Timetable {
  readonly L = lines(); private runs: { i: Run; o: Run }[]; readonly gone: number;
  constructor() { const { N, S, AIN, BOUT } = this.L, end = (l: Line) => { let i = l.n - 1; while (i > 0 && place(l.a[i], l.d[i])[0] > PORTAL + .6) i--; return i; }; this.gone = end(N); this.runs = [{ i: new Run(AIN, 5.2, end(AIN), true), o: new Run(N, 5.2, end(N), false) }, { i: new Run(S, 5.2, end(S), false), o: new Run(BOUT, 5.2, end(BOUT), true) }]; }
  state(k: number, time: number): TramState {
    const L = this.L; if (k === 2) return { line: L.SD, x: 3.4, dwell: 0, dest: 2, front: 0, on: true, doors: [0, 0], asleep: true };
    const r = this.runs[k], t = (((time + (k ? CYCLE / 2 : 0)) % CYCLE) + CYCLE) % CYCLE, A = r.i.total, D = A + DWELL, none: [number, number] = [0, 0];
    if (t < A) return { line: r.i.l, x: r.i.pos(A - t), dwell: 0, dest: 1, front: 0, on: true, doors: none }; if (t < D) { const w = t - A, o = sm(1.6, 4.4, w) * (1 - sm(DWELL - 8, DWELL - 5, w)); return { line: r.i.l, x: r.i.x0, dwell: w, dest: w < 26 ? 1 : 0, front: w < 26 ? 0 : 1, on: true, doors: k ? [0, o] : [o, 0] }; }
    return { line: r.o.l, x: r.o.pos(t - D), dwell: 0, dest: 0, front: 1, on: t - D < r.o.total, doors: none };
  }
}

// ---- things that do not move
class Buf {
  /** Sides are given clockwise. */ flip = false;
  p: number[] = []; n: number[] = []; u: number[] = []; c: number[] = []; l: number[] = [];
  quad(a: V3, b: V3, c: V3, d: V3, col: RGB, uv?: number[], lit = 0) { if (this.flip) { [b, d] = [d, b]; if (uv) uv = [uv[0], uv[1], uv[6], uv[7], uv[4], uv[5], uv[2], uv[3]]; } const x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; let nx = x[1] * y[2] - x[2] * y[1], ny = x[2] * y[0] - x[0] * y[2], nz = x[0] * y[1] - x[1] * y[0]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; const f = (q: V3) => (Math.abs(ny) > .6 ? [q[0] / 5, q[2] / 5] : [(Math.abs(nx) > Math.abs(nz) ? q[2] : q[0]) / 5, q[1] / 5]), U = uv ?? [...f(a), ...f(b), ...f(c), ...f(d)]; [a, b, c, a, c, d].forEach((q, i) => { const j = [0, 1, 2, 0, 2, 3][i]; this.p.push(...q); this.n.push(nx, ny, nz); this.u.push(U[j * 2], U[j * 2 + 1]); this.c.push(...col); this.l.push(lit); }); }
  box(o: V3, X: V3, Z: V3, hx: number, y0: number, y1: number, hz: number, c: RGB, lit = 0) { const P = (i: number, j: number, k: number): V3 => [o[0] + X[0] * i * hx + Z[0] * k * hz, o[1] + (j ? y1 : y0) + X[1] * i * hx + Z[1] * k * hz, o[2] + X[2] * i * hx + Z[2] * k * hz]; this.quad(P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1), c, undefined, lit); this.quad(P(-1, 0, -1), P(1, 0, -1), P(1, 0, 1), P(-1, 0, 1), c, undefined, lit); this.quad(P(1, 0, 1), P(1, 0, -1), P(1, 1, -1), P(1, 1, 1), c, undefined, lit); this.quad(P(-1, 0, -1), P(-1, 0, 1), P(-1, 1, 1), P(-1, 1, -1), c, undefined, lit); this.quad(P(-1, 0, 1), P(1, 0, 1), P(1, 1, 1), P(-1, 1, 1), c, undefined, lit); this.quad(P(1, 0, -1), P(-1, 0, -1), P(-1, 1, -1), P(1, 1, -1), c, undefined, lit); }
  tube(a: V3, b: V3, r0: number, r1: number, c: RGB, s = 8) { const A = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), X = new THREE.Vector3(Math.abs(A.y) > .9 ? 1 : 0, Math.abs(A.y) > .9 ? 0 : 1, 0).cross(A).normalize(), Y = A.clone().cross(X), P = (e: V3, r: number, i: number): [V3, V3] => { const t = i / s * 2 * Math.PI, C = Math.cos(t), D = Math.sin(t), n: V3 = [X.x * C + Y.x * D, X.y * C + Y.y * D, X.z * C + Y.z * D]; return [[e[0] + n[0] * r, e[1] + n[1] * r, e[2] + n[2] * r], n]; }; for (let i = 0; i < s; i++) for (const [e, r, k] of [[a, r0, i], [a, r0, i + 1], [b, r1, i + 1], [a, r0, i], [b, r1, i + 1], [b, r1, i]] as [V3, number, number][]) { const [p, n] = P(e, r, k); this.p.push(...p); this.n.push(...n); this.u.push(0, 0); this.c.push(...c); this.l.push(0); } }
  mesh(m: THREE.Material) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aLit', new THREE.Float32BufferAttribute(this.l, 1)); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; }
}
/** Pale concrete with fine grain and a few stains. */
const paving = () => canvas(512, 512, c => { const r = rng(21); c.fillStyle = '#e6e3de'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 9000; i++) { c.fillStyle = r() < .5 ? 'rgba(90,82,74,.13)' : 'rgba(255,255,255,.3)'; c.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2); } for (let i = 0; i < 26; i++) { const x = r() * 512, y = r() * 512, R = 20 + r() * 70, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, 'rgba(96,82,66,.13)'); g.addColorStop(1, 'rgba(96,82,66,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, 2 * R, 2 * R); } });
/** (a, d, height) in the axes of the group. */
const P3 = (a: number, d: number, y: number): V3 => [d, y, -a];

export class Ml2 {
  readonly group = new THREE.Group(); readonly time = new Timetable(); readonly trams: Trams; private own: { dispose(): void }[] = []; private uNight = { value: 0 }; private poses: Pose[]; readonly origin = new THREE.Vector3(ML2_AT.x, ML2_AT.rail, -ML2_AT.y); private fixed = 0; private late?: () => void;
  /** lift: how much higher than on the C-7 the player's rails lie in the station. ground: height at world x, z. */
  constructor(q: Quality, private lift: number, ground: (x: number, z: number) => number | null) {
    this.group.name = 'ml2'; const { ux, uy } = ML2_AT; this.group.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(uy, 0, ux), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-ux, 0, uy)));
    const conc = paving(), night = (m: THREE.MeshStandardMaterial) => { m.onBeforeCompile = s => { s.uniforms.uNight = this.uNight; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aLit;varying float vLit;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit=aLit;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLit;uniform float uNight;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vColor.rgb*vLit*uNight;'); }; m.customProgramCacheKey = () => 'ml2'; return m; }, mc = night(new THREE.MeshStandardMaterial({ map: conc, vertexColors: true, roughness: .93 })), mp = night(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .15 })), mr = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .34, metalness: .85 }), ml = new THREE.LineBasicMaterial({ color: 0x2b2a28, transparent: true, opacity: .85 }); this.own.push(conc, mc, mp, mr, ml);
    const C = new Buf(), P = new Buf(), M = new Buf(), W: number[] = []; C.flip = M.flip = true; this.track(C, M, q); C.flip = M.flip = false; this.stop(C, P); this.poles(C, P, W, q); const put = (b: Buf, m: THREE.Material) => { const o = b.mesh(m); this.group.add(o); this.own.push(o.geometry); this.fixed += b.p.length / 9; return o; }; put(C, mc); put(P, mp); put(M, mr).castShadow = false;
    // the walls of the descent wait for the ground up there to be loaded
    this.late = () => { const e = ML2_MID[43], q = new THREE.Vector3(e[1], 0, -e[0]).applyQuaternion(this.group.quaternion).add(this.origin); for (const [x, z] of [[0, 0], [30, 0], [-30, 0], [0, 90], [0, -40]]) if (ground(q.x + x, q.z + z) === null) return; const c = new Buf(), p = new Buf(); c.flip = true; this.cutting(c, p, ground); put(c, mc); put(p, mp); this.late = undefined; };
    { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(W, 3)); this.group.add(new THREE.LineSegments(g, ml)); this.own.push(g); }
    this.trams = new Trams(q, 3); this.group.add(this.trams.group); this.poses = [0, 1, 2].map(() => ({ at: () => [0, 0, 0], doors: [0, 0], front: 0, dest: 0, near: true, on: false }));
  }
  get triangles() { return { line: this.fixed, trams: this.trams.triangles }; }
  /** Height correction that keeps the stop level with the station, gone where the hill begins. */
  private up(a: number, d: number) { return this.lift * (d > 60 ? 0 : sm(-215, -125, a)); }
  private pt(l: Line, s: number, k: number, h: number): V3 { const [a, d, y] = l.at(s), [u, v] = l.dir(s); return P3(a - v * k, d + u * k, y + h + this.up(a, d)); }
  /** Rails in their grooves and the concrete round them. */
  private track(C: Buf, M: Buf, q: Quality) {
    const L = this.time.L, step = q === 'low' ? 5 : q === 'high' ? 2 : 3, G = .7175, tone = [hex(0xc3b7a6), hex(0xbcb1a2), hex(0xc8bba8)], STEEL = hex(0xb4b6b8), GRV = hex(0x2c2725), TAR = hex(0x3a3431);
    const lay = (l: Line, s0: number, s1: number, h: number, inn: (s: number) => [number, number]) => { const n = Math.max(1, Math.ceil((s1 - s0) / step)); for (let i = 0; i < n; i++) { const a = s0 + (s1 - s0) * i / n, b = s0 + (s1 - s0) * (i + 1) / n, [r0, t0] = inn(a), [r1, t1] = inn(b), Q = (m: Buf, x0: number, x1: number, y: number, c: RGB) => m.quad(this.pt(l, a, x0, y), this.pt(l, b, x0, y), this.pt(l, b, x1, y), this.pt(l, a, x1, y), c, m === C ? [x0 / 5, a / 5, x0 / 5, b / 5, x1 / 5, b / 5, x1 / 5, a / 5] : undefined);
      const c = tone[(i * step / 6 | 0) % 3]; C.quad(this.pt(l, a, -t0, h), this.pt(l, b, -t1, h), this.pt(l, b, r1, h), this.pt(l, a, r0, h), c, [-t0 / 5, a / 5, -t1 / 5, b / 5, r1 / 5, b / 5, r0 / 5, a / 5]); for (const [x0, x1, f] of [[r0, r1, 1], [-t0, -t1, -1]]) { const A = this.pt(l, a, x0, h), B = this.pt(l, b, x1, h), D = this.pt(l, b, x1 + f * .06, h - .55), E = this.pt(l, a, x0 + f * .06, h - .55); f > 0 ? C.quad(A, B, D, E, c) : C.quad(E, D, B, A, c); }
      if (i % Math.ceil(6 / step) === 0) C.quad(this.pt(l, a, -t0, h + .002), this.pt(l, a + .02, -t0, h + .002), this.pt(l, a + .02, r0, h + .002), this.pt(l, a, r0, h + .002), hex(0x6e6459)); // joint
      for (const g of [-G, G]) { const f = Math.sign(g); Q(C, g - .1, g + .1, h + .003, TAR); Q(M, g - .034, g + .034, h + .009, STEEL); Q(M, g - f * .078 - .026, g - f * .078 + .026, h + .006, GRV); } } };
    const gap = (l: Line, o: Line) => { const T = new Float32Array(l.n); for (let i = 0; i < l.n; i++) { let b = 1e9; for (let j = Math.max(0, i - 25); j < Math.min(o.n, i + 25); j++) b = Math.min(b, Math.hypot(l.a[i] - o.a[j], l.d[i] - o.d[j])); T[i] = b / 2; } return (s: number) => { const x = T[Math.min(l.n - 1, Math.round(s))]; return x < 2.4 ? x + .01 : 1.45; }; }, gN = gap(L.N, L.S), gS = gap(L.S, L.N), all = (l: Line) => l.n - 1;
    lay(L.N, 0, all(L.N), 0, s => [1.5, gN(s)]); lay(L.S, 0, all(L.S), -.0015, s => [gS(s), 1.5]); const own = () => [1.4, 1.4] as [number, number]; lay(L.AIN, L.AIN.find(-86), L.AIN.find(-116), -.007, own); lay(L.BOUT, L.BOUT.find(-86), L.BOUT.find(-116), -.007, own); lay(L.SD, 0, L.SD.find(-312), -.012, own); lay(L.X3, 0, all(L.X3), -.007, own);
  }
  /** Platforms that follow the tracks: a wide one between the roads and a narrow one outside each. */
  private stop(C: Buf, P: Buf) {
    const L = this.time.L, E = 1.27, top = .29, SLAB = hex(0xb9b5ab), EDGE = hex(0xe4e2da), YEL = hex(0xd8b23a), at = (l: Line, a: number, k: number, y = top) => { const s = l.find(a); return this.pt(l, s, k, y); }, A = Array.from({ length: 23 }, (_, i) => -8.4 - i * 2.25), B = (p: V3, x: number, y = p[1]): V3 => [x, y, p[2]];
    for (let i = 0; i + 1 < A.length; i++) { const a = A[i], b = A[i + 1], n0 = at(L.N, a, -E), n1 = at(L.N, b, -E), s0 = at(L.S, a, E), s1 = at(L.S, b, E), y = n0[1], z = n1[1], low = FOOT + this.lift - .3, uv = (p: V3) => [p[0] / 3, p[2] / 3], Q = (p: V3, q: V3, r: V3, t: V3, c: RGB) => C.quad(p, q, r, t, c, [...uv(p), ...uv(q), ...uv(r), ...uv(t)], .13), out0 = at(L.N, a, E), out1 = at(L.N, b, E), so0 = at(L.S, a, -E), so1 = at(L.S, b, -E);
      Q(n0, n1.slice() as V3, [s1[0], z, n1[2]], [s0[0], y, n0[2]], SLAB); if (a < -10 && b > -54.5) { Q(B(out0, 13.7), B(out1, 13.7), out1, out0, SLAB); Q(so0, so1, B(so1, 33), B(so0, 33), SLAB); }
      const face = (p: V3, q: V3, f: 1 | -1) => { const d = (v: V3): V3 => [v[0], low, v[2]]; f > 0 ? C.quad(d(p), d(q), q, p, SLAB) : C.quad(p, q, d(q), d(p), SLAB); for (const [w, c, o] of [[.12, EDGE, 0], [.3, YEL, .5]] as [number, RGB, number][]) { const x = f * o, m = (v: V3, k: number): V3 => [v[0] + x + f * k, v[1] + .004, v[2]]; f > 0 ? P.quad(m(p, 0), m(q, 0), m(q, w), m(p, w), c) : P.quad(m(p, w), m(q, w), m(q, 0), m(p, 0), c); } }; face(n0, n1, 1); face(s0, s1, -1); if (a < -10 && b > -54.5) { face(out0, out1, -1); face(so0, so1, 1); } }
    for (const [i, f] of [[0, 1], [A.length - 1, -1]]) { const n = at(L.N, A[i], -E), s = at(L.S, A[i], E), lo = FOOT + this.lift - .3, a: V3 = [n[0], n[1], n[2]], b: V3 = [s[0], n[1], n[2]], c: V3 = [s[0], lo, n[2]], d: V3 = [n[0], lo, n[2]]; f > 0 ? C.quad(a, b, c, d, SLAB) : C.quad(b, a, d, c, SLAB); }
    for (const [x0, x1] of [[13.7, 16.35], [30.95, 33]]) for (const [a, f] of [[-10.65, 1], [-53.4, -1]]) { const y = FOOT + this.lift; f > 0 ? C.quad(P3(a, x0, y + top), P3(a, x1, y + top), P3(a, x1, y - .3), P3(a, x0, y - .3), SLAB) : C.quad(P3(a, x1, y + top), P3(a, x0, y + top), P3(a, x0, y - .3), P3(a, x1, y - .3), SLAB); }
  }
  /** Round grey poles between the tracks with an arm to either side, their stays and the contact wires. */
  private poles(C: Buf, P: Buf, W: number[], q: Quality) {
    const L = this.time.L, GR = hex(0x8f9698), ARM = hex(0x3c3a38), INS = hex(0x8a5a3c), LAMP = hex(0xc4c8c8), s8 = q === 'low' ? 6 : q === 'high' ? 14 : 9, wire = (a: V3, b: V3) => W.push(...a, ...b), seg: V3 = [0, 1, 0]; void seg;
    const arm = (o: V3, d: V3, len: number, fine: boolean, base = o[1]) => { const y = base + 6.02, p = (k: number, h = 0): V3 => [o[0] + d[0] * k, y + h, o[2] + d[2] * k]; P.tube(p(.1), p(.42), .045, .045, INS, 6); P.tube(p(.42), p(len + .55), .033, .033, ARM, 6); wire(p(.1, 1.35), p(len * .86, .03)); if (!fine) return; P.tube(p(len - .42), p(len - .3, -.3), .014, .014, ARM, 5); P.tube(p(len - .3, -.3), p(len + .02, -.42), .013, .013, hex(0xb8b48a), 5); P.tube(p(len + .02), p(len + .02, -.42), .01, .01, ARM, 4); };
    const pole = (p: V3, lamps: V3 | null) => { const h = 7.9; C.quad([p[0] - .32, p[1] + .012, p[2] + .32], [p[0] + .32, p[1] + .012, p[2] + .32], [p[0] + .32, p[1] + .012, p[2] - .32], [p[0] - .32, p[1] + .012, p[2] - .32], hex(0xa89a88)); P.tube([p[0], p[1] - .5, p[2]], [p[0], p[1] + h, p[2]], .15, .135, GR, s8); P.tube([p[0], p[1], p[2]], [p[0], p[1] + .16, p[2]], .19, .19, GR, s8); P.tube([p[0], p[1] + h, p[2]], [p[0], p[1] + h + .03, p[2]], .145, .02, GR, s8); for (const y of [5.98, 7.36]) P.tube([p[0], p[1] + y, p[2]], [p[0], p[1] + y + .12, p[2]], .156, .156, hex(0x767d80), s8); if (lamps) for (const f of [-1, 1]) { const o = (k: number, y: number): V3 => [p[0] + lamps[0] * k * f, p[1] + y, p[2] + lamps[2] * k * f], X: V3 = [lamps[0], 0, lamps[2]], Z: V3 = [-lamps[2], 0, lamps[0]]; P.tube(o(.1, 7.62), o(.6, 7.74), .028, .028, GR, 6); P.box(o(.78, 7.74), X, Z, .3, -.05, .07, .13, LAMP); P.box(o(.8, 7.68), X, Z, .22, -.02, .005, .1, hex(0xfff0d0), 5); } };
    // pairs of tracks: one pole between them every 28 m
    let k = 0; for (let s = L.N.find(-126); s < L.N.length - 100; s += 28, k++) { const p = L.N.at(s), t = L.N.dir(s), mid = this.pt(L.N, s, -HALF, 0), d: V3 = [t[0], 0, t[1]]; if (place(p[0], p[1])[0] > PORTAL - .4) break; pole(mid, k % 2 ? d : null); arm(mid, d, HALF, q !== 'low'); arm(mid, [-d[0], 0, -d[2]], HALF, q !== 'low'); }
    // stop and crossover: poles outside, or between the roads where there is room
    const near = (l: Line, a: number) => l.at(l.find(a))[1], y = FOOT + this.lift; for (const a of [-7.2, -28, -52]) for (const [x, l, f] of [[14.05, L.N, 1], [32.6, L.S, -1]] as [number, Line, number][]) { const o = P3(a, x, y); pole(o, null); arm(o, [f, 0, 0], Math.abs(near(l, a) - x), q !== 'low'); }
    for (const a of [-74, -98]) { const o = P3(a, 33.4, y); pole(o, null); arm(o, [-1, 0, 0], 33.4 - near(L.N, a), q !== 'low'); }
    for (const a of [-62, -92, -122]) { const s = L.SD.find(a), x = L.SD.at(s)[1], o = P3(a, x - 1.95, y); pole(o, null); arm(o, [1, 0, 0], 1.95, q !== 'low'); }
    const run = (l: Line, s0: number, s1: number) => { for (let s = s0; s < s1; s += 7) wire(this.pt(l, s, 0, WIRE), this.pt(l, Math.min(s1, s + 7), 0, WIRE)); }; run(L.N, 0, L.N.length - 30); run(L.S, 0, L.S.length - 30); run(L.AIN, L.AIN.find(-86), L.AIN.find(-116)); run(L.BOUT, L.BOUT.find(-86), L.BOUT.find(-116)); run(L.SD, 0, L.SD.find(-312)); run(L.X3, 0, L.X3.length);
  }
  /** Walls of the descent, the tunnel mouth and the ground beside them. */
  private cutting(C: Buf, P: Buf, ground: (x: number, z: number) => number | null) {
    const l = new Line(ML2_MID.map(p => [p[0], p[1]] as AD)), q = new THREE.Vector3(), CONC = hex(0xb7b0a2), GRASS = hex(0x7d7c49), PAVE = hex(0xb5b0a6), G = (p: V3) => { q.set(...p).applyQuaternion(this.group.quaternion).add(this.origin); return (ground(q.x, q.z) ?? this.origin.y - 1e3) - this.origin.y; }, idx = (s: number) => { const p = l.at(s); return place(p[0], p[1])[0]; }, HW = 4.2;
    let s0 = 0; while (idx(s0) < 37.6) s0++; let s1 = s0; while (idx(s1) < PORTAL) s1++; const end = s1 + 34;
    /** Ground as it is without the cutting: the east side is higher than the west. */
    const nat = (s: number, f: number, k: number) => { const i = Math.min(ML2_MID.length - 1, idx(s)), g = i < 40 ? 15.45 - .1 * (i - 38) : i < 46 ? 15.2 - .05 * (i - 40) : 14.95; return g + (f < 0 ? .07 * k - .06 : -.105 * k + .1); };
    const col = (s: number, f: number, base: number) => { const at = (k: number, y: number): V3 => { const p = this.pt(l, s, f * k, 0); return [p[0], y, p[2]]; }, far = at(14.6, 0), w = s < s0 + 14 ? (s - s0) / 14 : 1, y = (k: number) => { const n = nat(s, f, k); return n * w + (1 - w) * Math.min(n, G(at(k, 0)) + .03); }; far[1] = Math.max(G(far) + .04, -50); return { rail: base, a: at(HW, base - .4), b: at(HW, y(HW) + .95), c: at(HW + .3, y(HW) + .95), d: at(HW + .3, y(HW)), e: at(9.2, y(9.2)), g: at(11.6, y(11.6)), h: far }; };
    for (const f of [-1, 1]) { let p = col(s0, f, l.at(s0)[2]); for (let s = s0 + 2; s < end + 2; s += 2) { const n = col(s, f, l.at(s)[2]), Q = (a: V3, b: V3, c: V3, d: V3, k: RGB) => (f > 0 ? C.quad(a, b, c, d, k) : C.quad(d, c, b, a, k)); if (s <= s1 + 1) { Q(p.a, n.a, n.b, p.b, CONC); Q(p.b, n.b, n.c, p.c, hex(0xc8c1b3)); Q(p.c, n.c, n.d, p.d, CONC); } Q(p.d, n.d, n.e, p.e, GRASS); Q(p.e, n.e, n.g, p.g, f < 0 ? PAVE : GRASS); Q(p.g, n.g, n.h, p.h, GRASS); if (s <= s1 && (s - s0) % 4 === 0) { const m: V3 = [(p.b[0] + p.c[0]) / 2, p.b[1], (p.b[2] + p.c[2]) / 2]; P.tube(m, [m[0], m[1] + .9, m[2]], .025, .025, hex(0x6d7f6e), 5); } p = n; } }
    // mouth: lintel, black inside, lid over the first metres
    const t = l.dir(s1), base = l.at(s1)[2], M = (k: number, h: number, o = 0): V3 => { const p = this.pt(l, s1 + o, k, 0); return [p[0], base + h, p[2]]; }, H = 5.9, L = 5.35, up = nat(s1, 1, 0) - base + 1; void t; C.quad(M(HW, L), M(-HW, H), M(-HW, up), M(HW, up), CONC); C.quad(M(HW, up), M(-HW, up), M(-HW, up, .4), M(HW, up, .4), hex(0xc8c1b3)); C.quad(M(-HW, up, .4), M(-HW, up - 1.2, .4), M(HW, up - 1.2, .4), M(HW, up, .4), CONC); C.quad(M(HW, L, 6), M(-HW, H, 6), M(-HW, H), M(HW, L), hex(0x3a3834)); for (const f of [-1, 1]) { const a = M(f * HW, -.4), b = M(f * HW, -.4, 6), h = f > 0 ? L : H, c = M(f * HW, h, 6), d = M(f * HW, h); f > 0 ? C.quad(a, b, c, d, hex(0x4a4844)) : C.quad(d, c, b, a, hex(0x4a4844)); } C.quad(M(HW, -.4, 6), M(-HW, -.4, 6), M(-HW, H, 6), M(HW, L, 6), [0, 0, 0]);
    for (let s = s1; s < end; s += 2) { const A = (o: number, k: number): V3 => { const p = this.pt(l, o, k, 0); return [p[0], nat(o, Math.sign(k), HW) + .01, p[2]]; }, o = Math.min(s + 2, end), k = HW + .32; C.quad(A(s, k), A(s, -k), A(o, -k), A(o, k), GRASS); }
  }
  rebase(o: THREE.Vector3) { this.group.position.subVectors(this.origin, o); }
  /** eye: world position to judge distances from. */
  tick(time: number, night: number, eye: THREE.Vector3) {
    this.late?.(); this.uNight.value = night; const e = eye.clone().sub(this.origin).applyQuaternion(this.group.quaternion.clone().invert()); this.poses.forEach((p, k) => { const s = this.time.state(k, time), c = this.pt(s.line, s.x + 16, 0, 0), r = Math.hypot(c[0] - e.x, c[2] - e.z); p.at = d => this.pt(s.line, s.x + d, 0, .008); p.doors = s.doors; p.front = s.front; p.dest = s.dest; p.asleep = s.asleep; p.near = r < 190; p.on = s.on && r < 2600; }); this.trams.update(this.poses, night);
  }
  dispose() { this.trams.dispose(); for (const o of this.own) o.dispose(); this.group.removeFromParent(); }
}
