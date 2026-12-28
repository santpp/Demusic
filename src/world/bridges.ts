import { fine } from './texq';
import * as THREE from 'three';
import type { Quality } from '../types';
import { loadJson } from './load';
import { pair } from './photo';
import { concreteTex, normalFrom } from './textures';
import { bridgeLevel } from './chamartinthroat';
import type { Lane } from './city';
import { marks } from './ground';

/** A street or path over the line, from tools/map/overbridges.ts: samples of east, north, deck and ground in cm and how the deck stands (0 on walls, 1 open, 2 over a track); stairs at the ends; the stretch missing from the street map, in dm. */
interface Data { w: number; c: number; p: number[]; d: number[]; t?: number[]; /** From tools/map/roads.ts: 1 one way as drawn, -1 the other way round. */ f?: number }
type V = [number, number, number];
class Mesh3 {
  p: number[] = []; n: number[] = []; u: number[] = []; c: number[] = [];
  /** Four corners, anticlockwise seen from the front. */
  quad(a: V, b: V, c: V, d: V, col: number, s = 3, uv?: number[][]) {
    const x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = d[0] - a[0], y2 = d[1] - a[1], z2 = d[2] - a[2]; let nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2; const l = Math.hypot(nx, ny, nz); if (l < 1e-6) { const m = Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]); if (m < 1e-6) return; nx = 0; ny = 1; nz = 0; } else { nx /= l; ny /= l; nz /= l; }
    const flat = Math.abs(ny) > .7, U = uv ?? [a, b, c, d].map(q => (flat ? [q[0] / s, q[2] / s] : [(Math.abs(nx) > Math.abs(nz) ? q[2] : q[0]) / s, q[1] / s])), Q = [a, b, c, d], g = [((col >> 16) & 255) / 255, ((col >> 8) & 255) / 255, (col & 255) / 255].map(v => v ** 2.2);
    for (const i of [0, 1, 2, 0, 2, 3]) { this.p.push(...Q[i]); this.n.push(nx, ny, nz); this.u.push(U[i][0], U[i][1]); this.c.push(...g); }
  }
  /** Upright box along a line from a to b, `w` wide, from y0 to y1 above each end. */
  bar(a: V, b: V, w: number, y0: number, y1: number, col: number, ends = false) {
    const L = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, ox = -(b[2] - a[2]) / L * w / 2, oz = (b[0] - a[0]) / L * w / 2, P = (q: V, s: number, y: number): V => [q[0] + ox * s, q[1] + y, q[2] + oz * s];
    this.quad(P(a, 1, y0), P(b, 1, y0), P(b, 1, y1), P(a, 1, y1), col); this.quad(P(b, -1, y0), P(a, -1, y0), P(a, -1, y1), P(b, -1, y1), col); this.quad(P(a, 1, y1), P(b, 1, y1), P(b, -1, y1), P(a, -1, y1), col); this.quad(P(a, -1, y0), P(b, -1, y0), P(b, 1, y0), P(a, 1, y0), col);
    if (ends) { this.quad(P(a, -1, y0), P(a, 1, y0), P(a, 1, y1), P(a, -1, y1), col); this.quad(P(b, 1, y0), P(b, -1, y0), P(b, -1, y1), P(b, 1, y1), col); }
  }
  build() { if (!this.p.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(this.n.map(v => Math.round(v * 127))), 3, true)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); return g; }
}
interface Site { d: Data; n: number; x: number; z: number; r: number; hw: number; foot: boolean; group?: THREE.Group; own: { dispose(): void }[] }
const CONC = 0xe6e2d8, PALE = 0xf2efe7, STEEL = 0x8d9698, GREEN = 0x53685d;
/** Bridges that carry streets and footpaths over the railway. */
export class Bridges {
  readonly group = new THREE.Group(); private S: Site[]; private cell = new Map<string, [number, number, number, number, number, number, number][]>(); private mats: Record<'conc' | 'road' | 'paint' | 'fence', THREE.Material>;
  constructor(list: Data[], private q: Quality, fence: THREE.Material, own: (x: number, z: number, y: number) => boolean) {
    const c = pair('concrete', fine(1024, 512, 512)), a = pair('asphalt', 512), ct = c ? null : concreteTex();
    this.mats = { conc: new THREE.MeshStandardMaterial({ map: c?.[0] ?? ct, normalMap: c?.[1] ?? normalFrom(ct!, 1.5), vertexColors: true, color: new THREE.Color(1.55, 1.52, 1.45), roughness: .95, side: THREE.DoubleSide }), road: new THREE.MeshStandardMaterial({ map: a?.[0] ?? null, normalMap: a?.[1] ?? null, vertexColors: true, roughness: .92 }), paint: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, side: THREE.DoubleSide }), fence };
    this.S = list.map(d => { const n = d.p.length / 5, m = (n >> 1) * 5, x = d.p[m] / 100, z = -d.p[m + 1] / 100; let r = 0; for (let i = 0; i < n; i++) r = Math.max(r, Math.hypot(d.p[i * 5] / 100 - x, -d.p[i * 5 + 1] / 100 - z)); const foot = d.c > 9 && d.c !== 10; return { d, n, x, z, r, hw: d.w / 2 + (foot ? .4 : d.w > 5 ? 1.6 : .4), foot, own: [] }; })
      .filter(s => { for (let i = 0; i < s.n; i++) if (s.d.p[i * 5 + 4] === 2 && (own(s.d.p[i * 5] / 100, -s.d.p[i * 5 + 1] / 100, s.d.p[i * 5 + 2] / 100) || bridgeLevel(s.d.p[i * 5] / 100, -s.d.p[i * 5 + 1] / 100) !== null)) return false; return true; });
    for (const s of this.S) for (let i = 0; i + 1 < s.n; i++) { const p = s.d.p, j = i * 5, e = [p[j] / 100, -p[j + 1] / 100, p[j + 2] / 100, p[j + 5] / 100, -p[j + 6] / 100, p[j + 7] / 100, s.hw] as [number, number, number, number, number, number, number], h = s.hw + 1, K = new Set<string>(); for (const [x, z] of [[e[0], e[1]], [e[3], e[4]]]) for (const u of [-h, 0, h]) for (const v of [-h, 0, h]) K.add(`${Math.floor((x + u) / 8)},${Math.floor((z + v) / 8)}`); for (const k of K) { const l = this.cell.get(k); if (l) l.push(e); else this.cell.set(k, [e]); } }
  }
  static async load(q: Quality, fence: THREE.Material, own: (x: number, z: number, y: number) => boolean) { const [a, b] = await Promise.all(['bridges.json', 'spans.json'].map(f => loadJson<Data[]>(f).catch(() => [] as Data[]))); return new Bridges([...a, ...b], q, fence, own); }
  /** Height of a deck at a world position, or null beside one. `m` widens or narrows it; with `h`, only a deck that runs along this heading. */
  level(x: number, z: number, m = 0, h?: number): number | null {
    let o: number | null = null; for (const [ax, az, ay, bx, bz, by, h] of this.cell.get(`${Math.floor(x / 8)},${Math.floor(z / 8)}`) ?? []) { const dx = bx - ax, dz = bz - az; if (h !== undefined && Math.abs(Math.sin(h) * dx + Math.cos(h) * dz) < .8 * Math.hypot(dx, dz)) continue; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(ax + dx * t - x, az + dz * t - z) < h + m) o = Math.max(o ?? -1e9, ay + (by - ay) * t); } return o;
  }
  /** The stretches the street map leaves out, for the traffic. */
  lanes(): Lane[] { return this.S.flatMap(s => { const d = s.d.d, n = d.length / 2; if (n < 2) return []; const p = new Float32Array(d.length), back = s.d.f === -1; let len = 0; for (let i = 0; i < n; i++) { const j = back ? n - 1 - i : i; p[i * 2] = d[j * 2] / 10; p[i * 2 + 1] = -d[j * 2 + 1] / 10; if (i) len += Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]); } return [{ p, c: s.d.c, len, tile: 'bridges', h: s.d.w / 2, side: s.d.w / 2 + .8, f: s.d.f ? 1 : 0 }]; }); }
  update(x: number, z: number, o: THREE.Vector3) {
    const R = this.q === 'high' ? 2300 : this.q === 'medium' ? 1500 : 850; let done = false;
    for (const s of this.S) { const d = Math.hypot(s.x - x, s.z - z) - s.r; if (!s.group && d < R && !done) { this.build(s); done = d > 400; } else if (s.group && d > R + 300) { this.group.remove(s.group); for (const w of s.own) w.dispose(); s.own = []; s.group = undefined; } if (s.group) s.group.position.set(s.x - o.x, -o.y, s.z - o.z); }
  }
  private build(s: Site) {
    const { d, n, foot, hw } = s, p = d.p, B = new Mesh3(), A = new Mesh3(), T = new Mesh3(), F = new Mesh3(), fine = this.q !== 'low', g = (s.group = new THREE.Group()), y0 = p[2] / 100, P = Array.from({ length: n }, (_, i) => ({ x: p[i * 5] / 100 - s.x, z: -p[i * 5 + 1] / 100 - s.z, y: p[i * 5 + 2] / 100 - y0, g: p[i * 5 + 3] / 100 - y0, k: p[i * 5 + 4] })), nor = P.map((_, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return [-(b.z - a.z) / l, (b.x - a.x) / l]; }), at = (i: number, e: number, y: number): V => [P[i].x + nor[i][0] * e, P[i].y + y, P[i].z + nor[i][1] * e], gr = (i: number, e: number): V => [P[i].x + nor[i][0] * e, P[i].g - 1.6, P[i].z + nor[i][1] * e];
    const dep = foot ? .45 : 1.05, half = d.w / 2, col = foot ? GREEN : CONC, side = foot ? .3 : .28; let run = 0, since = 99;
    for (let i = 0; i + 1 < n; i++) {
      const j = i + 1, L = Math.hypot(P[j].x - P[i].x, P[j].z - P[i].z), open = P[i].k > 0 || P[j].k > 0;
      // running surface; positive offsets are on the right-hand side of travel
      if (foot) A.quad(at(i, -hw, .02), at(i, hw, .02), at(j, hw, .02), at(j, -hw, .02), 0x8c8a85, 4); else { A.quad(at(i, -half, .02), at(i, half, .02), at(j, half, .02), at(j, -half, .02), 0x55565a, 4); for (const e of [-1, 1]) { const a = e * half, b = e * hw; if (hw - half < .1) continue; const [u, v] = e > 0 ? [a, b] : [b, a]; B.quad(at(i, u, .16), at(i, v, .16), at(j, v, .16), at(j, u, .16), 0xd2cec4); if (e > 0) B.quad(at(j, a, 0), at(i, a, 0), at(i, a, .16), at(j, a, .16), PALE); else B.quad(at(i, a, 0), at(j, a, 0), at(j, a, .16), at(i, a, .16), PALE); } }
      if (!foot && fine) { const dash = Math.floor((run + L / 2) / 4) % 2 === 0, W = d.w, K = d.f === undefined ? null : marks(d.c, half, d.f ? 1 : 0), lines: [number, number][] = K ? [...K.solid.map((e): [number, number] => [-e * (d.f || 1), .15]), ...(dash ? K.dash.map((e): [number, number] => [-e * (d.f || 1), .12]) : [])] : W > 11 ? [[-half + .5, .15], [half - .5, .15], ...(dash ? [[-W / 6, .12], [W / 6, .12]] as [number, number][] : [])] : W >= 6 ? [...(W > 8 ? [[-half + .35, .12], [half - .35, .12]] as [number, number][] : []), ...(dash ? [[0, .12]] as [number, number][] : [])] : []; for (const [e, w] of lines) T.quad(at(i, e - w / 2, .045), at(i, e + w / 2, .045), at(j, e + w / 2, .045), at(j, e - w / 2, .045), 0xe8e6de); }
      for (const e of [-1, 1]) {
        const h = e * hw, out = e * (hw + side), face = (a: V, b: V, c: V, q: V, k: number, S = 3) => (e > 0 ? B.quad(b, a, q, c, k, S) : B.quad(a, b, c, q, k, S));
        if (open) { face(at(i, out, -dep), at(j, out, -dep), at(j, out, .1), at(i, out, .1), col); } else face(gr(i, out), gr(j, out), at(j, out, .1), at(i, out, .1), CONC);
        // parapet: a solid concrete one on streets, steel posts and mesh on footbridges, and mesh above the parapet over the tracks
        const top = foot ? .22 : 1; B.bar(at(i, e * (hw + side / 2), 0), at(j, e * (hw + side / 2), 0), side, 0, top, foot ? col : PALE, i === 0 || j === n - 1);
        const mesh = foot ? 1.55 : P[i].k === 2 || P[j].k === 2 ? 1.1 : 0, m = e * (hw + side / 2); if (mesh) { const U = run / 2, V2 = (run + L) / 2; F.quad(at(i, m, top), at(j, m, top), at(j, m, top + mesh), at(i, m, top + mesh), 0xffffff, 1, [[U, 0], [V2, 0], [V2, mesh / 1.6], [U, mesh / 1.6]]); const c = at(i, m, top + mesh - .06), b = at(j, m, top + mesh - .06); T.bar(c, b, .06, 0, .06, foot ? GREEN : STEEL); T.bar([c[0], c[1], c[2]], [c[0] + .07, c[1], c[2] + .001], .07, -mesh + .06, .1, foot ? GREEN : STEEL, true); } else if (!foot) { const c = at(i, m, 1.28), b = at(j, m, 1.28); T.bar(c, b, .07, 0, .07, STEEL); T.bar(c, [c[0] + .06, c[1], c[2] + .001], .06, -.28, 0, STEEL, true); }
      }
      if (open) { B.quad(at(i, hw + side, -dep), at(i, -hw - side, -dep), at(j, -hw - side, -dep), at(j, hw + side, -dep), foot ? GREEN : 0xb9b5ab); if (!foot) { const m = Math.max(2, Math.round(hw * 2 / 2.1)); for (let k = 0; k < m; k++) { const e = -hw + (k + .5) * hw * 2 / m; B.bar(at(i, e, -dep - .55), at(j, e, -dep - .55), .55, 0, .56, 0xc9c5ba); } } }
      // the face where the walls end and the open deck begins, and bents under a long open deck
      const wall = (k: number, y: number) => { const a = gr(k, -hw - side), b = gr(k, hw + side), c = at(k, hw + side, y), q = at(k, -hw - side, y); B.quad(a, b, c, q, CONC); B.quad(b, a, q, c, CONC); };
      if (i > 0 && open !== (P[i - 1].k > 0 || P[i].k > 0)) { wall(i, -.02); since = 0; } if (!i && (open || P[0].y - P[0].g > .3)) wall(0, -.02); if (j === n - 1 && (open || P[j].y - P[j].g > .3)) wall(j, -.02);
      since += L; if (open && P[i].k === 1 && since > (foot ? 14 : 21) && P[i].y - P[i].g > 2.6 && (P[i - 1]?.k ?? 0) !== 2 && (P[i + 1]?.k ?? 0) !== 2) { since = 0; const Y = -dep - (foot ? 0 : .55), H = P[i].y - P[i].g + Y + 1.6, m = foot ? 1 : Math.max(2, Math.round(hw / 3.1)); for (let k = 0; k < m; k++) { const e = m === 1 ? 0 : -hw * .72 + k * hw * 1.44 / (m - 1), r = foot ? .28 : .42, C = at(i, e, Y); for (let a = 0; a < 10; a++) { const t = a / 10 * 6.28319, v = (a + 1) / 10 * 6.28319, x = (q: number, y: number): V => [C[0] + Math.cos(q) * r, C[1] + y, C[2] + Math.sin(q) * r]; B.quad(x(v, -H), x(t, -H), x(t, 0), x(v, 0), CONC); } } if (!foot) B.bar(at(i, -hw * .9, Y - .7), at(i, hw * .9, Y - .7), 1, 0, .7, CONC, true); }
      run += L;
    }
    for (let i = 0; d.t && i + 4 < d.t.length; i += 5) this.stairs(B, T, F, d.t[i], d.t[i + 1], d.t[i + 2] - y0, d.t[i + 3] - y0, P[d.t[i + 4] ? n - 1 : 0], hw);
    for (const [m, k] of [[B, 'conc'], [A, 'road'], [T, 'paint'], [F, 'fence']] as const) { const G = m.build(); if (!G) continue; const x = new THREE.Mesh(G, this.mats[k]); x.position.y = y0; x.castShadow = fine && k !== 'paint' && k !== 'road'; x.receiveShadow = true; g.add(x); s.own.push(G); }
    this.group.add(g);
  }
  /** Flight of steps with a landing half way, from the end of a path down to the ground. */
  private stairs(B: Mesh3, T: Mesh3, F: Mesh3, a: number, L: number, top: number, foot: number, e: { x: number; z: number }, hw: number) {
    const ux = Math.cos(a), uz = -Math.sin(a), n = Math.max(2, Math.round((top - foot) / .17)), H = (top - foot) / n, w = Math.max(1, hw), P = (t: number, s: number, y: number): V => [e.x + ux * t - uz * s, y, e.z + uz * t + ux * s], land = n > 14 ? n >> 1 : -1, run = L - 1.2 - (land > 0 ? 1.3 : 0), D = run / n; let t = 1.2;
    B.quad(P(-w, -w, top), P(-w, w, top), P(t, w, top), P(t, -w, top), 0x9b9890); const rail = (t0: number, y: number, t1: number, z: number) => { for (const s of [-w - .06, w + .06]) { T.bar(P(t0, s, y + .95), P(t1, s, z + .95), .06, 0, .06, GREEN); F.quad(P(t0, s, y), P(t1, s, z), P(t1, s, z + .95), P(t0, s, y + .95), 0xffffff, 1, [[t0 / 2, 0], [t1 / 2, 0], [t1 / 2, .6], [t0 / 2, .6]]); B.quad(P(t0, s, y - .35), P(t1, s, z - .35), P(t1, s, z + .1), P(t0, s, y + .1), GREEN); } }; rail(-w, top, t, top); let y = top, t0 = t, z0 = top;
    for (let i = 0; i < n; i++) { y -= H; B.quad(P(t, -w, y), P(t, w, y), P(t, w, y + H), P(t, -w, y + H), CONC); const l = D + (i + 1 === land ? 1.3 : 0); B.quad(P(t, -w, y), P(t, w, y), P(t + l, w, y), P(t + l, -w, y), 0xc9c5ba); if (i + 1 === land) { rail(t0, z0, t + D, y); rail(t + D, y, t + l, y); t0 = t + l; z0 = y; const C = P(t + l / 2, 0, y); B.bar([C[0] - .15, C[1], C[2]], [C[0] + .15, C[1], C[2]], .3, foot - y - 1.5, -.05, CONC, true); } t += l; }
    B.quad(P(1.2, w, top - .3), P(1.2, -w, top - .3), P(t, -w, foot - .3), P(t, w, foot - .3), GREEN); rail(t0, z0, t, foot);
  }
  dispose() { for (const s of this.S) for (const o of s.own) o.dispose(); const { conc, road, paint } = this.mats as Record<string, THREE.MeshStandardMaterial>; for (const m of [conc, road, paint]) { m.map?.dispose(); m.normalMap?.dispose(); m.dispose(); } this.group.removeFromParent(); }
}
