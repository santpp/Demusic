import { type P3, type RGB, rgb, rng } from './geo';
import { C, K, lift } from './kit';
import { LU, U } from './signs';
import type { Env } from './furnish';
import { type Front, type Hole, type Word, nw, word } from './noroeste';
import { lampT, rodT } from './west';
import { layout } from './platforms';

/*
 * Villalba de Guadarrama, after photographs from the square and from the platforms: a flat concrete roof with a deep rendered edge on tall round
 * columns, ochre and cream walls behind them with red grids of glass, curved bays, red boards on the roof edge, a covered bridge with a flat
 * roof and a dark tower with the round signs on the middle platform, an open stair along the track side. The outline towards the square, the
 * bridge, the south pavilion and the bus loop follow the open map; the corner beside the platforms follows the photographs, which show the roof
 * reaching past the bridge there. Heights are scaled from the photographs; the back of the hall and the south side are estimated.
 * Reference frame: C-10 towards Madrid (a ahead, d to the right is south).
 */
const WORDS: Word[] = [
  ['Villalba de Guadarrama', '#e9ebea', '#23292e', '700 40px Arial, sans-serif'], ['Autobuses', '#1f56a8', '#ffffff'], ['CAFETERÍA', '#3a4146', '#f2efe6'], ['Prensa', '#e6b422', '#23201a'], ['Farmacia', '#ffffff', '#0b8a4a'], ['PANADERÍA', '#7b4a22', '#fff3da'], ['Salida · Calle Real', '#1d2226', '#ffffff', '700 46px Arial, sans-serif'], ['TAXI', '#1f56a8', '#ffffff', '800 70px Arial, sans-serif'], ['Villalba', '#c4161c', '#ffffff', '700 74px Arial, sans-serif'], ['P', '#1f56a8', '#ffffff', '800 84px Arial, sans-serif'], ['adif', '#eae2cc', '#555a5c', '700 84px Arial, sans-serif'], ['CORREOS', '#f2c500', '#1d3f8a', '800 60px Arial, sans-serif'],
];
const RED = rgb(0xb0161d), OCHRE = rgb(0xe8c78f), CREAM = rgb(0xece4d0), BEIGE = rgb(0xe0cfb4), STEEL = rgb(0x5a6268), PALE = rgb(0xd6d8d5), CONC = rgb(0xcfcbc1), DARK = rgb(0x24282b), WHITE = rgb(0xeceeec), GREY = rgb(0x9aa1a4), PAVE = rgb(0xcbc3b5), ROOF = rgb(0x9fb0b8), LEAF = rgb(0x74914a), OLIVE = rgb(0x8c9150), GRAN = rgb(0xb9b4aa);
const line = (T: [number, number][], x: number) => { if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x < T[i][0]) { const [a, p] = T[i - 1], [z, s] = T[i]; return p + (s - p) * (x - a) / (z - a); } return T[T.length - 1][1]; };

