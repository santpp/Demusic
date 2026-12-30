import { type RGB, rgb, rng } from './geo';
import { K } from './kit';
import { U } from './signs';
import type { Env } from './furnish';
import { floor } from './floors';
import { platAt, roof } from './east';
import { rodT } from './west';
import { type Front, type Hole, nw } from './noroeste';

/*
 * Mirasierra-Paco de Lucía, opened in February 2018 beside the underground station. Outlines from the aerial photograph: roofs of 84 m over both platforms (a -104 to -20),
 * a house on each side with the open tracks between them, the larger one in the north with a paved roof, a skylight and a hipped glass porch towards the square,
 * a court in the south joined to the path by steps. From two small press photographs: dark grey steel, posts leaning apart in pairs, ribbed grey walls below a smooth band,
 * two red marks at the corner. Heights, doors and the inside of the houses are estimated. Reference frame: C-7 towards Madrid.
 */
const H = .68, ANTH = rgb(0x3b4044), BAND = rgb(0x4a4f53), RIB = rgb(0x7f878b), ROOF = rgb(0x5a646b), PALE = rgb(0xd5d2ca), CONC = rgb(0xc4c1b8), GRAVEL = rgb(0xb9a68c), GREY = rgb(0x9aa1a4), PAVE = rgb(0xcdc8bd), LEAF = rgb(0x74914a), OLIVE = rgb(0x8c9150), PINE = rgb(0x5d7440);

