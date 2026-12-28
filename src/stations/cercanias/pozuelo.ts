import { type RGB, rgb, rng } from './geo';
import { C, K } from './kit';
import { LU, U } from './signs';
import type { Env } from './furnish';
import { type Front, type Hole, type Word, nw, word } from './noroeste';
import { lampT, rodT } from './west';

/*
 * Pozuelo. Outlines, levels and names follow the open map: the old Norte house with two wings and a recessed middle, set into the slope so
 * that the street enters a storey-and-a-half above the rails; the yard east of it between the platform and the wall of the street, with the
 * municipal library; the roundabout square with its shops; the glazed way down to the underpass north of the line. Brick, granite and slate
 * are named in descriptions of the house; the arrangement of its windows and everything on the platforms is estimated.
 * Reference frame: C-7 towards Madrid (a ahead, d to the right is south).
 */
const WORDS: Word[] = [
  ['Biblioteca Municipal', '#f2f0ea', '#7a2230', '700 46px Georgia, serif'], ['Rosalía de Castro', '#f2f0ea', '#3a3d40', 'italic 700 46px Georgia, serif'], ['CAFETERÍA', '#5a2f1e', '#f4e6c8'], ['Farmacia', '#ffffff', '#0b8a4a'],
  ['Panadería', '#7b4a22', '#fff3da', 'italic 700 60px Georgia, serif'], ['ESTANCO', '#6f1d1b', '#f2c53d'], ['Frutería', '#2f7a35', '#ffffff'], ['Papelería', '#1f4f8f', '#ffffff'], ['Zapatería', '#e9e4d8', '#33302c', '600 56px Georgia, serif'], ['Óptica', '#0f6f86', '#ffffff'], ['TAXI', '#1f56a8', '#ffffff', '800 70px Arial, sans-serif'], ['Peluquería', '#2b2b30', '#e8d9a8', 'italic 600 54px Georgia, serif'],
  ['Holiday Gym', '#1c2530', '#ffffff', '800 60px Arial, sans-serif'], ['Punto de Encuentro', '#6b2f22', '#ffeccb', 'italic 700 50px Georgia, serif'], ['Sabores Express', '#f3c33c', '#5a1712'], ['Azure', '#12486b', '#d9eef7', 'italic 600 62px Georgia, serif'], ['Ferretería', '#c8501e', '#ffffff'], ['Tintorería', '#e8eef2', '#245a86'], ['Natur House', '#4b8b2b', '#ffffff'], ['Inmobiliaria', '#24324a', '#f0d9a0'],
];
const BRICK: RGB = [1, .95, .9], OLD: RGB = [1, .9, .82], TRIM = rgb(0xd9d2c2), GRAN = rgb(0xb9b4aa), SLATE: RGB = [.6, .62, .66], PAVE = rgb(0xcfc6b4), WARM = rgb(0xc9b79a), LEAF = rgb(0x74914a), OLIVE = rgb(0x8c9150), IRON = rgb(0x2c4038), TAR = rgb(0x55555a), GREY = rgb(0x9aa1a4), WHITE = rgb(0xeceeec), DARK = rgb(0x24282b);
const line = (T: [number, number][], x: number) => { if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x < T[i][0]) { const [a, p] = T[i - 1], [z, s] = T[i]; return p + (s - p) * (x - a) / (z - a); } return T[T.length - 1][1]; };
/** Wall that carries the street above the yard, and the kerb of the roads round the square. */
const top = (a: number) => line([[5.5, 34.5], [24.6, 33.8], [60.3, 24.8], [95, 13.1]], a), kerb = (a: number) => line([[-34, 43], [-18, 41], [-8, 40.2], [2, 42.6], [20, 43.4], [32, 42], [95, 21.4]], a), yard = (a: number) => line([[4, .66], [56, .66], [95, 1.15]], a);

