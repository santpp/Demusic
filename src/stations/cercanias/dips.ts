import { type P3, type RGB } from './geo';
import type { Env } from './furnish';
import { bent } from './cedbanks';
import type { nw } from './noroeste';

/** Platforms that ramp down along the track to a foot crossing at rail level, `at` metres ahead of the station's middle: only a strip `deep` wide, the rest keeps its height. */
export function dip(e: Env, w: ReturnType<typeof nw>, at: number, col: RGB, deep = 1.75, run = 6, half = 1.15) {
  const { tf } = e, sheet = bent(e), ref = (a: number) => tf.a(0) + tf.s * a, m = ref(at), a0 = at - half - run, a1 = at + half + run, y = (a: number, h: number) => h * Math.min(1, Math.max(0, (Math.abs(a - at) - half) / run));
  for (const p of [...e.plats]) {
    if (p.a0 > m - 1 || p.a1 < m + 1) continue; const side = p.mid(m) * tf.s > 0 ? 1 : -1, near = (a: number) => tf.s * ((side * tf.s > 0 ? p.L : p.R)(ref(a))), far = (a: number) => tf.s * ((side * tf.s > 0 ? p.R : p.L)(ref(a))), lo = Math.max(a0, Math.min(tf.s * (p.a0 - tf.a(0)), tf.s * (p.a1 - tf.a(0)))), hi = Math.min(a1, Math.max(tf.s * (p.a0 - tf.a(0)), tf.s * (p.a1 - tf.a(0))));
    const shift = -tf.s * tf.d(0), n = (a: number) => near(a) + shift, f = (a: number) => far(a) + shift, c = (a: number) => side * Math.min(side * n(a) + deep, side * f(a)), wide = side * (f(at) - c(at)) > .3, ord = (u: (a: number) => number, v: (a: number) => number) => (side > 0 ? [u, v] : [v, u]) as [typeof u, typeof v], [x0, x1] = [Math.min(ref(lo), ref(hi)), Math.max(ref(lo), ref(hi))];
    sheet('wsl', lo, hi, ...ord(n, c), (_, a) => y(a, p.h), col, .8, .6, 1.8); if (wide) sheet('wsl', lo, hi, ...ord(c, f), () => p.h, col, .8, 2, 2); w.cutq(lo, hi, ...ord(n, f));
    const face = (d: (a: number) => number, b: (a: number) => number, t: (a: number) => number) => { const k = Math.ceil((hi - lo) / 1.2); for (let i = 0; i < k; i++) { const u = lo + (hi - lo) * i / k, v = lo + (hi - lo) * (i + 1) / k; if (t(u) - b(u) + t(v) - b(v) < .02) continue; const q: P3[] = [[d(u), b(u), u], [d(u), t(u), u], [d(v), t(v), v], [d(v), b(v), v]]; w.poly('stone', side > 0 ? q : q.reverse(), col, .5); } };
    face(n, () => -.95, a => y(a, p.h)); if (wide) face(c, a => y(a, p.h), () => p.h);
    e.solid.push({ a0: x0, a1: x1, d0: Math.min(p.L(m), p.R(m)), d1: Math.max(p.L(m), p.R(m)), at: m });
    e.plats.splice(e.plats.indexOf(p), 1, ...[{ ...p, a1: x0, holes: [], busy: [], ramps: [1] }, { ...p, a0: x1, holes: [], busy: [], ramps: [-1] }].filter(q => q.a1 - q.a0 > 1.5));
  }
}
/** Narrows a platform towards one end by moving its outer edge: full width at `from`, `least` of it at `to`. side: 1 right of the track, -1 left. */
export function taper(e: Env, side: 1 | -1, from: number, to: number, least: number) {
  const { tf } = e, s = tf.s, k = (z: number) => { const u = Math.max(0, Math.min(1, (s * (z - tf.a(0)) - from) / (to - from))); return 1 - (1 - least) * u; };
  for (const p of e.plats) { const m = (p.a0 + p.a1) / 2; if (p.mid(m) * side * s < 0) continue; const { L, R } = p; if (side * s > 0) p.R = a => L(a) + (R(a) - L(a)) * k(a); else p.L = a => R(a) + (L(a) - R(a)) * k(a); }
}
