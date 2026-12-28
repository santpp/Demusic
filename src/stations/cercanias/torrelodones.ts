import { type RGB, rgb, rng } from './geo';
import { K } from './kit';
import { U } from './signs';
import type { Env } from './furnish';
import { type Front, type Hole, type Word, nw, word } from './noroeste';

/*
 * Torrelodones. A long building between the outer track and a street that runs a storey higher on the hillside, two island platforms, a way
 * under the tracks to the pine wood in the south. Outlines follow the open map: the long body, the slanted front of the hall on the street, the
 * low annex at its west end. The rebuilding of 1999 kept part of the older house and put roofs over the platforms (written source). Render,
 * granite, tiles, colours, openings and all heights are estimated. Reference frame: C-10 towards Madrid (a ahead, d to the right is south).
 */
const WORDS: Word[] = [['Paso inferior', '#1d2226', '#ffffff', '600 54px Arial, sans-serif']];
const CREAM = rgb(0xeee3cb), TRIM = rgb(0xd5cfc2), TILE: RGB = [.98, .74, .6], GREEN = rgb(0x3b5a47), GRAN = rgb(0xb9b4aa), CONC = rgb(0xc9c5bb), DARK = rgb(0x24282b), WHITE = rgb(0xeceeec), GREY = rgb(0x9aa1a4), PAVE = rgb(0xcbc3b5), LEAF = rgb(0x74914a), OLIVE = rgb(0x8c9150), PINE = rgb(0x5d7440);

