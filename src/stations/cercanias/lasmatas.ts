import { type P3, type RGB, rgb, rng } from './geo';
import { K } from './kit';
import { U } from './signs';
import type { Env } from './furnish';
import { type Front, type Hole, type Word, nw, word } from './noroeste';
import { rodT } from './west';
import { floor } from './floors';
import { platAt, roof } from './east';

/*
 * Las Matas. Two island platforms, an underpass 33 m long and a building of 1990 with a hall of 72 square metres (Renfe). Outlines follow the
 * open map: the long building north of the tracks whose east end turns a corner to the car park, the small head of the underpass on the south
 * side, the roofs over the rows of parked cars, the four-storey flats with their garages south of the line. After Renfe's photographs and the
 * aerial one: roofs of 86 m on white posts with stays above, cream ribs below and a red edge; dark red pavers without studs; a tall hall of glass blocks in a grey frame, smooth
 * grey walls with round windows, a grey steel pergola, a dark red tower, red roofs over the cars and a tall red lattice mast. Heights are estimated. Reference frame: C-10 towards Madrid (a ahead, d to the right is south).
 */
const WORDS: Word[] = [
  ['LAS MATAS', '#efece4', '#7a1f22', '800 66px Arial, sans-serif'], ['CAFETERÍA', '#5a2f1e', '#f4e6c8'], ['P + BUS', '#d9502c', '#ffffff', '800 74px Arial, sans-serif'], ['Paso inferior', '#1d2226', '#ffffff', '600 54px Arial, sans-serif'], ['Aparcamiento', '#1f56a8', '#ffffff'], ['TAXI', '#1f56a8', '#ffffff', '800 70px Arial, sans-serif'],
];
const PLAIN = rgb(0xc6c8ca), BRICK: RGB = [1.02, .98, .82], BAND = rgb(0xb3b6b7), RED = rgb(0xb8262f), OXIDE = rgb(0x97403b), CREAM = rgb(0xece2cc), TRIM = rgb(0xd9d2c2), TILE: RGB = [.98, .76, .62], CONC = rgb(0xc9c5bb), DARK = rgb(0x24282b), WHITE = rgb(0xeceeec), GREY = rgb(0x9aa1a4), PAVE = rgb(0xcbc3b5), LEAF = rgb(0x74914a), OLIVE = rgb(0x8c9150), PINE = rgb(0x5d7440), GRAN = rgb(0xb9b4aa), GREEN = rgb(0x3f5a48);

