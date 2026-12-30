import { type P3, rgb } from './geo';
import type { Env } from './furnish';
import { P, V, east, platAt, roof } from './east';
import { floor, guide } from './floors';
import { rodT } from './west';

/*
 * Vicálvaro. From the open map: the stepped outline of the station house on the south side, the roofs of the two islands (a -57 to 62), the high footbridge
 * with its spiral stair, which passes over the platforms without touching them, the car parks, the bus loop and the bicycle stands of Puerta de Arganda (Metro line 9).
 * After Renfe's photographs: grey steel roofs that rise towards both edges on posts with four slanting arms, grey slabs with wide pale studs and a dark guide
 * strip, a house of brown-grey concrete with a deep band over dark glass, its upper storey standing out at the west end, a tall slim red column. Frame: C-7 towards Madrid, a ahead, d to the right.
 */
export function* vicalvaro(e: Env): Generator<void, void> {
  const w = east(e, { name: 'Vicálvaro', lines: ['C2', 'C7'], way: 'Metro  Puerta de Arganda  L9', shops: [['Café Café', '#3f2a20', '#f2e2c4'], ['Belivan', '#e4d3ae', '#5a3320'], ['Prensa  Libros', '#2e5a49', '#ffffff'], ['ONCE', '#1f7a43', '#ffffff']] }), { b, tf, q } = e, { span, rbox, sign, G, plant, pipe } = w, H = .68;
  yield;
  const GREEN = rgb(0x5a5f62), CREAM = rgb(0xb5a99b), STEEL = rgb(0x8f979b), CONC = rgb(0xc4c0b6), one = platAt(e, 3.4), two = platAt(e, 14.4);
  floor(e, { kerb: '#c9c4b8', stud: ['#dcc677', .6], pave: [150, 146, 141], size: [.6, .4], all: true }); for (const p of [one, two]) guide(e, p, 1.3);
  // butterfly roofs of grey steel on tree-like posts
  yield;
  for (const p of [one, two]) roof(e, p, [-57, 62], { prof: [[0, 4.95], [.5, 4.45], [1, 4.95]], th: .1, post: 'tree', t: [.5], pitch: 8.5, paint: STEEL, edge: rgb(0xa9b0b3), edgeH: .16, topCol: rgb(0xb3b7b8), bot: 'corr', botCol: rgb(0x8b8f91), light: 'line', rib: .18, ribs: 1 });
  yield;
  yield* b.sp.rigidly(tf.a(0), function* () {
    // ---- station house: a long front along the tracks, a deeper middle and the hall on the square, with a raised lantern of glass
    const Y = 1.25, FR = GREEN, blk = { mat: 'wbk', col: CREAM, us: .5, frame: FR, roof: CREAM, low: -1.8 } as const;
    yield;
    w.hall({ ...blk, a: [-39, 32.9], d: [20.7, 28], y: Y, h: 3.4, sides: { N: 'band', S: 'glass', E: 'wall', W: 'wall' }, over: [.35, .1, .35, .35], seed: 3, bay: 2.4, th: 1.1 });
    yield;
    w.hall({ ...blk, a: [-26.2, 22.8], d: [28, 36.1], y: Y, h: 4.1, sides: { N: 'open', S: 'open', E: 'wall', W: 'wall' }, over: [0, 0, .3, .3], seed: 5, th: .5 });
    yield;
    w.hall({ ...blk, a: [-20.7, 37.4], d: [36.1, 45.9], y: Y, h: 4.1, sides: { N: 'wall', S: 'glass', E: 'glass', W: 'glass' }, over: [.1, 2.6, .6, .6], seed: 8, th: 1.3, doors: [{ dir: 'S', at: 4, w: 3.4 }, { dir: 'S', at: 12, w: 3.4 }] }); w.hall({ ...blk, a: [37.4, 42], d: [34.6, 39.4], y: Y, h: 3.2, sides: { N: 'wall', S: 'wall', E: 'wall', W: 'open' }, over: [.2, .2, .2, 0], plant: false });
    yield;
    { const y = Y + 5.4, O: [number, number][] = [[29.5, 17], [29.5, 36.4], [47.4, 36.4], [47.4, 17]]; w.prism(O, y, y + 1.1, 'paint', GREEN, { out: -1.3 }); w.prism(O, y + 1.1, y + 3, 'wbk', CREAM, { top: ['conc', rgb(0xa7aaa5), 1], bot: ['conc', rgb(0xb0a89c), 1] }); for (const a of [-14, 2]) rbox('conc', 40, y, a, 2.6, 1.5, 2.2, CREAM, .04); rbox('wbk', 48.6, Y - .5, 11.6, .5, 6.6, 4.4, CREAM, .03); for (const a of [10.5, 12.7]) { w.face('win', 'S', 48.88, Y + 1.5, a, 1.8, 2.9, { col: rgb(0x20262a) }); w.add('paint', rodT, 48.83, Y + 2.95, a, { sc: [.05, .9, .9], col: rgb(0x20262a) }); } }
    yield;
    for (let a = -19; a < 37; a += 6.9) w.add('paint', rodT, 48.1, Y - .4, a, { sc: [.1, 4.5, .1], col: P.white }); sign(['S', 48.55, Y + 4.72, 4.6, 6.6, .79], V.red, .95); sign(['S', 48.57, Y + 4.7, -10, 1.9, 1.25], V.metro, 1); sign(['N', 20.28, Y + 3.62, -3, 9.6, .5], V.name, .75); sign(['E', 24.6, Y + 3.62, 33.3, 6, .5], V.name, .6); sign(['W', 24.6, Y + 3.62, -39.4, 6, .5], V.name, .6);
    yield;
    for (const [i, a] of [[0, -9.4], [1, 28.6], [2, -16.4], [3, 20]] as const) w.shop('S', 45.95, a, i > 1 ? 4.6 : 6.4, Y, i, rgb(0x45484a));
    yield;
    for (const [d, a] of [[24.5, -39.03], [24.5, 32.93]] as const) { const D = a < 0 ? 'W' : 'E'; for (const x of [-2, 2]) w.face('win', D, d + x, Y + 1.9, a, 1.5, 1.5, { col: rgb(0x34424a) }); }
    // ---- square: paving, trees, bus stop, bicycle stands, totem and taxi sign
    yield;
    w.sheet('wsl', [-24, 56], [45.9, 49.4], rgb(0xcdc6b6), .55, { up: .07 }); w.kerb([49.4, -4], [49.4, 40], (d, a) => G(d, a) + .02); w.totem(50.4, 25.4, undefined, 13); w.racks(47.6, -3.4, q ? 8 : 5); w.shelter(48.7, 19, 1); w.board(48.9, 27, 'S', V.map); w.board(49.1, 33, 'E', V.taxi, 1.1, .5); for (const a of [-12, 14, 40, 47]) w.bin(48.8, a); for (const a of [40, 47, 54]) w.tree(47.8, a, .9); w.bench(47, 43.5, 1); w.bench(47, 50.5, 1); for (const a of [-20, 36, 52]) w.lamp(49, a, undefined, 5.4);
    yield;
    w.sheet('wsl', [-46, -40], [21.4, 30], rgb(0xcdc6b6), .55, { up: .07 }); { const d = 52.2, a = -17; rbox('conc', d, G(d, a) - .3, a, .9, .45, .9, P.pale, .03); rbox('paint', d, G(d, a), a, .22, 4.6, .22, P.dark, .03); for (const s of ['S', 'N'] as const) sign([s, d + (s === 'S' ? .16 : -.16), G(d, a) + 4.4, a, 1.7, 1.12], V.metro, 1, P.dark, .1); }
    // ---- high footbridge of concrete with a spiral stair at the south end
    yield;
    const y = 6.45, W: P3[] = [[30.6, y, 61.6], [27.7, y, 58], [-11.1, y, 53.7], [-38.6, y, 42.7], [-103.2, y, 33.9], [-115.2, y, 29.3], [-145, y, 15.6]]; for (let i = 0; i + 1 < W.length; i++) { w.deck(W[i], W[i + 1], 2.3, CONC, { th: .5, rail: GREEN, h: i === 1 ? 1.8 : 1.1 }); if (i) w.add('conc', rodT, W[i][0], y - .5, W[i][2], { sc: [1.15, .5, 1.15], col: CONC }); }
    yield;
    for (const [d, a] of [[27.7, 58], [21.6, 57.3], [-11.2, 53.7], [-25.2, 48], [-38.6, 42.7], [-56, 40.3], [-74, 37.9], [-92, 35.4], [-115.2, 29.3], [-130, 22.4], [-144.6, 15.8]] as const) { const g = G(d, a) - .8; w.add('conc', rodT, d, g, a, { sc: [.36, y - .5 - g, .36], col: CONC }); w.add('conc', rodT, d, y - .9, a, { sc: [.75, .42, .75], col: CONC }); w.busy(d, a, .6, .6); }
    yield;
    { const d = 32.7, a = 62.5, g = G(d, a), n = 42, R = 1.55, at = (i: number, r: number, h = 0): P3 => { const u = Math.PI * 1.22 - i / n * Math.PI * 4; return [d + Math.cos(u) * r, g + (y - g) * i / n + h, a + Math.sin(u) * r]; }; w.add('conc', rodT, d, g - .3, a, { sc: [.2, y - g + 1.4, .2], col: CONC }); for (let i = 1; i <= n; i++) { const p = at(i, .18, -.06), r = at(i, R, -.06); w.beam('paint', p, r, .5, .06, rgb(0x9aa09c)); if (i % 2 === 0) pipe([at(i, R), at(i, R, 1.05)], .02, GREEN, 6); } for (const h of [.02, 1.05]) pipe(Array.from({ length: q ? n + 1 : n / 2 + 1 }, (_, i) => at(i * (q ? 1 : 2), R, h)), h > 1 ? .032 : .06, GREEN, 8); w.sheet('wsl', [59.4, 65.6], [29.6, 35.8], rgb(0xcdc6b6), .55, { up: .07 }); }
    // ---- railway cabin between the northern tracks, fences and planting
    yield;
    { const g = G(-13, -16); rbox('conc', -13, g - .3, -16, 5.1, .5, 14.4, P.pale, .03); span('wbk', [-15.3, -10.7], [g + .2, g + 3.3], [-23, -9], CREAM, { us: .5 }); rbox('paint', -13, g + 3.3, -16, 5.1, .22, 14.5, GREEN, .03); for (const a of [-20.4, -16, -11.6]) for (const s of ['S', 'N'] as const) w.face('win', s, s === 'S' ? -10.66 : -15.34, g + (a === -16 ? 1.3 : 1.9), a, a === -16 ? 1.1 : 1.7, a === -16 ? 2.2 : 1.1, { col: rgb(0x34424a) }); }
    yield;
    w.fence([-26.4, -100], [-26.4, 100], 2, P.steel); w.fence([20.6, -104], [20.6, -41], 2, GREEN); w.fence([21.4, 35], [21.4, 80], 2, GREEN);
    yield;
    if (q) { for (let a = -98; a < 98; a += 3.4) { const k = Math.abs(Math.round(a * 1.3)) % 5; if (k) plant('bush', -27.8 - k * .2, G(-28, a), a, k > 2 ? P.olive : P.leaf, [1.2, .7 + k * .15, 1.8]); if (k === 2 && Math.abs(a - 47) > 6) plant('tree', -31, G(-31, a), a, P.leaf, .8 + (a & 3) * .07); } for (let a = -100; a < -46; a += 3) plant('bush', 22, G(22, a), a, a % 4 > 1 ? P.leaf : P.olive, [1, .9, 1.6]); for (let a = 36; a < 56; a += 3) plant('bush', 22.6, G(22.6, a), a, P.leaf, [1, .8, 1.6]); }
    yield;
    w.folk(48, G(48, 7) + .08, 7, 1); w.folk(47.4, G(47, 0) + .08, 0, 0, [47.4, 40]); w.folk(48.2, G(48, 17) + .08, 17, 1.6); w.folk(47.6, G(47, -14) + .08, -14, 0, [47.6, 24]);
  });
}
