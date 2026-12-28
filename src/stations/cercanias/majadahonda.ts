import { type P3, type RGB, rgb, rng } from './geo';
import { K } from './kit';
import { U } from './signs';
import type { Env } from './furnish';
import { type Front, type Hole, type Word, nw, word } from './noroeste';
import { rodT } from './west';

/*
 * Majadahonda. Opened in 1989 with two halls one above the other, stairs and escalators, an underpass and a car park on three floors (Renfe).
 * Outlines follow the open map: the many-cornered building at the west end of the south platform, the long car park behind the north one, the
 * link between them under the tracks, the pine woods on both sides. The line leaves a bank in the west for a cutting in the east, so the street
 * door lies below the platforms. Brick, bands, glazing, colours and heights are estimated. Reference frame: C-7 towards Madrid.
 */
const WORDS: Word[] = [
  ['MAJADAHONDA', '#efece4', '#7a1f22', '800 58px Arial, sans-serif'], ['Aparcamiento', '#1f56a8', '#ffffff'], ['P', '#1f56a8', '#ffffff', '800 84px Arial, sans-serif'], ['CAFETERÍA', '#5a2f1e', '#f4e6c8'], ['Paso inferior', '#1d2226', '#ffffff', '600 54px Arial, sans-serif'], ['TAXI', '#1f56a8', '#ffffff', '800 70px Arial, sans-serif'], ['Salida Monte del Pilar', '#1d2226', '#ffffff', '700 40px Arial, sans-serif'],
];
const BRICK: RGB = [1, .93, .86], BAND = rgb(0xe2ddd1), RED = rgb(0xa8202c), STEEL = rgb(0x6b7479), CONC = rgb(0xc9c5bb), DARK = rgb(0x24282b), WHITE = rgb(0xeceeec), GREY = rgb(0x9aa1a4), PAVE = rgb(0xcbc3b5), LEAF = rgb(0x74914a), PINE = rgb(0x5d7440), GRAN = rgb(0xb9b4aa);
const line = (T: [number, number][], x: number) => { if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x < T[i][0]) { const [a, p] = T[i - 1], [z, s] = T[i]; return p + (s - p) * (x - a) / (z - a); } return T[T.length - 1][1]; };

