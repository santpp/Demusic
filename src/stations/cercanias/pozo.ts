import * as THREE from 'three';
import { type P3, type RGB, rgb, rng } from './geo';
import { C } from './kit';
import type { Env } from './furnish';
import { P, V, east, platAt, r2 } from './east';
import { bake, canvasTex } from './tex';
import { coneT, rodT } from './west';
import { emblem } from '../../world/screens';

/*
 * El Pozo, after two photographs: from the sunken square and of platform 2. One great plane rises from the ground behind the hall to a pointed prow
 * above the platform; brick, tall glass between brick and roof, a dark ceiling with small square lights, thick columns white above and grey below.
 * Outlines from the open map. The block of platform 1, the hall inside and everything behind the roof are estimates in the same manner.
 * The memorial in the square is known from the press only: old setts and granite slabs, a granite piece in a fountain, panels on the station wall
 * and the neighbours' phrase. It is kept plain; no drawing or name is invented. Frame: C-7 towards Madrid, a ahead, d to the right.
 */
const X = { name: r2(0, 884, 620, 132), via1: r2(640, 884, 132, 132), via2: r2(780, 884, 132, 132), phrase: r2(920, 884, 640, 132), panels: r2(1570, 884, 470, 132) };
const RED = '#d5202c';
const extra = (g: CanvasRenderingContext2D) => {
  g.fillStyle = '#cf2233'; g.fillRect(0, 884, 620, 132); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 84px "Trebuchet MS", Arial, sans-serif'; g.fillText('El Pozo', 310, 954);
  for (const [x, n] of [[640, '1'], [780, '2']] as const) { g.fillStyle = '#d2552f'; g.fillRect(x, 884, 132, 132); g.strokeStyle = '#f3e6da'; g.lineWidth = 5; g.strokeRect(x + 9, 893, 114, 114); g.save(); g.translate(x + 66, 950); g.rotate(Math.PI / 4); g.fillStyle = '#fff'; g.font = '700 84px Arial, sans-serif'; g.fillText(n, 0, 4); g.restore(); }
  g.fillStyle = '#b9b5aa'; g.fillRect(920, 884, 640, 132); g.fillStyle = '#4c4a44'; g.font = '400 40px Georgia, serif'; g.fillText('Todos fuimos ellos,', 1240, 928); g.fillText('ahora están con nosotros', 1240, 976);
  // engraved plates: only their joints and grain, not the drawings
  g.fillStyle = '#c9c5ba'; g.fillRect(1570, 884, 470, 132); const r = rng(11); for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) { const v = 176 + r() * 26 | 0; g.fillStyle = `rgb(${v},${v - 3},${v - 11})`; g.fillRect(1573 + i * 47, 887 + j * 44, 43, 40); }
};
/** Letters and round symbols on the brick. */
const decal = (g: CanvasRenderingContext2D) => {
  g.clearRect(0, 0, 512, 400); g.fillStyle = '#23262b'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = '700 104px "Arial Narrow", Arial, sans-serif'; g.fillText('El Pozo', 4, 66, 290);
  g.fillStyle = RED; g.beginPath(); g.arc(358, 62, 50, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(334, 26, 48, 58, 12); g.fill(); g.fillStyle = RED; g.fillRect(341, 38, 34, 20); g.beginPath(); g.arc(344, 72, 4, 0, 7); g.arc(372, 72, 4, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.moveTo(343, 86); g.lineTo(332, 102); g.moveTo(373, 86); g.lineTo(384, 102); g.moveTo(337, 95); g.lineTo(379, 95); g.stroke(); emblem(g, 462, 62, 50, RED, '#ffffff');
};
const LETTERS: [number, number, number, number] = [0, 0, 1, 124 / 400], BRICK: RGB = [1, 1, 1], FASCIA = rgb(0xa9adae), TOP = rgb(0xd9d6cc), CEIL = rgb(0x74777d), GREY = rgb(0x8b9296), WHITE = rgb(0xe9e8e3), COPE = rgb(0xb9bdbd), GRAN = rgb(0xd2cec3), FLOOR = rgb(0x2b2a2a), H = .68;

/** The narrow brown-orange bricks of the photographs, 2 m square: thin joints a little darker than the brick, slight changes of shade. */
const fineBrick = (N: number) => canvasTex(N, N, (g, W, H) => {
  const r = rng(31), rows = 34, n = 8, bh = H / rows, bw = W / n; g.fillStyle = '#8f7565'; g.fillRect(0, 0, W, H);
  for (let j = 0; j < rows; j++) for (let i = -1; i < n; i++) { const k = r(), v = 150 + k * 20 + (r() > .93 ? -20 : 0); g.fillStyle = `rgb(${v | 0},${v * (.69 + r() * .035) | 0},${v * (.56 + r() * .04) | 0})`; g.fillRect((i + (j & 1) * .5) * bw + W / 700, j * bh + H / 620, bw - W / 350, bh - H / 260); }
}, { srgb: true, repeat: true, aniso: 16, mips: true });

export function* pozo(e: Env): Generator<void, void> {
  const w = east(e, { name: 'El Pozo', lines: ['C2', 'C7'], extra, decal }), { b, tf, q } = e, { quad, beam, box, rbox, span, face, wall, G, sign, pipe, add, F } = w, r = rng(21);
  yield;
  const prev = e.own; e.own = u => { const t = fineBrick(F ? 1024 : 512), m = bake(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: .86 }), u); m.addEventListener('dispose', () => t.dispose()); return { ...prev?.(u), pzb: m }; };
  yield;
  const near = platAt(e, -7.5), main = platAt(e, 4);
  // roof plane: height above the rail at a distance d; lower side is the ceiling
  yield;
  const A0 = -40.6, A1 = 22.8, DP = -5.78, DL = -28.4, up = (d: number) => 7.15 + (d - DP) * .35, lo = (d: number) => up(d) - .1 - 1.05 * Math.min(1, (DP - d) / 9.5) ** .8, SQ = -1.85, W0 = -39.3, W1 = 21.4, BK = -11.4;
  yield;
  yield* b.sp.rigidly(tf.a(0), function* () {
    w.solid([W0 - 1.2, W1 + 1.2], [DL, BK]); w.solid([W1 + 1, 58], [-31, -10]); const [l0, l1] = tf.ra([A0, A1]);
    yield;
    for (const d of [-7, -12]) b.addLamp({ d: tf.d(d), y: lo(d) - .1, a0: l0, a1: l1, i: 1.5 });
    // ---- the great roof
    yield;
    const step = q > 1 ? 4.5 : 9, ds = [DP, -7.4, -9, -11.5, -15.5, -20, -24.5, DL];
    yield;
    for (let a = A0; a < A1 - .1; a += (A1 - A0) / Math.round((A1 - A0) / step)) { const z = a + (A1 - A0) / Math.round((A1 - A0) / step); for (let i = 0; i + 1 < ds.length; i++) { const x = ds[i + 1], y = ds[i], v = i % 2 ? .985 : 1; quad('metal', [x, up(x), a], [y, up(y), a], [y, up(y), z], [x, up(x), z], { col: [TOP[0] * v, TOP[1] * v, TOP[2] * v] }); if (x > -24.6) quad('paint', [y, lo(y), a], [x, lo(x), a], [x, lo(x), z], [y, lo(y), z], { col: CEIL }); } }
    yield;
    if (q) for (let a = A0 + step; a < A1 - 1; a += step) beam('paint', [DP - .1, up(DP) + .012, a], [DL + .1, up(DL) + .012, a], .05, .03, rgb(0xb4b2a9));
    // fascias: thin at the prow, deep behind, with a folded lip and joints
    yield;
    for (const [a, s] of [[A0, -1], [A1, 1]] as const) { for (let i = 0; i + 1 < ds.length; i++) { const x = ds[i + 1], y = ds[i], A: P3 = [y, lo(y), a], B: P3 = [x, lo(x), a], Q: P3 = [x, up(x) + .07, a], D: P3 = [y, up(y) + .07, a]; if (s > 0) quad('metal', A, B, Q, D, { col: FASCIA }); else quad('metal', B, A, D, Q, { col: FASCIA }); beam('paint', [y, up(y) + .05, a + s * .03], [x, up(x) + .05, a + s * .03], .16, .12, rgb(0xc3c6c6)); if (F && i > 1) beam('paint', [x, lo(x), a + s * .012], [x, up(x), a + s * .012], .03, .03, P.dark); } }
    yield;
    beam('paint', [DP + .02, up(DP) - .03, A0], [DP + .02, up(DP) - .03, A1], .2, .16, FASCIA);
    // strip of rooflight near the free edge, and its twin
    yield;
    for (const a of [A1 - 4.6, A0 + 3.2]) for (let i = 0; i < 6; i++) { const y = -10.6 - i * 1.7, x = y - 1.62; quad('win', [x, up(x) + .17, a], [y, up(y) + .17, a], [y, up(y) + .17, a + 1.4], [x, up(x) + .17, a + 1.4], { col: rgb(0x5a6b76) }); for (const z of [a, a + 1.4]) beam('paint', [x - .08, up(x) + .09, z], [y + .08, up(y) + .09, z], .07, .2, FASCIA); beam('paint', [x, up(x) + .09, a], [x, up(x) + .09, a + 1.4], .07, .2, FASCIA); if (i === 0) beam('paint', [y, up(y) + .09, a], [y, up(y) + .09, a + 1.4], .07, .2, FASCIA); }
    // joints of the ceiling and small square lights in rows
    yield;
    if (F) for (const d of [-7.9, -13.2]) beam('paint', [d, lo(d) - .004, A0 + .3], [d, lo(d) - .004, A1 - .3], .03, .02, rgb(0x8f8f8f)); for (const d of [-6.7, -9.2, -12.2]) for (let a = A0 + 3 + (d < -9 ? 2 : 0); a < A1 - 1; a += q ? 5.2 : 10.4) { const y = lo(d) - .015; box('paint', d, y - .03, a, .46, .05, .46, rgb(0xd8d6cc)); box('paint', d, y - .04, a, .34, .02, .34, [1, .97, .88], { lit: 2.4 }); }

    // ---- platform 2 below the prow: columns, brick breast wall, glass up to the ceiling
    yield;
    const col = (d: number, a: number, y0: number, cone = false) => { const t = lo(d) + .12, m = y0 + 1.95, R = .36; add('paint', rodT, d, y0, a, { sc: [R, m - y0, R], col: rgb(0x9aa0a3) }); add('paint', rodT, d, m, a, { sc: [R, t - m, R], col: WHITE }); if (F) add('paint', rodT, d, m - .015, a, { sc: [R + .006, .03, R + .006], col: rgb(0x7f8487) }); if (cone) { const x = d + R + .16; pipe([[d + R - .05, y0 + 2.45, a], [x, y0 + 2.45, a]], .035, GREY, 6); add('paint', coneT, x, y0 + 2.35, a, { sc: [.62, .62, .62], col: rgb(0xb3ab99), lit: .35 }); if (F) { pipe([[d + R + .03, y0, a - .16], [d + R + .03, y0 + 2.4, a - .16]], .025, rgb(0xc6c8c6), 6); beam('paint', [d + R + .05, y0 + 2.12, a + .1], [d + R + .22, y0 + 2.05, a + .52], .09, .09, WHITE); } } };
    yield;
    for (let i = 0; i < 6; i++) { const a = -35 + i * 11, d = -9.4; col(d, a, H, true); w.busy(d, a, .55, .5); if (i < 5) col(-14.6, a + 1.5, -1); }
    yield;
    const glass = (A: [number, number], B: [number, number], y0: number, y1: [number, number]) => { const n = Math.max(1, Math.round(Math.hypot(A[0] - B[0], A[1] - B[1]) / 2.75)), L = (u: number): [number, number] => [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u]; for (let i = 0; i < n; i++) { const p = L(i / n), s = L((i + 1) / n), y = (u: number) => y1[0] + (y1[1] - y1[0]) * u, Q = [[p[0], y0, p[1]], [s[0], y0, s[1]], [s[0], Math.max(y0, y((i + 1) / n)), s[1]], [p[0], Math.max(y0, y(i / n)), p[1]]] as P3[]; if (y(i / n) < y0 + .02 && y((i + 1) / n) < y0 + .02) continue; quad('glass', Q[0], Q[1], Q[2], Q[3], { col: C.glass }); quad('glass', Q[1], Q[0], Q[3], Q[2], { col: C.glass }); if (q) beam('paint', Q[0], Q[3], .05, .05, GREY); } const e0 = L(0), e1 = L(1); beam('paint', [e0[0], y0, e0[1]], [e1[0], y0, e1[1]], .2, .09, COPE); };
    yield;
    const dado = H + 1.02, door: [number, number] = [-3.4, .6];
    yield;
    for (const [x, z] of [[W0, door[0]], [door[1], W1]] as const) { span('pzb', [BK - .26, BK], [H - .4, dado], [x, z], BRICK, { us: .5 }); glass([BK - .12, x], [BK - .12, z], dado + .04, [lo(BK), lo(BK)]); }
    yield;
    { const y = H + 2.3; for (const a of door) rbox('paint', BK - .12, H, a, .2, 2.4, .14, GREY); rbox('paint', BK - .12, y, -1.4, .22, .16, 4.1, GREY); glass([BK - .12, door[0]], [BK - .12, door[1]], y + .16, [lo(BK), lo(BK)]); for (const a of [-2.95, .15]) face('glass', 'S', BK - .1, H + 1.12, a, .85, 2.2, { col: C.glass }); }
    yield;
    w.busy(BK + .8, (door[0] + door[1]) / 2, .8, 2.2);
    // hall one flight lower, level with its street doors: polished floor, gates, machines, stairs up to the platform
    yield;
    const BW = -20.2, HF = -1; span('gran', [BW, BK], [HF - .3, HF], [W0 + .2, W1 - .2], rgb(0x4a4848), { us: .5 }); span('wwb', [BW - .2, BW], [HF, lo(BW) + .1], [W0, W1], WHITE, { us: .5 }); span('pzb', [BK - .22, BK - .2], [HF, H], [W0, W1], BRICK, { us: .5 }); for (const a of [-30, -12, 12]) sign(['S', BW + .03, HF + .95, a, .8, 1.05], a > 0 ? V.map : V.post, .8);
    yield;
    for (const a of [-26, -23.4]) rbox('paint', -17.4, HF, a, .8, 1.8, 1.1, rgb(0x8c1f2c), .04, .3); for (let i = 0; i < 6; i++) rbox('paint', -15 + i * .95, HF, 7, .22, 1, 1.3, GREY, .05); for (let i = 0; i < 10; i++) span('gran', [-14.56 + i * .29, BK - .26], [HF, HF + (i + 1) * .168], [door[0], door[1]], rgb(0x77736d)); for (const a of door) w.rail([[-14.6, HF, a], [BK - .3, H, a]], .95, [.5, .95], 1.5, P.steel);
    yield;
    for (const a of [-30, -18, -6, 6, 16]) box('paint', -14, lo(-14) - .06, a, .34, .02, .34, [1, .97, .88], { lit: 2.4 }); { const [x0, x1] = tf.ra([W0, W1]); b.addLamp({ d: tf.d(-15), y: 1.6, a0: x0, a1: x1, i: 1.4 }); }

    // ---- gables: brick from the ground to the level of the breast wall, glass wedge above it
    yield;
    const cross = (y: number) => { let d = BK; while (lo(d) > y && d > DL) d -= .05; return d; }, g0 = cross(dado + .05), end = DL + .5;
    yield;
    for (const [a, s, y0] of [[W1, 1, SQ - .5], [W0, -1, -.6]] as const) { const ps = [-9.85, BK, -13, g0, -20.5, -23, end]; for (let i = 0; i + 1 < ps.length; i++) { const y = ps[i], x = ps[i + 1], h = (d: number) => Math.max(y0, Math.min(dado, lo(d) + .02)); if (s > 0) wall('pzb', [y, a], [x, a], y0, [h(y), h(x)], BRICK, .5); else wall('pzb', [x, a], [y, a], y0, [h(x), h(y)], BRICK, .5); } glass([BK, a - s * .1], [g0, a - s * .1], dado + .04, [lo(BK), lo(g0)]); span('conc', [g0, -9.8], [dado, dado + .07], [a - .22, a + .06], COPE); }
    // wall below the platform beyond the hall, with letters and symbols, and the screens on top
    yield;
    const wa = 58, wl = -9.95; w.wall('pzb', [wl, wa], [wl, W1], SQ - .5, H + .28, BRICK, .5); for (let a = W1; a < wa; a += 6) { const z = Math.min(wa, a + 6); span('conc', [wl - .06, wl + .3], [H + .28, H + .38], [a, z], COPE); } face('wlg', 'N', wl - .03, -.02, W1 + 5.7, 7.6, 1.84, { uv: LETTERS }); w.solid([W1, wa], [-30, wl]);
    yield;
    sign(['N', wl - .05, -.35, W1 + 28, 7.6, 1.9], X.panels, .1, rgb(0x9b978c), .08); // plates of the memorial on the station wall

    // ---- square below the railway: old granite slabs with setts between, planters, scrolled benches, ramp
    yield;
    const Q0 = W1 + .1, Q1 = 58, D0 = -31, D1 = -10; w.cut([A0 - 3.4, Q1 + .1], [D0, D1 + .3]); const edge = (d: number, a: number) => { const k = Math.min(d - D0, Q1 - a); return k < 0 ? 1 : 1 - w.ease(k / 4.2); }, gy = (d: number, a: number) => SQ + (G(Math.min(d, D0 + .1), a) + .04 - SQ) * edge(d, a);
    yield;
    w.land('wgr', Q0 - .2, Q1, D0, D1, (d, a) => gy(d, a) - .06, [.95, 1, .9], .25, 1.4);
    yield;
    { const inn = 4.3, S0 = D0 + inn, S1 = D1 - .05, T1 = Q1 - inn; quad('wmk', [S0, SQ - .02, Q0], [S1, SQ - .02, Q0], [S1, SQ - .02, T1], [S0, SQ - .02, T1], { col: rgb(0x8b867b) }); const sett = (d: number, a: number) => d > -19 && d < -13.4 && a > Q0 + 6 && a < 46.4; w.land('wbl', Q0 + 6, 46.4, -19, -13.4, () => SQ + .012, rgb(0xd9d2c4), q ? .62 : .4, 6);
      if (q) for (let a = Q0; a < T1 - .1;) { const W = Math.min(T1 - a, .72 + r() * .5), z = T1 - a - W < .3 ? T1 : a + W; for (let d = S0; d < S1 - .1;) { const L = Math.min(S1 - d, .8 + r() * 1.1), n = S1 - d - L < .35 ? S1 : d + L, m = (d + n) / 2; if (!sett(m, (a + z) / 2)) { const v = .74 + r() * .2, t = r(), c: RGB = t < .3 ? [v, v * .965, v * .88] : t < .65 ? [v * .94, v * .95, v * .95] : [v * .99, v * .97, v * .93], j = () => (r() - .5) * .05; quad('conc', [d + .02 + j() / 2, SQ + .015, a + .02], [n - .02, SQ + .015, a + .02 + Math.abs(j())], [n - .02 - Math.abs(j()), SQ + .015, z - .02], [d + .02, SQ + .015, z - .02 - Math.abs(j())], { col: c, uv: [d * .4, a * .4, n * .4, z * .4] }); } d = n; } a = z; } else w.land('wsl', Q0, T1, S0, S1, () => SQ + .014, rgb(0xc6bfb1), .8, 12); }
    yield;
    const benchS = (d: number, a: number, along: boolean) => { const y = SQ, h = .46; rbox('conc', d, y + h, a, along ? .62 : 2.5, .15, along ? 2.5 : .62, GRAN, .05); for (const s of [-.78, .78]) { const x = d + (along ? 0 : s), z = a + (along ? s : 0); rbox('conc', x, y + .1, z, along ? .4 : .2, .34, along ? .2 : .4, GRAN, .03); for (const [yy, R] of [[.1, .12], [.36, .1]] as const) b.pipe('conc', (along ? [[x - .24, y + yy, z + Math.sign(s) * .06], [x + .24, y + yy, z + Math.sign(s) * .06]] : [[x + Math.sign(s) * .06, y + yy, z - .24], [x + Math.sign(s) * .06, y + yy, z + .24]]).map(v => w.T(v as P3)), R, { col: GRAN, seg: F ? 14 : 8 }); } };
    yield;
    for (const [d, a, k] of [[-20.6, 33, 1], [-20.6, 41, 1], [-24.2, 37.4, 0], [-11.6, 45.4, 0]] as const) benchS(d, a, !!k);
    // brick planters with trees
    yield;
    for (const [d, a, s] of [[-25.4, 28.2, 3.4], [-26, 45.6, 2.4], [-21.8, 51.4, 2.4]] as const) { span('pzb', [d - s / 2, d + s / 2], [SQ - .1, SQ + .62], [a - s / 2, a + s / 2], BRICK, { us: .5, skip: 'ud' }); rbox('conc', d, SQ + .6, a, s + .12, .09, s + .12, GRAN, .02); box('paint', d, SQ + .66, a, s - .4, .05, s - .4, rgb(0x5a4a38)); w.plant('tree', d, SQ + .66, a, rgb(0x7f9648), .95); if (q) for (let i = 0; i < 5; i++) w.plant('bush', d + Math.cos(i * 1.3) * s * .28, SQ + .62, a + Math.sin(i * 1.3) * s * .28, rgb(0x5d7a3c), .75); }
    // ramp along the gable to the hall door, low white block in front of the brick
    yield;
    const RA = W1 + 1.05, ry = -1, doorD = -13.6; span('conc', [-20.6, -11.2], [SQ - .1, SQ + .1], [RA - .95, RA + 3.4], GRAN); span('conc', [-20.2, -14.6], [SQ, SQ + 1.55], [RA + .1, RA + .75], WHITE); if (F) rbox('conc', -17.4, SQ + 1.55, RA + .42, 5.8, .09, .8, COPE);
    yield;
    face('paint', 'E', doorD, ry + .92, W1 + .03, 1.8, 1.84, { col: rgb(0x3c4246) }); rbox('paint', doorD, ry + 1.86, W1 + .04, 2.05, .1, .1, GREY); w.deck([doorD, ry, RA + 1.9], [-22.6, SQ + .06, RA + 1.9], 1.7, P.pale, { h: .02, th: .22, rail: GREY }); for (const z of [RA + 1.1, RA + 2.7]) w.rail([[doorD, ry, z], [-22.6, SQ + .06, z]], 1, [.5, 1], 2.4, GREY); w.rail([[-22.6, SQ + .06, RA + 2.7], [-26, SQ + .06, RA + 2.7]], 1, [.5, 1], 1.7, GREY); w.deck([doorD, ry, W1 + .1], [doorD, ry, RA + 2.8], 2, P.pale, { h: .02, th: .22, rail: GREY }); w.rail([[doorD + 1, ry, W1 + .2], [doorD + 1, ry, RA + 2.75]], .95, [.5, .95], 1.6, GREY); wall('conc', [-22.4, RA + 2.75], [doorD, RA + 2.75], SQ - .1, [SQ + .06, ry - .2], P.pale, .3);
    // memorial: plain granite in a low basin of water, the phrase on its rim
    yield;
    { const d = -15.8, a = 49.4; rbox('conc', d, SQ, a, 4.6, .42, 4.6, GRAN, .04); quad('win', [d - 2, SQ + .425, a - 2], [d + 2, SQ + .425, a - 2], [d + 2, SQ + .425, a + 2], [d - 2, SQ + .425, a + 2], { col: rgb(0x3c5058) }); for (const s of [-1, 1]) { rbox('conc', d + s * 2.15, SQ + .4, a, .3, .12, 4.6, GRAN, .03); rbox('conc', d, SQ + .4, a + s * 2.15, 4.6, .12, .3, GRAN, .03); } rbox('stone', d, SQ + .3, a, .95, 2.5, .95, rgb(0xc4c0b6), .03); sign(['N', d - 2.33, SQ + .22, a, 1.75, .36], X.phrase, .2); }
    yield;
    for (const [d, a] of [[-26.2, 31.4], [-24.4, 49], [-11, 41.4]] as const) { add('paint', rodT, d, SQ, a, { sc: [.05, 3.9, .05], col: GREY }); add('paint', coneT, d, SQ + 3.8, a, { col: rgb(0xb3ab99), lit: 1.1 }); }
    yield;
    for (const [d, a, ry, to] of [[-21, 36, 1.2, [-24, 52]], [-22.5, 27, 0, [-22, 50]], [-20.2, 34, 1.5, undefined]] as [number, number, number, [number, number] | undefined][]) w.folk(d, SQ + .02, a, ry, to);
    // steps from the street down into the square
    yield;
    for (let i = 0; i < 12; i++) { const y0 = SQ + (i + 1) * .165; if (y0 > G(D0, 35) + .1) break; span('conc', [-26.7 - (i + 1) * .34 - .4, -26.7 - i * .34], [SQ - .3, y0], [33.4, 36.6], GRAN, { us: .4 }); } for (const a of [33.3, 36.7]) w.rail([[-26.6, SQ + .1, a], [-30.4, G(D0, a) + .1, a]], .95, [.5, .95], 1.9, GREY);

    // ---- behind and beside the roof: gravel bed at its foot, bank up to the street, brick kerb
    yield;
    const foot = up(DL) - .55; w.land('wgr', A0 - 3.4, Q0 - .1, D0, DL + .1, (d, a) => { const g = G(D0 - .1, a) + .03, t = w.ease((DL - .5 - d) / 2); return foot + (g - foot) * t; }, [.95, 1, .9], .25, 1.3); w.land('wbl', A0 - .4, A1, DL - .75, DL + .5, () => foot + .04, rgb(0xc9c2b4), .6, 6);
    yield;
    w.land('wgr', A0 - 3.4, W0 + .2, DL + .1, D1 + .3, (d, a) => { const g = G(d, A0 - 3.6) + .03, t = w.ease((W0 - a) / 3.6), y = Math.min(g, -.25 + 0 * d); return y + (g - y) * t; }, [.95, 1, .9], .25, 1.4);

    // ---- platform 1: long low block in the same brick, level over the platform and rising towards the street
    yield;
    const E0 = -48.3, E1 = 40.8, SB = 6.35, us = (d: number) => 4.86 + Math.max(0, d - 5.4) * .13, ls = (d: number) => us(d) - .06 - .42 * Math.min(1, (d - 1.95) / 3.4), dz = [1.98, 3.4, 5.4, 8, 10.2], ed = (a: number) => { let d = 1.98; for (let i = 0; i < 4; i++) d += 1.98 - (b.sp.unbend(tf.d(d), tf.a(a), tf.a(0))[0] - tf.d(0)) * tf.s; return d; }; /* its free edge follows the curve */ w.cut([E0, E1], [6.6, 10.2]); w.cut([E0, 16.8], [10, 15.4]); w.solid([E0, E1], [SB, 15]);
    yield;
    { const [x0, x1] = tf.ra([E0, E1]); b.addLamp({ d: tf.d(3.8), y: 4.2, a0: x0, a1: x1, i: 1.4 }); }
    yield;
    const nn = q > 1 ? 18 : 9; for (let k = 0; k < nn; k++) { const a = E0 - .8 + (E1 - E0 + 1.6) * k / nn, z = E0 - .8 + (E1 - E0 + 1.6) * (k + 1) / nn, D = [...dz, ...(z < 18.5 ? [15.7] : [])]; for (let i = 0; i + 1 < D.length; i++) { const x = i ? D[i] : ed(a), X2 = i ? D[i] : ed(z), y = D[i + 1]; quad('panel', [x, us(x), a], [y, us(y), a], [y, us(y), z], [X2, us(X2), z], { col: TOP, uv: [x * .12, a * .12, y * .12, z * .12] }); if (x < 8) quad('paint', [y, ls(y), a], [x, ls(x), a], [X2, ls(X2), z], [y, ls(y), z], { col: CEIL }); } { const m = ed(a), n = ed(z); beam('paint', [m, us(m) - .03, a], [n, us(n) - .03, z], .16, .16, FASCIA); } const e1 = D[D.length - 1]; quad('metal', [e1, ls(e1), a], [e1, ls(e1), z], [e1, us(e1) + .06, z], [e1, us(e1) + .06, a], { col: FASCIA }); }
    yield;
    for (const [a, s, D] of [[E0 - .8, -1, [ed(E0 - .8), ...dz.slice(1), 15.7]], [E1 + .8, 1, [ed(E1 + .8), ...dz.slice(1)]]] as const) for (let i = 0; i + 1 < D.length; i++) { const x = D[i], y = D[i + 1], Z: P3[] = [[x, ls(x), a], [y, ls(y), a], [y, us(y) + .06, a], [x, us(x) + .06, a]]; if (s < 0) quad('metal', Z[0], Z[1], Z[2], Z[3], { col: FASCIA }); else quad('metal', Z[1], Z[0], Z[3], Z[2], { col: FASCIA }); }
    yield;
    for (let a = E0 + 3; a < E1 - 1; a += q ? 5.2 : 10.4) for (const d of [3, 5]) { box('paint', d, ls(d) - .045, a, .46, .05, .46, rgb(0xd8d6cc)); box('paint', d, ls(d) - .055, a, .34, .02, .34, [1, .97, .88], { lit: 2.4 }); }
    yield;
    for (let i = 0; i < 8; i++) { const a = E0 + 5 + i * 11, d = 5.1, t = ls(d) + .1; add('paint', rodT, d, H, a, { sc: [.3, 1.95, .3], col: rgb(0x9aa0a3) }); add('paint', rodT, d, H + 1.95, a, { sc: [.3, t - H - 1.95, .3], col: WHITE }); w.busy(d, a, .45, .45); }
    yield;
    const back = [[E0, 16.8, 14.9], [16.8, E1, 10]] as const; for (const [x, z] of [[E0, -26], [-22, 8], [12, E1]] as const) { span('pzb', [SB, SB + .26], [H - .5, dado], [x, z], BRICK, { us: .5 }); span('conc', [SB - .03, SB + .29], [dado, dado + .07], [x, z], COPE); face('room', 'N', SB + .1, (dado + ls(SB)) / 2, (x + z) / 2, z - x, ls(SB) - dado, { col: [.42, .6, .42], uv: [x + 90, ls(SB) - H, z + 90, 1.02] }); if (q) for (let a = x; a <= z + .01; a += (z - x) / Math.round((z - x) / 2.75)) beam('paint', [SB + .06, dado, a], [SB + .06, ls(SB), a], .06, .06, GREY); }
    yield;
    for (const [x, z, i] of [[-26, -22, 0], [8, 12, 1]] as const) { face('room', 'N', SB + .4, H + 1.6, (x + z) / 2, 4, 3.1, { col: [.42, .6, .42], uv: [30 + i * 40, 3.1, 34 + i * 40, 0] }); for (const a of [x, z]) { wall('pzb', a === x ? [SB + .4, a] : [SB, a], a === x ? [SB, a] : [SB + .4, a], H, ls(SB), BRICK, .5); } rbox('paint', SB + .2, H + 2.4, (x + z) / 2, .3, .14, 4, GREY); }
    yield;
    for (const [x, z, D] of back) { let g = 9; for (let a = x; a <= z; a += 4) g = Math.min(g, G(D + .4, a)); wall('pzb', [D, x], [D, z], g - .5, ls(D) + .1, BRICK, .5); if (D > 12) { for (let a = x + 4; a < z - 2; a += 7) face('win', 'S', D + .02, ls(D) - .75, a, 4.6, .8, { col: rgb(0x3a4a54), lit: .3 }); const da = -24, y = G(D + 1, da) + .1; rbox('paint', D + .05, y, da, .16, 2.5, 4.2, GREY); face('room', 'S', D + .15, y + 1.2, da, 3.9, 2.3, { col: [.42, .52, .42], uv: [3, 2.4, 6.9, .1] }); rbox('conc', D + 1, y - .5, da, 2.2, .52, 5, GRAN, .02); sign(['S', D + .16, y + 2.9, da, 5.2, .62], V.wide, .9, P.dark, .1); } }
    yield;
    for (const [a, d0, d1, s] of [[E0, SB, 14.9, -1], [E1, SB, 10, 1], [16.8, 10, 14.9, 1]] as const) { const g = Math.min(G(d0, a), G(d1, a)) - .6, A: [number, number] = s < 0 ? [d0, a] : [d1, a], B: [number, number] = s < 0 ? [d1, a] : [d0, a]; wall('pzb', A, B, g, [ls(A[0]) + .06, ls(B[0]) + .06], BRICK, .5); }
    // forecourt towards the avenue, trees in it, name on a post
    yield;
    w.sheet('wsl', [-52, 18], [15, 18.6], rgb(0xbdb5a8), .8, { up: .06 }); w.totem(17.8, -30); w.racks(17, -14, 6); w.bench(17.4, -36, -1); w.bin(17.4, -20);
  });
  // floors under the roofs: dark and polished, up to the old edge
  yield;
  for (const [p, x] of [[near, [A0 + 1, A1 - 1]], [main, [-49, 41.5]]] as const) if (p) { const [a0, a1] = tf.ra(x as [number, number]), u0 = Math.max(p.a0 + 1, a0), u1 = Math.min(p.a1 - 1, a1); const wallAt = tf.d(p === near ? BK : 6.35); b.sweep('gran', a => [[p.snapL ? p.L(a) + .48 : Math.min(p.L(a), wallAt), H + .016], [p.snapR ? p.R(a) - .48 : Math.max(p.R(a), wallAt), H + .016]], u0, u1, { col: FLOOR, vs: .5 }); e.covers.push({ p, a0: u0, a1: u1, y: p === near ? 4.2 : 4.1 }); }
  // steel benches with red frames, bins, boards on posts, numbers turned on their corner
  yield;
  for (const [p, d0, s, L, n] of [[near, BK, 1, [-33, -22, -11, 11, 18], 2], [main, 6.35, -1, [-40, -29, -7, 4, 24, 35], 1]] as const) if (p) for (const [i, a] of L.entries()) {
    const d = d0 + s * .75; w.busy(d, a, .5, 2.6); if (i % 2 === 0) { rbox('paint', d, H, a + 2, .34, .98, .42, rgb(0xb4b7b8), .02); rbox('paint', d, H + .98, a + 2, .38, .05, .46, P.dark, .01); }
    rbox('metal', d, H + .43, a, .5, .06, 1.9, rgb(0xc4c6c6), .02); rbox('metal', d - s * .27, H + .56, a, .07, .4, 1.9, rgb(0xc4c6c6), .02); rbox('paint', d, H + .37, a, .42, .06, 1.7, P.red, .01); for (const z of [-.72, .72]) add('metal', rodT, d, H, a + z, { sc: [.09, .4, .09], col: rgb(0xc4c6c6) }), beam('paint', [d - s * .2, H + .4, a + z], [d - s * .29, H + .9, a + z], .05, .05, P.red);
    if (i % 2) { const D = d0 + s * 1.05, z = a + 3.9; for (const k of [-1.62, 1.62]) rbox('paint', D, H, z + k, .07, 2.36, .07, GREY, .01); for (const k of ['N', 'S'] as const) sign([k, D + (k === 'S' ? .01 : -.01), H + 2.05, z, 3.15, .56], X.name, .65, GREY, .05); const c = tf.a(z), x = tf.d(D); p.busy.push({ a0: c - 2.4, a1: c + 2.4, d0: x - .6, d1: x + .6 }); }
    if (i === 2 || i === 4) { const z = a - 5.3, D = d0 + s * 1.5, uv = n === 2 ? X.via2 : X.via1, y = H + 2.55, k = .42; for (const o of [-1, 1]) { const x = z + o * .03, V4: P3[] = [[D, y - k, x], [D + o * k, y, x], [D, y + k, x], [D - o * k, y, x]]; const c = [uv[0], uv[1], uv[2], uv[3]] as [number, number, number, number]; quad('wsg', V4[0], V4[1], V4[2], V4[3], { uv: c, lit: .7 }); } pipe([[D, y + k, z], [D, n === 2 ? 4.7 : 4.4, z]], .02, GREY, 6); }
  }
  // open ends of the platforms: tall lamps and red boards
  yield;
  for (const p of [near, main]) if (p) for (const a of [-100, -75, 45, 66, 90, 112]) { const A = tf.a(a); if (A < p.a0 + 5 || A > p.a1 - 5) continue; const inside = p === near ? a > A0 - 3 && a < A1 + 3 : a > -51 && a < 43; if (inside) continue; const d = p.line(A) + p.f * .15; b.add('paint', rodT, d, H, A, { sc: [.06, 4.4, .06], col: GREY }); b.add('paint', coneT, d, H + 4.3, A, { col: rgb(0xd5cdb8), lit: 1.4 }); b.addLamp({ d, y: H + 4.5, a0: A - 7, a1: A + 7, i: .8 }); p.busy.push({ a0: A - .3, a1: A + .3, d0: d - .2, d1: d + .2 }); if (a === -75 || a === 90) { for (const k of [-1.62, 1.62]) b.rbox('paint', d, H, A + 4 + k, .07, 2.36, .07, { col: GREY }); for (const s of ['L', 'R'] as const) b.panel('wsg', d + (s === 'R' ? .035 : -.035), H + 2.05, A + 4, 3.15, .56, s, { uv: X.name, lit: .65 }); b.rbox('paint', d, H + 1.75, A + 4, .05, .6, 3.2, { col: GREY }); p.busy.push({ a0: A + 2, a1: A + 6, d0: d - .1, d1: d + .1 }); } }
}