export function* villalba(e: Env): Generator<void, void> {
  const { b, tf, q } = e, r = rng(12), w = nw(e, WORDS), { F, front, prism, poly, sheet, cutf, edge, busy, glaze, flight, G, beam, pipe, box, rbox, span, add, plant, rail, folk, lamp, totem, bench, busStop, pit, block, shop, table } = w, P = .68, Y = 6.45, TOP = 9.15, SB = 8.75, ST = 10.05, W0 = -60.4, W1 = -51.4, N = -24.55, S = 23.4, nEdge = edge(-18, -1);
  yield;
  const mid = (i: number, F0 = .09): [number, number, number, number] => { const [a, c, z, k] = word(i), m = (a + z) / 2, h = (z - a) * F0; return [m - h, c, m + h, k]; };
  /** The little train of the station boards, drawn with flat pieces. */
  yield;
  const icon = (f: Front, u: number, y: number, h: number, o: number, c: RGB, g2: RGB) => { const k = h, bx = (x0: number, x1: number, y0: number, y1: number, m: RGB, z = 0) => f.quad('paint', u + x0 * k, u + x1 * k, y + y0 * k, y + y1 * k, o + z, { col: m, lit: .4 }); bx(-.3, .3, .22, .9, c); bx(-.2, .2, .9, .98, c); bx(-.22, .22, .5, .74, g2, .004); bx(-.13, .13, .79, .84, g2, .004); bx(-.22, -.12, .3, .39, g2, .004); bx(.12, .22, .3, .39, g2, .004); for (const s of [-1, 1]) poly('paint', (s > 0 ? [[.12, .22], [.32, 0], [.42, 0], [.24, .22]] : [[-.24, .22], [-.42, 0], [-.32, 0], [-.12, .22]]).map(([x, z]) => f.at(u + x * k, y + z * k, o)), c); };
  // the middle platform runs on at its north end into the narrowing space between two tracks, long enough for a double train
  yield;
  { const S0 = e.c.station.s, k = e.c.station.plats.find(p => Math.abs((p[2] + p[3]) / 2 - tf.d(-18)) < 3 && p[1] - p[0] > 340); if (k) { const old = e.plats.filter(p => Math.abs(p.mid((p.a0 + p.a1) / 2) - tf.d(-16.5)) < 4); for (const p of old) e.plats.splice(e.plats.indexOf(p), 1); e.plats.push(...layout([[k[0] - S0, k[1] - S0, k[2], k[3]]], e.tr, P, a => b.sp.bend(a), true)); } }
  yield;
  yield* b.sp.rigidly(tf.a(0), function* () {
    const ref = (a: number) => e.tr(tf.a(a)).map(t => tf.s * (t - tf.d(0))); const bay = -8; // the sixth track ends short of the hall
    // ---- bridge: deck, steel sides, vaulted roof
    yield;
    const M = (N + S) / 2, L = S - N, A = (W0 + W1) / 2, B = W1 - W0; span('conc', [N, S], [Y - .4, Y - .03], [W0 + .1, W1 - .1], CONC, { us: .25 }); sheet('wsl', W0, W1, () => N, () => S, () => Y, rgb(0xbdb9b0), .8, 9, 12);
    yield;
    for (const [f, side] of [[front([N, W0], [S, W0]), -1], [front([S, W1], [N, W1]), 1]] as [Front, number][]) { const gaps = side > 0 ? [[-20.35, -16.05], [-7.2, -2.9], [7, 11.3]] : [], U = (d: number) => (side > 0 ? S - d : d - N); f.box('paint', 0, f.L, Y - .42, Y + .12, -.1, .06, rgb(0x3b4145), { r: .02 }); f.box('paint', 0, f.L, TOP - .35, TOP, -.14, .14, STEEL, { r: .02 });
      let u = 0; for (const [d0, d1] of [...gaps].reverse().concat([[NaN, NaN]])) { const z = Number.isNaN(d0) ? f.L : U(d1); f.box('panel', u, z, Y + .1, Y + .95, -.05, .05, PALE, { us: .42 }); glaze(f, u, z, Y + .95, TOP - .35, { pitch: 2.3, rails: [Y + 2.35], room: null, col: STEEL }); u = U(d0); }
      { const n = 8; for (let i = 0; i <= n; i++) { const x = f.L * i / n; f.box('paint', Math.max(0, x - .1), Math.min(f.L, x + .1), Y - .3, TOP, .04, .2, WHITE, { r: .02 }); if (i < n) { const z = f.L * (i + 1) / n, p = f.at(x, i % 2 ? TOP - .2 : Y, .13), s = f.at(z, i % 2 ? Y : TOP - .2, .13); pipe([p, s], .07, WHITE, 10); } } } }
    yield;
    span('panel', [N, S], [TOP, TOP + .1], [W0 - .3, W1 + .3], rgb(0x4a4f52), { us: .4 }); span('paint', [N, S], [TOP + .1, TOP + .5], [W0 - .5, W1 + .5], rgb(0xa9adac)); for (const a of [W0 - .53, W1 + .53]) span('paint', [N, S], [TOP + .42, TOP + .56], [a - .04, a + .04], RED);
    yield;
    if (q) for (let d = N + 2; d < S; d += 4.6) { box('paint', d + 2.2, TOP - .1, A, 1.5, .08, .2, [1, 1, .97], { lit: 2.5 }); }
    // signs on both sides of the bridge, read from the trains
    yield;
    for (const [d, f, k] of [[.2, 'W', W0 - .24], [-9.8, 'W', W0 - .24], [-11.8, 'E', W1 + .24], [1.6, 'E', W1 + .24]] as const) { rbox('paint', d, Y + .12, k, 4.5, .8, .12, rgb(0x20282d), .02); w.face('sign', f, d, Y + .52, k + (f === 'E' ? .068 : -.068), 4.3, .63, { uv: U.name, lit: .85 }); }
    // piers: pairs on the platforms, between the sidings, and under the south end
    yield;
    for (const d of [-18, -4.85, 9.1, 16.1]) for (const a of [W0 + .9, W1 - .9]) { const y0 = d > 12 || Math.abs(d) > 21.8 ? -1.2 : P - .05; const k = d > 12 ? .5 : 1; add('conc', rodT, d, y0, a, { sc: [.36 * k, Y - .4 - y0, .36 * k], col: CONC }); rbox('conc', d, Y - .8, a, 1.5 * k, .4, 1, CONC, .03); if (d < 12) busy(d, a - .6, a + .6, d - .6, d + .6); }
    // ---- covered ways down, each with stair and escalator, and lifts on the other side
    yield;
    for (const [d0, d1, st, es, m] of [[-20.35, -16.05, -19.1, -16.95, -18.2], [-7.2, -2.9, -5.95, -3.8, -4.85], [7, 11.3, 8.25, 10.4, 9.1]] as const) { const k = flight(d0, d1, W1, 1, P, Y, { stair: [st, 2.1], esc: es, col: RED, roof: ROOF }); busy(m, W1 - 1, k.end + .4, d0 - .2, d1 + .2); lift(b, tf.d(m), tf.a(W0 - 1.35), P, TOP - .2, w.DIR.E as 'F' | 'B', STEEL, 2, 2.2); if (m === -4.85) { const T = prism([[-3.35, -63.1], [-3.35, W0 + .02], [-6.35, W0 + .02], [-6.35, -63.1]], 13.1, .1, DARK); T.forEach((f, i) => { const u0 = 0, L = f.L; if (i !== 1) f.wall('conc', P + 3.2, 11, rgb(0xc4bfb2), .3, []); f.box('paint', u0, L, 11, 13.1, -.2, .05, DARK); if (i === 1) f.wall('conc', TOP + .5, 11, rgb(0xc4bfb2), .3); if (i === 3 || i === 1) { f.sign(U.mark, L / 2 - .74, 11.4, 1.3, 1.3, .056, 1, 'sign'); f.box('paint', L / 2 + .1, L / 2 + 1.38, 11.4, 12.7, .05, .06, RED); icon(f, L / 2 + .74, 11.5, 1.1, .07, WHITE, RED); } else { f.sign(U.mark, L / 2, 11.35, 1.4, 1.4, .056, 1, 'sign'); } }); } busy(m, W0 - 2.8, W0, m - 1.3, m + 1.3); add('paint', K.bin, m, P, k.end + 2, {}); }
    yield;
    for (const [m, a0, a1] of [[-4.85, W0, W1 + 11.6], [9.1, W0, W1 + 11.6], [-18, W0, W1 + 11.6]] as const) { const p = w.plat(m), x = tf.ra([a0, a1]); e.covers.push({ p, a0: x[0] + .5, a1: tf.s > 0 ? tf.a(W1) : x[1], y: 5.2 }); }

    // ---- hall north of the tracks: the roof slab on its columns
    yield;
    const g = -.74, cE: [number, number] = [N, -42.2], SL: [number, number][] = [[N, -75.5], cE, [-53.8, -56.7], [-53.7, -57.9], [-52.8, -59.5]];
    yield;
    { const X = prism(SL, ST, .05, BEIGE); X.forEach(f => { f.wall('plaster', SB, ST, BEIGE, .33); f.box('conc', -.02, f.L + .02, ST - .02, ST + .07, -.3, .04, CONC, { us: .3 }); }); poly('conc', SL.map(([d, a]) => [d, SB, a] as P3).reverse(), rgb(0xb9b6ae), .25);
      for (const [C1, y1] of [[[[-30, -68.6], [-30, -51.5], [-39.5, -55], [-41.5, -62.2]], 11.7], [[[-27.5, -57], [-27.5, -47.5], [-36, -51.2], [-36, -58]], 11.2]] as [[number, number][], number][]) prism(C1, y1, .3, CONC).forEach(f => f.wall('plaster', ST - .05, y1, BEIGE, .33)); }
    yield;
    const f = front([-52.8, -59.5], [N, -75.5]), fe = front(cE, [-53.8, -56.7]), col = (d: number, a: number) => { add('paint', rodT, d, -1.3, a, { sc: [.31, SB + 1.3, .31], col: rgb(0xb3b3ad) }); if (q) for (const y of [2.6, 5.7]) add('paint', rodT, d, y, a, { sc: [.314, .05, .314], col: rgb(0x9b9b95) }); if (q) add('paint', rodT, d, g - .1, a, { sc: [.318, 1.5, .318], col: rgb(0xb4bbc0) }); };
    yield;
    for (let k = 0; k < 7; k++) { const p = f.at(.8 + (f.L - 1.6) * k / 6, 0, -.45); col(p[0], p[2]); } for (let k = 0; k < 6; k++) { const p = fe.at(1 + (fe.L - 2.2) * k / 5, 0, -.5); col(p[0], p[2]); } for (const a of [-70.2, -64.9, -47.6]) col(N - .45, a);
    // walls: ochre with fine joints, cream lower down in the bays, red grids of glass
    yield;
    const joints = (F1: Front, u0: number, u1: number, y0: number, y1: number) => { if (q > 1) for (let y = Math.ceil(y0 / 1.15) * 1.15; y < y1 - .1; y += 1.15) F1.box('paint', u0, u1, y - .012, y + .012, -.02, .006, rgb(0xb9a37c)); };
    yield;
    const solid = (F1: Front, u0: number, u1: number, y0: number, y1: number, c: RGB, H: Hole[] = []) => { F1.wall('plaster', y0, y1, c, .33, H, { u0, u1, frame: RED, sill: RED }); if (!H.length) joints(F1, u0, u1, y0, y1); };
    yield;
    const grid = (F1: Front, u0: number, u1: number, y0: number, y1: number, room: number) => { const n = Math.max(1, Math.round((y1 - y0) / 1.12)); glaze(F1, u0, u1, y0, y1, { pitch: 1.12, rails: Array.from({ length: n - 1 }, (_, k) => y0 + (y1 - y0) * (k + 1) / n), room, col: RED }); };
    yield;
    const shopfront = (F1: Front, u0: number, u1: number, y0 = g) => { solid(F1, u0, u1, y0 - .6, y0 + .3, rgb(0x8d8f8e)); glaze(F1, u0, u1, y0 + .3, y0 + 2.6, { pitch: 1.5, rails: [y0 + 1.9], room: y0, col: RED }); F1.box('paint', u0, u1, y0 + 2.6, y0 + 3.02, -.1, .1, RED, { r: .02 }); };
    yield;
    { const at = (s: number, o: number): [number, number] => { const p = f.at(4.8 + s, 0, -4.4 + o); return [p[0], p[2]]; }, SGN = 5.1;
      const bay: [number, number][] = [[0, -.4], [.25, .9], [1.1, 1.9], [2.3, 2.45], [3.6, 2.5], [6.2, 0]]; for (let i = 0; i + 1 < bay.length; i++) { const x = front(at(...bay[i]), at(...bay[i + 1])); shopfront(x, 0, x.L); solid(x, 0, x.L, g + 3.02, SGN, CREAM); grid(x, 0, x.L, SGN, SB, 4.4); x.box('paint', 0, x.L, SGN - .1, SGN + .08, -.05, .1, RED);
        if (i === 4) { const m = x.L * .56; poly('paint', [x.at(m - .42, 3.72, .035), x.at(m + .02, 3.95, .035), x.at(m + .02, 4.85, .035)], rgb(0x2c9d5a)); poly('paint', [x.at(m + .02, 3.95, .035), x.at(m + .46, 3.72, .035), x.at(m + .02, 4.85, .035)], rgb(0x14703a)); x.sign(word(10), m, 3.02, 2.6, .52, .012, .25); } }
      const pts: [number, number][] = [[6.2, 0], [16.1, 0], [17.7, -1.3], [22.4, -.1], [24.5, 0]], [A, B, Cc, D] = [0, 1, 2, 3].map(i => front(at(...pts[i]), at(...pts[i + 1])));
      grid(A, 0, 4.3, g + 3.05, SB, g); shopfront(A, 0, 3.1); solid(A, 4.3, 5.4, g - .6, SB, OCHRE); grid(A, 5.4, 9.3, 2.1, SB, g); solid(A, 5.4, 9.3, g - .6, 2.06, OCHRE); solid(A, 9.3, A.L, g - .6, SB, OCHRE);
      // red porch with the open doors, plaque, clock box, machines, advertisement
      { const u0 = 2.7, u1 = 5.5, y1 = g + 3.05; for (const u of [u0, u0 + .62, u1 - .3]) A.box('paint', u, u + .22, g, y1, 0, 1.5, RED, { r: .02 }); A.box('paint', u0, u1, y1 - .34, y1, 0, 1.5, RED, { r: .02 }); A.box('paint', u0, u1, y1 - .95, y1 - .8, 1.36, 1.5, RED); A.quad('glass', u0 + .2, u1 - .2, y1 - .8, y1 - .34, 1.43, { col: C.glass }); A.quad('glass', u0 + .2, u0 + .62, g, y1 - .95, 1.43, { col: C.glass }); A.quad('paint', u0 + .84, u1 - .3, g, y1 - .9, .02, { col: [.05, .045, .045] }); A.box('paint', u0 + .84, u1 - .3, y1 - 1, y1 - .94, .6, .75, [1, .97, .9], { lit: 2 }); }
      A.box('paint', 4.62, 5.12, 3.02, 3.3, 0, .16, WHITE, { r: .02 }); A.box('paint', 4.6, 5.14, 2.5, 2.92, 0, .05, rgb(0xcfc6b4)); A.box('paint', 6, 7.5, g, g + 2.1, 0, .12, DARK, { r: .02 }); A.quad('ads', 6.08, 7.42, g + .1, g + 2.02, .126, { uv: [.003, .003, .122, .247], lit: .9 }); for (const [u, c] of [[8, rgb(0x7a1a1e)], [8.95, rgb(0x2a64a8)]] as const) { A.box('paint', u, u + .82, g, g + 1.86, 0, .75, c, { r: .03 }); A.quad('paint', u + .08, u + .56, g + .7, g + 1.7, .756, { col: [.6, .68, .72], lit: .7 }); }
      for (const [x, u0, u1] of [[B, 0, B.L], [Cc, 0, Cc.L]] as const) { solid(x, u0, u1, x === B ? g - .6 : g + 3.02, 4.75, OCHRE); grid(x, u0, u1, 4.75, SB, 4.4); x.box('paint', u0, u1, 4.66, 4.84, -.05, .1, RED); } shopfront(Cc, .9, Cc.L); solid(Cc, 0, .9, g - .6, g + 3.02, OCHRE); B.box('paint', .5, 1.7, 1.1, 2.5, 0, .1, RED); if (q) for (let y = 1.2; y < 2.45; y += .16) B.box('paint', .56, 1.64, y, y + .05, .09, .14, rgb(0x7d1015)); solid(D, 0, D.L, g - .6, SB, OCHRE); D.box('plaster', 0, D.L, g - .1, g + 2.6, -.01, .02, rgb(0xb4bbc0), { us: .33 });
      // boards on the roof edge
      const board = (u0: number, u1: number, up = 0) => f.box('paint', u0, u1, SB - .12 + up, ST + .08 + up, -.05, .16, RED, { r: .03 }); board(4.3, 7.9, .12); { const y = SB + .26; f.sign(mid(9), 5.4, y, .92, .92, .166, .95); f.box('paint', 6.1, 6.46, y + .41, y + .51, .16, .17, WHITE); f.box('paint', 6.23, 6.33, y + .28, y + .64, .16, .17, WHITE); f.box('paint', 6.68, 7.6, y, y + .92, .16, .17, WHITE); icon(f, 7.14, y + .06, .8, .18, RED, WHITE); }
      board(13.7, 16.5); f.sign(U.mark, 14.5, SB + .06, 1.05, 1.05, .166, .95, 'sign'); { const m = 15.75, y = SB + .59; const D0 = Array.from({ length: 20 }, (_, i) => f.at(m + Math.cos(i / 20 * Math.PI * 2) * .46, y + Math.sin(i / 20 * Math.PI * 2) * .46, .168)); poly('paint', D0, WHITE); icon(f, m, y - .3, .6, .176, RED, WHITE); } board(16.9, 19.8); f.sign(mid(8, .3), 18.35, SB + .14, 2.84, .92, .166, .95);
      // back to the wall of the track side, with the open stair up to the bridge
      const e0 = at(24.5, 0), T1 = front(e0, [-27.3, -60.4]); solid(T1, 0, T1.L, g - .6, SB, OCHRE); { const n = q ? 40 : 1, a0 = -71.2, a1 = -60.6, H = Y - g; if (n > 1) for (let i = 0; i < n; i++) span('conc', [-27.2, -25], [g + H * i / n - .1, g + H * (i + 1) / n], [a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n + .06], rgb(0xb8b4ab)); const y = (a: number) => g + H * (a - a0) / (a1 - a0); for (const d of [-24.95, -24.75]) { const Q4: P3[] = [[d, y(a0) - .3, a0], [d, y(a1) - .3, a1], [d, y(a1) + 1.05, a1], [d, y(a0) + 1.05, a0]]; poly('plaster', d > -24.8 ? Q4.reverse() : Q4, OCHRE, .33); } beam('conc', [-24.85, y(a0) + 1.05, a0], [-24.85, y(a1) + 1.05, a1], .24, .08, BEIGE); beam('plaster', [-24.85, y(a0) - .3, a0], [-24.85, y(a1) - .3, a1], .2, .1, OCHRE); w.wall('plaster', [-27.2, a1], [-25, a1], g, SB, OCHRE, .33); }
      const l0 = at(0, -.4), l1 = fe.at(29.6, 0, -2.3), LX = front([l1[0], l1[2]], l0); { shopfront(LX, 0, LX.L); solid(LX, 0, LX.L, g + 3.02, SGN, CREAM); grid(LX, 0, LX.L, SGN, SB, 4.4); LX.box('paint', 0, LX.L, SGN - .1, SGN + .08, -.05, .1, RED); } }
    // towards the platforms: a tall glass strip over red doors, the round corner bay, then recessed walls along the oblique side
    yield;
    { const T2 = front([-26.6, -51.5], [-26.6, -47.6]); solid(T2, 0, 1, -1.2, SB, OCHRE); solid(T2, 1, T2.L, P + 2.8, 4, OCHRE); grid(T2, 1, T2.L, 4, SB, 3.6); solid(T2, 1, T2.L, -1.2, P, OCHRE); glaze(T2, 1, T2.L, P, P + 2.5, { pitch: .95, rails: [P + 2], room: P, col: RED }); T2.box('paint', .9, T2.L, P + 2.5, P + 2.85, -.05, .5, RED, { r: .02 });
      const cor: [number, number][] = [[-26.6, -47.6], [-25.95, -46.6], [-26, -45.6], [-26.7, -45], [-27.9, -44.95], [-29.3, -45.5], [-30.7, -46.6], [-31.6, -48.1]]; for (let i = 0; i + 1 < cor.length; i++) { const x = front(cor[i], cor[i + 1]); solid(x, 0, x.L, -1.4, 4.5, CREAM, i > 0 && i < 6 && x.L > .95 ? [{ u: x.L / 2, w: .55, y0: 2.35, y1: 2.9, k: 'win', n: 1 }] : []); glaze(x, 0, x.L, 4.5, SB, { pitch: 1.1, rails: [5.55, 6.6, 7.7], room: 4.2, col: RED }); x.box('paint', 0, x.L, 4.42, 4.6, -.05, .1, RED); }
      const pe = (u: number, o = -2.3): [number, number] => { const p = fe.at(u, 0, o); return [p[0], p[2]]; }, E1 = front(cor[7], pe(9.6)), E2 = front(pe(9.6), pe(29.6)); solid(E1, 0, E1.L, -1.4, SB, OCHRE); solid(E2, 0, 1.6, -1.4, SB, OCHRE); shopfront(E2, 1.6, 20); solid(E2, 1.6, 7, g + 3.02, 3, CREAM); E2.box('paint', 1.6, 7, 2.9, 5.4, -.06, .03, RED); if (q) for (let y = 3.1; y < 5.3; y += .24) E2.box('paint', 1.7, 6.9, y, y + .06, .02, .07, rgb(0x7d1015)); solid(E2, 1.6, 7, 2.95, 5.4, RED); grid(E2, 1.6, 7, 5.4, SB, 4.4); solid(E2, 7, 20, g + 3.02, 5.1, CREAM); grid(E2, 7, 20, 5.1, SB, 4.4); solid(E2, 20, E2.L, -1.4, SB, OCHRE); E2.sign(word(10), 9.6, 3.3, 1.5, .3, .03, .3); if (q) { E2.box('paint', 13.2, 14.4, 3.2, 3.9, 0, .4, WHITE, { r: .03 }); }
      const D = tf.rd([-52, -27.4]), A = tf.ra([-66, -50]); e.solid.push({ a0: A[0], a1: A[1], d0: D[0], d1: D[1], at: tf.a(0) }); }
    // ground: apron between hall and tracks, the head of the bay, the square by the buses
    yield;
    const lo = (a: number) => line([[-104, -27.6], [-92, -27], [-84, -28], [-78, -33], [-73.5, -42], [-72.4, -50], [-70, -57], [-62, -58.5], [-50, -58.5], [-49, -36], [-30, -36], [-29.9, -31]], a), hiN = (a: number) => (a > -53.5 ? nEdge(a) - .15 : -23.2); const PV = -54.6;
    yield;
    sheet('wsl', -104, PV, lo, a => (a > -69.6 ? N : -23.2), (d, a) => (d < lo(a) + 2.5 ? G(lo(a), a) + (g - G(lo(a), a)) * (d - lo(a)) / 2.5 : g), PAVE, .8); sheet('wsl', PV, bay - 1.6, a => (a < -49.6 ? -34 : -31), hiN, (d) => (d > -30.5 ? P - .012 : g + (P - g) * Math.max(0, (d + 34) / 3.5)), PAVE, .8); sheet('wsl', PV, -30, a => (a < -49.6 ? -58.5 : -36), a => (a < -49.6 ? -33.9 : -30.9), (d, a) => (a < -49.6 ? g : g + (P - g) * Math.max(0, Math.min(1, (d + 36) / 5))), PAVE, .8); cutf(-104, bay - 1.6, lo, a => (a > PV ? hiN(a) : -23.2));
    yield;
    w.wall('conc', [-23.2, -104], [-23.2, -69.6], -1.4, g + .1, CONC, .3); if (q) rail([[-23.3, g + .1, -104], [-23.3, g + .1, -76]], 1.1, F ? [.15, .6, 1.1] : [.6, 1.1], F ? 1 : 2.6, GREY, .02); w.wall('conc', [-31, bay - 1.6], [-22.4, bay - 1.6], -1.4, P, CONC, .3); if (bay > -40) add('paint', K.buffer, -24.5, -.05, bay + 1.2, { ry: Math.PI });
     lamp(-29.6, g, -88, 6.4, [Math.PI / 2, -Math.PI / 2]); lamp(-46, g, -51.5, 6.4, [0]); for (const [d, a, s] of [[-30.4, -96, .95], [-29.6, -74.6, .8], [-34, -40, .95], [-33.6, -34, .9], [-48, -52.4, .9]] as const) pit(d, a > -50 ? .1 : g, a, r() < .5 ? LEAF : OLIVE, s); bench(-28.4, g, -84.5, -Math.PI / 2, 'granite'); bench(-28.4, g, -92, -Math.PI / 2, 'granite'); add('paint', K.bins, -26, g, -79, {});
    yield;
    if (q) for (let i = 0; i < 5; i++) pipe([[-26.4, g, -86.5 + i * .8], [-26.4, g + .78, -86.5 + i * .8], [-25.6, g + .78, -86.5 + i * .8], [-25.6, g, -86.5 + i * .8]], .024, GREY, 8);

    // the square: young trees in pits, benches, motorcycles under the roof, letter box, bins, tall lamps, taxi rank, hedge along the line
    yield;
    { const at = (u: number, o: number): [number, number] => { const p = f.at(u, 0, o); return [p[0], p[2]]; }, face = Math.atan2(f.n[0], f.n[1]);
      for (const [u, o, s] of [[4.4, 4.2, .72], [11.4, 4.9, .78], [18.6, 4.9, .74], [25.4, 4.3, .8]] as const) { const [d, a] = at(u, o); box('paint', d, g - .1, a, 1.3, .13, 1.3, rgb(0x8f8a80)), box('paint', d, g - .1, a, 1.12, .145, 1.12, rgb(0x4a3d30)), plant('tree', d, g, a, rgb(0x8fb24a), [s * .62, s * 1.05, s * .62]); } for (const [u, o] of [[7.4, 4.4], [14.2, 4.6], [21.4, 4.4], [28.4, 3.4]] as const) { const [d, a] = at(u, o); bench(d, g, a, face); } for (const [u, o] of [[1.6, 6.4], [15.8, 7], [27.6, 5.6]] as const) { const [d, a] = at(u, o); lamp(d, g, a, 8.4, [face], rgb(0x6c7378)); }
      { const [d, a] = at(24.2, -.2); add('paint', rodT, d, g, a, { sc: [.29, 1.15, .29], col: rgb(0xf2c100) }); add('paint', rodT, d, g + 1.15, a, { sc: [.33, .16, .33], col: rgb(0xf2c100) }); add('paint', rodT, d, g + 1.31, a, { sc: [.2, .08, .2], col: rgb(0xf2c100) }); const F2 = front(at(23.9, .125), at(24.5, .125)); F2.sign(word(11), .3, g + .8, .4, .09, .01, .4); }
      if (q) for (let k = 0; k < 7; k++) { const [d, a] = at(20.6 + k * 1.02 + (k > 3 ? 1.1 : 0), -2.2), c = [DARK, rgb(0x8a8f94), RED, rgb(0x2c3a55)][k % 4], X = (x: number, y: number, z = 0): P3 => [d + f.n[0] * x + f.dir[0] * z, g + y, a + f.n[1] * x + f.dir[1] * z]; for (const x of [-.64, .66]) for (let i = 0; i < 10; i++) { const t = i * Math.PI / 5, v = t + Math.PI / 5; beam('paint', X(x + Math.cos(t) * .24, .29 + Math.sin(t) * .24), X(x + Math.cos(v) * .24, .29 + Math.sin(v) * .24), .11, .1, DARK); } beam('paint', X(-.72, .58), X(.1, .58), .3, .3, c); beam('paint', X(-.66, .78), X(.06, .78), .27, .1, DARK); beam('paint', X(-.1, .34), X(.4, .34), .3, .13, c); beam('paint', X(.4, .34), X(.5, .9), .32, .1, c); pipe([X(.66, .29), X(.42, 1)], .035, GREY, 8); pipe([X(.4, 1.02, -.32), X(.42, 1.05), X(.4, 1.02, .32)], .018, DARK, 6); }
      const taxi = (d: number, a: number, ry: number) => { const y = G(d, a) + .02, n: [number, number] = [Math.cos(ry), -Math.sin(ry)], t: [number, number] = [Math.sin(ry), Math.cos(ry)], X = (x: number, h: number, z: number): P3 => [d + n[0] * x + t[0] * z, y + h, a + n[1] * x + t[1] * z]; w.car(d, y, a, ry, 4); beam('paint', X(-.34, 1.5, -.1), X(.34, 1.5, -.1), .16, .14, rgb(0xe8efe6)); beam('paint', X(-.12, 1.59, -.1), X(.12, 1.59, -.1), .1, .06, rgb(0x2aa84a)); for (const s of [-1, 1]) { const Q4 = [X(s * .955, .42, .55), X(s * .955, .42, .8), X(s * .955, .86, .3), X(s * .955, .86, .05)]; poly('paint', Q4, RED); poly('paint', [...Q4].reverse(), RED); } }; taxi(-44.6, -71.7, Math.PI + .25); taxi(-50.6, -71.4, Math.PI - .1); { const d = -41, a = -69.4, y = g; pipe([[d, y, a], [d, y + 3, a]], .04, GREY); const F3 = front([d - .45, a - .06], [d + .45, a - .06]); F3.box('paint', 0, .9, y + 2.3, y + 2.95, -.06, 0, rgb(0x1f56a8), { r: .02 }); F3.sign(word(7), .45, y + 2.52, .84, .16, .006, .8); }
      if (q) { const a0 = -103, y = (d: number, a: number) => Math.max(g, G(d, a) - .1); w.hedge([-25.6, a0], [-25.6, -91], y, 1.9, 1, rgb(0x55713a)); plant('bush', -27.4, g, -89.4, LEAF, .8); }
      { const [d, a] = at(20, 6.6), y = g; add('paint', K.bin, d, y, a, {}); } { const d = -57, a = -73.4, y = G(d, a), gc = rgb(0x24452f), ye = rgb(0xf0b400); pipe([[d, y, a], [d, y + 3.1, a]], .055, gc); rbox('paint', d, y + 2.1, a, .3, .86, .28, ye, .03); for (const [h, c] of [[2.78, rgb(0xd02020)], [2.52, rgb(0x5a4410)], [2.26, rgb(0x123c1c)]] as const) box('paint', d - .16, y + h - .07, a, .02, .15, .15, c, { lit: c[0] > .4 ? 1.6 : .2 }); }
      if (q) for (const [u, o, h, to] of [[3, 2.4, .4, [24, 2.6]], [12.5, 1.6, 2.6], [13.4, 1.9, -1], [22, 6, 0, [2, 6.2]], [18.5, .8, 1.2]] as [number, number, number, [number, number]?][]) { const [d, a] = at(u, o); folk(d, g + .01, a, h, to && at(...to)); } }

    // ---- south pavilion on the higher ground, with the ramped walk from the street
    yield;
    { const y0 = 1.35, X = prism([[28.4, -65.5], [31.3, -52.2], [S, -51.4], [S, -60.4], [24.2, -61.8]], TOP + .3, .5, RED); X.forEach((f, i) => { if (i === 2) return; f.wall('plaster', -1.4, y0 + .5, OCHRE, .33); f.box('plaster', 0, f.L, Y - 1.2, Y + .5, -.2, .06, OCHRE, { us: .33 }); f.box('plaster', 0, f.L, TOP - .6, TOP + .45, -.2, .2, BEIGE, { us: .33 }); glaze(f, 0, f.L, y0 + .5, Y - 1.2, { pitch: 1.12, rails: [y0 + 1.5, y0 + 2.6], room: y0, col: RED }); glaze(f, 0, f.L, Y + .5, TOP - .6, { pitch: 1.12, rails: [Y + 1.5], room: Y, col: RED }); for (const u of [.18, f.L - .18]) f.box('conc', u - .18, u + .18, -1.4, TOP + .3, -.2, .1, CONC, { us: .3 }); if (i === 0) { f.box('paint', f.L / 2 - 1.8, f.L / 2 + 1.8, Y + 1.3, Y + 2.24, .08, .2, WHITE, { r: .03 }); f.sign(U.facade, f.L / 2, Y + 1.34, 3.2, .85, .206, .95, 'sign'); f.box('paint', f.L / 2 - 1.7, f.L / 2 + 1.7, y0 + 2.7, y0 + 2.85, 0, 1.5, RED, { r: .02 }); } });
      const W: P3[] = [[23.9, G(23.9, -94) + .02, -94], [27.5, .95, -79.4], [30.4, y0, -66.4]]; for (let i = 0; i + 1 < W.length; i++) { const [p, s] = [W[i], W[i + 1]], D = 1.4; w.quad('wsl', [p[0] - D, p[1], p[2]], [p[0] + D, p[1], p[2]], [s[0] + D, s[1], s[2]], [s[0] - D, s[1], s[2]], { col: PAVE, uv: [0, 0, 2.2, 11] }); for (const x of [-D, D]) { beam('paint', [p[0] + x, p[1] - .16, p[2]], [s[0] + x, s[1] - .16, s[2]], .16, .34, STEEL); if (q) rail([[p[0] + x, p[1], p[2]], [s[0] + x, s[1], s[2]]], 1.1, F ? [.15, .6, 1.1] : [.6, 1.1], F ? .9 : 2.6, STEEL, .02); } for (const u of [.25, .75]) box('conc', p[0] + (s[0] - p[0]) * u, -1.2, p[2] + (s[2] - p[2]) * u, .5, p[1] + (s[1] - p[1]) * u + 1, .5, CONC); }
      sheet('wsl', -69, -50, a => line([[-66.5, 28], [-60, 31], [-52, 31.2]], a), () => 36.4, (d, a) => { const v = G(d, a); return v + (y0 - v) * Math.max(0, Math.min(1, (36.4 - d) / 3)); }, PAVE, .8); cutf(-69, -50, a => line([[-66.5, 28], [-60, 31], [-52, 31.2]], a), () => 36.4); w.wall('stone', [31.2, -50], [36.4, -50], -1.2, [y0, G(36.4, -50)], GRAN, .4); w.wall('stone', [27.6, -69], [31.2, -50], -1.4, y0, GRAN, .4); totem(34, y0, -64, 'E', 4); pit(34.6, y0, -55, LEAF, .85); }

    // ---- behind the sidings: a lineside store, lamp towers and the green slope
    yield;
    for (const a of [-110, 78]) for (const d of [16.4]) { if (ref(a).every(t => Math.abs(t - d) > 2.4)) { add('paint', lampT, d, -1, a, { sc: [1.6, 15, 1.6], col: GREY }); for (const x of [-.7, 0, .7]) { rbox('paint', d + x, 13.9, a, .5, .3, .34, DARK, .03); box('paint', d + x, 13.86, a, .4, .04, .26, [1, .96, .86], { lit: 2.2 }); } } }
    yield;
    for (let i = 0; i < (q ? 26 : 8); i++) { const a = -48 + r() * 60, d = 36 + r() * 3.5; plant('bush', d, G(d, a) - .1, a, r() < .5 ? OLIVE : LEAF, .8 + r() * .7); }
    yield;
    if (q) for (const [d, a, h, y, to] of [[-10, -57, 1.4, Y, [12, -57]], [6, -55, -1.5, Y, [-20, -55]], [16, -58, 1.5, Y], [-21.5, -54.4, .6, Y], [-29.5, -77, 1.2, g, [-28, -100]], [-32.8, -87.2, 1.6, g], [-32.6, -89.6, 1.4, g], [-30, -56.4, .3, g], [-26.5, -40, 1.1, P], [33.6, -60, 2, 1.36]] as [number, number, number, number, [number, number]?][]) folk(d, y + .01, a, h, to);
    yield;
    void C; void LU; void shop; void table; void M; void span;
  });
  // stabled units on the sidings south of the platforms
  yield;
  if (q > 1) for (const [d, k, a] of [[20, 's446', 58]] as const) { const T = e.tr(tf.a(a)).map(t => ({ t, r: tf.s * (t - tf.d(0)) })).sort((x, y) => Math.abs(x.r - d) - Math.abs(y.r - d))[0]; if (T && Math.abs(T.t) > 9) e.yard.push({ kind: k, d: T.t, a: tf.a(a), dir: tf.s }); }
}
