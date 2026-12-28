import { rgb } from './geo';
import type { Env } from './furnish';
import { P, V, east, platAt, roof } from './east';

/*
 * Torrejón de Ardoz. From the open map: outlines, tracks, footbridge, streets, car parks, shops of Plaza de España. From the press on the works of
 * 2014-2015: the central platform widened from 5.20 to 8.20 m, a new underpass to it with lifts, the hall rebuilt and the footbridge renewed, open to
 * the car park on the north side. Materials and colours are estimates: no photograph was at hand. Frame: C-7 towards Madrid, a ahead, d to the right.
 */
export function* torrejon(e: Env): Generator<void, void> {
  const w = east(e, { name: 'Torrejón de Ardoz', lines: ['C2', 'C7'], way: 'Andenes y aparcamiento', shops: [['El Doble', '#5a2f22', '#f4e7cf'], ['Horno Artesano', '#e9d9b8', '#6b3a1e'], ['Prensa  Revistas', '#24507e', '#ffffff']] }), { b, tf, q } = e, { span, rbox, box, sign, G, plant } = w, H = .68;
  yield;
  const WINE = rgb(0x8f1f33), CREAM = rgb(0xe9e1cf), mid = platAt(e, 5.8), side = platAt(e, 22, -60);
  // broad roof over the wide island: a raised middle between two sloping wings on a double row of posts; the side platform has the same wings on brick piers
  yield;
  roof(e, mid, [-50, 62], { prof: [[0, 4.28], [.26, 4.62], [.27, 5.02], [.73, 5.02], [.74, 4.62], [1, 4.28]], th: .13, post: 'round', t: [.26, .74], pitch: 8.4, paint: WINE, edge: WINE, edgeH: .14, topCol: rgb(0xc3c6c2), bot: 'paint', botCol: rgb(0xefece3), light: 'line', rib: .14 });
  yield;
  roof(e, side, [-96, -34], { prof: [[0, 4.3], [.5, 4.62], [1, 4.4]], th: .14, post: 'pier', t: [.62], pitch: 7.8, paint: WINE, base: [1, .93, .85], edge: WINE, edgeH: .12, topCol: rgb(0xc3c6c2), bot: 'paint', botCol: rgb(0xefece3), light: 'line', rib: .12 });
  yield;
  yield* b.sp.rigidly(tf.a(0), function* () {
    // ---- station house on the south side, one step above the platform, in two parts
    w.solid([-101.5, -14], [25.6, 41]); const Y = H; void Y;
    yield;
    w.hall({ a: [-86, -54], d: [26, 40.2], y: H, h: 4.5, low: -1.4, sides: { N: 'glass', S: 'glass', E: 'wall', W: 'wall' }, mat: 'brick', col: [1, .93, .85], us: .5, frame: P.white, roof: WINE, th: .62, over: [.9, 2.2, .5, .5], soffit: CREAM, seed: 4, doors: [{ dir: 'N', at: -62, w: 3 }, { dir: 'N', at: -76, w: 3 }, { dir: 'S', at: -66, w: 3.2 }] });
    yield;
    w.hall({ a: [-101.5, -86], d: [27, 39.4], y: H, h: 3.6, low: -1.4, sides: { N: 'band', S: 'band', E: 'open', W: 'wall' }, mat: 'brick', col: [1, .93, .85], us: .5, frame: P.white, roof: CREAM, th: .5, over: [.3, .3, 0, .3], seed: 9 });
    yield;
    w.hall({ a: [-54, -14], d: [25.6, 34], y: H, h: 3.5, low: -1.4, sides: { N: 'band', S: 'glass', E: 'wall', W: 'open' }, mat: 'brick', col: [1, .93, .85], us: .5, frame: P.white, roof: CREAM, th: .5, over: [.35, 1.7, .35, 0], seed: 14 });
    // short end towards the train: brick with a lit name, two high windows and an advertising case
    yield;
    for (const d of [28.2, 31.4]) { rbox('conc', d, H + 1.05, -13.98, 1.9, .1, .22, P.pale, .01); w.face('win', 'E', d, H + 1.9, -13.95, 1.7, 1.5, { col: rgb(0x34424a) }); for (const s of [-.85, 0, .85]) rbox('paint', d + s, H + 1.15, -13.94, .07, 1.5, .06, P.white, .01); } sign(['E', 29.8, H + 3.75, -13.62, 6.4, .56], V.name, .7);
    yield;
    sign(['N', 25.05, H + 4.8, -70, 9.5, .56], V.red, .95); sign(['S', 42.44, H + 4.8, -70, 10.5, .58], V.red, .95); sign(['E', 32.4, H + 4.8, -53.45, 8.6, .56], V.wide, .95); sign(['N', 25.2, H + 3.72, -34, 8.6, .4], V.name, .6);
    yield;
    for (const [i, a] of [[0, -47], [1, -37], [2, -27]] as const) w.shop('S', 34.05, a, 5.6, Math.max(H, G(35, a)), i, [WINE, rgb(0xb98a4c), rgb(0x2f5a86)][i]);
    // pavement of the square, with its trees, seats and street signs
    yield;
    const S: [number, number] = [-53, -12]; w.sheet('wsl', S, [34.2, 39.6], rgb(0xcfc4b2), .55, { up: .07 }); w.sheet('wsl', [-12, 44], [27.6, 33.6], rgb(0xc9c2b4), .55, { up: .07 }); w.kerb([33.6, -12], [33.6, 44], (d, a) => G(d, a) + .02);
    yield;
    for (let a = -48; a < -14; a += 11) { w.tree(38.2, a, .9); w.bench(36.9, a + 5.4, 1); } w.totem(37.4, -19.6); w.board(36.6, -16, 'S', V.map, 1.1, 1.5); w.bin(35.6, -22); w.shelter(33, 6, 1); w.board(32.8, 14, 'E', V.taxi, 1.1, .5); w.racks(29.6, -8, q ? 9 : 5);
    yield;
    for (let a = -4; a < 44; a += 9.5) w.tree(29.2, a + 2, .85 + (Math.round(a) % 3) * .06); for (const a of [-32, -2, 26]) w.lamp(a < -10 ? 39.2 : 33.2, a, undefined, 5.4);
    // retaining wall of brick between the street and the tracks, with a railing and ivy
    yield;
    for (let a = -13.4; a < 62; a += 6.4) { const z = Math.min(62, a + 6.4), g = G(26.6, (a + z) / 2), t = Math.max(1, g + .4); span('brick', [25.7, 26], [G(25.2, a) - .7, t], [a, z], [1, .93, .85], { us: .5 }); span('conc', [25.62, 26.08], [t, t + .12], [a, z], P.pale); w.rail([[25.85, t + .12, a + .1], [25.85, t + .12, z - .1]], 1, [.5, 1], 1.6, WINE); if (Math.round(a) % 3) plant('bush', 25.35, G(25.2, a) - .1, a + 3, P.olive, [1, .8, 2.2]); }

    // ---- north side: staff house and car park by the end of the footbridge
    yield;
    w.bld({ a: [-46.6, -27.2], d: [-39.4, -16.4], y0: 0, h: 7.2, floors: 2, wall: 'brick', tint: [1, .9, .82], base: rgb(0xb9b3a6), trim: CREAM, roof: 'hip', roofCol: rgb(0xa9583c), rise: 2.6, win: 'grid' });
    yield;
    sign(['S', -16.3, 5.1, -36.9, 7.4, .55], V.name, .5); w.sheet('wsl', [-56, -24], [-16.2, -12.6], rgb(0xc9c2b4), .55, { up: .06 }); w.sheet('wsl', [-60, -48], [-42, -12.6], rgb(0xc9c2b4), .55, { up: .06 });
    yield;
    w.fence([-5.2, -96], [-5.2, -64], 2, WINE); w.fence([-5.2, -48], [-5.2, 66], 2, WINE); if (q) for (let a = -92; a < 64; a += 3.1) if ((a < -66 || a > -46) && a < 58) plant('bush', -6.6 - (a % 2) * .2, G(-6.6, a), a, a % 5 > 2 ? P.leaf : P.olive, [.85, .75 + (Math.abs(Math.round(a)) % 4) * .1, 1.5]);
    yield;
    for (const a of [-54, -26, -8]) w.tree(-12.4 - (a === -54 ? 9 : 0), a, .95); w.totem(-15, -50.6, undefined, 5.6); w.board(-17, -49, 'N', V.map); w.racks(-14.2, -44, 5); w.lamp(-13.2, -47, undefined, 5.4); w.lamp(-13.2, -24, undefined, 5.4); w.bench(-14.6, -31, 1);
    yield;
    if (q) for (const [a, d] of [[14, -14], [24, -17], [30, -10], [6, -24], [-14, -24], [-6, -31], [2, -11], [19, -9]] as const) plant('tree', d, G(d, a), a, P.leaf, .8 + (a & 3) * .08);
    // equipment cabin of the railway in the angle of the branch line
    yield;
    rbox('conc', -13.4, G(-13.4, -16) - .4, -16, 2.8, .55, 6.4, P.pale, .03); rbox('conc', -13.4, G(-13.4, -16), -16, 2.5, 2.7, 6, CREAM, .03); rbox('paint', -13.4, G(-13.4, -16) + 2.7, -16, 2.8, .14, 6.3, rgb(0x8b9192), .03); w.face('win', 'S', -12.13, G(-13.4, -16) + 1.15, -17.6, 1, 2.1, { col: rgb(0x6f7a7e) });
    // people in the square
    yield;
    w.folk(36, Math.max(H, G(36, -33)) + .08, -33, 1.2); w.folk(36.4, G(36.4, -28) + .08, -28, 3, [36.4, -50]); w.folk(31, G(31, 5) + .1, 5, 1.6); w.folk(-14.4, G(-14.4, -40) + .08, -40, 0, [-14.4, -20]); void box;
  });
}
