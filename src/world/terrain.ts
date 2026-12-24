import { loadJson } from './load';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Quality } from '../types';
import { type BrandRow, Brands } from './brands';
import { carColor, CityKit, type Lane, Streets } from './city';
import { GROUND_HEAD, GROUND_MAP, layers, noField, noiseTex, Paint, paintMat, streetField } from './ground';
import { canvas, facadeTex, foliageTex, grassTex, rng } from './textures';

interface TileJson { h: string; b: number[][]; r: number[][]; a: number[][]; t: number[]; /** Furniture: kind, x, y, angle. */ f?: number[]; /** Crossings: x, y, angle, road width. */ x?: number[]; /** Shops: x, y, angle of the wall, width, trade, name. */ s?: [number, number, number, number, number, string][]; /** Chain stores. */ g?: BrandRow[]; /** Walls, fences and hedges. */ w?: number[][] }
export interface WorldJson { tiles: [number, number][]; ts: number; far: { x0: number; y0: number; nx: number; ny: number; step: number; h: string }; sky: number[][] }
const TS = 512, NV = 65, CELL = 8;
const u16 = (s: string) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new Uint16Array(a.buffer); };
// Land cover colours for a dry Madrid summer-autumn, indexed as in the exporter.
const LAND = ['#6f7449', '#9a9560', '#7f8c50', '#a59c8b', '#a19b92', '#857c70', '#b9a36c', '#959256', '#6f9a56', '#8a8455', '#4d6468', '#b39f83', '#6b6a68', '#9b9284', '#57aebb'];
const ROADW = [15, 12, 11, 9, 8, 6.5, 6, 5.5, 5, 4, 3, 2, 2.4, 1.6, 2];
const WALLS = ['#9c6a55', '#92604f', '#a87b66', '#bda48c', '#cdc2ae', '#dbd5ca', '#ab907b', '#86594c', '#c3b094', '#c2beb5', '#98705f'].map(c => new THREE.Color(c));
/** Street classes with cars parked along both kerbs. */
const PARK = new Set([4, 5, 7]); const YARD = [0x9c2f22, 0x24507d, 0xe4e5e3, 0x3c6b48, 0xc9762a, 0x8b9094].map(c => new THREE.Color(c)); const DARK = new THREE.Color(0x26282a), GREEN = new THREE.Color(0x14b35c), TABLE = new THREE.Color(0xb9bdbf), CHAIR = new THREE.Color(0x7d2f25), ONE = new THREE.Color(1, 1, 1), AWN = [0x8d1f1b, 0x22573a, 0xd8cfb8, 0x23405f, 0xb5542a].map(c => new THREE.Color(c));
/** Rows of bays inside each open car park: corner, direction, number of bays. */
function parking(d: TileJson): [number, number, number, number][] {
  const out: [number, number, number, number][] = [];
  for (const a of d.a) {
    if (a[0] !== 12) continue; const P: [number, number][] = []; for (let i = 1; i < a.length; i += 2) P.push([a[i] / 10, a[i + 1] / 10]); let bl = 0, t = 0; for (let i = 0; i < P.length; i++) { const e = P[(i + 1) % P.length], L = Math.hypot(e[0] - P[i][0], e[1] - P[i][1]); if (L > bl) { bl = L; t = Math.atan2(e[1] - P[i][1], e[0] - P[i][0]); } }
    const c = Math.cos(t), s = Math.sin(t), Q = P.map(([x, y]) => [x * c + y * s, -x * s + y * c]), u0 = Math.min(...Q.map(q => q[0])), u1 = Math.max(...Q.map(q => q[0])), v0 = Math.min(...Q.map(q => q[1])), v1 = Math.max(...Q.map(q => q[1])), inn = (u: number, v: number) => { let k = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) if (Q[i][1] > v !== Q[j][1] > v && u < (Q[j][0] - Q[i][0]) * (v - Q[i][1]) / (Q[j][1] - Q[i][1]) + Q[i][0]) k = !k; return k; };
    for (let v = v0 + .4, row = 0; v + 5 < v1 + .3; v += row++ % 2 ? 5.1 : 11.2) { let n = 0, st = 0; for (let u = u0 + .3; u < u1 + 2.5; u += 2.5) { const ok = u + 2.5 < u1 && inn(u + .3, v + .4) && inn(u + 2.2, v + 4.6) && inn(u + 2.2, v + .4) && inn(u + .3, v + 4.6); if (ok) { if (!n++) st = u; } else if (n) { if (n > 1) out.push([st * c - v * s, st * s + v * c, t, n]); n = 0; } } }
  }
  return out;
}
const ROOFS = ['#94664f', '#a07159', '#8b8984', '#9c9890', '#875b49', '#aeaaa1'].map(c => new THREE.Color(c));

