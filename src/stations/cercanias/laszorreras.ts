import { type P3, type RGB, rgb, rng } from './geo';
import { LU, U } from './signs';
import type { Env } from './furnish';
import { type Hole, type Word, area, nw, word } from './noroeste';
import { lattice, paving, roundClock, spray, steelFence } from './sanyago';

/*
 * Las Zorreras-Navalquejigo. Two side platforms in a long curve. The outlines of the open hall in rusted steel, the old brick station, the tall
 * concrete substation, the white house across the tracks and the length of the platforms (253 m) follow the open map; shapes, materials and
 * signs follow photographs, heights are estimated from them. Reference frame: C-8a towards El Escorial (a ahead, d right).
 */
const WORDS: Word[] = [['Salida / Exit', '#23282d', '#ffffff', '700 60px Arial, sans-serif'], ['1', '#c3202b', '#c3202b'], ['2', '#c3202b', '#c3202b'], ['Parking', '#1f56a8', '#ffffff'], ['LAS ZORRERAS', '#8c3a2a', '#f0e6d4', '700 60px Georgia, serif'], ['Subestación de tracción', '#d8d3c6', '#5d584e', '600 40px Arial, sans-serif'], ['Las Zorreras', '#c3202b', '#ffffff', '700 62px Arial, sans-serif']];
const RUST = rgb(0x6b3a2c), RUST2 = rgb(0x573026), WEATH = rgb(0x8d8068), OLIVE2 = rgb(0x5c5640), BRICK: RGB = [.74, .66, .6], TILE: RGB = [.93, .6, .42], TRIM = rgb(0xd8d0bf), CONC = rgb(0xd6d1c2), GRAN = rgb(0xaea99d), GALV = rgb(0xb4babc), DARK = rgb(0x24282b), WHITE = rgb(0xeeece6), GREEN = rgb(0x24402f), RED = rgb(0xc3202b), PAVE = rgb(0xaaa69c), LEAF = rgb(0x6c8a44), OLIVE = rgb(0x7f8a4c), PINE = rgb(0x425a36), TAR = rgb(0x86847f), GREY = rgb(0x8f979b);
const paint = (g: CanvasRenderingContext2D) => {
  for (const [i, t] of [[1, '1'], [2, '2']] as const) { const x = i * 512; g.fillStyle = '#c3202b'; g.fillRect(x, 0, 512, 96); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x + 256, 48, 200, 36, 0, 0, 7); g.fill(); g.fillStyle = '#c3202b'; g.save(); g.translate(x + 256, 51); g.scale(5.2, 1); g.font = '700 54px Arial, sans-serif'; g.fillText(t, 0, 0); g.restore(); }
  g.fillStyle = '#f2f2ee'; g.fillRect(0, 768, 640, 120); g.fillStyle = '#c3202b'; g.fillRect(0, 768, 640, 26); g.fillStyle = '#c3202b'; g.font = '700 30px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('Está prohibido cruzar las vías', 320, 826, 600); g.fillStyle = '#4a4e52'; g.font = '400 24px Arial, sans-serif'; g.fillText('Utilice los pasos habilitados', 320, 862, 600);
  g.fillStyle = '#23282d'; g.fillRect(0, 892, 640, 110); g.fillStyle = '#fff'; g.font = '700 46px Arial, sans-serif'; g.textAlign = 'left'; g.fillText('Salida', 24, 936); g.font = 'italic 400 34px Arial, sans-serif'; g.fillText('Exit', 24, 976); spray(g, 190, 896, 440, 100, 33, ['#cfd3d6', '#9aa0a5']);
  g.fillStyle = '#d0ccbf'; g.fillRect(660, 768, 700, 230); spray(g, 660, 840, 700, 150, 47, ['#4a5058', '#7a8086', '#53688a']);
};
export function* lasZorreras(e: Env): Generator<void, void> {
  const { b, tf, q } = e, r = rng(83), w = nw(e, WORDS, paint), { F, G, block, prism, front, sheet, cutq, edge, box, rbox, span, beam, pipe, quad, rail, plant, car, folk, sign, face, busy, lamp, poly } = w, P = .68;
  yield;
  const S = edge(3, 1), N = edge(-7, -1), D0 = -9.9; // outer edges of both platforms, front line of the buildings
  yield;
  const cl = (a: number) => Math.max(-84, Math.min(163, a));
  yield;
  paving(e, 'dashes'); for (const a of [-79.6, -36.6, 15.8, 60.4, 110.4, 158.4]) { busy(3, a - .5, a + .5, 2.8, 5); busy(-7, a - .5, a + .5, -8.5, -6.3); } // catenary masts
  yield;
  yield* b.sp.rigidly(tf.a(0), function* () {
    // ---- open hall: heavy flat roof, rusted panels, slats, square posts
    const H = P + 2.72, D1 = -16.8, A0 = -31, A1 = -11.4, top = H + .52; span('conc', [D1 - .4, D0 + .9], [H, top], [A0 - .5, A1 + 2.6], WEATH, { us: .4 }); span('conc', [D1 - .1, D0 + .55], [H - .03, H], [A0, A1 + 2.2], rgb(0x9f9788), { us: .5 });
    yield;
    const panel = (A: [number, number], B: [number, number], col: RGB, y0 = P - .1) => { const f = front(A, B); f.box('corr', 0, f.L, y0, H, -.09, .09, col, { us: .55 }); }, post = (d: number, a: number) => box('paint', d, P, a, .2, H - P, .2, RUST2);
    yield;
    panel([D0, A0 + 4.9], [D0, A0], OLIVE2); span('conc', [D0 - .55, D0 + .1], [P - .3, H], [A0 + 4.9, A0 + 5.55], WEATH, { us: .5 }); panel([D0 - .3, A0 + 9.3], [D0 - .3, A0 + 5.55], RUST); panel([D0 - .3, A1], [D0 - .3, A1 - 3], RUST); panel([D1, A0], [D1, A1], RUST2, -1); panel([D0, A0], [D1, A0], OLIVE2, -1); panel([D1, A1], [D0 - .3, A1], RUST);
    yield;
    for (const a of [-20.6, -17.4]) post(D0 - .3, a); for (const a of [-20.6, -17.4]) post(-13.6, a); if (q) for (let a = -21.4; a < -14.7; a += F ? .3 : .6) box('paint', -13.6, P + .05, a, .1, H - P - .1, .045, RUST2);
    yield;
    for (const a of [-20, -16]) box('paint', -11.8, H - .1, a, .16, .07, 1.4, [1, 1, .95], { lit: 2.2 }); { rbox('paint', -12.8, P, -14.2, .75, 1.8, .98, rgb(0x9da5aa), .02); face('sign', 'S', -12.42, P + .98, -14.2, .92, 1.62, { uv: U.tick, lit: 1 }); rbox('paint', -11.2, P, -19, .42, .95, .42, RED, .03); w.bench(-13, P, -18.9, Math.PI / 2, 'granite'); }
    yield;
    sign(['S', D0 - .16, H - .42, A0 + 7.4, 2.4, .45], word(6), .7); { const y = H - .4; for (const s of ['E', 'W'] as const) face('sign', s, D0 + .4, y, A1 + 1.4 + (s === 'E' ? .06 : -.06), 1.7, .385, { uv: U.exit, lit: .8 }); box('paint', D0 + .4, y - .2, A1 + 1.4, 1.74, .42, .1, DARK); }
    yield;
    { const A = tf.ra([A0 - .5, A1 + 2.7]), D = tf.rd([D1 - .4, D0 - .1]); e.solid.push({ a0: A[0], a1: A[1], d0: D[0], d1: D[1], at: tf.a(0) }); }
    // ---- the old station: dark brick under orange tiles, two gables towards the tracks
    yield;
    { const y1 = P + 2.75, X = block([-10.2, -7.9], [-10.2, 9.7], 7.1, y1, { k: 'gable', rise: 2.7, over: .2, col: TILE, wall: ['brick', BRICK, .5], trim: TRIM }), f = X.S, L = f.L;
      const gab = (u: number, wd: number, hg: number) => { const a = u - 7.9, d = -9.35, y = y1 + .06, h2 = wd / 2; poly('brick', [[d, y, a - h2], [d, y, a + h2], [d, y + hg, a]], BRICK, .5); for (const s of [-1, 1]) { const E: P3 = [d + .3, y - .1, a + s * (h2 + .3)], T: P3 = [d + .3, y + hg + .16, a], T2: P3 = [-13.7, y + hg + .16, a], E2: P3 = [-10.3, y - .1, a + s * (h2 + .3)]; poly('roof', s < 0 ? [E, T, T2, E2].reverse() : [E, T, T2, E2], TILE, 1 / 1.6); beam('paint', E, T, .07, .24, TRIM); } };
      f.wall('brick', -1.2, y1, BRICK, .5, [{ u: 2.4, w: 1, y0: P + .9, y1: P + 2.3, n: 2, bl: 1 }, { u: 6.2, w: 1.2, y0: P + .04, y1: P + 2.35, k: 'door', n: 2 }, { u: 9.6, w: 1, y0: P + .9, y1: P + 2.3, n: 2 }], { frame: WHITE, sill: TRIM });
      { const g = front([-9.35, 4.4], [-9.35, 9.7]); g.wall('brick', -1.2, y1 + .06, BRICK, .5, [{ u: 1.5, w: 1.1, y0: P + .85, y1: P + 2.3, n: 2, bl: .6 }, { u: 3.8, w: 1.1, y0: P + .85, y1: P + 2.3, n: 2 }], { frame: WHITE, sill: TRIM }); for (const [A, B2] of [[[-10.3, 4.4], [-9.35, 4.4]], [[-9.35, 9.7], [-10.3, 9.7]]] as [[number, number], [number, number]][]) w.wall('brick', A, B2, -1.2, y1, BRICK, .5); g.sign(word(4), 2.65, y1 - .02, 2.5, .47, .04, .5); }
      gab(14.95, 5.3, 2.3); gab(6.2, 3.4, 1.5); for (const s of [X.E, X.W, X.N]) s.wall('brick', -1.2, y1, BRICK, .5, s === X.N ? [3, 7, 11, 15].map(u => ({ u, w: 1.1, y0: P + .8, y1: P + 2.3, n: 2, bl: .3 }) as Hole) : [{ u: 3.5, w: 1, y0: P + .9, y1: P + 2.3, n: 2 }], { frame: WHITE, sill: TRIM }); f.box('stone', 0, L - 5.4, -1.2, P + .5, -.02, .07, GRAN, { us: .4, skip: 'f' });
      box('brick', -13.7, y1 + 2, 1.4, .7, 2, .8, BRICK, { us: .5 }); rbox('paint', -13.7, y1 + 4, 1.4, .86, .12, .96, TRIM, .02); if (q) { plant('bush', -9.6, P - .1, -8.9, LEAF, [1.5, 3, 1.5]); plant('hedge', -9.7, P - .1, -7.2, LEAF, [1.2, 2.4, 1.2]); }
      const A = tf.ra([-8, 9.8]), D = tf.rd([-17.4, -9.3]); e.solid.push({ a0: A[0], a1: A[1], d0: D[0], d1: D[1], at: tf.a(0) }); }
    // ---- substation: tall pale concrete box in bays on a stone base
    yield;
    { const Q: [number, number][] = [[-10.4, 41.5], [-32.9, 42.5], [-33.6, 27.3], [-15.8, 26.5], [-15.6, 29.7], [-11, 29.5]], y1 = 7.9, fs = prism(Q, y1, .55, CONC); fs.forEach((f, i) => { const n = Math.max(1, Math.round(f.L / 3.9)), H: Hole[] = f.L > 6 ? Array.from({ length: n }, (_, k) => ({ u: f.L * (k + .5) / n, w: 1.3, y0: 4.6, y1: 6.3, n: 2, k: 'win', bl: (k + i) % 3 ? 0 : .5 }) as Hole) : []; f.wall('conc', -1.6, y1, CONC, .3, H, { frame: GREY, sill: TRIM, dep: .22 }); f.box('stone', 0, f.L, -1.6, 1.9, -.02, .1, GRAN, { us: .4 }); for (let k = 0; k <= n; k++) { const u = Math.min(f.L - .2, Math.max(.2, f.L * k / n)); f.box('conc', u - .2, u + .2, 1.9, y1, -.02, .14, CONC, { us: .3 }); } f.band(3.7, .22, .16, CONC); f.band(y1 - .5, .16, .2, CONC); });
      const f = fs[5]; f.sign(area(660, 768, 700, 230), 5.4, 2.1, 4.4, 1.45, .012, .05); f.sign(word(5), 9.4, 2.7, 2.2, .41, .02, .3); if (q) for (const u of [1.6, 4.6, 7.6]) { f.box('paint', u - .05, u + .05, 6.9, 7, 0, .9, DARK); f.box('paint', u - .08, u + .08, 6.55, 6.9, .7, .86, rgb(0x6a4030), { r: .03 }); } const A = tf.ra([26.4, 42.6]), D = tf.rd([-33.7, -10.3]); e.solid.push({ a0: A[0], a1: A[1], d0: D[0], d1: D[1], at: tf.a(0) });
      // open-air part: bays of insulators behind a fence
      if (q) for (const a of [48, 55, 62]) { for (const d of [-14, -20]) lattice(w, d, a, G(d, a) - .2, 7.5, .4, GALV); beam('paint', [-14, G(-14, a) + 7.2, a], [-20, G(-20, a) + 7.2, a], .3, .3, GALV); for (const d of [-15.5, -17, -18.5]) pipe([[d, G(-17, a) + 7.1, a], [d, G(-17, a) + 5.8, a]], .09, rgb(0x6a4030), 8); } if (q) steelFence(w, 44, 68, -11.6, a => G(-11.6, a) - .05, 2, GREEN); }
    // ---- paving, fences, forecourt
    yield;
    sheet('wsl', -34, 26, () => D0 - .1, a => N(a) + .2, () => P - .012, PAVE, .8); sheet('wsl', -26, 0, a => (a < A1 + 2.5 ? D1 - 3.6 : -23), () => (D1 + .2), () => P - .03, PAVE, .8); sheet('wsl', -11.5, -8, () => D1, () => D0, () => P - .02, PAVE, .8); cutq(-31, 9, () => -18.5, () => D0);
    yield;
    for (const [z, y] of [[-85, -34.5], [-8.6, -8], [9.9, 26], [43, 164]] as const) { const n = Math.max(1, Math.round((y - z) / 3)); for (let i = 0; i < n; i++) { const a = z + (y - z) * i / n, k = z + (y - z) * (i + 1) / n; w.wall('conc', [N(cl(a)) - .02, a], [N(cl(k)) - .02, k], -1.1, P, GRAN, .4); } }
    yield;
    { const y = (d: number, a: number) => G(d, a) + .02; sheet('wtar', -84, -34, a => -33 + (a + 84) * .06, a => -14 + (a + 84) * .05, y, TAR, .17); cutq(-83.6, -34.4, a => -32.6 + (a + 84) * .06, a => -14.4 + (a + 84) * .05); for (let i = 0; i < 17; i++) for (const s of [0, 1]) { const a = -81 + i * 2.65, d = (s ? -16.8 : -29.6) + (a + 84) * .055; quad('wmk', [d - 2.3, y(d - 2.3, a) + .012, a - .05], [d + 2.3, y(d + 2.3, a) + .012, a - .05], [d + 2.3, y(d + 2.3, a) + .012, a + .05], [d - 2.3, y(d - 2.3, a) + .012, a + .05], { col: WHITE }); if (r() < (q ? .6 : .3)) car(d, y(d, a + 1.3) - .03, a + 1.3, s ? -Math.PI / 2 : Math.PI / 2, (i * 5 + s * 3) % 11, 1 + (i % 3) * .04, i % (F ? 4 : 8) ? 0 : q); } for (const a of [-74, -46]) lamp(-23, y(-23, a), a, 7, [0, Math.PI], GREY); }
    // ---- signs: name boards before the fence, track numbers, clocks
    yield;
    const board = (d: number, a: number, to: 'S' | 'N', uv: ReturnType<typeof area>, W: number, h: number, m: 'sign' | 'wsg', back: RGB) => { const s = to === 'S' ? 1 : -1; for (const z of [-W / 2 + .05, W / 2 - .05]) box('paint', d, P, a + z, .07, 2.15, .07, GALV); box('paint', d, P + 1.5, a, .05, h + .04, W + .02, back); face(m, to, d + s * .031, P + 1.52 + h / 2, a, W, h, { uv, lit: .65 }); };
    yield;
    for (const a of [-62, 18, 70, 120]) board(N(cl(a)) + .4, a, 'S', word(6), 2.3, .43, 'wsg', RED); for (const a of [-70, -25, 14, 58, 110, 150]) board(S(cl(a)) - .4, a, 'N', word(6), 2.3, .43, 'wsg', RED); for (const [a, s] of [[19, 1], [62.4, 1], [73.6, -1], [-29, 1]] as const) { const right = s > 0; board((right ? S(a) - .4 : N(a) + .4), a, right ? 'N' : 'S', area(0, 768, 640, 120), 2.4, .45, 'wsg', WHITE); } for (const [a, s] of [[23, 1], [77.4, -1]] as const) board(s > 0 ? S(a) - .4 : N(a) + .4, a, s > 0 ? 'N' : 'S', area(0, 892, 640, 110), 2.4, .42, 'wsg', DARK);
    yield;
    for (const [d, k] of [[S(12) - .75, 1], [N(12) + .75, 2]] as const) for (const a of k === 1 ? [10, 96] : [12.5, 96]) { box('paint', d, P, a, .08, 2.75, .08, GREY); box('paint', d, P + 2.15, a, .5, .5, .06, RED); for (const s of ['E', 'W'] as const) face('wsg', s, d, P + 2.4, a + (s === 'E' ? .035 : -.035), .5, .5, { uv: word(k), lit: .7 }); }
    yield;
    for (const [d, a] of [[S(28) - .8, 28], [N(33) + .8, 33]] as const) { box('paint', d, P, a, .1, 3.4, .1, GREY); roundClock(w, d + (d > 0 ? -.52 : .52), P + 2.95, a, .4, GREY); beam('paint', [d, P + 2.95, a], [d + (d > 0 ? -.12 : .12), P + 2.95, a], .06, .06, GREY); }
    yield;
    for (const [d, a, k] of [[S(-4) - .9, -4, 0], [N(-5.4) + .5, -5.4, 1]] as const) { const g = d > 0 ? -.3 : .3; box('paint', d, P, a, .12, 3, .12, DARK); rbox('paint', d + g, P + 2.15, a, 1.6, .86, .2, DARK, .03); for (const s of ['E', 'W'] as const) face('led', s, d + g, P + 2.58, a + (s === 'E' ? .105 : -.105), 1.42, .78, { uv: LU.board[k], lit: 1.3 }); }
    // ---- across the tracks: white house with a tiled roof, cedar, telephone mast
    yield;
    { const y0 = G(23, 34) - .6, X = block([19.4, 44], [19.4, 24.6], 9.6, 5.6, { k: 'gable', rise: 2.4, over: .55, col: TILE, wall: ['plaster', WHITE, .33], trim: TRIM }); for (const f of [X.S, X.E, X.N, X.W]) { const n = Math.max(2, Math.round(f.L / 4)), H: Hole[] = []; for (let i = 0; i < n; i++) for (const y of [y0 + 1.6, y0 + 4.4]) if (y + 1.4 < 5.4) H.push({ u: f.L * (i + .5) / n, w: 1, y0: y, y1: y + 1.3, n: 2, bl: r() < .5 ? r() : 0 }); f.wall('plaster', y0, 5.6, WHITE, .33, H, { frame: rgb(0x6d4a34), sill: TRIM }); } const Z = block([18.2, 31.5], [18.2, 25.5], 1.4, 3.2, { k: 'flat', cap: .1 }); for (const f of [Z.S, Z.E, Z.W]) f.wall('brick', y0, 3.2, BRICK, .5); box('brick', 24, 7, 30, .7, 1.8, .9, BRICK, { us: .5 });
      for (const [d, a, s] of [[13, 47.5, 1.5], [15.5, 21, 1.1]] as const) { const y = G(d, a); box('paint', d, y - .3, a, .5 * s, 9 * s, .5 * s, rgb(0x5a4a3c)); for (let k = 0; k < 6; k++) for (let j = 0; j < (F ? 4 : 2); j++) { const t = j * 1.7 + k, R = (3.4 - k * .5) * s * .6; plant('hedge', d + Math.cos(t) * R, y + (1.8 + k * 1.35) * s, a + Math.sin(t) * R, PINE, [2.3 * s, 1.2 * s, 2.3 * s], t); } } lattice(w, 18.5, -22, G(18.5, -22) - .3, 26, 1.5, rgb(0xc3c7c6), .6, 1.5); for (const [x, z, y] of [[-.7, 0, 23], [.6, .5, 23], [.1, -.7, 24.4]]) rbox('paint', 18.5 + x, G(18.5, -22) + y, -22 + z, .28, 1.9, .2, WHITE, .03); }
    // ---- trees behind both fences
    yield;
    const n = q > 1 ? 56 : q ? 34 : 14; for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, a = -86 + r() * 250, d = s > 0 ? S(cl(a)) + 2.4 + r() * 6 : N(cl(a)) - 3 - r() * 5; if (s < 0 && a < 70 || s > 0 && a > 20 && a < 48) continue; plant(r() < .6 ? 'tree' : 'bush', d, G(d, a) - .12, a, [PINE, OLIVE, LEAF][i % 3], .6 + r() * .55); }
    yield;
    for (const [d, a, s] of [[-20, -12, 1.1], [-21, 14, 1.2], [-11.5, 20, .9], [-12.4, -37, 1]] as const) plant('tree', d, G(d, a) - .1, a, OLIVE, s);
    yield;
    if (q) { folk(-12, P + .01, -17.8, .4); folk(D0 + 1, P + .01, -13, 1.7, [D0 + 1.1, 4]); folk(-14.6, P + .01, -19.5, 2.6); } void busy; void rail; void span;
  });
}