export function* torrelodones(e: Env): Generator<void, void> {
  const { b, tf, q } = e, r = rng(29), w = nw(e, WORDS), { F, front, block, prism, sheet, cutq, glaze, G, beam, box, rbox, add, plant, hedge, rail, folk, lamp, totem, bench } = w, P = .68, EV = 6.55, ST = 3.4;
  yield;
  yield* b.sp.rigidly(tf.a(0), function* () {
    // ---- the long body: two storeys to the tracks, one to the street
    const M = block([-15.1, -.3], [-15.1, 36.5], 7.5, EV, { k: 'hip', rise: 2.1, over: .5, col: TILE, trim: TRIM }), n = 9;
    yield;
    const wins = (us: number[], y: number, h: number, W: number, k: Hole['k'] = 'win'): Hole[] => us.map((u, i) => ({ u, w: W, y0: y, y1: y + h, k, n: 2, bl: k === 'win' && (i * 3 + Math.round(y)) % 4 === 1 ? .4 : 0 }));
    yield;
    const skin = (f: Front, base: number, foot: number, H: Hole[]) => { const L = f.L; f.wall('plaster', base, EV, CREAM, .33, H, { frame: GREEN, sill: TRIM, dep: .2 }); for (const h of H) { const a = h.u - h.w / 2, z = h.u + h.w / 2; for (const [p, s, l, t] of [[a - .15, a, h.y0, h.y1], [z, z + .15, h.y0, h.y1], [a - .15, z + .15, h.y1, h.y1 + .24]]) f.box('stone', p, s, l, t, -.02, .05, GRAN, { us: .5 }); }
      let u = 0; for (const h of [...H.filter(x => x.y0 < foot).sort((p, s) => p.u - s.u), { u: L, w: 0 }]) { f.box('stone', u, h.u - h.w / 2, base, foot, -.02, .07, GRAN, { us: .4, skip: 'f' }); u = h.u + h.w / 2; } f.box('paint', 0, L, EV - .24, EV + .02, -.02, .18, TRIM, { r: .03 }); for (const c of [0, L]) f.quoin(c, foot, EV - .26, GRAN); };
    yield;
    { const f = M.S, us = Array.from({ length: n }, (_, i) => f.L * (i + .5) / n); skin(f, -1.4, P + .55, [...wins(us.filter((_, i) => i % 3 !== 1), P + .95, 1.6, 1.2), ...wins(us.filter((_, i) => i % 3 === 1), P + .02, 2.53, 1.35, 'door'), ...wins(us, 4.4, 1.4, 1.1)]); f.box('stone', 0, f.L, 3.72, 3.92, -.02, .07, GRAN, { us: .4 }); f.box('paint', f.L * .29 - 2.2, f.L * .29 + 2.2, 3.5, 4.16, .08, .2, DARK, { r: .02 }); f.sign(U.name, f.L * .29, 3.54, 3.95, .58, .206, .85, 'sign'); for (const u of us.filter((_, i) => i % 3 === 1)) f.box('paint', u - .3, u + .3, 3.3, 3.42, .08, .3, [1, .96, .86], { lit: 2 }); }
    yield;
    skin(M.E, -1.4, 1.6, wins([2, 5.5], 4.3, 1.5, 1.1)); skin(M.N, .8, ST + .5, wins([2, 34.6], 4.3, 1.5, 1.1)); M.W.wall('plaster', -1.4, EV, CREAM, .33);
    yield;
    for (const [d, a] of [[-18.6, 8], [-19, 27]] as const) { box('plaster', d, EV + 1.2, a, .7, 2, 1, CREAM, { us: .33 }); rbox('paint', d, EV + 3.2, a, .86, .12, 1.16, TRIM, .02); }
    // annex at the west end, half in the slope
    yield;
    { const X = block([-15.2, -5.1], [-15.2, -.3], 8.7, 4.6, { k: 'flat', trim: TRIM, cap: .35 }); for (const [f, H] of [[X.S, wins([2.4], 1.7, 1.3, 1.6)], [X.W, wins([2, 6], 2.9, .9, 1)], [X.N, []]] as [Front, Hole[]][]) { f.wall('plaster', -1.4, 4.6, CREAM, .33, H, { frame: GREEN, sill: TRIM }); f.box('stone', 0, f.L, -1.4, 1.1, -.02, .06, GRAN, { us: .4 }); } }
    // hall of the street side: glass between granite piers under a flat roof, with the slanted front of the map
    yield;
    { const Q: [number, number][] = [[-22.4, 4.3], [-22.4, 32.4], [-23.1, 32.6], [-26.1, 11.1], [-25.7, 4.3]], X = prism(Q, 6.15, .35, GREEN); X.forEach((f, i) => { if (!i) return; const L = f.L, y = (u: number) => { const p = f.at(u, 0, .8); return G(p[0], p[2]); }, lo = Math.min(y(0), y(L)) - .5; f.wall('stone', lo, ST + .04, GRAN, .4); if (L < 5) { f.wall('plaster', ST, 6.15, CREAM, .33); return; } const m = Math.round(L / 3.6); glaze(f, 0, L, ST + .04, 5.75, { rails: [ST + 2.15], room: ST, col: GREEN, pitch: 1.2 }); f.box('conc', 0, L, 5.75, 6.15, -.2, .05, CONC, { us: .3 }); for (let k = 0; k <= m; k++) { const u = L * k / m; f.box('stone', Math.max(0, u - .24), Math.min(L, u + .24), lo, 5.8, -.1, .14, GRAN, { us: .5 }); }
        if (i === 2) { const u = L * .5; f.box('paint', u - 2.6, u + 2.6, ST + 2.2, ST + 2.36, 0, 1.25, GREEN, { r: .02 }); f.box('paint', u - 1.75, u + 1.75, 5.92, 6.86, .16, .3, WHITE, { r: .03 }); f.sign(U.facade, u, 5.96, 3.25, .863, .306, .95, 'sign'); for (const x of [u - 1.3, u + 1.3]) f.box('paint', x - .4, x + .4, ST + 2.12, ST + 2.19, .5, .62, [1, 1, .95], { lit: 2.2 }); if (q) for (const x of [u - .75, u + .75]) f.box('paint', x - .02, x + .02, ST + .85, ST + 1.3, .08, .14, GREY); } }); }
    yield;
    { const lo = (a: number) => -26.1 + (a - 11.1) * .1395, y = (a: number) => G(-26.9, a) + .1; sheet('wsl', 11.2, 36.5, () => -26.9, a => (a < 32.6 ? lo(a) + .1 : -22.5), (_, a) => y(a), PAVE, .8, 1.5, 3); w.wall('stone', [-22.5, 36.5], [-26.9, 36.5], -.5, y(36.5), GRAN, .4); if (q) rail([[-22.6, y(36.5), 36.4], [-26.8, y(36.5), 36.4]], 1, F ? [.15, .6, 1] : [.5, 1], 1.4, GREEN, .02); totem(-25.6, y(34.4), 34.4, 'S', 4); bench(-24, y(33.8), 34.6, 0, 'granite'); add('paint', K.bin, -24.4, y(27), 27, {}); }
    yield;
    { const A = tf.ra([-5.1, 36.6]), D = tf.rd([-26, -15]); e.solid.push({ a0: A[0], a1: A[1], d0: D[0], d1: D[1], at: tf.a(0) }); }
    // walls that hold the slope at both ends, fence of the outer track
    yield;
    for (const [a0, a1] of [[-34, -5.1], [36.5, 96]] as const) { const d = -16.4; for (let a = a0; a < a1; a += 6) { const z = Math.min(a1, a + 6), y = (x: number) => Math.max(-.3, G(-18.6, x) + .15); w.wall('stone', [d, a], [d, z], -1.4, [y(a), y(z)], GRAN, .4); beam('conc', [d, y(a) + .04, a], [d, y(z) + .04, z], .4, .12, TRIM); if (q) rail([[d, y(a) + .1, a], [d, y(z) + .1, z]], 1.1, F ? [.15, .6, 1.1] : [.6, 1.1], F ? .8 : 2.4, GREEN, .016); } }
    yield;
    sheet('wsl', -5, 37, () => -15.2, () => -14.35, () => -.28, PAVE, .8);
    yield;
    for (const [d, a, s] of [[-22, -12, 1], [-21.5, -24, .95], [-21.6, 44, .95], [-21.2, 56, 1]] as const) plant('tree', d, G(d, a) - .1, a, r() < .5 ? LEAF : OLIVE, s); for (let i = 0; i < (q ? 26 : 8); i++) { const a = i % 2 ? -32 + r() * 25 : 39 + r() * 54, d = -18 - r() * 5; plant('bush', d, G(d, a) - .1, a, r() < .5 ? OLIVE : PINE, .6 + r() * .6); }

    // ---- south exit of the underpass: small glazed head, paving, way to the street
    yield;
    { const X = block([13.8, 40.8], [13.8, 47.2], 3.4, 2.5, { k: 'flat', trim: GREEN, cap: .3 }), y = -.62; for (const f of [X.S, X.N, X.E, X.W]) { f.wall('stone', -1.8, y + .5, GRAN, .4); glaze(f, 0, f.L, y + .5, 2.5, { rails: [y + 2.2], room: y, col: GREEN }); } const f = X.S, u = f.L / 2; f.box('paint', u - 1.3, u + 1.3, y - .1, y + 2.3, -.1, .09, [.05, .05, .055]); f.box('paint', u - 1.6, u + 1.6, y + 2.42, y + 2.58, 0, 1.2, GREEN, { r: .02 }); f.sign(word(0), u, y + 2.62, 2.1, .39, .08, .85); f.box('paint', u - .8, u + .8, y + 2.36, y + 2.42, .3, .42, [1, 1, .95], { lit: 2.2 });
      const Y = (d: number, a: number) => { const g = G(d, a), t = Math.max(0, 1 - Math.max(0, d - 14.6) / 3); return g + (y - g) * t + .02; }; sheet('wsl', 38, 50, a => (a < 40.8 || a > 47.2 ? 10.4 : 13.8), () => 17.8, Y, PAVE, .8, 1.5, 1.5); cutq(38.2, 49.8, () => 10.6, () => 17.5); totem(15.4, Y(15.4, 49), 49, 'S', 4); lamp(16.6, Y(16.6, 39.2), 39.2, 5.4, [0]); bench(15.6, Y(15.6, 41), 41, Math.PI * 1.5, 'granite'); add('paint', K.bin, 14.4, Y(14.4, 47.8), 47.8, {}); if (q) { folk(15.8, Y(15.8, 44.6), 44.6, 1.7, [15.8, 39]); folk(16.4, Y(16.4, 47.2), 47.2, 1.2); } }
    yield;
    if (q) for (const [a0, a1] of [[-110, 38], [50, 116]] as const) for (let a = a0; a < a1; a += 6) { const z = Math.min(a1, a + 6), d = 10.6; rail([[d, G(d, a) - .05, a], [d, G(d, z) - .05, z]], 1.5, F ? [.15, .8, 1.5] : [.6, 1.5], F ? .9 : 2.4, GREEN, .016); }
    yield;
    for (let i = 0; i < (q ? 20 : 8); i++) { const a = -104 + r() * 212; if (a > 34 && a < 54) continue; plant('bush', 12.4 + r() * 1.6, G(13, a) - .1, a, r() < .5 ? OLIVE : PINE, .7 + r() * .6); } if (q) hedge([-27.1, 39], [-27.1, 60], (d, a) => G(d, a), 1, .8, PINE);
    yield;
    if (q) for (const [a, h, to] of [[18, -1.6, undefined], [21, 0, [-25.6, 31]], [14, 0, [-27.2, -6]]] as [number, number, [number, number]?][]) { const d = a > 17 ? -25.9 : -27.2; folk(d, G(d, a) + .12, a, h, to); }
  });
}