export class Tile {
  readonly group = new THREE.Group(); readonly H: Uint16Array; readonly origin: THREE.Vector3; private own: { dispose(): void }[] = []; private lod: { m: THREE.InstancedMesh; n: number; near?: THREE.BufferGeometry; far?: THREE.BufferGeometry; at?: number }[] = []; private walls: number[] = []; readonly lanes: Lane[] = []; private taken = new Set<string>();
  constructor(readonly tx: number, readonly ty: number, readonly d: TileJson, m: TerrainMaterials, q: Quality, readonly lite = false) {
    this.H = u16(d.h); this.origin = new THREE.Vector3(tx * TS, 600, -ty * TS);
    const pos = new Float32Array(NV * NV * 3), uv = new Float32Array(NV * NV * 2), idx: number[] = [];
    for (let j = 0; j < NV; j++) for (let i = 0; i < NV; i++) { const k = j * NV + i; pos.set([i * CELL, this.H[k] / 20 - 100, -j * CELL], k * 3); uv.set([i / (NV - 1), j / (NV - 1)], k * 2); }
    for (let j = 0; j < NV - 1; j++) for (let i = 0; i < NV - 1; i++) { const a = j * NV + i, b = a + 1, c = a + NV, e = c + 1; (i + j) % 2 ? idx.push(a, b, e, a, e, c) : idx.push(a, b, c, b, e, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    this.work = this.make(g, m, q);
  }
  private work: Generator<void, void>;
  lit(n: number) { if (this.floor?.emissiveMap) this.floor.emissiveIntensity = n * .85; }
  /** Do one step of building the tile; true once it is complete. */
  step() { return !!this.work.next().done; }
  private *make(g: THREE.BufferGeometry, m: TerrainMaterials, q: Quality): Generator<void, void> {
    const { d, lite } = this; yield; const tex = this.paint(d, lite ? 256 : q === 'high' ? 1024 : 512), field = m.fancy && !lite ? streetField(d.r, TS, q === 'high' ? 1024 : 512, c => (c < 9 ? [ROADW[c] / 2 + (PARK.has(c) ? 2.05 : 0), (ROADW[c] + (c > 1 && c < 8 ? 9 : 3.4)) / 2] : [0, ROADW[c] / 2])) : null, mat = m.ground(tex, field), mesh = new THREE.Mesh(g, mat); mesh.receiveShadow = true; this.group.add(mesh); this.own.push(g, tex, mat); if (field) this.own.push(field); this.floor = mat; if (field) { yield; this.lines(d, m); }
    yield; this.buildings(d, m); yield; if (d.g) m.brands.build(d.g.map(g => (g[5] === 2 || this.onWall(g) ? g : this.rehang(g))).filter(g => g !== null), (x, y) => this.local(x, y) - 600, m.city.plain, m.city.front, (g, k) => { const x = new THREE.Mesh(g, k); x.castShadow = k === m.city.plain && !lite; x.receiveShadow = true; this.group.add(x); this.own.push(g); }); this.trees(d, m, q); if (!lite) { yield; this.lamps(d, m); this.pools(); yield* this.street(d, m, q); }
  }
  /** Height at tile-local east/north. */
  local(x: number, y: number) { const u = THREE.MathUtils.clamp(x / CELL, 0, NV - 1.001), v = THREE.MathUtils.clamp(y / CELL, 0, NV - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, H = this.H, k = j * NV + i; return ((H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + NV] * (1 - a) + H[k + NV + 1] * a) * b) / 20 + 500; }
  private paint(d: TileJson, N: number) {
    const r = rng(this.tx * 7919 + this.ty * 104729), S = N / TS, bare = !this.lite && TerrainMaterials.fancy;
    const t = canvas(N, N, c => {
      c.fillStyle = '#a79a78'; c.fillRect(0, 0, N, N); const path = (p: number[]) => { c.beginPath(); for (let i = 1; i < p.length; i += 2) c.lineTo(p[i] / 10 * S, N - p[i + 1] / 10 * S); };
      for (const a of d.a) { path(a); c.closePath(); c.fillStyle = LAND[a[0]] ?? LAND[1]; c.fill(); }
      for (let i = 0; i < 2600; i++) { const s = (2 + r() * 16) * S; c.fillStyle = r() > .5 ? 'rgba(60,54,30,.07)' : 'rgba(230,216,170,.07)'; c.beginPath(); c.ellipse(r() * N, r() * N, s, s * .6, r() * 3, 0, 7); c.fill(); }
      if (bare) return; c.lineCap = c.lineJoin = 'round'; const rd = [...d.r].sort((a, b) => b[0] - a[0]);
      for (const q of rd) if (q[0] < 9) { path(q); c.strokeStyle = '#b3aea4'; c.lineWidth = (ROADW[q[0]] + (q[0] > 1 && q[0] < 8 ? 9 : 3.4)) * S; c.stroke(); }
      if (!this.lite) for (const q of rd) if (PARK.has(q[0])) { path(q); c.strokeStyle = '#8a867e'; c.lineWidth = (ROADW[q[0]] + 4.6) * S; c.stroke(); path(q); c.strokeStyle = '#646260'; c.lineWidth = (ROADW[q[0]] + 4.1) * S; c.stroke(); }
      for (const q of rd) { path(q); c.strokeStyle = q[0] < 9 ? '#5c5b5a' : q[0] === 10 ? '#b8a680' : '#b5ada0'; c.lineWidth = ROADW[q[0]] * S; c.stroke(); }
      if (!this.lite) { c.lineCap = 'butt'; c.strokeStyle = 'rgba(238,236,228,.75)'; c.lineWidth = Math.max(.7, .12 * S); for (const p of parking(d)) { const [x, y, a, n] = p, ux = Math.cos(a), uy = Math.sin(a); c.beginPath(); for (let i = 0; i <= n; i++) { const X = (x + ux * i * 2.5) * S, Y = N - (y + uy * i * 2.5) * S; c.moveTo(X, Y); c.lineTo(X - uy * 5 * S, Y - ux * 5 * S); } c.stroke(); }
        const X = d.x ?? []; c.fillStyle = 'rgba(240,238,230,.9)'; for (let i = 0; i < X.length; i += 4) { c.save(); c.translate(X[i] / 10 * S, N - X[i + 1] / 10 * S); c.rotate(-X[i + 2] * Math.PI / 180); const w = X[i + 3] / 10; for (let z = -w / 2 + .3; z < w / 2; z += 1) c.fillRect(-1.6 * S, z * S, 3.2 * S, .5 * S); c.restore(); } c.lineCap = 'round'; }
      c.setLineDash([4 * S, 6 * S]); for (const q of rd) if (q[0] < 5) { path(q); c.strokeStyle = 'rgba(240,238,230,.8)'; c.lineWidth = Math.max(.8, .22 * S); c.stroke(); }
    }, { repeat: false, aniso: 8 }); return t;
  }
  /** Height on the drawn triangles, for things that lie flat on the ground. */
  private flat(x: number, y: number) { const u = THREE.MathUtils.clamp(x / CELL, 0, NV - 1.001), v = THREE.MathUtils.clamp(y / CELL, 0, NV - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, H = this.H, k = j * NV + i, A = H[k], B = H[k + 1], C = H[k + NV], E = H[k + NV + 1]; return ((i + j) % 2 ? (a > b ? A + (B - A) * a + (E - B) * b : A + (C - A) * b + (E - C) * a) : a + b < 1 ? A + (B - A) * a + (C - A) * b : E + (C - E) * (1 - a) + (B - E) * (1 - b)) / 20 - 100; }
  /** Lane dashes, crossings and parking bays. */
  private lines(d: TileJson, m: TerrainMaterials) {
    const P = new Paint((x, y) => this.flat(x, y)), ins = (x: number, y: number) => x > 0 && x < TS && y > 0 && y < TS, X = d.x ?? [], near = (x: number, y: number) => { for (let i = 0; i < X.length; i += 4) if (Math.abs(X[i] / 10 - x) < 3.5 && Math.abs(X[i + 1] / 10 - y) < 3.5) return true; return false; };
    for (const q of d.r) { if (q[0] > 5) continue; let s = 0; const w = ROADW[q[0]], one = q[0] < 4 ? [-w / 2 + .35, w / 2 - .35] : [], off = w > 11 ? [-w / 6, w / 6] : [0]; for (let i = 1; i + 3 < q.length; i += 2) { const ax = q[i] / 10, ay = q[i + 1] / 10, bx = q[i + 2] / 10, by = q[i + 3] / 10, L = Math.hypot(bx - ax, by - ay); if (L < .1) continue; const ux = (bx - ax) / L, uy = (by - ay) / L, seg = (a: number, b: number, o: number, t: number) => { const x0 = ax + ux * a - uy * o, y0 = ay + uy * a + ux * o, x1 = ax + ux * b - uy * o, y1 = ay + uy * b + ux * o; if (ins(x0, y0) && ins(x1, y1) && !near((x0 + x1) / 2, (y0 + y1) / 2)) P.line(x0, y0, x1, y1, t); }; for (let k = Math.floor(s / 7.5); k * 7.5 < s + L; k++) { const a = Math.max(0, k * 7.5 - s), b = Math.min(L, k * 7.5 + 3 - s); if (b > a) for (const o of off) seg(a, b, o, .11); } if (q[0] < 3) for (const o of one) for (let a = 0; a < L; a += 12) seg(a, Math.min(L, a + 12), o, .11); s += L; } }
    for (let i = 0; i < X.length; i += 4) { const x = X[i] / 10, y = X[i + 1] / 10, a = X[i + 2] * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a), w = X[i + 3] / 10; if (ins(x, y)) for (let z = -w / 2 + .5; z < w / 2 - .2; z += 1) P.line(x - ux * 1.6 + uy * z, y - uy * 1.6 - ux * z, x + ux * 1.6 + uy * z, y + uy * 1.6 - ux * z, .5, .78); }
    for (const [x, y, a, n] of parking(d)) { const ux = Math.cos(a), uy = Math.sin(a); for (let i = 0; i <= n; i++) { const x0 = x + ux * i * 2.5, y0 = y + uy * i * 2.5; P.line(x0, y0, x0 - uy * 5, y0 + ux * 5, .1); } }
    const g = P.build(); if (g) { const k = new THREE.Mesh(g, m.paint); k.receiveShadow = true; this.group.add(k); this.own.push(g); }
  }
  private buildings(d: TileJson, m: TerrainMaterials) {
    const W: { p: number[]; n: number[]; u: number[]; c: number[] }[] = [0, 1, 2, 3].map(() => ({ p: [], n: [], u: [], c: [] })), R = { p: [] as number[], n: [] as number[], c: [] as number[] };
    d.b.forEach((b, bi) => {
      const r = rng(bi * 31 + this.tx * 977 + this.ty * 131), kind = b[1], n = (b.length - 2) / 2, P: THREE.Vector2[] = []; let lo = 1e9, hi = -1e9;
      for (let i = 0; i < n; i++) { const x = b[2 + i * 2] / 10, y = b[3 + i * 2] / 10; P.push(new THREE.Vector2(x, y)); const h = this.local(x, y) - 600; lo = Math.min(lo, h); hi = Math.max(hi, h); }
      const ox = this.tx * TS, oy = this.ty * TS; if (Tile.foul && P.some((p, i) => { const e = P[(i + 1) % n]; return Tile.foul!(p.x + ox, -(p.y + oy), e.x + ox, -(e.y + oy)); })) { this.gone.push(P); return; } if (Tile.skip?.(P.reduce((s, p) => s + p.x, 0) / n + ox, -(P.reduce((s, p) => s + p.y, 0) / n + oy))) { this.gone.push(P); return; } this.polys.push(P);
      const hut = kind !== 1 && (() => { const A = Math.abs(THREE.ShapeUtils.area(P)), per = P.reduce((l, p, i) => l + p.distanceTo(P[(i + 1) % n]), 0); return A < 80 || (A < 260 && A / per < 1.9); })(), y0 = lo - .5, h = hut ? Math.min(2.7, b[0] / 10) : b[0] / 10, y1 = Math.max(hi, lo + 1) + h, style = kind === 1 ? 3 : h > 32 ? (r() > .5 ? 2 : 1) : r() > .5 ? 0 : 1, w = W[style], col = WALLS[kind === 1 ? 9 : (r() * WALLS.length) | 0].clone().multiplyScalar(.85 + r() * .25);
      let u = 0;
      for (let i = 0; i < n; i++) {
        const a = P[i], e = P[(i + 1) % n], L = a.distanceTo(e); if (L < .05) continue; const bays = Math.max(1, Math.round(L / 3)) / 4, nx = (e.y - a.y) / L, nz = (e.x - a.x) / L, v1 = Math.max(.25, Math.round((y1 - y0) / 3) / 4), u1 = u + bays;
        if (hut) { R.p.push(a.x, y0, -a.y, e.x, y0, -e.y, e.x, y1, -e.y, a.x, y0, -a.y, e.x, y1, -e.y, a.x, y1, -a.y); for (let k = 0; k < 6; k++) { R.n.push(nx, 0, nz); const s = k === 0 || k === 1 || k === 3 ? .3 : .46; R.c.push(s, s * .93, s * .8); } continue; } // sheds and lineside huts: plain render
        if (!this.lite && kind === 0 && h > 6 && L > 2.5) this.walls.push(a.x, a.y, e.x, e.y, this.local(a.x, a.y) - 600, this.local(e.x, e.y) - 600, nx, nz, (col.r + col.g + col.b) / 3);
        w.p.push(a.x, y0, -a.y, e.x, y0, -e.y, e.x, y1, -e.y, a.x, y0, -a.y, e.x, y1, -e.y, a.x, y1, -a.y); w.u.push(u, 0, u1, 0, u1, v1, u, 0, u1, v1, u, v1);
        for (let k = 0; k < 6; k++) { w.n.push(nx, 0, nz); const s = k === 0 || k === 1 || k === 3 ? .62 : 1; w.c.push(col.r * s, col.g * s, col.b * s); } u = u1;
      }
      const rc = ROOFS[kind === 2 ? ((r() * 2) | 0) : 2 + ((r() * 4) | 0)], tri = THREE.ShapeUtils.triangulateShape(P, []);
      if (kind === 2 && n <= 8) { // hipped tile roof
        const c = P.reduce((s, p) => s.add(p), new THREE.Vector2()).divideScalar(n), top = y1 + Math.min(2.6, Math.sqrt(Math.abs(THREE.ShapeUtils.area(P))) * .22);
        for (let i = 0; i < n; i++) { const a = P[i], e = P[(i + 1) % n], v = new THREE.Vector3(e.x - a.x, 0, -(e.y - a.y)).cross(new THREE.Vector3(c.x - a.x, top - y1, -(c.y - a.y))).normalize(); R.p.push(a.x, y1, -a.y, e.x, y1, -e.y, c.x, top, -c.y); for (let k = 0; k < 3; k++) { R.n.push(v.x, v.y, v.z); R.c.push(rc.r, rc.g, rc.b); } }
      } else for (const t of tri) for (const i of t) { R.p.push(P[i].x, y1, -P[i].y); R.n.push(0, 1, 0); R.c.push(rc.r, rc.g, rc.b); }
      if (h > 12 && kind === 0 && tri.length) { const c = P.reduce((s, p) => s.add(p), new THREE.Vector2()).divideScalar(n), bx = new THREE.BoxGeometry(4, 2.8, 4).toNonIndexed(); const a = bx.attributes; for (let i = 0; i < a.position.count; i++) { R.p.push(c.x + a.position.getX(i), y1 + 1.3 + a.position.getY(i), -c.y + a.position.getZ(i)); R.n.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)); R.c.push(col.r * .9, col.g * .9, col.b * .9); } }
    });
    const add = (p: number[], n: number[], c: number[], u: number[] | null, mat: THREE.Material) => { if (!p.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); if (u) g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); const x = new THREE.Mesh(g, mat); x.castShadow = x.receiveShadow = true; this.group.add(x); this.own.push(g); };
    W.forEach((w, i) => add(w.p, w.n, w.c, w.u, m.walls[i])); add(R.p, R.n, R.c, null, m.roof);
  }
  private trees(d: TileJson, m: TerrainMaterials, q: Quality) {
    const r = rng(this.tx * 13 + this.ty * 17 + 5), pts: [number, number, number][] = []; const max = (q === 'high' ? 900 : q === 'medium' ? 450 : 180) * (this.lite ? .35 : 1);
    for (let i = 0; i < d.t.length; i += 2) pts.push([d.t[i] / 10, d.t[i + 1] / 10, 0]);
    if (pts.length > max * .6) { for (let i = pts.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [pts[i], pts[j]] = [pts[j], pts[i]]; } pts.length = (max * .6) | 0; }
    for (const a of d.a) { // scatter in woodland, scrub, parks and orchards
      const dens = ({ 0: 1 / 110, 2: 1 / 420, 7: 1 / 160, 9: 1 / 260 } as Record<number, number>)[a[0]]; if (!dens) continue; const P: THREE.Vector2[] = []; for (let i = 1; i < a.length; i += 2) P.push(new THREE.Vector2(a[i] / 10, a[i + 1] / 10));
      const bb = new THREE.Box2().setFromPoints(P), n = Math.min(600, (bb.max.x - bb.min.x) * (bb.max.y - bb.min.y) * dens);
      for (let i = 0; i < n && pts.length < max; i++) { const x = bb.min.x + r() * (bb.max.x - bb.min.x), y = bb.min.y + r() * (bb.max.y - bb.min.y); let c = false; for (let j = 0, k = P.length - 1; j < P.length; k = j++) if (P[j].y > y !== P[k].y > y && x < ((P[k].x - P[j].x) * (y - P[j].y)) / (P[k].y - P[j].y) + P[j].x) c = !c; if (c && this.clear?.(this.tx * TS + x, -(this.ty * TS + y))) pts.push([x, y, a[0] === 9 ? 2 : 1]); }
    }
    if (!this.lite) this.open(d, r, q === 'high' ? 2600 : q === 'medium' ? 1200 : 420, (x, y, land) => { if (land === 4 || land === 5) { if (land === 4 && r() < .3) pts.push([x, y, r() < .3 ? 1 : 2]); return; } const n = Math.sin((x + this.tx * TS) * .043) + Math.sin((y + this.ty * TS) * .051 + x * .02) + r() * 1.6; if (n > .35) pts.push([x, y, n > 2.3 ? (r() < .5 ? 0 : 1) : 2]); });
    for (const k of [0, 1, 2]) {
      const l = pts.filter(p => p[2] === k && p[0] > 0 && p[0] < TS && p[1] > 0 && p[1] < TS); if (!l.length) continue; for (let i = l.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [l[i], l[j]] = [l[j], l[i]]; } const [near, far, wood, leaf] = m.trees[k], im = new THREE.InstancedMesh(near, m.leaf[leaf], l.length), tr = wood && new THREE.InstancedMesh(wood, m.bark, l.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), c = new THREE.Color();
      l.forEach(([x, y], i) => { const s = .75 + r() * .6; Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28); M.compose(new THREE.Vector3(x, this.local(x, y) - 600 - .1, -y), Q, new THREE.Vector3(s, s * (.9 + r() * .25), s)); im.setMatrixAt(i, M); tr?.setMatrixAt(i, M); im.setColorAt(i, c.setHSL(.17 + r() * .1, .1 + r() * .25, .7 + r() * .22)); });
      im.castShadow = q !== 'low' && !this.lite; if (this.lite) im.geometry = far; this.group.add(im); this.own.push(im); this.lod.push({ m: im, n: l.length, near, far }); if (tr && !this.lite) { this.group.add(tr); this.own.push(tr); tr.castShadow = im.castShadow; this.lod.push({ m: tr, n: l.length }); }
    }
  }
  /** Random spots on ground that nothing else uses: clear of buildings, roads, car parks, pitches, water and the railway. */
  private open(d: TileJson, r: () => number, n: number, f: (x: number, y: number, land: number) => void) {
    const C = 128, g = this.roads ??= (() => { const g = new Uint8Array(C * C); for (const a of d.r) { const w = ROADW[a[0]] / 2 + (a[0] < 9 ? 3.4 : 1), k = Math.ceil(w / 4); for (let i = 1; i + 3 < a.length; i += 2) { const ax = a[i] / 10, ay = a[i + 1] / 10, bx = a[i + 2] / 10, by = a[i + 3] / 10, m = Math.ceil(Math.hypot(bx - ax, by - ay) / 3) || 1; for (let j = 0; j <= m; j++) { const X = ax + (bx - ax) * j / m, Y = ay + (by - ay) * j / m, cx = Math.floor(X / 4), cy = Math.floor(Y / 4); for (let u = -k; u <= k; u++) for (let v = -k; v <= k; v++) if (cx + u >= 0 && cx + u < C && cy + v >= 0 && cy + v < C && Math.hypot((cx + u + .5) * 4 - X, (cy + v + .5) * 4 - Y) < w + 1.6) g[(cy + v) * C + cx + u] = 1; } } } return g; })();
    const A = this.areas ??= d.a.map(a => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 1; i < a.length; i += 2) { x0 = Math.min(x0, a[i]); x1 = Math.max(x1, a[i]); y0 = Math.min(y0, a[i + 1]); y1 = Math.max(y1, a[i + 1]); } return { a, x0, x1, y0, y1 }; });
    for (let i = 0; i < n; i++) { const x = 1 + r() * (TS - 2), y = 1 + r() * (TS - 2); if (g[Math.floor(y / 4) * C + Math.floor(x / 4)] || !(this.clear?.(this.tx * TS + x, -(this.ty * TS + y)) ?? true)) continue; { const X = this.tx * TS + x, Z = -(this.ty * TS + y); if (Tile.yard?.(X, Z)) continue; if (Tile.foul && (Tile.foul(X - 3, Z, X + 3, Z) || Tile.foul(X, Z - 3, X, Z + 3))) continue; } let land = -1; const X = x * 10, Y = y * 10; for (const { a, x0, x1, y0, y1 } of A) { if (X < x0 || X > x1 || Y < y0 || Y > y1) continue; let c = false; for (let j = 1, k = a.length - 2; j < a.length; k = j, j += 2) if (a[j + 1] > Y !== a[k + 1] > Y && X < (a[k] - a[j]) * (Y - a[j + 1]) / (a[k + 1] - a[j + 1]) + a[j]) c = !c; if (c) land = a[0]; } if (land === 0 || land === 6 || land === 7 || land === 8 || land === 10 || land === 12 || land === 14 || this.built(x, y)) continue; f(x, y, land); }
  }
  private floor?: THREE.MeshStandardMaterial; private posts: number[] = [];
  /** Light the ground under the street lamps after dark. */
  private pools() { const P = this.posts, f = this.floor; if (!P.length || !f) return; const N = 256, k = N / TS, t = canvas(N, N, c => { c.fillStyle = '#000'; c.fillRect(0, 0, N, N); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < P.length; i += 2) { const x = P[i] * k, y = N - P[i + 1] * k, g = c.createRadialGradient(x, y, 0, x, y, 17 * k); g.addColorStop(0, 'rgba(176,138,92,.75)'); g.addColorStop(.4, 'rgba(120,90,58,.34)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - 17 * k, y - 17 * k, 34 * k, 34 * k); } }, { repeat: false }); f.emissiveMap = t; f.emissive.set(0xffffff); f.emissiveIntensity = 0; this.own.push(t); }
  private roads?: Uint8Array; private areas?: { a: number[]; x0: number; x1: number; y0: number; y1: number }[];
  /** Street lights along main roads: posts plus night glow. */
  private lamps(d: TileJson, m: TerrainMaterials) {
    const P: number[] = [], A: number[] = [], F = d.f ?? []; for (let i = 0; i < F.length; i += 4) if (F[i] === 0 && P.length < 400) { P.push(F[i + 1] / 10, F[i + 2] / 10); A.push(F[i + 3] * Math.PI / 180 + Math.PI); } const real = P.length > 24; if (!real) for (const q of d.r) { if (q[0] > 6) continue; for (let i = 1; i + 3 < q.length; i += 2) { const ax = q[i] / 10, ay = q[i + 1] / 10, bx = q[i + 2] / 10, by = q[i + 3] / 10, L = Math.hypot(bx - ax, by - ay), w = ROADW[q[0]] / 2 + 1; for (let s = 12; s < L; s += 32) { const x = ax + (bx - ax) * s / L + (by - ay) / L * w, y = ay + (by - ay) * s / L - (bx - ax) / L * w; if (x > 0 && x < TS && y > 0 && y < TS && P.length < 400 && (this.clear?.(this.tx * TS + x, -(this.ty * TS + y)) ?? true)) P.push(x, y); } } }
    if (!P.length) return; const im = new THREE.InstancedMesh(m.lampGeo, m.lampMat, P.length / 2), M = new THREE.Matrix4(); this.posts = P; for (let i = 0; i < P.length; i += 2) im.setMatrixAt(i / 2, M.makeRotationY(A[i / 2] ?? 0).setPosition(P[i], this.local(P[i], P[i + 1]) - 600, -P[i + 1])); this.group.add(im); this.own.push(im);
  }
  /** Everything at street level. */
  private *street(d: TileJson, m: TerrainMaterials, q: Quality): Generator<void, void> {
    const K = m.city, r = rng(this.tx * 53 + this.ty * 91 + 7), ox = this.tx * TS, oy = this.ty * TS, H = (x: number, y: number) => this.local(x, y) - 600, free = (x: number, y: number) => x > 0 && x < TS && y > 0 && y < TS && (this.clear?.(ox + x, -(oy + y)) ?? true);
    for (const a of d.r) { const n = (a.length - 1) / 2, p = new Float32Array(n * 2); let len = 0; for (let i = 0; i < n; i++) { p[i * 2] = ox + a[1 + i * 2] / 10; p[i * 2 + 1] = -(oy + a[2 + i * 2] / 10); if (i) len += Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]); } this.lanes.push({ p, c: a[0], len, tile: `${this.tx}_${this.ty}` }); }
    // ground floors
    const mesh = (p: number[], n: number[], u: number[] | null, c: number[] | null, mat: THREE.Material, sh = false) => { if (!p.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); if (u) g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); if (c) g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const x = new THREE.Mesh(g, mat); x.receiveShadow = true; x.castShadow = sh; this.group.add(x); this.own.push(g); };
    { const p: number[] = [], n: number[] = [], u: number[] = [], c: number[] = [], W = this.walls; for (let i = 0; i < W.length; i += 9) { const [ax, ay, bx, by, h0, h1, nx, nz, k] = W.slice(i, i + 9), L = Math.hypot(bx - ax, by - ay), o = .05, u0 = Math.round(r() * 8) / 8, u1 = u0 + L / 24, A = [ax + nx * o, -ay + nz * o], B = [bx + nx * o, -by + nz * o]; p.push(A[0], h0 - .3, A[1], B[0], h1 - .3, B[1], B[0], h1 + 3.5, B[1], A[0], h0 - .3, A[1], B[0], h1 + 3.5, B[1], A[0], h0 + 3.5, A[1]); u.push(u0, 0, u1, 0, u1, 1, u0, 0, u1, 1, u0, 1); for (let j = 0; j < 6; j++) { n.push(nx, 0, nz); const s = .55 + k * .5; c.push(s, s, s); } } mesh(p, n, u, c, K.street); this.walls = []; }
    // shops
    yield;
    const S = (d.s ?? []).filter(x => this.onWall(x)).slice(0, q === 'high' ? 140 : q === 'medium' ? 90 : 40); if (S.length) {
      const names = K.signs4(S.map(x => [x[5], x[4]])), p: number[] = [], n: number[] = [], u: number[] = [], c: number[] = [], sp: number[] = [], sn: number[] = [], su: number[] = [], ap: number[] = [], an: number[] = [], ac: number[] = []; this.own.push(names.mat);
      S.forEach((x, i) => { const a = x[2] * Math.PI / 180, nx = Math.cos(a), ny = Math.sin(a), w = x[3] / 20, X = x[0] / 10, Y = x[1] / 10, y0 = H(X + nx * 1.5, Y + ny * 1.5), at = (s: number, o: number, y: number) => [X - ny * s + nx * o, y0 + y, -(Y + nx * s + ny * o)], Q = (P: number[], N: number[], e: number[][], nn: number[]) => { for (const k of [0, 1, 2, 0, 2, 3]) { P.push(...e[k]); N.push(...nn); } }, N0 = [nx, 0, -ny];
        Q(p, n, [at(-w, .12, -.3), at(w, .12, -.3), at(w, .12, 2.75), at(-w, .12, 2.75)], N0); const v0 = x[4] / 10 + .002, v1 = v0 + .096; u.push(v0, 0, v1, 0, v1, 1, v0, 0, v1, 1, v0, 1); for (let k = 0; k < 6; k++) c.push(1, 1, 1);
        Q(sp, sn, [at(-w, .3, 2.75), at(w, .3, 2.75), at(w, .26, 3.5), at(-w, .26, 3.5)], N0); const g = names.uv(i); su.push(g[0], g[1], g[2], g[1], g[2], g[3], g[0], g[1], g[2], g[3], g[0], g[3]);
        const box = (s0: number, s1: number, o0: number, o1: number, y1: number, y2: number, col: THREE.Color) => { const e = [at(s0, o0, y1), at(s1, o0, y1), at(s1, o1, y1), at(s0, o1, y1), at(s0, o0, y2), at(s1, o0, y2), at(s1, o1, y2), at(s0, o1, y2)]; for (const [f, nn] of [[[4, 7, 6, 5], [0, 1, 0]], [[0, 1, 2, 3], [0, -1, 0]], [[3, 2, 6, 7], N0], [[0, 3, 7, 4], [ny, 0, nx]], [[2, 1, 5, 6], [-ny, 0, -nx]]] as [number[], number[]][]) { Q(ap, an, f.map(z => e[z]), nn); for (let k = 0; k < 6; k++) ac.push(col.r, col.g, col.b); } };
        box(-w, w, 0, .25, 2.72, 3.52, DARK); if (x[4] === 3) { box(w - .3, w - .12, .3, 1.1, 3.1, 3.36, GREEN); box(w - .3, w - .12, .57, .83, 2.83, 3.63, GREEN); }
        if ((x[4] < 3 || x[4] === 5) && i % 5 < 3) { const col = AWN[(i * 7 + x[4]) % AWN.length], e = [at(-w, .3, 2.74), at(w, .3, 2.74), at(w, 1.7, 2.25), at(-w, 1.7, 2.25)]; Q(ap, an, [e[3], e[2], e[1], e[0]], [nx * .33, .94, -ny * .33]); for (let k = 0; k < 6; k++) ac.push(col.r, col.g, col.b); Q(ap, an, [at(-w, 1.7, 2.05), at(w, 1.7, 2.05), e[2], e[3]], N0); for (let k = 0; k < 6; k++) ac.push(col.r * .85, col.g * .85, col.b * .85); }
        if (x[4] < 2 && q !== 'low' && i % 3) for (const s of [-w * .55, w * .45]) { const o = 2.9; box(s - .32, s + .32, o - .32, o + .32, .7, .74, TABLE); box(s - .04, s + .04, o - .04, o + .04, 0, .7, DARK); for (const z of [-.62, .62]) { box(s + z - .19, s + z + .19, o - .19, o + .19, .42, .46, CHAIR); box(s + z + (z > 0 ? .16 : -.2), s + z + (z > 0 ? .2 : -.16), o - .19, o + .19, .1, .85, CHAIR); } } });
      mesh(p, n, u, c, K.front); mesh(sp, sn, su, null, names.mat); mesh(ap, an, null, ac, K.plain);
    }
    // walls, hedges and fences
    yield;
    { const p: number[] = [], n: number[] = [], c: number[] = [], fp: number[] = [], fn: number[] = [], fu: number[] = []; for (const w of d.w ?? []) for (let i = 1; i + 3 < w.length; i += 2) { const ax = w[i] / 10, ay = w[i + 1] / 10, bx = w[i + 2] / 10, by = w[i + 3] / 10, L = Math.hypot(bx - ax, by - ay); if (L < .3 || L > 200) continue; const ux = (bx - ax) / L, uy = (by - ay) / L, parts = Math.max(1, Math.ceil(L / 12)); for (let j = 0; j < parts; j++) { const x0 = ax + ux * L * j / parts, y0 = ay + uy * L * j / parts, x1 = ax + ux * L * (j + 1) / parts, y1 = ay + uy * L * (j + 1) / parts; if (!free((x0 + x1) / 2, (y0 + y1) / 2)) continue; const h0 = H(x0, y0), h1 = H(x1, y1); if (w[0] === 1) { fp.push(x0, h0, -y0, x1, h1, -y1, x1, h1 + 1.9, -y1, x0, h0, -y0, x1, h1 + 1.9, -y1, x0, h0 + 1.9, -y0); const u = L / parts / 2; fu.push(0, 0, u, 0, u, 1, 0, 0, u, 1, 0, 1); for (let k = 0; k < 6; k++) fn.push(uy, 0, ux); continue; } const t = w[0] === 2 ? .45 : .14, hh = w[0] === 2 ? 1.3 : 2.1, e = (X: number, Y: number, h: number, s: number, up: number) => [X + uy * t * s, h + up, -(Y - ux * t * s)], P0 = [e(x0, y0, h0, 1, -.2), e(x1, y1, h1, 1, -.2), e(x1, y1, h1, 1, hh), e(x0, y0, h0, 1, hh)], P1 = [e(x1, y1, h1, -1, -.2), e(x0, y0, h0, -1, -.2), e(x0, y0, h0, -1, hh), e(x1, y1, h1, -1, hh)], T = [P0[3], P0[2], P1[3], P1[2]]; for (const [f, nn, k] of [[P0, [uy, 0, ux], 1], [P1, [-uy, 0, -ux], .9], [T, [0, 1, 0], 1.1]] as [number[][], number[], number][]) for (const z of [0, 1, 2, 0, 2, 3]) { p.push(...f[z]); n.push(...nn); const g = z < 2 ? .75 : 1; w[0] === 2 ? c.push(.1 * k * g, .17 * k * g, .045 * k * g) : c.push(.5 * k * g, .46 * k * g, .4 * k * g); } } } mesh(p, n, null, c, K.plain, true); mesh(fp, fn, fu, null, K.fence); }
    yield;
    // instanced things: far shape beyond `at` metres
    const inst = (g: THREE.BufferGeometry, l: [number, number, number, THREE.Color?][], at: number, far?: THREE.BufferGeometry, sh = true) => { if (!l.length) return; const im = new THREE.InstancedMesh(g, K.mat, l.length), M = new THREE.Matrix4(); l.forEach(([x, y, a, col], i) => { im.setMatrixAt(i, M.makeRotationY(a).setPosition(x, H(x, y) + .02, -y)); im.setColorAt(i, col ?? ONE); }); im.castShadow = sh && q === 'high'; im.receiveShadow = true; this.group.add(im); this.own.push(im); this.lod.push({ m: im, n: l.length, near: far ? g : undefined, far, at }); };
    const lots = parking(d), kerb = d.r.reduce((l, a) => { if (PARK.has(a[0])) for (let i = 1; i + 3 < a.length; i += 2) l += Math.hypot(a[i + 2] - a[i], a[i + 3] - a[i + 1]) / 10; return l; }, 0), cap = q === 'high' ? 900 : q === 'medium' ? 420 : 90, thin = Math.min(1, cap / (kerb / 4 + lots.reduce((n, p) => n + p[3] * .74, 0) + 1)), cars: [number, number, number, THREE.Color?][][] = [[], [], []]; let nc = 0; const addCar = (x: number, y: number, a: number) => { if (nc >= cap || !free(x, y) || this.built(x, y)) return; const k = `${Math.round(x / 2.2)},${Math.round(y / 2.2)}`; if (this.taken.has(k)) return; this.taken.add(k); nc++; const t = r(); cars[t < .55 ? 0 : t < .87 ? 1 : 2].push([x, y, a, carColor(r())]); };
    for (const [x, y, a, n] of lots) for (let i = 0; i < n; i++) if (r() < .74 * thin) { const c = 1.25 + i * 2.5; addCar(x + Math.cos(a) * c - Math.sin(a) * 2.5, y + Math.sin(a) * c + Math.cos(a) * 2.5, a + (r() < .75 ? 0 : Math.PI)); }
    const X = d.x ?? [], zebra = (x: number, y: number) => { for (let i = 0; i < X.length; i += 4) if (Math.abs(X[i] / 10 - x) < 5 && Math.abs(X[i + 1] / 10 - y) < 5) return true; return false; };
    for (const a of d.r) { if (!PARK.has(a[0])) continue; for (let i = 1; i + 3 < a.length; i += 2) { const ax = a[i] / 10, ay = a[i + 1] / 10, bx = a[i + 2] / 10, by = a[i + 3] / 10, L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L, w = ROADW[a[0]] / 2 + 1, g = Math.atan2(-ux, uy); for (let s = i === 1 ? 9 : 3; s < L - (i + 5 > a.length ? 9 : 2); s += 5.6) for (const sd of [-1, 1]) { if (r() > .7 * thin) continue; const x = ax + ux * s + uy * w * sd, y = ay + uy * s - ux * w * sd; if (!zebra(x, y)) addCar(x, y, g + (sd > 0 ? 0 : Math.PI)); } } }
    cars.forEach((l, i) => inst(K.cars[i], l, 190, K.far));
    yield;
    { const tr: [number, number, number, THREE.Color?][] = [], bx: [number, number, number, THREE.Color?][] = []; if (q !== 'low') this.open(d, r, q === 'high' ? 420 : 200, (x, y, land) => { if (land !== 4) return; const [w, a] = this.wallNear(x, y); if (w > 26 || w < 5) return; const k = `${Math.round(x / 9)},${Math.round(y / 9)}`; if (this.taken.has(k)) return; this.taken.add(k); (r() < .5 ? tr : bx).push([x, y, a + (r() < .3 ? Math.PI / 2 : 0), YARD[(r() * YARD.length) | 0]]); }); inst(K.truck, tr, 800); inst(K.box, bx, 800); }
    const F = d.f ?? [], P: Record<number, [number, number, number][]> = {}; for (let i = 0; i < F.length; i += 4) { const k = F[i], x = F[i + 1] / 10, y = F[i + 2] / 10; if (k && free(x, y) && !this.built(x, y)) (P[k] ??= []).push([x, y, F[i + 3] * Math.PI / 180 - Math.PI / 2]); } for (const k in P) inst(K.prop[k], P[k], +k === 6 || +k === 4 ? 700 : 420, undefined, +k === 6);
  }
  /** Distance to the nearest building wall and the angle along it. */
  /** False only when the building a sign belongs to was left out for standing on the line; one just over the tile edge counts as there. */
  private onWall(g: readonly (number | string)[]) { const x = Number(g[0]) / 10, y = Number(g[1]) / 10; return this.wallNear(x, y)[0] < 1.6 || !this.gone.some(P => P.some((p, i) => { const e = P[(i + 1) % P.length], dx = e.x - p.x, dy = e.y - p.y, t = Math.max(0, Math.min(1, ((x - p.x) * dx + (y - p.y) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p.x + dx * t - x, p.y + dy * t - y) < 1.6; })); }
  /** Moves a chain's sign from a building that is not drawn to the nearest wall that faces it. */
  private rehang(g: BrandRow): BrandRow | null {
    const x = g[0] / 10, y = g[1] / 10; let D = 90, out: BrandRow | null = null; for (const P of this.polys) { const cw = THREE.ShapeUtils.isClockWise(P) ? -1 : 1; if (Math.abs(THREE.ShapeUtils.area(P)) < 130) continue; for (let i = 0; i < P.length; i++) { const p = P[i], e = P[(i + 1) % P.length], L = p.distanceTo(e); if (L < 8) continue; const nx = (e.y - p.y) / L * cw, ny = -(e.x - p.x) / L * cw, mx = (p.x + e.x) / 2, my = (p.y + e.y) / 2, d = Math.hypot(mx - x, my - y); if (d < D && (x - mx) * nx + (y - my) * ny > 0) { D = d; out = [Math.round(mx * 10), Math.round(my * 10), Math.round(Math.atan2(ny, nx) * 180 / Math.PI), Math.round(Math.min(L - 1, 14) * 10), g[4], 0, g[6]]; } } } return out;
  }
  private gone: THREE.Vector2[][] = [];
  private wallNear(x: number, y: number): [number, number] { let b = 1e9, a = 0; for (const P of this.polys) { if (Math.abs(P[0].x - x) > 160 || Math.abs(P[0].y - y) > 160) continue; for (let i = 0; i < P.length; i++) { const p = P[i], e = P[(i + 1) % P.length], dx = e.x - p.x, dy = e.y - p.y, l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - p.x) * dx + (y - p.y) * dy) / l)), D = Math.hypot(p.x + dx * t - x, p.y + dy * t - y); if (D < b) { b = D; a = Math.atan2(-dx, dy); } } } return [b, a]; }
  /** Set by TerrainManager: true when a world position is clear of the railway. */
  get clear() { return Tile.clearFn; } static clearFn?: (x: number, z: number) => boolean; /** Buildings modelled by hand elsewhere, by centroid. */ static skip?: (x: number, z: number) => boolean; /** Track fans where nothing grows. */ static yard?: (x: number, z: number) => boolean; /** True when a wall from a to b (world x, z) would foul a running line. */ static foul?: (ax: number, az: number, bx: number, bz: number) => boolean; private polys: THREE.Vector2[][] = [];
  /** Is this tile-local point inside a building? */
  built(x: number, y: number) { return this.polys.some(P => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (a.y > y !== b.y > y && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) c = !c; } return c; }); }
  /** Thin out trees and street lights with distance (metres to tile centre). */
  setDistance(d: number) { const k = d < 620 ? 1 : d < 1000 ? .7 : .4; for (const l of this.lod) { if (l.at) { if (l.far) { l.m.geometry = d < l.at + 180 ? l.near! : l.far; l.m.castShadow = l.m.castShadow && d < 700; l.m.visible = d < 1100; } else l.m.visible = d < l.at + 260; continue; } if (this.lite) { l.m.count = Math.ceil(l.n * (d < 1500 ? 1 : .6)); continue; } l.m.count = Math.ceil(l.n * k); if (l.near && l.far) l.m.geometry = d < 470 ? l.near : l.far; else l.m.visible = d < 700; } }
  dispose() { for (const o of this.own) o.dispose(); }
}

