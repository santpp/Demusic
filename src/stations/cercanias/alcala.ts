import { type P3, rgb } from './geo';
import { C } from './kit';
import type { Env } from './furnish';
import { P, V, east, platAt, roof } from './east';

/*
 * Alcalá de Henares. Tracks, footbridge and square from the open map; from the aerial photograph the house of 40 m with a flat sand-coloured roof, the
 * lower hall of 21 m with a white ribbed roof beside it, the solar panels and the long roofs; from Adif's works notice the brick house of two floors that stays, the new hall and lifts. Plaza 11 de Marzo, with
 * the memorial, lies west of it. Materials and colours are estimates: no photograph was at hand. Frame: C-7 towards Madrid, a ahead, d to the right.
 */
export function* alcala(e: Env): Generator<void, void> {
  const w = east(e, { name: 'Alcalá de Henares', lines: ['C2', 'C7'], memorial: ['11 M', 'En memoria de las', 'víctimas del 11 de', 'marzo de 2004'], way: 'Andenes 1 a 6' }), { b, tf, q } = e, { quad, beam, box, rbox, span, face, wall, G, sign, F } = w, H = .68;
  yield;
  const main = platAt(e, -6.6), mid = platAt(e, 3.7), far = platAt(e, 19.5), TILE = rgb(0xb0603f), STONE = rgb(0xd8d2c4), GREEN = rgb(0x2f4a43);
  // the two islands: broad pitched sheets on forked posts; along the house a slim flat roof hung in front of the wall
  yield;
  for (const [p, x] of [[mid, [-30.6, 98]], [far, [-60, 42]]] as const) roof(e, p, x as [number, number], { prof: [[0, 4.55], [.5, 4.18], [1, 4.55]], th: .16, post: 'fork', t: [.5], pitch: 9.2, paint: GREEN, edge: P.white, edgeH: .1, topCol: rgb(0xd3d3cd), botCol: rgb(0xe4e1d8), light: 'line' });
  yield;
  roof(e, main, [-31, 98], { prof: [[0, 4.5], [.6, 4.62], [1, 4.7]], th: .22, post: 'twin', t: [.52], pitch: 7.8, paint: P.dark, edge: P.dark, edgeH: .06, topCol: rgb(0xd3d3cd), bot: 'slat', botCol: rgb(0xb98a5c), light: 'line', depth: 5.4, rib: 0 });

  yield;
  yield* b.sp.rigidly(tf.a(0), function* () {
    w.solid([-31, 30], [-20.6, -6.6]); const Y = H;
    // brick house of two floors under a flat roof, and the clock
    yield;
    w.bld({ a: [-10, 30], d: [-19.4, -6.6], y0: Y, h: Y + 7.6, floors: 2, wall: 'brick', tint: [1, .95, .9], trim: STONE, roof: 'flat', roofCol: rgb(0xb39d7c), win: 'arch', base: rgb(0xcfc8ba) }); span('conc', [-19.6, -6.45], [-1.6, Y], [-10, 30.2], P.pale, { us: .3 }); if (q) { for (const [d, a] of [[-17, -8], [-14.2, -2], [-13.8, 5], [-10.6, 0], [-9.4, 13], [-13.4, 21.4], [-11, 19]] as const) rbox('paint', d, Y + 7.7, a, 1.2, .8, 1.3, rgb(0xa9adad), .04); }
    yield;
    for (const [s, d] of [['S', -6.42], ['N', -19.58]] as const) { rbox('paint', d, Y + 6.4, 10, .12, 1.3, 1.3, STONE, .05); sign([s, d + (s === 'S' ? .1 : -.1), Y + 4.35, 10, 9.6, .85], V.name, .7, P.white, .08); }
    // new hall: glass between white frames under a deep flat roof
    yield;
    const x0 = -31, x1 = -10, n0 = -20.6, n1 = -6.6, T = Y + 4.3; span('conc', [n0 - .1, n1 + .1], [-1.6, Y], [x0 - .1, x1], P.pale, { us: .3 }); const glaze = (dir: 'N' | 'S' | 'W', c: number, z: number, L: number, k: number) => { const out = dir === 'S' || dir === 'W' ? (dir === 'S' ? 1 : -1) : -1, X = dir === 'W'; face('room', dir, X ? c : z, Y + 1.95, X ? z : c, L, 3.7, { col: [.42, .66, .42], uv: [k, 3.8, k + L, .1] }); face('glass', dir, X ? c : z + out * .05, Y + 1.95, X ? z + out * .05 : c, L, 3.7, { col: P.glass }); };
    yield;
    glaze('S', -20.5, n1 - .1, x1 - x0 - .4, 2); glaze('N', -20.5, n0 + .1, x1 - x0 - .4, 41); glaze('W', -13.6, x0 + .1, n1 - n0 - .4, 78);
    yield;
    const mull = (d: number, a: number, h = 4) => rbox('paint', d, Y, a, .12, h, .12, P.white, .015); for (let i = 0; i <= 10; i++) { mull(n1 - .02, x0 + .1 + i * (x1 - x0 - .2) / 10); mull(n0 + .02, x0 + .1 + i * (x1 - x0 - .2) / 10); if (i < 9) mull(n0 + .1 + i * (n1 - n0 - .2) / 8, x0 + .02); }
    yield;
    for (const [d, a, l, k] of [[n1, -20.5, .1, 21], [n0, -20.5, .1, 21]] as const) rbox('paint', d, Y + 2.62, a, l, .1, k, P.white); rbox('paint', -13.6, Y + 2.62, x0, 14, .1, .1, P.white);
    yield;
    span('paint', [n0 - 1.1, n1 + .5], [T, T + .62], [x0 - 2.6, x1 - .02], rgb(0xc9cbc7), { skip: 'f' }); span('slat', [n0 - 1.05, n1 + .45], [T - .04, T], [x0 - 2.55, x1 - .03], rgb(0xb98a5c), { us: .8 }); span('corr', [n0 - .9, n1 + .3], [T + .62, T + .72], [x0 - 2.4, x1 - .1], rgb(0xe6e6e1), { us: .6 }); for (const d of [-18, -13.6, -9.2]) box('paint', d, T - .1, x0 - 1.3, 1.6, .05, .16, [1, 1, .95], { lit: 2.6 });
    yield;
    sign(['W', -13.6, T + .31, x0 - 2.62, 6.6, .56], V.red, .95); sign(['S', n1 + .52, T + .31, -22, 6.2, .54], V.wide, .95); face('win', 'W', -17, Y + 1.15, x0 - .03, 2.6, 2.25, { col: rgb(0x2c3a42) }); for (const d of [-18.35, -17, -15.65]) rbox('paint', d, Y, x0 - .05, .07, 2.4, .1, P.dark, .01);
    // landing, steps and ramp to the square
    yield;
    const Z = -21.4, gy = G(-17, -15 + Z) + .06; rbox('wsl', -17, gy - .5, -11.6 + Z, 7.6, Y - gy + .5, 4, STONE, .02); for (let i = 1; i < 4; i++) { const y = gy + (Y - gy) * (1 - i / 4); rbox('wsl', -17, gy - .5, -11.6 + Z - i * .17, 7.6 - .01 * i, y - gy + .5, 4 + i * .34, STONE, .015); } for (const d of [-20.4, -17, -13.6]) w.rail([[d, Y, -13.4 + Z], [d, gy, -14.6 + Z]], .95, [.95], 3, P.steel); w.deck([-12.6, Y, -12.4 + Z], [-12.6, gy, -20.5 + Z], 1.5, P.pale, { h: .95, th: .12 });

    // ---- Plaza 11 de Marzo
    yield;
    w.sheet('wsl', [-78, -34], [-21, -11.7], rgb(0xcdbfaa), .55, { up: .06 }); w.sheet('wsl', [-78, 40], [-23.4, -20.8], rgb(0xbdb7ab), .8, { up: .1 });
    yield;
    for (let a = -70; a < -44; a += 12) { w.tree(-19, a, .95 + (a % 5) * .02); w.bench(-16.8, a + 6, 1); } for (const a of [-64, -40]) w.lamp(-14.6, a, G(-14.6, a), 5.4); w.bin(-17, -41); w.bollards([-21.4, -76], [-21.4, -14], 3.1);
    // memorial: dark slab on a low plinth among flowers
    yield;
    { const d = -15.2, a = -49, y = G(d, a) + .06; rbox('conc', d, y, a, 3.4, .34, 5.2, STONE, .03); rbox('stone', d, y + .34, a, .5, 2.6, 2.9, rgb(0x55585a), .03); for (const s of ['N', 'S'] as const) sign([s, d + (s === 'S' ? .26 : -.26), y + 1.75, a, 2.3, 1.4], V.mem, .35); for (let i = 0; i < 9; i++) w.plant('bush', d + 1.2 * (i % 2 ? 1 : -1), y + .3, a - 2.2 + i * .55, i % 3 ? P.leaf : rgb(0xc87a86), .5); }
    // covered bicycle stand, totem, bus stop and taxi rank along the street
    yield;
    { const d = -14.4, a = -70; for (const z of [-3.6, 0, 3.6]) { rbox('paint', d - 1.3, G(d, a), a + z, .1, 2.4, .1, P.dark, .01); beam('paint', [d - 1.3, G(d, a) + 2.36, a + z], [d + 1.2, G(d, a) + 2.62, a + z], .08, .1, P.dark); } quad('glass', [d - 1.5, G(d, a) + 2.42, a - 4], [d + 1.3, G(d, a) + 2.7, a - 4], [d + 1.3, G(d, a) + 2.7, a + 4], [d - 1.5, G(d, a) + 2.42, a + 4], { col: C.glass }); w.racks(d, a - 3.4, 8); }
    yield;
    w.totem(-19.4, -38.6); w.shelter(-20.6, -58, -1); w.board(-20.5, -44, 'W', V.taxi, 1.1, .5); w.board(-13.2, -45, 'W', V.map, 1.1, 1.5); w.racks(-22, 33, 7); for (let i = 0; i < 4; i++) w.car(-22.6 - .2, G(-22.8, -34 + i * 6) + .12, -34 + i * 6, 0, 0, 1);
    // low wall between the square and the platform, with the station name towards the square
    yield;
    for (let a = -78; a < -44; a += 6) { const z = Math.min(-44, a + 6), g = Math.min(G(-11.9, a), G(-11.9, z)); span('brick', [-11.95, -11.7], [g - .4, H + .5], [a, z], [1, .95, .9], { us: .5 }); span('conc', [-12, -11.65], [H + .5, H + .6], [a, z], P.pale); } sign(['N', -11.97, H + .1, -58, 6, .55], V.name, .6);

    // ---- footbridge of concrete with long ramps at both ends
    yield;
    const B = -78, y = 6.75, CB = rgb(0xc3bfb5); w.deck([-13, y, B], [42.7, y, B], 2.6, CB, { th: .55, rail: P.steel }); const T0 = e.tr(tf.a(B)).map(v => tf.d(v)); for (const d of [-12.6, 6.9, 28.2, 42]) if (T0.every(t => Math.abs(t - d) > 2.6)) { rbox('conc', d, -1.6, B, .8, y + 1.05, .8, CB, .05); rbox('conc', d, y - .95, B, 1, .42, 2.3, CB, .05); }
    yield;
    for (const [d, s] of [[-14.4, 1], [44.1, 1]] as const) { const g = G(d, B - 36), n: P3[] = [[d, y, B], [d, (y + g) / 2, B - 34], [d - 2.3 * (d < 0 ? 1 : -1), (y + g) / 2, B - 34], [d - 2.3 * (d < 0 ? 1 : -1), g + .1, B - 2]]; void s; w.deck([d - (d < 0 ? 1.5 : -1.5), y, B], [d + (d < 0 ? 1.5 : -1.5), y, B], 2.6, CB, { th: .3, h: .02 }); w.deck([n[0][0], n[0][1], B - 1.2], n[1], 2, CB, { th: .3 }); w.deck([d + (d < 0 ? 1 : -1), n[1][1], B - 35], [d - (d < 0 ? 3.3 : -3.3), n[1][1], B - 35], 2.2, CB, { th: .3, h: 1.05 }); w.deck(n[2], n[3], 2, CB, { th: .3 }); for (const [k, a] of [[.32, B - 11.5], [.66, B - 23], [1, B - 35]] as const) { const h = y + ((y + g) / 2 - y) * k - .3; rbox('conc', d, g - .5, a, .5, h - g + .5, .5, CB, .04); if (k > .5) rbox('conc', d - (d < 0 ? 2.3 : -2.3), g - .5, a, .5, ((y + g) / 2) * (k > .9 ? 1 : .68) - g + .1, .5, CB, .04); } }

    // ---- south side: paved strip of the service yard, car park and its trees
    yield;
    const sy = 47.5; w.sheet('wtar', [-100, -46], [46.5, 108], P.tar, .17, { up: .06, step: 8 }); w.sheet('wtar', [-46, -10], [57, 108], P.tar, .17, { up: .06, step: 8 }); void sy; for (const [d, x, f] of [[62, [-96, -14], 1], [67.2, [-96, -14], -1], [80, [-96, -14], 1], [85.2, [-96, -14], -1], [98, [-96, -14], 1]] as const) w.bays(x as [number, number], d, f, { fill: .7 }); w.bays([-96, -50], 50, 1, { fill: .8, det: 0 });
    yield;
    for (const a of [-90, -60, -30]) for (const d of [72.6, 90.6]) w.lamp(d, a, G(d, a), 7, 'arm');
    yield;
    if (q) for (let a = 12; a < 100; a += 11) w.plant('tree', 31.5 + Math.sin(a) * .7, G(31.5, a), a, P.leaf, .9);
    yield;
    void F; void wall;
  });
  // stairs of the underpass on the islands with a glazed lift beside them
  yield;
  for (const p of [main, mid, far]) if (p) { const m = p === main ? -10 : tf.d(p.mid(tf.a(-43))); w.elev(m, -43, H, H + 3, 'E', P.white, 1.7, 1.9); }
}
