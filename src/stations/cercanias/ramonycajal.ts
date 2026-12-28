import * as THREE from 'three';
import { type P3, type RGB, rgb, rng } from './geo';
import type { Env } from './furnish';
import { subway } from './kit';
import { bake, canvasTex } from './tex';
import { rodT } from './west';
import { P, V, east, platAt, r2, roof } from './east';
import { emblem } from '../../world/screens';

/*
 * Ramón y Cajal, after three photographs taken on the platforms and the open map.
 * From the photographs: tiled wall with dark green joints under a deep fascia of dark red corrugated sheet, white grilles, orange name band with the line plan, grooved concrete wall
 * at the far end, canopy of pale sheet on cream beams that rises towards the track, stair hole with red rails, plain dark platforms with two yellow lines, hospital of white panels and
 * blue glass with its white stair tower, third track beside the end of platform 1. From the map: outlines of station and hospital, places of both stairs, side entrance at a -27.
 * Estimates: all heights, the rear of the station, the length of the canopy and where the third track joins. Frame: C-7 towards Príncipe Pío, a ahead, d to the right.
 */
type G2 = CanvasRenderingContext2D;
const H = .68, WALL = -11.3, END = 131.5, FAS = -8.35, RED = rgb(0x87382f), CREAM = rgb(0xe9e4d2), JOINT = rgb(0x2f4a3e), HOLE = [52.4, 58.7] as const;
const speck = (g: G2, r: () => number, w: number, h: number, n: number, a: number) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${r() < .6 ? '30,28,26' : '250,248,242'},${r() * a})`; const s = 1 + r() * 2; g.fillRect(r() * w, r() * h, s, s); } };
const stains = (g: G2, r: () => number, w: number, h: number, n: number, a: number, top = false) => { for (let i = 0; i < n; i++) { const x = r() * w, y = top ? 0 : r() * h, l = 60 + r() * h * .5, q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, `rgba(48,44,38,${a * (.4 + r())})`); q.addColorStop(1, 'rgba(48,44,38,0)'); g.fillStyle = q; g.fillRect(x, y, 3 + r() * 22, l); } };
/** Worn asphalt, 2.4 m square. */
const asphalt = () => canvasTex(1024, 1024, g => { const r = rng(41); g.fillStyle = '#c8c5c2'; g.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 44; i++) { const x = r() * 1024, y = r() * 1024, R = 40 + r() * 190; for (const X of [x - 1024, x, x + 1024]) for (const Y of [y - 1024, y, y + 1024]) { const q = g.createRadialGradient(X, Y, 0, X, Y, R); q.addColorStop(0, `rgba(${i % 3 ? '70,66,64' : '248,244,236'},.13)`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(X - R, Y - R, 2 * R, 2 * R); } } speck(g, r, 1024, 1024, 26000, .3); }, { aniso: 16 });
/** Edge from the track inwards, 1.25 m across and 2.4 m along: worn pale nosing, asphalt, one full and one broken yellow line. */
const edge = () => canvasTex(512, 1024, g => { const r = rng(43), X = (m: number) => m / 1.25 * 512; g.fillStyle = '#6f6a67'; g.fillRect(0, 0, 512, 1024); g.fillStyle = '#b3aca0'; g.fillRect(0, 0, X(.2), 1024); for (let i = 0; i < 60; i++) { g.fillStyle = r() < .5 ? '#6f6a67' : '#a59d91'; g.beginPath(); g.ellipse(X(.2), r() * 1024, 2 + r() * 11, 6 + r() * 34, 0, 0, 7); g.fill(); } g.fillStyle = 'rgba(35,33,31,.7)'; g.fillRect(0, 0, X(.21), 4); g.fillStyle = '#d9ab35'; g.fillRect(X(.58), 0, X(.11), 1024); for (const y of [30, 542]) g.fillRect(X(.84), y, X(.1), 330); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(100,94,90,${.25 + r() * .6})`; g.fillRect(X(.56) + r() * X(.4), r() * 1024, 2 + r() * 12, 2 + r() * 7); } speck(g, r, 512, 1024, 12000, .28); }, { aniso: 16 });
/** Pale broken stone, 2 m square. */
const stones = () => canvasTex(512, 512, g => { const r = rng(47); g.fillStyle = '#4a4338'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 3600; i++) { const x = r() * 512, y = r() * 512, k = 5 + r() * 7, v = 104 + r() * 92, a = r() * 6; g.fillStyle = `rgb(${v | 0},${v * .95 | 0},${v * .86 | 0})`; for (const X of [x, x - 512]) for (const Y of [y, y - 512]) { g.beginPath(); for (let n = 0; n < 5; n++) g.lineTo(X + Math.cos(a + n * 1.257) * k, Y + Math.sin(a + n * 1.257) * k * .75); g.fill(); } } }, { aniso: 8 });
/** Glazed tiles in a dark green grid, 4.4 m square with four by five fields. */
const tiles = () => canvasTex(1024, 1024, g => { const r = rng(44), w = 256, h = 204.8; for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { const v = 214 + r() * 26 | 0; g.fillStyle = `rgb(${v},${v},${v - 3})`; g.fillRect(i * w, j * h, w, h); for (let k = 1; k < 2; k++) { g.fillStyle = 'rgba(120,122,118,.35)'; g.fillRect(i * w, j * h + h * k / 2, w, 1.5); } } stains(g, r, 1024, 1024, 34, .09); speck(g, r, 1024, 1024, 5000, .1); g.fillStyle = '#3f5c4e'; for (let i = 0; i < 4; i++) g.fillRect(i * w - 6, 0, 12, 1024); g.fillRect(1018, 0, 6, 1024); for (let j = 0; j < 5; j++) g.fillRect(0, j * h - 5, 1024, 10); g.fillRect(0, 1020, 1024, 4); g.fillStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < 4; i++) g.fillRect(i * w + 6, 0, 2, 1024); }, { aniso: 16 });
/** Tall pale concrete panels with upright grooves, 4.8 m square. */
const panels = () => canvasTex(1024, 1024, g => { const r = rng(45); for (let i = 0; i < 4; i++) { const v = 198 + r() * 24 | 0; g.fillStyle = `rgb(${v},${v - 3},${v - 10})`; g.fillRect(i * 256, 0, 256, 1024); } stains(g, r, 1024, 1024, 50, .13); speck(g, r, 1024, 1024, 12000, .16); for (let i = 0; i < 12; i++) { g.fillStyle = i % 3 ? 'rgba(96,90,80,.55)' : 'rgba(52,56,50,.9)'; g.fillRect(i * 85.33, 0, i % 3 ? 4 : 8, 1024); g.fillStyle = 'rgba(255,252,244,.4)'; g.fillRect(i * 85.33 + (i % 3 ? 4 : 8), 0, 3, 1024); } g.fillStyle = 'rgba(70,66,58,.6)'; g.fillRect(0, 0, 1024, 5); }, { aniso: 16 });
/** Hospital front: six bays of 1.6 m by four floors of 3.5 m, white panels between blue glass. */
const front = () => canvasTex(1024, 1024, g => { const r = rng(46), w = 1024 / 6; g.fillStyle = '#e9ebeb'; g.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const x = i * w + w * .4, y = j * 256, q = g.createLinearGradient(0, y, 0, y + 256), k = r(); q.addColorStop(0, `rgb(${50 + k * 26 | 0},${74 + k * 30 | 0},${112 + k * 30 | 0})`); q.addColorStop(1, `rgb(${74 + k * 34 | 0},${102 + k * 34 | 0},${142 + k * 30 | 0})`); g.fillStyle = q; g.fillRect(x, y + 10, w * .6, 240); g.fillStyle = 'rgba(28,40,60,.55)'; g.fillRect(x, y + 10, w * .6, 26); if (r() < .4) { g.fillStyle = 'rgba(222,226,226,.75)'; g.fillRect(x + 6, y + 40, w * .6 - 12, 24 + r() * 70); } g.fillStyle = '#93a3b4'; g.fillRect(x, y + 168, w * .6, 7); g.fillStyle = '#4c5b72'; g.fillRect(x, y + 176, w * .6, 74); g.fillStyle = 'rgba(40,48,58,.55)'; g.fillRect(x - 3, y + 10, 5, 240); g.fillStyle = '#c3c8ca'; g.fillRect(i * w, y, w, 7); } stains(g, r, 1024, 1024, 26, .05); }, { aniso: 16 });

