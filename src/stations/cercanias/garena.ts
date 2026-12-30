import { rgb } from './geo';
import type { Env } from './furnish';
import { P, V, east, platAt, roof } from './east';

/*
 * La Garena. After the aerial photograph: one island under a white roof of low pyramids side by side (a -84 to 84), the house as a lens of glass with a grey roof and a ring of
 * roof lights, standing out of a concrete podium beside the tracks, reddish paving in front of it and on the paths, the way out to the street in the north.
 * Halt opened in 2004. Heights, posts and walls are estimates: no photograph from the ground was at hand. Frame: C-7 towards Madrid, a ahead, d to the right.
 */
export function* garena(e: Env): Generator<void, void> {
  const w = east(e, { name: 'La Garena', lines: ['C2', 'C7'], way: 'Paso inferior  Andén' }), { b, tf, q } = e, { rbox, sign, G, plant, prism, glaze } = w, H = .68;
  yield;
  const TEAL = rgb(0x8f989b), ZINC = rgb(0xb3babd), PINK = rgb(0xc4a294), pl = platAt(e, -7.5);
  // twenty-one pyramids of 8 m across the whole island, on two rows of white posts
  yield;
  roof(e, pl, [-83, 85], { prof: [[0, 4.2], [1, 4.2]], tent: [8, 1.15], glow: .22, th: .06, post: 'round', t: [.28, .72], pitch: 8, paint: P.white, edge: P.white, edgeH: .16, topCol: rgb(0xeeefec), botCol: rgb(0xe9ecea), light: 'line', rib: .14 });
  yield;
  yield* b.sp.rigidly(tf.a(0), function* () {
    // ---- the house: podium of concrete along the tracks, the glass lens rising out of it with a curved front to the park
    const y = -.35, PT = y + 3.2, n = q ? 18 : 8, bow = (a0: number, a1: number, d0: number, d1: number, h: number) => Array.from({ length: n + 1 }, (_, i): [number, number] => { const t = i / n; return [d0 + (d1 - d0) * t + h * Math.sin(Math.PI * t), a0 + (a1 - a0) * t]; });
    const L: [number, number][] = [...bow(-16.5, -49, 25.4, 25, 9), ...bow(-49, -16.5, 25, 25.4, -8.6).slice(1, -1)], O: [number, number][] = [[12.8, -5.5], [25.3, -16.2], [24.9, -49.2], [12.8, -62.5]];
    yield;
    prism(O, -1.8, PT, 'conc', rgb(0xc9c0b0), { us: .3, top: ['conc', rgb(0xc6bba8), 1] }); prism(O, PT, PT + .45, 'conc', P.pale, { out: .12, us: .3, top: ['conc', rgb(0xc6bba8), 1] });
    yield;
    prism(L, -1.6, y, 'conc', P.pale, { out: .5, us: .3, top: ['conc', P.pale, 1] }); glaze(L, y, y + 5.2, P.white, { bay: 1.75, seed: 9, rails: [y + .1, y + 2.75, y + 5.1] }); prism(L, y + 5.2, y + 5.55, 'paint', P.white, { out: .9, top: ['conc', rgb(0xa7abab), 1], bot: ['slat', rgb(0xe6e4dc), 14] });
    if (q) { const C: [number, number] = [25.4, -32.8]; for (let i = 0; i < L.length; i++) { const p = L[i], z = L[(i + 1) % L.length], k = (v: [number, number], f: number): [number, number, number] => [C[0] + (v[0] - C[0]) * f, y + 5.58, C[1] + (v[1] - C[1]) * f]; const g = .1; const at = (f: number, u: number): [number, number, number] => { const a = k(p, f), b = k(z, f); return [a[0] + (b[0] - a[0]) * u, a[1], a[2] + (b[2] - a[2]) * u]; }; if (Math.abs(p[1] + 32.8) < 13.5) w.quad('paint', at(.8, g), at(.8, 1 - g), at(.96, 1 - g), at(.96, g), { col: rgb(0x46555e) }); } }
    yield;
    { const a = -32.8, d = 34.25; for (let i = 0; i <= 4; i++) rbox('paint', d + .12, y, a - 2.2 + 1.1 * i, .1, 2.7, .1, P.dark, .01); w.face('win', 'S', d + .08, y + 1.35, a, 4.4, 2.6, { col: rgb(0x2c3a42) }); rbox('paint', d + .9, y + 2.7, a, 1.9, .16, 5.2, P.white, .03); sign(['S', d + 1.9, y + 3.2, a, 6.2, .7], V.red, .95, P.dark, .12); sign(['N', 12.7, PT - .5, a, 6, .5], V.name, .8); }
    // ---- forecourt towards the park, avenue of trees to the roundabout, bicycle stands
    yield;
    w.sheet('wsl', [-49, -16], [33.6, 40], PINK, .55, { up: .07 }); w.sheet('wsl', [-38, -22], [40, 58], PINK, .55, { up: .07 }); for (const [A, B] of [[[35, -17], [20.2, 41]], [[35, -48], [20.6, -100]]] as const) { const L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.round(L / 3), x = (B[1] - A[1]) / L * 1.25, z = -(B[0] - A[0]) / L * 1.25, p = (i: number, k: number): [number, number, number] => { const d = A[0] + (B[0] - A[0]) * i / n + x * k, a = A[1] + (B[1] - A[1]) * i / n + z * k; return [d, G(d, a) + .07, a]; }; for (let i = 0; i < n; i++) w.quad('wsl', p(i, -1), p(i, 1), p(i + 1, 1), p(i + 1, -1), { col: PINK, uv: [0, i * 1.65, 1.4, i * 1.65 + 1.65] }); } w.totem(38.4, -45.6); w.board(36, -44, 'S', V.map); w.racks(35.4, -22, q ? 8 : 5); w.bench(38.4, -39, 1); w.bench(38.4, -19, 1); w.bin(36.4, -25.4); for (const a of [-47, -18]) w.lamp(39, a, undefined, 5.4);
    yield;
    for (let d = 41; d < 58; d += 7.5) for (const a of [-40, -20]) w.tree(d, a, .92); for (const d of [44.5, 52]) w.lamp(d, -23, undefined, 5.2); for (let a = 13; a < 40; a += 8.5) w.tree(17.4, a, .85); if (q) for (let i = 0; i < 26; i++) { const t = i / 25, a = 2 - 70 * t, d = a > -16 ? 25.6 - (a + 16) * .68 : 25.4 + (a + 49) * .72; if (a > -13 || a < -53) plant('bush', d + .6, G(d, a), a, i % 3 ? P.leaf : P.olive, [1.2, .7 + (i % 4) * .1, 1.7]); }
    // north entrance of the passage at the street: ramp between low walls under a small glass roof
    yield;
    { const a = -13, d = -24, g = G(d - 3, a); w.sheet('wsl', [-38, -6], [-29.4, -20.6], PINK, .55, { up: .07 }); for (const s of [-1, 1]) { rbox('wbk', d + 1, g - .6, a + s * 1.9, 5.6, 1.6, .25, rgb(0xd6d3c8), .02); w.beam('paint', [d - 1.8, g + 1.05, a + s * 1.9], [d + 3.8, g + 1.05, a + s * 1.9], .06, .06, TEAL); for (const x of [-1.5, 1, 3.5]) rbox('paint', d + x, g + 1, a + s * 1.9, .09, 1.7, .09, P.white, .01); } w.quad('paint', [d - 1.6, g + .09, a - 1.76], [d + 3.8, g + .09, a - 1.76], [d + 3.8, g + .09, a + 1.76], [d - 1.6, g + .09, a + 1.76], { col: [.05, .05, .055] }); rbox('paint', d + 1, g + 2.7, a, 6.6, .16, 4.8, TEAL, .04); sign(['N', d - 2.36, g + 3.15, a, 4.4, .58], V.red, .95, P.dark, .12); w.totem(-28.4, -19.6, undefined, 6); w.lamp(-28.6, -24, undefined, 5.2); w.bench(-28.6, -30, -1); for (const x of [-44, 1, 8]) w.tree(-24, x, .85); }
    yield;
    w.folk(37, G(37, -30) + .08, -30, 1); w.folk(37.6, G(37.6, -27) + .08, -27, 0, [37.6, -44]); w.folk(-27.6, G(-27.6, -17) + .08, -17, 2.4);
  });
  // ---- fences and shrubs on both sides of the four tracks
  yield;
  w.fence([-19.8, -124], [-19.8, -19], 2, TEAL); w.fence([-19.8, -7], [-19.8, 124], 2, TEAL); w.fence([11.6, -4], [11.6, 124], 2, TEAL); w.fence([11.6, -124], [11.6, -64], 2, TEAL);
  yield;
  if (q) for (let a = -122; a < 122; a += 3.6) { const k = Math.abs(Math.round(a * 1.7)) % 6; if (a < -40 || a > 12) { plant('bush', -21.2 - k * .1, G(-21.3, a), a, k > 2 ? P.olive : P.leaf, [1.2, .75 + k * .12, 1.9]); if (k === 4) plant('tree', -24.4, G(-24.4, a), a + 1, P.leaf, .85); } if (a > 11 || a < -72) { plant('bush', 13, G(13, a), a, k > 3 ? P.leaf : P.olive, [1.1, .8 + k * .1, 1.8]); if (k === 2) plant('tree', 16, G(16, a), a, P.leaf, .88); } }
}