export function* mirasierra(e: Env): Generator<void, void> {
  const { b, tf, q } = e, r = rng(37), w = nw(e, []), { F, front, poly, sheet, cutq, glaze, G, plant, rail, folk, lamp, totem, bench, pit, add } = w;
  yield;
  floor(e, { kerb: '#cbc8c0', stud: ['#d6cfbc', .4], line: ['#dfc04a', .85], pave: [168, 166, 161], size: [.6, .3], all: true });
  for (const p of [platAt(e, 4.4, -60), platAt(e, -7.4, -60)]) roof(e, p, [-104, -20], { prof: [[0, 4.75], [1, 4.45]], th: .1, post: 'lean', t: [p?.island ? .5 : .7], pitch: 9.3, paint: ANTH, edge: ANTH, edgeH: .22, topCol: rgb(0xdfe2e1), bot: 'corr', botCol: rgb(0x9a9ea0), light: 'line', rib: .26, ribs: 2 });
  // low wall with a dark railing behind both platforms: the cutting is seen over it
  yield;
  for (const p of e.plats) { if (p.island) continue; const f = p.f, W = (a: number) => (f < 0 ? p.R(a) + .12 : p.L(a) - .12); for (const [a0, a1] of [[p.a0, tf.ra([-113, -83])[0]], [tf.ra([-113, -83])[1], p.a1]]) { if (a1 - a0 < 1) continue; b.sweep('conc', a => { const d = W(a); return [[d - .1, -1], [d - .1, 1.45], [d + .1, 1.45], [d + .1, -1]]; }, a0, a1, { col: CONC, vs: .3 }); for (const y of [1.9, 2.35]) b.tube('paint', a => W(a), y, a0, a1, .025, { col: ANTH }); const n = Math.max(1, Math.round((a1 - a0) / 2)); for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; b.box('paint', W(a), 1.45, a, .05, .92, .05, { col: ANTH }); } } }
  yield;
  yield* b.sp.rigidly(tf.a(-98), function* () {
    /** Walls along an outline: ribbed sheet, smooth band, base down to the ground, flat roof. */
    const block = (Q: [number, number][], top: number, roofC: RGB, cap: number, face: (f: Front, i: number) => { base: number; holes?: Hole[]; rib?: number } | null) => { poly('conc', Q.map(([d, a]) => [d, top, a] as [number, number, number]), roofC, .25); return Q.map((p, i) => { const f = front(p, Q[(i + 1) % Q.length]); f.box('paint', -.05, f.L + .05, top - 1.1, top + cap, -.2, .07, BAND); const k = face(f, i); if (k) { f.wall('corr', k.rib ?? H - .1, top - 1.1, RIB, .8, k.holes ?? [], { frame: ANTH, sill: null }); f.wall('conc', k.base, k.rib ?? H - .1, CONC, .3); } return f; }); };
    // ---- south house along the platform; its court is reached from the path by steps
    yield;
    block([[18.7, -113], [18.7, -83], [7.7, -83], [7.7, -113]], 5.25, ROOF, .2, (f, i) => ({ base: -1.5, holes: i === 2 ? [7, 15, 23].map((u, k) => ({ u, w: k === 1 ? 4.6 : 3.2, y0: H, y1: 3.4, k: 'shop' as const, n: 4 })) : i === 1 || i === 3 ? [{ u: f.L / 2, w: 4.4, y0: H, y1: 3.4, k: 'shop' as const, n: 4 }] : [{ u: 6, w: 5, y0: 2.2, y1: 3.8 }, { u: 23, w: 5, y0: 2.2, y1: 3.8 }] }));
    e.solid.push(...[[7.6, 18.8], [-20, -9.2]].map(d => { const A = tf.ra([-113, -83]), D = tf.rd(d as [number, number]); return { a0: A[0], a1: A[1], d0: D[0], d1: D[1], at: tf.a(-98) }; }));
    yield;
    { const n = 22, y1 = 4.55, at = (i: number) => 13 + i * .33; w.span('wsl', [7.6, 13.1], [H - .4, H], [-82.9, -73.6], PAVE, { us: .5 }); for (let i = 0; i < n; i++) w.span('wsl', [at(i), 20.4], [H + (y1 - H) * i / n - .3, H + (y1 - H) * (i + 1) / n], [-82.9, -73.6], PAVE, { us: .5, skip: 'd' }); w.span('conc', [7.6, 20.6], [-1.4, y1 + .5], [-73.6, -73.2], CONC, { us: .3 }); if (q) for (const a of [-82.6, -78.3, -73.9]) rail([[13, H, a], [at(n), y1, a]], 1, F ? [.6, 1] : [1], 1.6, ANTH, .022); cutq(-82.8, -73.3, () => 7.8, () => 20.4);
      const y = (d: number, a: number) => { const g = G(d, a) + .05, t = Math.max(0, Math.min(1, (22.6 - d) / 2)) * (a > -83.5 && a < -73 ? 1 : 0); return g + (y1 - g) * t; }; sheet('wsl', -117, -73, () => 18.9, () => 23.2, y, PAVE, .5, 2, 1.5); cutq(-116.7, -73.4, () => 19.1, () => 22.9); totem(21.6, y(21.6, -84.6), -84.6, 'S'); for (const a of [-112, -92]) lamp(22.6, y(22.6, a), a, 5.6, [-Math.PI / 2], GREY); bench(9.4, H, -75.2, Math.PI, 'granite'); add('paint', K.bin, 9.2, H, -81.6, {}); if (q) { folk(10.4, H, -79, 1.4); folk(12, H, -76.6, 0, [9.6, -82]); folk(21, y(21, -90) + .01, -90, 0, [21.4, -112]); } }
    // terrace above the street that passes under the line
    cutq(-123.8, -83.2, a => a < -113 ? 5.2 : 7.8, () => 18.6); cutq(-123.8, -83.2, a => a < -92.8 ? -27.8 : -19.8, a => a < -113 ? -8.4 : -9.6);
    { w.span('conc', [5, 18.9], [-6.6, H + .35], [-124, -113.1], CONC, { us: .3 }); w.span('wsl', [5.3, 18.6], [H + .3, H + .37], [-123.7, -113.1], PAVE, { us: .5 }); w.span('corr', [11, 17.4], [H + .35, H + 2.7], [-122.4, -120.2], rgb(0x7a3a34), { us: 1 }); if (q) rail([[5.2, H + .37, -113.4], [5.2, H + .37, -123.8], [18.7, H + .37, -123.8]], 1, F ? [.15, .6, 1] : [.5, 1], 1.7, ANTH, .022); }
    // ---- north house: a wing along the platform and a paved hall that reaches the street far below
    yield;
    block([[-9.4, -113], [-9.4, -83], [-20, -83], [-20, -113]], 5.25, ROOF, .2, (f, i) => i === 3 ? null : ({ base: -1.5, holes: i === 0 ? [7, 15, 23].map((u, k) => ({ u, w: k === 1 ? 4.6 : 3.2, y0: H, y1: 3.4, k: 'shop' as const, n: 4 })) : [{ u: f.L / 2, w: 3.6, y0: H + 1.2, y1: 3.8 }] }));
    yield;
    { const X = block([[-8.2, -124], [-8.2, -113.05], [-20.05, -113.05], [-20.05, -93], [-28, -93], [-28, -124]], 4.85, GRAVEL, .35, (f, i) => { const m = i === 5; return i === 1 || i === 2 ? null : { base: -6.9, rib: m ? -1.4 : H - .1, holes: m ? [{ u: f.L * .3, w: 5, y0: 1.2, y1: 3.4 }, { u: f.L * .72, w: 5, y0: 1.2, y1: 3.4 }] : f.L > 25 ? [{ u: 11, w: 6, y0: H, y1: 3.4, k: 'shop' as const, n: 5 }] : [] }; });
      const t = X[0]; for (const u of [t.L - 1.4, t.L - 2.9]) { const c = t.at(u, 4.32, .1); w.face('sign', 'S', c[0], c[1], c[2], 1.2, 1.2, { uv: U.mark, lit: .9 }); }
      w.span('paint', [-26.6, -20.6], [4.8, 5.45], [-112.6, -107.4], rgb(0xe6e7e4)); w.span('paint', [-26.3, -20.9], [5.44, 5.5], [-112.3, -107.7], rgb(0x55656d)); for (let i = 1; i < 4; i++) { w.box('paint', -23.6, 5.46, -112.3 + i * 1.15, 5.4, .08, .12, rgb(0xe6e7e4)); w.box('paint', -26.3 + i * 1.35, 5.46, -110, .12, .08, 4.6, rgb(0xe6e7e4)); } }
    // ---- glass porch with a hipped roof of pale sheet towards the square
    yield;
    { const P0: [number, number][] = [[-28.1, -113], [-28.1, -92.6], [-37.4, -92.6], [-37.4, -113]], T = 4.3, g = Math.max(H, G(-39, -102) + .1); P0.map((p, i) => front(p, P0[(i + 1) % 4])).forEach((f, i) => { if (!i) return; f.wall('conc', -1.2, g, CONC, .3); glaze(f, 0, f.L, g, T, { rails: [g + 2.4], room: g, col: ANTH, pitch: 1.7 }); });
      const o = .7, d0 = -37.4 - o, d1 = -28.1, a0 = -113 - o, a1 = -92.6 + o, R = T + 1.35, m = (d0 + d1) / 2, C = rgb(0xc9d0d2), Q = [[d1, T, a0], [d1, T, a1], [d0, T, a1], [d0, T, a0]] as [number, number, number][], A: [number, number, number] = [m, R, a0 + 5], B: [number, number, number] = [m, R, a1 - 5]; for (const p of [[Q[0], Q[1], B, A], [Q[1], Q[2], B], [Q[2], Q[3], A, B], [Q[3], Q[0], A]]) poly('corr', p, C, .5); poly('panel', [...Q].reverse(), PALE, .4); for (const [p, z] of [[Q[0], Q[1]], [Q[1], Q[2]], [Q[2], Q[3]], [Q[3], Q[0]]]) w.beam('paint', p, z, .14, .3, ANTH);
      const y = (d: number, a: number) => { const G0 = G(d, a) + .03, t = Math.max(0, Math.min(1, (d + 44) / 5)); return G0 + (g - G0) * t; }; sheet('wsl', -124, -88, () => -44, () => -36.9, y, PAVE, .5, 2, 1.5); cutq(-123.6, -88.4, () => -43.6, () => -37.1); totem(-41.6, y(-41.6, -90.4), -90.4, 'S'); lamp(-42.4, y(-42.4, -117), -117, 5.6, [Math.PI / 2], GREY); bench(-41.4, y(-41.4, -108), -108, -Math.PI / 2, 'granite'); add('paint', K.bin, -39.4, y(-39.4, -112), -112, {}); if (q) { folk(-39.6, y(-39.6, -101) + .01, -101, -1.5, [-42, -92]); folk(-40.6, y(-40.6, -105) + .01, -105, 1.2); } for (const a of [-120, -96]) pit(-42.6, y(-42.6, a), a, LEAF, .85); }
  });
  // ---- banks of the cutting: dry shrubs, a few trees at the top
  yield;
  b.sp.rigid(tf.a(0), () => { for (let i = 0; i < (q ? 46 : 14); i++) { const a = -70 + r() * 168, s = i % 2, d = s ? 11.6 + r() * 5 : -14 - r() * 5; plant('bush', d, G(d, a) - .1, a, [OLIVE, PINE, LEAF][i % 3], .6 + r() * .6); } for (const [d, a] of [[17.4, -46], [17, -20], [17.4, 8], [17.2, 34], [-19.6, 26], [-20, 50], [-19.6, 78], [-17, -78], [-22, -84], [-24, -88]] as const) plant('tree', d, G(d, a) - .1, a, r() < .5 ? LEAF : OLIVE, .8 + r() * .2); });
  void rodT;
}
