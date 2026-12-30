import { rgb } from './geo';
import type { Env } from './furnish';
import { P, V, east, platAt, roof } from './east';
import { rodT } from './west';
import { floor } from './floors';

/*
 * Coslada. From the open map: the station house on level 1 across the tracks with its curved corner, the wooden walkway through it, stairs to both platforms, the
 * underpass at the far end, the Metro building (line 7, Coslada Central) with its path and the car parks. After nine photographs of
 * Renfe: cream curved roofs with clear panels on two rows of square white posts, brown-red tiles, dark ribbed concrete and round columns under the house, dark blue tiles below
 * beige panels at its foot, a box of blue glass above. Heights are estimates. Frame: C-7 towards Madrid, a ahead, d to the right.
 */
export function* coslada(e: Env): Generator<void, void> {
  const w = east(e, { name: 'Coslada', lines: ['C2', 'C7'], way: 'Metro  Coslada Central  L7' }), { b, tf, q } = e, { span, rbox, box, sign, G, plant, face } = w, H = .68;
  yield;
  const BLUE = rgb(0x2f5f86), METAL = rgb(0xc3cace), SAND = rgb(0xd8cdb6), right = platAt(e, 3.4), left = platAt(e, -10.4);
  // vaulted roofs of clear panels between cream ribs, on two rows of posts
  floor(e, { kerb: '#c4bcae', stud: ['#d6c69c', .4], line: ['#ddb62f', .85], pave: [156, 116, 104], size: [.3, .3], all: true });
  yield;
  for (const p of [right, left]) { const n = 8, prof = Array.from({ length: n + 1 }, (_, i): [number, number] => [i / n, 4.2 + .62 * Math.sin(i / n * Math.PI)]); roof(e, p, [15, 84], { prof, th: .05, post: 'square', t: [.2, .8], pitch: 7.4, paint: rgb(0xe9e4d8), edge: rgb(0xe3ddcf), edgeH: .16, top: 'paint', topCol: rgb(0xe9ebe6), bot: 'paint', botCol: rgb(0xf1f0ea), glow: .34, smooth: true, light: 'dash', rib: .12, ribs: q > 1 ? 4 : 2 }); }
  yield;
  yield* b.sp.rigidly(tf.a(0), function* () {
    // ---- the house across the tracks: floor, glazed storey, metal roof with a blue edge
    const O: [number, number][] = [[-24.9, -2.2], [-18.9, -2], [-18.9, 8.2], [-7.7, 8], [-1.3, 8], [1.8, 7.8], [3.8, 7.3], [5.6, 6.9], [7.7, 6], [9.7, 4.9], [11.5, 3.7], [13.8, 1.8], [15.8, -1.9], [15.8, -16.2], [13.9, -36.4], [-1, -37.7], [-4.4, -37.1], [-7.8, -37.1], [-7.9, -27.1], [-24.8, -27]];
    yield;
    w.prism(O, 5.95, 6.62, 'conc', rgb(0xc9cac6), { out: .7, us: .3, top: ['conc', P.conc, 1], bot: ['conc', rgb(0x7c766c), 1] }); w.glaze(O, 6.62, 9.5, rgb(0x4f7596), { bay: 1.35, seed: 5, rails: [7.55, 8.5] }); w.prism(O, 9.5, 10.15, 'paint', rgb(0x6d7b84), { out: .95, top: ['conc', rgb(0xa9aeae), 1], bot: ['paint', rgb(0xe6e7e3), 1] }); span('corr', [-6, 4], [10.15, 11.2], [-28, -14], rgb(0xa5a9a9), { us: 1 });
    yield;
    sign(['W', 3, 9.83, -39.3, 8.6, .56], V.name, .85); sign(['W', -5.6, 7.05, -37.85, 3.2, .4], V.red, .95); sign(['E', -13, 9.83, 9.28, 8.6, .56], V.name, .85); sign(['S', 16.9, 9.83, -14, 7, .56], V.wide, .95); sign(['N', -26, 9.83, -14, 7, .56], V.wide, .95);
    for (const p of [right, left]) if (p) { const A = tf.ra([-36, 7]); e.covers.push({ p, a0: A[0], a1: A[1], y: 5.3, at: () => 5.9 }); }
    // beams and round columns below; downlights over the platforms
    yield;
    for (const a of [-35.5, -27, -18.5, -10, -1.5, 5.5]) box('conc', -1.6, 5.35, a, a > 0 ? 27 : 33, .6, .5, rgb(0x857e73)); for (const a of [-35.5, -27, 5.5]) for (const d of [4.35, -10.5]) { w.add('conc', rodT, d, H, a, { sc: [.3, 5, .3], col: rgb(0xcfcfca) }); w.busy(d, a, .4, .4); }
    yield;
    for (let a = -33; a < 6; a += 4.2) for (const d of [3, -9.3, -11.4]) box('paint', d, 5.88, a, .28, .06, .9, [1, 1, .95], { lit: 2.6 }); for (const d of [3, -10.3]) b.addLamp({ d: tf.d(d), y: 5.7, a0: tf.ra([-36, 8])[0], a1: tf.ra([-36, 8])[1], i: 1 });
    if (q) for (let d = -17; d < 14; d += 3.1) box('conc', d, 5.68, -14.6, .3, .27, 42, rgb(0x7c766c));
    // stairs from the hall to the platforms
    yield;
    for (const d of [4.35, -10.55]) { w.flight(d, -18.6, 1, H, 6.2, 1.55, true); w.busy(d, -13, .95, 6); } w.elev(4.35, 1.4, H, 5.95, 'W', METAL, 1.6, 1.8); w.elev(-10.4, 1.4, H, 5.95, 'W', METAL, 1.6, 1.8);
    // ---- foot of the house on both sides: ticket hall to the north, entrance to the south
    yield;
    const n0 = -1; w.hall({ a: [-26, -3], d: [-24, -17.5], y: n0 + .1, h: 6.3, low: -2, sides: { N: 'glass', S: 'wall', E: 'wall', W: 'wall' }, mat: 'stone', col: SAND, us: .35, frame: P.white, roof: P.conc, over: [0, 0, 0, 0], th: .05, plant: false, seed: 11, doors: [{ dir: 'N', at: -18, w: 3.4 }, { dir: 'N', at: -9, w: 3.4 }] }); span('paint', [-26.4, -24], [2.75, 2.95], [-26.4, -2.6], BLUE); sign(['N', -26.45, 2.2, -18, 4.6, .56], V.red, .95); sign(['N', -26.45, 2.2, -9, 4.6, .56], V.way, .8);
    yield;
    const s0 = 1.35; w.hall({ a: [-30, 1], d: [8.3, 15], y: s0, h: 4.55, low: -1.5, sides: { N: 'wall', S: 'glass', E: 'band', W: 'band' }, mat: 'stone', col: SAND, us: .35, frame: P.white, roof: P.conc, over: [0, 0, 0, 0], th: .05, plant: false, seed: 17, doors: [{ dir: 'S', at: -18, w: 3.4 }] }); span('paint', [15, 17.4], [s0 + 2.75, s0 + 2.95], [-24, -12], BLUE); sign(['S', 17.45, s0 + 3.3, -18, 5.6, .56], V.red, .95); for (const a of [-23.5, -12.5]) rbox('paint', 17.1, s0 - .6, a, .12, 3.4, .12, P.white, .015);
    yield;
    w.solid([-30, 1], [8.14, 15]);
    // face of the house towards the platform: dark blue tiles, beige panels above
    span('tile', [8.14, 8.32], [H, H + 2.1], [-30, 1], rgb(0x2c4a72), { us: 1 }); span('panel', [8.16, 8.32], [H + 2.1, s0 + 4.5], [-30, 1], rgb(0xcbb99c), { us: .5 }); for (const a of [-28, -17.6, -9.5]) { span('paint', [8.08, 8.16], [H, H + 2.1], [a - .55, a + .55], rgb(0x59646c)); }
    yield;
    w.steps(G(19.4, -18) > s0 ? 17.4 : 19, 17.4, [-23, -13], Math.min(s0 - .02, G(19.4, -18)), s0, SAND);
    yield;
    for (const [d, a, f] of [[8.1, -25.4, 1], [8.1, -4, 0], [8.1, -20.2, 0]] as const) f ? sign(['N', d, 3.6, a, 7, .56], V.red, .8) : face('ads', 'N', d, 2.5, a, 2.6, 1.75, { uv: [0, 0, .25, .5], lit: .5 });
    // ---- south side: slope with planting along the platform, paved path to the car park, trees of the park
    yield;
    w.sheet('wsl', [-34, 14], [17.4, 21.4], rgb(0xcfc6b4), .55, { up: .07 }); w.sheet('wsl', [6, 90], [21.4, 24.8], rgb(0xcfc6b4), .55, { up: .07 }); w.totem(20.4, -27); w.board(19.6, -8, 'S', V.map); w.bin(19.4, -11); for (const a of [-31, -2, 9]) w.tree(18.8, a, .9); for (let a = 12; a < 90; a += 9.5) w.tree(23.2, a, .92 + (a % 3) * .05); for (const a of [16.5, 45, 73.5]) { w.lamp(21.9, a, undefined, 5.2); w.bench(22.2, a + 5, -1); } w.racks(20.6, 0, q ? 7 : 4);
    yield;
    if (q) for (let a = -92; a < 92; a += 2.9) { if (a > -33 && a < 5) continue; const k = Math.abs(Math.round(a * 1.7)) % 5; plant('bush', 7.4 + k * .35, G(7.4 + k * .35, a), a, k > 2 ? P.olive : P.leaf, [1.2, .7 + k * .13, 1.5]); if (k === 1) plant('bush', 10.6, G(10.6, a), a + 1, P.leaf, [1.3, 1, 1.4]); }
    // ---- north side: building of the Metro station, its square, fence of the railway
    yield;
    const mg = G(-35, 45); w.hall({ a: [22.2, 68], d: [-33.7, -21], y: mg + .15, h: 4, low: -2.2, sides: { N: 'glass', S: 'wall', E: 'band', W: 'glass' }, mat: 'stone', col: rgb(0xc9c4b8), us: .35, frame: P.dark, roof: P.dark, over: [1.6, .1, .1, 1.6], th: .4, seed: 23, plant: false, doors: [{ dir: 'W', at: -27.4, w: 3.6 }, { dir: 'N', at: 34, w: 3.6 }] });
    yield;
    w.prism([[-32.4, 26], [-32.4, 65], [-21.6, 65], [-21.6, 26]], mg + 4.55, mg + 10.2, 'corr', rgb(0x3c5f7c), { us: 1, top: ['conc', rgb(0x9b9f9f), 1] }); for (const a of [33, 45.5, 58]) { span('paint', [-21.55, -21.45], [mg + 6.2, mg + 8.6], [a - 3.6, a + 3.6], P.white); face('win', 'S', -21.42, mg + 7.4, a, 6.8, 2.1, { col: rgb(0x34424a) }); face('win', 'N', -32.46, mg + 7.4, a, 6.8, 2.1, { col: rgb(0x34424a) }); }
    yield;
    sign(['W', -27.4, mg + 5.7, 25.9, 2.9, 1.9], V.metro, .95); sign(['E', -27.4, mg + 7, 65.1, 2.9, 1.9], V.metro, .95); sign(['S', -21.35, mg + 5.35, 45.5, 2.1, 1.35], V.metro, .95); sign(['W', -27.4, mg + 4.35, 20.45, 7, .36], V.way, .7);
    yield;
    w.sheet('wsl', [-30, 22], [-32.6, -24.4], rgb(0xcfc6b4), .55, { up: .07 }); w.sheet('wsl', [22, 72], [-36, -33.8], rgb(0xcfc6b4), .55, { up: .07 }); { const d = -29.5, a = 14; rbox('conc', d, G(d, a) - .3, a, .9, .45, .9, P.pale, .03); rbox('paint', d, G(d, a), a, .22, 4.6, .22, P.dark, .03); for (const s of ['W', 'E'] as const) sign([s, d, G(d, a) + 4.4, a + (s === 'E' ? .16 : -.16), 1.7, 1.12], V.metro, 1, P.dark, .1); }
    yield;
    w.totem(-27.6, -29); for (const a of [-24, -10, 6]) w.tree(-31, a, .92); w.bench(-29.6, -17, -1); w.bench(-29.6, -3, -1); w.bin(-26.6, 0); w.racks(-26.8, 8, 6); w.lamp(-31.4, -30, undefined, 5.2); w.lamp(-25.8, 18, undefined, 5.2);
    yield;
    for (const [x, y] of [[-96, -40], [9, 92]] as const) w.fence([-18.6, x], [-18.6, y], 2, BLUE); if (q) for (let a = -94; a < 92; a += 3.3) if (a < -41 || a > 10) plant('bush', -19.9, G(-19.9, a), a, a % 4 > 1 ? P.leaf : P.olive, [1.1, .9 + (Math.abs(Math.round(a)) % 3) * .15, 1.7]);
    yield;
    w.folk(-28, G(-28, -15) + .08, -15, 2, [-28, 16]); w.folk(-29.4, G(-29.4, -12) + .08, -12, 1); w.folk(19.6, G(19.6, -20) + .08, -20, 0, [22.6, 30]); w.folk(20, G(20, -16) + .08, -16, 2.4);
  });
}
