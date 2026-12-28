import { rgb } from './geo';
import type { Env } from './furnish';
import { P, V, east, platAt, roof } from './east';

/*
 * Soto del Henares. From the press and the open map: opened in 2015 for the hospital and the new quarter of Torrejón, two platforms of 210 by 5 m with roofs of 80 m,
 * a main house on the north side and a smaller one opposite, an underpass with two lifts, a garage of three floors not far away. Materials and
 * colours are estimates: no photograph was at hand. Frame: C-7 towards Madrid, a ahead, d to the right.
 */
export function* soto(e: Env): Generator<void, void> {
  const w = east(e, { name: 'Soto del Henares', lines: ['C2', 'C7'], way: 'Hospital  Aparcamiento' }), { b, tf, q } = e, { span, rbox, sign, G, plant } = w, H = .68;
  yield;
  const LIME = rgb(0x8fae3a), GREY = rgb(0x4a5054), PALE = rgb(0xe6e7e2), right = platAt(e, 4.2), left = platAt(e, -9.4);
  // roofs that rise towards the track from one row of posts near the back
  yield;
  for (const p of [right, left]) roof(e, p, [-40, 40], { prof: [[0, 5], [.72, 4.45], [1, 4.38]], th: .16, post: 'round', t: [.72], pitch: 8.6, paint: LIME, edge: GREY, edgeH: .03, topCol: rgb(0xa9aeb0), bot: 'paint', botCol: rgb(0xeef0ec), light: 'line', rib: .26 });
  yield;
  yield* b.sp.rigidly(tf.a(0), function* () {
    // ---- main house: pale panels at both ends, glass between, under one long grey roof that covers the entrance
    w.solid([52.8, 97], [-24.5, -12.4]); w.hall({ a: [60, 90], d: [-24, -12.6], y: H, h: 4.6, low: -1.8, col: PALE, frame: GREY, roof: GREY, th: .6, over: [2.8, .3, 7.2, 7.2], soffit: rgb(0xe9ebe6), seed: 13, bay: 2, sides: { E: 'open', W: 'open' }, doors: [{ dir: 'N', at: 70, w: 3.4 }, { dir: 'N', at: 78, w: 3.4 }, { dir: 'S', at: 66, w: 3 }, { dir: 'S', at: 82, w: 3 }] });
    yield;
    for (const [x, z] of [[53, 60], [90, 97]] as const) { span('wbk', [-24.2, -12.5], [-1.8, H + 4.6], [x, z], PALE, { us: .5 }); for (const d of [-21.3, -18.3, -15.3]) { const s = x < 60 ? 'W' : 'E', a = x < 60 ? x - .03 : z + .03; w.face('win', s, d, H + 2.2, a, 1.1, 2.8, { col: rgb(0x34424a) }); for (const u of [-.55, .55]) rbox('paint', d + u, H + .8, a, .07, 2.8, .12, GREY, .01); } }
    yield;
    span('paint', [-24.3, -24.2], [H + .1, H + 4.5], [90.6, 92.2], LIME); span('paint', [-12.5, -12.4], [H + .1, H + 4.5], [57.8, 59.4], LIME); sign(['N', -26.9, H + 4.9, 74, 9.6, .54], V.red, .95); sign(['S', -12.2, H + 4.9, 74, 7.6, .54], V.name, .8); sign(['W', -18.4, H + 4.9, 52.7, 7, .54], V.name, .7); sign(['E', -18.4, H + 4.9, 97.3, 7, .54], V.name, .7);
    yield;
    { const g = G(-26.5, 74) + .1; if (H - g > .15) { w.steps(-26.3, -24.6, [66, 82], g, H, P.pale); w.deck([-25.1, H, 83.4], [-25.1, g, 95], 1.5, P.pale, { h: .95, th: .1 }); } for (const a of [62, 68, 74, 80, 86]) rbox('paint', -26.5, g - .4, a, .14, H + 5 - g, .14, GREY, .02); }
    // smaller house on the south platform, over the other stair of the underpass
    yield;
    w.solid([56, 70], [7.3, 12]); w.hall({ a: [56, 70], d: [7.6, 12], y: H, h: 3.4, low: -1.8, mat: 'wbk', col: PALE, frame: GREY, roof: GREY, th: .45, over: [1.4, .4, .4, .4], sides: { N: 'glass', S: 'band', E: 'wall', W: 'wall' }, seed: 19, plant: false, doors: [{ dir: 'N', at: 63, w: 2.8 }] }); sign(['N', 6.18, H + 3.62, 63, 5.2, .4], V.name, .8); w.elev(9.8, 53.8, H, H + 3.4, 'W', GREY, 1.8, 2); w.elev(-14.4, 50.8, H, H + 3.4, 'W', GREY, 1.8, 2);
    // ---- forecourt with young trees, benches, bicycles and the bus stop
    yield;
    w.sheet('wsl', [50, 104], [-32.4, -26.2], rgb(0xd0ccc2), .55, { up: .08 }); w.totem(-30.8, 58.6); w.board(-28.6, 63, 'N', V.map); w.racks(-27.6, 90, q ? 8 : 5); w.bench(-29.6, 68, -1); w.bench(-29.6, 80, -1); w.bin(-29, 74); for (let a = 65; a < 104; a += 8) w.tree(-31.2, a, .8, rgb(0x7d9a4a)); for (const a of [54, 72, 88, 102]) w.lamp(-31.9, a, undefined, 5.6, 'arm', -1); w.shelter(-31, 97.6, -1); w.bollards([-32.2, 52], [-32.2, 64], 1.7);
    yield;
    w.folk(-28.6, G(-28.6, 72) + .1, 72, 2); w.folk(-30, G(-30, 84) + .1, 84, 0, [-30, 60]); w.folk(-29.4, G(-29.4, 66) + .1, 66, 1);
  });
  // ---- fences, embankment planting on both sides, hedge towards the freight tracks and the workshops
  yield;
  w.fence([-13.6, -110], [-13.6, 49], 1.9, GREY); w.fence([8.6, -110], [8.6, 52], 1.9, GREY); w.fence([30.5, -128], [30.5, 122], 2, P.steel);
  yield;
  if (q) for (let a = -112; a < 120; a += 3.3) { const k = Math.abs(Math.round(a * 1.6)) % 6; if (a < 48) { plant('bush', -15 - k * .3, G(-15.4, a), a, k > 2 ? rgb(0x7d9a4a) : P.olive, [1.1, .6 + k * .12, 1.6]); if (k === 3) plant('tree', -19.4, G(-19.4, a), a, rgb(0x7d9a4a), .72); } if (a < 50 || a > 73) plant('bush', 10.6 + k * .3, G(11, a), a, k > 3 ? P.leaf : P.olive, [1.2, .55 + k * .1, 1.7]); if (k !== 1) plant('bush', 32 + k * .2, G(32.4, a), a, k > 2 ? P.leaf : P.olive, [1.2, .8 + k * .12, 1.8]); if (k === 5) plant('tree', 35, G(35, a), a, P.leaf, .85); }
}
