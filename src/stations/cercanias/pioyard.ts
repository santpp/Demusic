import { type P3, type RGB, rgb, rng } from './geo';
import { focus } from './kit';
import type { Env } from './furnish';
import type { Plat } from './platforms';
import type { Kit, Word } from './piohall';

/*
 * What stands among the terminal tracks of Príncipe Pío, after the user's own night video: green third-class coaches, a blue and
 * yellow electric locomotive and a grey van on track 6, buffer stops and a cable trough between tracks 3 and 4, the low white
 * canopy of the middle platform, and the grass, cables and speed boards at the foot of the masonry wall.
 */
const GREEN = rgb(0x1a5a4e), GOLD = rgb(0xdba21f), ROOF = rgb(0x5c6166), LOW = rgb(0x1d1c1b), ALU = rgb(0xc3c9cc), GALV = rgb(0x93999c), RED = rgb(0xc4161c), WHITE = rgb(0xeeeeea), DARK = rgb(0x232528), BLUE = rgb(0x0f559f), SUN = rgb(0xf0b81c), GREY = rgb(0xa3abb0), LID = rgb(0xbcae95);
const TRACK6 = -4.2, SIGNS = 32.5;

/** A vehicle's sides as flat pieces: `g` −1 or 1 is the side, `o` how far it stands proud of the body. */
type Side = (g: number, z0: number, z1: number, y0: number, y1: number, col: RGB, o?: { m?: string; lit?: number; o?: number }) => void;
/** Body shell of a vehicle standing on straight axes: flat sides, a rounded roof, closed ends. */
function shell(e: Env, K: Kit, d: number, a: number, h: number, W: number, y0: number, y1: number, top: number, side: RGB, roof: RGB): Side {
  const { b, tf, q } = e, D = tf.d(d), Y = K.P(0, 0, 0)[1], [A, Z] = tf.ra([a - h, a + h]), n = q > 1 ? 12 : q ? 8 : 4, arc = Array.from({ length: n + 1 }, (_, i): [number, number] => { const t = Math.PI * (1 - i / n), c = Math.cos(t); return [D + Math.sign(c) * Math.abs(c) ** .8 * W, Y + y1 + Math.sin(t) ** .8 * (top - y1)]; });
  b.sweep('paint', [[D - W, Y + y0], [D - W, Y + y1]], A, Z, { col: side, step: 40 }); b.sweep('paint', [[D + W, Y + y1], [D + W, Y + y0]], A, Z, { col: side, step: 40 }); b.sweep('paint', arc, A, Z, { col: roof, smooth: true, step: 40 });
  for (const g of [-1, 1]) { const x = a + g * h; K.two('paint', [d - W, y0, x], [d + W, y0, x], [d + W, y1, x], [d - W, y1, x], { col: side }); for (let i = 0; i < n >> 1; i++) { const p = arc[i], r = arc[i + 1], w = (v: number) => (v - D) * tf.s + d; K.two('paint', [w(p[0]), p[1] - Y, x], [2 * d - w(p[0]), p[1] - Y, x], [2 * d - w(r[0]), r[1] - Y, x], [w(r[0]), r[1] - Y, x], { col: roof }); } }
  return (g, z0, z1, l, t, col, o = {}) => b.panel(o.m ?? 'paint', tf.d(d + g * (W + (o.o ?? .012))), Y + (l + t) / 2, tf.a((z0 + z1) / 2), Math.abs(z1 - z0), t - l, g * tf.s > 0 ? 'R' : 'L', { col, lit: o.lit });
}
/** Two-axle bogie with its side frames, or a bare pair of wheels. */
function bogie(e: Env, K: Kit, d: number, a: number, base: number) { const { b, q } = e; for (const g of [-1, 1]) { K.B('paint', d + g * 1 - .06, d + g * 1 + .06, .42, .74, a - base / 2 - .35, a + base / 2 + .35, LOW); for (const v of [-1, 1]) { b.pipe('paint', [K.P(d + g * .7, .46, a + v * base / 2), K.P(d + g * .86, .46, a + v * base / 2)], .46, { col: rgb(0x3a3632), seg: q > 1 ? 18 : 8 }); if (q) K.B('paint', d + g * 1.06 - .05, d + g * 1.06 + .05, .36, .62, a + v * base / 2 - .15, a + v * base / 2 + .15, rgb(0x34302c)); } } }
/** Buffers and drawgear at both ends. */
function buffers(e: Env, K: Kit, d: number, a: number, h: number) { for (const g of [-1, 1]) for (const x of [-.87, .87]) { e.b.pipe('paint', [K.P(d + x, 1.02, a + g * h), K.P(d + x, 1.02, a + g * (h + .5))], .09, { col: LOW, seg: 8 }); e.b.pipe('paint', [K.P(d + x, 1.02, a + g * (h + .5)), K.P(d + x, 1.02, a + g * (h + .55))], .24, { col: rgb(0x4c4946), seg: e.q > 1 ? 16 : 8 }); } }
/** Third-class coach of the 1940s in green with a gold waist line. */
function coach(e: Env, K: Kit, word: Word, d: number, a: number, no: string) {
  const { b, q } = e, h = 10.35, W = 1.45, S = shell(e, K, d, a, h, W, 1.02, 3.22, 3.98, GREEN, ROOF), n = 8, w = 1.92;
  K.B('paint', d - 1.25, d + 1.25, .78, 1.03, a - h + .1, a + h - .1, LOW); for (const g of [-1, 1]) { bogie(e, K, d, a + g * 7, 2.5); K.B('paint', d - .62, d + .62, 1.05, 3.3, a + g * (h + .28) - .28, a + g * (h + .28) + .28, rgb(0x17181a)); } buffers(e, K, d, a, h);
  if (q) for (let i = 0; i < 5; i++) K.B('paint', d - .17, d + .17, 3.9, 4.12, a - 7.5 + i * 3.75, a - 7.2 + i * 3.75, rgb(0x6d7276));
  for (const g of [-1, 1]) {
    S(g, a - h, a + h, 1.98, 2.035, GOLD); S(g, a - h + 1.9, a + h - 1.9, 1.09, 1.11, GOLD); S(g, a - h, a + h, 3.13, 3.16, GOLD);
    for (let i = 0; i < n; i++) { const c = a + (i - (n - 1) / 2) * w; S(g, c - .63, c + .63, 2.13, 3.03, ALU); S(g, c - .585, c + .585, 2.175, 2.985, i % 3 ? rgb(0x2a3230) : rgb(0x6c6a64), { m: 'win', lit: .04, o: .02 }); if (q) { S(g, c - .585, c + .585, 2.68, 2.705, ALU, { o: .026 }); if (i % 3) S(g, c - .58, c + .58, 2.62, 2.66, rgb(0x9da5a8), { o: .024 }); } }
    for (const v of [-1, 1]) { const c = a + v * (h - 1.15), t = a + v * 8.45; S(g, t - .28, t + .28, 2.16, 3.02, rgb(0xcfd6d3), { lit: .25 }); S(g, c - .47, c + .47, 1.06, 3.1, rgb(0x0f3a32)); S(g, c - .42, c + .42, 1.08, 3.05, GREEN, { o: .018 }); S(g, c - .27, c + .27, 2.12, 2.92, ALU, { o: .022 }); S(g, c - .235, c + .235, 2.155, 2.885, rgb(0x2a3230), { m: 'win', lit: .04, o: .028 }); S(g, c - .42, c + .42, 1.98, 2.035, GOLD, { o: .024 });
      if (q) for (const o of [-.58, .58]) { S(g, c + o * 1.12 - .012, c + o * 1.12 + .012, 1.09, 3.13, GOLD); K.bar([d + g * (W + .06), 1.2, c + o], [d + g * (W + .06), 2.5, c + o], .03, ALU); } K.B('paint', d + g * 1.4 - .16, d + g * 1.4 + .16, .55, .6, c - .45, c + .45, LOW); }
    if (q) { const T = (s: string, z: number, y: number, c: number) => word(s, (u, v) => K.P(d + g * (W + .02), y + v, z + g * u), c, q > 1 ? 10 : 6, GOLD); for (const z of [-4.8, 4.8]) T('III', a + z, 1.6, .16); T(no, a + g * 6.4, 1.2, .13); }
  }
}
/** Electric locomotive in the blue and yellow of the seventies, pantographs folded. */
function loco(e: Env, K: Kit, d: number, a: number) {
  const { b, tf, q } = e, h = 7.6, W = 1.5, S = shell(e, K, d, a, h, W, .98, 3.28, 3.62, BLUE, rgb(0x174a80)), P = K.P;
  K.B('paint', d - 1.3, d + 1.3, .72, 1, a - h + .2, a + h - .2, LOW); K.B('paint', d - 1.2, d + 1.2, .3, .8, a - 1.6, a + 1.6, rgb(0x2b2a29)); for (const g of [-1, 1]) bogie(e, K, d, a + g * 4.7, 2.3); buffers(e, K, d, a, h + .55);
  for (const g of [-1, 1]) { // sides: a row of louvres framed in yellow, three lines below them
    S(g, a - 5.5, a + 5.5, 2.1, 3.12, SUN); for (let i = 0; i < 6; i++) { const c = a - 4.55 + i * 1.82; S(g, c - .76, c + .76, 2.16, 3.06, i === 4 ? rgb(0x27323a) : rgb(0xb4b8b5), { o: .02 }); if (q && i !== 4) for (let k = 0; k < 6; k++) S(g, c - .74, c + .74, 2.24 + k * .14, 2.27 + k * .14, rgb(0x7e8381), { o: .026 }); }
    for (const [y, t] of [[1.8, .08], [1.5, .06], [1.16, .15]]) S(g, a - 6.1, a + 6.1, y, y + t, SUN); for (const v of [-1, 1]) { S(g, a + v * 5.75 - .06, a + v * 5.75 + .06, 1.16, 3.12, SUN); S(g, a + v * 6.75 - .42, a + v * 6.75 + .42, 2.2, 3.02, SUN); S(g, a + v * 6.75 - .36, a + v * 6.75 + .36, 2.26, 2.96, rgb(0x27323a), { m: 'win', lit: .05, o: .02 }); const p = (z: number, y: number): P3 => P(d + g * (W + .014), y, a + v * z); K.two('paint', p(6.35, 1), p(7.6, 1), p(7.6, 2.12), p(7.2, 2.12), { col: SUN }); }
  }
  for (const v of [-1, 1]) { // noses
    const z = (o: number) => a + v * (h + o), pr: [number, number, RGB][] = [[.55, .3, SUN], [.02, .5, SUN], [1, .55, SUN], [2.1, .5, SUN], [2.2, .46, BLUE], [3.1, .04, BLUE], [3.45, -.1, BLUE]]; for (let i = 1; i + 1 < pr.length; i++) { const [y, o, c] = pr[i], [Y, O] = pr[i + 1], x0 = d - W + .06, x1 = d + W - .06; if (Y < y) continue; K.two('paint', [x0, i === 1 ? .5 : y, z(o)], [x1, i === 1 ? .5 : y, z(o)], [x1, Y, z(O)], [x0, Y, z(O)], { col: c }); for (const x of [x0, x1]) K.two('paint', [x, i === 1 ? .5 : y, z(-.02)], [x, i === 1 ? .5 : y, z(o)], [x, Y, z(O)], [x, Y, z(-.02)], { col: c }); }
    for (const x of [-.72, .72]) { const at = (u: number, y: number, k = .015): P3 => [d + u, y, z(.46 - (y - 2.2) / .9 * .42 + k)]; K.two('paint', at(x - .62, 2.28), at(x + .62, 2.28), at(x + .62, 3), at(x - .62, 3), { col: rgb(0x1c2429) }); K.B('paint', d + x * 1.25 - .13, d + x * 1.25 + .13, 1.55, 1.81, z(.5) - .04, z(.5) + .04, x < 0 ? rgb(0x8d1a16) : rgb(0xe8e6da)); } K.B('paint', d - .9, d + .9, 1.28, 1.34, z(.52) - .02, z(.52) + .02, BLUE);
  }
  K.B('paint', d - .7, d + .7, 3.55, 3.85, a - 3, a + 3, rgb(0x2c5b8c)); for (const v of [-1, 1]) { const c = a + v * 5; for (const x of [-.5, .5]) { K.bar([d + x, 3.75, c - 1.1], [d + x, 3.75, c + 1.1], .06, rgb(0x55595c)); K.bar([d + x, 3.8, c - .9], [d + x * .7, 4.02, c + .95], .045, rgb(0x8c1f1c)); } K.bar([d - .85, 4.05, c + .95], [d + .85, 4.05, c + .95], .06, rgb(0x55595c)); if (q) for (const z of [-1.1, 1.1]) for (const x of [-.5, .5]) K.B('paint', d + x - .06, d + x + .06, 3.5, 3.72, c + z - .06, c + z + .06, rgb(0x7b3b2a)); }
}
/** Covered van in plain grey. */
function van(e: Env, K: Kit, d: number, a: number) { const h = 5.1, S = shell(e, K, d, a, h, 1.4, 1.12, 3.35, 3.82, GREY, rgb(0x8d9498)); K.B('paint', d - 1.2, d + 1.2, .85, 1.13, a - h, a + h, LOW); for (const g of [-1, 1]) { bogie(e, K, d, a + g * 3.1, 0); for (let i = 0; i <= 12; i++) { const z = a - h + .04 + i * (h * 2 - .08) / 12; S(g, z - .035, z + .035, 1.12, 3.33, rgb(0x858d92)); } S(g, a - 1.15, a + 1.15, 1.16, 3.3, rgb(0x98a1a6), { o: .03 }); S(g, a - .02, a + .02, 1.16, 3.3, rgb(0x5d6468), { o: .04 }); S(g, a - h, a + h, 1.12, 1.24, rgb(0x767e83), { o: .035 }); } buffers(e, K, d, a, h); }

