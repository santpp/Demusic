import { type P3, type RGB, rgb, rng } from './geo';
import { K } from './kit';
import { U } from './signs';
import type { Env } from './furnish';
import { platAt, roof } from './east';
import { type Front, type Hole, type Word, nw, word } from './noroeste';

/*
 * Torrelodones. A house between the outer track and a street that runs a storey higher on the hillside, two island platforms, a way under the tracks to the pine wood
 * in the south. After the aerial photograph: a pointed hall whose curved front follows the street under a flat sand-coloured roof, a piece with a grey roof of four slopes at its
 * west end and a brown one at its east end, a thin white arch before the door, pale flat roofs of 83 m over both platforms. Render, granite, colours, openings and all
 * heights are estimated. Reference frame: C-10 towards Madrid (a ahead, d to the right is south).
 */
const WORDS: Word[] = [['Paso inferior', '#1d2226', '#ffffff', '600 54px Arial, sans-serif']];
const CREAM = rgb(0xeee3cb), TRIM = rgb(0xd5cfc2), GREEN = rgb(0x3b5a47), GRAN = rgb(0xb9b4aa), CONC = rgb(0xc9c5bb), DARK = rgb(0x24282b), WHITE = rgb(0xeceeec), GREY = rgb(0x9aa1a4), PAVE = rgb(0xcbc3b5), LEAF = rgb(0x74914a), OLIVE = rgb(0x8c9150), PINE = rgb(0x5d7440);

