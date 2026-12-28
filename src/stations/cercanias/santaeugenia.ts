import { rgb } from './geo';
import type { Env } from './furnish';
import { P, V, east, platAt, roof } from './east';

/*
 * Santa Eugenia. From the open map: the small station house with its roof towards the street, both platform roofs (a -120 to -1 on the island, -96 to -41
 * on the side platform), the underpass stairs near a -42, the steps from the street, parking for cars, motorcycles and bicycles, and the shops beside the line.
 * Materials and colours are estimates: no photograph was at hand. The station remembers the dead of 11 March 2004: a plain stone with flowers, no
 * copy of a real monument. Frame: C-7 towards Madrid, a ahead, d to the right; the platforms curve, so each group has its own straight axes.
 */
export function* santaEugenia(e: Env): Generator<void, void> {
  const w = east(e, { name: 'Santa Eugenia', lines: ['C2', 'C7'], memorial: ['11 M', 'En memoria de las', 'víctimas del 11 de', 'marzo de 2004'], way: 'Andenes 1, 2 y 3' }), { b, tf, q } = e, { span, rbox, sign, G, plant } = w, H = .68;
  yield;
  const RUST = rgb(0x9a4a2e), CREAM = rgb(0xe8dfcc), BR: [number, number, number] = [.95, .86, .76], mid = platAt(e, 5), side = platAt(e, -9, -60);
  // uneven gable roofs on pairs of slim posts, boarded underneath
  yield;
  roof(e, mid, [-120, -1], { prof: [[0, 4.25], [.34, 4.78], [1, 4.12]], th: .15, post: 'twin', t: [.5], pitch: 8.2, paint: RUST, edge: CREAM, edgeH: .1, topCol: rgb(0xa9714f), bot: 'slat', botCol: rgb(0xc39a6c), light: 'dash', rib: .13 });
  yield;
  roof(e, side, [-96, -41], { prof: [[0, 4.25], [.34, 4.78], [1, 4.12]], th: .15, post: 'twin', t: [.55], pitch: 7.9, paint: RUST, edge: CREAM, edgeH: .1, topCol: rgb(0xa9714f), bot: 'slat', botCol: rgb(0xc39a6c), light: 'dash', rib: .13, depth: 5.6 });
  yield;
  const back = (a: number) => (side ? tf.s > 0 ? tf.d(side.L(tf.a(a))) : tf.d(side.R(tf.a(a))) : -13);
  yield;
  yield* b.sp.rigidly(tf.a(-79), function* () {
    // ---- station house of brick with a wide hip roof of metal, a glazed middle and a porch to the street
    const f = Math.min(back(-92), back(-79), back(-66)) - .12, r = f - 16.4; w.solid([-93, -65], [r, f + .4]);
    yield;
    w.hall({ a: [-93, -65], d: [r, f], y: H, h: 3.3, low: -1.6, sides: { N: 'band', S: 'band', E: 'wall', W: 'wall' }, mat: 'brick', col: BR, us: .5, frame: P.white, roof: CREAM, th: .3, over: [.9, .9, .9, .9], seed: 6, doors: [{ dir: 'S', at: -82, w: 3 }, { dir: 'S', at: -75, w: 3 }, { dir: 'N', at: -79, w: 3.4 }], plant: false, bay: 2.1 });
    yield;
    { const t = H + 3.6, R = 2, x0 = -93.9, x1 = -64.1, y0 = r - .9, y1 = f + .9, m = (y0 + y1) / 2, k = 5.4, c = { col: RUST }; w.quad('corr', [y1, t, x0], [y1, t, x1], [m, t + R, x1 - k], [m, t + R, x0 + k], { ...c, uv: [0, 0, 30, 8] }); w.quad('corr', [y0, t, x1], [y0, t, x0], [m, t + R, x0 + k], [m, t + R, x1 - k], { ...c, uv: [0, 0, 30, 8] }); w.quad('corr', [y0, t, x0], [y1, t, x0], [m, t + R, x0 + k], [m, t + R, x0 + k], { ...c, uv: [0, 0, 18, 8] }); w.quad('corr', [y1, t, x1], [y0, t, x1], [m, t + R, x1 - k], [m, t + R, x1 - k], { ...c, uv: [0, 0, 18, 8] }); rbox('paint', m, t + R - .06, -79, .24, .16, 30 - 2 * k, CREAM, .04); }
    yield;
    for (const [d, s] of [[f - 4, 'W'], [f - 12, 'W'], [f - 4, 'E'], [f - 12, 'E']] as const) { const a = s === 'W' ? -93.03 : -64.97; w.face('win', s, d, H + 1.8, a, 2.2, 1.5, { col: rgb(0x34424a) }); for (const x of [-1.1, 0, 1.1]) rbox('paint', d + x, H + 1.05, a, .08, 1.5, .1, P.white, .01); rbox('conc', d, H + .96, a, 2.5, .1, .24, P.pale, .01); } sign(['E', f - 8, H + 2.95, -64.9, 6, .46], V.name, .6); sign(['W', f - 8, H + 2.95, -93.1, 6, .46], V.name, .6);
    yield;
    span('paint', [r - 4, r - .7], [H + 2.95, H + 3.2], [-83.5, -74.5], RUST); sign(['N', r - 4.05, H + 3.55, -79, 7, .62], V.red, .95); for (const a of [-83, -75]) rbox('brick', r - 3.6, -.8, a, .5, 4.5, .5, BR, .015);
    // street side: paved court one flight above the door, seats, motorcycles, bus stop
    yield;
    const g = Math.max(H, G(r - 6, -79)); w.sheet('wsl', [-97, -60], [r - 10, r - .1], rgb(0xcbbfa9), .55, { f: (d, a) => (Math.abs(a + 79) < 4.6 && d > r - 4.6 ? H + .02 : Math.max(H + .02, G(d, a) + .13)), step: 1.6, hole: false }); w.cut([-96, -61], [r - 9, r - .1]); w.steps(r - 4.4, r - 6, [-83.4, -74.6], H, g + .1, CREAM); for (const a of [-83.3, -74.7]) w.rail([[r - 4.4, H, a], [r - 6, g + .1, a]], .95, [.95], 2, RUST);
    yield;
    w.totem(r - 8.6, -72); w.board(r - 5, -70, 'N', V.map); w.bench(r - 5, -90, -1); w.bench(r - 5, -66, -1); w.bin(r - 6, -86.5); for (const a of [-94.5, -86, -62.5]) w.tree(r - 7.6, a, .9); w.lamp(r - 8.6, -80, undefined, 5.2); w.racks(r - 3, -70.5, 5);
    yield;
    if (q) for (let i = 0; i < 5; i++) { const d = r - 9, a = -91.5 + i * 1.15, y = G(d, a) + .08; for (const z of [-.62, .62]) w.add('paint', w.wheel, d + z, y + .31, a, { col: P.dark, sc: [.95, .95, 2.4] }); rbox('paint', d, y + .32, a, .95, .34, .26, [rgb(0x2a3f66), P.dark, P.red, rgb(0x5a5f62), rgb(0x2a3f66)][i], .08); rbox('paint', d - .2, y + .68, a, .62, .1, .28, P.dark, .04); w.beam('paint', [d + .5, y + .34, a], [d + .3, y + 1.02, a], .06, .06, P.steel); rbox('paint', d + .28, y + 1, a, .05, .05, .66, P.dark, .015); }
    yield;
    w.folk(r - 7, G(r - 7, -76) + .09, -76, 1.2); w.folk(r - 8, G(r - 8, -66) + .09, -66, 0, [r - 8, -92]);
  });
  // ---- beside the platform: stone for the dead of 2004 in a small garden, stair tower of the shops
  yield;
  yield* b.sp.rigidly(tf.a(-52), function* () {
    const d = back(-54) - 2.6, a = -57, y = Math.max(H, G(d, a)); w.solid([-63, -51], [d - 2.4, back(-54) + .3]); w.sheet('wsl', [-63, -51], [d - 2.6, back(-52)], rgb(0xcbbfa9), .55, { f: () => y + .02 }); rbox('conc', d - .5, y, a, 2.2, .24, 5.4, P.pale, .03); rbox('stone', d - 1, y + .24, a, .5, 2.3, 2.7, rgb(0x55585a), .03); sign(['S', d - .73, y + 1.55, a, 2.1, 1.28], V.mem, .35); for (let i = 0; i < 8; i++) plant('bush', d + .1, y + .2, a - 2.1 + i * .6, i % 3 ? P.leaf : rgb(0xc98a92), .42); for (const x of [-61.6, -52.4]) plant('hedge', d - 1.4, y, x, P.leaf, [1, .9, .7]);
  });
  yield;
  b.sp.rigid(tf.a(-30), () => { const f = Math.min(back(-37), back(-30), back(-22)) - .5; w.bld({ a: [-37, -22.4], d: [f - 3, f], y0: 0, h: 7.4, floors: 2, wall: 'brick', tint: BR, base: rgb(0xb9b3a6), trim: CREAM, roof: 'flat', win: 'band' }); sign(['S', f + .06, 5.3, -29.7, 6, .46], V.name, .5); });
  // ---- along the curve: low wall and shrubs behind the side platform, fence and pines on the open side
  yield;
  for (let a = -20; a < 84; a += 5.2) { const d = back(Math.min(a, 82)) - .75, y = G(d, a); span('brick', [d - .12, d + .12], [y - .5, Math.max(1.2, y + .5)], [a, a + 5.24], BR, { us: .5 }); span('conc', [d - .18, d + .18], [Math.max(1.2, y + .5), Math.max(1.2, y + .5) + .1], [a, a + 5.24], P.pale); if (q) plant('bush', d - 1.1, G(d - 1.1, a), a + 2, a % 3 > 1 ? P.leaf : P.olive, [1, 1.05, 2]); }
  yield;
  w.fence([18.6, -128], [18.6, 128], 2, RUST); if (q) for (let a = -126; a < 126; a += 3.7) { const k = Math.abs(Math.round(a * 1.9)) % 7; if (k < 5) plant('bush', 20 + k * .4, G(20 + k * .4, a), a, k > 2 ? P.olive : P.leaf, [1.2, .7 + k * .14, 1.7]); if (k === 3) plant('tree', 25 + (Math.round(a) & 3), G(26, a), a + 1, P.leaf, .85 + (Math.round(a) & 1) * .1); }
}