const BAND = r2(0, 884, 1200, 108), VIA = [r2(1310, 884, 108, 108), r2(1206, 884, 100, 108)], DOWN = r2(1424, 884, 420, 104), RUN = r2(1850, 884, 100, 60), NOGO = r2(1956, 884, 88, 104);
const extra = (g: G2) => {
  g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#e2522c'; g.fillRect(0, 884, 420, 108); g.fillStyle = '#eceae4'; g.fillRect(420, 884, 470, 108); g.fillStyle = '#5b5c60'; g.fillRect(890, 884, 310, 108); g.fillStyle = '#fff'; g.font = '700 48px Arial, sans-serif'; g.fillText('Ramón y Cajal', 40, 938, 350);
  g.font = '500 15px Arial, sans-serif'; for (const [y, c] of [[918, '#d5202c'], [948, '#6f7072']] as const) { g.strokeStyle = c; g.lineWidth = 6; g.beginPath(); g.moveTo(450, y); g.lineTo(860, y); g.stroke(); for (let x = 456; x < 860; x += 33) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); g.strokeStyle = '#444'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#777'; g.fillRect(x - 9, y + 10, 18, 3); } }
  const arrow = (x: number, y: number, a: number, k = 1) => { g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = '#fff'; g.lineWidth = 8 * k; g.beginPath(); g.moveTo(24 * k, 0); g.lineTo(-24 * k, 0); g.moveTo(-6 * k, -18 * k); g.lineTo(-24 * k, 0); g.lineTo(-6 * k, 18 * k); g.stroke(); g.restore(); };
  arrow(936, 938, 0, .9); g.fillStyle = '#fff'; g.font = '700 42px Arial, sans-serif'; g.fillText('Salida/Exit', 976, 940, 210);
  for (const [n, x, w] of [['1', 1310, 108], ['2', 1206, 100]] as const) { g.fillStyle = '#c0242c'; g.fillRect(x, 884, w, 108); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '700 82px Arial, sans-serif'; g.fillText(n, x + w / 2, 942); } g.textAlign = 'left';
  g.fillStyle = '#26292c'; g.fillRect(1424, 884, 420, 104); arrow(1462, 936, -Math.PI / 2); emblem(g, 1526, 936, 24, '#ffffff', '#26292c'); g.fillStyle = '#fff'; g.font = '700 50px Arial, sans-serif'; g.fillText('Salida/Exit', 1564, 938, 260);
  g.fillStyle = '#138a4e'; g.fillRect(1850, 884, 100, 60); g.fillStyle = '#fff'; g.fillRect(1862, 892, 26, 44); g.beginPath(); g.arc(1918, 900, 6, 0, 7); g.fill(); g.lineWidth = 7; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(1914, 908); g.lineTo(1908, 922); g.lineTo(1922, 934); g.moveTo(1908, 922); g.lineTo(1896, 932); g.moveTo(1900, 912); g.lineTo(1928, 914); g.stroke();
  g.fillStyle = '#c9242e'; g.fillRect(1956, 884, 88, 104); g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.arc(1978, 912, 14, 0, 7); g.moveTo(1968, 902); g.lineTo(1988, 922); g.stroke(); g.fillStyle = '#fff'; for (let i = 0; i < 6; i++) g.fillRect(i < 2 ? 2000 : 1964, 900 + i * 14, i < 2 ? 36 : 70, 5);
};

