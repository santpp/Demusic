import { rgb, rng } from './geo';
import type { Env } from './furnish';
import { P, V, east, platAt, r2, roof } from './east';
import { floor } from './floors';

/*
 * Santa Eugenia. From the open map: the small station house with its roof towards the street, both platform roofs (a -120 to -1 on the island, -96 to -41
 * on the side platform), the underpass stairs near a -42, the steps from the street, parking for cars, motorcycles and bicycles, and the shops beside the line.
 * After Renfe's photographs: vaults of clear sheet on dark grey steel one after another over the island, a flat white ceiling on square dark posts beside the
 * house, the low house of pale stone with a deep white cornice and black doors, painted walls along the dry bank on the south side. The long flight of steps to the
 * car park is left out: the ground model has the street above the platforms. The station remembers the dead of 11 March 2004: a plain stone with flowers, no
 * copy of a real monument. Frame: C-7 towards Madrid, a ahead, d to the right; the platforms curve, so each group has its own straight axes.
 */
const MURAL = [r2(0, 884, 1024, 136), r2(1024, 884, 1024, 136)];
/** Two stretches of painted wall: rounded letters without a word in them. */
const murals = (g: CanvasRenderingContext2D) => { const r = rng(77), c = ['#4d7fb0', '#e8e6df', '#c8584f', '#6fae92', '#d9b04a', '#8a6aa8', '#2c3034']; for (const x0 of [0, 1024]) { g.save(); g.beginPath(); g.rect(x0, 884, 1024, 136); g.clip(); g.fillStyle = '#c3beb2'; g.fillRect(x0, 884, 1024, 136); for (let n = 0, x = x0 + 16; x < x0 + 980; n++) { const L = 3 + (r() * 5 | 0), f = c[r() * 6 | 0], o = c[r() * 7 | 0], h = 64 + r() * 52, y = 1012 - h; g.lineJoin = g.lineCap = 'round'; for (let i = 0; i < L && x < x0 + 980; i++) { const w = 30 + r() * 34, k = r() * 4 | 0; g.beginPath(); if (k === 0) { g.moveTo(x + w, y + 8); g.quadraticCurveTo(x - 6, y - 4, x + 6, y + h * .5); g.quadraticCurveTo(x, y + h, x + w, y + h - 8); } else if (k === 1) { g.moveTo(x + 6, y + h - 8); g.lineTo(x + w / 2, y + 6); g.lineTo(x + w - 2, y + h - 8); } else if (k === 2) g.ellipse(x + w / 2, y + h / 2, w / 2 - 4, h / 2 - 10, 0, 0, 7); else { g.moveTo(x + 8, y + 6); g.lineTo(x + 6, y + h - 8); g.lineTo(x + w, y + h - 12); } g.strokeStyle = o; g.lineWidth = 26; g.stroke(); g.strokeStyle = f; g.lineWidth = 17; g.stroke(); x += w + 6; } x += 20 + r() * 90; } g.restore(); } };
export function* santaEugenia(e: Env): Generator<void, void> {
  const w = east(e, { name: 'Santa Eugenia', lines: ['C2', 'C7'], extra: murals, memorial: ['11 M', 'En memoria de las', 'víctimas del 11 de', 'marzo de 2004'], way: 'Andenes 1, 2 y 3' }), { b, tf, q } = e, { span, rbox, sign, G, plant } = w, H = .68;
  yield;
  const RUST = rgb(0x4b5053), CREAM = rgb(0xf0efeb), BR = rgb(0xe2d2b4), mid = platAt(e, 5), side = platAt(e, -9, -60);
  floor(e, { kerb: '#c4c1b8', stud: ['#d8c9a2', .4], line: ['#dcc54a', .85], pave: [146, 146, 146], size: [.4, .2], all: true });
  // clear vaults along the island; flat ceiling at the house
  yield;
  roof(e, mid, [-120, -1], { prof: [[0, 4.25], [.25, 4.42], [.5, 4.48], [.75, 4.42], [1, 4.25]], th: .05, post: 'square', t: [.5], pitch: 8.5, paint: RUST, edge: RUST, edgeH: .1, top: 'glass', topCol: rgb(0xc9cfd0), botCol: CREAM, light: 'dash', rib: .16, ribs: 3, wave: [8.5, .85] });
  yield;
  roof(e, side, [-96, -41], { prof: [[0, 4.6], [1, 4.45]], th: .4, post: 'square', t: [.52], pitch: 7.9, paint: RUST, edge: CREAM, topCol: rgb(0xc3c4c1), bot: 'panel', botCol: rgb(0xe9e6de), light: 'dash', rib: 0, depth: 5.6 });
  yield;
  const back = (a: number) => (side ? tf.s > 0 ? tf.d(side.L(tf.a(a))) : tf.d(side.R(tf.a(a))) : -13);
  yield;
  yield* b.sp.rigidly(tf.a(-79), function* () {
    // ---- station house of pale stone slabs with a flat white cornice, dark doors on both sides
    const f = Math.min(back(-92), back(-79), back(-66)) - .12, r = f - 16.4; w.solid([-93, -65], [r, f + .4]);
    yield;
    w.hall({ a: [-93, -65], d: [r, f], y: H, h: 3.3, low: -1.6, sides: { N: 'wall', S: 'wall', E: 'wall', W: 'wall' }, mat: 'panel', col: BR, us: .42, frame: P.dark, roof: CREAM, cap: rgb(0xb5b4ae), th: 1.15, over: [.5, .2, .4, .4], seed: 6, doors: [{ dir: 'S', at: -82, w: 3 }, { dir: 'S', at: -75, w: 3 }, { dir: 'N', at: -86, w: 2.2 }, { dir: 'N', at: -81.6, w: 2.2 }, { dir: 'N', at: -77.2, w: 2.2 }], plant: false, bay: 2.1 });
    yield;
    for (const [a, W, h] of [[-72.6, 2.2, 2.3], [-68, 3.4, 1.7]] as const) { w.face('corr', 'N', r - .06, H + 2.4 - h / 2, a, W, h, { col: rgb(0x26292b), uv: [0, 0, h, W] }); rbox('paint', r - .05, H + 2.4, a, .1, .1, W + .2, P.dark, .01); }
    yield;
    for (const [d, s] of [[f - 4, 'W'], [f - 12, 'W'], [f - 4, 'E'], [f - 12, 'E']] as const) { const a = s === 'W' ? -93.03 : -64.97; w.face('win', s, d, H + 1.8, a, 2.2, 1.5, { col: rgb(0x202629) }); for (const x of [-1.1, 0, 1.1]) rbox('paint', d + x, H + 1.05, a, .08, 1.5, .1, P.dark, .01); rbox('conc', d, H + .96, a, 2.5, .1, .24, P.pale, .01); } sign(['E', f - 8, H + 3.85, -64.56, 6, .53], V.name, .6); sign(['W', f - 8, H + 3.85, -93.44, 6, .53], V.name, .6);
    yield;
    sign(['N', r - .56, H + 3.88, -83, 8.4, .74], V.name, .9);
    // street side: paved court one flight above the door, seats, motorcycles, bus stop
    yield;
    const g = Math.max(H, G(r - 6, -79)); w.sheet('wsl', [-97, -60], [r - 10, r - .1], rgb(0xcbbfa9), .55, { f: (d, a) => (Math.abs(a + 79) < 4.6 && d > r - 4.6 ? H + .02 : Math.max(H + .02, G(d, a) + .13)), step: 1.6, hole: false }); w.cut([-96, -61], [r - 9, r - .1]); w.steps(r - 4.4, r - 6, [-83.4, -74.6], H, g + .1, CREAM); for (const a of [-83.3, -74.7]) w.rail([[r - 4.4, H, a], [r - 6, g + .1, a]], .95, [.95], 2, RUST);
    yield;
    w.totem(r - 8.6, -72); w.board(r - 5, -70, 'N', V.map); w.bench(r - 5, -90, -1); w.bench(r - 5, -66, -1); w.bin(r - 6, -86.5); for (const a of [-94.5, -86, -62.5]) w.tree(r - 7.6, a, .9); w.lamp(r - 8.6, -80, undefined, 5.2); w.racks(r - 3, -70.5, 5);
    yield;
    if (q) for (let i = 0; i < 5; i++) { const d = r - 9, a = -91.5 + i * 1.15, y = G(d, a) + .08; for (const z of [-.62, .62]) w.add('paint', w.wheel, d + z, y + .31, a, { col: P.dark, sc: [.95, .95, 2.4] }); rbox('paint', d, y + .32, a, .95, .34, .26, [rgb(0x2a3f66), P.dark, P.red, rgb(0x5a5f62), rgb(0x2a3f66)][i], .08); rbox('paint', d - .2, y + .68, a, .62, .1, .28, P.dark, .04); w.beam('paint', [d + .5, y + .34, a], [d + .3, y + 1.02, a], .06, .06, P.steel); rbox('paint', d + .28, y + 1, a, .05, .05, .66, P.dark, .015); }
    yield;
    w.folk(r - 7, G(r - 7, -76) + .09, -76, 1.2); w.folk(r - 8, G(r - 8, -66) + .09, -66, 0, [r - 8, -92]);
  });
  // ---- beside the platform: stone for the dead of 2004 in a small garden, stair tower of the shops
  yield;
  yield* b.sp.rigidly(tf.a(-52), function* () {
    const d = back(-54) - 2.6, a = -57, y = Math.max(H, G(d, a)); w.solid([-63, -51], [d - 2.4, back(-54) + .3]); w.sheet('wsl', [-63, -51], [d - 2.6, back(-52)], rgb(0xcbbfa9), .55, { f: () => y + .02 }); rbox('conc', d - .5, y, a, 2.2, .24, 5.4, P.pale, .03); rbox('stone', d - 1, y + .24, a, .5, 2.3, 2.7, rgb(0x55585a), .03); sign(['S', d - .73, y + 1.55, a, 2.1, 1.28], V.mem, .35); for (let i = 0; i < 8; i++) plant('bush', d + .1, y + .2, a - 2.1 + i * .6, i % 3 ? P.leaf : rgb(0xc98a92), .42); for (const x of [-61.6, -52.4]) plant('hedge', d - 1.4, y, x, P.leaf, [1, .9, .7]);
  });
  yield;
  b.sp.rigid(tf.a(-30), () => { const f = Math.min(back(-37), back(-30), back(-22)) - .5; w.bld({ a: [-37, -22.4], d: [f - 3, f], y0: 0, h: 7.4, floors: 2, wall: 'panel', tint: rgb(0x8d9498), base: rgb(0xb9b3a6), trim: rgb(0x6d7478), roof: 'flat', win: 'band' }); sign(['S', f + .06, 5.3, -29.7, 6, .46], V.name, .5); });
  // ---- along the curve: low wall and shrubs behind the side platform, fence and pines on the open side
  yield;
  for (let a = -20; a < 84; a += 5.2) { const d = back(Math.min(a, 82)) - .75, y = G(d, a); span('conc', [d - .12, d + .12], [y - .5, Math.max(1.2, y + .5)], [a, a + 5.24], P.conc, { us: .3 }); span('conc', [d - .18, d + .18], [Math.max(1.2, y + .5), Math.max(1.2, y + .5) + .1], [a, a + 5.24], P.pale); if (q) plant('bush', d - 1.1, G(d - 1.1, a), a + 2, a % 3 > 1 ? P.leaf : P.olive, [1, 1.05, 2]); }
  yield;
  for (let a = -126, i = 0; a < 120; a += 14.2, i++) { const at = (z: number): [number, number] => [20.4, z], y0 = Math.min(G(...at(a)), G(...at(a + 14.2))) - .4, y1 = Math.max(G(...at(a)), G(...at(a + 14.2))) + 1.9; span('conc', [20.4, 20.62], [y0, y1], [a, a + 14.24], P.conc, { us: .3 }); if (i % 3 !== 2) sign(['N', 20.385, y1 - .95, a + 7.1, 13.2, 1.75], MURAL[i % 2], 0); }
  if (q) for (let a = -126; a < 126; a += 3.7) { const k = Math.abs(Math.round(a * 1.9)) % 7; if (k < 5) plant('bush', 21.6 + k * .4, G(21.6 + k * .4, a), a, k > 2 ? P.olive : P.leaf, [1.2, .7 + k * .14, 1.7]); if (k === 3) plant('tree', 25 + (Math.round(a) & 3), G(26, a), a + 1, P.leaf, .85 + (Math.round(a) & 1) * .1); }
}
