// Valle de Cuelgamuros: the cross on the Risco de la Nava and the front of the basilica below it, as parts of the landscape.
// Position, axis and the semicircular gallery from Overture Maps; ground from the IGN 5 m model; 150 m in all: 25 base, 17 middle body, 108 shaft; arms 46.4 m.
import * as THREE from 'three';
import type { Quality } from '../types';
import { Cantera, earthDrop, stoneMaterial } from './monasterio';

type V = [number, number, number];
const CX = -38573.5, CY = 22463.6, TURN = 2.4 * Math.PI / 180, BASE = 1392;
/** World metres east and north: true where this model stands, so that the city leaves its own buildings out. */
export const isCuelgamuros = (x: number, north: number) => { const dx = x - CX, dy = north - CY, a = dx * Math.cos(TURN) + dy * Math.sin(TURN), b = -dx * Math.sin(TURN) + dy * Math.cos(TURN); return (a > -45 && a < 195 && Math.abs(b) < 50) || (a >= 195 && a < 285 && Math.abs(b) < 108); };
const ROCK: V = [.66, .64, .6], GREY: V = [.94, 1, 1.12], DARK: V = [.18, .18, .18];
function monument(k: Cantera, near: boolean) {
  const Z = (a: number) => a - BASE; k.tint = GREY;
  /** Tapering block round (x, n): half sizes at the bottom and at the top. */
  const taper = (x: number, n: number, a0: number, b0: number, h0: number, a1: number, b1: number, h1: number) => { const u = [0, 36.2, a0 * 2, 36.2, a0 * 2, 47.8, 0, 47.8], P = (s: number, t: number, w: number): V => [x + s * (w ? a1 : a0), w ? h1 : h0, -(n + t * (w ? b1 : b0))]; const step = Math.max(1, Math.round((h1 - h0) / 11.6)); for (const [s0, t0, s1, t1, N] of [[1, -1, 1, 1, [1, 0, 0]], [1, 1, -1, 1, [0, 0, -1]], [-1, 1, -1, -1, [-1, 0, 0]], [-1, -1, 1, -1, [0, 0, 1]]] as [number, number, number, number, V][]) for (let i = 0; i < step; i++) { const L = (p: V, q: V, f: number): V => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f], A = P(s0, t0, 0), B = P(s1, t1, 0), C = P(s1, t1, 1), D = P(s0, t0, 1), f = i / step, g = (i + 1) / step; k.quad(L(A, D, f), L(B, C, f), L(B, C, g), L(A, D, g), u, N); } };
  const lid = (x: number, n: number, a: number, b: number, h: number) => k.top([x - a, n - b, x + a, n + b], h);
  // The crag under the cross: only what a coarse ground mesh would leave out.
  k.lathe(0, 0, [[84, Z(1338)], [62, Z(1358)], [47, Z(1371)], [36, Z(1381)], [27, Z(1388)], [21, Z(1390.4)], [0, Z(1391)]], near ? 26 : 12, { smooth: false, rough: .3, band: 78.6, shade: (i, h) => { const j = Math.abs(i * 7 + Math.round(h)) % 5, v = .17 + j * .035; return j === 1 || j === 3 ? [.055, .08, .045] : [ROCK[0] * v, ROCK[1] * v, ROCK[2] * v]; } });
  // Base with the four evangelists, middle body with the four virtues.
  taper(0, 0, 15, 15, -2, 14.4, 14.4, 5); lid(0, 0, 14.4, 14.4, 5); taper(0, 0, 10.4, 10.4, 5, 9, 9, 25); lid(0, 0, 9, 9, 25); taper(0, 0, 7.4, 7.4, 25, 6.4, 6.4, 42); lid(0, 0, 6.4, 6.4, 42);
  /** A seated or standing robed figure, only its mass. */
  const figure = (a: number, r: number, h: number, H: number, beast: boolean) => { const x = Math.cos(a) * r, n = Math.sin(a) * r, s = H / 18, S = near ? 10 : 6; k.lathe(x, n, [[4.4 * s, h], [4.7 * s, h + 3 * s], [3.4 * s, h + 7 * s], [3.5 * s, h + 11 * s], [2.6 * s, h + 13.6 * s], [1, h + 14.6 * s], [1.5 * s, h + 16 * s], [1.2 * s, h + 17.5 * s], [0, h + 18 * s]], S, { shade: i => (i % 2 ? [.86, .92, 1.03] : GREY) }); if (near) for (const d of [-1, 1]) k.lathe(x + Math.cos(a + d * 1.4) * 3 * s + Math.cos(a) * s, n + Math.sin(a + d * 1.4) * 3 * s + Math.sin(a) * s, [[1.7 * s, h + 2 * s], [2 * s, h + 7 * s], [1.3 * s, h + 12 * s], [0, h + 13 * s]], 7); if (beast) k.lathe(x + Math.cos(a) * 4.2 * s, n + Math.sin(a) * 4.2 * s, [[2.6 * s, h - 2], [3 * s, h + 3 * s], [2.2 * s, h + 6 * s], [1.4 * s, h + 8.6 * s], [0, h + 9.4 * s]], S); };
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; figure(a, 14, 5, 18, true); figure(a, 9.6, 25, 15.5, false); }
  // Shaft and arms: a cross-shaped section, so that every face has a recessed edge. The arms lie across the axis of the basilica.
  const top = 150, ax = 127, c = (y: number) => 1 - .2 * (y - 42) / 108; for (const [a, b] of [[5.4, 3.5], [3.5, 5.4]]) { taper(0, 0, a, b, 42, a * c(top), b * c(top), top); lid(0, 0, a * c(top), b * c(top), top); }
  const arm = (hx: number, hy: number) => { for (const s of [-1, 1]) { const w = 23.2, F: [V, V, V, V][] = [], q = (x: number, y: number, n: number): V => [x, y, -s * n]; F.push([q(hx, ax - hy, 0), q(hx, ax - hy, w), q(hx, ax + hy, w), q(hx, ax + hy, 0)], [q(-hx, ax - hy, 0), q(-hx, ax - hy, w), q(-hx, ax + hy, w), q(-hx, ax + hy, 0)], [q(-hx, ax + hy, 0), q(hx, ax + hy, 0), q(hx, ax + hy, w), q(-hx, ax + hy, w)], [q(-hx, ax - hy, 0), q(hx, ax - hy, 0), q(hx, ax - hy, w), q(-hx, ax - hy, w)], [q(-hx, ax - hy, w), q(hx, ax - hy, w), q(hx, ax + hy, w), q(-hx, ax + hy, w)]); const N: V[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, -s]]; F.forEach((f, i) => k.quad(...f, i < 2 ? [0, 37, w, 37, w, 37 + hy * 2, 0, 37 + hy * 2] : i < 4 ? [0, 37, hx * 2, 37, hx * 2, 47, 0, 47] : [0, 37, hx * 2, 37, hx * 2, 37 + hy * 2, 0, 37 + hy * 2], N[i])); } }; arm(4.4, 2.9); arm(2.9, 4.4);
  // Front of the basilica: portal, semicircular gallery, straight wings, steps and esplanade.
  const G = Z(1262.4), H = 11.5, ox = 271.5, ri = 41, ro = 52, S = near ? 20 : 10, u = [0, 78.6, 1, 78.6, 1, 79, 0, 79]; k.tint = [.95, .94, .92];
  const bay = (x0: number, n0: number, x1: number, n1: number) => { // one arch, wall facing right of the direction
    k.plain(x0, n0, x1, n1, G - 8, G + H); const L = Math.hypot(x1 - x0, n1 - n0), ex = (x1 - x0) / L, en = (n1 - n0) / L, N: V = [en, 0, ex], w = L * .32, m = L / 2, Q = (s: number, y: number): V => [x0 + ex * s + en * .12, G + y, -(n0 + en * s - ex * .12)]; k.quad(Q(m - w, .3), Q(m + w, .3), Q(m + w, 5.6), Q(m - w, 5.6), u, N, DARK); const J = near ? 8 : 3; for (let i = 0; i < J; i++) { const a = i / J * Math.PI, b = (i + 1) / J * Math.PI; k.tri(Q(m, 5.6), Q(m + w * Math.cos(a), 5.6 + w * Math.sin(a)), Q(m + w * Math.cos(b), 5.6 + w * Math.sin(b)), u.slice(0, 6), N, DARK); } };
  for (let i = 0; i < S; i++) { const a = Math.PI * (1.5 - i / S), b = Math.PI * (1.5 - (i + 1) / S), P = (r: number, t: number): [number, number] => [ox + r * Math.cos(t), r * Math.sin(t)], [p, q, r, s] = [P(ri, a), P(ri, b), P(ro, b), P(ro, a)]; bay(p[0], p[1], q[0], q[1]); k.plain(r[0], r[1], s[0], s[1], G - 8, G + H); k.quad([p[0], G + H, -p[1]], [q[0], G + H, -q[1]], [r[0], G + H, -r[1]], [s[0], G + H, -s[1]], [0, 37, 6, 37, 6, 47, 0, 47], [0, 1, 0]); }
  for (const s of [-1, 1]) { const x0 = ox - 15.5, n0 = s < 0 ? -100 : ri, n1 = s < 0 ? -ri : 100, K = near ? 9 : 5; k.box([x0, n0, ox, n1], G - 8, G + H); k.top([x0, n0, ox, n1], G + H); for (let i = 0; i < K; i++) bay(ox + .02, n0 + (n1 - n0) * i / K, ox + .02, n0 + (n1 - n0) * (i + 1) / K); }
  k.box([204, -13, ox - ri + 2.5, 13], G - 8, G + 19); k.top([204, -13, ox - ri + 2.5, 13], G + 19); k.box([222, -6, ox - ri + 1.5, 6], G + 19, G + 22); k.top([222, -6, ox - ri + 1.5, 6], G + 22);
  { const x = ox - ri + 2.65, q = (h0: number, h1: number, w: number, c: V) => { k.quad([x, G + h0, w], [x, G + h0, -w], [x, G + h1, -w], [x, G + h1, w], u, [1, 0, 0], c); }; q(.5, 10.9, 3, [.24, .2, .14]); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI, b = (i + 1) / 8 * Math.PI; k.tri([x, G + 10.9, 0], [x, G + 10.9 + 3 * Math.sin(a), 3 * Math.cos(a)], [x, G + 10.9 + 3 * Math.sin(b), 3 * Math.cos(b)], u.slice(0, 6), [1, 0, 0], DARK); } }
  k.tint = [.84, .82, .77]; k.box([ox, -103, 388, 103], G - 14, G); k.top([232, -40, 300, 40], G + .5); k.top([ox, -103, 388, 103], G); for (let i = 0; i < 4; i++) { k.box([388, -50, 390 + i * 3, 50], G - 14, G - 1 - i * 1.1); k.top([388, -50, 390 + i * 3, 50], G - 1 - i * 1.1); }
}
const NEAR = { low: 0, medium: 2500, high: 9000 };
export class Cuelgamuros {
  readonly group = new THREE.Group(); private far: THREE.Mesh; private near?: THREE.Mesh; private mat: THREE.MeshStandardMaterial; readonly at = new THREE.Vector3(CX, BASE, -CY);
  constructor(private q: Quality) { this.mat = stoneMaterial(q); const f = new Cantera(); monument(f, false); this.far = f.build(this.mat); this.group.add(this.far); this.group.rotation.y = TURN; }
  rebase(o: THREE.Vector3) { this.group.position.subVectors(this.at, o); this.y0 = this.group.position.y; } private y0 = 0;
  update(_night: number, eye: THREE.Vector3) {
    this.group.position.y = this.y0 - earthDrop(this.group.position, eye);
    const x = eye.x - this.group.position.x, z = eye.z - this.group.position.z, n = Math.hypot(x, z) < NEAR[this.q]; if (n && !this.near) { const c = new Cantera(); monument(c, true); this.near = c.build(this.mat); this.group.add(this.near); }
    this.far.visible = !n; if (this.near) this.near.visible = n; const c = Math.cos(TURN), s = Math.sin(TURN); (n ? this.near! : this.far).userData.face(x * c - z * s, x * s + z * c);
  }
  dispose() { this.far.geometry.dispose(); this.near?.geometry.dispose(); this.mat.dispose(); }
}
