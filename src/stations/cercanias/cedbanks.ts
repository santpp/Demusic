import { type P3, type RGB, type Tmpl, rgb, rng } from './geo';
import type { Env } from './furnish';
import type { nw } from './noroeste';
import { DARK, GALV, GRAN, GREY, LEAF, OLIVE, PINE, type sierra } from './sierra';
import { lampT } from './west';
import { CED } from './cedground';

/*
 * The steep ground round Cercedilla, which the 8 m net of the landscape cannot follow: the bank and the granite wall over the street that runs four to
 * ten metres below the platforms, the underbridge of the road at the far end, and the cuttings before both tunnels. Heights: IGN 2 m model, relative to
 * the rails. The look of the wall and the shape of the bridge (a stone arch) are guesses: no photograph shows them. Frame: a ahead, d right, along the track.
 */
type Grid = { a: number[]; d: number[]; h: string };
const read = (g: Grid) => { const [a0, sa, na] = g.a, [d0, sd, nd] = g.d, H = Float32Array.from({ length: na * nd }, (_, i) => parseInt(g.h.substr(i * 2, 2), 36) / 20 - 20); return (d: number, a: number) => { const u = Math.max(0, Math.min(na - 1.001, (a - a0) / sa)), v = Math.max(0, Math.min(nd - 1.001, (d - d0) / sd)), i = u | 0, j = v | 0, x = u - i, y = v - j, k = i * nd + j; return (H[k] * (1 - y) + H[k + 1] * y) * (1 - x) + (H[k + nd] * (1 - y) + H[k + nd + 1] * y) * x; }; };
const along = (P: [number, number][]) => (a: number) => { let i = 0; while (i + 2 < P.length && P[i + 1][0] < a) i++; const [p, s] = [P[i], P[i + 1]], u = Math.max(0, Math.min(1, (a - p[0]) / (s[0] - p[0]))); return p[1] + (s[1] - p[1]) * u; };
/** Outermost track on the left. */ const T3 = along([[-216, -7.6], [-195, -8.7], [-171, -9.9], [-146, -10.7], [-85, -11.5], [-37, -12.5], [0, -12.8], [37, -12.3], [62, -11.6], [87, -10.2], [111, -8.5], [135, -7.2], [159, -6.4], [183, -5.5], [207, -3.3], [232, -.8]]);
/** Foot of the bank, as in tools/map/c8b/ground_ced.py. */ const FOOT = along([[-216, -26], [-206, -28], [-90, -28.5], [-70, -31], [-55, -30], [-42, -26], [-30, -22], [-18, -19.5], [119, -19.5], [122, -20], [134, -22], [232, -22]]);
const WALL = -17.4, W0 = -19, W1 = 122, /** Middle and half width of the opening, faces of the bridge, floor and crown. */ B0 = 162.3, BW = 4.35, BL = -11.4, BR = 9.3, FLOOR = -9.45, CROWN = -2.3;
const GRASS: RGB = [.6, .67, .68], GRIT = rgb(0xa39a88), WST: RGB = [1.62, 1.52, 1.34];