export class TerrainMaterials {
  walls: THREE.MeshStandardMaterial[]; roof = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92 }); readonly clearR = { value: 0 }; readonly wind = { value: 0 }; leaf: THREE.MeshStandardMaterial[]; bark: THREE.MeshStandardMaterial; grass: THREE.MeshStandardMaterial; trees: [THREE.BufferGeometry, THREE.BufferGeometry, THREE.BufferGeometry | null, number][]; lampGeo: THREE.BufferGeometry; lampMat: THREE.MeshStandardMaterial;
  /** Portal boxes cut out of the ground so tunnel mouths stay open: camera-relative centre + heading. */
  /** Centre of Atocha's covered hall and 1 when loaded: ground inside it is not drawn. */ hall = { value: new THREE.Vector4(0, 0, 0, 0) };
  cuts = { value: [0, 1, 2, 3].map(() => new THREE.Vector4(1e6, 0, 1e6, 0)) }; cutDir = { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)) };
  constructor() {
    this.walls = [0, 1, 2, 3].map(k => { const t = facadeTex(k); return new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normal, roughnessMap: t.orm, metalnessMap: t.orm, metalness: 1, emissiveMap: t.glow, emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true, roughness: 1 }); });
    this.leaf = [false, true].map(p => new THREE.MeshStandardMaterial({ map: foliageTex(p), vertexColors: true, roughness: .95, alphaTest: .42, side: THREE.DoubleSide }));
    this.bark = new THREE.MeshStandardMaterial({ color: 0x6b5746, roughness: 1 }); this.grass = new THREE.MeshStandardMaterial({ map: grassTex(), roughness: 1, alphaTest: .4, side: THREE.DoubleSide });
    // Keep the painted normal on both faces, and let some light through the leaves.
    for (const m of [...this.leaf, this.grass]) { m.onBeforeCompile = s => { s.uniforms.clearR = this.clearR; s.uniforms.uWind = this.wind; s.vertexShader = 'uniform float uWind;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef USE_INSTANCING\n{ float ph = instanceMatrix[3].x * .21 + instanceMatrix[3].z * .17, w = sin(uWind * 1.3 + ph) + .45 * sin(uWind * 3.7 + ph * 2.3 + position.y); transformed.xz += vec2(.022, .015) * w * max(0., position.y); }\n#endif`); s.fragmentShader = 'uniform float clearR;\n' + s.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\nif(length(vViewPosition)<clearR*(.75+.5*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))))discard;').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ndiffuseColor.rgb*=1.12;'); }; m.customProgramCacheKey = () => 'leaf'; m.envMapIntensity = .5; }
    this.bark.onBeforeCompile = s => { s.uniforms.clearR = this.clearR; s.fragmentShader = 'uniform float clearR;\n' + s.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\nif(length(vViewPosition)<clearR)discard;'); };
    // Crowns are leaf cards scattered over an ellipsoid shell; normals point outwards so they shade like one mass.
    const crown = (n: number, rx: number, ry: number, y: number, size: number, seed: number, flat = 0) => {
      const r = rng(seed), P: number[] = [], N: number[] = [], U: number[] = [], C: number[] = [], I: number[] = [];
      for (let i = 0; i < n; i++) {
        const v = 1 - 2 * (i + .5) / n, a = i * 2.39996, q = Math.sqrt(1 - v * v), k = i % 4 === 0 ? .3 : .66 + r() * .22, c = new THREE.Vector3(Math.cos(a) * q * rx * k, y + v * ry * k * (v < 0 && flat ? .35 : 1), Math.sin(a) * q * rx * k), s = size * (.8 + r() * .5), e = new THREE.Euler((r() - .5) * 1.5, r() * 6.28, (r() - .5) * 1.2), X = new THREE.Vector3(1, 0, 0).applyEuler(e), Y = new THREE.Vector3(0, 1, 0).applyEuler(e), o = P.length / 3;
        for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = c.clone().addScaledVector(X, x * s).addScaledVector(Y, z * s * .85), m = p.clone().sub(new THREE.Vector3(0, y - ry * .4, 0)).normalize(), h = THREE.MathUtils.clamp((p.y - y) / ry * .5 + .5, 0, 1), sh = .5 + .55 * h; P.push(p.x, p.y, p.z); N.push(m.x, m.y, m.z); U.push(x * .5 + .5, z * .5 + .5); C.push(sh, sh, sh * .95); } I.push(o, o + 1, o + 2, o, o + 2, o + 3);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
    };
    const wood = (h: number, w: number, br: [number, number, number][]) => { const l: THREE.BufferGeometry[] = [new THREE.CylinderGeometry(w * .55, w, h, 7, 1, true).translate(0, h / 2, 0)]; for (const [a, t, len] of br) l.push(new THREE.CylinderGeometry(w * .2, w * .42, len, 5, 1, true).translate(0, len / 2, 0).rotateZ(t).rotateY(a).translate(0, h * .86, 0)); const o = mergeGeometries(l)!; l.forEach(g => g.dispose()); return o; };
    this.trees = [ // plane tree, round-headed pine or holm oak, shrub. [near crown, far crown, wood, leaf material]
      [crown(38, 2.6, 3, 5.8, 1.25, 1), crown(9, 2.2, 2.6, 5.8, 2.1, 1), wood(4, .19, [[0, .6, 2.6], [2.1, .7, 2.4], [4.2, .55, 2.7]]), 0], [crown(36, 3.1, 1.75, 5.4, 1.2, 2, 1), crown(8, 2.6, 1.5, 5.4, 2, 2, 1), wood(4.3, .22, [[.4, .9, 2.2], [2.6, .8, 2.3], [4.6, .95, 2.1]]), 1], [crown(9, 1.1, .7, .7, .75, 3, 1), crown(4, 1, .6, .7, 1, 3, 1), null, 0]];
    const post = new THREE.CylinderGeometry(.06, .1, 8, 5, 1, true).toNonIndexed().translate(0, 4, 0), arm = new THREE.BoxGeometry(1.5, .08, .08).toNonIndexed().translate(-.7, 8, 0), head = new THREE.BoxGeometry(.7, .1, .28).toNonIndexed().translate(-1.5, 7.95, 0);
    const vc = (g: THREE.BufferGeometry, a: number, e: number) => { g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => [a, a, a]).flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => [e, .5]).flat(), 2)); return g; };
    this.lampGeo = mergeGeometries([vc(post, .4, .1), vc(arm, .4, .1), vc(head, .9, .9)])!;
    this.lampMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .3, emissive: 0xffffff, emissiveIntensity: 0, emissiveMap: canvas(8, 1, c => { c.fillStyle = '#000'; c.fillRect(0, 0, 4, 1); c.fillStyle = '#ffcf90'; c.fillRect(4, 0, 4, 1); }) });
  }
  /** Layered ground; not used at low quality. */
  static fancy = false; fancy: { lay: THREE.Texture[]; noise: THREE.Texture; none: THREE.Texture } | null = null; readonly paint = paintMat();
  init(q: Quality) { TerrainMaterials.fancy = q !== 'low'; if (q !== 'low') this.fancy = { lay: layers(q === 'high' ? 1024 : 512), noise: noiseTex(), none: noField() }; }
  ground(map: THREE.Texture, field: THREE.Texture | null = null) {
    const F = this.fancy, m = new THREE.MeshStandardMaterial({ map, roughness: 1, color: 0xb8b4aa });
    m.onBeforeCompile = s => {
      s.uniforms.uCut = this.cuts; s.uniforms.uHall = this.hall; s.uniforms.uDir = this.cutDir; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;varying vec2 vG;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;vG=position.xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;varying vec2 vG;float gH(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float gN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gH(i),gH(i+vec2(1,0)),f.x),mix(gH(i+vec2(0,1)),gH(i+vec2(1,1)),f.x),f.y);}uniform vec4 uCut[4];uniform vec4 uDir[4];uniform vec4 uHall;').replace('#include <clipping_planes_fragment>', 'if(uHall.w>.5){vec3 d=vW-uHall.xyz;float a=d.x*.77014-d.z*.63787,b=-d.x*.63787-d.z*.77014;if(a>-30.&&a<70.&&b>-175.&&b<330.&&d.y<9.)discard;}for(int i=0;i<4;i++){vec3 d=vW-uCut[i].xyz;float a=dot(d.xz,uDir[i].xy),l=dot(d.xz,vec2(-uDir[i].y,uDir[i].x));if(a>-1.&&a<45.&&l>uDir[i].z&&l<uDir[i].w&&d.y<uCut[i].w)discard;}\n#include <clipping_planes_fragment>')
        .replace('#include <map_fragment>', '#include <map_fragment>\n{float n=gN(vG*2.3)*.5+gN(vG*7.1)*.3+gN(vG*.31)*.2;float f=1.-smoothstep(25.,140.,length(vViewPosition));diffuseColor.rgb*=1.+(n-.5)*.75*f;}');
      if (F) { Object.assign(s.uniforms, { uField: { value: field ?? F.none }, uNz: { value: F.noise }, uLay: { value: F.lay[0] }, uLan: { value: F.lay[1] } }); const f = s.fragmentShader, a = f.indexOf('{float n=gN('), b = f.indexOf('*f;}', a) + 4; s.fragmentShader = (f.slice(0, a) + GROUND_MAP + f.slice(b)).replace('#include <map_fragment>', '').replace('#include <common>', `#include <common>\n${GROUND_HEAD}`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gRough;').replace('#include <normal_fragment_maps>', 'normal=normalize(normal+(viewMatrix*vec4(gNor,0.)).xyz*.9);'); }
    }; m.customProgramCacheKey = () => (F ? 'ground+' : 'ground'); return m;
  }
  dark = 0; readonly city = new CityKit(); readonly brands = new Brands(); night(n: number) { this.city.setNight(n); this.dark = n; this.brands.night(n); for (const w of this.walls) w.emissiveIntensity = n * .4; this.lampMat.emissiveIntensity = n * 7; }
}