export function* lasMatas(e: Env): Generator<void, void> {
  const { b, tf, q } = e, r = rng(17), w = nw(e, WORDS), { F, front, block, prism, poly, sheet, cutq, busy, glaze, G, beam, pipe, box, rbox, span, add, plant, hedge, rail, car, folk, lamp, totem, bench, pit, sign } = w, P = .68, FL = .42;
  floor(e, { kerb: '#c9c2b4', pave: [134, 104, 97], all: true });
  for (const d of [-3.7, -16.5]) roof(e, platAt(e, d), [-1, 85], { prof: [[0, 4.5], [.5, 4.36], [1, 4.5]], th: .1, post: 'stay', t: [.5], pitch: 7.8, paint: rgb(0xe9e7df), edge: RED, edgeH: .14, topCol: rgb(0xd8d8d2), bot: 'corr', botCol: rgb(0xe6decb), light: 'dash', rib: .2, ribs: 1 });
  yield;
    yield* b.sp.rigidly(tf.a(0), function* () {
    // ---- station building: a long low wing beside the tracks, the higher hall at its east end
    const wing = prism([[-24.5, -1], [-23.6, 24.4], [-26.1, 26.5], [-26.4, 38.7], [-37.7, 38.7], [-38.4, 12.3], [-34.2, 8.2], [-34.4, -1.4]], 4.35, .3, BAND), hall = prism([[-26.4, 38.7], [-26.5, 43.7], [-33.7, 52.3], [-42.4, 43.1], [-37.7, 38.7]], 9.2, .5, BAND);
    yield;
    wing.forEach((f, i) => { if (i === 4) return; const L = f.L, H: Hole[] = L < 9 || i > 5 ? [] : i === 5 ? [{ u: L - 6, w: 1.2, y0: FL + .02, y1: FL + 2.5, k: 'door' }] : [{ u: L * .3, w: 1.2, y0: FL + .02, y1: FL + 2.5, k: 'door' }]; f.wall('plaster', -1.6, 4.35, PLAIN, .33, H, { frame: DARK, sill: null }); f.box('plaster', 0, L, 1.5, 2.9, -.02, .015, rgb(0xb6b9bc), { us: .33, skip: 'f' });
      if (i === 5) for (const u of [3, 5.7, 8.4]) { const n = 20, at = (k: number, R: number, o: number) => f.at(u + Math.cos(k / n * Math.PI * 2) * R, 2.15 + Math.sin(k / n * Math.PI * 2) * R, o); poly('win', Array.from({ length: n }, (_, k) => at(k, .92, .03)), [.1, .13, .15]); for (let k = 0; k < n; k++) beam('paint', at(k, .95, .03), at(k + 1, .95, .03), .12, .1, DARK); beam('paint', at(0, .92, .05), at(n / 2, .92, .05), .05, .05, DARK); beam('paint', at(n / 4, .92, .05), at(n * .75, .92, .05), .05, .05, DARK); } });
    // pergola of grey steel along the street front
    yield;
    { const f = wing[5], n = 6, st = rgb(0x5e686f), W = 2.6, x = (k: number) => 1 + (f.L - 2) * k / n; for (let k = 0; k <= n; k++) { for (const o of [W]) { const p = f.at(x(k), 0, o); box('paint', p[0], G(p[0], p[2]) - .2, p[2], .13, 4.75 - G(p[0], p[2]), .13, st); } beam('paint', f.at(x(k), 3.6, 0), f.at(x(k), 3.6, W), .1, .14, st); beam('paint', f.at(x(k), 4.45, 0), f.at(x(k), 4.45, W), .1, .14, st); if (k < n) beam('paint', f.at(x(k), 3.6, W), f.at(x(k + 1), 4.45, W), .06, .06, st); } for (const [y, o] of [[4.45, W], [3.6, W], [3.6, W / 2]] as const) beam('paint', f.at(x(0), y, o), f.at(x(n), y, o), .1, .14, st); f.quad('corr', x(0), x(n), 3.64, 3.7, W, { col: st }); poly('corr', [f.at(x(0), 3.72, 0), f.at(x(0), 3.72, W), f.at(x(n), 3.72, W), f.at(x(n), 3.72, 0)].reverse(), rgb(0x9aa2a6), .8); poly('corr', [f.at(x(0), 3.66, 0), f.at(x(0), 3.66, W), f.at(x(n), 3.66, W), f.at(x(n), 3.66, 0)], rgb(0x8a9296), .8); }
    // tall hall: glass blocks between grey pillars, doors and names at its foot
    yield;
    hall.forEach((f, i) => { const L = f.L, m = L / 2, pan = i >= 1 && i <= 3; if (i === 4) { f.wall('plaster', 4, 9.2, PLAIN, .33); return; } f.wall('plaster', -1.6, 9.2, PLAIN, .33); if (!pan || L < 4) return; const door = i === 2; f.box('tile', .8, L - .8, door ? FL + 3.4 : FL + .5, 8.5, .01, .08, rgb(0xa9b7b5), { us: .5 }); if (q) for (let k = 1; k < 4; k++) f.box('paint', .8 + (L - 1.6) * k / 4 - .04, .8 + (L - 1.6) * k / 4 + .04, door ? FL + 3.4 : FL + .5, 8.5, .02, .12, BAND);
      if (door) { glaze(f, .8, L - .8, FL + .02, FL + 2.7, { rails: [FL + 2.2], room: FL, col: DARK, pitch: 1.45, o: .06 }); f.box('paint', m - 2.6, m + 2.6, FL + 2.75, FL + 3.4, .05, .22, RED, { r: .02 }); f.sign(U.name, m, FL + 2.78, 4.1, .6, .23, .9, 'sign'); }
      if (i !== 3) { f.box('paint', m - 2.4, m + 2.4, 8.95, 9.6, .06, .2, RED, { r: .02 }); f.sign(U.name, m, 8.98, 4.1, .6, .21, .9, 'sign'); f.box('paint', m - 1.7, m + 1.7, 9.8, 11, -.3, -.12, rgb(0xd9502c), { r: .03 }); f.sign(word(2), m, 9.92, 3.2, .96, -.115, .9); } });
    // rendered tower between the hall and the tracks
    yield;
    { const T = prism([[-24.6, 45.4], [-24.6, 50.6], [-28.8, 50.6], [-28.8, 45.4]], 11.4, .35, OXIDE); T.forEach((f, i) => { f.wall('plaster', -1.6, 11.4, OXIDE, .33); if (!i) f.box('paint', 1.2, 2.4, FL, FL + 2.1, .01, .06, rgb(0x7f8a92)); }); }
    yield;
    rbox('paint', -31, 4.4, 14, 2.6, 1.1, 3.6, GREY, .05); { const A = tf.ra([-1.4, 52]), D = tf.rd([-42, -23.8]); e.solid.push({ a0: A[0], a1: A[1], d0: D[0], d1: D[1], at: tf.a(0) }); }
    // paving round it, level with the doors
    yield;
    { const lo = (a: number) => (a < 40 ? -44.2 : a < 52 ? -44.2 - (a - 40) * .55 : -50.8), hi = (a: number) => (a < -1.2 ? -23.4 : a < 8.2 ? -34.3 : a < 12.3 ? -34.3 - (a - 8.2) : a < 38.7 ? -38.4 + (a - 12.3) * .026 : a < 43.1 ? -37.7 - (a - 38.7) * 1.07 : a < 52.3 ? -42.4 + (a - 43.1) * .945 : -23.4), y = (d: number, a: number) => { const g = G(d, a), t = Math.max(0, 1 - Math.max(0, hi(a) - d - 2.6, a - 53) / 3.5); return g + (FL - g) * Math.min(1, t); };
      sheet('wsl', -5, 57, lo, a => hi(a) + .05, (d, a) => y(d, a) + .02, PAVE, .8, 1.5, 1.5); cutq(-4.7, 56.7, a => lo(a) + .3, a => hi(a) - .05); if (q) for (let a = -5; a < 57; a += 3) beam('conc', [lo(a), y(lo(a), a) + .02, a], [lo(a + 3), y(lo(a + 3), a + 3) + .02, a + 3], .18, .16, rgb(0xb5b1a7));
      for (const [d, a, s] of [[-41.6, 4, .95], [-42, 16, 1], [-42, 28, 1], [-46.6, 54.6, .95], [-29, 55.2, .9], [-37, -3, .9]] as const) pit(d, y(d, a), a, r() < .5 ? LEAF : OLIVE, s); totem(-41, y(-41, 54.4), 54.4, 'S'); for (const [d, a] of [[-43, 36], [-43, 8], [-36, 56.2]] as const) lamp(d, y(d, a), a, 6, [0]); for (const a of [20.4, 24]) bench(-41.8, y(-41.8, a), a, Math.PI / 2, 'granite'); add('paint', K.bin, -44.4, y(-44.4, 50.4), 50.4, {}); if (q) for (let i = 0; i < 6; i++) { const a = -.5 + i * .8, Y = y(-37.4, a); pipe([[-37.2, Y, a], [-37.2, Y + .78, a], [-36.4, Y + .78, a], [-36.4, Y, a]], .024, GREY, 8); }
      if (q) for (const [d, a, h, to] of [[-41, 49, 2.4, [-49, 55]], [-39.4, 51.4, -.8], [-42.8, 47.6, .7], [-41.4, 30, 0, [-41.4, 2]], [-33, 54.6, 3, [-47, 56]]] as [number, number, number, [number, number]?][]) folk(d, y(d, a) + .03, a, h, to); }
    // fence between the outer track and the yard
    yield;
    if (q) for (const [a0, a1] of [[-82, -1.8], [44.6, 112]] as const) { const at = (a: number): P3 => [-23, G(-23, a) - .05, a]; for (let a = a0; a < a1; a += 6) rail([at(a), at(Math.min(a1, a + 6))], 1.8, F ? [.15, .7, 1.25, 1.8] : [.6, 1.8], F ? .6 : 2, GREEN, .016); }

    // ---- roofs over the rows of parked cars
    yield;
    { const V = (d0: number, a0: number, d1: number, a1: number, dep: number, k: number) => { const L = Math.hypot(d1 - d0, a1 - a0), n = Math.round(L / 7), at = (t: number, o: number): [number, number] => { const ud = (d1 - d0) / L, ua = (a1 - a0) / L; return [d0 + (d1 - d0) * t + ua * o, a0 + (a1 - a0) * t - ud * o]; };
        for (let i = 0; i < n; i++) { const p = at(i / n, -dep / 2), s = at((i + 1) / n, -dep / 2), t = at((i + 1) / n, dep / 2), v = at(i / n, dep / 2), h = (x: [number, number], m: number): P3 => [x[0], G(...at((i + m) / n, 0)) + 2.55 + (k && (x === t || x === v) ? .35 : 0), x[1]], Q4: P3[] = [h(p, 0), h(v, 0), h(t, 1), h(s, 1)]; poly('corr', Q4, rgb(0xa95a54), .8); poly('corr', [...Q4].reverse().map(x => [x[0], x[1] - .05, x[2]] as P3), rgb(0xa5acae), .8); beam('paint', [Q4[0][0], Q4[0][1] - .06, Q4[0][2]], [Q4[3][0], Q4[3][1] - .06, Q4[3][2]], .1, .18, RED); beam('paint', [Q4[1][0], Q4[1][1] - .06, Q4[1][2]], [Q4[2][0], Q4[2][1] - .06, Q4[2][2]], .1, .18, RED);
          const c = at((i + .5) / n, 0), g = G(...c), m0 = at((i + .5) / n, -dep / 2), m1 = at((i + .5) / n, dep / 2); box('paint', c[0], g - .2, c[1], .16, 2.7, .16, GREY); beam('paint', [m0[0], g + 2.44, m0[1]], [m1[0], g + 2.44 + (k ? .35 : 0), m1[1]], .1, .16, GREY); }
        if (q) for (let u = 1.6, i = 0; u < L - 1; u += 2.6, i++) for (const o of dep > 6 ? [-2.1, 2.1] : [0]) if (r() < (F ? .6 : .3)) { const c = at(u / L, o); car(c[0], G(...c) + .01, c[1], Math.PI / 2 * (o > 0 ? 1 : -1), (r() * 11) | 0, 1, F && i % 12 === 0 ? 1 : 0); } };
      V(-32.6, 55.9, -32.5, 139.4, 4.6, 1); V(-43.1, 54.5, -42.8, 133.9, 7.6, 0); V(-51.9, 77.8, -55.4, 135, 5, 1); lamp(-37, G(-37, 80), 80, 7.5, [0, Math.PI]); lamp(-37, G(-37, 116), 116, 7.5, [0, Math.PI]); { const Y = G(-36, 55); pipe([[-36, Y, 58], [-36, Y + 3, 58]], .05, GREY); rbox('paint', -36, Y + 2.4, 58, .9, .9, .08, rgb(0x1f56a8), .03);  } }

    // ---- south side: head of the underpass, the path to the street, fence along the line
    yield;
    { const X = prism([[9.8, 33.3], [9.8, 50], [3.8, 50], [3.8, 33.3]], 3.5, .35, BAND), y0 = -.5; X.forEach((f, i) => { const L = f.L, H: Hole[] = i === 1 ? [{ u: L / 2, w: 1.7, y0: .4, y1: 2.3, k: 'win', n: 2 }] : i === 3 ? [{ u: L / 2, w: 2.6, y0: y0 + .05, y1: 2.35, k: 'door', n: 2, lit: 1, col: RED }] : [3, 7, 11, 14.4].map(u => ({ u, w: 2.2, y0: 1, y1: 2.4, k: 'win' as const, n: 3 })); f.wall('plaster', -2.4, 3.5, i === 0 ? OXIDE : PLAIN, .33, H, { frame: DARK, sill: null }); f.box('stone', 0, L, -2.4, y0 + (i === 3 ? .04 : .5), -.02, .05, GRAN, { us: .4 }); f.box('conc', 0, L, 2.6, 2.9, -.02, .07, BAND, { us: .3 }); if (i === 3) { f.box('paint', L / 2 - 1.9, L / 2 + 1.9, 2.45, 2.58, 0, 1.5, RED, { r: .02 }); f.sign(U.facade, L / 2, 2.72, 2.6, .69, .08, .95, 'sign'); } if (i === 0) f.sign(word(3), 13.2, 2.62, 1.4, .26, .08, .8); });
      const y = (d: number, a: number) => G(d, a) + (y0 - G(d, a)) * Math.max(0, Math.min(1, 1 - (33.2 - a - 2) / 4)) * (d < 11 ? 1 : 0) + .02; sheet('wsl', 24, 33.35, () => 3.7, () => 10.4, y, PAVE, .8, 1.5, 1.5); cutq(24.2, 33.2, () => 3.9, () => 10.2); { const d = 10.6, a = 26, g = y(d, a), h = 13, c = [[-.45, -.45], [.45, -.45], [.45, .45], [-.45, .45]] as const; rbox('conc', d, g - .4, a, 1.5, .55, 1.5, CONC, .03); c.forEach(([x, z], i) => { const [X, Z] = c[(i + 1) % 4]; box('paint', d + x, g, a + z, .1, h, .1, OXIDE); const n = q ? 11 : 4; for (let k = 0; k < n; k++) beam('paint', [d + (k % 2 ? X : x), g + 1.5 + (h - 1.7) * k / n, a + (k % 2 ? Z : z)], [d + (k % 2 ? x : X), g + 1.5 + (h - 1.7) * (k + 1) / n, a + (k % 2 ? z : Z)], .05, .05, OXIDE); }); w.quad('mesh', [d + .5, g + 3, a - .5], [d + .5, g + 3, a + .5], [d + .5, g + h - 1.4, a + .5], [d + .5, g + h - 1.4, a - .5], { col: OXIDE, uv: [0, 0, 1, 8] }); for (const s of ['E', 'W'] as const) w.face('sign', s, d, g + h - .7, a + (s === 'E' ? .52 : -.52), 1, 1, { uv: U.mark, lit: 1 }); } lamp(4.6, y(4.6, 27), 27, 5.4, [Math.PI / 2]); add('paint', K.bin, 4.4, y(4.4, 31), 31, {}); if (q) { folk(7, y(7, 29) + .02, 29, 3, [8, 25]); folk(5.6, y(5.6, 30.4) + .02, 30.4, 1.2); }
      if (q) for (const [a0, a1] of [[-20.6, 24], [50.2, 63.6], [74, 118]] as const) for (let a = a0; a < a1; a += 6) { const z = Math.min(a1, a + 6); rail([[3.5, G(3.5, a) - .05, a], [3.5, G(3.5, z) - .05, z]], 1.7, F ? [.15, .7, 1.2, 1.7] : [.6, 1.7], F ? .6 : 2, GREEN, .016); } for (const [d, a, s] of [[6.6, -12, 1], [6.2, 4, .95], [6.8, 16, 1], [7, 56, .9], [7.4, 84, 1], [7, 98, .95]] as const) plant('tree', d, G(d, a) - .1, a, r() < .5 ? PINE : OLIVE, s); }
    // flats of four floors as the map gives them, rendered, with a tiled roof and balconies; garages before them
    yield;
    { const g = 1.3, Y = g + 12.2, BR: RGB = [1, .9, .8], win = (f: Front, us: number[], x: { bal?: number[] } = {}, u0 = 0, u1 = f.L, seed = 1) => { const H: Hole[] = []; for (let k = 0; k < 4; k++) us.forEach((u, i) => H.push({ u, w: x.bal?.includes(i) ? 2 : 1.25, y0: g + .15 + 3.02 * k + (x.bal?.includes(i) && k ? 0 : .85), y1: g + 2.45 + 3.02 * k, k: 'win', n: 2, bl: (k * 5 + i * 3 + seed) % 4 === 1 ? .6 : (k + i * seed) % 5 === 2 ? .25 : 0 })); f.wall('plaster', g + 2.8, Y, CREAM, .33, H.filter(h => h.y0 > g + 2.8), { u0, u1, frame: rgb(0x6a4a34), sill: TRIM, seed }); f.wall('brick', g - 2, g + 2.8, BR, .5, H.filter(h => h.y0 < g + 2.8), { u0, u1, frame: rgb(0x6a4a34), sill: TRIM, seed }); f.box('paint', u0, u1, g + 2.72, g + 2.9, -.02, .07, TRIM); f.box('paint', u0, u1, Y - .25, Y, -.02, .18, TRIM);
        for (const i of x.bal ?? []) for (let k = 1; k < 4; k++) { const u = us[i], y = g + 3.02 * k + .1; f.box('conc', u - 1.7, u + 1.7, y - .16, y, -.02, 1.15, rgb(0xd5d0c4), { us: .3 }); if (q) rail([f.at(u - 1.65, y, .05), f.at(u - 1.65, y, 1.1), f.at(u + 1.65, y, 1.1), f.at(u + 1.65, y, .05)], 1, [.12, 1], F ? .16 : .8, DARK, .012); } };
      const A = block([25.9, -43.2], [25.9, -27.2], 14.6, Y, { k: 'hip', rise: 2.6, over: .55, col: TILE, trim: TRIM }); win(A.N, [1.9, 5.7, 10.3, 14.1], { bal: [1, 2] }, 0, A.N.L, 1); win(A.W, [2.2, 6, 9.4, 12.6], {}, 0, A.W.L, 2); win(A.S, [1.9, 5.7, 10.3, 14.1], { bal: [0, 3] }, 0, A.S.L, 3); win(A.E, [2, 5.6], {}, 0, A.E.L - 5.4, 4);
      const B = block([16.8, -27.4], [16.8, -22], 5.5, Y - 1.4, { k: 'flat', trim: TRIM }); for (const f of [B.N, B.S, B.E]) win(f, [f.L / 2], {}, 0, f.L, 5); for (const [d, a] of [[18, -39], [21, -32]] as const) box('brick', d, Y + .8, a, .7, 2.6, 1, BR, { us: .5 }), rbox('paint', d, Y + 3.4, a, .86, .12, 1.16, TRIM, .02);
      const C2 = block([11.3, -33.6], [11.3, -23.3], 7, 3.6, { k: 'gable', rise: 1.5, over: .35, col: TILE, wall: ['plaster', CREAM, .33], trim: TRIM }); for (const f of [C2.N, C2.S, C2.E, C2.W]) { f.wall('plaster', -1.6, 3.6, CREAM, .33, f === C2.N ? [2.2, 8].map(u => ({ u, w: 1, y0: 1.6, y1: 2.6 }) as Hole) : f === C2.E ? [{ u: 3.5, w: 2.6, y0: .9, y1: 3.1, k: 'dark', col: rgb(0x5b6a5a) }] : [], { frame: DARK }); f.box('stone', 0, f.L, -1.6, 1, -.02, .05, GRAN, { us: .4 }); }
      const gw = [[4.6, -48], [4.6, -34]] as [number, number][]; { const f = front(gw[1], gw[0]), y = (u: number) => G(5, -34 - u); f.wall('plaster', -1.6, Math.max(y(0), y(14)) + 1.9, CREAM, .33); f.box('paint', 0, 14, Math.max(y(0), y(14)) + 1.88, Math.max(y(0), y(14)) + 2, -.2, .06, TRIM); } for (const [d, a, s] of [[7.6, -45, .8], [8, -38, .75]] as const) plant('tree', d, G(d, a) - .1, a, LEAF, s); }
    yield;
    if (q) hedge([-24.4, -40], [-24.4, -6], (d, a) => G(d, a), 1.1, .9, PINE);
    yield;
    void busy; void span; void CONC; void P; void hall;
  });
}
