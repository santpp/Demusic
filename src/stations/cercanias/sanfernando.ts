import { type RGB, rgb } from './geo';
import type { Env } from './furnish';
import { P, V, east, platAt, roof } from './east';

/*
 * San Fernando de Henares. From the open map: the long low station house and the three-storey house beside it on the north platform, the way through the house at a -57,
 * the stairs of the underpass near a -40, the bus stops, the large car park across the street and the workshops to the south. Materials, colours and roofs
 * are estimates: no photograph was at hand. Frame: C-7 towards Madrid, a ahead, d to the right.
 */
export function* sanFernando(e: Env): Generator<void, void> {
  const w = east(e, { name: 'San Fernando de Henares', lines: ['C2', 'C7'], way: 'Salida  Autobuses', shops: [['Bar Estación', '#254a3a', '#f0e6cc']] }), { b, tf, q } = e, { span, rbox, sign, G, plant } = w, H = .68;
  yield;
  const DARK = rgb(0x24493d), WALL = rgb(0xe8d9b8), STONE = rgb(0xcfc6b2), TILE = rgb(0xad5f41), OLD: RGB = [.98, .94, .86], mid = platAt(e, 3.8), side = platAt(e, -11);
  // zinc gable roofs on green posts, each on a brick pier; along the house the same roof covers only the edge of the platform
  yield;
  roof(e, mid, [-72, 46], { prof: [[0, 4.2], [.5, 4.72], [1, 4.2]], th: .12, post: 'pier', t: [.5], pitch: 7.6, paint: DARK, base: OLD, edge: DARK, edgeH: .16, topCol: rgb(0xa5adad), top: 'wzn', botCol: WALL, light: 'dash', rib: .12 });
  yield;
  roof(e, side, [-92, 46], { prof: [[0, 4.2], [.5, 4.72], [1, 4.2]], th: .12, post: 'pier', t: [.5], pitch: 7.6, paint: DARK, base: OLD, edge: DARK, edgeH: .16, topCol: rgb(0xa5adad), top: 'wzn', botCol: WALL, light: 'dash', rib: .12, depth: 4.9 });
  yield;
  yield* b.sp.rigidly(tf.a(0), function* () {
    // ---- long rendered house with arches and a tiled roof; the way through stands a little higher and is glazed
    w.solid([-93, -14.8], [-20.6, -12]); const base = { y0: H, floors: 1, wall: 'plaster', tint: WALL, base: STONE, trim: STONE, roofCol: TILE, win: 'arch', quoin: true } as const;
    yield;
    span('conc', [-20.7, -12], [-1.4, H], [-93, -14.8], P.pale, { us: .3 }); w.bld({ ...base, a: [-92.8, -62.2], d: [-20.1, -12.2], h: H + 4.2, roof: 'hip', rise: 1.5 }); w.bld({ ...base, a: [-51.8, -32.7], d: [-20.1, -12.3], h: H + 4.2, roof: 'hip', rise: 1.5 }); w.bld({ ...base, a: [-31.7, -14.9], d: [-20.5, -11.5], h: H + 7.4, floors: 2, roof: 'hip', rise: 2.1 });
    yield;
    w.hall({ a: [-62.2, -51.8], d: [-20.4, -12], y: H, h: 4.5, sides: { N: 'glass', S: 'glass', E: 'wall', W: 'wall' }, col: WALL, frame: DARK, roof: DARK, th: .42, over: [1.5, .2, .25, .25], seed: 12, bay: 1.7, plant: false, doors: [{ dir: 'N', at: -57, w: 3.2 }, { dir: 'S', at: -57, w: 3.2 }] });
    yield;
    sign(['N', -21.96, H + 4.72, -57, 8.8, .4], V.name, .8); sign(['S', -11.75, H + 4.72, -57, 8.8, .4], V.name, .7); sign(['N', -20.62, H + 3.5, -57, 5.2, .56], V.red, .95); sign(['S', -11.4, H + 5.2, -23.3, 6.4, .5], V.name, .5); rbox('paint', -11.42, H + 6.6, -23.3, .1, .1, .1, DARK);
    yield;
    w.shop('N', -20.15, -42, 6, Math.max(H - .1, G(-21, -42)), 0, DARK);
    // ---- pavement and bus stops on the street, trees and seats; fence towards the tracks beyond the houses
    yield;
    w.sheet('wsl', [-96, -10], [-23.6, -20.2], rgb(0xcbbfa9), .55, { up: .09 }); w.kerb([-23.6, -96], [-23.6, -10], (d, a) => G(d, a) + .03); w.shelter(-23, -74, -1); w.shelter(-23, -36, -1); w.totem(-22.6, -52.4); w.board(-22, -64, 'N', V.map); for (const a of [-90, -82, -67, -46, -26, -16]) w.tree(-22.7, a, .82); w.bench(-21.4, -70, -1); w.bench(-21.4, -48, -1); w.bin(-21.2, -61); w.racks(-22.2, -33, q ? 6 : 4); for (const a of [-86, -56, -20]) w.lamp(-23.2, a, undefined, 5.6);
    yield;
    w.folk(-22, G(-22, -58) + .1, -58, 2); w.folk(-22.4, G(-22.4, -72) + .1, -72, 1.5); w.folk(-21.6, G(-21.6, -38) + .1, -38, 0, [-21.6, -86]);
  });
  // ---- along the curve: planting behind the north platform, wall, path and trees towards the workshops
  yield;
  w.fence([-17.4, -12], [-17.4, 104], 1.9, DARK); if (q) for (let a = -10; a < 104; a += 3.3) { const k = Math.abs(Math.round(a * 1.7)) % 5; if (a < 13 || a > 42) plant('bush', -18.7 - k * .15, G(-18.8, a), a, k > 2 ? P.olive : P.leaf, [1.1, .8 + k * .14, 1.7]); if (k === 1 && (a < 10 || (a > 55 && a < 70))) plant('tree', -21.6, G(-21.6, a), a, P.leaf, .85); }
  yield;
  for (let a = -104; a < 128; a += 6) { const y = G(15.6, a + 3); span('wbk', [15.2, 15.5], [y - 1.4, y + .95], [a, a + 6.03], STONE, { us: .5 }); span('conc', [15.12, 15.58], [y + .95, y + 1.05], [a, a + 6.03], P.pale); if (q && Math.round(a / 6) % 2 === 0) plant('tree', 18, G(18, a), a + 2, P.leaf, .82 + (Math.abs(Math.round(a)) % 5) * .05); if (q) plant('bush', 16.6, G(16.6, a), a + 4.4, a % 4 ? P.olive : P.leaf, [1.1, 1, 1.9]); }
}