export function* pozuelo(e: Env): Generator<void, void> {
  const { b, tf, q } = e, r = rng(8), w = nw(e, WORDS), { F, front, block, prism, poly, sheet, cutf, edge, G, quad, beam, pipe, box, rbox, span, add, face, plant, hedge, rail, car, folk, shop, lamp, totem, bench, table, pit, sign } = w, P = .68, S = 2.25, back = edge(18, 1);
  yield;
  void quad; void span; void poly;
  yield;
  yield* b.sp.rigidly(tf.a(0), function* () {
    // ---- the old house
    const N0 = 22.85, D0 = 30.65, EV = 8.1, wins = (f: Front, us: number[], y: number, h: number, wd: number, k: Hole['k'] = 'win', n = 2): Hole[] => us.map((u, i) => ({ u, w: wd, y0: y, y1: y + h, k, n, bl: k === 'win' && (i * 7 + Math.round(f.L)) % 5 === 1 ? .35 : 0 }));
    yield;
    const lint = (f: Front, H: Hole[]) => { for (const h of H) { const a = h.u - h.w / 2, z = h.u + h.w / 2; f.box('paint', a - .16, z + .16, h.y1, h.y1 + .26, -.02, .035, TRIM, { r: .01 }); if (F) f.box('paint', h.u - .11, h.u + .11, h.y1 - .02, h.y1 + .34, -.02, .07, TRIM, { r: .01 }); if (F) for (const [p, s] of [[a - .16, a], [z, z + .16]]) f.box('paint', p, s, h.y0, h.y1, -.02, .03, TRIM); } };
    yield;
    const plinth = (f: Front, y0: number, y1: number, H: Hole[], u0 = 0, u1 = f.L) => { let u = u0; for (const h of [...H.filter(x => x.k !== 'win').sort((p, s) => p.u - s.u), { u: u1, w: 0 }]) { f.box('stone', u, h.u - h.w / 2, y0, y1, -.02, .07, GRAN, { us: .4, skip: 'f' }); u = h.u + h.w / 2; } };
    yield;
    const skin = (f: Front, base: number, lo: Hole[], hi: Hole[], u0 = 0, u1 = f.L, crs = 4.85) => { f.wall('brick', base - .8, EV, OLD, .5, [...lo, ...hi].filter(h => h.u > u0 && h.u < u1), { u0, u1, frame: rgb(0x3f5a48), sill: TRIM }); lint(f, [...lo, ...hi]); plinth(f, base - .8, base + .72, lo, u0, u1); f.box('paint', u0, u1, crs, crs + .2, -.02, .08, TRIM, { r: .02 }); f.box('paint', u0, u1, EV - .42, EV - .22, -.02, .1, TRIM); f.box('paint', u0, u1, EV - .2, EV + .02, -.02, .24, TRIM, { r: .03 }); };
    yield;
    const M = block([D0, -23.5], [D0, 8.4], D0 - N0, EV, { k: 'hip', rise: 2.35, over: .5, m: 'nsl', col: SLATE, us: .5, trim: TRIM });
    yield;
    { const f = M.N, U10 = Array.from({ length: 10 }, (_, i) => 1.5 + 3.08 * i), dr = [2, 5, 8], lo = [...wins(f, U10.filter((_, i) => !dr.includes(i)), P + .95, 1.85, 1.1), ...wins(f, dr.map(i => U10[i]), P + .02, 2.8, 1.5, 'door')]; lo[8].lit = 1; skin(f, P, lo, wins(f, U10, 5.35, 1.75, 1.1), 0, f.L, 4.55); for (const u of [0, f.L]) f.quoin(u, P + .74, EV - .44, TRIM); // platform side
      for (const u of [U10[1], U10[7]]) { f.box('paint', u - 2.1, u + 2.1, 3.78, 4.42, .02, .1, IRON, { r: .015 }); f.sign(U.name, u, 3.8, 4.1, .6, .106, .75, 'sign'); } f.box('paint', U10[5] - .4, U10[5] + .4, 3.66, 4.46, .06, .16, DARK, { r: .03 }); f.sign(LU.clock, U10[5], 3.69, .74, .74, .166, 1.2, 'led'); for (const u of [U10[2] + 1.1, U10[8] + 1.1]) f.quad('ads', u - .02, u + .5, 1.5, 2.3, .06, { uv: [.003, .003, .247, .497], lit: .3 });
      const a = tf.ra([-23.7, 8.6]), d = tf.rd([N0, 34.6]); e.solid.push({ a0: a[0], a1: a[1], d0: d[0], d1: d[1], at: tf.a(0) }); e.wall.push({ p: w.plat(18), a: tf.a(3.8), w: 5 }, { p: w.plat(18), a: tf.a(-14.7), w: 5 }); }
    yield;
    for (const [f, y] of [[M.E, .66], [M.W, .66]] as const) { const lo = wins(f, [2.3, 5.5], y + .95, 1.85, 1.1); skin(f, y, lo, wins(f, [2.3, 5.5], 5.35, 1.75, 1.1), 0, f.L, 4.55); for (const u of [0, f.L]) f.quoin(u, y + .74, EV - .44, TRIM); }
    yield;
    { const f = M.S, m = 15.05, door: Hole = { u: m, w: 5.2, y0: S + .02, y1: S + 2.65, k: 'shop', n: 4, col: rgb(0x596066) }; f.wall('brick', S - .8, EV, OLD, .5, [door, ...wins(f, [12.6, 15.05, 17.5], 5.35, 1.75, 1.1)], { u0: 10.95, u1: 19.1, frame: rgb(0x3f5a48), sill: TRIM }); lint(f, wins(f, [12.6, 15.05, 17.5], 5.35, 1.75, 1.1)); f.wall('brick', .2, EV, OLD, .5, [], { u0: 29, u1: f.L }); f.box('paint', 10.95, 19.1, EV - .2, EV + .02, -.02, .24, TRIM);
      // glazed porch between the wings, with the lit sign on its edge
      f.box('paint', 11, 19.1, S + 2.86, S + 2.98, 0, 3.1, rgb(0x596066), { r: .02 }); f.box('paint', 11, 19.1, S + 2.8, S + 3.1, 3.06, 3.18, [.86, .035, .05], { r: .02 }); f.box('paint', m - 1.6, m + 1.6, S + 3.12, S + 3.98, 3.02, 3.16, rgb(0xd9dcdd), { r: .02 }); f.sign(U.facade, m, S + 3.14, 3.1, .82, 3.166, .95, 'sign'); for (const u of [12.4, 17.7]) { const p = f.at(u, S, 2.9); add('paint', rodT, p[0], S - .05, p[2], { sc: [.06, 2.95, .06], col: rgb(0x596066) }); } for (const u of [13, 15, 17]) f.box('paint', u - .6, u + .6, S + 2.82, S + 2.86, 1.4, 1.5, [1, .98, .92], { lit: 2.4 }); }
    // wings with gables to the street; the east one stands further out
    yield;
    for (const [a0, a1, d1, k] of [[-23.02, -12.55, 32.05, 0], [-4.4, 5.5, 34.5, 1]] as const) { const X = block([d1, a1], [27, a1], a1 - a0, EV, { k: 'gable', rise: 3.1, over: .42, m: 'nsl', col: SLATE, us: .5, wall: ['brick', OLD, .5], trim: TRIM }), f = X.W, L = f.L, u = [L / 2 - 3, L / 2, L / 2 + 3], lo = k ? [...wins(f, [u[0], u[2]], S + .95, 1.7, 1.1), ...wins(f, [u[1]], S + .02, 2.63, 1.4, 'door')] : wins(f, u, S + .02, 2.63, 1.7, 'door'); if (!k) lo.forEach(h => { h.lit = 1; h.k = 'shop'; });
      skin(f, S, lo, wins(f, u, 5.35, 1.75, 1.1), 0, L, 5.02); for (const x of [0, L]) f.quoin(x, S + .74, EV - .44, TRIM); f.box('paint', L / 2 - .62, L / 2 + .62, EV + .55, EV + 1.79, -.02, .1, TRIM, { r: .03 }); if (k) f.sign(LU.clock, L / 2, EV + .62, 1.1, 1.1, .106, 1, 'led'); else f.box('paint', L / 2 - .42, L / 2 + .42, EV + .75, EV + 1.59, .06, .12, DARK);
      skin(X.S, k ? S : S, k ? [] : [], wins(X.S, d1 > 33 ? [2] : [], 5.35, 1.75, 1.1), 0, d1 - D0, 5.02); skin(X.N, S, [], [], X.N.L - (d1 - D0), X.N.L, 5.02); if (k) X.S.wall('brick', .1, S, OLD, .5, [], { u0: 0, u1: d1 - D0 });
      if (!k) { f.box('paint', .4, L - .4, S + 2.72, S + 3.1, .05, .14, DARK, { r: .02 }); f.sign(word(2), L / 2, S + 2.74, 1.82, .34, .146, .8); } }
    yield;
    for (const a of [-17.8, 1.2]) { box('brick', 26.7, EV + 1.2, a, .7, 2.3, 1.1, OLD, { us: .5 }); rbox('paint', 26.7, EV + 3.5, a, .86, .12, 1.26, TRIM, .02); for (const z of [-.28, .28]) add('paint', rodT, 26.7, EV + 3.6, a + z, { sc: [.12, .32, .12], col: rgb(0xa5583a) }); }
    // ---- ground: strip behind the platform, the yard, the west corner, the street terrace and square
    yield;
    sheet('wsl', -34, 5.5, a => back(a) - .35, a => (a < -23.5 ? line([[-34, 33.9], [-23, 32]], a) : N0 + .1), () => P - .012, PAVE, .8); sheet('wsl', 5.5, 95, a => back(a) - .25, a => (a < 8.35 ? N0 + .1 : top(a)), (d, a) => (a < 60 ? yard(a) : yard(a) + (d < back(a) + .4 ? -.1 : 0)), PAVE, .8); sheet('wsl', 5.4, 8.5, () => D0 - .1, top, () => .655, PAVE, .8, 3);
    yield;
    cutf(-34, 95, a => back(a) + .2, a => Math.max(kerb(a), top(a) + 1)); sheet('wsl', -34, -23, a => line([[-34, 34], [-23, 32]], a), kerb, G, WARM, .55); sheet('wsl', -23, 5.5, a => (a < -12.5 ? 31.9 : a < -4.4 ? D0 - .1 : 34.4), kerb, (d, a) => G(d, a) + (S - G(d, a)) * Math.max(0, Math.min(1, (37 - d) / 3)), WARM, .55, 1.17); sheet('wsl', 5.5, 95, top, kerb, G, WARM, .55);
    yield;
    if (q) for (let a = -34; a < 94.9; a += 3) { const A = a, z = Math.min(95, a + 3); beam('conc', [kerb(A) + .08, G(kerb(A), A) - .02, A], [kerb(z) + .08, G(kerb(z), z) - .02, z], .18, .22, rgb(0xb5b1a7)); }
    // granite wall below the street, coping and the old iron railing
    yield;
    for (const [A, B] of [[[13.1, 95], [24.8, 60.3]], [[24.8, 60.3], [33.8, 24.6]], [[33.8, 24.6], [34.5, 5.5]], [[32, -23], [34, -33.5]]] as [[number, number], [number, number]][]) { const f = front(A, B), n = Math.ceil(f.L / 6); for (let i = 0; i < n; i++) { const u = f.L * i / n, v = f.L * (i + 1) / n, p = f.at(u, 0), s = f.at(v, 0), y0 = G(p[0] + .5, p[2]) + .1, y1 = G(s[0] + .5, s[2]) + .1, k = .4; w.quad('stone', f.at(u, .2), f.at(v, .2), f.at(v, y1), f.at(u, y0), { col: GRAN, uv: [u * k, -y0 * k, v * k, -.2 * k] }); beam('conc', [p[0], y0 + .05, p[2]], [s[0], y1 + .05, s[2]], .44, .12, rgb(0xc9c4b8)); if (q) rail([[p[0], y0 + .1, p[2]], [s[0], y1 + .1, s[2]]], 1, F ? [.12, .55, 1] : [.5, 1], F ? .5 : 2, IRON, .016); } }
    // ---- library, three brick volumes stepping along the yard
    yield;
    const LB = rgb(0x4d5358), books = (f: Front, y: number, rows: number, u0: number, u1: number, n: number, h = 1.7, wd = 1.5): Hole[] => Array.from({ length: rows * n }, (_, i) => ({ u: u0 + (u1 - u0) * ((i % n) + .5) / n, w: wd, y0: y + 1 + 3.15 * ((i / n) | 0), y1: y + 1 + h + 3.15 * ((i / n) | 0), k: 'shop' as const, n: 1 }));
    yield;
    for (const [A, B, dep, y1, n, v] of [[[28.9, 22.9], [28.7, 32.7], 5.2, 6.9, 3, 0], [[29.6, 32.3], [27.4, 43.7], 7.1, 7.5, 4, 1], [[25.9, 43.5], [25.5, 53.8], 5.3, 6.7, 3, 0]] as [[number, number], [number, number], number, number, number, number][]) { const X = block(A, B, dep, y1, { k: 'flat', trim: rgb(0xc9c4b8), cap: .4 }), y = .66; for (const f of [X.N, X.S, X.E, X.W]) { const side = f === X.E || f === X.W, door = f === X.W && !v && n === 3 && A[1] < 30; f.wall('brick', y - .4, y1, v ? [1, .88, .78] : BRICK, .5, door ? [{ u: 2.6, w: 2.4, y0: y + .02, y1: y + 2.7, k: 'door', n: 2, lit: 1 }, { u: 2.6, w: 2.4, y0: y + 4, y1: y + 5.6, k: 'shop', n: 2 }] : side ? books(f, y, 2, 0, f.L, dep > 6 ? 2 : 1) : books(f, y, 2, 0, f.L, n, 1.75, 1.9), { frame: LB, sill: rgb(0xcfcabd), dep: .22 }); f.box('conc', 0, f.L, y + 3.45, y + 3.72, -.02, .06, rgb(0xc9c4b8), { us: .3 }); f.box('stone', 0, f.L, y - .3, y + .3, -.02, .05, GRAN, { us: .4 });
        if (door) { f.box('paint', 1, 4.2, y + 2.95, y + 3.07, 0, 1.5, LB, { r: .02 }); f.sign(word(0), 2.6, y + 3.1, 3.4, .64, .09, .7); } } if (v) { X.N.box('paint', 1.6, 9.4, y + 3.72, y + 4.42, .02, .1, rgb(0xf2f0ea), { r: .02 }); X.N.sign(word(0), 3.6, y + 3.74, 3.5, .656, .106, .7); X.N.sign(word(1), 7.4, y + 3.74, 3.5, .656, .106, .7); rbox('paint', 26, y1 + .4, 36, 1.6, .9, 2.2, GREY, .04); rbox('paint', 26, y1 + .4, 40, 1.2, .7, 1.4, GREY, .04); } }
    // low store beside it, brick under tiles
    yield;
    { const X = block([23.7, 55.5], [22.6, 67.2], 6.1, 3.7, { k: 'gable', rise: 1.5, over: .4, wall: ['brick', OLD, .5], trim: TRIM }); X.N.wall('brick', .2, 3.7, OLD, .5, [...[2, 9.6].map(u => ({ u, w: 1.2, y0: 1.6, y1: 2.9 }) as Hole), { u: 5.8, w: 2.6, y0: .72, y1: 3.1, k: 'door', n: 2 }], { frame: rgb(0x3f5a48) }); X.S.wall('brick', .2, 3.7, OLD, .5); for (const f of [X.E, X.W]) f.wall('brick', .2, 3.7, OLD, .5, [{ u: 3, w: 1.1, y0: 1.6, y1: 2.9 }], { frame: rgb(0x3f5a48) }); for (const f of [X.N, X.E, X.W]) plinth(f, .2, 1.15, f === X.N ? [{ u: 5.8, w: 2.6, y0: 0, y1: 0, k: 'door' }] : []); }
    // yard: planes, benches, bicycles; shrubs where it narrows
    yield;
    for (const [d, a, s] of [[26.6, 13, 1.05], [29.8, 18.4, 1], [25.4, 19.6, .9], [31.6, 47.5, .85], [28.6, 57.8, .8]] as const) pit(d, .66, a, r() < .5 ? LEAF : OLIVE, s); for (const [d, a, y] of [[24.6, 11.2, 0], [24.6, 15.6, 0], [30.8, 13.8, Math.PI]] as const) bench(d, .66, a, y + Math.PI / 2, 'bench'); add('paint', K.bin, 24.4, .66, 17.6, {}); add('paint', K.bins, 31.6, .66, 9.4, { ry: Math.PI / 2 });
    yield;
    if (q) for (let i = 0; i < 6; i++) { const a = 9.6 + i * .8; pipe([[27.4, .66, a + 9.5], [27.4, 1.44, a + 9.5], [28.2, 1.44, a + 9.5], [28.2, .66, a + 9.5]], .024, GREY, 8); } for (let i = 0; i < (q ? 34 : 12); i++) { const a = 69 + r() * 24, d0 = back(a) + .9, d = d0 + (top(a) - d0 - .5) * r(); if (d > d0) plant('bush', d, yard(a) - .05, a, r() < .5 ? OLIVE : LEAF, .8 + r() * .5); } for (const a of [70.5, 77, 84]) plant('tree', (back(a) + top(a)) / 2 + .6, yard(a) - .1, a, OLIVE, .72);
    yield;
    for (const [d, a] of [[26, -29], [30, -26.5]] as const) plant('bush', d, P, a, LEAF, 1.2); pit(28.4, P, -29.6, LEAF, .85); add('paint', K.bins, 24, P, -31, {}); bench(25, P, -26.6, Math.PI / 2, 'granite');
    // ---- street terrace and square
    yield;
    for (const [d, a, s] of [[37.6, 9.5, 1], [37.2, 18.5, 1.05], [36.6, 27.5, 1.05], [34.2, 37, 1], [31.6, 46, 1], [28.8, 55.5, 1], [25.6, 65, .95], [21.8, 76, .9], [18.6, 86, .85], [37.6, -20, .95], [38.4, -28.5, 1]] as const) pit(d, G(d, a), a, r() < .4 ? LEAF : r() < .5 ? OLIVE : rgb(0x829a4e), s);
    yield;
    for (const a of [14, 23, 41.5, 60]) { const d = top(a) + 1.2; bench(d, G(d, a), a, Math.PI * 1.5, 'granite'); } for (const [d, a] of [[39.6, 4], [38.5, 32], [31.8, 52], [25.2, 72], [39, -14]] as const) lamp(d, G(d, a), a, 6.2, [Math.PI / 2, -Math.PI / 2], IRON);
    yield;
    totem(36.6, G(36.6, -3.2), -3.2, 'E'); for (const [d, a] of [[37.4, 6.6], [37.6, -12.6]] as const) add('paint', K.bin, d, G(d, a), a, {});
    yield;
    { const y = (a: number) => G(42, a) + .015; sheet('wtar', 6, 27, a => kerb(a) - 2.7, a => kerb(a) + .02, (d, a) => G(d, a) + .012, TAR, .17); const TX = 40.7; for (const [i, a] of [9.5, 15, 20.6].entries()) { const d = kerb(a) - 1.35; car(d, y(a), a, Math.PI, 0, 1, i ? q : q); rbox('paint', d, y(a) + 1.5, a + .1, .42, .13, .2, rgb(0x2a2d30), .03); box('paint', d, y(a) + 1.52, a + .1, .3, .1, .21, [.25, .95, .4], { lit: 1.6 }); } pipe([[TX, y(5) - .1, 5.2], [TX, y(5) + 2.7, 5.2]], .035, GREY); sign(['W', TX, y(5) + 2.45, 5.15, .9, .3], word(10), .7, WHITE, .03); }
    yield;
    if (q) { table(35.6, G(35.6, -19), -19, .3, rgb(0xb8342c)); table(36.2, G(36.2, -15.6), -15.6, .9, rgb(0xb8342c)); table(34.8, G(34.8, -16.6), -16.8, .1); table(35, G(35, -21.6), -21.8, .6, rgb(0xb8342c)); for (const [d, a] of [[5, 41.8], [51.7, 41]] as const) void d, void a; for (let i = 0; i < 5; i++) { const a = 1.2 - i * .8, y = G(41, a); pipe([[40.8, y, a], [40.8, y + .78, a], [41.5, y + .78, a], [41.5, y, a]], .024, GREY, 8); } }
    // the long shopping block west of the house, two floors, its back to the platform and its shops along the street
    yield;
    { const Y = 8.5, RED: RGB = [1, .9, .8], PANE = rgb(0xddd8cc), T = rgb(0xc4beb0), X = prism([[45.6, -89.6], [40.1, -33], [21, -34.5], [25.4, -81.8], [25.6, -89.6]], Y, .5, T), Z = prism([[48.8, -114.7], [46.9, -89.7], [25.5, -82], [17.4, -82.3], [8.1, -122.9], [21.2, -128.5], [28, -131.5], [41, -136.4]], Y - .5, .5, T), band = (f: Front, g: number, y1: number, pitch: number, wd: number, seed: number) => { const n = Math.max(1, Math.round(f.L / pitch)), lo = Math.min(...[0, .5, 1].map(u => { const p = f.at(f.L * u, 0, 1); return G(p[0], p[2]); })) - .4, H: Hole[] = [], M2 = y1 - 3.3; for (let i = 0; i < n; i++) { H.push({ u: f.L * (i + .5) / n, w: wd, y0: M2 + .95, y1: M2 + 2.35, n: 3, bl: (i * seed) % 7 === 2 ? .45 : 0 }); } f.wall('brick', lo, M2 + .2, RED, .5, []); f.wall('panel', M2 + .2, y1, PANE, .42, H, { frame: DARK, seed, sill: T }); f.box('conc', 0, f.L, M2, M2 + .22, -.02, .09, T, { us: .3 }); void g; };
      X.slice(0, 3).forEach((f, i) => band(f, 0, Y, 4.6, 2.9, i + 3)); Z.forEach((f, i) => i !== 1 && i !== 2 && band(f, 0, Y - .5, 4.4, 2.6, i + 5)); for (const [d, a, l] of [[33, -44, 3], [35, -60, 2.2], [36, -76, 3], [30, -104, 3.4], [33, -118, 2.4]] as const) { rbox('paint', d, Y + (a < -90 ? -.5 : 0), a, 2, 1.3, l, rgb(0xb4babc), .05); if (q) for (const z of [-.5, .5]) add('paint', rodT, d, Y + (a < -90 ? .8 : 1.3), a + z * l * .5, { sc: [.42, .14, .42], col: DARK }); }
      const f = X[0]; [[50.6, 12, 0], [44, 5, rgb(0x5a2f1e)], [37.4, 16, 0], [30.8, 17, rgb(0x2a5a86)], [24.2, 19, 0], [17.6, 8, 0], [11, 15, rgb(0x12486b)], [4.2, 14, rgb(0xb8342c)]].forEach(([u, i, c]) => { const L = 5.8, p = f.at((u as number), 0, 1.4), y = G(p[0], p[2]); shop(f, (u as number) - L / 2, (u as number) + L / 2, y, i as number, { awn: c ? c as RGB : undefined }); });
      const h = Z[0]; for (const [u, i] of [[6, 18], [14, 11], [20.5, 13]] as const) { const p = h.at(u, 0, 1.4); shop(h, u - 2.9, u + 2.9, G(p[0], p[2]), i); }
      sheet('wsl', -120, -34, a => back(a) - .3, a => line([[-123, 9], [-82.4, 17.6], [-82, 25.6], [-34, 21.1]], a), (d, a) => (d < back(a) + .6 ? P - .012 : Math.max(P - .012, Math.min(P + .1, G(d, a)))), PAVE, .8); cutf(-122, -34, a => back(a) + .1, a => line([[-123, 9.4], [-82.4, 17.8], [-82, 25.8], [-34, 21.4]], a)); }
    // more fronts on the houses round the square, between those the map names
    yield;
    const sh = (A: [number, number], B: [number, number], us: [number, number, number, RGB?][]) => { const f = front(A, B); for (const [u0, u1, i, awn] of us) { const p = f.at((u0 + u1) / 2, 0, 1.2), z = G(p[0], p[2]); shop(f, u0, u1, z, i, { awn }); } };
    yield;
    sh([61.7, -18], [89.4, -10.7].map(v => v) as [number, number], [[1.4, 5.6, 3], [12, 17, 4, rgb(0x8a5a2c)], [18, 23, 5]]); sh([88.5, 4.4], [70.1, -1.2], [[2, 7, 6, rgb(0x2f7a35)], [8, 12.6, 7], [13.4, 18, 9]]); sh([40.1, -33], [34, -33.5], [[.4, 5.6, 2, rgb(0x5a2f1e)]]);
    yield;
    if (q) for (const [d, a, h, to] of [[36, -9, .3, [40, -9]], [38, -6, 2.8], [38.4, -5.2, -.4], [35.4, 12, 1.2, [36, 30]], [33, 40, -1.4, [36, 24]], [27.5, 15, .8], [23.6, 21, 1.9, [24, 9]], [30.2, 53, 0, [25, 70]], [38.6, -17.4, 1.6], [38.7, -19.8, 1.2], [36.4, -30, 0, [38, -14]]] as [number, number, number, [number, number]?][]) folk(d, a > 8 && d < 29 && a < 24 ? .68 : G(d, a) + .02, a, h, to);

    // ---- north side: footway along the line and the glazed head of the underpass
    yield;
    const n0 = -9.9, n1 = -3.45, y = (d: number, a: number) => (d < -9.4 ? G(-9.9, a) : -.1); cutf(-4, 41, () => n0, () => n1); sheet('wsl', -4, 41, () => n0, () => n1, y, PAVE, .8); w.wall('conc', [n1, -4], [n1, 41], -1.2, .02, rgb(0xc3beb2), .3); if (q) rail([[n1 - .1, 0, -4], [n1 - .1, 0, 41]], 1.1, F ? [.12, .6, 1.1] : [.6, 1.1], F ? .8 : 2.4, IRON, .02);
    yield;
    { const X = block([-3.9, 14.4], [-3.9, 28.4], 4.5, 3.15, { k: 'flat', trim: rgb(0x596066), cap: .28 }), y0 = -.1; for (const f of [X.S, X.N, X.E, X.W]) { const g0 = f === X.E ? f.L : 0, n = Math.round(f.L / 1.55); f.box('conc', 0, f.L, y0 - .8, y0 + .45, -.12, .03, rgb(0xb8b3a7), { us: .3 }); if (g0) { f.wall('brick', y0 + .4, 3.15, BRICK, .5); continue; } f.quad('room', 0, f.L, y0 + .45, 3.1, -.5, { col: [.5, .6, .5], uv: [0, 2.7, f.L, 0] }); f.quad('glass', 0, f.L, y0 + .45, 3.1, 0, { col: C.glass }); for (let i = 0; i <= n; i++) { const u = f.L * i / n; f.box('paint', Math.max(0, u - .04), Math.min(f.L, u + .04), y0 + .45, 3.15, -.06, .06, rgb(0x596066)); } f.box('paint', 0, f.L, 2.42, 2.5, -.05, .05, rgb(0x596066)); }
      const f = X.N, m = f.L - (20.5 - 14.4); f.box('paint', m - 1.3, m + 1.3, y0, 2.42, -.45, .05, [.035, .035, .04]); f.box('paint', m - 1.5, m + 1.5, 2.55, 2.67, 0, 1.3, rgb(0x596066), { r: .02 }); f.sign(U.facade, m, 2.68, 1.9, .504, .1, .95, 'sign'); rbox('paint', -6.1, 3.4, 26.4, 2.5, 1.5, 2.6, rgb(0xc9ccca), .04); totem(-9, -.1, 24.6, 'E', 3.6); for (const u of [m - 3.2]) { const p = f.at(u, 0, .4); add('paint', K.bin, p[0], -.1, p[2], {}); } }
    yield;
    hedge([-6, -6], [-6.2, -52], (d, a) => G(d, a), 1.1, .9, rgb(0x6d8a44)); hedge([-7.6, 43], [-12, 84], (d, a) => G(d, a), 1.1, .9, rgb(0x6d8a44)); for (const [d, a] of [[-9, 8], [-9.1, 36]] as const) add('paint', lampT, d, -.1, a, { sc: [1, 4.2, 1], col: IRON }), add('paint', K.globe, d, 4.05, a, { col: [1, .9, .7], lit: 1.9 }); if (q) { bench(-8.8, -.1, 32, 0, 'granite'); folk(-7, -.08, 33, 1.6, [-7.2, 2]); folk(-8, -.08, 18, .4); }
    yield;
    void face;
  });
}