/** Low canopy of the middle platform: one row of galvanised posts, a white roof that rises to both edges, an unbroken line of tubes. */
export function whiteCanopy(e: Env, p: Plat, x0: number, x1: number, clear: (a: number) => boolean) {
  const { b, q } = e, a0 = Math.max(p.a0 + 1, x0), a1 = Math.min(p.a1 - .3, x1); if (a1 - a0 < 8) return; focus(b, p); const h = p.h, yM = h + 3.22, yE = h + 3.78, m = (a: number) => p.mid(a), l = (a: number) => p.L(a) + .25, r = (a: number) => p.R(a) - .25, up = (t: number) => yM + (yE - yM) * t, sweep = (mat: string, f: (a: number) => [number, number][], o: { col: RGB; lit?: number; vs?: number }) => b.sweep(mat, f, a0, a1, o);
  sweep('corr', a => [[r(a), yE], [m(a), yM], [l(a), yE]], { col: rgb(0xe9ebe9), lit: .5, vs: 1 }); sweep('corr', a => [[l(a), yE + .12], [m(a), yM + .12], [r(a), yE + .12]], { col: rgb(0x868c8f), vs: 1 });
  const ring = (d: number, y: number, w: number, t: number): [number, number][] => [[d - w, y - t], [d - w, y + t], [d + w, y + t], [d + w, y - t], [d - w, y - t]]; for (const f of [l, r]) sweep('paint', a => ring(f(a), yE + .05, .06, .12), { col: rgb(0x4b403c) });
  for (const g of [-1, 1]) { sweep('paint', a => ring(m(a) + g * .2, yM - .1, .05, .045), { col: [1, 1, 1], lit: 2.8 }); if (q) { const n = Math.round((a1 - a0) / 3); for (let i = 0; i < n; i++) { const a = a0 + (i + .5) * (a1 - a0) / n, w = (r(a) - l(a)) / 2; b.box('paint', m(a) + g * w * .6, up(.6) - .1, a, .07, .05, 1.7, { col: [1, 1, 1], lit: 2 }); } } }
  const n = Math.max(1, Math.round((a1 - a0 - 3) / 6)); for (let i = 0; i <= n; i++) { const a = a0 + 1.5 + (a1 - a0 - 3) * i / n, d = m(a), w = (r(a) - l(a)) / 2; for (const g of [-1, 1]) for (const z of q ? [-.09, .09] : [0]) b.beam('paint', [d, yM - .07, a + z], [d + g * (w - .06), yE - .07, a + z], .06, .1, { col: WHITE }); if (!clear(a)) continue; b.rbox('paint', d, h, a, .2, 3.16, .2, { col: GALV }); b.rbox('paint', d, h, a, .34, .02, .34, { col: rgb(0x7f8588) }); p.busy.push({ a0: a - .25, a1: a + .25, d0: d - .25, d1: d + .25 });
    if (q && i % 4 === 2) { b.rbox('paint', d, h, a + .75, .62, .95, .62, { col: rgb(0x5b3f36) }); b.rbox('paint', d, h + .95, a + .75, .7, .07, .7, { col: ALU }); p.busy.push({ a0: a + .4, a1: a + 1.1, d0: d - .35, d1: d + .35 }); } }
  // the platform is a slab on posts: dark and open below
  for (const R of [false, true]) if (R ? p.snapR : p.snapL) { const x = (a: number) => (R ? p.R(a) + .052 : p.L(a) - .052); b.sweep('paint', a => (R ? [[x(a), h - .2], [x(a), h - 1.6]] : [[x(a), h - 1.6], [x(a), h - .2]]), p.a0 + .05, p.a1 - .05, { col: rgb(0x0c0c0d), lit: 0 }); if (q) for (let a = p.a0 + 1; a < p.a1; a += 2.4) b.box('paint', x(a), h - 1.6, a, .03, 1.4, .1, { col: rgb(0x4a4845) }); }
  e.covers.push({ p, a0, a1, y: yM - .15 });
}