export class Terrain {
  readonly group = new THREE.Group(); readonly mat = new TerrainMaterials(); private tiles = new Map<string, Tile | null>(); private avail = new Set<string>(); private ready: { k: string; tx: number; ty: number; d: TileJson }[] = []; far!: THREE.Mesh; private skyline!: THREE.Mesh; private origin = new THREE.Vector3(); private gen = 0;
  constructor(private q: Quality, readonly w: WorldJson) {
    this.mat.init(q); this.streets = new Streets(this.mat.city, q, ROADW, (x, z) => this.height(x, z));
    for (const [x, y] of w.tiles) this.avail.add(`${x}_${y}`);
    const f = w.far, h = u16(f.h), p: number[] = [], c: number[] = [], ix: number[] = [], C = new THREE.Color(), near = new Set(this.avail);
    for (let j = 0; j < f.ny; j++) for (let i = 0; i < f.nx; i++) { const x = f.x0 + i * f.step, y = f.y0 + j * f.step, z = h[j * f.nx + i], t = near.has(`${Math.floor(x / TS)}_${Math.floor(y / TS)}`); p.push(x, z - (t ? 26 : 9), -y); const n = Math.sin(i * 12.9 + j * 78.2) * .5 + .5; C.set(z > 1700 ? '#8b8a83' : z > 1050 ? '#56603f' : z > 800 ? '#7c7b50' : n > .6 ? '#a5976d' : '#989066').multiplyScalar(.85 + n * .2); c.push(C.r, C.g, C.b); }
    for (let j = 0; j < f.ny - 1; j++) for (let i = 0; i < f.nx - 1; i++) { const a = j * f.nx + i; ix.push(a, a + 1, a + f.nx, a + 1, a + f.nx + 1, a + f.nx); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); this.far = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); this.far.frustumCulled = false; this.group.add(this.far);
    const sp: number[] = [], su: number[] = [], sc: number[] = [], sn: number[] = []; // tall skyline buildings (Cuatro Torres and friends)
    for (const b of w.sky) { const n = (b.length - 2) / 2, y0 = b[1] - 3, y1 = b[1] + b[0], c = b[0] > 150 ? [.62, .72, .8] : [.8, .74, .68]; let u = 0; for (let i = 0; i < n; i++) { const ax = b[2 + i * 2], ay = b[3 + i * 2], k = (i + 1) % n, bx = b[2 + k * 2], by = b[3 + k * 2], L = Math.hypot(bx - ax, by - ay) || 1, u1 = u + Math.max(1, Math.round(L / 3)) / 4, v = Math.round((y1 - y0) / 3) / 4, nx = (by - ay) / L, nz = (bx - ax) / L; sp.push(ax, y0, -ay, bx, y0, -by, bx, y1, -by, ax, y0, -ay, bx, y1, -by, ax, y1, -ay); su.push(u, 0, u1, 0, u1, v, u, 0, u1, v, u, v); for (let j = 0; j < 6; j++) { sn.push(nx, 0, nz); sc.push(...c); } u = u1; } }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(su, 2)); sg.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3)); sg.setAttribute('normal', new THREE.Float32BufferAttribute(sn, 3)); this.skyline = new THREE.Mesh(sg, this.mat.walls[2]); this.skyline.frustumCulled = false; this.group.add(this.skyline);
  }
  readonly streets: Streets;
  static async load(q: Quality) { return new Terrain(q, await loadJson('world.json')); }
  built(x: number, z: number) { const tx = Math.floor(x / TS), ty = Math.floor(-z / TS); return this.tiles.get(`${tx}_${ty}`)?.built(x - tx * TS, -z - ty * TS) ?? false; }
  height(x: number, z: number): number | null { const tx = Math.floor(x / TS), ty = Math.floor(-z / TS), t = this.tiles.get(`${tx}_${ty}`); return t ? t.local(x - tx * TS, -z - ty * TS) : null; }
  rebase(o: THREE.Vector3) { this.origin.copy(o); this.far.position.set(-o.x, -o.y, -o.z); this.skyline.position.copy(this.far.position); for (const t of this.tiles.values()) t?.group.position.subVectors(t.origin, o); }
  /** Load around a world position, biased towards travel; builds at most one tile per call unless `all`. */
  update(x: number, z: number, dx: number, dz: number, all = false): Promise<unknown> {
    const R = this.q === 'high' ? 2700 : this.q === 'medium' ? 1800 : 1000, N = this.q === 'high' ? 900 : this.q === 'medium' ? 700 : 480, cx = x + dx * R * .3, cz = z + dz * R * .3, nx = x + dx * 300, nz = z + dz * 300, far = (tx: number, ty: number) => Math.hypot((tx + .5) * TS - nx, (ty + .5) * TS + nz), want: [number, string, number, number][] = [], jobs: Promise<unknown>[] = [];
    for (let ty = Math.floor((-cz - R) / TS); ty <= Math.floor((-cz + R) / TS); ty++) for (let tx = Math.floor((cx - R) / TS); tx <= Math.floor((cx + R) / TS); tx++) { const k = `${tx}_${ty}`, d = Math.hypot((tx + .5) * TS - cx, (ty + .5) * TS + cz); if (this.avail.has(k) && !this.tiles.has(k) && d < R + 200) want.push([far(tx, ty), k, tx, ty]); }
    want.sort((a, b) => a[0] - b[0]);
    for (const [, k, tx, ty] of want.slice(0, all ? 999 : 3)) { this.tiles.set(k, null); const g = this.gen; jobs.push(this.pack(tx >> 2, ty >> 2).then(p => p[k]).then(d => { if (g === this.gen) this.ready.push({ k, tx, ty, d }); }).catch(() => { this.tiles.delete(k); })); }
    for (const t of this.tiles.values()) { t?.setDistance(Math.hypot((t.tx + .5) * TS - x, (t.ty + .5) * TS + z)); t?.lit(this.mat.dark); }
    for (const [k, t] of this.tiles) if (t && Math.hypot((t.tx + .5) * TS - cx, (t.ty + .5) * TS + cz) > R + 800) { this.group.remove(t.group); t.dispose(); this.streets.remove(k); this.tiles.delete(k); }
    // swap a tile between its simple and detailed forms as the train gets near or leaves
    this.near = (tx, ty) => far(tx, ty) < N; if (!all && !this.ready.length && !this.cur) for (const [k, t] of this.tiles) if (t) { const f = far(t.tx, t.ty); if (t.lite ? f < N : f > N + 420) { this.ready.push({ k, tx: t.tx, ty: t.ty, d: t.d }); break; } }
    if (!all) this.build(1); return all ? Promise.all(jobs).then(() => this.build(999)) : Promise.resolve();
  }
  private near: (tx: number, ty: number) => boolean = () => true; private packs = new Map<string, Promise<Record<string, TileJson>>>();
  private pack(x: number, y: number) {
    const k = `${x}_${y}`; let p = this.packs.get(k);
    if (!p) { p = loadJson(`packs/${k}.json`); p.catch(() => this.packs.delete(k)); this.packs.set(k, p); if (this.packs.size > 24) this.packs.delete(this.packs.keys().next().value!); }
    return p;
  }
  private cur?: { k: string; t: Tile };
  /** Build queued tiles: a few milliseconds' work per call, or everything when n is large. The old form of a tile stays until its replacement is ready. */
  private build(n: number) {
    const all = n > 1, t0 = performance.now();
    while (all || performance.now() - t0 < 3) {
      if (!this.cur) { const e = this.ready.shift(); if (!e) return; if (!this.tiles.has(e.k)) continue; this.cur = { k: e.k, t: new Tile(e.tx, e.ty, e.d, this.mat, this.q, !this.near(e.tx, e.ty)) }; continue; }
      if (!this.cur.t.step()) continue; const { k, t } = this.cur; this.cur = undefined; if (!this.tiles.has(k)) { t.dispose(); continue; }
      const old = this.tiles.get(k); if (old) { this.group.remove(old.group); old.dispose(); this.streets.remove(k); } if (!t.lite) this.streets.add(k, t.lanes); t.group.position.subVectors(t.origin, this.origin); this.tiles.set(k, t); this.group.add(t.group);
    }
  }
  dispose() { this.cur?.t.dispose(); this.cur = undefined; this.streets.dispose(); this.gen++; for (const t of this.tiles.values()) t?.dispose(); this.tiles.clear(); this.group.removeFromParent(); }
}