/** Ground between two lines d = lo(a) and d = hi(a) that follows the curve of the track (the sheet of the other stations is straight). */
export const bent = ({ b, tf }: Env) => (m: string, a0: number, a1: number, lo: (a: number) => number, hi: (a: number) => number, y: (d: number, a: number) => number, col: RGB, k: number, st = 2.5, sd = 3) => {
  const P = Math.ceil((a1 - a0) / 40), o = [0, 0, 0, 0, 0], v = [0, 0, 0, 0, 0]; for (let g = 0; g < P; g++) { const p = a0 + (a1 - a0) * g / P, s = a0 + (a1 - a0) * (g + 1) / P, A = tf.a((p + s) / 2), n = Math.max(1, Math.round((s - p) / st)), t: Tmpl = { p: [], n: [], uv: [], c: [], i: [] }; b.sp.at(0, 0, A, o); const at = (d: number, h: number, a: number): P3 => { b.sp.at(tf.d(d), h, tf.a(a), v); const x = v[0] - o[0], z = v[2] - o[2]; return [x * o[3] + z * o[4], v[1] - o[1], -x * o[4] + z * o[3]]; };
    let N = 1; for (let i = 0; i <= n; i++) { const a = p + (s - p) * i / n; N = Math.max(N, Math.ceil((hi(a) - lo(a)) / sd)); }
    for (let i = 0; i <= n; i++) { const a = p + (s - p) * i / n, l = lo(a), h = Math.max(l, hi(a)); for (let j = 0; j <= N; j++) { const d = l + (h - l) * j / N, Y = y(d, a), q = at(d, Y, a), u = at(d + .5, y(d + .5, a), a), w = at(d, y(d, a + .5), a + .5), e = [u[0] - q[0], u[1] - q[1], u[2] - q[2]], f = [w[0] - q[0], w[1] - q[1], w[2] - q[2]], c = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], L = Math.hypot(c[0], c[1], c[2]) || 1; t.p.push(...q); t.n.push(c[0] / L, c[1] / L, c[2] / L); t.uv.push(d * k, a * k); t.c.push(1, 1, 1); if (i && j) { const x = i * (N + 1) + j; t.i.push(x - N - 2, x - N - 1, x, x - N - 2, x, x - 1); } } } b.add(m, t, 0, 0, A, { col }); }
};
export function* banks(e: Env, w: ReturnType<typeof nw>, z: ReturnType<typeof sierra>, q: number): Generator<void, void> {
  const sheet = bent(e), { poly, box, pipe, plant, car, folk } = w, L = read(CED.left), R = read(CED.right), S = read(CED.south), N = read(CED.north), street = read(CED.street), F = q > 1, r = rng(57), st = q ? 2 : 4, sd = q ? 1.6 : 3;
  // ---- left: grit beside the last track, then grass down to the foot; in front of the wall the grit goes on to its coping
  const edge = (a: number) => T3(a) - 4.1, top = (d: number, a: number) => Math.min(-1, Math.max(L(d, a), -1.25)), out = (g: (d: number, a: number) => number, lim: (a: number) => number) => (d: number, a: number) => g(d, a) - (Math.abs(d) > Math.abs(lim(a)) - .2 ? .7 : 0);
  const slope = (a0: number, a1: number, g = L) => sheet('wgr', a0, a1, FOOT, edge, out((d, a) => Math.min(g(d, a), -.98), FOOT), GRASS, .25, st, sd);
  sheet('wtar', -212, W0, a => edge(a) - .02, a => T3(a) + 1.6, (d, a) => Math.min(-1, L(d, a)), GRIT, .3, st, 2); sheet('wtar', W0, W1, () => WALL + .05, a => T3(a) + 1.6, top, GRIT, .3, st, 2); for (const [a0, a1] of [[W1, B0 - 2 * BW], [B0 + 2 * BW, 232]]) sheet('wtar', a0, a1, a => edge(a), a => T3(a) + 1.6, (d, a) => Math.min(-1, L(d, a)), GRIT, .3, st, 2);
  slope(-212, W0); yield; slope(W1, B0 - BW - .3); slope(B0 + BW + .3, 232); yield;
  // ---- the granite wall above the street
  const foot = (a: number) => street(WALL - .9, a) - .7, H = (a: number) => (a < W0 + 8 ? -1.05 - (W0 + 8 - a) * .1 : a > W1 - 6 ? -1.05 - (a - W1 + 6) * .2 : -1.05);
  for (let c = W0; c < W1 - .1; c += 3) { const a = Math.min(W1, c + 3), col: RGB = WST.map(v => v * (.94 + r() * .1)) as RGB; poly('wbl', [[WALL, foot(a), a], [WALL, foot(c), c], [WALL, H(c), c], [WALL, H(a), a]], col, .42); const y = (H(a) + H(c)) / 2; poly('stone', [[WALL - .1, H(a) - .22, a], [WALL - .1, H(c) - .22, c], [WALL - .1, H(c) + .06, c], [WALL - .1, H(a) + .06, a]], GRAN, .4); poly('stone', [[WALL - .1, H(a) + .06, a], [WALL - .1, H(c) + .06, c], [WALL + .45, H(c) + .06, c], [WALL + .45, H(a) + .06, a]], GRAN, .4);
    if (q) { pipe([[WALL + .18, y, a], [WALL + .18, y + 1.12, a]], .03, GALV, 6); if ((a - W0) % 6 < .1) box('paint', WALL - .015, foot(a) + 1.5, a - 1.5, .06, .1, .1, DARK); } for (const h of [.45, .78, 1.1]) pipe([[WALL + .18, H(a) + h, a], [WALL + .18, H(c) + h, c]], h > 1 ? .032 : .02, GALV, 6); }
  poly('wbl', [[WALL + 4, -2.6, W1], [WALL, foot(W1), W1], [WALL, H(W1), W1], [WALL + 4, H(W1), W1]], WST, .42);
  yield;
  // ---- the street: asphalt up to a kerb below the wall, cars, lamps on tall poles, people
  const y = (d: number, a: number) => street(d, a) + .12; sheet('wsl', W0 + 4, W1 - 2, () => WALL - .75, () => WALL + .1, (d, a) => y(d, a) + .08, rgb(0xa9a49a), .8, 2, 2); sheet('wtar', 50, 78, () => -27.6, () => -21.6, y, rgb(0x77766f), .17, 2, 1.5);
  for (const [a, c] of [[55, 4], [60.2, 0], [65.6, 9], [72, 5]] as const) if (q || c % 2) car(-23.6, y(-23.6, a) - .02, a, a % 4 ? 0 : Math.PI, c, 1, F ? q : 0);
  for (const a of [-8, 20, 58, 88, 114]) { const d = WALL - .4, g = y(d, a); w.add('paint', lampT, d, g, a, { sc: [1.2, 6.6, 1.2], col: GREY }); pipe([[d, g + 6.5, a], [d - 1.7, g + 6.9, a]], .045, GREY, 6); box('paint', d - 1.9, g + 6.84, a, .75, .1, .28, [1, .94, .8], { lit: 1.1 }); }
  if (q) { folk(-23, street(-23, 38) + .03, 38, 1.2); folk(-21.6, street(-21.6, 70) + .03, 70, 0, [-22, 96]); }
  yield;
  // ---- underbridge: barrel of stone between two faces, wings down the banks
  { const spring = CROWN - BW, n = F ? 16 : 10, ang = (i: number) => Math.PI * i / n, X = (t: number, R0 = BW) => B0 - Math.cos(t) * R0, Y = (t: number, R0 = BW) => spring + Math.sin(t) * R0, dim = (k: number): RGB => [WST[0] * k, WST[1] * k, WST[2] * k], m = (BL + BR) / 2;
    for (const [d0, d1] of [[BL, m], [m, BR]]) { poly('wbl', [[d1, FLOOR - .6, B0 - BW], [d0, FLOOR - .6, B0 - BW], [d0, spring, B0 - BW], [d1, spring, B0 - BW]], dim(.72), .42); poly('wbl', [[d0, FLOOR - .6, B0 + BW], [d1, FLOOR - .6, B0 + BW], [d1, spring, B0 + BW], [d0, spring, B0 + BW]], dim(.72), .42); for (let i = 0; i < n; i++) poly('wbl', [[d1, Y(ang(i)), X(ang(i))], [d0, Y(ang(i)), X(ang(i))], [d0, Y(ang(i + 1)), X(ang(i + 1))], [d1, Y(ang(i + 1)), X(ang(i + 1))]], dim(.6), .42); }
    for (const [D, s] of [[BL, -1], [BR, 1]] as const) { const P = (Q: P3[]) => (s > 0 ? Q : Q.reverse()), o = D + s * .05, T = -.72, G = (a: number) => (s < 0 ? L : R)(D + s * .4, a) - .9;
      for (let i = 0; i < n; i++) { const p = ang(i), t = ang(i + 1); poly('wbl', P([[D, Y(p), X(p)], [D, Y(t), X(t)], [D, T, X(t)], [D, T, X(p)]]), WST, .42); poly('stone', P([[o, Y(p), X(p)], [o, Y(t), X(t)], [o, Y(t, BW + .6), X(t, BW + .6)], [o, Y(p, BW + .6), X(p, BW + .6)]]), i % 2 ? GRAN : [GRAN[0] * .86, GRAN[1] * .86, GRAN[2] * .86], .4); }
      for (const [a, c] of [[B0 - BW - 9, B0 - BW - 5], [B0 - BW - 5, B0 - BW], [B0 + BW, B0 + BW + 5], [B0 + BW + 5, B0 + BW + 9]]) { const f = (v: number) => (Math.abs(Math.abs(v - B0) - BW) < .01 ? FLOOR - .6 : Math.min(T - .2, G(v))); poly('wbl', P([[D, f(a), a], [D, f(c), c], [D, T, c], [D, T, a]]), WST, .42); }
      // coping, parapet rail
      box('stone', D, T - .02, B0, .55, .26, 2 * BW + 18.4, GRAN, { us: .4 }); for (let a = B0 - BW - 9; a < B0 + BW + 9.1; a += (2 * BW + 18) / 9) box('paint', D, T + .2, a, .06, 1.1, .06, GALV); for (const h of [.6, .92, 1.28]) pipe([[D, T + h, B0 - BW - 9], [D, T + h, B0], [D, T + h, B0 + BW + 9]], .028, GALV, 6);
      // wings along the road, falling with the bank
      for (const e of [-1, 1]) { const a = B0 + e * BW, K = 4; for (let i = 0; i < K; i++) { const d0 = D + s * i * 2.6, d1 = D + s * (i + 1) * 2.6, h = (k: number) => T - .3 - (T - .3 - FLOOR - .5) * k / K, Q: P3[] = [[d0, FLOOR - .7, a], [d1, FLOOR - .7, a], [d1, h(i + 1), a], [d0, h(i), a]]; poly('wbl', s * e > 0 ? Q : [...Q].reverse(), WST, .42); poly('wbl', s * e > 0 ? [...Q.map(p => [p[0], p[1], a + e * .5] as P3)].reverse() : Q.map(p => [p[0], p[1], a + e * .5] as P3), WST, .42); const c: P3[] = [[d0, h(i) + .02, a - e * .06], [d1, h(i + 1) + .02, a - e * .06], [d1, h(i + 1) + .02, a + e * .56], [d0, h(i) + .02, a + e * .56]]; poly('stone', s * e > 0 ? c : c.reverse(), GRAN, .4); } } }
    sheet('wtar', B0 - 2 * BW, B0 + 2 * BW, () => BL, () => BR, () => -1.03, GRIT, .3, 4, 5); }
  yield;
  // ---- right-hand bank round the bridge
  const right = (a0: number, a1: number) => sheet('wgr', a0, a1, () => 2.4, a => (a < 134 ? 7 + (a - 128) * 2.5 : 22), out((d, a) => Math.min(d < 3.4 ? -1 : 99, R(Math.max(6, d), a) - (d < 6 ? 1 - (d - 2.4) / 3.6 : 0) * Math.max(0, R(6, a) + 1)), a => (a < 134 ? 7 + (a - 128) * 2.5 : 22)), GRASS, .25, st, sd); right(130, B0 - BW - .3); right(B0 + BW + .3, 222); yield;
  // ---- cuttings: sides of rock and dry grass from the ditch up
  for (const [g, a0, a1] of [[S, -306, -212], [N, 222, 264]] as const) for (const s of [-1, 1]) { const f = (d: number, a: number) => (Math.abs(d) < 3.1 ? Math.min(-1, g(d, a)) : g(d, a)), lim = () => s * 23.5; sheet('wgr', a0, a1, s < 0 ? lim : () => 2.4, s < 0 ? () => -2.4 : lim, out(f, lim), GRASS, .25, st, sd); yield; }
  // ---- broom and small trees on the banks
  const n = F ? 60 : q ? 34 : 12; for (let i = 0; i < n; i++) { const side = i % 4 ? 0 : 1, a = side ? (i % 8 ? 172 + r() * 46 : 132 + r() * 18) : i % 3 ? -205 + r() * 165 : 172 + r() * 44, d = side ? 11 + r() * 8 : edge(a) - 2.5 - r() * Math.max(0, edge(a) - FOOT(a) - 4); plant(i % 5 ? 'bush' : 'tree', d, (side ? R : L)(d, a) - .15, a, [OLIVE, LEAF, PINE][i % 3], i % 5 ? 1.1 + r() * .9 : .6 + r() * .35); }
}
