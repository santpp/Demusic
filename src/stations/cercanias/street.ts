import type { Env } from './furnish';
import { type RGB, type Tmpl, rgb, rng } from './geo';
import { building } from './arch';
import type { west } from './west';

/* Pieces of street for the entrances of the underground stations, built over their halls: lit by the hour, as nothing else stands up there. */
type W = ReturnType<typeof west>;
const forks = new Map<number, Tmpl>();
/** Bare plane tree, about 9 m high: a trunk that forks four times. */
export function bareTree(depth: number): Tmpl {
  const hit = forks.get(depth); if (hit) return hit; const t: Tmpl = { p: [], n: [], uv: [], c: [], i: [] }, r = rng(17);
  const limb = (x: number, y: number, z: number, u: number, v: number, R: number, L: number, k: number) => { const X = x + Math.sin(u) * Math.cos(v) * L, Y = y + Math.cos(u) * L, Z = z + Math.sin(u) * Math.sin(v) * L, S = k > 2 ? 6 : 3, o = t.p.length / 3; for (let i = 0; i <= S; i++) { const a = i / S * 6.2832, c = Math.cos(a), s = Math.sin(a); t.p.push(x + c * R, y, z + s * R, X + c * R * .62, Y, Z + s * R * .62); t.n.push(c, 0, s, c, 0, s); t.uv.push(0, 0, 0, 0); t.c.push(1, 1, 1, 1, 1, 1); if (i < S) t.i.push(o + i * 2, o + i * 2 + 1, o + i * 2 + 3, o + i * 2, o + i * 2 + 3, o + i * 2 + 2); } if (k) for (let i = 0; i < 3; i++) limb(X, Y, Z, Math.min(1.25, u * .55 + .28 + r() * .42), v * (u > .1 ? .4 : 0) + i * 2.1 + r() * .9, R * .62, L * (.62 + r() * .2), k - 1); };
  limb(0, 0, 0, 0, 0, .19, 3, depth); forks.set(depth, t); return t;
}
/** Kerb and paved strip of a pavement between two distances across, along the street. */
export function pavement(w: W, a: [number, number], d: [number, number], y: number, col: RGB, m = 'gran') { w.land(m, a[0], a[1], d[0], d[1], () => y, col, .5, 7); for (const x of d) w.span('stone', [x - .1, x + .1], [y - .3, y + .015], a, rgb(0xc3bfb6), { us: .5 }); }
/** Row of houses along the street; front is the side that faces it. */
export function fronts(e: Env, L: { a: [number, number]; d: [number, number]; h: number; f: number; wall: string; tint: RGB; trim: RGB }[], y: number) { const { b, tf } = e; for (const x of L) building(b, { a: tf.ra(x.a), d: tf.rd(x.d), y0: y, h: y + x.h, floors: x.f, wall: x.wall as 'brick', tint: x.tint, trim: x.trim, win: 'grid', roof: 'flat', sign: false }); }
/** Wall that closes a vault at both ends of a station, seen from inside; its opening follows the lined bore of the line (2.75 m beyond the outer tracks, 6.7 m high). */
export function endWalls(e: Env, end: number, d: [number, number], vault: (d: number) => number, col: RGB, m = 'conc') {
  const { b, tf } = e, s = tf.s, n = e.q < 1 ? 20 : 44; for (const z of [-end, end]) { const a = tf.a(z), T = e.tr(a).map(x => (x - tf.d(0)) * s).filter(x => x > d[0] + 1 && x < d[1] - 1), l = Math.min(...T) - 2.6, r = Math.max(...T) + 2.6, c = (l + r) / 2, w = (r - l) / 2, h = Math.min(5.7, Math.max(2.2, 5.7 - w * .42)), hole = (x: number) => { const u = Math.abs(x - c) / w; return u >= 1 ? -.5 : h + (6.6 - h) * (1 - u * u) ** .4; };
    const X = [...Array.from({ length: n + 1 }, (_, i) => d[0] + (d[1] - d[0]) * i / n), l, l + .001, l + .12, l + .4, r - .4, r - .12, r - .001, r].sort((x, y) => x - y), f = a > 0 ? -1 : 1;
    for (let i = 0; i + 1 < X.length; i++) { const u = X[i], v = X[i + 1], y0 = hole(u), y1 = hole(v), t0 = vault(u) + .03, t1 = vault(v) + .03; if (v - u < .0005 || y0 >= t0 && y1 >= t1) continue; const p = [[u, y0, t0], [v, y1, t1]].map(q => [tf.d(q[0]), Math.min(q[1], q[2]), q[2]]).sort((A, B) => (A[0] - B[0]) * f), [A, B] = p, A0 = a + f * .02; b.quad(m, [A[0], A[1], A0], [B[0], B[1], A0], [B[0], B[2], A0], [A[0], A[2], A0], { col, uv: [A[0] * .25 * f, 1 - A[2] * .25, B[0] * .25 * f, 1 - Math.min(A[1], B[1]) * .25] }); } }
}
