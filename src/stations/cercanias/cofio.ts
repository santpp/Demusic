import * as THREE from 'three';
import { type RGB, type Tmpl, rgb, rng } from './geo';
import { type Uniforms, bake, canvasTex } from './tex';
import type { Env } from './furnish';
import type { nw } from './noroeste';

/* Tools shared by the stations of the C-8a beyond El Escorial: crazy masonry, painted decals, ramps to the crossings in the platforms, retaining walls. */
type G2 = CanvasRenderingContext2D;
type T = ReturnType<typeof nw>;
/** Adds materials of the station's own. */
export function extra(e: Env, f: (u: Uniforms, old: Record<string, THREE.Material>) => Record<string, THREE.Material>) { const own = e.own; e.own = u => { const o = own?.(u) ?? {}; return { ...o, ...f(u, o) }; }; }
const std = (map: THREE.Texture, u: Uniforms, o: THREE.MeshStandardMaterialParameters = {}) => { const m = bake(new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: .92, ...o }), u); m.addEventListener('dispose', () => map.dispose()); return m; };
/** Irregular stones with wide pointing, 2.6 m square and seamless: cells round scattered points, each cut out by its neighbours. */
const crazyTex = (tones: RGB[], mortar: string, seed: number) => canvasTex(1024, 1024, g => {
  const S = 1024, N = 9, s = S / N, r = rng(seed), J = Array.from({ length: N * N }, () => [.5 + (r() - .5) * .8, .5 + (r() - .5) * .8]), at = (i: number, j: number) => { const p = J[((j + N) % N) * N + (i + N) % N]; return [(i + p[0]) * s, (j + p[1]) * s]; };
  g.fillStyle = mortar; g.fillRect(0, 0, S, S); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < .5 ? '70,60,46' : '240,230,210'},${r() * .16})`; g.fillRect(r() * S, r() * S, 2, 2); } g.lineJoin = 'round';
  const cell = J.map(() => [r() * tones.length | 0, .9 + r() * .2, r()]);
  for (let j = -1; j <= N; j++) for (let i = -1; i <= N; i++) { const [x, y] = at(i, j); let P: number[][] = [[x - s * 2, y - s * 2], [x + s * 2, y - s * 2], [x + s * 2, y + s * 2], [x - s * 2, y + s * 2]];
    for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { if (!a && !b) continue; const [X, Y] = at(i + a, j + b), nx = X - x, ny = Y - y, L = Math.hypot(nx, ny), c = L / 2 - 5, side = (p: number[]) => ((p[0] - x) * nx + (p[1] - y) * ny) / L - c, Q: number[][] = []; P.forEach((p, k) => { const q = P[(k + 1) % P.length], u = side(p), v = side(q); if (u <= 0) Q.push(p); if (u * v < 0) Q.push([p[0] + (q[0] - p[0]) * u / (u - v), p[1] + (q[1] - p[1]) * u / (u - v)]); }); P = Q; }
    const [t, k] = cell[((j + N) % N) * N + (i + N) % N], c = tones[t].map(v => v * k * 255 | 0), path = () => { g.beginPath(); P.forEach((p, n) => (n ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); }; path(); g.strokeStyle = 'rgba(60,50,38,.75)'; g.lineWidth = 9; g.stroke(); g.fillStyle = g.strokeStyle = `rgb(${c})`; g.lineWidth = 5; g.fill(); g.stroke();
    g.save(); path(); g.clip(); const q = rng(((j + N) % N) * 31 + ((i + N) % N) * 7 + seed); for (let n = 0; n < 60; n++) { const X = x + (q() - .5) * s * 1.6, Y = y + (q() - .5) * s * 1.6, R = 3 + q() * 22; g.fillStyle = q() < .5 ? `rgba(40,34,28,${q() * .13})` : `rgba(255,248,235,${q() * .12})`; g.beginPath(); g.ellipse(X, Y, R, R * .5, q() * 3, 0, 7); g.fill(); } g.restore(); }
}, { aniso: 16 });
/** Granite like that of Zarzalejo, laid with pale pointing. */
export const crazy = (u: Uniforms, tones: RGB[], mortar: string, seed: number) => std(crazyTex(tones, mortar, seed), u);
/** Painted marks and letters without a ground of their own. */
export const decal = (u: Uniforms, w: number, h: number, f: (g: G2) => void) => std(canvasTex(w, h, f, { repeat: false, aniso: 16 }), u, { transparent: true, depthWrite: false, alphaTest: .03, roughness: .7, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
/** Quick scrawled letters for tags. */
export function tag(g: G2, x: number, y: number, h: number, t: string, col: string, tilt = 0) { g.save(); g.translate(x, y); g.rotate(tilt); g.transform(1, 0, -.22, 1, 0, 0); g.font = `italic 700 ${h}px "Comic Sans MS", cursive, sans-serif`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(t, 0, 0); g.strokeStyle = col; g.lineCap = 'round'; g.lineWidth = h * .07; g.beginPath(); g.moveTo(-h * .1, h * .62); g.quadraticCurveTo(h * t.length * .3, h * .45, h * t.length * .58, h * .66); g.stroke(); g.restore(); }
/** The green sheet and the word of Adif, on a clear ground. */
export function adif(g: G2, x: number, y: number, z: number) { g.fillStyle = '#1f7a4a'; g.beginPath(); g.moveTo(x + z * .2, y + z * .5); g.lineTo(x + z * .34, y + z * .1); g.lineTo(x + z * .6, y); g.lineTo(x + z * .84, y + z * .34); g.lineTo(x + z * .74, y + z * .56); g.closePath(); g.fill(); g.fillStyle = '#165c37'; g.beginPath(); g.moveTo(x + z * .2, y + z * .5); g.lineTo(x + z * .6, y); g.lineTo(x + z * .52, y + z * .46); g.closePath(); g.fill(); g.fillStyle = '#23282b'; g.font = `700 ${z * .46}px Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText('adif', x + z * .5, y + z * .97); }

