import { type RGB, rgb, rng } from './geo';
import { K } from './kit';
import { U } from './signs';
import type { Env } from './furnish';
import { type Front, type Hole, nw } from './noroeste';

/*
 * Galapagar-La Navata. A small stop with two side platforms in a slight curve and a footbridge (written source), beside the wooded valley of the
 * Guadarrama. The outlines of the house, of the low store and of the hut follow the open map, and so does the place of the footbridge, where
 * its two footpaths end. Render, granite, tiles, colours, openings, heights and the forecourt are estimated. Reference frame: C-10 towards Madrid.
 */
const CREAM = rgb(0xefe5cf), TRIM = rgb(0xd5cfc2), TILE: RGB = [.98, .74, .6], GREEN = rgb(0x35573f), GRAN = rgb(0xb9b4aa), DARK = rgb(0x24282b), WHITE = rgb(0xeceeec), GREY = rgb(0x9aa1a4), PAVE = rgb(0xcbc3b5), LEAF = rgb(0x74914a), OLIVE = rgb(0x8c9150), PINE = rgb(0x5d7440);

export function* galapagar(e: Env): Generator<void, void> {
  const { b, tf, q } = e, r = rng(41), w = nw(e, []), { F, block, sheet, cutq, edge, G, pipe, box, rbox, span, add, plant, hedge, rail, folk, lamp, totem, bench, pit } = w, P = .68, S0 = edge(3.6, 1), EV = 4.9, L0 = -.95;
  yield;
  yield* b.sp.rigidly(tf.a(0), function* () {
    // ---- the house: one floor on a granite base, tiled gable roof
    const M = block([14.2, 3.2], [13.3, 20.1], 7.1, EV, { k: 'gable', rise: 2.2, over: .5, col: TILE, wall: ['plaster', CREAM, .33], trim: TRIM });
    yield;
    const skin = (f: Front, foot: number, us: number[], doors: number[]) => { const H: Hole[] = us.map((u, i) => doors.includes(i) ? { u, w: 1.5, y0: P + .02, y1: P + 2.85, k: 'door', n: 2, lit: i === 2 ? 1 : 0 } : { u, w: 1.2, y0: P + 1, y1: P + 2.85, k: 'win', n: 2, bl: i % 3 === 1 ? .35 : 0 }); f.wall('plaster', -1.8, EV, CREAM, .33, H, { frame: GREEN, sill: TRIM, dep: .2 }); for (const h of H) { const a = h.u - h.w / 2, z = h.u + h.w / 2; for (const [p, s, l, t] of [[a - .18, a, h.y0, h.y1], [z, z + .18, h.y0, h.y1], [a - .18, z + .18, h.y1, h.y1 + .28]]) f.box('stone', p, s, l, t, -.02, .06, GRAN, { us: .5 }); }
      let u = 0; for (const h of [...H.filter(x => x.k === 'door'), { u: f.L, w: 0 }]) { f.box('stone', u, h.u - h.w / 2, -1.8, foot, -.02, .08, GRAN, { us: .4, skip: 'f' }); if (h.w) f.box('stone', h.u - h.w / 2, h.u + h.w / 2, -1.8, P + .02, -.02, .08, GRAN, { us: .4 }); u = h.u + h.w / 2; } f.box('paint', 0, f.L, EV - .22, EV, -.02, .16, TRIM, { r: .03 }); for (const c of [0, f.L]) f.quoin(c, foot, EV - .24, GRAN); };
    yield;
    const U5 = (f: Front) => [.1, .3, .5, .7, .9].map(t => f.L * t); skin(M.S, P + .6, U5(M.S), [1, 2, 3]); skin(M.N, P + .6, U5(M.N), [1, 2, 3]); skin(M.E, P + .6, [M.E.L / 2], []); skin(M.W, P + .6, [M.W.L * .3, M.W.L * .7], []);
    yield;
    { const f = M.S, m = f.L / 2; f.box('paint', m - 1.65, m + 1.65, P + 3.22, P + 4.1, .02, .14, WHITE, { r: .03 }); f.sign(U.facade, m, P + 3.26, 3, .797, .146, .95, 'sign'); const g = M.N; g.box('paint', g.L / 2 - 2, g.L / 2 + 2, P + 3.3, P + 3.92, .02, .14, DARK, { r: .02 }); g.sign(U.name, g.L / 2, P + 3.34, 3.7, .54, .146, .85, 'sign'); for (const h of [f, g]) for (const u of [h.L * .2, h.L * .8]) { h.box('paint', u - .1, u + .1, P + 2.5, P + 2.85, .02, .22, DARK, { r: .02 }); h.box('paint', u - .07, u + .07, P + 2.44, P + 2.5, .05, .19, [1, .93, .78], { lit: 2.2 }); } }
    yield;
    box('plaster', 10.4, EV + 1.4, 7, .7, 2.2, 1, CREAM, { us: .33 }); rbox('paint', 10.4, EV + 3.6, 7, .86, .12, 1.16, TRIM, .02); { const A = tf.ra([2.9, 20.2]), D = tf.rd([6.2, 14.2]); e.solid.push({ a0: A[0], a1: A[1], d0: D[0], d1: D[1], at: tf.a(0) }); }
    yield;
    sheet('wsl', -13, 27, a => S0(a) - .25, () => 7.2, () => P - .012, PAVE, .8); for (const [a, z] of [[-13, 3.2], [20.1, 27]] as const) w.wall('stone', [7.2, a], [7.2, z], -1.8, P, GRAN, .4); if (q) for (const [a, z] of [[-13, 3], [20.3, 27]] as const) rail([[7.1, P, a], [7.1, P, z]], 1.05, F ? [.15, .6, 1.05] : [.6, 1.05], 1.5, GREEN, .02);
    // the low store beside it
    yield;
    { const X = block([16.8, -23], [16.9, -14.4], 9.2, 1.9, { k: 'gable', rise: 1.5, over: .35, col: TILE, wall: ['stone', GRAN, .4], trim: TRIM }); for (const f of [X.S, X.N, X.E, X.W]) { const H: Hole[] = f === X.S ? [{ u: 2.4, w: 1.1, y0: -.85, y1: 1.25, k: 'door', n: 1 }, { u: 6.2, w: 1, y0: .1, y1: 1.1, k: 'win', n: 2 }] : f === X.E ? [{ u: f.L / 2, w: 1.2, y0: .1, y1: 1.1, k: 'win', n: 2 }] : []; f.wall('stone', -1.9, 1.9, GRAN, .4, H, { frame: GREEN, sill: TRIM }); } }
    // ---- forecourt: landing, steps, ramp along the wall, trees and seats
    yield;
    { const fy = (d: number, a: number) => { const g = G(d, a), t = Math.max(0, Math.min(1, (21.4 - d) / 3)); return g + (L0 - g) * t + .02; }, dF = (a: number) => 14.25 - (a - 3.2) * .053, top = P; sheet('wsl', -11, 27, a => (a > 3 && a < 20.4 ? dF(a) : 7.3), () => 21.4, fy, PAVE, .8, 1.5, 1.5); cutq(-10.7, 26.7, () => 7.5, () => 21);
      const a0 = 6.6, a1 = 16.7; span('stone', [13.4, 16.2], [-1.6, top], [a0, a1], GRAN, { us: .4 }); const n = 10, h = (top - L0) / n; for (let i = 1; i < n; i++) span('stone', [16.2 + (i - 1) * .32, 16.2 + i * .32], [-1.6, top - i * h], [9, 14.3], rgb(0xc6c1b6), { us: .4 }); if (q) { for (const a of [9, 11.65, 14.3]) rail([[16.2, top, a], [16.2 + (n - 1) * .32, L0, a]], .95, [.5, .95], 1.6, GREEN, .02); rail([[16.1, top, 9], [16.1, top, a0 + .1], [14.4, top, a0 + .1]], 1, F ? [.15, .6, 1] : [.5, 1], 1.4, GREEN, .02); rail([[16.1, top, 14.3], [16.1, top, a1]], 1, F ? [.15, .6, 1] : [.5, 1], 1.4, GREEN, .02); }
      { const y1 = fy(15, 34) - .02, R0 = 16.7, R1 = 36; w.quad('wsl', [14.1, top, R0], [16.2, top, R0], [16.2, y1, R1], [14.1, y1, R1], { col: PAVE, uv: [0, 0, 1.7, 15] }); w.quad('stone', [16.2, -1.6, R0], [16.2, -1.6, R1], [16.2, y1, R1], [16.2, top, R0], { col: GRAN, uv: [0, 0, 7.6, .9] }); w.quad('stone', [14.1, -1.6, R1], [14.1, -1.6, R0], [14.1, top, R0], [14.1, y1, R1], { col: GRAN, uv: [0, 0, 7.6, .9] }); if (q) for (const d of [14.15, 16.15]) rail([[d, top, R0], [d, y1, R1]], 1, F ? [.15, .6, 1] : [.5, 1], 1.4, GREEN, .02); }
      for (const [d, a, s] of [[19.6, -8, 1], [19.6, -2, .85], [19.6, 25, .85], [10.6, -9, .9]] as const) pit(d, fy(d, a), a, r() < .5 ? LEAF : OLIVE, s); for (const [d, a] of [[18.8, 1.6], [18.8, 21.4]] as const) bench(d, fy(d, a), a, Math.PI / 2, 'granite'); totem(20.2, fy(20.2, 11.6), 7, 'S', 4); lamp(20.4, fy(20.4, 15), 16, 5.6, [-Math.PI / 2], GREEN); lamp(14, fy(14, -6), -6, 5.6, [Math.PI / 2], GREEN); add('paint', K.bin, 18, fy(18, 6), 6, {}); if (q) for (let i = 0; i < 4; i++) { const a = -3 + i * .8, Y = fy(12, a); pipe([[11.6, Y, a], [11.6, Y + .78, a], [12.4, Y + .78, a], [12.4, Y, a]], .024, GREY, 8); }
      if (q) for (const [d, a, h, to] of [[17.6, 4, 1.4, [18.6, -9]], [20.2, 12.6, 2.6], [15, 12, 1.5]] as [number, number, number, [number, number]?][]) folk(d, d < 16 ? top + .01 : fy(d, a) + .01, a, h, to); }
    // landing of the footbridge on the north side and the path to the wood
    yield;
    { const N0 = edge(-7, -1), y = (d: number, a: number) => P + (G(d, a) - P) * Math.max(0, Math.min(1, (N0(57) - .6 - d) / 6)); sheet('wsl', 55.6, 60, () => N0(57) - 7, a => N0(a) + .25, (d, a) => y(d, a) + .01, PAVE, .8, 1.5, 1.5); cutq(55.8, 59.8, () => N0(57) - 6.6, a => N0(a) - .1); for (const a of [55.6, 60]) w.wall('stone', a < 57 ? [N0(57) - 7, a] : [N0(a), a], a < 57 ? [N0(a), a] : [N0(57) - 7, a], -2, a < 57 ? [G(N0(57) - 7, a) + .1, P + .1] : [P + .1, G(N0(57) - 7, a) + .1], GRAN, .35); }
    // planting on both sides
    yield;
    for (let i = 0; i < (q ? 34 : 12); i++) { const a = -112 + r() * 226, s = i % 3 ? 1 : 0, d = s ? edge(-7, -1)(Math.max(-115, Math.min(115, a))) - 3 - r() * 4 : S0(Math.max(-115, Math.min(115, a))) + 2.6 + r() * 1.5; if ((!s && a > -26 && a < 40) || (s && a > 50 && a < 65)) continue; plant(r() < .3 ? 'tree' : 'bush', d, G(d, a) - .1, a, [OLIVE, PINE, LEAF][i % 3], .7 + r() * .5); } if (q) hedge([20.9, 24], [20.9, -10], (d, a) => G(d, a), .8, .8, PINE);
  });
}
