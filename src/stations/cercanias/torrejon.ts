import { rgb } from './geo';
import type { Env } from './furnish';
import { P, V, east, platAt, roof } from './east';
import { floor } from './floors';
import { rodT } from './west';

/*
 * Torrejón de Ardoz. From the open map: outlines, tracks, footbridge, streets, car parks, shops of Plaza de España. From the press on the works of
 * 2014-2015: the central platform widened from 5.20 to 8.20 m, a new underpass to it with lifts, the hall rebuilt and the footbridge renewed, open to
 * the car park on the north side. After five photographs of 2014-2015 and the aerial
 * one: roofs of 40 and 63 m over the island in dark grey steel with an arched broken line of rods, footbridge of light grey lattice from an upper brick storey beside a square tower,
 * two brick piers with stairs and a ramp in two runs on round pillars in the north. Heights are estimates. Frame: C-7 towards Madrid, a ahead, d to the right.
 */
export function* torrejon(e: Env): Generator<void, void> {
  const w = east(e, { name: 'Torrejón de Ardoz', lines: ['C2', 'C7'], way: 'Andenes y aparcamiento', shops: [['El Doble', '#5a2f22', '#f4e7cf'], ['Horno Artesano', '#e9d9b8', '#6b3a1e'], ['Prensa  Revistas', '#24507e', '#ffffff']] }), { b, tf, q } = e, { span, rbox, box, sign, G, plant } = w, H = .68;
  yield;
  const WINE = rgb(0x8f1f33), CREAM = rgb(0xcfc3ad), ANTH = rgb(0x4b5155), FASC = rgb(0x5f564e), BR: [number, number, number] = [1.3, 1.06, .92], RAIL = rgb(0x2a55a0), LIGHT = rgb(0xd9dedf), mid = platAt(e, 5.8), side = platAt(e, 22, -60);
  // roofs over the island on both sides of the footbridge; a flat one along the house at the side platform
  floor(e, { kerb: '#cfc8bd', stud: ['#d2cabc', .4], pave: [182, 164, 152], size: [.4, .2], all: true });
  yield;
  for (const a of [[-101, -61.4], [-53.4, 9.6]] as [number, number][]) { roof(e, mid, a, { prof: [[0, 4.35], [.25, 4.75], [.5, 4.95], [.75, 4.75], [1, 4.35]], th: .07, post: 'square', t: [.2, .8], pitch: 7.4, paint: ANTH, edge: ANTH, edgeH: .12, topCol: LIGHT, bot: 'corr', glow: .16, botCol: rgb(0xe4eaeb), light: 'dash', rib: .16, ribs: 2, truss: .42 }); yield; }
  roof(e, side, [-96, -14.5], { prof: [[0, 4.2], [1, 4.36]], th: .2, post: 'square', t: [.8], pitch: 8.2, paint: ANTH, edge: FASC, edgeH: .2, topCol: CREAM, bot: 'slat', botCol: rgb(0xb7a68c), light: 'line', rib: 0 });
  yield;
  yield* b.sp.rigidly(tf.a(0), function* () {
    // ---- station house on the south side, one step above the platform, in two parts
    w.solid([-101.5, -14], [25.6, 41]); const Y = H; void Y;
    yield;
    w.hall({ a: [-86, -54], d: [26, 40.2], y: H, h: 4.5, low: -1.4, sides: { N: 'glass', S: 'glass', E: 'wall', W: 'wall' }, mat: 'brick', col: BR, us: .5, frame: P.white, roof: FASC, th: .62, over: [.9, 2.2, .5, .5], soffit: CREAM, seed: 4, doors: [{ dir: 'N', at: -62, w: 3 }, { dir: 'N', at: -76, w: 3 }, { dir: 'S', at: -66, w: 3.2 }] });
    yield;
    w.hall({ a: [-101.5, -86], d: [27, 39.4], y: H, h: 3.6, low: -1.4, sides: { N: 'band', S: 'band', E: 'open', W: 'wall' }, mat: 'brick', col: BR, us: .5, frame: P.white, roof: FASC, th: .5, over: [.3, .3, 0, .3], seed: 9 });
    yield;
    w.hall({ a: [-54, -14], d: [25.6, 34], y: H, h: 3.5, low: -1.4, sides: { N: 'wall', S: 'glass', E: 'wall', W: 'open' }, mat: 'brick', col: BR, us: .5, frame: P.white, roof: FASC, th: .5, over: [.35, 1.7, .35, 0], seed: 14 });
    // short end towards the train: brick with a lit name, two high windows and an advertising case
    yield;
    for (const d of [28.2, 31.4]) { rbox('conc', d, H + 1.05, -13.98, 1.9, .1, .22, P.pale, .01); w.face('win', 'E', d, H + 1.9, -13.95, 1.7, 1.5, { col: rgb(0x34424a) }); for (const s of [-.85, 0, .85]) rbox('paint', d + s, H + 1.15, -13.94, .07, 1.5, .06, P.white, .01); } sign(['E', 29.8, H + 3.75, -13.62, 6.4, .56], V.name, .7);
    yield;
    sign(['N', 25.05, H + 4.8, -70, 9.5, .56], V.red, .95); sign(['S', 42.44, H + 4.8, -70, 10.5, .58], V.red, .95); sign(['N', 25.2, H + 3.72, -34, 8.6, .4], V.name, .6);
    yield;
    for (const [i, a] of [[0, -47], [1, -37], [2, -27]] as const) w.shop('S', 34.05, a, 5.6, Math.max(H, G(35, a)), i, [WINE, rgb(0xb98a4c), rgb(0x2f5a86)][i]);
    // upper storey where the footbridge arrives, its square tower and the slanting roof of grey sheet over the hall
    yield;
    { const Y0 = H + 4.6, Y1 = 9.9; w.prism([[26.2, -60], [26.2, -49], [36.5, -49], [36.5, -60]], Y0, Y1, 'brick', BR, { us: .5, top: ['conc', CREAM, 1] }); w.prism([[26.2, -60], [26.2, -49], [36.5, -49], [36.5, -60]], Y1, Y1 + .4, 'paint', FASC, { out: .5, top: ['conc', CREAM, 1], bot: ['paint', FASC, 1] }); for (const [d, a] of [[-1, -51.4], [29, 0], [32.6, 0]] as const) d < 0 ? w.face('win', 'N', 26.17, 8.6, a, 2.6, 1.3, { col: P.glass }) : w.face('win', 'E', d + 3, 8.6, -48.97, 2.4, 1.3, { col: P.glass });
      span('brick', [26.6, 30.6], [Y1, 14.6], [-53, -49], BR, { us: .5 }); span('conc', [26.5, 30.7], [14.6, 14.85], [-53.1, -48.9], P.pale); span('conc', [26.3, 30.7], [H - 1.2, H + .4], [-49.02, -48.9], P.pale);
      const y = (d: number) => H + 5.1 + (36.4 - d) * .26, a0 = -77, a1 = -60.2, C = rgb(0x6b7272); w.quad('corr', [26.6, y(26.6), a0], [26.6, y(26.6), a1], [36.4, y(36.4), a1], [36.4, y(36.4), a0], { col: C, uv: [0, 0, 16, 9] }); w.quad('corr', [26.6, H + 4.9, a1], [26.6, H + 4.9, a0], [26.6, y(26.6), a0], [26.6, y(26.6), a1], { col: C, uv: [0, 0, 16, 2] }); w.quad('corr', [26.6, H + 4.9, a0], [36.4, H + 4.9, a0], [36.4, y(36.4), a0], [26.6, y(26.6), a0], { col: C, uv: [0, 0, 9, 2] }); }
    // pavement of the square, with its trees, seats and street signs
    yield;
    const S: [number, number] = [-53, -12]; w.sheet('wsl', S, [34.2, 39.6], rgb(0xcfc4b2), .55, { up: .07 }); w.sheet('wsl', [-12, 44], [27.6, 33.6], rgb(0xc9c2b4), .55, { up: .07 }); w.kerb([33.6, -12], [33.6, 44], (d, a) => G(d, a) + .02);
    yield;
    for (let a = -48; a < -14; a += 11) { w.tree(38.2, a, .9); w.bench(36.9, a + 5.4, 1); } w.totem(37.4, -19.6); w.board(36.6, -16, 'S', V.map, 1.1, 1.5); w.bin(35.6, -22); w.shelter(33, 6, 1); w.board(32.8, 14, 'E', V.taxi, 1.1, .5); w.racks(29.6, -8, q ? 9 : 5);
    yield;
    for (let a = -4; a < 44; a += 9.5) w.tree(29.2, a + 2, .85 + (Math.round(a) % 3) * .06); for (const a of [-32, -2, 26]) w.lamp(a < -10 ? 39.2 : 33.2, a, undefined, 5.4);
    // retaining wall of brick between the street and the tracks, with a railing and ivy
    yield;
    for (let a = -13.4; a < 62; a += 6.4) { const z = Math.min(62, a + 6.4), g = G(26.6, (a + z) / 2), t = Math.max(1, g + .4); span('brick', [25.7, 26], [G(25.2, a) - .7, t], [a, z], BR, { us: .5 }); span('conc', [25.62, 26.08], [t, t + .12], [a, z], P.pale); w.rail([[25.85, t + .12, a + .1], [25.85, t + .12, z - .1]], 1, [.5, 1], 1.6, P.steel); if (Math.round(a) % 3) plant('bush', 25.35, G(25.2, a) - .1, a + 3, P.olive, [1, .8, 2.2]); }

    // ---- north side: staff house and car park by the end of the footbridge
    yield;
    w.bld({ a: [-46.8, -27.4], d: [-36.8, -16.6], y0: 0, h: 6.4, floors: 2, wall: 'brick', tint: BR, base: rgb(0xb9b3a6), trim: P.pale, roof: 'flat', roofCol: rgb(0xe2e3df), win: 'grid' });
    yield;
    // stairs between two brick piers and the ramp in two runs, up to the footbridge
    { const T = 6.67, g = G(-15, -57) + .06, m = (g + T) / 2, pier = (d: [number, number], a: [number, number]) => { span('conc', d, [g - 1.5, g + 1.3], a, P.conc, { us: .3 }); span('brick', d, [g + 1.3, 10.6], a, BR, { us: .5 }); }, slab = (d: [number, number], y: number, a: [number, number]) => span('conc', d, [y - .28, y], a, P.conc, { us: .3 });
      pier([-16.8, -11.8], [-62.8, -61.3]); pier([-18, -14.8], [-54, -52.4]); w.flight(-15.7, -61.3 + 1.1 + (m - g) * 1.75, -1, g, m, 1.8); w.flight(-13.6, -60.2, 1, m, T, 1.8); slab([-16.7, -12.6], m, [-61.3, -60.1]); slab([-14.6, -12.5], T, [-60.2 + (T - m) * 1.75 - .02, -52.4]); slab([-12.7, -11.1], T, [-57.4, -52.4]); w.rail([[-11.15, T, -54.6], [-11.15, T, -52.5]], 1.1, [.35, .7, 1.1], 1, RAIL); w.rail([[-12.6, T, -57.3], [-12.6, T, -55]], 1.1, [.35, .7, 1.1], 1, RAIL);
      span('corr', [-17, -11.4], [9.9, 10], [-61.3, -52.6], rgb(0xd8d0b4), { us: 1 }); for (const d of [-16.6, -14.2, -11.8]) box('paint', d, 9.72, -57, .12, .18, 8.7, P.dark); sign(['N', -18.05, 4.2, -53.2, 1.3, 1.3], V.ring, .9);
      yield;
      const run = (d: number, a0: number, y0: number, a1: number, y1: number) => { const n = q ? 8 : 4; w.beam('paint', [d, y0 - .2, a0], [d, y1 - .2, a1], 2.3, .34, rgb(0x7d7a75)); w.beam('conc', [d, y0 + .01, a0], [d, y1 + .01, a1], 2.1, .1, P.conc); for (const x of [-1.1, 1.1]) { const D = d + x; w.beam('paint', [D, y0 + 1.15, a0], [D, y1 + 1.15, a1], .11, .11, RAIL); w.quad('mesh', [D, y0 + .1, a0], [D, y1 + .1, a1], [D, y1 + 1.1, a1], [D, y0 + 1.1, a0], { col: P.steel, uv: [0, 0, 37, 1] }); for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, y = y0 + (y1 - y0) * i / n; box('paint', D, y, a, .06, 1.15, .06, P.steel); } } for (let i = 0; i < 4; i++) { const u = (i + .5) / 4, a = a0 + (a1 - a0) * u, y = y0 + (y1 - y0) * u, h = G(d, a); if (y - h > 1) { w.add('conc', rodT, d, h - .2, a, { sc: [.32, y - h - .1, .32], col: P.pale }); box('conc', d, h - .4, a, 1.3, .8, 1.3, P.pale); } } };
      const e1 = G(-10.6, -50) + .08, h = (T + e1) / 2; run(-13.6, -52.4, T, -16, h); run(-10.7, -51, e1, -16, h); slab([-14.8, -9.5], h, [-16, -13.8]); w.rail([[-14.7, h, -16], [-14.7, h, -13.9], [-9.6, h, -13.9], [-9.6, h, -16]], 1.15, [.35, .75, 1.15], 1, RAIL); for (const d of [-13.4, -10.8]) w.add('conc', rodT, d, G(d, -15) - .2, -14.9, { sc: [.32, h - G(d, -15), .32], col: P.pale }); }
    yield;
    w.sheet('wsl', [-66, -47.4], [-42, -8.4], rgb(0xc9c2b4), .55, { up: .06 });
    yield;
    w.fence([-5.2, -96], [-5.2, -61], 2, P.steel); w.fence([-5.2, -51], [-5.2, 66], 2, P.steel); if (q) for (let a = -92; a < 64; a += 3.1) if ((a < -66 || a > -46) && a < 58) plant('bush', -6.6 - (a % 2) * .2, G(-6.6, a), a, a % 5 > 2 ? P.leaf : P.olive, [.85, .75 + (Math.abs(Math.round(a)) % 4) * .1, 1.5]);
    yield;
for (const [d, a] of [[-10.6, -68], [-26, -56], [-20.5, -16], [-27, -18], [-34, -22]] as const) w.tree(d, a, .95); w.totem(-21, -49.6, undefined, 5.6); w.racks(-30, -49.4, 5); w.lamp(-19, -64.6, undefined, 5.4); w.bench(-24, -49.4, 1);
    yield;
    if (q) for (const [a, d] of [[14, -14], [24, -17], [30, -10], [6, -24], [-6, -31], [2, -11], [19, -9]] as const) plant('tree', d, G(d, a), a, P.leaf, .8 + (a & 3) * .08);
    // equipment cabin of the railway in the angle of the branch line
    yield;
    rbox('conc', -24, G(-24, 16) - .4, 16, 2.8, .55, 6.4, P.pale, .03); rbox('conc', -24, G(-24, 16), 16, 2.5, 2.7, 6, CREAM, .03); rbox('paint', -24, G(-24, 16) + 2.7, 16, 2.8, .14, 6.3, rgb(0x8b9192), .03); w.face('win', 'S', -22.73, G(-24, 16) + 1.15, 14.4, 1, 2.1, { col: rgb(0x6f7a7e) });
    // people in the square
    yield;
    w.folk(36, Math.max(H, G(36, -33)) + .08, -33, 1.2); w.folk(36.4, G(36.4, -28) + .08, -28, 3, [36.4, -50]); w.folk(31, G(31, 5) + .1, 5, 1.6); w.folk(-22, G(-22, -52) + .08, -52, 0, [-38, -54]); void box;
  });
}