export function* torrelodones(e: Env): Generator<void, void> {
  const { b, tf, q } = e, r = rng(29), w = nw(e, WORDS), { F, front, block, prism, sheet, cutq, glaze, G, beam, box, rbox, add, plant, hedge, rail, folk, lamp, totem, bench } = w, P = .68, EV = 6.3, ST = 3.4;
  for (const d of [3.5, -8]) { roof(e, platAt(e, d), [-45, 38], { prof: [[0, 4.42], [.5, 4.32], [1, 4.42]], th: .14, post: 'square', t: [.5], pitch: 8, paint: GREY, edge: rgb(0xd6d8d6), edgeH: .12, topCol: rgb(0xc9cbca), bot: 'corr', botCol: rgb(0xd3d6d6), light: 'line', rib: .14 }); yield; }
  yield;
  yield* b.sp.rigidly(tf.a(0), function* () {
    // ---- three pieces along the track: two storeys on this side, one towards the street
    const n = q ? 10 : 5, arc = Array.from({ length: n + 1 }, (_, i): [number, number] => { const t = i / n; return [-25.6 + 5 * t + -1.75 * Math.sin(Math.PI * t), 30 - 24.4 * t]; });
    const wins = (us: number[], y: number, h: number, W: number, k: Hole['k'] = 'win'): Hole[] => us.map((u, i) => ({ u, w: W, y0: y, y1: y + h, k, n: 2, bl: k === 'win' && (i * 3 + Math.round(y)) % 4 === 1 ? .4 : 0 }));
    yield;
    const track = (f: Front, k: number) => { const L = f.L, us = Array.from({ length: k }, (_, i) => L * (i + .5) / k), door = us.filter((_, i) => i % 3 === 1), H = [...wins(us.filter((_, i) => i % 3 !== 1), P + .95, 1.6, 1.4), ...wins(door, P + .02, 2.53, 1.35, 'door'), ...wins(us, 4.35, 1.3, 1.4)]; f.wall('plaster', -1.4, EV, CREAM, .33, H, { frame: GREEN, sill: TRIM, dep: .2 }); let u = 0; for (const x of [...door, L + .675]) { f.box('stone', u, x - .675, -1.4, P + .55, -.02, .07, GRAN, { us: .4, skip: 'f' }); u = x + .675; } f.box('stone', 0, L, 3.72, 3.92, -.02, .07, GRAN, { us: .4 }); for (const x of door) f.box('paint', x - .3, x + .3, 3.3, 3.42, .08, .3, [1, .96, .86], { lit: 2 }); };
    /** Roof of four slopes over one end piece. */
    const tent = (Q: [number, number][], top: [number, number, number], col: RGB) => Q.forEach((p, i) => { const z = Q[(i + 1) % Q.length]; w.poly('corr', [[p[0], EV + .1, p[1]], [z[0], EV + .1, z[1]], top], col, .6); });
    yield;
    { const Q: [number, number][] = [[-15.6, -9], [-15.6, 5.55], [-20.55, 5.55], [-26, -.6], [-26, -9]], X = prism(Q, EV, .1, TRIM); track(X[0], 5); for (const i of [2, 3, 4]) { const f = X[i], g = (u: number) => { const p = f.at(u, 0, .8); return G(p[0], p[2]); }; f.wall('plaster', -1.4, EV, CREAM, .33, wins(i === 4 ? [2.4, 7.6] : [f.L / 2], Math.max(4.2, Math.max(g(0), g(f.L)) + 1), 1.2, 1.3), { frame: GREEN, sill: TRIM }); } tent(Q, [-20.4, EV + 2.1, -3], rgb(0xa3a5a4)); }
    yield;
    { const Q: [number, number][] = [[-15.6, 21.55], [-15.6, 34.5], [-18.8, 35], [-25.6, 30.05]], X = prism(Q, EV, .1, TRIM); track(X[0], 4); for (const i of [1, 2]) { const f = X[i]; f.wall('plaster', -1.4, EV, CREAM, .33, i === 2 ? wins([f.L * .3, f.L * .65], 4.35, 1.3, 1.3) : [], { frame: GREEN, sill: TRIM }); f.box('stone', 0, f.L, -1.4, i === 2 ? ST + .4 : P + .55, -.02, .07, GRAN, { us: .4 }); } tent(Q, [-19.4, EV + 2, 28.8], rgb(0x7d675d)); }
    // the pointed hall: glass between granite piers along the curve
    yield;
    { const T = 7.1, Q: [number, number][] = [[-15.6, 5.6], [-15.6, 21.5], ...arc], X = prism(Q, T, .35, WHITE, rgb(0xb39d7c)); track(X[0], 6); X[0].wall('plaster', EV, T, CREAM, .33); { const f = X[0], m = f.L / 2; f.box('paint', m - 2.2, m + 2.2, 3.5, 4.16, .08, .2, DARK, { r: .02 }); f.sign(U.name, m, 3.54, 3.95, .58, .206, .85, 'sign'); } X[1].wall('plaster', EV - .1, T, CREAM, .33); X[X.length - 1].wall('plaster', EV - .1, T, CREAM, .33);
      const mid = Math.round(n * .62); for (let i = 2; i < X.length - 1; i++) { const f = X[i], L = f.L, y = (u: number) => { const p = f.at(u, 0, .8); return G(p[0], p[2]); }, lo = Math.min(y(0), y(L)) - .5; f.wall('stone', lo, ST + .04, GRAN, .4); glaze(f, 0, L, ST + .04, 6.6, { rails: [ST + 2.15], room: ST, col: GREEN, pitch: 1.2 }); f.box('conc', 0, L, 6.6, T, -.2, .05, CONC, { us: .3 }); f.box('stone', -.2, .2, lo, 6.6, -.1, .14, GRAN, { us: .5 });
        if (i === mid + 2) { const u = L / 2; f.box('paint', u - 1.4, u + 1.4, ST + 2.2, ST + 2.36, 0, 1.25, GREEN, { r: .02 }); f.box('paint', u - 1.75, u + 1.75, 7.3, 8.24, .02, .16, WHITE, { r: .03 }); f.sign(U.facade, u, 7.34, 3.25, .863, .166, .95, 'sign'); f.box('paint', u - .5, u + .5, ST + 2.12, ST + 2.19, .5, .62, [1, 1, .95], { lit: 2.2 }); } }
      // white arch standing free before the door
      const A = (t: number): P3 => [-26.6 - 1.2 * Math.sin(Math.PI * t), 6.7, 3 + 15 * t], k = q ? 10 : 5; for (let i = 0; i < k; i++) beam('paint', A(i / k), A((i + 1) / k), .5, .22, WHITE); for (const t of [.03, .5, .97]) { const p = A(t); box('paint', p[0], G(p[0], p[2]) - .2, p[2], .16, 6.8 - G(p[0], p[2]), .16, WHITE); } }
    yield;
    { const lo = (a: number) => { const t = Math.max(0, Math.min(1, (30 - a) / 24.4)); return a > 30 ? -25.6 + (a - 30) * 1.35 : -25.6 + 5 * t - 1.75 * Math.sin(Math.PI * t); }, y = (_: number, a: number) => G(-28, a) + .1; sheet('wsl', 6, 34.6, () => -28, a => lo(a) - .05, y, PAVE, .8, 1.5, 3); cutq(6.3, 34.3, () => -27.8, a => lo(a) - .3); totem(-26.8, y(0, 33.6), 33.6, 'S', 4); bench(-24.4, y(0, 8), 8, 0, 'granite'); add('paint', K.bin, -26.4, y(0, 24), 24, {}); }
    yield;
    { const A = tf.ra([-9, 34.8]), D = tf.rd([-26, -15]); e.solid.push({ a0: A[0], a1: A[1], d0: D[0], d1: D[1], at: tf.a(0) }); }
    // walls that hold the slope at both ends, fence of the outer track
    yield;
    for (const [a0, a1] of [[-34, -9], [34.6, 96]] as const) { const d = -16.4; for (let a = a0; a < a1; a += 6) { const z = Math.min(a1, a + 6), y = (x: number) => Math.max(-.3, G(-18.6, x) + .15); w.wall('stone', [d, a], [d, z], -1.4, [y(a), y(z)], GRAN, .4); beam('conc', [d, y(a) + .04, a], [d, y(z) + .04, z], .4, .12, TRIM); if (q) rail([[d, y(a) + .1, a], [d, y(z) + .1, z]], 1.1, F ? [.15, .6, 1.1] : [.6, 1.1], F ? .8 : 2.4, GREEN, .016); } }
    yield;
    sheet('wsl', -9, 34.6, () => -15.7, () => -14.35, () => -.28, PAVE, .8);
    yield;
    for (const [d, a, s] of [[-22, -13, 1], [-21.5, -24, .95], [-21.6, 44, .95], [-21.2, 56, 1]] as const) plant('tree', d, G(d, a) - .1, a, r() < .5 ? LEAF : OLIVE, s); for (let i = 0; i < (q ? 26 : 8); i++) { const a = i % 2 ? -32 + r() * 22 : 39 + r() * 54, d = -18 - r() * 5; plant('bush', d, G(d, a) - .1, a, r() < .5 ? OLIVE : PINE, .6 + r() * .6); }

    // ---- south exit of the underpass: small glazed head, paving, way to the street
    yield;
    { const X = block([13.8, 40.8], [13.8, 47.2], 3.4, 2.5, { k: 'flat', trim: GREEN, cap: .3 }), y = -.62; for (const f of [X.S, X.N, X.E, X.W]) { f.wall('stone', -1.8, y + .5, GRAN, .4); glaze(f, 0, f.L, y + .5, 2.5, { rails: [y + 2.2], room: y, col: GREEN }); } const f = X.S, u = f.L / 2; f.box('paint', u - 1.3, u + 1.3, y - .1, y + 2.3, -.1, .09, [.05, .05, .055]); f.box('paint', u - 1.6, u + 1.6, y + 2.42, y + 2.58, 0, 1.2, GREEN, { r: .02 }); f.sign(word(0), u, y + 2.62, 2.1, .39, .08, .85); f.box('paint', u - .8, u + .8, y + 2.36, y + 2.42, .3, .42, [1, 1, .95], { lit: 2.2 });
      const Y = (d: number, a: number) => { const g = G(d, a), t = Math.max(0, 1 - Math.max(0, d - 14.6) / 3); return g + (y - g) * t + .02; }; sheet('wsl', 38, 50, a => (a < 40.8 || a > 47.2 ? 10.4 : 13.8), () => 17.8, Y, PAVE, .8, 1.5, 1.5); cutq(38.2, 49.8, () => 10.6, () => 17.5); totem(15.4, Y(15.4, 49), 49, 'S', 4); lamp(16.6, Y(16.6, 39.2), 39.2, 5.4, [0]); bench(15.6, Y(15.6, 41), 41, Math.PI * 1.5, 'granite'); add('paint', K.bin, 14.4, Y(14.4, 47.8), 47.8, {}); if (q) { folk(15.8, Y(15.8, 44.6), 44.6, 1.7, [15.8, 39]); folk(16.4, Y(16.4, 47.2), 47.2, 1.2); } }
    yield;
    if (q) for (const [a0, a1] of [[-110, 38], [50, 116]] as const) for (let a = a0; a < a1; a += 6) { const z = Math.min(a1, a + 6), d = 10.6; rail([[d, G(d, a) - .05, a], [d, G(d, z) - .05, z]], 1.5, F ? [.15, .8, 1.5] : [.6, 1.5], F ? .9 : 2.4, GREEN, .016); }
    yield;
    for (let i = 0; i < (q ? 20 : 8); i++) { const a = -104 + r() * 212; if (a > 34 && a < 54) continue; plant('bush', 12.4 + r() * 1.6, G(13, a) - .1, a, r() < .5 ? OLIVE : PINE, .7 + r() * .6); } if (q) hedge([-27.1, 39], [-27.1, 60], (d, a) => G(d, a), 1, .8, PINE);
    yield;
    if (q) for (const [a, h, to] of [[18, -1.6, undefined], [21, 0, [-27.4, 32]], [14, 0, [-27.2, -6]]] as [number, number, [number, number]?][]) { const d = -27.4; folk(d, G(d, a) + .12, a, h, to); }
  });
}
