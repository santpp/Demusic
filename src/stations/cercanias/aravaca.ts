import { type P3, type RGB, type UV, rgb, rng } from './geo';
import { K, setFine } from './kit';
import { layout } from './platforms';
import type { Env } from './furnish';
import { coneT, lampT, rodT, west, westMats } from './west';
import { adifLogo, emblem, pill } from '../../world/screens';
import { FORE, golondrina, mlLevel, mlMid } from '../../world/pozuelo';

/*
 * Aravaca, after street photographs (2014 to 2025) and the open map. Two side platforms run over Calle de la Golondrina. South: a hall
 * with a slate-clad roof whose east end is the glazed entrance tower down at the street, a car park and the light-rail stop of ML2.
 * North: a long low building above a grass bank and a small pavilion at the corner. Reference frame: C-7 towards Madrid.
 * No photograph shows the platforms; their furniture is estimated from what can be seen from the street.
 */
const A2 = 2048, B2 = 1024, r2 = (x: number, y: number, w: number, h: number): UV => [(x + 1) / A2, (y + 1) / B2, (x + w - 1) / A2, (y + h - 1) / B2];
const GLYPH = 'ESTACIONDRV', cell = (i: number) => r2(i * 128, 240, 128, 160);
const V = { band: r2(0, 0, 1500, 88), pills: r2(1510, 0, 180, 88), red: r2(0, 100, 1000, 120), wide: r2(1010, 100, 1000, 120), ml: r2(1408, 240, 220, 160), two: r2(1628, 240, 130, 160), dia: r2(1758, 240, 280, 160), ring: r2(0, 420, 256, 256), park: r2(260, 420, 128, 128), map: r2(400, 420, 190, 256), shot: r2(600, 420, 256, 150), cafe: r2(860, 420, 420, 80), graf: r2(1300, 420, 520, 150), stop: r2(260, 556, 120, 120), pap: r2(600, 580, 256, 96), stair: r2(870, 510, 400, 60) };
const lozenge = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, bg: string | null, fg: string) => { g.beginPath(); g.moveTo(x - w, y); g.lineTo(x, y - h); g.lineTo(x + w, y); g.lineTo(x, y + h); g.closePath(); if (bg) { g.fillStyle = bg; g.fill(); } else { g.strokeStyle = fg; g.lineWidth = 6; g.stroke(); } g.strokeStyle = fg; g.lineWidth = h * .16; g.lineJoin = 'round'; const u = w * .13, k = h * .3; g.beginPath(); g.moveTo(x - u * 3.4, y + k); g.lineTo(x - u * 3.4, y - k); g.lineTo(x - u * .2, y - k); g.lineTo(x - u * .2, y + k); g.moveTo(x - u * 1.8, y - k); g.lineTo(x - u * 1.8, y + k); g.moveTo(x + u * 1.3, y - k); g.lineTo(x + u * 1.3, y + k); g.lineTo(x + u * 3.6, y + k); g.stroke(); };
/** Second disc beside the emblem: a train seen from the front. */
const trainDisc = (g: CanvasRenderingContext2D, x: number, y: number, r: number, bg: string, fg: string) => { g.fillStyle = bg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = fg; g.beginPath(); g.roundRect(x - r * .4, y - r * .6, r * .8, r * .95, r * .16); g.fill(); g.fillStyle = bg; g.fillRect(x - r * .28, y - r * .42, r * .56, r * .3); g.beginPath(); g.arc(x - r * .2, y + r * .16, r * .08, 0, 7); g.arc(x + r * .2, y + r * .16, r * .08, 0, 7); g.fill(); g.strokeStyle = fg; g.lineWidth = r * .1; g.beginPath(); g.moveTo(x - r * .2, y + r * .38); g.lineTo(x - r * .4, y + r * .66); g.moveTo(x + r * .2, y + r * .38); g.lineTo(x + r * .4, y + r * .66); g.stroke(); };
function atlas(g: CanvasRenderingContext2D) {
  const RED = '#d5202c'; g.fillStyle = '#b8bcbc'; g.fillRect(0, 0, A2, B2); g.textBaseline = 'middle';
  g.fillStyle = '#dcdddd'; g.fillRect(0, 0, 1500, 88); g.fillStyle = '#20242a'; g.font = '700 50px Arial, sans-serif'; g.textAlign = 'right'; g.fillText('Aravaca', 800, 46); trainDisc(g, 836, 44, 21, RED, '#ffffff'); emblem(g, 884, 44, 21, RED, '#ffffff');
  g.fillStyle = '#c9cbc9'; g.fillRect(1510, 0, 180, 88); pill(g, 'C7', 1524, 22, 40); pill(g, 'C10', 1606, 22, 40);
  g.fillStyle = '#d8232a'; g.fillRect(0, 100, 1000, 120); g.fillRect(1010, 100, 1000, 120); g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = '700 78px Arial, sans-serif'; emblem(g, 90, 160, 40, '#ffffff', '#d8232a'); g.fillText('Aravaca', 380, 164); g.fillText('Aravaca', 1420, 164); emblem(g, 1360, 160, 34, '#ffffff', '#d8232a');
  g.fillStyle = '#eff0f0'; g.fillRect(0, 236, 1758, 168); g.textAlign = 'center'; g.fillStyle = '#d3202c'; [...GLYPH].forEach((c, i) => { g.save(); g.translate(i * 128 + 64, 326); g.scale(.72, 1); g.font = '900 150px Arial, sans-serif'; g.fillText(c, 0, 0); g.restore(); g.fillStyle = '#eff0f0'; if ('ACDORS'.includes(c)) g.fillRect(i * 128 + 58, 250, 10, 34); g.fillStyle = '#d3202c'; }); lozenge(g, 1518, 322, 96, 62, '#d3202c', '#ffffff');
  g.strokeStyle = '#5a4aa8'; g.lineWidth = 7; g.strokeRect(1652, 278, 82, 88); g.fillStyle = '#5a4aa8'; g.font = '700 76px Arial, sans-serif'; g.fillText('2', 1693, 326); g.fillStyle = '#c01826'; g.fillRect(1758, 236, 290, 168); lozenge(g, 1898, 320, 122, 70, null, '#ffffff');
  g.fillStyle = '#d8301f'; g.fillRect(0, 420, 256, 256); emblem(g, 128, 128 + 420, 92, '#ffffff', '#d8301f');
  g.fillStyle = '#2459a8'; g.fillRect(260, 420, 128, 128); g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(267, 427, 114, 114); g.fillStyle = '#fff'; g.font = '700 96px Arial, sans-serif'; g.fillText('P', 324, 488); g.fillStyle = '#c8202c'; g.beginPath(); g.arc(320, 616, 56, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(284, 606, 72, 20);
  const r = rng(8); g.fillStyle = '#eceae2'; g.fillRect(400, 420, 190, 256); g.fillStyle = '#d6dccb'; g.fillRect(410, 432, 112, 230); for (let i = 0; i < 26; i++) { g.strokeStyle = ['#b04038', '#8a9a80', '#9a8f7a', '#5a78a8'][i % 4]; g.lineWidth = 1.5 + r() * 2; g.beginPath(); g.moveTo(410 + r() * 112, 432 + r() * 230); g.lineTo(410 + r() * 112, 432 + r() * 230); g.stroke(); } for (let i = 0; i < 6; i++) { g.fillStyle = ['#7a4aa0', '#c83a5a', '#3a6ab0'][i % 3]; g.fillRect(528, 434 + i * 38, 54, 30); }
  { const q = g.createLinearGradient(600, 420, 856, 570); q.addColorStop(0, '#2a3a52'); q.addColorStop(.5, '#a8785a'); q.addColorStop(1, '#3a7a86'); g.fillStyle = q; g.fillRect(600, 420, 256, 150); g.fillStyle = 'rgba(255,255,255,.18)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(620 + r() * 220, 430 + r() * 130, 8 + r() * 30, 0, 7); g.fill(); } }
  g.fillStyle = '#2a1d16'; g.fillRect(860, 420, 420, 80); g.fillStyle = '#d88a3a'; g.font = 'italic 700 50px Georgia, serif'; g.fillText('San Agust\u00edn', 1070, 462, 390);
  g.fillStyle = '#9c988e'; g.fillRect(1300, 420, 520, 150); g.lineCap = 'round'; for (let i = 0; i < 9; i++) { g.strokeStyle = ['#d8d4c8', '#5a78b0', '#3a3a40'][i % 3]; g.lineWidth = 5 + r() * 9; g.beginPath(); const x = 1330 + i * 52; g.moveTo(x, 500); g.bezierCurveTo(x + r() * 60, 430, x - 20 + r() * 40, 560, x + 60, 470 + r() * 50); g.stroke(); }
  g.fillStyle = '#e8e6de'; g.fillRect(600, 580, 256, 96); g.fillStyle = '#666'; for (let y = 592; y < 666; y += 10) g.fillRect(612, y, 60 + r() * 160, 4); g.fillStyle = '#3f4448'; g.fillRect(870, 510, 400, 60); g.fillStyle = '#4c9a68'; adifLogo(g, 900, 516, 46, '#5ab07a');
}
const GREY = rgb(0x8f979b), FRAME = rgb(0xb9bfbf), ZINC = rgb(0x93a19c), SLATE = rgb(0x3a4046), ORANGE: RGB = [1, .41, .17], PALE = rgb(0xc9c1b0), BEIGE = rgb(0xd6ccb6), WHITE = rgb(0xe9e9e4), MLRED = rgb(0xa01322), TOTEM = rgb(0xc63423), DARK = rgb(0x2b3034), GLASS = rgb(0x1a2126), LEAF = rgb(0x6d8a45), OLIVE = rgb(0x8a8c4e), REDL = rgb(0xb0543c), HEDGE = rgb(0x5d7a3a), TAR = rgb(0x6c6b69), PAVE = rgb(0xbdbab2), LAWN: RGB = [1, 1, 1];
const H = .68, P0 = -4.4, N0 = -4.75, W0 = 60; /* square south, square north, west abutment */
/** Centre line of the street, metres along the line. */
const mid = (d: number) => 73 - Math.max(0, d) * .033, E0 = (d: number) => mid(d) + 7.6;

export function* aravaca(e: Env): Generator<void, void> {
  const { b, tf, q } = e, F = q > 1, r = rng(77); e.own = westMats(F, atlas); setFine(b, true);
  yield;
  const w = west(e), { quad, beam, pipe, box, rbox, span, sw, add, face, wall, land, G, cut, car, plant, hedge, rail, sign, folk, T } = w, st = golondrina;
  // one long platform on either side: the map leaves out the piece above the street
  yield;
  const R = (d: [number, number]) => { const a = tf.ra([-55, 182]), x = tf.rd(d); return [a[0], a[1], x[0], x[1]] as [number, number, number, number]; }; e.plats.splice(0, e.plats.length, ...layout([R([1.79, 7.6]), R([-9.2, -4.8])], e.tr, H, a => b.sp.bend(a)));
  yield;
  const near = e.ground, over = (a: number) => a > 56 && a < 84; e.ground = (d, a) => { const z = tf.s > 0 ? a - tf.a(0) : tf.a(0) - a; return over(z) && Math.abs(tf.s > 0 ? d - tf.d(0) : tf.d(0) - d) < 11 ? -.95 : near(d, a); };
  yield;
  for (const p of e.plats) p.openL = p.openR = false; const PS = e.plats.find(p => p.mid(tf.a(0)) * tf.s > tf.s * tf.d(0))!, PN = e.plats.find(p => p !== PS)!;

  // ---- bridge: slab with a rounded edge, white brick-patterned parapet to the south, concrete to the north
  yield;
  const BR: [number, number] = [W0 - .6, 81.2];
  yield;
  sw('conc', () => [[8.3, -.42], [8.3, -.6], [8.05, -.8], [7.3, -1.02], [6.2, -1.15], [-7.8, -1.15], [-8.9, -1.02], [-9.6, -.8], [-9.8, -.6], [-9.8, -.42]], BR[0], BR[1], { col: rgb(0xb3aa98), smooth: true, vs: .25 });
  yield;
  sw('paint', () => [[-4.9, -.6], [2, -.6]], BR[0], BR[1], { col: rgb(0x8c857a) });
  yield;
  sw('wwb', () => [[8.3, H + .02], [8.3, -.42]], 45, 92, { vs: .5, wall: true }); sw('paint', () => [[7.5, H + .02], [7.5, H + .1], [8.34, H + .1], [8.34, H + .02]], 45, 92, { col: WHITE });
  yield;
  sw('conc', () => [[-9.8, -.42], [-9.8, H + .02]], 56, 92, { col: rgb(0xb8a68c), vs: .5, wall: true }); sw('paint', () => [[-9.84, H + .02], [-9.84, H + .1], [-9, H + .1], [-9, H + .02]], 56, 92, { col: PALE });
  yield;
  for (const a of BR) { quadBeam(a, 8.3); quadBeam(a, -9.8); } function quadBeam(a: number, d: number) { box('conc', d + (d > 0 ? -.5 : .5), -1.15, a, 1, 1.8, .5, PALE, { us: .3 }); }
  yield;
  sw('wbl', () => [[-2.9, -.19], [-.7, -.19]], -130, 186, { col: [.62, .54, .46], vs: .62 }); // stone between the two tracks
  // railing with ten wires' height of tubes, posts leaning in at the top
  yield;
  for (const [d, runs] of [[7.9, [[-55, -2.2], [57.5, 182]]], [-9.5, [[-55, -.5], [57, 182]]]] as const) for (const [x0, x1] of runs) { const f = d > 0 ? -1 : 1; for (let i = 0; i < (q ? 10 : 4); i++) { const y = H + .2 + i * (q ? .165 : .42), l = i > 7 ? (i - 7) * .1 * f : 0; b.tube('paint', () => tf.d(d + l), y, ...tf.ra([x0, x1]), .018, { col: GREY, seg: 6 }); } for (let a: number = x0; a <= x1 + .01; a += (x1 - x0) / Math.round((x1 - x0) / 2.6)) pipe([[d, H, a], [d, H + 1.36, a], [d + f * .26, H + 1.78, a]], .034, GREY, 8); }
  // ---- platform canopies: flat beige sheet on paired white posts with a strut; the north one has a dark red edge
  yield;
  for (const [p, f] of [[PS, 1], [PN, -1]] as const) { const D = (t: number) => (f > 0 ? 2.5 + t : -5.5 - t), tint = f > 0 ? BEIGE : rgb(0xc9c4b8), a0 = 2, a1 = 118; {
    const hi = 4.5, lo = 4.3, W = f > 0 ? 5.2 : 3.6; sw('corr', () => f > 0 ? [[D(0), hi], [D(W), lo]] : [[D(W), lo], [D(0), hi]], a0, a1, { col: tint, vs: 1 }); sw('slat', () => f > 0 ? [[D(W), lo - .16], [D(0), hi - .16]] : [[D(0), hi - .16], [D(W), lo - .16]], a0, a1, { col: tint, vs: .7 });
    for (const [t, y] of [[0, hi], [W, lo]] as const) { const c = f > 0 ? tint : rgb(0x7c2430), k = t ? .3 : .26, dx = (t ? 1 : -1) * f; const P: [number, number][] = [[D(t) + dx * .04, y + .05], [D(t) + dx * .04, y - k]]; sw('paint', () => (dx > 0 ? P : [...P].reverse()), a0, a1, { col: c }); sw('paint', () => (dx > 0 ? [[D(t) - .03, y - k], [D(t) - .03, y - .1]] : [[D(t) + .03, y - .1], [D(t) + .03, y - k]]), a0, a1, { col: c }); }
    if (f < 0 && q) sw('paint', () => [[-8.62, 2.7], [-8.62, 3.5]], 58, a1, { col: rgb(0x7c2430) }), sw('paint', () => [[-8.58, 3.5], [-8.58, 2.7]], 58, a1, { col: rgb(0x8a2a36) });
    for (let a = a0 + 3; a < a1; a += 6.5) { const d = D(W - (f > 0 ? 1.5 : .85)); for (const z of [-.16, .16]) rbox('paint', d, H, a + z, .16, 3.52, .1, WHITE, .02); beam('paint', [D(.25), hi - .3, a], [D(W - .1), lo - .26, a], .14, .2, tint); beam('paint', [d, 3.35, a], [d - f * 1.35, hi - .38, a], .1, .1, tint); const A = tf.a(a), X = tf.d(d); p.busy.push({ a0: A - .4, a1: A + .4, d0: X - .3, d1: X + .3 }); box('paint', D(W * .45), hi - .3, a + 3.2, .16, .07, 1.5, [1, 1, .97], { lit: 2.6 }); }
    for (const a of [a0, a1]) beam('paint', [D(0), hi - .06, a], [D(W), lo - .06, a], .06, .24, tint); const A = tf.ra([a0, a1]); e.covers.push({ p, a0: A[0] + 1, a1: A[1] - 1, y: 4.05 }); } }

  yield;
  yield* b.sp.rigidly(tf.a(0), function* () {
    // ---- ground of the street and the squares
    cut([W0 - 2.6, 92], [-31, 36]); cut([48, W0 - 2.6], [27.6, 36]); cut([47, W0 - 2.6], [-31, -20.4]); cut([W0 - 2.7, W0 + 1], [-20.4, 27.6]);
    yield;
    const row = (m: string, u0: number, u1: number, y0: (d: number) => number, y1: (d: number) => number, col: RGB, k: number, d0 = -31.5, d1 = 36.5, abs = false) => { const n = Math.ceil((d1 - d0) / 3.4); for (let i = 0; i < n; i++) { const A = d0 + (d1 - d0) * i / n, B = d0 + (d1 - d0) * (i + 1) / n, x = (d: number, u: number) => (abs && u < -7 ? u + mid(0) : mid(d) + u); quad(m, [A, y0(A), x(A, u0)], [B, y0(B), x(B, u0)], [B, y1(B), x(B, u1)], [A, y1(A), x(A, u1)], { col, uv: [A * k, -x(A, u1) * k, B * k, -x(A, u0) * k] }); } };
    yield;
    const kerb = (d: number) => st(d) + .14, flat = (d: number) => st(d) + .012;
    yield;
    row('wtar', -5.2, 5.2, flat, flat, TAR, .17); row('wsl', 5.2, 7.7, kerb, kerb, PAVE, .8); row('paint', 5.15, 5.2, flat, kerb, rgb(0xa9a69e), 1); row('conc', -5.45, -5.2, kerb, d => st(d) + .02, rgb(0xb4b1a9), .5);
    yield;
    for (const u of [-.13, .13]) row('wmk', u - .055, u + .055, d => st(d) + .02, d => st(d) + .02, WHITE, 1); for (let d = -20; d < 36; d += 5.6) { const u = -3.1; quad('wmk', [d, flat(d), mid(d) + u - .05], [d + 2, flat(d + 2), mid(d) + u - .05], [d + 2, flat(d + 2), mid(d) + u + .05], [d, flat(d), mid(d) + u + .05], { col: WHITE }); }
    // west side: low dry-stone courses, a planted strip and the raised footway that joins both squares
    yield;
    const sq = (d: number) => (d > 8 ? P0 : d < -11 ? N0 : N0 + (P0 - N0) * (d + 11) / 19), PLT = rgb(0xb09a78);
    yield;
    land('wsl', W0 - 2.9, 62.6, -11.5, 36.6, sq, PAVE, .8); land('wgr', 62.6, 65.6, -9.5, 36.6, (d, a) => sq(d) - (a - 62.6) * .06, PLT, .3, 1.6); face('conc', 'W', 13, P0 - .1, 62.6, 47, .2, { col: PALE });
    yield;
    const front = (d: number) => mid(d) - 6.9; { const n = q ? 40 : 14; for (let i = 0; i < n; i++) { const d0 = -9.5 + 46 * i / n, d1 = -9.5 + 46 * (i + 1) / n, x = (d: number) => front(d); quad('wgr', [d0, sq(d0) - .18, 65.6], [d1, sq(d1) - .18, 65.6], [d1, kerb(d1) + .82 * Math.min(1, (sq(d1) - kerb(d1)) / .75), x(d1)], [d0, kerb(d0) + .82 * Math.min(1, (sq(d0) - kerb(d0)) / .75), x(d0)], { col: PLT, uv: [d0 * .3, -18, d1 * .3, -17.4] }); quad('wsl', [d0, kerb(d0), x(d0) - .05], [d1, kerb(d1), x(d1) - .05], [d1, kerb(d1), mid(d1) - 5.45], [d0, kerb(d0), mid(d0) - 5.45], { col: PAVE, uv: [d0 * .42, 0, d1 * .42, .62] }); } }
    yield;
    if (q) for (let c = 0; c < 4; c++) for (let d = -9.4 + (c % 2) * .3; d < 36; d += .62) { const y = kerb(d); if (y + c * .21 + .15 > sq(d) + .05) continue; rbox('wbk', d + .28, y + c * .21, front(d) + .22 - c * .16, .53, .19, .34, r() < .5 ? rgb(0xd8cfbd) : rgb(0xc4b8a2), .03); }
    // north square: level with the kerb, reddish strip along the street
    yield;
    land('wsl', W0 - 2.9, 67.6, -31.6, -11.5, (d, a) => N0 + (kerb(d) - N0) * Math.max(0, (a - 62) / 5.6), rgb(0xa9a6a0), .42); quad('wsl', [-31.6, kerb(-31.6) + .006, 64.9], [-12, kerb(-12) + .02, 64.9], [-12, kerb(-12) + .012, 67.5], [-31.6, kerb(-31.6) + .006, 67.5], { col: rgb(0xb58a7e), uv: [0, 0, 9, 1.2] });
    yield;
    { const d0 = -16.6, d1 = -10; for (let c = 0; c < 3; c++) { const y = N0 - .35 + c * .22, k = c * .18; for (const [A, B] of [[[d0 + k, 63.6 + k], [d0 + k, 67.3 - k]], [[d1, 67.3 - k], [d0 + k, 67.3 - k]], [[d1, 63.6 + k], [d0 + k, 63.6 + k]]] as [number, number][][]) { const L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.max(2, Math.round(L / .62)); for (let i = 0; i < n; i++) { const t = (i + .5) / n; rbox('wbk', A[0] + (B[0] - A[0]) * t, y, A[1] + (B[1] - A[1]) * t, A[0] === B[0] ? .34 : L / n - .04, .24, A[0] === B[0] ? L / n - .04 : .34, rgb(0xc9bda6), .03); } } } land('wgr', 63.8, 67.1, -16.4, -9.8, () => N0 + .28, PLT, .3, 1.6); }
    // east side: retaining wall, then a bank up to the ground behind
    yield;
    const lip = (d: number) => (d < -11 ? st(d) + .15 + Math.max(0, d + 17) * .4 : d < 10 ? -.7 : st(d) + 2.6), D: number[] = [-31.6, -24, -17, -11.01, -11, 9.99, 10, 18, 27, 36.6];
    yield;
    for (let i = 0; i + 1 < D.length; i++) { const x = D[i], z = D[i + 1]; if (z - x < .1) continue; wall('conc', [x, E0(x)], [z, E0(z)], [st(x), st(z)], [lip(x), lip(z - .001)], PALE, .3); if (x >= 10) for (let k = 0; k < 2; k++) span('conc', [x, z], [lip(x) - .02, lip(x) + .1], [E0(x) - .06, E0(x) + .3], PALE); const n = 4; for (let k = 0; k < n; k++) { const Y = (d: number, u: number) => { const a = E0(d) + (92.8 - E0(d)) * u, g = Math.abs(d + .5) < 11 ? -.75 : G(d, 92.8) + .04; return [d, lip(Math.min(d, z - .001)) + (g - lip(Math.min(d, z - .001))) * (u * u * (3 - 2 * u)), a] as P3; }; quad('wgr', Y(x, k / n), Y(z, k / n), Y(z, (k + 1) / n), Y(x, (k + 1) / n), { col: LAWN, uv: [x * .25, k, z * .25, k + .8] }); } }
    yield;
    wall('conc', [10, E0(10)], [10, 92], [-5.4, -3.1], [-.6, -.6], PALE, .3); wall('conc', [-11, 92], [-11, E0(0)], [-5.4, -5.4], [-.6, -.6], PALE, .3);
    // abutment with its lamps, stone walls at both ends, columns in the planted strip
    yield;
    wall('conc', [8.3, W0], [-9.8, W0], -5.5, -1.05, rgb(0xd0cabd), .3); for (const d of [-7, -3.4, .2, 3.8, 7]) { rbox('paint', d, -1.75, W0 + .1, .26, .24, .18, DARK, .02); box('paint', d, -1.78, W0 + .12, .2, .03, .13, [1, .93, .78], { lit: 3 }); } sign(['E', -9.1, -2.2, W0 + .03, 1.2, .5], V.pap, .3);
    yield;
    for (const [d, c] of [[6.6, 0x3c2320], [2.2, 0x3c2320], [-2.4, 0x6a6054], [-6.8, 0x6a6054]] as const) { add('conc', rodT, d, -5.6, 65.9, { sc: [.36, 4.5, .36], col: rgb(c) }); if (d > 1) sign(['E', d, -3.6, 66.27, .34, .9], V.pap, .1); rbox('conc', d, -1.62, 65.9, .9, .5, .8, PALE, .03); }
    yield;
    wall('wst', [8.3, W0], [8.3, 57], P0 - .3, H, [1, 1, 1], .42); wall('wst', [12.2, 57], [8.3, 57], P0 - .3, [H - .8, H + .5], [1, 1, 1], .42); for (const [x, z, y] of [[8.3, 9.6, H + .55], [9.6, 10.9, H + .1], [10.9, 12.2, H - .35]]) span('wst', [x, z], [-1, y], [56.6, 57.02], [1, 1, 1], { us: .42 });
    yield;
    span('wst', [8.3, 8.75], [P0 - .4, H + .55], [56.9, W0 + 3], [1, 1, 1], { us: .42 }); span('conc', [8.2, 8.85], [H + .55, H + .67], [56.9, W0 + 3], PALE);
    yield;
    wall('wst', [-9.8, W0], [-9.8, 55.6], N0 - .2, H, [.8, .8, .82], .42); wall('wst', [-9.8, 55.62], [-13, 55.62], N0, H, [.8, .8, .82], .42); span('conc', [-9.95, -9.6], [N0 - .1, -1.1], [W0, W0 + 1.7], WHITE, { us: .3 });
    // steps down from the platform between the hall and the wall
    yield;
    if (q) rail([[12.4, P0, 57.3], [12.4, P0, 59.5]], 1, [.3, .6, .95], 1.1, GREY);

    // ---- entrance tower
    yield;
    const X0 = 12.3, X1 = 22.6, XM = 17.45, g1 = -1.35, gT = 4.3, TA = 57;
    yield;
    span('paint', [X0, X1], [P0 - .5, P0 + .04], [40, TA + .25], rgb(0xa9a69e)); span('paint', [X0 + .1, X1 - .1], [gT - .1, gT + .1], [42, TA], DARK);
    yield;
    quad('room', [X1 - .3, P0 + .04, TA - .55], [X0 + .3, P0 + .04, TA - .55], [X0 + .3, gT, TA - .55], [X1 - .3, gT, TA - .55], { col: [.3, .62, .3], uv: [0, 8.6, 9.7, 0] }); // hall behind the glass
    yield;
    const E = (d0: number, d1: number, y0: number, y1: number, m = 'glass', col: RGB = GLASS, o = 0) => face(m, 'E', (d0 + d1) / 2, (y0 + y1) / 2, TA + o, d1 - d0, y1 - y0, { col });
    yield;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) { const x = X0 + .3 + i * 2.425, y = g1 + j * (gT - g1) / 6; E(x, x + 2.425, y, y + (gT - g1) / 6, 'win', rgb(0x20272d), -.06); }
    yield;
    for (let i = 0; i <= 4; i++) span('paint', [X0 + .3 + i * 2.425 - .05, X0 + .3 + i * 2.425 + .05], [g1, gT], [TA - .1, TA + .06], FRAME); for (let j = 0; j <= 6; j++) { const y = g1 + j * (gT - g1) / 6; span('paint', [X0 + .1, X1 - .1], [y - .045, y + .045], [TA - .08, TA + .05], FRAME); }
    yield;
    for (const x of [X0 + .16, X1 - .16]) span('paint', [x - .2, x + .2], [P0, gT], [TA - .35, TA + .12], rgb(0xa5a9a6)); span('paint', [XM - .42, XM + .42], [P0, g1 - .6], [TA - .3, TA + .1], rgb(0xb0b3b0)); span('paint', [X0, X1], [g1 - .62, g1], [TA - .3, TA + .16], rgb(0xd0d2d2)); sign(['E', XM, g1 - .31, TA + .17, 10.2, .6], V.band, .9); sign(['E', XM, g1 - .76, TA + .115, .52, .25], V.pills, .9);
    yield;
    for (const f of [-1, 1]) { const x0 = f < 0 ? X0 + .4 : XM + .45, x1 = f < 0 ? XM - .45 : X1 - .4, L = x1 - x0; span('paint', [x0, x1], [g1 - .82, g1 - .62], [TA - .2, TA], FRAME); for (const u of [0, .26, .74, 1]) span('paint', [x0 + L * u - .05, x0 + L * u + .05], [P0, g1 - .82], [TA - .16, TA - .04], FRAME); for (const [u, v] of [[0, .26], [.74, 1]]) { E(x0 + L * u, x0 + L * v, P0 + .1, g1 - .82, 'glass', rgb(0x3b484c), -.1); for (const y of [P0 + .06, P0 + 1.05]) span('paint', [x0 + L * u, x0 + L * v], [y, y + .07], [TA - .13, TA - .07], FRAME); } }
    yield;
    face('wsg', 'E', XM - .95, P0 + 1.55, TA + .0, .3, .3, { uv: V.stop }); // red disc on the pane
    yield;
    for (const x of [X0 + 1.9, X0 + 3]) { beam('paint', [x, P0 + .9, TA - .4], [x, 1, TA - 9], .06, .5, DARK); } for (let i = 0; i < 22; i++) box('paint', X0 + 2.45, P0 + i * .2, TA - .5 - i * .36, 1, .2, .4, i % 2 ? rgb(0x3a3f42) : rgb(0x565c60)); // escalator
    // glazed corner, then stone and panels on the long sides
    yield;
    for (const [dir, d] of [['S', X1], ['N', X0]] as const) { for (let i = 0; i < 2; i++) for (let j = 0; j < 6; j++) { const y = g1 + j * (gT - g1) / 6; face('win', dir, d, y + .47, TA - 1.1 - i * 1.9, 1.84, .89, { col: rgb(0x20272d) }); } span('paint', [d - .04, d + .04], [g1, gT], [TA - 2.1, TA - 2], FRAME); }
    yield;
    wall('wst', [X1 - .02, 33.3], [X1 - .02, TA - 3.9], P0 - .6, gT, rgb(0xd8d4cc), .42); wall('wst', [X1 - .01, TA - 3.9], [X1 - .01, TA - .4], P0 - .6, g1, rgb(0xd8d4cc), .42); wall('panel', [X0 + .02, TA - .4], [X0 + .02, 41], P0 - .6, gT, rgb(0xb9bcb8), .4);
    // roof: slate and zinc box, its east end leaning out over the door with an orange underside
    yield;
    const YA = 5.5, YB = 7.5, OA = TA + 4.7, d0 = 11.5, d1 = 23.3; wall('wzn', [d1, 3], [d1, TA], 3.55, YB, SLATE, .31); wall('wzn', [d0, TA], [d0, 3], 4.3, YB, SLATE, .31); wall('wzn', [d0, 3], [d1, 3], 3.55, YB, SLATE, .31); 
    yield;
    quad('wzn', [d1, gT, TA], [d1, YA, OA], [d1, YB, OA], [d1, YB, TA], { col: SLATE, uv: [0, 0, 1.5, 1] }); quad('wzn', [d0, YA, OA], [d0, gT, TA], [d0, YB, TA], [d0, YB, OA], { col: SLATE, uv: [0, 0, 1.5, 1] }); wall('wzn', [d1, OA], [d0, OA], YA, YB, ZINC, .31); quad('paint', [d0, YB, 3], [d1, YB, 3], [d1, YB, OA], [d0, YB, OA], { col: rgb(0x6c7473) });
    yield;
    { const n = 7, m = 3; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const P = (u: number, v: number): P3 => [d0 + (d1 - d0) * u, gT + (YA - gT) * v, TA + (OA - TA) * v], g = .003; quad('paint', P(i / n + g, (j + 1) / m - g), P((i + 1) / n - g, (j + 1) / m - g), P((i + 1) / n - g, j / m + g), P(i / n + g, j / m + g), { col: [ORANGE[0] * (.95 + r() * .1), ORANGE[1] * (.95 + r() * .1), ORANGE[2]] }); } quad('paint', [d0, YA + .01, OA], [d1, YA + .01, OA], [d1, gT + .01, TA], [d0, gT + .01, TA], { col: rgb(0x8c3a1e) }); for (const d of [XM - 3, XM, XM + 3]) { const v = .36, y = gT + (YA - gT) * v; add('paint', coneT, d, y - .07, TA + (OA - TA) * v, { sc: [.55, .12, .55], col: [1, .95, .85], lit: 1.6 }); } }
    yield;
    span('paint', [d0, d1], [gT - .02, gT + .06], [40, TA], rgb(0x5a2616)); quad('paint', [d0, 3.56, TA], [d1, 3.56, TA], [d1, 3.56, 3], [d0, 3.56, 3], { col: rgb(0x55595a) });

    // ---- hall on the car-park side
    yield;
    const f0 = FORE + .05, fy = 1.55, ft = 3.6, gl = 25.2; span('paint', [8.1, 27.1], [f0 - .5, f0], [12.5, 33.3], PAVE); span('paint', [8.1, 22.5], [f0 - .5, f0], [-1.9, 41], PAVE);
    yield;
    wall('panel', [27.15, 6], [27.15, 33.3], fy, ft, rgb(0xc3c8c8), .417); wall('panel', [27.15, 33.3], [22.6, 33.3], fy, ft, rgb(0xb7bcbc), .417); wall('panel', [15, 6], [27.15, 6], fy, ft, rgb(0xb7bcbc), .417); for (const y of [fy, fy + .68, ft - .06]) span('paint', [27.12, 27.2], [y, y + .06], [5.96, 33.34], rgb(0x9aa0a0));
    yield;
    quad('paint', [15, ft, 6], [27.2, ft, 6], [27.2, ft, 33.3], [15, ft, 33.3], { col: rgb(0x7d8382) }); quad('paint', [15, fy, 33.3], [27.15, fy, 33.3], [27.15, fy, 6], [15, fy, 6], { col: rgb(0x8f9493) });
    yield;
    const S = (m: string, a0: number, a1: number, y0: number, y1: number, d: number, col: RGB, o = 0) => face(m, 'S', d, (y0 + y1) / 2, (a0 + a1) / 2, a1 - a0, y1 - y0, m === 'room' ? { col: [.42, .6, .42], uv: [a0 + 90, 3.3, a1 + 90, o] } : { col });
    yield;
    for (let a = 12.5; a < 33.2; a += 2.6) { const z = Math.min(33.3, a + 2.6); S('room', a, z, f0 + .05, fy, gl - .12, GLASS); S('glass', a, z, f0 + .05, fy, gl, rgb(0x34424a)); span('paint', [gl - .05, gl + .08], [f0, fy], [a - .05, a + .05], FRAME); } span('paint', [gl - .05, gl + .1], [fy - .5, fy - .4], [12.5, 23], FRAME); span('paint', [gl - .05, gl + .06], [f0, f0 + .12], [12.5, 33.3], FRAME);
    yield;
    for (const a of [15.1, 16.4, 17.7, 19, 20.3]) span('paint', [gl + .06, gl + .14], [f0, fy - .5], [a - .04, a + .04], FRAME); sign(['S', 27.28, fy + .62, 17.6, 9.6, 1.12], V.red, .95, TOTEM, .16);
    yield;
    S('room', 6.1, 12.5, f0 + .05, fy, 22.42, GLASS); S('glass', 6.1, 12.5, f0 + .05, fy, 22.5, rgb(0x34424a)); for (let a = 6.1; a < 12.6; a += 1.6) span('paint', [22.45, 22.58], [f0, fy], [a - .04, a + .04], FRAME); wall('wst', [27.1, 12.5], [22.5, 12.5], f0, fy, [1, 1, 1], .42); sign(['S', 22.66, fy - .32, 9.3, 3.4, .6], V.cafe, .8, DARK);
    yield;
    for (const a of [7.2, 12.2, 18.1, 24.4, 30.7]) add('paint', rodT, 26.5, f0, a, { sc: [.19, fy - f0, .19], col: rgb(0xb4b8b8) }); add('paint', K.bin, 26.1, f0, 23.4, { col: GREY });
    yield;
    wall('wst', [22.62, 33.3], [22.62, 41], f0 - .3, 3.6, [1, 1, 1], .42); wall('wst', [25.2, 33.3], [22.6, 33.3], f0 - .3, fy, [1, 1, 1], .42); wall('panel', [15.1, 6.1], [22.4, 6.1], f0 - .3, 3.6, rgb(0xb7bcbc), .417); wall('panel', [8.1, -1.8], [15.1, -1.8], f0 - .4, 4.3, rgb(0xc3c8c8), .417); wall('panel', [15.1, -1.8], [15.1, 6.1], f0 - .3, 4.3, rgb(0xc3c8c8), .417);
    yield;
    S('room', -.6, 5.2, f0 + .1, 1.2, 15.13, GLASS); S('glass', -.6, 5.2, f0 + .1, 1.2, 15.2, rgb(0x34424a)); quad('paint', [8, 4.3, -1.9], [15.2, 4.3, -1.9], [15.2, 4.3, 41.1], [8, 4.3, 41.1], { col: rgb(0x7d8382) }); span('paint', [8, 8.14], [4.1, 4.42], [-1.9, 41.1], FRAME); wall('panel', [12.2, 41.05], [8.1, 41.05], -2, 4.3, rgb(0xb7bcbc), .417); quad('wsl', [8.3, H - .02, 41], [12.3, H - .02, 41], [12.3, H - .02, 57], [8.3, H - .02, 57], { col: PAVE, uv: [0, 0, 1.7, 6.7] });
    // platform side of the hall: glazing with three door bays (estimate)
    yield;
    for (let i = 0; i < 13; i++) { const a = -1.8 + i * 3.292, z = a + 3.292, door = i === 3 || i === 7 || i === 10; if (door || i % 3 === 1) { face('room', 'N', 8.22, 2.05, (a + z) / 2, 3.2, 2.7, { col: [.42, .6, .42], uv: [a, 2.8, z, .1] }); face('glass', 'N', 8.1, 2.05, (a + z) / 2, 3.2, 2.7, { col: rgb(0x34424a) }); for (const u of door ? [0, .25, .5, .75, 1] : [0, .5, 1]) span('paint', [8.02, 8.14], [H, 3.4], [a + 3.292 * u - .04, a + 3.292 * u + .04], FRAME); } else wall('panel', [8.1, z], [8.1, a], H - .1, 3.4, WHITE, .417); } wall('panel', [8.1, 41.1], [8.1, -1.8], 3.4, 4.3, rgb(0xb7bcbc), .417); e.solid.push({ a0: tf.ra([-2, 41])[0], a1: tf.ra([-2, 41])[1], d0: tf.rd([8.1, 22])[0], d1: tf.rd([8.1, 22])[1] });

    // ---- bank, retaining wall and totem south of the tower
    yield;
    wall('conc', [35.8, 57.05], [22.7, 57.05], P0 - .2, [-3.3, -2.2], PALE, .3); span('conc', [22.7, 35.8], [-2.35, -2.2], [56.75, 57.1], PALE); land('wgr', 47.6, 57, 22.6, 36.6, (d, a) => { const g = Math.min(G(d, 47.6) + .05, FORE + .1), u = (a - 47.6) / 9.4; return d < 27 ? Math.min(FORE, g) - .8 * u : g + (-2.3 - g) * u * u; }, LAWN, .25, 2.3);
    yield;
    totem(48.6, 31.2, -1.9); function totem(a: number, d: number, y: number) { for (const x of [-.72, .72]) { rbox('paint', d + x, y - .5, a, .2, 12.6, .34, TOTEM, .02); rbox('conc', d + x, y - .3, a, .5, .38, .6, PALE, .02); } rbox('paint', d, y + 4.1, a, 1.62, 8.2, .26, TOTEM, .02); for (const k of ['E', 'W'] as const) sign([k, d, y + 11.35, a + (k === 'E' ? .185 : -.185), 1.36, 1.36], V.ring, .9); }
    // north corner: four-legged totem in its bed, clipped hedge
    yield;
    { const d = -13.6, a = 65.6; for (const x of [-.7, .7]) for (const z of [-.42, .42]) { rbox('paint', d + x, N0, a + z, .17, 13, .17, TOTEM, .02); rbox('conc', d + x, N0 + .2, a + z, .4, .25, .4, PALE, .02); } rbox('paint', d, N0 + 4.6, a, 1.56, 8.4, 1, TOTEM, .02); for (const k of ['E', 'W'] as const) sign([k, d, N0 + 12.1, a + (k === 'E' ? .51 : -.51), 1.3, 1.3], V.ring, .9); hedge([-11.4, 65.9], [-3, 65.4], () => N0 + .2, 1.75, 2.1, rgb(0x7c9a48)); }
    // ---- north pavilion under the end of the platform
    yield;
    const p0 = 55.7, p1 = 61.4, y1 = -1.05, D0 = -19.6, D1 = -11.2; span('paint', [D0 - .25, D1 + .1], [y1 - .28, y1], [p0, p1 + .5], rgb(0xb3b8b6)); quad('paint', [D0 - .2, y1 + .01, p0], [D1 + .1, y1 + .01, p0], [D1 + .1, y1 + .01, p1 + .5], [D0 - .2, y1 + .01, p1 + .5], { col: rgb(0x8d9392) }); span('panel', [D0, D1], [y1 - 1.15, y1 - .28], [p0, p1 + .1], rgb(0xb9beba), { us: .417 }); sign(['E', D1 - 4.6, y1 - .72, p1 + .2, 7.2, .72], V.wide, .95, TOTEM, .14);
    yield;
    face('room', 'E', D1 - 3.9, N0 + 1.3, p1 - .4, 7.6, 2.6, { col: [.4, .5, .4], uv: [30, 2.6, 37.6, 0] }); for (let i = 0; i <= 8; i++) span('paint', [D1 - .15 - i * .94 - .045, D1 - .15 - i * .94 + .045], [N0, y1 - 1.15], [p1 - .2, p1 + .05], FRAME); for (let i = 0; i < 8; i++) if (i % 4 !== 1 && i % 4 !== 2) { face('glass', 'E', D1 - .62 - i * .94, N0 + 1.25, p1 - .1, .86, 2.4, { col: rgb(0x34424a) }); sign(['E', D1 - .62 - i * .94, N0 + 1.55, p1 - .06, .2, .2], V.stop, .2); } span('paint', [D1 - 7.7, D1 - .1], [N0 + 2.25, N0 + 2.35], [p1 - .15, p1 + .02], FRAME);
    yield;
    span('paint', [D0 - .05, D0 + .55], [N0 - .1, y1 - 1.1], [p1 - .5, p1 + .08], rgb(0xa9afad)); wall('panel', [D1, p1], [D1, p0], N0, y1 - 1.1, rgb(0xa9afad), .417); face('room', 'N', D0 + .3, N0 + 1.6, 58.4, 4.8, 2.1, { col: [.4, .5, .4], uv: [0, 2.6, 4.8, .5] }); face('glass', 'N', D0 + .1, N0 + 1.6, 58.4, 4.8, 2.1, { col: rgb(0x34424a) }); wall('panel', [D0, p1], [D0, p0], N0 - .1, N0 + .6, rgb(0xa9afad), .417); for (let i = 0; i < 12; i++) span('paint', [D0 - .06, D0 + .04], [N0 + .6, y1 - 1.1], [56 + i * .42 - .02, 56 + i * .42 + .02], FRAME);
    yield;
    span('panel', [-18.8, -13], [-1.1, 4.7], [49.5, 55.6], rgb(0xaab2b2), { us: .417 }); // lift and stair box above it
    // ---- long building on the north platform
    yield;
    const n0 = -.2, n1 = 49.5, Nn = -20.2, Ns = -9.95, nb = -.6; wall('panel', [Nn, n1], [Nn, 13.8], nb, 2.35, rgb(0xcbbfa9), .417); wall('panel', [-15.6, 13.8], [-15.6, n0], nb, 2.35, rgb(0xcbbfa9), .417); wall('panel', [Nn, 13.8], [-15.6, 13.8], nb, 2.35, rgb(0xcbbfa9), .417); wall('panel', [-15.6, n0], [Ns, n0], nb, 4.2, rgb(0xcbbfa9), .417);
    yield;
    const ribbon = (d: number, a0: number, a1: number) => { const n = Math.round((a1 - a0) / 1.75); face('win', 'N', d + .05, 3.1, (a0 + a1) / 2, a1 - a0, 1.5, { col: rgb(0x252d36) }); for (let i = 0; i <= n; i++) span('paint', [d - .02, d + .08], [2.35, 3.85], [a0 + (a1 - a0) * i / n - .035, a0 + (a1 - a0) * i / n + .035], WHITE); for (const y of [2.32, 3.82]) span('paint', [d - .05, d + .08], [y, y + .06], [a0, a1], WHITE); span('paint', [d + .25, d + .35], [3.85, 4.4], [a0, a1], DARK); }; ribbon(Nn, 13.8, n1); ribbon(-15.6, n0, 13.8);
    yield;
    { // band of large panels leaning out over the windows, splayed at the step in the plan
      const BE = rgb(0xcfc6b6), lo: [number, number][] = [[Nn - .35, n1 + .4], [Nn - .35, 15.6], [-15.95, 11.2], [-15.95, n0 - .4]], up: [number, number][] = [[Nn - .95, n1 + .4], [Nn - .95, 15.3], [-16.55, 10.9], [-16.55, n0 - .4]], y0 = 4.3, y1 = 5.65;
      for (let k = 0; k < 3; k++) { const A = lo[k], B = lo[k + 1], C = up[k + 1], D = up[k], n = Math.max(1, Math.round(Math.hypot(A[0] - B[0], A[1] - B[1]) / 1.75)), m = (P: [number, number], Q: [number, number], u: number, y: number): P3 => [P[0] + (Q[0] - P[0]) * u, y, P[1] + (Q[1] - P[1]) * u]; for (let i = 0; i < n; i++) { const u = (i + .012) / n, v = (i + .988) / n, g = .95 + r() * .08; quad('paint', m(A, B, u, y0), m(A, B, v, y0), m(D, C, v, y1), m(D, C, u, y1), { col: [BE[0] * g, BE[1] * g, BE[2] * g] }); } { const I = (P: P3): P3 => [P[0] + .06, P[1], P[2]]; quad('paint', I(m(A, B, 0, y0)), I(m(A, B, 1, y0)), I(m(D, C, 1, y1)), I(m(D, C, 0, y1)), { col: rgb(0x6f6a60) }); } }
      quad('paint', [-15.6, 4.36, 15.6], [-15.95, 4.36, 11.2], [Nn - .35, 4.36, 15.6], [Nn - .35, 4.36, 15.7], { col: rgb(0x9a958c) }); quad('paint', [Nn - .95, y1, 15.3], [-16.55, y1, 10.9], [-9.7, y1, 10.9], [-9.7, y1, 15.3], { col: rgb(0x85847e) });
      for (const [a, f] of [[n1 + .4, 1], [n0 - .4, -1]] as const) { const d = f > 0 ? Nn : -15.6, P: P3[] = [[-9.7, y0, a], [d - .35, y0, a], [d - .95, y1, a], [-9.7, y1, a]]; f > 0 ? quad('paint', P[0], P[1], P[2], P[3], { col: BE }) : quad('paint', P[1], P[0], P[3], P[2], { col: BE }); } }
    yield;
    quad('paint', [-9.7, 4.36, n1 + .4], [-9.7, 4.36, 13.3], [Nn - .5, 4.36, 13.3], [Nn - .5, 4.36, n1 + .4], { col: rgb(0x9a958c) }); quad('paint', [Nn - .95, 5.65, 15.3], [-9.7, 5.65, 15.3], [-9.7, 5.65, n1 + .4], [Nn - .95, 5.65, n1 + .4], { col: rgb(0x85847e) }); quad('paint', [-16.55, 5.65, n0 - .4], [-9.7, 5.65, n0 - .4], [-9.7, 5.65, 10.9], [-16.55, 5.65, 10.9], { col: rgb(0x85847e) });
    yield;
    wall('panel', [-9.7, n0 - .4], [-9.7, n1 + .4], 4.35, 5.65, rgb(0xcfc6b6), .417); for (let i = 0; i < 15; i++) { const a = n0 + i * 3.313, z = a + 3.313; if (i % 5 === 2 || i % 5 === 4) { face('room', 'S', Ns - .12, 1.98, (a + z) / 2, 3.2, 2.6, { col: [.42, .6, .42], uv: [a + 50, 2.7, z + 50, .1] }); face('glass', 'S', Ns, 1.98, (a + z) / 2, 3.2, 2.6, { col: rgb(0x34424a) }); for (const u of [0, .5, 1]) span('paint', [Ns - .06, Ns + .06], [H, 3.3], [a + 3.313 * u - .04, a + 3.313 * u + .04], FRAME); wall('panel', [Ns, a], [Ns, z], 3.3, 4.35, WHITE, .417); } else { wall('panel', [Ns, a], [Ns, z], H - .1, 4.35, WHITE, .417); } }
    yield;
    wall('panel', [Ns, n1], [Ns, 55.6], H - .1, 4.35, rgb(0xaab2b2), .417); wall('panel', [Ns, 55.6], [-13, 55.6], H - .1, 4.35, rgb(0xaab2b2), .417); quad('paint', [-13.1, 4.35, 49.5], [Ns, 4.35, 49.5], [Ns, 4.35, 55.6], [-13.1, 4.35, 55.6], { col: rgb(0x85847e) });
    yield;
    cut([-.2, 55.6], [-10, -9.15]); land('wsl', -.3, 55.6, -10, -9.1, () => H - .012, PAVE, .8, 8);
    // grass bank below it, terraced blocks at the corner, stepped wall along Calle de las Rosas
    yield;
    const bank = (d: number) => .9 + Math.min(0, (d + 20) * .47); for (const [x, z] of [[46.5, 54], [54, 59]]) land('wgr', x, z, -31.4, -19.4, (d, a) => { const g = d < -30.2 ? Math.max(N0, G(d, 46.5) + .04) : bank(d); return a <= 54 ? g : g + (N0 + .02 - g) * (a - 54) / 5; }, LAWN, .25, 2.2);
    yield;
    { const n = q > 1 ? 24 : 7, k = 5.3 / n, z = q > 1 ? .46 : 1.4; for (let j = 0; j < n; j++) { const y = N0 + j * k, t = j / n; for (let d = Math.max(-30.6, -20.2 + (y - .9) / .47) + (j % 2) * z * .4; d < D0 - z * .8; d += z) rbox('wbk', d + z / 2, y - .1, 58.8 - t * 4.6, z * .8, k * .72 + .1, z * .8, j % 2 ? rgb(0xc2bcab) : rgb(0xb0aa9a), .04); } }
    yield;
    cut([-6, 46.6], [-30.2, -20.5]); land('wgr', -6, 46.6, -30.2, -20.4, (d, a) => (d < -29.9 ? Math.max(bank(d), G(-31, a) + .7) : Math.max(bank(d), G(d, a) - .1)), LAWN, .25, 2.4); if (q) [2, 17.5, 30, 41].forEach((a, i) => car(-33, G(-33, a) + .02, a, 0, i * 3 + 1));
    yield;
    for (let a = -6; a < 54; a += 6) { const y = G(-31, a + 3); wall('wbk', [-30.2, a + 6], [-30.2, a], y - .4, y + 1.1, rgb(0x8e877c), .9); span('conc', [-30.32, -29.8], [y + 1.1, y + 1.24], [a, a + 6], rgb(0xb8a99c)); const f = (d: number, x: number) => G(d, x) + .12; quad('wsl', [-31.8, f(-31.8, a), a], [-30.2, f(-30.2, a), a], [-30.2, f(-30.2, a + 6), a + 6], [-31.8, f(-31.8, a + 6), a + 6], { col: PAVE, uv: [0, 0, .7, 2.5] }); wall('conc', [-31.8, a + 6], [-31.8, a], f(-31.8, a) - .3, [f(-31.8, a + 6), f(-31.8, a)], PALE, .4); }
    yield;
    for (const [d, a, k] of [[-25.5, 5, 1.05], [-27, 47, .8]]) plant('tree', d, bank(d) - .1, a, rgb(0xc4b45e), k);

    // ---- forecourt: paving, hedge, fence, masts of light, people
    yield;
    land('wsl', -6, 45.5, 26, 37.4, () => FORE + .015, rgb(0xb0aea7), .8, 6); land('wsl', -6, 12.6, 15, 26, () => FORE + .015, rgb(0xb0aea7), .8, 6); span('conc', [37.4, 37.65], [FORE - .2, FORE + .03], [-6, 45.5], rgb(0xa9a69e)); cut([-5.5, 45], [15.5, 37]);
    yield;
    hedge([28.4, 26.5], [28.4, 46], () => FORE, 1.25, 1.2, HEDGE); if (q) { rail([[29.4, FORE, 36], [29.4, FORE, 47], [36, FORE - .1, 47]], 1.1, [.1, .6, 1.05], 2.4, rgb(0x4a5648)); }
    yield;
    for (const [a, d] of [[-3.4, 36.4], [47, 38], [-30.5, 36.6], [-58, 36.6]]) { add('paint', lampT, d, FORE - .1, a, { sc: [1, 9.4, 1], col: GREY }); pipe([[d, FORE + 9.2, a], [d + .5, FORE + 9.7, a], [d + 1.6, FORE + 9.8, a]], .035, GREY); rbox('paint', d + 1.8, FORE + 9.72, a, .7, .1, .28, rgb(0xb4b8b8), .03); box('paint', d + 1.85, FORE + 9.69, a, .5, .03, .2, [1, .93, .78], { lit: 5 }); }
    // ---- light rail: fascia on a steel frame, two red boxes, tube fence, trams
    yield;
    ml(-1.6);
    // ---- street furniture and plants
    yield;
    const lamp = (d: number, a: number, y: number, f: number) => { add('paint', lampT, d, y - .1, a, { sc: [1, 8.6, 1], col: rgb(0x9aa09c) }); pipe([[d, y + 8.4, a], [d, y + 9.2, a + f * .35], [d, y + 9.6, a + f * 1.1], [d, y + 9.7, a + f * 1.9]], .035, rgb(0x9aa09c), 8); rbox('paint', d, y + 9.6, a + f * 2.2, .26, .1, .72, rgb(0xb4b8b8), .03); box('paint', d, y + 9.57, a + f * 2.2, .2, .03, .5, [1, .93, .78], { lit: 5 }); }; lamp(-21, 66.6, N0 + .15, 1); lamp(31, 78.6, st(31) + .14, -1); lamp(-24, 79.6, st(-24) + .14, -1); add('paint', K.bin, -21, N0 + .15, 66.2, { col: DARK });
    yield;
    for (const [d, a, y] of [[25.6, 58.6, P0], [-28.6, 60.4, N0]]) { pipe([[d, y, a], [d, y + 2.3, a]], .03, GREY); sign(['E', d, y + 2.4, a + .04, .6, .6], V.park, .3, GREY, .03); for (let i = 0; i < 5; i++) { const x = d + (d > 0 ? 1 : 1) + i * .85; pipe([[x, y, a - .6], [x, y + .75, a - .6], [x, y + .75, a + .1], [x, y, a + .1]], .024, rgb(0xa8adad), 8); } }
    yield;
    const shr = (d: number, a: number, y: number, k: number, c: RGB) => plant('bush', d, y - .05, a, c, k); for (let i = 0; i < (q ? 26 : 9); i++) { const d = 9.4 + r() * 8 , c = r(); shr(d, 63 + r() * 2.8, P0 - .15, 1 + r() * .9, c < .5 ? REDL : c < .8 ? LEAF : OLIVE); } for (let i = 0; i < (q ? 9 : 3); i++) shr(18 + r() * 18, 63 + r() * 3, P0 - .2, .5 + r() * .5, r() < .3 ? REDL : OLIVE); if (F) for (let i = 0; i < 120; i++) plant('tuft', -9 + r() * 45, sq(-9 + r() * 45) - .2, 62.9 + r() * 2.8, rgb(0xc4aa70), .5 + r() * .8); for (const d of [23.6, 27, 33]) shr(d, 57.6, P0, .9 + r() * .5, OLIVE);
    yield;
    for (const [d, a, k] of [[24, 87, 1.1], [31, 85, 1], [17, 90, 1.2], [-20, 88, 1], [-27, 91, 1.15], [40, 86, 1.1], [31.5, 53.5, .9], [40, 52, 1.1]]) plant('tree', d, G(d, a) - .1, a, r() < .5 ? LEAF : rgb(0x8f9a4a), k);
    yield;
    hedge([24, 55.5], [35, 55.2], () => -2.05, 1.1, 1.2, HEDGE);
    // cars along the kerb and in the car park
    yield;
    if (q) { let i = 3; for (let d = -20.5; d < 35; d += 5.3) if (i++ % 5) car(d, flat(d), mid(d) - 4.1, Math.PI / 2, i * 7 + (i >> 1), 1 + (i % 3) * .05); }
    yield;
    if (q) { for (const [d, a, h, to] of [[18, 60, -1.5], [14.6, 58.6, 1.6], [21, 59.5, 0, [32, 59.6]], [-15, 63, 1], [-22, 62, 2.6], [-6, 62, 0, [6, 61.6]], [30, 20, .4, [31, 38]], [28.6, 9, 2], [27.8, 16.6, -1.4], [34, -3, 1, [34, -28]], [30.4, 5.6, 1.9], [20, 79.6, 0, [-12, 79.7]]] as [number, number, number, [number, number]?][]) folk(d, d > 26 ? FORE + .02 : a > 76 ? kerb(d) : sq(d), a, h, to); }
  });

  yield;
  function ml(y: number) {
    const m0 = -70.4, m1 = 4.4, s0 = 19.4, s1 = 27.6, W1 = -55.6, STONE: RGB = [.74, .68, .6], f0 = y + 3.95, f1 = y + 6, STEEL = rgb(0x9aa1a3); 
    for (const [d, dir] of [[s1, 'S'], [s0, 'N'], [m1, 'E']] as const) { const a0 = dir === 'E' ? s0 : m0 + 10, a1 = dir === 'E' ? s1 : m1, n = dir === 'E' ? 3 : 23, W = (a1 - a0) / n, text = '*ESTACION DE ARAVACA*2'; for (let i = 0; i < n; i++) { const t = a0 + W * (i + .5), i0 = dir === 'S' ? i : n - 1 - i, c = dir === 'E' ? '*2'[i] ?? ' ' : text[i0 - 1] ?? ' ', k = GLYPH.indexOf(c), P = dir === 'E' ? [t, d] : [d, t]; face('paint', dir, P[0], (f0 + f1) / 2, P[1], W, f1 - f0, { col: rgb(0xeff0f0) }); const o = dir === 'S' ? [.02, 0] : dir === 'N' ? [-.02, 0] : [0, .02]; if (c !== ' ') sign([dir, P[0] + o[0], (f0 + f1) / 2, P[1] + o[1], c === '*' ? 2.1 : 1.36, 1.7], c === '*' ? V.ml : c === '2' ? V.two : cell(k), .5); }
      for (let i = 0; i <= n; i++) { const t = a0 + W * i; box('paint', dir === 'E' ? t : d + (dir === 'S' ? .04 : -.04), f0 - .1, dir === 'E' ? d + .04 : t, .13, f1 - f0 + .22, .13, STEEL); } for (const Y of [f0 - .12, f1]) dir === 'E' ? span('paint', [a0, a1], [Y, Y + .14], [d - .05, d + .12], STEEL) : span('paint', [d - .1, d + .1], [Y, Y + .14], [a0, a1], STEEL); }
    quad('paint', [s0, f1 + .12, m0 + 10], [s1, f1 + .12, m0 + 10], [s1, f1 + .12, m1], [s0, f1 + .12, m1], { col: rgb(0x8f9697) }); quad('slat', [s0, f0 - .1, m1], [s1, f0 - .1, m1], [s1, f0 - .1, m0 + 10], [s0, f0 - .1, m0 + 10], { col: rgb(0xb4b9ba), uv: [0, 0, 6, 40] });
    span('paint', [s1, s1 + 1], [f0 - .22, f0 - .12], [m0 + 9, m1 + 1], STEEL); span('paint', [s0, s1 + 1], [f0 - .22, f0 - .12], [m1, m1 + 1], STEEL); if (q) { rail([[s1 + .98, f0 - .12, m0 + 9], [s1 + .98, f0 - .12, m1 + 1], [s0, f0 - .12, m1 + 1]], 1.1, [.4, .75, 1.08], 2.7, STEEL); rail([[s1, f1 + .1, m0 + 10], [s1, f1 + .1, m1], [s0, f1 + .1, m1], [s0, f1 + .1, m0 + 10]], 1.05, [.35, .7, 1.05], 2.7, STEEL); }
    for (let a = m0 + 14; a < 0; a += 8.1) for (const d of [s0 + 1.1, s1 - 1.1]) { rbox('paint', d, y + .28, a, .2, f0 - y - .4, .2, rgb(0x33383b), .02); } for (let a = m0 + 13; a < 0; a += 5) box('paint', 23.8, f0 - .24, a, .16, .08, 1.5, [1, 1, .97], { lit: 2.6 });
    for (const a of [-38, -30, -14]) { span('paint', [s1 - 3, s1 - 2.8], [y + .28, y + 2.7], [a, a + 3.6], MLRED); face('wsg', 'S', s1 - 2.78, y + 1.6, a + 1.8, 1.3, 1.75, { uv: V.map, lit: .7 }); } for (let a = -44; a < -4; a += 10) add('paint', K.bench, 24.6, y + .28, a, { ry: Math.PI / 2, col: MLRED });
    // two-storey box in the west: red enamel panels, one window, railing on the roof
    const red = (d: [number, number], Y: [number, number], a: [number, number], w: number, h: number) => { for (const [dir, x, u0, u1] of [['S', d[1], a[0], a[1]], ['N', d[0], a[0], a[1]], ['E', a[1], d[0], d[1]], ['W', a[0], d[0], d[1]]] as const) { const n = Math.max(1, Math.round((u1 - u0) / w)), m = Math.max(1, Math.round((Y[1] - Y[0]) / h)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const W = (u1 - u0) / n, k = (Y[1] - Y[0]) / m, t = u0 + W * (i + .5), g = .92 + r() * .12, P = dir === 'S' || dir === 'N' ? [x, t] : [t, x]; face('paint', dir, P[0], Y[0] + k * (j + .5), P[1], W - .025, k - .025, { col: [MLRED[0] * g, MLRED[1] * g, MLRED[2] * g] }); } } span('paint', [d[0] + .02, d[1] - .02], [Y[0] - .3, Y[1] - .02], [a[0] + .02, a[1] - .02], rgb(0x4c1016)); span('paint', [d[0] - .02, d[1] + .02], [Y[1] - .02, Y[1] + .06], [a[0] - .02, a[1] + .02], rgb(0x8f959a)); };
    red([21.6, 26.6], [y + .2, y + 7.1], [-66.8, -58.2], 2.9, 2.3); red([23.7, 26.6], [y + .2, y + 7.1], [-71.4, -66.8], 2.3, 2.3); sign(['S', 26.63, y + 6, m0 + 6.8, 2.7, 1.54], V.dia, .06); for (const a of [-68.6]) { face('win', 'S', 26.63, y + 4.2, a, 3, 1.3, { col: rgb(0x39434a) }); for (const z of [-1.5, 0, 1.5]) span('paint', [26.6, 26.68], [y + 3.5, y + 4.9], [a + z - .04, a + z + .04], FRAME); span('paint', [26.6, 26.7], [y + 3.46, y + 3.54], [a - 1.55, a + 1.55], FRAME); } if (q) rail([[26.4, y + 7.15, -71.2], [26.4, y + 7.15, -58.4], [21.8, y + 7.15, -58.4], [21.8, y + 7.15, -66.6]], 1.05, [.35, .7, 1.05], 2.6, rgb(0x3d5a8c));
    // low box at the entrance: panels, blind window, map case, picture; gates beside it
    red([27.9, 31.2], [y + .12, y + 3.2], [-6.4, 1.9], 2.1, 1.55); face('paint', 'S', 31.23, y + 1.45, -.4, 1.7, 1.45, { col: rgb(0xb9bebc) }); for (const [Y, k] of [[.7, .06], [2.18, .06]]) span('paint', [31.2, 31.27], [y + Y, y + Y + k], [-1.28, .48], rgb(0x5a6266)); for (const a of [-1.27, .47]) span('paint', [31.2, 31.27], [y + .7, y + 2.24], [a - .03, a + .03], rgb(0x5a6266)); sign(['E', 29.9, y + 1.55, 1.98, 1.1, 1.45], V.map, .7, rgb(0x8a9296), .07); sign(['E', 29.9, y + 2.72, 1.96, 1.9, .9], V.shot, .6);
    for (const d of [20.4, 22.9, 25.4, 27.8]) rbox('paint', d, y, 1.7, .22, 2.9, .3, rgb(0x5a6165), .02); span('paint', [20.2, 28], [y + 2.8, y + 3.5], [1.4, 2], MLRED); for (let i = 0; i < 5; i++) add('paint', K.gate, 21.4 + i * 1.2, y + .02, -.4, { ry: 0 });
    // tube fence on its concrete base
    const fd = 33.2, fa = -6.4; span('conc', [fd - .16, fd + .16], [y - .3, y + .62], [W1, fa], rgb(0xb8b2a4), { us: .4 }); span('conc', [31, fd], [y - .3, y + .62], [fa - .16, fa + .16], rgb(0xb8b2a4), { us: .4 }); const step = q ? .3 : .6; for (let a = W1; a < fa; a += step) box('paint', fd, y + .5, a, .095, 1.95 + ((a * 7) % 1) * .06, .095, rgb(0xa9afb4), { skip: 'ud' }); for (let d = 31.2; d < fd; d += .3) box('paint', d, y + .5, fa, .095, 3, .095, rgb(0xa9afb4), { skip: 'ud' }); for (const Y of [.72, 2.2]) span('paint', [fd - .08, fd - .04], [y + Y, y + Y + .07], [W1, fa], rgb(0x8f9599));
    // gravel yard of the light railway
    cut([-118, -4.8], [13.4, 33]); cut([-118, W1 + .1], [33, 50.6]); { const gy = (_d: number, a: number) => y - .05 - .3 * Math.max(0, Math.min(1, (-107 - a) / 11)); land('wbl', -118, -4.8, 13.4, 33.05, gy, STONE, .62, 8); land('wbl', -118, W1 + .1, 33.05, 50.6, gy, STONE, .62, 8); land('wsl', -5, 4.6, 13.4, 28, () => y + .012, rgb(0xb0aea7), .8, 8); }
    // the tracks, their platforms, wires and the trams are in world/ml2.ts
    for (const [d, a] of [[18.1, -3.4], [29.75, -6.1], [36.4, -56.4]]) { rbox('paint', d, y, a, 1.9, .5, .3, MLRED, .03); rbox('paint', d, y + .5, a, 2.2, .22, .16, WHITE, .02); }
    // clipped hedge between the railway and its northern fence
    if (q) hedge([25.6, -122], [36.2, -226], (_d, a) => mlLevel(a) - .25, 1.15, 1.1, HEDGE);
    if (q) rail([[13.8, y + .28, -54], [13.8, y + .28, -11]], 1.1, [.4, .75, 1.08], 2.7, STEEL); for (const a of [-44, -24]) { add('paint', K.bench, 14.3, y + .28, a, { ry: Math.PI / 2, col: MLRED }); add('paint', K.bin, 14.2, y + .28, a + 2.4, { col: GREY }); } folk(14.9, y + .29, -30, 1.4); folk(22.4, y + .29, -24, .4); folk(24.8, y + .29, -33, -1.2); folk(31.9, y + .29, -20, 0);
    // fences on both sides of the light railway, shrubs and trees behind them
    const sF = (a: number) => (a > -118 ? 50.8 + (mlMid(-118) + 9.6 - 50.8) * Math.max(0, (-104 - a) / 14) : mlMid(a) + 9.6), nF = (a: number) => mlMid(a) - 8.6, gf = (d: number, a: number) => G(d, a), netting = (P: P3[]) => { for (let i = 0; i + 1 < P.length; i++) { for (const h of q ? [.12, .75, 1.45, 1.95] : [1.95]) beam('paint', [P[i][0], P[i][1] + h, P[i][2]], [P[i + 1][0], P[i + 1][1] + h, P[i + 1][2]], .03, .03, rgb(0x5d6f5e)); box('paint', P[i][0], P[i][1] - .2, P[i][2], .06, 2.2, .06, rgb(0x5d6f5e)); if (F) for (let k = 1; k < 12; k++) { const u = k / 12, m = (j: number) => P[i][j] + (P[i + 1][j] - P[i][j]) * u; beam('paint', [m(0), m(1) + .1, m(2)], [m(0), m(1) + 1.95, m(2)], .012, .012, rgb(0x6d7f6e)); } } };
    { const S0: P3[] = [], N1: P3[] = []; for (let a = W1; a > -330; a -= 3) S0.push([sF(a), gf(sF(a), a), a]); for (let a = -58; a > -112; a -= 3) N1.push([13.3 + Math.max(0, -96 - a) * .75, y, a]); for (let a = -112; a > -326; a -= 3) N1.push([nF(a), gf(nF(a), a), a]); netting(S0); netting(N1); for (let d = fd; d < 50.7; d += q ? .3 : .6) box('paint', d, y + .5, W1, .095, 2, .095, rgb(0xa9afb4), { skip: 'ud' }); span('conc', [fd, 50.8], [y - .3, y + .62], [W1 - .16, W1 + .16], rgb(0xb8b2a4), { us: .4 }); }
    for (let i = 0; i < (q ? 74 : 20); i++) { const a = -108 - r() * 216, s = r() < .6, d = s ? sF(a) + 1 + r() * 4.5 : nF(a) - .8 - r() * 2.4; plant('bush', d, G(d, a) - .1, a, r() < .5 ? OLIVE : r() < .5 ? LEAF : rgb(0xa99a62), .6 + r() * .9); } for (let a = -116; a > -322; a -= 13 + r() * 6) { const d = sF(a) + 3.4 + r() * 2; plant('tree', d, G(d, a) - .1, a, r() < .5 ? LEAF : OLIVE, .8 + r() * .35); } if (F) for (let i = 0; i < 150; i++) { const a = -60 - r() * 260, d = a > -108 ? 50 + r() * .6 : r() < .5 ? sF(a) - 1.4 + r() * 5 : nF(a) + 1.2 - r() * 4; plant('tuft', d, G(d, a) - .06, a, rgb(0xb8a468), .5 + r() * .6); }
    // field between the paths: scattered trees and scrub; low shrubs beside the railway
    for (const [a, d] of [[-214.8, 69.7], [-182.8, 71.6], [-248.7, 80.5], [-109.0, 74.0], [-154.7, 76.0], [-227.5, 69.8], [-219.1, 99.4], [-86.0, 69.1], [-140.8, 90.2], [-167.3, 69.2], [-75.1, 97.2], [-99.5, 67.6], [-135.5, 75.9], [-226.5, 82.5], [-253.4, 91.1]]) plant('tree', d, G(d, a) - .1, a, r() < .5 ? LEAF : OLIVE, .75 + r() * .45); if (q) for (const [a, d] of [[-81.6, 102.1], [-67.1, 94.6], [-138.9, 96.4], [-207.0, 70.0], [-175.6, 67.7], [-105.0, 77.2], [-207.6, 66.1], [-63.8, 79.8], [-127.2, 68.3], [-259.5, 82.6], [-242.6, 84.2], [-107.1, 79.2], [-62.6, 82.1], [-217.7, 79.2], [-260.3, 79.7], [-216.3, 99.4], [-217.6, 70.7], [-219.9, 98.5], [-62.0, 78.9], [-103.5, 93.3], [-165.2, 65.9], [-224.1, 98.7], [-80.8, 100.8], [-131.8, 90.8], [-212.2, 100.8], [-66.0, 102.4], [-129.0, 63.9], [-81.0, 67.4], [-66.5, 90.0], [-85.7, 66.9], [-85.4, 85.1], [-85.2, 70.5], [-128.3, 75.9], [-262.5, 63.4]]) plant('bush', d, G(d, a) - .1, a, r() < .5 ? OLIVE : rgb(0xa99a62), .7 + r()); for (let i = 0; i < (q ? 24 : 8); i++) { const a = -58 - r() * 62, d = 10.4 + r() * 2; plant('bush', d, G(d, a) - .1, a, r() < .4 ? LEAF : OLIVE, .6 + r() * .6); }
    // asphalt from the car park up to the fence, two cars at the kerb
    cut([W1 + .2, -41.6], [37.4, 51.5]); const lane = (d: number, a: number) => G(d, a) + .02 - .12 * Math.max(0, Math.min(1, (-41.6 - a) / 4, (51.5 - d) / 3)); land('wtar', W1 + .16, -41.6, 37.62, 51.5, lane, rgb(0x5a5852), .17, 2.8); if (q) [-52.6, -47].forEach((a, i) => car(38.9, lane(38.9, a), a, i ? 0 : Math.PI, i * 5 + 2, 1.02));
    // mapped building beside the siding (41 by 8 m): taken as the line's workshop, pale panels and roller doors
    { const b0 = -97.9, b1 = -57.4, n0 = 40.2, n1 = 48.4, T1 = y + 3.5; for (const [A, B, k] of [[[n1, b0], [n1, b1], 1], [[n0, b1], [n0, b0], 1], [[n1, b1], [n0, b1], 0], [[n0, b0], [n1, b0], 0]] as [[number, number], [number, number], number][]) { wall('panel', A, B, y - .3, T1, rgb(0xd2d0c8), .417); wall('paint', [A[0], A[1]], [B[0], B[1]], T1, T1 + .45, MLRED); void k; } quad('corr', [n0, T1 + .4, b0], [n1, T1 + .4, b0], [n1, T1 + .4, b1], [n0, T1 + .4, b1], { col: rgb(0x9ba1a1), uv: [0, 0, 8, 40] });
      for (let i = 0; i < 6; i++) { const a = b0 + 4.5 + i * 6.4; for (const [dir, d] of [['S', n1 + .03], ['N', n0 - .03]] as const) { face('corr', dir, d, y + 1.35, a, 3.2, 2.7, { col: i % 3 === 1 ? MLRED : rgb(0xa6acad), uv: [0, 0, 3, 3] }); if (i % 2) face('win', dir, d, y + 2.4, a + 3.1, 1.6, .8, { col: rgb(0x39434a) }); } box('paint', n1 + .15, y + 2.95, a, .16, .12, .5, [1, .95, .85], { lit: 2.4 }); }
      span('conc', [n1, 50.6], [y - .3, y + .02], [b0, W1 - .3], rgb(0xa9a69e), { us: .35 }); span('conc', [38.9, n0], [y - .3, y + .01], [b0, W1 - .3], rgb(0xa9a69e), { us: .35 }); for (const [a, c] of [[-60.5, 0x2f6b8a], [-79, 0x8a8f90]] as const) rbox('paint', 49.5, y + .02, a, 1.2, 1.5, 2, rgb(c), .04); }
    for (const a of [-13, -37, -31]) plant('tree', 34.6, y, a, LEAF, .92); land('wsl', W1 + .16, -6, fd, 37.4, () => y + .015, rgb(0xb0aea7), .8, 8); span('conc', [37.4, 37.65], [y - .3, y + .03], [W1 + .16, -6], rgb(0xa9a69e));
  }
}