export function* ramonYCajal(e: Env): Generator<void, void> {
  const w = east(e, { name: 'Ramón y Cajal', lines: ['C7', 'C8'], way: 'Salida  Hospital', shops: [['Cafetería', '#5a2f2a', '#f3e7cf'], ['Prensa', '#1f4d3f', '#f4f1e4']], extra }), { b, tf, q } = e, { span, rbox, box, sign, face, sw, quad, G, plant, pipe, add, T } = w, F = q > 1, base = e.own!;
  yield;
  e.own = u => { const M = (map: THREE.Texture, roughness: number, o: THREE.MeshStandardMaterialParameters = {}) => { const m = bake(new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness, ...o }), u); m.addEventListener('dispose', () => map.dispose()); return m; }; return { ...base(u), pave: M(asphalt(), .82), edge: M(edge(), .85), trk: M(stones(), 1), rtl: M(tiles(), .3), rcp: M(panels(), .92), rfr: M(front(), .24, { metalness: .18 }) }; };
  yield;
  const one = platAt(e, 4.4, 40), two = platAt(e, -9, 60), sd = tf.s; // platforms 1 and 2
  yield;
  if (two) { // the house stands on platform 2: paving, furniture and passengers stay in front of its wall
    const x = tf.d(WALL), [h0, h1] = tf.ra([-60, END]), l = two.L, r = two.R, in_ = (a: number) => a >= h0 && a <= h1; if (sd > 0) two.L = a => (in_(a) ? x : l(a)); else two.R = a => (in_(a) ? x : r(a));
    two.mid = a => (two.L(a) + two.R(a)) / 2; const ln = two.line; two.line = a => (in_(a) ? x + sd * .55 : ln(a)); two.w = 5.7;
  }
  yield;
  e.solid.push({ a0: tf.ra([-40, END])[0], a1: tf.ra([-40, END])[1], d0: tf.rd([-30, WALL])[0], d1: tf.rd([-30, WALL])[1] });
  // ---- canopy of platform 1: pale sheet, cream beams rising to the track, posts at the back
  yield;
  roof(e, one, [21, 101], { prof: [[0, H + 4.25], [1, H + 3.1]], th: .1, post: 'round', t: [.95], pitch: 4.6, paint: CREAM, edge: rgb(0xc9c3b2), edgeH: .14, topCol: rgb(0x9b9c98), botCol: [.86, .93, 1], bot: 'corr', light: 'dash', rib: .24 });
  yield;
  if (one && q) for (const t of [.12, .34, .56, .78]) sw('paint', () => { const d = 1.9 + (6.75 - 1.9) * t, y = H + 4.25 - 1.15 * t - .13; return [[d + .04, y - .07], [d - .04, y - .07]]; }, 22, 100, { col: CREAM });
  // ---- stair holes of the passage below the tracks, one on each platform
  yield;
  for (const [p, d, dir, c, W] of [[one, 5, -1, P.red, 1.7], [two, -9.75, 1, P.steel, 1.6]] as const) if (p) { const [a0, a1] = tf.ra([HOLE[0], HOLE[1]]), D = tf.d(d); p.holes.push({ a0, a1, d0: D - W / 2, d1: D + W / 2 }); subway(b, p, D, a0, a1, (dir * sd) as 1 | -1, W, false, c); w.busy(d, (HOLE[0] + HOLE[1]) / 2, W / 2 + .15, 3.4); }
  yield;
  { const a = HOLE[1] + .1; for (const d of [4.1, 5.9]) rbox('paint', d, H, a, .16, 1.15, .16, P.red, .03); sign(['E', 6.45, H + .72, a, .98, .3], DOWN, .8, P.dark, .06); sign(['W', 6.45, H + .72, HOLE[0] - .1, .98, .3], DOWN, .8, P.dark, .06); w.busy(6.5, a, .5, .3); }
  // ---- long house on platform 2
  yield;
  const L0 = -40, L1 = 95.5, y0 = -2.6, wl = (m: string, d: number, lo: number, hi: number, a0: number, a1: number, col: RGB, vs: number, f = 1) => sw(m, () => (f > 0 ? [[d, hi], [d, lo]] : [[d, lo], [d, hi]]), a0, a1, { col, vs, wall: true });
  yield;
  wl('rtl', WALL, H, H + 4.2, L0, L1, [1, 1, .98], 1 / 4.4); wl('paint', WALL + .03, H, H + .14, L0, L1, rgb(0x4c4f4e), 1); wl('rcp', WALL, H, H + 5.6, L1, END, [1, .985, .95], 1 / 4.8);
  // deep fascia of red sheet, its soffit and the flat roof behind it
  yield;
  const FT = H + 4.75, FB = H + 3.6; if (q) sw('corr', () => [[FAS, FT], [FAS, FB]], L0 - .3, L1, { col: RED, vs: 1, wall: true }); else sw('paint', () => [[FAS, FT], [FAS, FB]], L0 - .3, L1, { col: RED });
  yield;
  sw('paint', () => [[WALL - .3, FT + .02], [WALL - .3, FT + .1], [FAS + .04, FT + .1], [FAS + .04, FT - .02], [FAS - .02, FT - .02]], L0 - .3, L1, { col: rgb(0x96463c) }); sw('slat', () => [[FAS, FB], [WALL, FB]], L0 - .3, L1, { col: rgb(0x8f8d86), vs: 1 }); sw('paint', () => [[FAS + .02, FB + .1], [FAS + .02, FB - .02], [FAS - .1, FB - .02]], L0 - .3, L1, { col: rgb(0x5c2226) });
  yield;
  const BK: [number, number, number][] = [[L0, 5.5, -24], [5.5, 50.5, -30], [50.5, 78, -34], [78, 111, -31], [111, END, -26.5]];
  yield;
  for (const [a0, a1, d] of BK) { const top = a1 > 111 ? H + 5.6 : FT - .1; sw('conc', () => [[d, top], [WALL, top]], a0, a1, { col: rgb(0x9a9890), vs: .3 }); wl('rcp', d, y0, top + .35, a0, a1, [.98, .97, .94], 1 / 4.8, -1); wl('rcp', d + .25, top - .1, top + .35, a0, a1, [.9, .9, .87], 1 / 4.8); }
  yield;
  for (const [a, d0, d1, f] of [[L0, -24, WALL, -1], [5.5, -30, -24, -1], [50.5, -34, -30, -1], [78, -34, -31, 1], [111, -31, -26.5, 1], [END, -26.5, WALL, 1]] as const) { const t = Math.abs(a) > 111 ? H + 5.95 : FT + .25, L = (d1 - d0) / 4.8; if (f > 0) quad('rcp', [d1, y0, a], [d0, y0, a], [d0, t, a], [d1, t, a], { col: [.98, .97, .94], uv: [0, y0 / 4.8, L, t / 4.8] }); else quad('rcp', [d0, y0, a], [d1, y0, a], [d1, t, a], [d0, t, a], { col: [.98, .97, .94], uv: [0, y0 / 4.8, L, t / 4.8] }); }
  yield;
  for (const f of [L0 - .3, L1]) { const k = f < 0 ? 0 : 1, A: P3[] = [[WALL, FB, f], [FAS, FB, f], [FAS, FT + .1, f], [WALL, FT + .1, f]]; k ? quad('paint', A[1], A[0], A[3], A[2], { col: RED }) : quad('paint', A[0], A[1], A[2], A[3], { col: RED }); }
  // higher hall towards the hospital, vents and cooling units
  yield;
  sw('conc', () => [[-28.4, H + 7.4], [-17.4, H + 7.4]], 6, 94, { col: rgb(0xa5a39b), vs: .3 }); wl('win', -17.5, FT, H + 7.1, 6, 94, rgb(0x33434c), 1); wl('win', -28.3, FT, H + 7.1, 6, 94, rgb(0x33434c), 1, -1); for (const d of [-17.4, -28.4]) { const f = d > -20 ? 1 : -1; sw('paint', () => (f > 0 ? [[d, H + 7.45], [d, H + 7.02], [d - .3, H + 7.02]] : [[d + .3, H + 7.02], [d, H + 7.02], [d, H + 7.45]]), 5.8, 94.2, { col: RED }); }
  yield;
  for (const a of [6, 94]) { const s = a > 50 ? 1 : -1, A: P3[] = [[-28.4, FT - .1, a], [-17.4, FT - .1, a], [-17.4, H + 7.45, a], [-28.4, H + 7.45, a]]; s < 0 ? quad('rcp', A[0], A[1], A[2], A[3], { col: P.white, uv: [0, 0, 2, .6] }) : quad('rcp', A[1], A[0], A[3], A[2], { col: P.white, uv: [0, 0, 2, .6] }); }
  yield;
  for (let i = 0; i < (q ? 9 : 3); i++) { const a = -31 + i * 14.5; add('paint', rodT, -13.4, FT, a, { sc: [.16, .75, .16], col: rgb(0xb9bdbd) }); add('paint', rodT, -13.4, FT + .75, a, { sc: [.27, .12, .27], col: rgb(0xa7acac) }); if (i % 3 === 1) { rbox('paint', -14.6, FT, a + 5, 1.2, 1, 2, rgb(0xc3c6c3), .04); box('slat', -13.97, FT + .15, a + 5, .03, .7, 1.7, rgb(0x6b7071), { us: 2 }); } }
  // wall furniture: posts, grilles, benches, bins, posters, signs, lamps and a run of green pipes
  yield;
  for (let a = L0 + 3, i = 0; a < L1; a += 8.8, i++) { rbox('paint', WALL + .16, H, a, .17, FB - H, .17, rgb(0x43483f), .02); w.busy(WALL + .16, a, .2, .2); void i; }
  yield;
  const grille = (a: number, L: number) => { const y = H + 1.32; box('paint', WALL + .03, y, a, .04, .86, L, rgb(0x596059)); if (q) for (let z = -L / 2 + .06; z < L / 2; z += F ? .115 : .23) box('paint', WALL + .1, y + .05, a + z, .05, .74, F ? .055 : .11, P.white); else box('paint', WALL + .09, y + .05, a, .04, .74, L - .1, rgb(0xc9ccc9)); for (const k of [0, .8]) box('paint', WALL + .1, y + k, a, .09, .06, L, k ? JOINT : P.white); };
  yield;
  for (let a = L0 + 8.4, i = 0; a < L1 - 4; a += 8.8, i++) { if (i !== 1 && i !== 10 && i !== 14) grille(a - (i % 2 ? .6 : -.4), i % 3 ? 3.7 : 5.2); if (i % 5 === 2) sign(['S', WALL + .12, H + 2.62, a - 1.6, .5, .3], RUN, 1.1, P.white, .03); }
  yield;
  for (const a of [-19, 14, 41, 77]) { sign(['S', WALL + .14, H + 2.52, a, 5.4, .43], BAND, .9, P.dark, .05); sign(['S', WALL + .16, H + 2.7, a - 3.2, .62, .62], VIA[1], .9, P.red, .06); e.wall.push({ p: two!, a: tf.a(a), w: 6.4 }); }
  yield;
  for (const a of [-6, 26, 88]) { rbox('paint', WALL + .08, H + 1.7, a, .12, 1.8, 1.3, rgb(0x5f1d22), .02); face('wsg', 'S', WALL + .15, H + 2.6, a, 1.12, 1.6, { uv: V.post2, lit: .7 }); } sign(['E', FAS + .5, FB - .5, L0 + 1, .8, .8], VIA[1], .9, P.red, .1); sign(['W', FAS + .5, FB - .5, L0 + .94, .8, .8], VIA[1], .9);
  yield;
  for (const a of [-29, -12, 6, 20, 33, 46, 66, 84]) for (const z of [-1.1, 1.1]) { const d = WALL + .72, k = a + z; for (const s of [-.75, .75]) { box('paint', d, H, k + s, .4, .42, .06, rgb(0x9b9f9c)); box('paint', d - .2, H + .42, k + s, .05, .45, .06, rgb(0x9b9f9c)); } for (const y of [0, .15, .3]) rbox('paint', d - .16 + y, H + .42, k, .12, .05, 1.9, rgb(0xe8e2d4), .012); for (const y of [.62, .8]) rbox('paint', d - .24, H + y, k, .04, .13, 1.9, y > .7 ? rgb(0xe8e2d4) : rgb(0xb99c74), .012); if (z > 0) { add('paint', rodT, d, H, k + 1.6, { sc: [.19, .92, .19], col: rgb(0xa3a8a8) }); add('paint', rodT, d, H + .92, k + 1.6, { sc: [.15, .015, .15], col: P.dark }); } w.busy(d, k, .45, 1.2); }
  yield;
  if (q) { for (const y of [.42, 1.02]) sw('paint', () => [[WALL + .2, H + y + .035], [WALL + .24, H + y], [WALL + .2, H + y - .035]], 61, 74, { col: JOINT, smooth: true }); for (let a = 61; a <= 74; a += 2.6) pipe([[WALL + .19, H + .02, a], [WALL + .19, H + 1.05, a]], .03, JOINT, 8); }
  yield;
  { const [x, z] = tf.ra([L0, L1]); b.addLamp({ d: tf.d(-9.6), y: FB - .1, a0: x, a1: z, i: 1 }); for (let a = L0 + 3; a < L1 - 1; a += F ? 5 : 10) rbox('paint', -9.7, FB - .07, a, .15, .06, 1.4, [1, 1, .97], .02, 2.5); }
  yield;
  if (two) e.covers.push({ p: two, a0: tf.ra([L0, L1])[0], a1: tf.ra([L0, L1])[1], y: FB });
  // far end: grooved wall with its long grille, notice on a white post
  yield;
  grille(100.6, 7.4); grille(109.4, 7.4); sign(['S', WALL + .14, H + 2.52, 101.4, 6.2, .5], BAND, .9, P.dark, .05); sign(['S', WALL + .13, H + 1.72, 113.9, .5, .56], NOGO, .9, P.red, .04); rbox('paint', -9.1, H, 115.4, .09, 3.4, .09, P.white, .02); w.busy(-9.1, 115.4, .2, .2); if (q) for (const a of [104, 122]) { rbox('paint', -13.6, H + 5.6, a, 1.3, 1, 2.2, rgb(0xd2d3cd), .05); box('slat', -12.93, H + 5.75, a, .03, .7, 1.8, rgb(0x73797a), { us: 2 }); }
  // ---- platform 1: side entrance from the street, end of the platform with mirror board and signal, third track
  yield;
  w.hall({ a: [-32.2, -22.2], d: [7.3, 10.4], y: H, h: 3, low: -.6, sides: { N: 'glass', S: 'band', E: 'wall', W: 'wall' }, col: rgb(0x77838c), mat: 'plaster', frame: rgb(0x4b545b), roof: rgb(0x59636b), th: .34, bay: 1.7, seed: 5, plant: false, doors: [{ dir: 'N', at: -25, w: 2.2 }] }); sign(['N', 6.83, H + 3.17, -27.2, 5, .3], V.red, .95); { const [x, z] = tf.ra([-37.6, -21.8]), [u, v] = tf.rd([7.3, 10.6]); e.solid.push({ a0: x, a1: z, d0: u, d1: v }); }
  yield;
  { const a = 106; rbox('paint', 5.6, H, a, .1, 2.5, .1, rgb(0x8d9393), .02); rbox('paint', 5.6, H + 2.35, a, 1.06, 1.36, .12, rgb(0xc4c7c4), .03); face('paint', 'W', 5.6, H + 3.03, a - .065, .92, 1.2, { col: rgb(0x20252a) }); face('paint', 'E', 5.6, H + 3.03, a + .065, .92, 1.2, { col: rgb(0x3a3f42) }); w.busy(5.6, a, .7, .4); }
  yield;
  w.fence([6.62, -118.6], [6.62, -38], 1.9, P.steel, H); w.fence([6.68, -21], [6.72, 82], 1.9, P.steel, H); if (one) sw('paint', () => [[2.98, H + .006], [3.16, H + .006]], 4, 98, { col: rgb(0x8f8b86) });
  yield;
  const td = (a: number) => 9.1 + 0 * w.ease((a - 100) / 40) - 8.95 * w.ease((a - 142) / 105), A0 = 86, A1 = 222;
  yield;
  { const [x, z] = tf.ra([A0 - 2, A1]), u = (k: number) => (a: number) => tf.d(td(sd > 0 ? a - tf.a(0) : tf.a(0) - a) + k * sd); e.floors.push({ a0: x, a1: z, lo: u(-1.4), hi: u(2.6) });
    sw('wtar', a => [[td(a) + 1.7, -.42], [td(a) + 2.6, Math.max(-.3, G2(td(a) + 2.6, a)) + .05]], A0 - 2, A1, { col: rgb(0xb79d74), vs: .4 }); sw('trk', a => [[td(a) - 2, -.62], [td(a) - 1.35, -.18], [td(a) + 1.35, -.18], [td(a) + 1.9, -.5]], A0, A1, { vs: .5, col: [1.05, 1, .95] });
    for (const s of [-.835, .835]) sw('paint', a => { const d = td(a) + s; return [[d + .036, -.12], [d + .036, 0], [d - .036, 0], [d - .036, -.12]]; }, A0 + 2, A1, { col: rgb(0x7b6a5c) }); if (q) for (let a = A0 + 1; a < 206; a += F ? .62 : 1.24) box('conc', td(a), -.22, a, 2.5, .09, .24, rgb(0xa9a39a)); rbox('paint', td(A0), .6, A0 + 1.2, 2.2, .35, .25, P.red, .03); for (const s of [-.75, .75]) rbox('paint', td(A0) + s, -.15, A0 + 1.2, .16, 1, .2, P.dark, .02); }
  yield;
  function G2(d: number, a: number) { return e.ground(tf.d(d), tf.a(a)); }
  // dry bank and pines beyond the third track, shrubs behind the platform
  yield;
  if (q) for (let a = -112, i = 0; a < 200; a += 3.1, i++) { const k = (i * 7) % 11, d = 8.8 + (k % 4) * .7 + (a > 82 ? 4.4 : 0), g = G2(d, a); if (a > -40 && a < -16) continue; if (k < 7) plant('bush', d, g - .1, a, k % 3 ? P.olive : P.leaf, [.8 + k * .08, .6 + k * .1, 1.2]); else plant('tuft', d, g, a, rgb(0xb2a261), 1 + k * .06); if (k === 5) plant('tree', d + 4.6, G2(d + 4.6, a), a, rgb(0x5f7442), 1.05 + (i % 3) * .16); }

  // ================ the hospital, on straight axes
  yield;
  yield* b.sp.rigidly(tf.a(0), function* () {
    const WHITE = rgb(0xe8eae9), r = rng(77);
    /** Tall block from A to B (left to right seen from its front), depth D behind it. */
    yield;
    const block = (A: [number, number], B: [number, number], D: number, lo: number, hi: number, fins = true) => {
      const L = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L, at = (u: number, v: number): [number, number] => [A[0] + ux * u + uz * v, A[1] + uz * u - ux * v], c = [at(0, 0), at(L, 0), at(L, -D), at(0, -D)], y = (p: [number, number], h: number): P3 => [p[0], h, p[1]];
      for (let i = 0; i < 4; i++) { const p = c[i], n = c[(i + 1) % 4], l = i % 2 ? D : L, nb = Math.max(1, Math.round(l / 9.6)), z = i % 2 ? .5 : 1; void z; quad('rfr', y(p, lo), y(n, lo), y(n, hi), y(p, hi), { col: i % 2 ? [.92, .93, .95] : [1, 1, 1], uv: [0, lo / 14, nb, hi / 14] }); }
      const m = at(L / 2, -D / 2), top = [y(c[0], hi), y(c[1], hi), y(c[2], hi), y(c[3], hi)]; quad('conc', top[0], top[1], top[2], top[3], { col: rgb(0x9c9b96), uv: [0, 0, L / 5, D / 5] }); for (let i = 0; i < 4; i++) { const p = c[i], n = c[(i + 1) % 4]; w.beam('paint', y(p, hi + .35), y(n, hi + .35), .5, .9, WHITE); } if (q) { rbox('paint', m[0], hi, m[1], 7, 3.2, 11, rgb(0xd8dad7), .05); box('slat', m[0], hi + 3.2, m[1], 5, 1, 8, rgb(0x8b9091), { us: 1 }); }
      const nb = Math.max(1, Math.round(L / 9.6)) * 6, bw = L / nb, fl = Math.floor((hi - lo) / 3.5); if (F && fins) for (let i = 0; i <= nb; i++) { const [d, a] = at(Math.min(L, i * bw + bw * .2), .12); w.beam('paint', [d, lo, a], [d, hi, a], bw * .34, .26, WHITE); }
      // some rooms are lit after dark
      const y0 = Math.ceil(lo / 3.5) * 3.5; for (let i = 0; i < nb; i++) for (let j = 0; j < fl; j++) { if (r() > (q ? .2 : .07)) continue; const p = at((i + .44) * bw, .04), n = at((i + .98) * bw, .04), h = y0 + j * 3.5 + 1.15; if (h + 2 > hi) continue; quad('paint', y(p, h), y(n, h), y(n, h + 1.5), y(p, h + 1.5), { col: r() < .5 ? rgb(0x8fa3b6) : rgb(0xb9b6a8), lit: .95 }); }
    };
    yield;
    const g = Math.min(G(-58, -30), G(-58, 30)) - 1;
    // main slab, white stair tower, turned block to the left, lower blocks behind
    yield;
    block([-76, -48], [-76, 72], 15, g + 9, 43.5); span('rcp', [-93, -70], [g, 48], [-58.5, -48.3], [1.05, 1.06, 1.06], { us: 1 / 9.6 }); for (const z of [-56, -51]) box('win', -69.95, 12, z, .1, 32, .7, rgb(0x33485f)); block([-95, -124], [-111, -60], 15, g, 41, true); block([-128, -30], [-128, 46], 14, g + 9, 36, false); block([-118, 62], [-118, 100], 30, g, 30, false);
    // broad lower floors with bands of windows
    yield;
    for (const [d, a, h] of [[[-104, -57.6], [-56, 53], 11], [[-140, -104], [-60, 60], 11], [[-94, -70], [53, 74], 11], [[-100, -70], [-84, -57], 9]] as [[number, number], [number, number], number][]) w.bld({ a, d, y0: g, h, floors: 3, wall: 'panel', tint: WHITE, win: 'band', trim: rgb(0xc9cccb), roof: 'flat' });
    // entrance roof and the forecourt
    yield;
    { const y = G(-52, -2); span('paint', [-57.6, -48.4], [y + 4.3, y + 4.9], [-13, 8.6], WHITE); span('slat', [-57.4, -48.6], [y + 4.26, y + 4.3], [-12.8, 8.4], rgb(0xcfcfc8), { us: .8 }); for (const a of [-11.5, -2.2, 7.1]) add('paint', rodT, -49.4, y - .2, a, { sc: [.2, 4.6, .2], col: WHITE }); for (let a = -10; a < 8; a += 4) box('paint', -52, y + 4.2, a, .2, .06, 1.6, [1, 1, .96], { lit: 2.4 }); for (const d of [-48.35]) sign(['S', d, y + 4.6, -2.2, 7, .44], V.name, .8); w.sheet('wsl', [-24, 20], [-57, -45.6], rgb(0xc6c2b8), .5); w.shelter(-41.6, -24, -1); w.shelter(-41.6, 16, -1); w.folk(-47, G(-47, 3) + .06, 3, 1.5, [-46.4, -14]); w.folk(-50, G(-50, -4) + .06, -4, 0); w.folk(-41, G(-41, -21) + .1, -21, 1.4); w.folk(-40.8, G(-40.8, 14) + .1, 14, 1.6); }
    yield;
    w.sheet('wtar', [-72, 86], [-45.4, -38.2], P.tar, .4); w.sheet('wsl', [-72, 2], [-38.2, -31.2], rgb(0xb9b5aa), .5, { up: .09 }); w.sheet('wsl', [44, 78], [-38.2, -35.4], rgb(0xb9b5aa), .5, { up: .09 }); w.kerb([-38.2, -72], [-38.2, 78], (d, a) => G(d, a) + .03); w.kerb([-45.5, -72], [-45.5, 86], (d, a) => G(d, a) + .03); w.sheet('wsl', [-72, -24], [-52, -45.6], rgb(0xb9b5aa), .5); w.sheet('wsl', [20, 86], [-52, -45.6], rgb(0xb9b5aa), .5); for (let a = -64; a < 78; a += 6.4) if (Math.abs(a - 5) > 12 && (q || a % 3 < 1)) w.car(-39.4, G(-39.4, a) + .06, a, 0, Math.abs(Math.round(a * 3)) % 11, 1, 0);
    yield;
    for (const [d, a, k] of [[-30.5, -34, 1.1], [-31, -24, .9], [-30, -10, 1.05], [-33.5, 4, .9], [-43.6, 30, 1], [-43.6, 44, 1.15], [-43.5, -36, 1.1], [-45, -50, 1.2], [-52, -66, 1.3], [-39, 84, 1.1], [-41, 94, .95]] as [number, number, number][]) w.tree(d, a, k); for (const a of [-40, -8, 26, 58]) w.lamp(-36.8, a, undefined, 7, 'arm', -1); for (let a = -30; a < 50; a += 5.4) if (q) plant('bush', -29 - (a > 5 ? 5 : 0), G(-30 - (a > 5 ? 5 : 0), a), a, P.leaf, [1, .8, 1.6]);
    // station entrance on the hospital side
    yield;
    const D = -30.3, y = Math.max(-1.6, G(D - 1, 14)); w.shop('N', D, 24, 6, y, 0, RED); w.shop('N', D, 32.4, 5, y, 1, JOINT); face('win', 'N', D - .06, y + 1.6, 12, 8, 3.1, { col: rgb(0x2c3a42) }); for (let k = 0; k <= 4; k++) rbox('paint', D - .1, y, 8 + k * 2, .12, 3.2, .12, P.frame, .02); span('paint', [D - 3, D], [y + 3.3, y + 3.62], [7, 17], RED); sign(['N', D - 3.02, y + 3.46, 12, 7.6, .3], V.red, .95); sign(['N', D - .1, y + 5.2, 12, 1.5, 1.5], V.ring, .95, P.totem, .16); w.totem(-36.4, 5.4); w.sheet('wsl', [2, 44], [-36, -31.2], rgb(0xbdb9ae), .5); w.folk(-33, G(-33, 15) + .06, 15, .4, [-34.6, 34]); w.folk(-33.4, G(-33.4, 28) + .06, 28, 2);
  });
  yield;
  void T;
}
