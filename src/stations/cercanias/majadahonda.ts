import { type P3, type RGB, rgb, rng } from './geo';
import { K } from './kit';
import { U } from './signs';
import type { Env } from './furnish';
import { type Front, type Hole, type Word, nw, word } from './noroeste';
import { floor, guide } from './floors';
import { platAt, roof } from './east';

/*
 * Majadahonda. Opened in 1989 with two halls one above the other, stairs and escalators, an underpass and a car park on three floors (Renfe).
 * Outlines follow the open map: the many-cornered building at the west end of the south platform, the long car park behind the north one, the
 * link between them under the tracks, the pine woods on both sides. The line leaves a bank in the west for a cutting in the east, so the street
 * door lies below the platforms. After Renfe's photographs and the aerial one: pale grey block walls, a glass barrel vault over the door with the name on red, granite steps, cream
 * ribbed roofs on white steel (one along the house, a small one at the stairs), grey concrete car park with dark green louvres, a round hole in its roof and a bare stair tower,
 * brown-pink pavers with pale studs. Heights are estimated. Reference frame: C-7 towards Madrid.
 */
const WORDS: Word[] = [
  ['MAJADAHONDA', '#efece4', '#7a1f22', '800 58px Arial, sans-serif'], ['Aparcamiento', '#1f56a8', '#ffffff'], ['P', '#1f56a8', '#ffffff', '800 84px Arial, sans-serif'], ['CAFETERÍA', '#5a2f1e', '#f4e6c8'], ['Paso inferior', '#1d2226', '#ffffff', '600 54px Arial, sans-serif'], ['TAXI', '#1f56a8', '#ffffff', '800 70px Arial, sans-serif'], ['Salida Monte del Pilar', '#1d2226', '#ffffff', '700 40px Arial, sans-serif'],
];
const BLOCK = rgb(0xc9cbca), LOUVRE = rgb(0x2f4a3e), BAND = rgb(0xb4b7b6), RED = rgb(0xa8202c), STEEL = rgb(0x6b7479), CONC = rgb(0xc9c5bb), DARK = rgb(0x24282b), WHITE = rgb(0xeceeec), GREY = rgb(0x9aa1a4), PAVE = rgb(0xc2b9ac), LEAF = rgb(0x74914a), PINE = rgb(0x5d7440), GRAN = rgb(0xb9b4aa);
const line = (T: [number, number][], x: number) => { if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x < T[i][0]) { const [a, p] = T[i - 1], [z, s] = T[i]; return p + (s - p) * (x - a) / (z - a); } return T[T.length - 1][1]; };

