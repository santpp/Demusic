import { type RGB, rgb, rng } from './geo';
import { C, K } from './kit';
import { U } from './signs';
import type { Env } from './furnish';
import { type Front, nw } from './noroeste';

/*
 * Mirasierra-Paco de Lucía, opened in February 2018 above the underground station (written source). Two side platforms in a cutting; the building
 * lies across the tracks at the west end, on the outline of the open map, with a park and a street on its low northern side and a higher street
 * in the south. Its glass, fins, doors, base, both forecourts and all heights are estimated. Reference frame: C-7 towards Madrid.
 */
const STEEL = rgb(0x4a5157), ALU = rgb(0xc3c8c9), CONC = rgb(0xcac8c1), GREY = rgb(0x9aa1a4), WHITE = rgb(0xeceeec), PAVE = rgb(0xd0ccc2), LEAF = rgb(0x74914a), OLIVE = rgb(0x8c9150), PINE = rgb(0x5d7440);

export function* mirasierra(e: Env): Generator<void, void> {
  const { b, tf, q } = e, r = rng(37), [a0, a1] = tf.ra([-124, -19]);
  // panel walls behind both platforms as far as the roofs reach
  yield;
  for (const p of e.plats) { if (p.island) continue; const f = p.f, W = (a: number) => (f < 0 ? p.R(a) + .02 : p.L(a) - .02), x0 = Math.max(a0, p.a0), x1 = Math.min(a1, p.a1), sw = (m: string, y0: number, y1: number, col: RGB, o = 0) => b.sweep(m, a => { const d = W(a) + f * o; return f < 0 ? [[d, y0], [d, y1]] : [[d, y1], [d, y0]]; }, x0, x1, { col, wall: true, vs: .42 });
    b.addLamp({ d: p.line(0), y: 4.4, a0: x0, a1: x1, i: 1.2 }); sw('panel', p.h, 3.9, rgb(0xe4e5e2)); sw('paint', 3.0, 3.18, C.blue, .02); b.sweep('conc', a => { const d = W(a); return f < 0 ? [[d - .08, 3.9], [d - .08, 4.05], [d + .3, 4.05], [d + .3, -1]] : [[d - .3, -1], [d - .3, 4.05], [d + .08, 4.05], [d + .08, 3.9]]; }, x0, x1, { col: rgb(0xb8b4aa), vs: .25 }); e.solid.push({ a0: x0, a1: x1, d0: W(0) - .5, d1: W(0) + .5 }); }
  yield;
  const w = nw(e, []), { F, front, prism, sheet, cutq, glaze, G, pipe, add, plant, hedge, rail, folk, lamp, totem, bench, pit } = w, Y = 6.8, T = 12.2;
  yield;
  yield* b.sp.rigidly(tf.a(-104), function* () {
    // ---- upright fins before the glass and a dark edge above and below
    const N = -28.5, S = 19.1, sides: Front[] = [front([S, -124], [S, -84]), front([S, -84], [N, -84]), front([N, -84], [N, -124]), front([N, -124], [S, -124])];
    yield;
    for (const [i, f] of sides.entries()) { f.box('paint', -.3, f.L + .3, Y - .42, Y - .02, 0, .38, STEEL, { r: .02 }); f.box('paint', -.3, f.L + .3, T - .5, T + .1, 0, .38, STEEL, { r: .02 }); const p = q > 1 ? 1.2 : q ? 2.4 : 4.8, n = Math.round(f.L / p); for (let k = 0; k <= n; k++) { const u = f.L * k / n; if (i === 0 && Math.abs(u - 21) < 5) continue; f.box('paint', u - .035, u + .035, Y, T - .5, .1, .36, ALU); } }
    // ---- south: the street is nearly level with the floor; base, doors, forecourt
    yield;
    { const f = sides[0], u = 21; f.box('conc', 0, f.L, 2.4, Y - .4, -1.2, .1, CONC, { us: .3 }); sides[1].box('conc', 0, 9, -.5, Y - .4, -.6, .1, CONC, { us: .3 }); sides[3].box('conc', sides[3].L - 9, sides[3].L, -1, Y - .4, -.6, .1, CONC, { us: .3 }); f.box('paint', u - 4.6, u + 4.6, Y + 2.9, Y + 3.12, 0, 3, STEEL, { r: .03 }); for (const x of [u - 4.3, u + 4.3]) f.box('paint', x - .07, x + .07, Y - .1, Y + 2.9, 2.7, 2.84, STEEL); for (const x of [u - 2.4, u, u + 2.4]) { f.box('paint', x - 1, x + 1, Y + 2.84, Y + 2.9, 1.4, 1.55, [1, 1, .97], { lit: 2.4 }); f.box('paint', x - 1.15, x + 1.15, Y + 2.3, Y + 2.42, .02, .12, STEEL); for (const z of [-1.1, 0, 1.1]) f.box('paint', x + z - .04, x + z + .04, Y, Y + 2.4, .02, .12, STEEL); }
      const y = (d: number, a: number) => { const g = G(d, a), t = Math.max(0, Math.min(1, (27.4 - d) / 6)); return g + (Y - g) * t + .02; }; sheet('wsl', -122, -80, () => 19.15, () => 27.6, y, PAVE, .8, 1.5, 1.5); cutq(-121.7, -80.3, () => 19.3, () => 27.2); for (const [a, k] of [[-122, 1], [-80, 0]] as const) { const D = [19.2, 23.4, 27.6]; for (let i = 0; i < 2; i++) { const p = D[i], z = D[i + 1]; w.wall('conc', k ? [z, a] : [p, a], k ? [p, a] : [z, a], 2, k ? [y(z, a) + .1, y(p, a) + .1] : [y(p, a) + .1, y(z, a) + .1], CONC, .3); if (q) rail([[p, y(p, a) + .1, a], [z, y(z, a) + .1, a]], 1, F ? [.15, .6, 1] : [.5, 1], 1.6, GREY, .02); } }
      totem(24.8, y(24.8, -95), -95, 'S'); for (const a of [-116, -86]) lamp(25.6, y(25.6, a), a, 6.4, [-Math.PI / 2], GREY); for (const [d, a] of [[25.6, -119], [25.8, -109.5], [25.8, -90.6], [25.6, -82.6]] as const) pit(d, y(d, a), a, r() < .5 ? LEAF : OLIVE, .9); for (const a of [-112.8, -87.6]) bench(24, y(24, a), a, Math.PI / 2, 'granite'); add('paint', K.bin, 21, y(21, -97), -97, {}); if (q) for (let i = 0; i < 6; i++) { const a = -119 + i * .8; pipe([[21, y(21, a), a], [21, y(21, a) + .78, a], [21.8, y(21.8, a) + .78, a], [21.8, y(21.8, a), a]], .024, GREY, 8); }
      if (q) for (const [d, a, h, to] of [[22, -103, 1.5, [26.4, -112]], [23.4, -99.4, -.6], [24.2, -100.2, 2.2], [21.2, -106, 1.6]] as [number, number, number, [number, number]?][]) folk(d, y(d, a) + .01, a, h, to); }
    // ---- north: a lower hall on the level of the park, with the way up inside
    yield;
    { const g = Math.min(G(-29, -92), G(-29, -112)) + .15, X = prism([[-15, -112], [-15, -91], [-28.1, -91], [-28.1, -112]], Y - .42, .02, STEEL); X.forEach((f, i) => { if (!i) { f.wall('conc', -1.4, Y - .42, CONC, .3); return; } f.wall('conc', -1.4, g + .3, CONC, .3); if (i !== 2) { f.wall('panel', g + .3, Y - .42, rgb(0xe0e1de), .42); f.box('paint', 0, f.L, 4.9, 5.05, -.02, .04, C.blue); return; } glaze(f, 0, f.L, g + .3, Y - .42, { rails: [g + 2.5], room: g, col: STEEL, pitch: 1.5 }); const u = f.L / 2; f.box('paint', u - 3.2, u + 3.2, g + 2.7, g + 2.9, 0, 2.2, STEEL, { r: .03 }); f.box('paint', u - 1.8, u + 1.8, g + 3.05, g + 4.02, .08, .22, WHITE, { r: .03 }); f.sign(U.facade, u, g + 3.1, 3.3, .876, .226, .95, 'sign'); for (const x of [u - 1.5, u + 1.5]) f.box('paint', x - .7, x + .7, g + 2.63, g + 2.7, 1, 1.14, [1, 1, .97], { lit: 2.4 }); });
      const y = (d: number, a: number) => { const G0 = G(d, a), t = Math.max(0, Math.min(1, (d + 37) / 5)) * Math.max(0, Math.min(1, (a + 116) / 3, (-87 - a) / 3)); return G0 + (g - G0) * t + .02; }; sheet('wsl', -116, -87, () => -37, () => -28.05, y, PAVE, .8, 1.5, 1.5); cutq(-115.7, -87.3, () => -36.6, () => -28.2); totem(-32, y(-32, -95), -95, 'S', 4); lamp(-34.6, y(-34.6, -106), -106, 6, [Math.PI / 2], GREY); bench(-33.6, y(-33.6, -109.6), -109.6, -Math.PI / 2, 'granite'); add('paint', K.bin, -30, y(-30, -98), -98, {}); for (const [d, a] of [[-34.8, -112.6], [-34.8, -90.4]] as const) pit(d, y(d, a), a, LEAF, .85); if (q) { folk(-31.4, y(-31.4, -102), -102, -1.5, [-35, -92]); folk(-32.6, y(-32.6, -104), -104, 1.2); } }
  });
  // ---- banks: shrubs behind the walls, a hedge along the southern top
  yield;
  b.sp.rigid(tf.a(0), () => { for (let i = 0; i < (q ? 44 : 14); i++) { const a = -78 + r() * 176, s = i % 2, d = s ? 11.6 + r() * 5 : -14 - r() * 5; plant('bush', d, G(d, a) - .1, a, [OLIVE, PINE, LEAF][i % 3], .7 + r() * .7); } for (const [d, a] of [[16.8, -70], [17.4, -46], [17, -20], [17.4, 8], [17.2, 34], [-19.6, 26], [-20, 50], [-19.6, 78]] as const) plant('tree', d, G(d, a) - .1, a, r() < .5 ? LEAF : OLIVE, .9 + r() * .2); if (q) hedge([19.6, -78], [19.6, 40], (d, a) => G(d, a), 1, .9, PINE); });
}