/** Everything that stands beside the terminal tracks. `K` measures from the upper rails; `foot` is the face of the masonry at a height. */
export function* pioYard(e: Env, K: Kit, word: Word, foot: (a: number, y: number) => number): Generator<void, void> {
  const { b, tf, q } = e, { P, B, bar, two } = K, r = rng(1959);
  for (let i = 0; i < (q ? 5 : 3); i++) { coach(e, K, word, TRACK6, 31.4 - i * 21.8, `CC-33${52 - i * 7}`); yield; }
  loco(e, K, TRACK6, 51.2); yield; van(e, K, TRACK6, 65.4); yield;
  // crash barrier that closes the middle platform towards them
  for (const y of [1.02, 1.32]) { const x = -6.15, [A, Z] = tf.ra([-120, 74]), c = tf.d(x), Y = P(0, y, 0)[1], w = .09, pr: [number, number][] = [[c - .02, Y - w], [c - .06, Y - w * .5], [c - .02, Y], [c - .06, Y + w * .5], [c - .02, Y + w]]; for (const f of [0, 1]) b.sweep('metal', f ? [...pr].reverse() : pr, A, Z, { col: GALV, step: 40 }); } for (let a = -119; a < 74; a += q > 1 ? 2 : 4) B('paint', -6.17, -6.09, .68, 1.4, a - .05, a + .05, GALV);
  // buffer stops: white concrete frames with red and white squares
  for (const d of [-15.95, -12.05]) { const a = 66; for (const g of [-1, 1]) { B('conc', d + g * 1.05 - .16, d + g * 1.05 + .16, -.2, 1.12, a, a + .5, WHITE); two('conc', [d + g * 1.05, -.2, a + .4], [d + g * 1.05, -.2, a + 1.9], [d + g * 1.05, .1, a + 1.9], [d + g * 1.05, 1.1, a + .5], { col: rgb(0xcfcdc6) }); b.pipe('paint', [P(d + g * .87, .98, a - .32), P(d + g * .87, .98, a)], .2, { col: DARK, seg: q > 1 ? 14 : 8 }); } B('conc', d - 1.35, d + 1.35, .72, 1.18, a, a + .42, WHITE); B('conc', d - 1.4, d + 1.4, -.25, .02, a - .1, a + 2, rgb(0xcfcdc6)); for (let i = 0; i < 4; i++) { const x = i & 1, y = i >> 1; B('paint', d - .52 + x * .52, d + x * .52, .16 + y * .5, .66 + y * .5, a - .05, a - .01, (x + y) & 1 ? RED : WHITE, { lit: .2 }); } }
  yield;
  // cable trough between tracks 3 and 4, its lids a little uneven, and the plate for 20 m on a post
  { const x = -14.05, st = q > 1 ? .52 : 3.1; for (let a = -190; a < 64; a += st) { const k = .9 + r() * .16, o = q > 1 ? (r() - .5) * .015 : 0; B('conc', x - .27 + o, x + .27 + o, -.4, -.12 + (q > 1 ? r() * .012 : 0), a, a + st - .02, [LID[0] * k, LID[1] * k, LID[2] * k], { us: .5 }); }
    B('conc', x - .28, x + .28, -.1, .2, 27.7, 28.3, rgb(0xa49b8b)); bar([x, .1, 28], [x, 2.2, 28], .07, ALU); B('paint', x - .3, x + .3, .55, 1.25, 27.93, 27.96, rgb(0xb9bdbd)); for (const u of [-.14, .14]) b.pipe('paint', [P(x + u, 1.04, 27.93), P(x + u, 1.04, 27.915)], .1, { col: WHITE, lit: .4, seg: 14 }); if (q) word('A 20 m', (u, v) => P(x + u, .68 + v, 27.92), .13, 10, DARK); }
  yield;
  // foot of the wall beyond the siding: rough grass, cables, a pole with three speed boards
  { const g0 = 13, g1 = 84; for (let a = g0; a < g1; a += 7.1) { const z = Math.min(g1, a + 7.1), c = rgb(0x47592b), F = (d: number, y: number, x: number): P3 => P(d, y, x), Q: P3[] = [F(-28.3, -.42, a), F(-28.3, -.42, z), F(foot(z, 0) - .2, .12, z), F(foot(a, 0) - .2, .12, a)]; const uv: [number, number, number, number] = [0, 0, 4, 4]; if (tf.s > 0) b.quad('bal', Q[3], Q[0], Q[1], Q[2], { col: c, uv }); else b.quad('bal', Q[0], Q[3], Q[2], Q[1], { col: c, uv }); }
    const n = q > 1 ? 420 : q ? 170 : 50, t = blades; for (let i = 0; i < n; i++) { const a = g0 + (g1 - g0) * r(), w = foot(a, 0), k = r(), d = -28.6 + (w + 28.9) * (1 - k * k), s = .55 + r() * .75; b.add('pgrass', t[i % 3], tf.d(d), P(0, -.44 + .54 * (d + 28.3) / (w + 28.3), 0)[1], tf.a(a), { sc: [s * 1.3, s * (.6 + r() * .5), s * 1.3], ry: r() * 6.283, col: [.42 + r() * .16, .6 + r() * .2, .24] }); }
    const run = (y: number, o: number, w: number, col: RGB) => { for (let a = -60; a < 84; a += 24) bar([foot(a, y) + o, y, a], [foot(Math.min(84, a + 24), y) + o, y, Math.min(84, a + 24)], w, col); }; for (const y of [2.28, 2.38, 2.48, 2.58]) run(y, .24, .06, rgb(0x1c1c1e)); run(1.62, .2, .09, rgb(0x5a2a50)); run(1.48, .2, .07, rgb(0xb79b34));
    const d = -29.7, a = SIGNS, c = [.87, -.5]; B('conc', d - .8, d + .8, -.5, -.12, a - 1, a + 1, rgb(0xa39d90)); for (const x of [-.09, .09]) B('paint', d - .1, d + .1, -.15, 6.6, a + x - .025, a + x + .025, GALV); for (let y = .4; y < 6.4; y += .8) bar([d, y, a - .09], [d, y + .4, a + .09], .03, GALV);
    // the boards look towards the platform and the trains that leave
    for (const [i, s] of ['55', '60', '65'].entries()) { const y = 3.7 - i * .92, at = (u: number, v: number, o: number): P3 => [d + .16 + (.02 + o) * c[0] - u * c[1], y + v, a + (.02 + o) * c[1] + u * c[0]], dia = (R: number, o: number, col: RGB, lit?: number) => two('paint', at(-R, 0, o), at(0, -R, o), at(R, 0, o), at(0, R, o), { col, lit }); dia(.46, 0, DARK); dia(.38, .006, rgb(0xf1eee4), .3); word(s, (u, v) => { const p = at(u, v - .11, .014); return P(p[0], p[1], p[2]); }, .23, 12, DARK); }
  }
  yield;
  // lamps under the ridge of the nave, bright shops across the concourse
  for (let i = 0; i < 6; i++) { const a = 91.5 + i * 12.9; b.rbox('paint', tf.d(7.5), P(0, 0, 0)[1] + 17.2, tf.a(a), .9, .16, .4, { col: [1, 1, .97], lit: 2.8 }); bar([7.5, 17.3, a], [7.5, 18.6, a], .04, DARK); }
}
/** Tuft of three crossed blades of grass. */
const blades = [0, 1, 2].map(v => { const p: number[] = [], n: number[] = [], uv: number[] = [], c: number[] = [], i: number[] = []; for (let k = 0; k < 3; k++) { const a = k * 1.047 + v, x = Math.cos(a) * .42, z = Math.sin(a) * .42, u = ((v + k) % 4) / 4; p.push(-x, 0, -z, x, 0, z, x, .5, z, -x, .5, -z); for (let j = 0; j < 4; j++) { n.push(0, 1, 0); const s = j > 1 ? 1 : .6; c.push(s, s, s); } uv.push(u + .004, 0, u + .246, 0, u + .246, 1, u + .004, 1); i.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3); } return { p, n, uv, c, i }; });