/** Boulder about 1 m across, base buried: a ball of facets pushed in and out. */
const rockT = (v: number): Tmpl => { const r = rng(v * 53 + 9), g = new THREE.IcosahedronGeometry(.62, 2), p = g.getAttribute('position') as THREE.BufferAttribute, D = Array.from({ length: 7 }, () => [new THREE.Vector3(r() - .5, r() * .8 - .2, r() - .5).normalize(), .3 + r() * .22] as const), t: Tmpl = { p: [], n: [], uv: [], c: [], i: [] }, P: THREE.Vector3[] = []; for (let i = 0; i < p.count; i++) { const x = new THREE.Vector3().fromBufferAttribute(p, i); for (const [n, h] of D) { const k = x.dot(n) - h; if (k > 0) x.addScaledVector(n, -k * .85); } P.push(x); }
  const N = new Map<string, THREE.Vector3>(), key = (x: THREE.Vector3) => x.toArray().map(c => Math.round(c * 200)).join(); for (let i = 0; i < P.length; i += 3) { const n = P[i + 1].clone().sub(P[i]).cross(P[i + 2].clone().sub(P[i])); for (let k = 0; k < 3; k++) { const h = key(P[i + k]); N.set(h, (N.get(h) ?? new THREE.Vector3()).add(n)); } } P.forEach((x, i) => { const n = N.get(key(x))!.clone().normalize(), c = .72 + .32 * Math.max(0, n.y) + Math.min(0, x.y) * .3; t.p.push(x.x, x.y + .3, x.z); t.n.push(n.x, n.y, n.z); t.uv.push((x.x + x.z) * .8, (x.y + x.z * .3) * .8); t.c.push(c, c, c); t.i.push(i); }); return t; };
const rocks = new Map<number, Tmpl>();

