import { type P3, rgb } from './geo';
import type { Env } from './furnish';
import { P, V, east, platAt, r2, roof } from './east';
import { floor } from './floors';

/*
 * Soto del Henares. From the press and the open map: opened in 2015 for the hospital and the new quarter of Torrejón, two platforms of 210 by 5 m with roofs of 80 m,
 * a main house on the north side and a smaller one opposite, an underpass with two lifts. The aerial photograph gives the roofs (a 4 to 84) and both houses. After Renfe's
 * photographs: ochre upright slats before white translucent sheet on a dark grey base, the name in tall pale letters, red sign over a grey door frame, dark grey roofs with
 * bare ribs and lamps across, thin blue-grey posts at the back, screens of pierced grey metal behind the platforms. Frame: C-7 towards Madrid, a ahead, d to the right.
 */
export function* soto(e: Env): Generator<void, void> {
  const w = east(e, { name: 'Soto del Henares', lines: ['C2', 'C7'], way: 'Hospital  Aparcamiento', decal: g => { g.clearRect(0, 0, 512, 400); g.fillStyle = '#f1f5f6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 66px Arial, sans-serif'; g.fillText('Soto del Henares', 256, 52, 500); } }), { b, tf, q } = e, { span, rbox, sign, G, plant } = w, H = .68;
  yield;
  const OCHRE = rgb(0xcf9a35), GREY = rgb(0x454b50), POST = rgb(0x7f8c95), SHEET = rgb(0xb7c2c5), right = platAt(e, 4.2), left = platAt(e, -9.4);
  floor(e, { kerb: '#cfccc4', stud: ['#d9d2bd', .4], line: ['#e0c24a', .85], pave: [150, 151, 152], size: [.4, .2], all: true });
  // roofs that rise towards the track from one row of posts near the back
  yield;
  for (const p of [right, left]) roof(e, p, [4, 84], { prof: [[0, 4.95], [.74, 4.5], [1, 4.42]], th: .1, post: 'round', t: [.74], pitch: 6.8, paint: POST, edge: GREY, edgeH: .14, topCol: rgb(0xc3c7c8), bot: 'corr', botCol: rgb(0x62686c), light: 'cross', rib: .22, ribs: 1 });
  yield;
  yield* b.sp.rigidly(tf.a(0), function* () {
    /** House behind slats: base, light sheet, upright slats, dark cap; doors: middles of the dark door frames. */
    const house = function* (a: [number, number], d: [number, number], h: number, sides: string, doors: ['N' | 'S', number][]) {
      span('conc', [d[0] - .1, d[1] + .1], [-1.8, H + .55], [a[0] - .1, a[1] + .1], rgb(0x6a7075), { us: .3 }); span('paint', [d[0] + .3, d[1] - .3], [H + .5, H + h], [a[0] + .3, a[1] - .3], SHEET); span('paint', [d[0] - .12, d[1] + .12], [H + h, H + h + .4], [a[0] - .12, a[1] + .12], GREY); span('conc', d, [H + h + .38, H + h + .42], a, rgb(0x9ea4a7), { us: .2 });
      yield;
      for (const s of ['N', 'S', 'E', 'W'] as const) { if (!sides.includes(s)) continue; const X = s === 'E' || s === 'W', c = { N: d[0], S: d[1], W: a[0], E: a[1] }[s], u0 = X ? d[0] : a[0], u1 = X ? d[1] : a[1], n = Math.round((u1 - u0) / (q > 1 ? .34 : q ? .5 : 1)); for (let i = 0; i <= n; i++) { const u = u0 + (u1 - u0) * i / n; if (doors.some(o => o[0] === s && Math.abs(o[1] - u) < 2.7)) continue; const y0 = H + .55, y1 = H + h; if (q) w.box('paint', X ? u : c, y0, X ? c : u, X ? .07 : .16, y1 - y0, X ? .16 : .07, i % 5 === 2 ? rgb(0xc48f2c) : OCHRE); else w.box('paint', X ? u : c, y0, X ? c : u, X ? .3 : .16, y1 - y0, X ? .16 : .3, OCHRE); } for (const y of [H + 1.6, H + h - .8]) { const o = s === 'N' || s === 'W' ? .1 : -.1; rbox('paint', X ? (u0 + u1) / 2 : c + o, y, X ? c + o : (u0 + u1) / 2, X ? u1 - u0 : .06, .08, X ? .06 : u1 - u0, GREY, .01); } }
      yield;
      for (const [s, z] of doors) { const f = s === 'N' ? -1 : 1, c = s === 'N' ? d[0] : d[1]; for (const k of [-2.45, 2.45]) rbox('paint', c + f * .2, H - .6, z + k, .9, 3.9, .5, rgb(0x73797e), .02); rbox('paint', c + f * .2, H + 2.75, z, .9, .6, 5.4, rgb(0x73797e), .02); w.face('win', s, c + f * .1, H + 1.38, z, 4.4, 2.75, { col: rgb(0x1f272c) }); for (const k of [-2.1, -1.05, 0, 1.05, 2.1]) rbox('paint', c + f * .16, H, z + k, .08, 2.7, .07, POST, .01); }
    };
    // ---- main house on the north side, deeper than the roof before it
    w.solid([52, 97], [-24.6, -11.2]);
    yield* house([52.4, 96], [-24, -11.4], 4.9, 'NSEW', [['N', 78], ['S', 70]]);
    yield;
    sign(['N', -24.75, H + 3.75, 78, 6.4, .76], V.red, .95); sign(['S', -11.0, H + 3.72, 80.5, 4.6, .55], V.red, .8); const big = r2(0, 0, 2048, 266); for (const [z, W] of [[62.5, 15], [89.6, 9.5]] as const) w.quad('wlg', ...((): [P3, P3, P3, P3] => { const x = -24.2, y = H + .75, h = W / 7.7 * 1.25; return [[x, y, z + W / 2], [x, y, z - W / 2], [x, y + h, z - W / 2], [x, y + h, z + W / 2]]; })(), { uv: big });
    yield;
    { const g = G(-26.5, 74) + .1; if (H - g > .15) { w.steps(-26.3, -24.9, [72, 84], g, H, P.pale); w.deck([-25.5, H, 71.6], [-25.5, g, 58], 1.5, rgb(0xb98a72), { h: .95, th: .1 }); } }
    // smaller house on the south platform, over the other stair of the underpass
    yield;
    w.solid([65.6, 80.4], [6, 14.4]); yield* house([66, 80], [6.35, 14], 4.3, 'NSEW', [['N', 73]]); sign(['N', 5.95, H + 3.72, 77.8, 3.6, .43], V.red, .8);
    // ---- forecourt with young trees, benches, bicycles and the bus stop
    yield;
    w.sheet('wsl', [44, 104], [-32.4, -26.2], rgb(0xc08e78), .55, { up: .08 }); w.totem(-30.8, 50.6); w.board(-28.6, 55, 'N', V.map); w.racks(-27.6, 90, q ? 8 : 5); w.bench(-29.6, 68, -1); w.bench(-29.6, 80, -1); w.bin(-27.2, 66); for (let a = 65; a < 104; a += 8) w.tree(-31.2, a, .8, rgb(0x7d9a4a)); for (const a of [54, 72, 88, 102]) w.lamp(-31.9, a, undefined, 5.6, 'arm', -1); w.shelter(-31, 97.6, -1); w.bollards([-32.2, 52], [-32.2, 64], 1.7);
    yield;
    w.folk(-28.6, G(-28.6, 72) + .1, 72, 2); w.folk(-30, G(-30, 84) + .1, 84, 0, [-30, 60]); w.folk(-29.4, G(-29.4, 66) + .1, 66, 1);
  });
  // ---- fences, embankment planting on both sides, hedge towards the freight tracks and the workshops
  yield;
  w.fence([-13.6, -110], [-13.6, 49], 1.9, GREY); w.fence([8.6, -110], [8.6, 63], 1.9, GREY); w.fence([30.5, -128], [30.5, 122], 2, P.steel);
  yield;
  if (q) for (let a = -112; a < 120; a += 3.3) { const k = Math.abs(Math.round(a * 1.6)) % 6; if (a < 48) { plant('bush', -15 - k * .3, G(-15.4, a), a, k > 2 ? rgb(0x7d9a4a) : P.olive, [1.1, .6 + k * .12, 1.6]); if (k === 3) plant('tree', -19.4, G(-19.4, a), a, rgb(0x7d9a4a), .72); } if (a < 62 || a > 84) plant('bush', 10.6 + k * .3, G(11, a), a, k > 3 ? P.leaf : P.olive, [1.2, .55 + k * .1, 1.7]); if (k !== 1) plant('bush', 32 + k * .2, G(32.4, a), a, k > 2 ? P.leaf : P.olive, [1.2, .8 + k * .12, 1.8]); if (k === 5) plant('tree', 35, G(35, a), a, P.leaf, .85); }
}
