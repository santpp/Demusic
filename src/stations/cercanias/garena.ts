import { rgb } from './geo';
import type { Env } from './furnish';
import { P, V, east, platAt, roof } from './east';
import { rodT } from './west';

/*
 * La Garena. From the open map: a single island platform with a roof over its whole width (a -83 to 85), the station house shaped like a slice of a circle with its
 * straight side to the tracks, the passage at a -31 between the street on the north and the park on the south, the paths and both car parks. Halt opened in
 * 2004. Materials and colours are estimates: no photograph was at hand. Frame: C-7 towards Madrid, a ahead, d to the right.
 */
export function* garena(e: Env): Generator<void, void> {
  const w = east(e, { name: 'La Garena', lines: ['C2', 'C7'], way: 'Paso inferior  Andén' }), { b, tf, q } = e, { rbox, sign, G, plant, prism, glaze } = w, H = .68;
  yield;
  const TEAL = rgb(0x2b7f8c), ZINC = rgb(0xb3babd), pl = platAt(e, -7.5), arc = Array.from({ length: 13 }, (_, i): [number, number] => { const t = i / 12; return [t, 4.15 + Math.sin(Math.PI * t) * .95]; });
  // one long barrel roof across the island, carried by two rows of white posts
  yield;
  roof(e, pl, [-83, 85], { prof: arc, th: .12, post: 'round', t: [.25, .75], pitch: 9.3, paint: P.white, edge: TEAL, edgeH: .1, topCol: ZINC, botCol: rgb(0xe9ecea), light: 'line', smooth: true, rib: .14 });
  yield;
  yield* b.sp.rigidly(tf.a(0), function* () {
    // ---- the house: straight glass along the tracks, a curved front to the park, a thin roof that reaches far out over the entrance
    const y = -.35, n = q ? 18 : 8, O: [number, number][] = [[12.6, 7]]; for (let i = 0; i <= n; i++) { const t = i / n, a = 7 - 76 * t; O.push([12.6 + 17.8 * Math.pow(Math.sin(Math.PI * t), .82), a]); } O.splice(1, 1); O.pop(); O.push([12.6, -69]);
    yield;
    prism(O, -1.6, y, 'conc', P.pale, { out: .5, us: .3, top: ['conc', P.pale, 1] }); prism(O, y, y + .55, 'wbk', rgb(0xd6d3c8), { us: .5 }); glaze(O, y + .55, y + 4.3, P.white, { bay: 1.9, seed: 9, rails: [y + .6, y + 2.75, y + 4.25] }); prism(O, y + 4.3, y + 4.72, 'paint', TEAL, { out: 1.35, top: ['corr', ZINC, 8], bot: ['slat', rgb(0xe6e4dc), 14] });
    yield;
    { const L: [number, number][] = [[14.5, -8], [21, -16], [23.5, -31], [21, -46], [14.5, -54]]; glaze(L, y + 4.7, y + 6.1, P.white, { bay: 1.8, seed: 30 }); prism(L, y + 6.1, y + 6.45, 'paint', ZINC, { out: .8, top: ['corr', ZINC, 6], bot: ['paint', P.white, 1] }); }
    yield;
    for (const [d, a, dir, W] of [[30.62, -31, 'S', 4.4], [12.5, -31, 'N', 3.4]] as const) { const s = dir === 'S' ? 1 : -1; w.face('win', dir, d + s * .05, y + 1.35, a, W, 2.6, { col: rgb(0x2c3a42) }); for (let i = 0; i <= 4; i++) rbox('paint', d + s * .1, y, a - W / 2 + W * i / 4, .1, 2.7, .1, P.dark, .01); rbox('paint', d + s * (dir === 'S' ? 1.4 : .3), y + 2.7, a, dir === 'S' ? 2.8 : .5, .16, W + .8, TEAL, .03); sign([dir, d + s * (dir === 'S' ? 2.86 : .7), y + 3.3, a, 6.2, .7], V.red, .95, P.dark, .12); }
    yield;
    sign(['N', 11.1, y + 4.51, -31, 6, .38], V.name, .8); for (const a of [-6, -56]) w.add('paint', rodT, 11.6, y - .4, a, { sc: [.09, 4.7, .09], col: P.white });
    // ---- forecourt towards the park, avenue of trees to the roundabout, bicycle stands
    yield;
    w.sheet('wsl', [-46, -16], [30, 38], rgb(0xcfc7b7), .55, { up: .07 }); w.sheet('wsl', [-34, -26.5], [38, 58], rgb(0xcfc7b7), .55, { up: .07 }); for (const [A, B] of [[[31.4, -17], [20.2, 41]], [[31.4, -45], [20.6, -100]]] as const) { const L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.round(L / 3), x = (B[1] - A[1]) / L * 1.25, z = -(B[0] - A[0]) / L * 1.25, p = (i: number, k: number): [number, number, number] => { const d = A[0] + (B[0] - A[0]) * i / n + x * k, a = A[1] + (B[1] - A[1]) * i / n + z * k; return [d, G(d, a) + .07, a]; }; for (let i = 0; i < n; i++) w.quad('wsl', p(i, -1), p(i, 1), p(i + 1, 1), p(i + 1, -1), { col: rgb(0xcfc7b7), uv: [0, i * 1.65, 1.4, i * 1.65 + 1.65] }); } w.totem(35.6, -40.6); w.board(34, -44, 'S', V.map); w.racks(33.4, -22, q ? 8 : 5); w.bench(36.4, -36, 1); w.bench(36.4, -19, 1); w.bin(34.4, -25.4); for (const a of [-44, -18]) w.lamp(36.8, a, undefined, 5.4);
    yield;
    for (let d = 41; d < 58; d += 7.5) for (const a of [-36, -24.6]) w.tree(d, a, .92); for (const d of [44.5, 52]) w.lamp(d, -26, undefined, 5.2); for (let a = 13; a < 40; a += 8.5) w.tree(17.4, a, .85); if (q) for (let i = 0; i < 26; i++) { const t = i / 25, a = 4 - 70 * t, d = 15.6 + 17.8 * Math.pow(Math.sin(Math.PI * t), .82); if (Math.abs(a + 31) > 9) plant('bush', d + .6, G(d, a), a, i % 3 ? P.leaf : P.olive, [1.2, .7 + (i % 4) * .1, 1.7]); }
    // north entrance of the passage at the street: ramp between low walls under a small glass roof
    yield;
    { const a = -31, d = -24, g = G(d - 3, a); w.sheet('wsl', [-36, -26], [-33, -20.6], rgb(0xcfc7b7), .55, { up: .07 }); for (const s of [-1, 1]) { rbox('wbk', d + 1, g - .6, a + s * 1.9, 5.6, 1.6, .25, rgb(0xd6d3c8), .02); w.beam('paint', [d - 1.8, g + 1.05, a + s * 1.9], [d + 3.8, g + 1.05, a + s * 1.9], .06, .06, TEAL); for (const x of [-1.5, 1, 3.5]) rbox('paint', d + x, g + 1, a + s * 1.9, .09, 1.7, .09, P.white, .01); } w.quad('paint', [d - 1.6, g + .09, a - 1.76], [d + 3.8, g + .09, a - 1.76], [d + 3.8, g + .09, a + 1.76], [d - 1.6, g + .09, a + 1.76], { col: [.05, .05, .055] }); rbox('paint', d + 1, g + 2.7, a, 6.6, .16, 4.8, TEAL, .04); sign(['N', d - 2.36, g + 3.15, a, 4.4, .58], V.red, .95, P.dark, .12); w.totem(-28.4, -37.6, undefined, 6); w.lamp(-30, -25, undefined, 5.2); w.bench(-29, -34.4, -1); for (const x of [-42, -21, -13]) w.tree(-27, x, .9); }
    yield;
    w.folk(33, G(33, -30) + .08, -30, 1); w.folk(35, G(35, -27) + .08, -27, 0, [35, -44]); w.folk(-29, G(-29, -29) + .08, -29, 2.4);
  });
  // ---- fences and shrubs on both sides of the four tracks
  yield;
  w.fence([-19.8, -124], [-19.8, -37], 2, TEAL); w.fence([-19.8, -25], [-19.8, 124], 2, TEAL); w.fence([11.6, 10], [11.6, 124], 2, TEAL); w.fence([11.6, -124], [11.6, -71], 2, TEAL);
  yield;
  if (q) for (let a = -122; a < 122; a += 3.6) { const k = Math.abs(Math.round(a * 1.7)) % 6; if (a < -38 || a > -24) { plant('bush', -21.2 - k * .1, G(-21.3, a), a, k > 2 ? P.olive : P.leaf, [1.2, .75 + k * .12, 1.9]); if (k === 4) plant('tree', -24.4, G(-24.4, a), a + 1, P.leaf, .85); } if (a > 11 || a < -72) { plant('bush', 13, G(13, a), a, k > 3 ? P.leaf : P.olive, [1.1, .8 + k * .1, 1.8]); if (k === 2) plant('tree', 16, G(16, a), a, P.leaf, .88); } }
}