export function cofio(e: Env, w: T) {
  const { front, sheet, edge, plat, box, span } = w, P = .68, tf = e.tf;
  /** The four walls over a rectangle: front A to B seen from outside, then the ones to its right, behind it and to its left. */
  const rect = (A: [number, number], B: [number, number], dep: number) => { const S = front(A, B), X = (u: number): [number, number] => { const p = S.at(u, 0, -dep); return [p[0], p[2]]; }; return { S, E: front(B, X(S.L)), N: front(X(S.L), X(0)), W: front(X(0), A) }; };
  /** Dip across a whole platform: ramps down to a landing at the level of the rails. to: the landing goes on to that end instead of climbing again. part: only so many metres beside the right (or, below 0, left) edge go down. */
  const dip = (d: number, a: number, half: number, run: number, col: RGB, to?: 1 | -1, part = 0) => { const p = plat(d), L0 = edge(d, -1), R0 = edge(d, 1), lo = (x: number) => (part > 0 ? R0(x) - part : L0(x)), hi = (x: number) => (part < 0 ? L0(x) - part : R0(x)), ends = [tf.s * p.a0 + z0, tf.s * p.a1 + z0].sort((x, y) => x - y), Y = .02, L: [number, number, number, number][] = [];
    if (to !== -1) L.push([a - half - run, a - half, P, Y]); L.push([to === -1 ? ends[0] : a - half, to === 1 ? ends[1] : a + half, Y, Y]); if (to !== 1) L.push([a + half, a + half + run, Y, P]);
    const Yat = (x: number) => { for (const [p0, p1, y0, y1] of L) if (x >= p0 && x <= p1) return y0 + (y1 - y0) * (x - p0) / (p1 - p0); return P; }, A = tf.ra([L[0][0], L[L.length - 1][1]]), m = (A[0] + A[1]) / 2; p.holes.push({ a0: A[0] - (to ? .2 : 0), a1: A[1] + (to ? .2 : 0), d0: p.L(m), d1: p.R(m), cut: x => Yat(tf.s * x + z0) });
    for (const [p0, p1, y0, y1] of L) { sheet('wsl', p0, p1, x => lo(x) - .04, x => hi(x) + .04, (_, x) => y0 + (y1 - y0) * Math.max(0, Math.min(1, (x - p0) / (p1 - p0))), col, .8, 1.1); w.wall('conc', [hi(p0) + .04, p0], [hi(p1) + .04, p1], -.95, [y0, y1], rgb(0x9e9b94), .5); w.wall('conc', [lo(p1) - .04, p1], [lo(p0) - .04, p0], -.95, [y1, y0], rgb(0x9e9b94), .5); }
    if (part) for (const [p0, p1, y0, y1] of L) { const f = part > 0 ? lo : hi, o = part > 0 ? L0 : R0; sheet('wsl', p0, p1, part > 0 ? o : f, part > 0 ? f : o, () => P, col, .8, 1.1); if (part > 0) w.wall('conc', [f(p0) - .03, p0], [f(p1) - .03, p1], [y0 - .02, y1 - .02], P, rgb(0x9e9b94), .5); else w.wall('conc', [f(p1) + .03, p1], [f(p0) + .03, p0], [y1 - .02, y0 - .02], P, rgb(0x9e9b94), .5); }
    return Yat; };
  const z0 = -tf.a(0) * tf.s; let rn = 0;
  /** Granite boulder of about w by h by l metres. */
  const rock = (d: number, y: number, a: number, s: [number, number, number], col: RGB = rgb(0xb3aea3)) => { const v = rn++ % 5; let t = rocks.get(v); if (!t) rocks.set(v, (t = rockT(v))); w.add('plaster', t, d, y - s[1] * .18, a, { ry: rn * 1.9, sc: s, col }); };
  /** White shelter in the middle of an island: flat roof, a pane between two rows of seats. */
  const shelter = (d: number, a: number, L: number) => { const y = P + 2.45, GAL = rgb(0xa9b0b3), WHI = rgb(0xf1efe9); for (const s of [-1, 1]) for (const x of [-.5, .5]) box('paint', d + x, P, a + s * (L / 2 - .2), .08, 2.45, .08, GAL); span('paint', [d - .85, d + .85], [y, y + .14], [a - L / 2, a + L / 2], WHI); w.quad('glass', [d, P + .3, a - L / 2 + .3], [d, P + .3, a + L / 2 - .3], [d, y - .1, a + L / 2 - .3], [d, y - .1, a - L / 2 + .3], { col: [.55, .7, .74] }); for (const s of [-1, 1]) box('paint', d, P + .3, a + s * (L / 2 - .2), 1, 2, .04, rgb(0xd5d9d9)); box('paint', d - .32, P + .42, a, .36, .05, 3.2, rgb(0x8d959a)); box('paint', d + .32, P + .42, a, .36, .05, 3.2, rgb(0x8d959a)); box('paint', d, y - .06, a, .2, .05, 2.4, [1, .98, .94], { lit: 1.8 }); };
  return { rect, dip, rock, shelter };
}