export function* majadahonda(e: Env): Generator<void, void> {
  const { b, tf, q } = e, r = rng(31), w = nw(e, WORDS), { F, front, block, prism, poly, sheet, cutq, edge, busy, glaze, G, beam, pipe, box, rbox, span, add, plant, hedge, rail, car, folk, lamp, totem, bench, pit, sign } = w, P = .68, S0 = edge(3.8, 1), E0 = -1.75;
  yield;
  const mid = (i: number): [number, number, number, number] => { const [a, c, z, k] = word(i), m = (a + z) / 2, h = (z - a) * .09; return [m - h, c, m + h, k]; };
  yield;
  yield* b.sp.rigidly(tf.a(0), function* () {
    // ---- station building: street hall below, platform hall above
    const TOP = 5.3, Q: [number, number][] = [[20.2, -99.9], [20.7, -95.3], [21.2, -89.4], [13.4, -88.7], [13.7, -85.7], [3.7, -84.8], [1.9, -106.9], [10.8, -107.9], [11.2, -104.5], [19.3, -105.3], [19.8, -99.95]];
    yield;
    const X = prism(Q, TOP, .5, BAND), out = (f: Front, u: number) => { const p = f.at(u, 0, 1); return G(p[0], p[2]); };
    yield;
    X.forEach((f, i) => { const L = f.L; if (L < .3) return; const track = i === 5, base = track ? P - .7 : Math.min(out(f, .3), out(f, L - .3)) - .5, H: Hole[] = [], n = Math.max(1, Math.round(L / 3.4));
      if (track) { for (const u of [3.4, 18.9]) H.push({ u, w: 3.4, y0: P + .95, y1: P + 2.7, k: 'win', n: 3 }); H.push({ u: L / 2, w: 6.4, y0: P + .02, y1: P + 2.75, k: 'shop', n: 4, col: RED }); }
      else if (L > 2.6) for (let k = 0; k < n; k++) { const u = L * (k + .5) / n, W = Math.min(2.5, L / n - .7); H.push({ u, w: W, y0: P + .95, y1: P + 2.9, k: 'win', n: 3, bl: (k + i) % 4 === 1 ? .3 : 0 }); if (out(f, u) < -.9) H.push({ u, w: W, y0: Math.max(out(f, u) + .9, E0 + .5), y1: .05, k: 'win', n: 3 }); }
      f.wall('brick', base, TOP, BRICK, .5, H, { frame: RED, sill: BAND, dep: .22 }); f.box('conc', 0, L, .18, .52, -.02, .07, BAND, { us: .3 }); f.box('conc', 0, L, P + 3.1, P + 3.42, -.02, .07, BAND, { us: .3 }); if (!track) f.box('stone', 0, L, base, Math.max(base + .3, Math.max(out(f, .3), out(f, L - .3)) + .35), -.02, .06, GRAN, { us: .4 }); });
    yield;
    { const f = X[5], m = f.L / 2; f.box('paint', m - 4, m + 4, P + 3, P + 3.14, 0, 1.6, RED, { r: .02 }); f.box('paint', m - 2.3, m + 2.3, P + 3.5, P + 4.16, .06, .18, DARK, { r: .02 }); f.sign(U.name, m, P + 3.55, 4.1, .6, .186, .85, 'sign'); for (const u of [m - 2, m, m + 2]) f.box('paint', u - .6, u + .6, P + 2.94, P + 2.99, .7, .82, [1, 1, .96], { lit: 2.3 }); const A = tf.ra([-107.6, -84.9]), D = tf.rd([3.4, 21]); e.solid.push({ a0: A[0], a1: A[1], d0: D[0], d1: D[1], at: tf.a(0) }); }
    yield;
    sheet('wsl', -107, -80, a => S0(a) - .25, a => (a < -84.8 ? 3.9 + (a + 84.8) * .085 : S0(a) + 2), () => P - .012, PAVE, .8, 1.5, 1); w.wall('conc', [S0(-80) + 2, -84.7], [S0(-80) + 2, -80], -2.5, P, CONC, .3); w.wall('conc', [S0(-80) + 2, -80], [S0(-80) - .3, -80], -2.5, P, CONC, .3); if (q) rail([[S0(-80) + 1.9, P, -84.6], [S0(-80) + 1.9, P, -80.1], [S0(-80) + .1, P, -80.1]], 1.05, F ? [.15, .6, 1.05] : [.6, 1.05], 1.5, RED, .022);
    // glazed porch at the street, with the name over it
    yield;
    { const Y = block([24.1, -101.4], [24.7, -93.6], 4.2, 1.35, { k: 'flat', trim: RED, cap: .4 }); for (const f of [Y.S, Y.E, Y.W]) { f.wall('stone', E0 - 1, E0 + .05, GRAN, .4); glaze(f, 0, f.L, E0 + .05, 1.35, { rails: [E0 + 2.2], room: E0, col: RED, pitch: 1.4 }); }
      const f = Y.S, m = f.L / 2; f.box('paint', m - 2, m + 2, E0 + 2.2, E0 + 2.34, 0, 1.6, RED, { r: .02 }); f.box('paint', m - 1.95, m + 1.95, 1.76, 2.8, -.15, 0, WHITE, { r: .03 }); f.sign(U.facade, m, 1.8, 3.6, .955, .006, .95, 'sign'); if (q) for (const u of [m - .7, m + .7]) f.box('paint', u - .02, u + .02, E0 + .8, E0 + 1.25, .03, .09, GREY);
      const g = X[1]; g.sign(word(0), g.L / 2 - .1, P + 3.55, 4.6, .8625, .06, .6); rbox('paint', 14, TOP + .1, -97, 2.6, 1.2, 3.4, GREY, .05); rbox('paint', 9, TOP + .1, -92, 1.6, .9, 1.8, GREY, .05); }
    // forecourt: paving that meets the ground, planting, taxis
    yield;
    { const lo = (a: number) => line([[-114, 11.4], [-107.8, 11.4], [-104.6, 19.5], [-99.8, 20], [-95.2, 20.9], [-89.2, 21], [-88.6, 13.9], [-80, 13.9]], a), hi = (a: number) => line([[-114, 30.5], [-95, 33.5], [-80, 29]], a), y = (d: number, a: number) => { const g = G(d, a), t = Math.max(0, 1 - Math.hypot(Math.max(0, Math.abs(a + 97.6) - 4.5), Math.max(0, d - 26.4)) / 4); return g + (E0 - g) * t; };
      sheet('wsl', -114, -80, lo, hi, y, PAVE, .8, 1.5, 1.5); cutq(-113.7, -80.3, lo, a => hi(a) - .3); if (q) for (const [d, a] of [[29.6, -106.6], [30.4, -87.6]] as const) { hedge([d, a - 3], [d, a + 3], (x, z) => y(x, z), .8, .9, PINE); } for (const [d, a, s] of [[27, -109.6, 1], [28, -84.6, 1], [18.6, -84, .85], [16, -110.8, .9]] as const) pit(d, y(d, a), a, LEAF, s);
      totem(27.6, y(27.6, -91.2), -91.2, 'S'); lamp(30.6, y(30.6, -97), -97, 6.4, [Math.PI / 2, -Math.PI / 2]); for (const a of [-104.6, -89.4]) bench(26.6, y(26.6, a), a, Math.PI * 1.5, 'granite'); add('paint', K.bin, 26, y(26, -92.6), -92.6, {}); if (q) for (let i = 0; i < 6; i++) { const a = -88 + i * .8; pipe([[23.4, y(23.4, a), a], [23.4, y(23.4, a) + .78, a], [24.2, y(24.2, a) + .78, a], [24.2, y(24.2, a), a]], .024, GREY, 8); }
      if (q) for (const [d, a, h, to] of [[27, -97, 1.6, [27.4, -108]], [25.9, -99.6, 1.4], [28.6, -93.4, -.4], [29.4, -101, 0, [27, -92]]] as [number, number, number, [number, number]?][]) folk(d, y(d, a) + .01, a, h, to); }

    // ---- car park: three floors behind the north platform, half sunk at the east end
    yield;
    { const O: [number, number][] = [[-23, -96.4], [-19.8, -14], [-19.8, 62.7], [-51.2, 63.6], [-55.8, -95.2]], lv = [.72, 3.62, 6.52]; void busy;
      lv.forEach((y, k) => { if (!k) { poly('conc', O.map(([d, a]) => [d, y, a] as P3), rgb(0x8f8c85), .2); return; } poly('wtar', O.map(([d, a]) => [d, y, a] as P3), rgb(0xaeaba4), .17); poly('conc', O.map(([d, a]) => [d, y - .34, a] as P3).reverse(), rgb(0xb7b3a9), .25); });
      O.forEach((A, i) => { const B = O[(i + 1) % O.length], f = front(A, B), n = Math.max(1, Math.round(f.L / 7.6)), g = (u: number) => { const p = f.at(u, 0, 1.2); return Math.min(P, G(p[0], p[2])); };
        for (let k = 0; k < n; k++) { const u0 = f.L * k / n, u1 = f.L * (k + 1) / n, m = (u0 + u1) / 2, lo = Math.min(g(u0 + .1), g(m), g(u1 - .1)) - .6; f.box('conc', u0, u1, lo, lv[0] + .95, -.2, 0, CONC, { us: .3 }); for (const y of lv.slice(1)) { f.box('brick', u0 + .02, u1 - .02, y - .12, y + .92, -.16, .06, BRICK, { us: .5 }); f.box('conc', u0, u1, y - .42, y - .12, -.2, .08, BAND, { us: .3 }); f.box('conc', u0, u1, y + .92, y + 1.02, -.2, .1, BAND, { us: .3 }); } f.box('conc', Math.max(0, u0 - .22), u0 + .22, lo, lv[2] - .4, -.7, -.05, rgb(0xbdb9af), { us: .3 }); }
        for (const k of [0, 1]) { f.quad('paint', 0, f.L, lv[k] + .95, lv[k + 1] - .42, -7, { col: k ? [.09, .09, .095] : [.07, .07, .075] }); if (q) f.box('paint', 0, f.L, lv[k + 1] + 1.1, lv[k + 1] + 1.16, -.12, -.06, RED); if (F && f.L > 40) for (let u = 4; u < f.L; u += 7.6) f.box('paint', u, u + 1.3, lv[k + 1] - .52, lv[k + 1] - .46, -3.4, -3.25, [1, 1, .95], { lit: 1.7 }); }
        if (q && i < 2) for (let u = 3; u < f.L - 3; u += 2.7) if (r() < (F ? .42 : .15)) { const p = f.at(u, 0, -3); car(p[0], lv[1] + .02, p[2], Math.PI / 2, (r() * 11) | 0, 1, 0); } });
      for (const d of [-26, -44]) for (let a = -88; a < 58; a += 2.7) if (q && r() < (F ? .3 : .12)) car(d - (a < -14 ? (-14 - a) * .03 : 0), lv[2] + .02, a, Math.PI / 2 * (r() < .5 ? 1 : -1), (r() * 11) | 0, 1, 0); for (let a = -80; a < 60; a += 34) lamp(-35, lv[2], a, 4.6, [Math.PI / 2, -Math.PI / 2], GREY);
      // stair and lift tower at the station end, with its bridge of paving to the platform
      { const T = prism([[-17.4, -93.6], [-17.4, -87.2], [-23.4, -87.2], [-23.4, -93.6]], 10.2, .4, RED); T.forEach((f, i) => { f.wall('brick', G(-17, -90) - .8, 10.2, BRICK, .5, i !== 2 ? [{ u: f.L / 2, w: 3, y0: P + .02, y1: 9.4, k: 'open' }] : []); if (i !== 2) { glaze(f, f.L / 2 - 1.5, f.L / 2 + 1.5, P + .02, 9.4, { rails: [P + 2.4, 3.6, 6.5], room: P, col: RED, pitch: 1 }); } if (!i) { f.box('paint', .3, 1.5, 7.2, 8.4, .02, .12, rgb(0x1f56a8), { r: .03 }); f.sign(mid(2), .9, 7.24, 1.1, 1.1, .126, .95); } f.box('conc', 0, f.L, 3.2, 3.5, -.02, .06, BAND, { us: .3 }); f.box('conc', 0, f.L, 6.1, 6.4, -.02, .06, BAND, { us: .3 }); });
        totem(-15.4, P, -85.6, 'E', 3.8); add('paint', K.bin, -16.4, P, -94.6, {}); if (q) { folk(-14, P + .01, -89, 1.5, [-7.6, -80]); folk(-15.6, P + .01, -92.4, .2); } }
      { const f = front(O[0], O[1]); for (const u of [22, 70]) { f.box('paint', u - 2.4, u + 2.4, 4.35, 5.3, .08, .2, rgb(0x1f56a8), { r: .03 }); f.sign(word(1), u, 4.44, 4.2, .7875, .206, .85); } } }

    // ---- pines on both sides, the path into the wood behind the south platform
    yield;
    for (let i = 0; i < (q > 1 ? 44 : q ? 24 : 10); i++) { const a = -74 + r() * 200, d = S0(Math.min(a, 110)) + 3.4 + r() * 9; plant(r() < .55 ? 'tree' : 'bush', d, G(d, a) - .1, a, r() < .5 ? PINE : rgb(0x6d8048), .75 + r() * .45); } if (q) hedge([S0(-76) + 1.6, -78], [S0(-40) + 1.6, -40], (d, a) => Math.max(G(d, a), -.9), 1.1, .9, PINE);
    yield;
    void sign; void beam; void span; void STEEL; void rodT;
  });
}