export function* majadahonda(e: Env): Generator<void, void> {
  const { b, tf, q } = e, r = rng(31), w = nw(e, WORDS), { F, front, block, prism, poly, sheet, cutq, edge, busy, glaze, G, beam, pipe, box, rbox, span, add, plant, hedge, rail, car, folk, lamp, totem, bench, pit, sign } = w, P = .68, S0 = edge(3.8, 1), E0 = -1.75, near = platAt(e, 4), far = platAt(e, -8);
  floor(e, { kerb: '#c6bfae', stud: ['#d3bd8e', .4], line: ['#dcc048', .85], pave: [150, 131, 117], size: [.4, .2], all: true }); guide(e, far, 2.5);
  { const S = { th: .09, paint: WHITE, edge: rgb(0xe4e0d2), edgeH: .14, topCol: rgb(0xd9d6c8), bot: 'corr', botCol: rgb(0xe2dccb), light: 'dash' as const, rib: .18, ribs: 2 }; roof(e, near, [-106, -78], { ...S, prof: [[0, 4.35], [1, 4.75]], post: 'square', t: [.82], pitch: 6.4 }); roof(e, far, [-88, -76], { ...S, prof: [[0, 4.2], [.5, 4.85], [1, 4.2]], post: 'square', t: [.12, .88], pitch: 9, truss: .3, depth: 4.6 }); }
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
      if (track) { for (const u of [3.4, 18.9]) H.push({ u, w: 3.4, y0: P + .95, y1: P + 2.7, k: 'win', n: 3 }); H.push({ u: L / 2, w: 4.6, y0: P + .02, y1: P + 2.75, k: 'shop', n: 4, col: DARK }); }
      else if (L > 2.6 && i !== 1) for (let k = 0; k < n; k++) { if (k % 2) continue; const u = L * (k + .5) / n, W = Math.min(2.5, L / n - .7); H.push({ u, w: W, y0: P + .95, y1: P + 2.9, k: 'win', n: 3, bl: (k + i) % 4 === 1 ? .3 : 0 }); if (out(f, u) < -.9) H.push({ u, w: W, y0: Math.max(out(f, u) + .9, E0 + .5), y1: .05, k: 'win', n: 3 }); }
      f.wall('wbk', base, TOP, BLOCK, .6, H, { frame: rgb(0x59615f), sill: BAND, dep: .22 }); if (!track) f.box('wbk', 0, L, 1.6, 2.5, -.02, .02, rgb(0xb4b8b9), { us: .6 }); if (!track) f.box('stone', 0, L, base, Math.max(base + .3, Math.max(out(f, .3), out(f, L - .3)) + .35), -.02, .06, GRAN, { us: .4 }); });
    yield;
    { const f = X[5], m = f.L / 2; f.sign(U.name, m, P + 2.84, 4.4, .64, .05, .85, 'sign'); const A = tf.ra([-107.6, -84.9]), D = tf.rd([3.4, 21]); e.solid.push({ a0: A[0], a1: A[1], d0: D[0], d1: D[1], at: tf.a(0) }); }
    yield;
    sheet('wsl', -107, -80, a => S0(a) - .25, a => (a < -84.8 ? 3.9 + (a + 84.8) * .085 : S0(a) + 2), () => P - .012, PAVE, .8, 1.5, 1); w.wall('conc', [S0(-80) + 2, -84.7], [S0(-80) + 2, -80], -2.5, P, CONC, .3); w.wall('conc', [S0(-80) + 2, -80], [S0(-80) - .3, -80], -2.5, P, CONC, .3); if (q) rail([[S0(-80) + 1.9, P, -84.6], [S0(-80) + 1.9, P, -80.1], [S0(-80) + .1, P, -80.1]], 1.05, F ? [.15, .6, 1.05] : [.6, 1.05], 1.5, RED, .022);
    // atrium: glass front under a barrel vault that runs back through the roof, name on the lintel, doors at the head of the steps
    yield;
    { const f = front([25.4, -101.2], [25.4, -93.4]), L = f.L, m = L / 2, R = 2.55, F0 = E0 + .9, y0 = 4.4, dk = rgb(0x5d5a52), back = 12, N = F ? 16 : 10, arc = (k: number, o: number, x = 0): P3 => f.at(m - Math.cos(k / N * Math.PI) * (R + x), y0 + Math.sin(k / N * Math.PI) * (R + x), o);
      for (const [A, B] of [[[20.2, -101.2], [25.4, -101.2]], [[25.4, -93.4], [20.2, -93.4]]] as [[number, number], [number, number]][]) front(A, B).wall('wbk', E0 - 1.2, TOP, BLOCK, .6); for (const [a, z] of [[0, m - R], [m + R, L]]) { f.box('wbk', a, z, E0 - 1.2, TOP + .5, -.6, 0, BLOCK, { us: .6 }); } poly('conc', [f.at(0, TOP, 0), f.at(L, TOP, 0), f.at(L, TOP, -5.3), f.at(0, TOP, -5.3)], rgb(0x9b9890), .25);
      f.box('conc', m - R, m + R, E0 - 1.2, F0, -1.4, 0, GRAN, { us: .4 }); glaze(f, m - R, m + R, F0, F0 + 2.6, { rails: [F0 + 2.15], room: F0, col: DARK, pitch: 1.2, o: -1.2 }); f.box('paint', m - R, m + R, F0 + 2.6, F0 + 3.5, -1.3, .1, RED, { r: .03 }); f.sign(U.name, m, F0 + 2.7, 4.6, .67, .11, .95, 'sign'); glaze(f, m - R, m + R, F0 + 3.5, y0, { rails: [2.7 + .5], room: null, col: dk, pitch: .85, o: -.1 });
      for (let k = 0; k < N; k++) { const a = arc(k, -.1), z = arc(k + 1, -.1), c = f.at(m, y0, -.1); w.quad('glass', c, z, a, c, { col: [.5, .62, .68] }); w.quad('glass', a, z, arc(k + 1, -back), arc(k, -back), { col: [.62, .7, .7] }); w.beam('paint', a, z, .09, .12, dk); w.beam('paint', arc(k, -back), arc(k + 1, -back), .09, .12, dk); if (q) for (let g = 1.4; g < back - .5; g += F ? 1.4 : 2.8) w.beam('paint', arc(k, -g), arc(k + 1, -g), .06, .07, dk); if (k % 2 === 0) w.beam('paint', arc(k, -.1), arc(k, -back), .05, .05, dk); }
      for (let k = 2; k < N; k += 2) w.beam('paint', f.at(m, y0, -.1), arc(k, -.1), .05, .06, dk); w.beam('paint', f.at(m - R, y0, -.1), f.at(m + R, y0, -.1), .1, .12, dk); for (const x of [-1, 1]) w.span('wbk', x < 0 ? [25.4 - back, 25.3] : [25.4 - back, 25.3], [TOP - .1, y0 + .15 > TOP ? y0 : TOP + .02], x < 0 ? [-97.3 - R - .25, -97.3 - R] : [-97.3 + R, -97.3 + R + .25], BLOCK, { us: .6 }); { const B = front([25.4 - back, -97.3 + R], [25.4 - back, -97.3 - R]); void B; for (let k = 0; k < N; k++) { const a = arc(k, -back), z = arc(k + 1, -back), c = f.at(m, y0, -back); w.quad('glass', c, a, z, c, { col: [.5, .62, .68] }); } }
      const n = 5; for (let i = 0; i < n; i++) f.box('conc', m - R - 1.2 - i * .34, m + R + 1.2 + i * .34, E0 - 1.2, F0 - i * (F0 - E0) / n, -.1, 1.1 + i * .34, GRAN, { us: .4 }); { const x0 = m + R + 1.4 + n * .34; w.quad('conc', f.at(x0, F0, 1.1), f.at(x0 + 7.5, E0 + .02, 1.1), f.at(x0 + 7.5, E0 + .02, .05), f.at(x0, F0, .05), { col: GRAN, uv: [0, 0, 2.4, .4] }); f.box('conc', m + R + 1.1, x0 + .02, E0 - 1.2, F0, .02, 1.1, GRAN, { us: .4 }); if (q) rail([f.at(x0, F0, 1.1), f.at(x0 + 7.5, E0, 1.1)], .95, F ? [.5, .95] : [.95], 1.8, GREY, .022); }
      for (const u of [.55, L - .55]) { f.box('paint', u - .42, u + .42, F0 + .7, F0 + 2, .02, .09, rgb(0x9c2f34), { r: .02 }); f.quad('ads', u - .36, u + .36, F0 + .76, F0 + 1.94, .1, { uv: [.253, .003, .497, .497], lit: .8 }); } rbox('paint', 9, TOP + .1, -90, 1.6, .9, 1.8, GREY, .05); if (q) for (const [d, a] of [[12, -104], [17, -90]] as const) rbox('paint', d, TOP + .1, a, 1.2, .7, 1.4, GREY, .05); }
    // forecourt: paving that meets the ground, planting, taxis
    yield;
    { const lo = (a: number) => line([[-114, 11.4], [-107.8, 11.4], [-104.6, 19.5], [-99.8, 20], [-95.2, 20.9], [-89.2, 21], [-88.6, 13.9], [-80, 13.9]], a), hi = (a: number) => line([[-114, 30.5], [-95, 33.5], [-80, 29]], a), y = (d: number, a: number) => { const g = G(d, a), t = Math.max(0, 1 - Math.hypot(Math.max(0, Math.abs(a + 95.4) - 9.5), Math.max(0, d - 29.4)) / 4); return g + (E0 - g) * t; };
      sheet('wsl', -114, -80, lo, hi, y, PAVE, .8, 1.5, 1.5); cutq(-113.7, -80.3, lo, a => hi(a) - .3); if (q) for (const [d, a] of [[29.6, -106.6], [30.4, -87.6]] as const) { hedge([d, a - 3], [d, a + 3], (x, z) => y(x, z), .8, .9, PINE); } for (const [d, a, s] of [[27, -109.6, 1], [28, -84.6, 1], [18.6, -84, .85], [16, -110.8, .9]] as const) pit(d, y(d, a), a, LEAF, s);
      totem(27.6, y(27.6, -91.2), -91.2, 'S'); lamp(30.6, y(30.6, -97), -97, 6.4, [Math.PI / 2, -Math.PI / 2]); for (const a of [-104.6, -89.4]) bench(26.6, y(26.6, a), a, Math.PI * 1.5, 'granite'); add('paint', K.bin, 26, y(26, -92.6), -92.6, {}); if (q) for (let i = 0; i < 6; i++) { const a = -88 + i * .8; pipe([[23.4, y(23.4, a), a], [23.4, y(23.4, a) + .78, a], [24.2, y(24.2, a) + .78, a], [24.2, y(24.2, a), a]], .024, GREY, 8); }
      if (q) for (const [d, a, h, to] of [[27, -97, 1.6, [27.4, -108]], [25.9, -99.6, 1.4], [28.6, -93.4, -.4], [29.4, -101, 0, [27, -92]]] as [number, number, number, [number, number]?][]) folk(d, y(d, a) + .01, a, h, to); }

    // ---- car park: three floors behind the north platform, half sunk at the east end
    yield;
    { const O: [number, number][] = [[-23, -96.4], [-19.8, -14], [-19.8, 62.7], [-51.2, 63.6], [-55.8, -95.2]], lv = [.72, 3.62, 6.52]; void busy;
      lv.forEach((y, k) => { if (!k) { poly('conc', O.map(([d, a]) => [d, y, a] as P3), rgb(0x8f8c85), .2); return; } poly('wtar', O.map(([d, a]) => [d, y, a] as P3), rgb(0xaeaba4), .17); poly('conc', O.map(([d, a]) => [d, y - .34, a] as P3).reverse(), rgb(0xb7b3a9), .25); });
      O.forEach((A, i) => { const B = O[(i + 1) % O.length], f = front(A, B), n = Math.max(1, Math.round(f.L / 7.6)), g = (u: number) => { const p = f.at(u, 0, 1.2); return Math.min(P, G(p[0], p[2])); };
        for (let k = 0; k < n; k++) { const u0 = f.L * k / n, u1 = f.L * (k + 1) / n, m = (u0 + u1) / 2, lo = Math.min(g(u0 + .1), g(m), g(u1 - .1)) - .6; f.box('conc', u0, u1, lo, lv[0] + .95, -.2, 0, CONC, { us: .3 }); for (const y of lv.slice(1)) { f.box('conc', u0, u1, y - .42, y + .72, -.2, .08, CONC, { us: .3 }); if (y < 6) for (let u = u0 + .3; u < u1 - .3; u += F ? .3 : .75) f.box('paint', u, u + (F ? .09 : .2), y + .72, y + 2.5, -.16, 0, LOUVRE); else if (q) f.box('paint', u0, u1, y + 1.05, y + 1.11, -.14, -.08, GREY); } f.box('conc', Math.max(0, u0 - .22), u0 + .22, lo, lv[2] - .4, -.7, -.05, rgb(0xbdb9af), { us: .3 }); }
        for (const k of [0, 1]) { f.quad('paint', 0, f.L, lv[k] + .95, lv[k + 1] - .42, -7, { col: k ? [.09, .09, .095] : [.07, .07, .075] }); if (F && f.L > 40) for (let u = 4; u < f.L; u += 7.6) f.box('paint', u, u + 1.3, lv[k + 1] - .52, lv[k + 1] - .46, -3.4, -3.25, [1, 1, .95], { lit: 1.7 }); }
        if (q && i < 2) for (let u = 3; u < f.L - 3; u += 2.7) if (r() < (F ? .42 : .15)) { const p = f.at(u, 0, -3); car(p[0], lv[1] + .02, p[2], Math.PI / 2, (r() * 11) | 0, 1, 0); } });
      for (const d of [-26, -44]) for (let a = -88; a < 58; a += 2.7) if (q && r() < (F ? .3 : .12)) car(d - (a < -14 ? (-14 - a) * .03 : 0), lv[2] + .02, a, Math.PI / 2 * (r() < .5 ? 1 : -1), (r() * 11) | 0, 1, 0); for (let a = -80; a < 60; a += 34) lamp(-35, lv[2], a, 4.6, [Math.PI / 2, -Math.PI / 2], GREY);
      // round hole through the roof, dark below its rim
      { const n = F ? 28 : 14, at = (k: number, R: number, y: number): P3 => [-32 + Math.cos(k / n * Math.PI * 2) * R, y, -16 + Math.sin(k / n * Math.PI * 2) * R]; poly('paint', Array.from({ length: n }, (_, k) => at(n - k, 3.8, lv[2] + .05)).reverse(), [.045, .05, .045]); for (let k = 0; k < n; k++) w.beam('conc', at(k, 4, lv[2] + .35), at(k + 1, 4, lv[2] + .35), .4, .75, CONC); }
      // bare stair tower at the middle, with a slab standing out over it
      { const [a0, a1, d0, d1] = [-20, -11.4, -18.4, -13.6], Y = 9.2; for (const [a, z] of [[a0, a0 + .5], [a1 - 2.6, a1]]) w.span('conc', [d0, d1], [-1.2, Y], [a, z], CONC, { us: .3 }); w.span('conc', [d0 - 1.4, d0], [-1.2, Y], [a0, a1], CONC, { us: .3 }); for (const y of [P, 3.62, 6.52]) { w.span('conc', [d0, d1], [y - .3, y], [a0 + .4, a1 - 2.5], CONC, { us: .3 }); if (y > 1 && q) rail([[d1 - .1, y, a0 + .5], [d1 - .1, y, a1 - 2.6]], 1, F ? [.2, .4, .6, .8, 1] : [.5, 1], 1.6, GREY, .02); } for (const [y0, y1, a, z] of [[P, 3.62, a0 + .8, a1 - 2.8], [3.62, 6.52, a1 - 2.8, a0 + .8]]) w.beam('conc', [-16, y0 - .1, a], [-16, y1 - .1, z], 1.6, .3, CONC); w.span('conc', [d0 - 1.8, d1 + 2.3], [Y, Y + .45], [a0 - 1.2, a1 + 1.2], CONC, { us: .3 }); w.span('conc', [d0 - 1.4, d1 - 1], [Y + .45, Y + 2.6], [a0 + 2, a1 - 1], CONC, { us: .3 }); const A = tf.ra([a0, a1]), D = tf.rd([d0, d1]); e.solid.push({ a0: A[0], a1: A[1], d0: D[0], d1: D[1], at: tf.a(0) }); }
      // stair and lift tower at the station end, with its bridge of paving to the platform
      { const T = prism([[-17.4, -93.6], [-17.4, -87.2], [-23.4, -87.2], [-23.4, -93.6]], 6.6, .4, rgb(0xb0605c)); T.forEach((f, i) => { f.wall('conc', G(-17, -90) - .8, 6.6, CONC, .3, i !== 2 ? [{ u: f.L / 2, w: 3, y0: P + .02, y1: 5.8, k: 'open' }] : []); if (i !== 2) { glaze(f, f.L / 2 - 1.5, f.L / 2 + 1.5, P + .02, 5.8, { rails: [P + 2.4, 3.6], room: P, col: GREY, pitch: 1 }); } if (!i) { f.box('paint', .2, 1.3, 4.4, 5.5, .02, .12, rgb(0x1f56a8), { r: .03 }); f.sign(mid(2), .75, 4.45, 1, 1, .126, .95); } f.box('conc', 0, f.L, 3.2, 3.5, -.02, .06, BAND, { us: .3 }); });
        totem(-15.4, P, -85.6, 'E', 3.8); add('paint', K.bin, -16.4, P, -94.6, {}); if (q) { folk(-14, P + .01, -89, 1.5, [-7.6, -80]); folk(-15.6, P + .01, -92.4, .2); } }
    }

    // ---- pines on both sides, the path into the wood behind the south platform
    yield;
    for (let i = 0; i < (q > 1 ? 44 : q ? 24 : 10); i++) { const a = -74 + r() * 200, d = S0(Math.min(a, 110)) + 3.4 + r() * 9; plant(r() < .55 ? 'tree' : 'bush', d, G(d, a) - .1, a, r() < .5 ? PINE : rgb(0x6d8048), .75 + r() * .45); } if (q) hedge([S0(-76) + 1.6, -78], [S0(-40) + 1.6, -40], (d, a) => Math.max(G(d, a), -.9), 1.1, .9, PINE);
    yield;
    void sign; void beam; void span; void STEEL; void block; void near;
  });
}
