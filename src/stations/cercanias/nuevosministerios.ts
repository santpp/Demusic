import * as THREE from 'three';
import { type Builder, type P3, type RGB, bevT, boxT, latheT, merge, rgb, rng } from './geo';
import { hall, lightLine } from './arch';
import { C, ad, lift, stairs } from './kit';
import { U } from './signs';
import { type Env, viaNo } from './furnish';
import { bake, canvasTex } from './tex';
import { emblem, face, pill } from '../../world/screens';
import { west } from './west';

/* Nuevos Ministerios, after the operator's own photographs. One broad platform between two pairs of tracks and one outside each pair. In the
 * middle a tall hall with a dark blue ceiling on mushroom columns, crossed by a footbridge; beyond raw concrete arches a vault over each pair of
 * tracks. Which end has the red flat ceiling, and the exact place of the arches, are estimates. */
const RED = rgb(0xd3252b), WHITE = rgb(0xf1f1ee), BLUE = rgb(0x1e2f5c), RAW = rgb(0xa39c8e), DARK = rgb(0x2a2d30), STAIN = rgb(0xc3c6c8), CONE = rgb(0xd9d8d0), GREEN = rgb(0x44703f), GUIDE = rgb(0x83868a);
/** Limits across the station: outer walls, central pier, red ceiling, bridge landing. */
const L0 = -11.62, R0 = 30.8, PIER = [8.4, 10.9], FLAT = [4.4, 14.9], H = 42, END = 104, P0 = .68, TOP = 10.6, DECK = 6.6, MID = 9.65;

/** Escalator: steel or painted cladding, glass sides, black handrails with turned ends. dir = 1 climbs ahead. Route frame. */
export function escalator(b: Builder, d: number, a: number, dir: number, y0: number, y1: number, w: number, clad: RGB = STAIN, mat = 'metal') {
  const E = a + dir * (y1 - y0) * 1.75, z = (t: number, x: number, o: number): P3 => [d + x, y0 + (y1 - y0) * t + o, a + (E - a) * t], W = w / 2, Q = (m: string, A: P3, B: P3, D: P3, F: P3, f: boolean, col: RGB) => (f ? b.quad(m, A, B, D, F, { col }) : b.quad(m, B, A, F, D, { col })), n = b.q > 1 ? Math.round((y1 - y0) / .2) : 0, up = dir > 0;
  if (n) for (let i = 0; i < n; i++) { const p = z(i / n, 0, 0), r = z((i + 1) / n, 0, 0), l = d - W + .1, k = d + W - .1; Q('paint', [l, p[1], p[2]], [k, p[1], p[2]], [k, r[1], p[2]], [l, r[1], p[2]], up, rgb(0x2b2e30)); Q('paint', [l, r[1], p[2]], [k, r[1], p[2]], [k, r[1], r[2]], [l, r[1], r[2]], up, rgb(0x62666a)); } else Q('paint', z(0, -W, .03), z(0, W, .03), z(1, W, .03), z(1, -W, .03), up, rgb(0x54585b));
  Q(mat, z(0, W, -.5), z(0, -W, -.5), z(1, -W, -.75), z(1, W, -.75), up, clad);
  for (const x of [-W, W]) { const o = Math.sign(x), f = (o > 0) === up, i = x - o * .1; Q(mat, z(0, x, -.5), z(1, x, -.75), z(1, x, .16), z(0, x, .16), f, clad); Q('metal', z(0, i, .02), z(1, i, .02), z(1, i, .16), z(0, i, .16), !f, STAIN); Q('metal', z(0, i, .16), z(1, i, .16), z(1, x, .16), z(0, x, .16), !f, STAIN);
    const g = x - o * .05, u = dir * .9; b.quad('glass', z(0, g, .16), z(1, g, .16), z(1, g, .92), z(0, g, .92), { col: C.glass }); const h: P3 = [d + g, y0 + .95, a], t: P3 = [d + g, y1 + .95, E]; b.pipe('paint', [[h[0], y0 + .3, a - u * .9], [h[0], y0 + .55, a - u * 1.12], [h[0], y0 + .82, a - u], h, t, [t[0], y1 + .95, E + u], [t[0], y1 + .6, E + u * 1.2]], .038, { col: C.black, seg: b.q > 1 ? 8 : 5 }); }
  return E;
}
/** Concrete bed of a track without ballast, with a darker strip along the middle. Reference frame. */
export function trackBed(e: Env, w: ReturnType<typeof west>, t: number, a0: number, a1: number, col: RGB, mid: RGB | null, near = true) {
  w.sw('conc', () => [[t - 1.3, -.5], [t - 1.3, -.16], [t, -.16], [t + 1.3, -.16], [t + 1.3, -.5]], a0, a1, { col, vs: .4 }); if (mid) w.sw('paint', () => [[t - .17, -.15], [t + .17, -.15]], a0, a1, { col: mid, step: 10 });
  if (near && e.q > 1) for (let a = Math.max(a0, -70); a < Math.min(a1, 70); a += .6) for (const g of [-.86, .86]) w.face('paint', 'U', t + g, -.148, a, .36, .17, { col: rgb(0x4d4a45) });
}
const coneT = latheT([[.62, 0], [.7, .3], [1.05, .95], [2.05, 1.72], [2.2, 1.86], [2.2, 2.04], [1.2, 2.14], [1.2, 2.4]], 32), shaftT = latheT([[1, 0], [1, .333], [1, .666], [1, 1]], 24), collarT = latheT([[1.02, 0], [1.1, .02], [1.1, .16], [1.02, .18]], 24);

/** Diamonds with track numbers; way-out sign; information strip. */
const atlas = () => canvasTex(1024, 512, g => {
  g.textBaseline = 'middle'; for (let i = 0; i < 8; i++) { const x = i * 128; g.fillStyle = '#f2f1ec'; g.fillRect(x, 0, 128, 128); g.fillStyle = '#d0212a'; g.beginPath(); g.moveTo(x + 64, 8); g.lineTo(x + 120, 64); g.lineTo(x + 64, 120); g.lineTo(x + 8, 64); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `700 62px ${face()}`; g.fillText(String(i + 1), x + 64, 68); }
  const arrow = (x: number, y: number, r: number) => { g.save(); g.translate(x, y); g.rotate(r); g.lineWidth = 8; g.beginPath(); g.moveTo(0, 30); g.lineTo(0, -28); g.moveTo(-20, -8); g.lineTo(0, -30); g.lineTo(20, -8); g.stroke(); g.restore(); };
  g.fillStyle = '#8c9094'; g.fillRect(0, 128, 1024, 128); g.strokeStyle = '#fff'; for (const x of [6, 906]) { g.fillStyle = '#0c8a45'; g.fillRect(x, 138, 112, 108); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `700 25px ${face()}`; g.fillText('SALIDA', x + 56, 222); g.lineWidth = 6; arrow(x + 56, 176, 0); }
  g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = `700 44px ${face()}`; g.fillText('Salida', 300, 166); g.font = `400 30px ${face()}`; g.fillText('Exit', 446, 169); g.font = `500 34px ${face()}`; g.fillText('Pº de la Castellana / Azca', 300, 218); arrow(230, 192, 0); arrow(800, 192, 0);
  g.fillStyle = '#34383d'; g.fillRect(0, 256, 1024, 128); g.fillStyle = '#f4323f'; g.fillRect(0, 256, 128, 128); emblem(g, 64, 320, 46, '#ffffff', '#f4323f'); g.fillStyle = '#fff'; g.font = `700 56px ${face()}`; g.fillText('Nuevos Ministerios', 152, 322, 480); g.textBaseline = 'alphabetic'; let x = 660; for (const l of ['C1', 'C2', 'C3', 'C4', 'C7', 'C8', 'C10']) { pill(g, l, x, 300, 38); x += 50; } g.textBaseline = 'middle';
  g.fillStyle = '#34383d'; g.fillRect(0, 384, 1024, 128); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineWidth = 8; arrow(60, 448, -Math.PI / 2); g.font = `700 50px ${face()}`; g.fillText('Salida', 120, 430); g.font = `400 30px ${face()}`; g.fillText('Exit · Metro · Aeropuerto', 120, 480); g.fillText('Correspondencia', 640, 430); g.font = `700 34px ${face()}`; g.fillText('L6  L8  L10', 640, 478);
}, { repeat: false, aniso: 8 });
/** Polished steel round a column: upright streaks of light and dark, as the shafts mirror the hall. */
const steel = () => canvasTex(512, 64, g => { const L: [number, number][] = [[0, 150], [.05, 214], [.09, 250], [.13, 200], [.2, 120], [.27, 88], [.34, 126], [.4, 196], [.45, 244], [.5, 206], [.58, 130], [.66, 96], [.72, 150], [.77, 238], [.82, 180], [.9, 104], [1, 150]], q = g.createLinearGradient(0, 0, 512, 0); for (const [x, v] of L) q.addColorStop(x, `rgb(${v},${v},${v + 3})`); g.fillStyle = q; g.fillRect(0, 0, 512, 64); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${i % 2 ? '255,255,255' : '30,34,40'},.05)`; g.fillRect((i * 97) % 512, 0, 1 + i % 3, 64); } }, { aniso: 8 });
/** Bare concrete cast on boards, with damp running down from the ceiling and chipped patches; 5 m square. */
const raw = () => canvasTex(1024, 1024, g => { const r = rng(44); g.fillStyle = '#c3c1bc'; g.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 26; i++) { const v = r(); g.fillStyle = `rgba(${v < .5 ? '58,54,48' : '222,217,206'},${.03 + r() * .07})`; g.fillRect(0, i * 39.4, 1024, 39.4); g.fillStyle = 'rgba(48,44,38,.22)'; g.fillRect(0, i * 39.4, 1024, 1.6); } for (let i = 0; i < 60; i++) { const x = r() * 1024, y = r() * 1024, R = 30 + r() * 170; for (const X of [x, x - 1024, x + 1024]) for (const Y of [y, y - 1024, y + 1024]) { const q = g.createRadialGradient(X, Y, 0, X, Y, R); q.addColorStop(0, `rgba(${['52,48,42', '214,210,200', '96,84,66'][i % 3]},.13)`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(X - R, Y - R, R * 2, R * 2); } } for (let i = 0; i < 46; i++) { const x = r() * 1000, w = 3 + r() * 20, h = 120 + r() * 700, q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, `rgba(${i % 4 ? '40,37,32' : '224,220,210'},${.1 + r() * .22})`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x, 0, w, h); } g.fillStyle = 'rgba(34,31,27,.7)'; g.fillRect(0, 0, 3, 1024); for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < .6 ? '40,36,30' : '236,232,222'},${r() * .22})`; g.fillRect(r() * 1024, r() * 1024, 1 + r() * 2, 1 + r() * 2); } }, { aniso: 8 });
const D = (n: number): [number, number, number, number] => [(n - 1) / 8 + .001, .002, n / 8 - .001, .248], WAY: [number, number, number, number] = [.001, .252, .999, .498], STRIP: [number, number, number, number] = [.001, .502, .999, .748], INFO: [number, number, number, number] = [.001, .752, .999, .998];

export function* nuevosMinisterios(e: Env): Generator<void, void> {
  const { b, q, tf } = e, w = west(e), s = tf.s, low = q < 1; b.ambient = .2; e.shell = tf.ra([-END, END]);
  yield;
  e.own = u => ({ nmr: bake(new THREE.MeshStandardMaterial({ map: raw(), vertexColors: true, roughness: .95 }), u), nms: bake(new THREE.MeshStandardMaterial({ map: atlas(), vertexColors: true, roughness: .4 }), u), nmc: bake(new THREE.MeshStandardMaterial({ map: steel(), vertexColors: true, roughness: .28, metalness: .35 }), u) });
  // ---- light lines first: they light everything else
  yield;
  const line = (d: number, y: number, a0: number, a1: number, i: number) => { const [x, z] = tf.ra([a0, a1]); lightLine(b, () => tf.d(d), y, x, z, .15, i, null); w.span('paint', [d - .11, d + .11], [y + .015, y + .11], [a0, a1], rgb(0xc9cbcb), { skip: 'd' }); if (q) for (let a = a0 + 3; a < a1; a += 9) { w.box('paint', d, y + .1, a, .03, .5, .03, DARK); if (q > 1 && d !== MID) w.add('paint', ballT, d + .2, y - .22, a + 2, { col: CONE }); } };
  yield;
  for (const d of [-8.7, 28]) line(d, 4.15, -99, 99, 2.6); for (const d of [2.9, 16.3]) line(d, 4.15, -99, 99, 2.2); line(MID, 4.15, -99, -H, 1.9); line(MID, 4.15, -H, -20.5, 1.9); line(MID, 4.15, 20.5, H, 1.9); for (const d of [6.4, 12.9]) line(d, 5.88, -8.6, 8.6, 1.4);
  yield;
  { const [x, z] = tf.ra([-H, H]); for (const d of [-2.3, 21.4]) b.addLamp({ d: tf.d(d), y: 8.6, a0: x, a1: z, i: .8 }); b.addLamp({ d: tf.d(MID), y: 9, a0: x, a1: z, i: 1.2 }); for (const n of [-1, 1]) for (const d of [-2, 21]) { const [u, v] = tf.ra(n < 0 ? [-36, -30] : [30, 36]); b.addLamp({ d: tf.d(d), y: 8.2, a0: u, a1: v, i: 1.8 }); } }
  // ---- walls and ceilings
  yield;
  const deco = [{ y0: 3.36, y1: 3.95, m: 'paint', col: RED }, { y0: 1.06, y1: 3.36, m: 'panel', col: WHITE, vs: .42 }, { y0: P0, y1: 1.06, m: 'paint', col: DARK }, { y0: -.5, y1: P0, m: 'conc', col: C.grey }];
  yield;
  const arch = (x0: number, x1: number, k = 1) => (d: number) => 3.95 + 3.55 * Math.max(0, Math.sin(Math.PI * Math.max(0, Math.min(1, (d - x0) / (x1 - x0))))) ** .66 * k, N = low ? 12 : 26;
  yield;
  const chamber = (A: [number, number], X: [number, number], ceil: [number, number][], mat: string, col: RGB, bands: typeof deco, out: number, open = 0) => { const [a0, a1] = tf.ra(A), [l, r] = tf.rd(X), o = open * s; hall(b, { a0, a1, wl: () => l, wr: () => r, bands, ceil: s > 0 ? ceil : [...ceil].reverse().map(c => [1 - c[0], c[1]] as [number, number]), ceilMat: mat, ceilCol: col, ceilVs: .8, smooth: ceil.length > 3, portal: out ? [out * s < 0, out * s > 0] : [false, false], portalCol: RAW, tracks: e.tr, openLeft: o < 0, openRight: o > 0 }); };
  yield;
  const curve = (x0: number, x1: number): [number, number][] => { const f = arch(x0, x1); return Array.from({ length: N + 1 }, (_, i) => [i / N, f(x0 + (x1 - x0) * i / N)]); }, LINING = rgb(0xe9e7de);
  yield;
  chamber([H, END], [L0, PIER[0]], curve(L0, PIER[0]), 'slat', LINING, deco, 1); chamber([H, END], [PIER[1], R0], curve(PIER[1], R0), 'slat', LINING, deco, 1);
  yield;
  chamber([-END, -H], [L0, FLAT[0]], curve(L0, FLAT[0]), 'slat', LINING, deco, -1, 1); chamber([-END, -H], [FLAT[1], R0], curve(FLAT[1], R0), 'slat', LINING, deco, -1, -1);
  yield;
  chamber([-H, H], [L0, R0], [[0, TOP], [1, TOP]], 'plaster', BLUE, [{ y0: 3.95, y1: TOP, m: 'slat', col: rgb(0x33363a), vs: .5 }, ...deco], 0);
  // red ceiling over the platform at the southern end, on steel drums
  yield;
  w.sw('panel', () => Array.from({ length: 6 }, (_, i) => [FLAT[1] - (FLAT[1] - FLAT[0]) * i / 5, 4.75]), -END, -H, { col: RED, vs: .3 }); for (const d of FLAT) w.span('conc', [d - .2, d + .2], [3.9, 4.9], [-END, -H], RAW, { us: .25 }); w.wall('panel', [FLAT[1] + .3, -END + .3], [FLAT[0] - .3, -END + .3], -.5, 4.75, WHITE, .42); /* floor from the end of the mapped platform to this wall */ for (const p of e.plats) if (p.island) { const x = s > 0 ? p.a0 : p.a1, z = tf.ra([-END, -END])[0], n = Math.abs(x - z); if ((x - z) * s > .05 && n < 30) { const [d0, d1] = [p.L(x), p.R(x)].map(v => (v - tf.d(0)) * s).sort((u, v) => u - v), A = -END + n + .3; w.span('conc', [d0, d1], [-.5, P0 - .006], [-END, A], C.grey, { us: .25 }); w.land('gran', -END, A, d0, d1, () => P0 - .003, rgb(0xd9d5ca), .5, 3); } } w.face('nms', 'E', MID, 2.9, -END + .34, 5.6, .7, { uv: STRIP, lit: .7 });
  yield;
  for (let a = -48; a > -98; a -= 10) for (const d of [6.5, 12.8]) { const o = { col: STAIN }; w.add('nmc', shaftT, d, P0, a, { sc: [.48, 3.5, .48], ...o }); w.add('paint', shaftT, d, P0 + 3.5, a, { sc: [.485, .57, .485], col: rgb(0x8c1d20) }); if (q) w.add('metal', collarT, d, P0, a, { sc: [.48, 1, .48], ...o }); busy(a, d, .55); }
  // raw concrete end walls of the hall with voussoirs round the arches
  yield;
  const E = (a: number, P: [number, number][], m: string, col: RGB, k = .25) => { const f = a > 0 ? [0, 1, 2, 3] : [1, 0, 3, 2], V = f.map(i => [P[i][0], P[i][1], a] as P3); w.quad(m, V[0], V[1], V[2], V[3], { col, uv: [V[0][0] * k, -V[2][1] * k, V[1][0] * k, -V[0][1] * k] }); };
  yield;
  for (const a of [-H, H]) { const n = a > 0 ? 1 : -1, spans: [number, number][] = a > 0 ? [[L0, PIER[0]], [PIER[1], R0]] : [[L0, FLAT[0]], [FLAT[1], R0]], z = a - n * .02;
    for (const [x0, x1] of spans) { const f = arch(x0, x1), K = low ? 12 : 30; for (let i = 0; i < K; i++) { const u = x0 + (x1 - x0) * i / K, v = x0 + (x1 - x0) * (i + 1) / K; E(a, [[u, f(u)], [v, f(v)], [v, TOP], [u, TOP]], 'nmr', rgb(0xc9c8c4), .2); }
      // arch ring: bare board-marked segments standing out of the wall, with a raised rib every few metres
      const M = low ? 14 : 36, pt = (i: number, o: number): [number, number] => { const d = x0 + (x1 - x0) * (.008 + .984 * Math.max(0, Math.min(1, i / M))), g = (f(Math.min(x1, d + .05)) - f(Math.max(x0, d - .05))) / .1, l = Math.hypot(1, g); return [d - g / l * o, f(d) + o / l]; }, C1: RGB = [.66, .62, .56], Z = a - n * .16, bay = low ? 7 : 6;
      const seg = (i: number, k: number, o0: number, o1: number, z: number, col: RGB) => { const A = pt(i, o0), B = pt(k, o0), X = pt(k, o1), Y = pt(i, o1), F = n > 0 ? [A, B, X, Y] : [B, A, Y, X]; w.quad('nmr', ...F.map(p => [p[0], p[1], z] as P3) as [P3, P3, P3, P3], { col, uv: [.02, i * .16, .19, k * .16] }); const S: P3[] = [[A[0], A[1], z], [A[0], A[1], a + n * .3], [B[0], B[1], a + n * .3], [B[0], B[1], z]], O: P3[] = [[Y[0], Y[1], z], [X[0], X[1], z], [X[0], X[1], a], [Y[0], Y[1], a]]; if (n < 0) { S.reverse(); O.reverse(); } w.quad('nmr', S[0], S[1], S[2], S[3], { col: [col[0] * .8, col[1] * .8, col[2] * .8], uv: [0, i * .16, .1, k * .16] }); w.quad('nmr', O[0], O[1], O[2], O[3], { col, uv: [0, i * .16, .04, k * .16] }); };
      for (let i = 0; i < M; i++) { const t = .86 + ((i * 7919) % 13) / 50; seg(i, i + 1, -.02, .92, Z, [C1[0] * t, C1[1] * t, C1[2] * t]); if (i % bay === bay - 1 && q) seg(i + .8, i + 1.05, -.05, .98, Z - n * .07, [.95, .92, .86]); } }
    if (a > 0) { E(a, [[PIER[0], 3.95], [PIER[1], 3.95], [PIER[1], TOP], [PIER[0], TOP]], 'nmr', rgb(0xc9c8c4), .2); w.face('paint', 'W', MID, 3.65, z, PIER[1] - PIER[0], .6, { col: RED }); w.face('paint', 'W', MID, 2.02, z, PIER[1] - PIER[0], 2.68, { col: DARK }); [-.62, .62].forEach((o, i) => w.face('ads', 'W', MID + o, 2.1, z - .03, 1.05, 1.85, { uv: ad(i + 2), lit: 1.2 })); }
    else E(a, [[FLAT[0], 4.75], [FLAT[1], 4.75], [FLAT[1], TOP], [FLAT[0], TOP]], 'nmr', rgb(0xc9c8c4), .2);
    const T = [...e.tr(0)].sort((x, y) => x - y); T.forEach((t, k) => { const d = t * s + tf.d(0) * -s; if (d < L0 || d > R0) return; const left = [...T].filter(x => { const v = x * s + tf.d(0) * -s; return Math.sign(v - MID) === Math.sign(d - MID) && v < d; }).length === 0, sp = spans[d < MID ? 0 : 1], X = left ? sp[0] + 1.05 : sp[1] - 1.05; w.face('nms', n > 0 ? 'W' : 'E', X, 7.9, a - n * .06, .95, .95, { uv: D(Math.min(8, viaNo(k, T, s, e.via))), lit: .7 }); }); }
  // ---- mushroom columns
  yield;
  for (const a of [-37.5, -22.5, -7.5, 7.5, 22.5, 37.5]) for (const d of [4.9, 14.4]) { w.add('nmc', shaftT, d, P0, a, { sc: [.52, TOP - 2.4 - P0, .52], col: STAIN }); w.add('paint', coneT, d, TOP - 2.4, a, { col: CONE }); if (q) w.add('metal', collarT, d, P0, a, { sc: [.52, 1, .52], col: STAIN }); busy(a, d, .6); }
  yield;
  for (const [d, a, dir] of [[4.9, -20.9, 'E'], [14.4, -20.9, 'E'], [4.9, 20.9, 'W'], [14.4, 20.9, 'W']] as [number, number, string][]) { w.box('paint', d, P0, a, 1.15, 2.35, .22, DARK); w.face('ads', dir, d, P0 + 1.3, a + (dir === 'E' ? .115 : -.115), .98, 1.85, { uv: ad(Math.round(d + a) & 7), lit: 1.35 }); busy(a, d, .65); }
  // ---- footbridge from wall to wall and its landing above the platform
  yield;
  w.span('conc', [L0, R0], [5.95, DECK - .01], [-3, 3], RAW, { us: .25 }); w.span('conc', [3.2, 16.1], [5.96, DECK - .015], [-9, 9], RAW, { us: .25 }); w.land('gran', -3, 3, L0, R0, () => DECK, rgb(0xd9d5ca), .5, 3); for (const x of [-1, 1]) w.land('gran', x < 0 ? -9 : 3, x < 0 ? -3 : 9, 3.2, 16.1, () => DECK, rgb(0xd9d5ca), .5, 3); w.span('paint', [L0, R0], [DECK, DECK + .008], [-.2, .2], GUIDE);
  yield;
  const rail = (A: [number, number], B: [number, number]) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.max(1, Math.round(L / 1.6)); w.beam('paint', [A[0], DECK - .22, A[1]], [B[0], DECK - .22, B[1]], .1, .5, rgb(0xb2382a)); for (let i = 0; i <= n; i++) { const u = i / n; w.beam('paint', [A[0] + (B[0] - A[0]) * u, DECK, A[1] + (B[1] - A[1]) * u], [A[0] + (B[0] - A[0]) * u, DECK + 1.02, A[1] + (B[1] - A[1]) * u], .08, .08, RED); } w.quad('glass', [A[0], DECK + .1, A[1]], [B[0], DECK + .1, B[1]], [B[0], DECK + .85, B[1]], [A[0], DECK + .85, A[1]], { col: C.glass }); w.pipe([[A[0], DECK + 1.06, A[1]], [B[0], DECK + 1.06, B[1]]], .038, STAIN, 8); };
  yield;
  for (const n of [-1, 1]) { rail([L0, 3 * n], [3.2, 3 * n]); rail([16.1, 3 * n], [R0, 3 * n]); rail([3.2, 3 * n], [3.2, 9 * n]); rail([16.1, 3 * n], [16.1, 9 * n]); rail([3.2, 9 * n], [6.6, 9 * n]); rail([12.7, 9 * n], [16.1, 9 * n]);
    const run = (DECK - P0) * 1.75, foot = n * (9 + run); for (const o of [-2.15, 2.15]) escalator(b, tf.d(MID + o), tf.a(foot), -n * s, P0, DECK, 1.55); stairs(b, tf.d(MID), tf.a(foot), (-n * s) as 1 | -1, P0, DECK, 2.3, { glass: true }); const [x, z] = tf.ra([Math.min(9 * n, foot) - .5, Math.max(9 * n, foot) + .5]); block(x - (n * s < 0 ? 1 : 0), z + (n * s > 0 ? 1 : 0), tf.rd([6.4, 12.9]));
    // way out hung over the head of the escalators
    w.box('paint', MID, DECK + 2.6, n * 6.4, 5.2, .66, .14, rgb(0x8c9094)); for (const k of [-1, 1]) { w.face('nms', k > 0 ? 'E' : 'W', MID, DECK + 2.93, n * 6.4 + k * .075, 5.2, .65, { uv: WAY, lit: .8 }); w.box('paint', MID + k * 2.1, DECK + 3.25, n * 6.4, .04, TOP - DECK - 3.25, .04, DARK); } }
  yield;
  lift(b, tf.d(MID), tf.a(0), P0, DECK + 2.9, s > 0 ? 'B' : 'F', RED, 2.2, 2.3); block(tf.a(0) - 1.7, tf.a(0) + 1.7, tf.rd([MID - 1.4, MID + 1.4]));
  yield;
  for (const [d, f] of [[L0, 'S'], [R0, 'N']] as [number, string][]) { const o = f === 'S' ? 1 : -1; w.face('paint', f, d + o * .03, DECK + 1.5, 0, 5.4, 3, { col: rgb(0xf2f0ea), lit: .55 }); w.face('paint', f, d + o * .04, DECK + 3.2, 0, 6.2, .5, { col: RED }); w.face('nms', f, d + o * .06, DECK + 2.55, 0, 4.4, .55, { uv: WAY, lit: .9 }); for (const a of [-2.8, 2.8]) w.box('conc', d + o * .15, DECK, a, .5, 3.1, .5, RAW, { us: .25 }); for (const a of [-1.3, 0, 1.3]) w.box('paint', d + o * .07, DECK, a, .06, 2.2, .06, DARK); }
  // ---- white kiosk with its red band in front of the pier, and the row of turnstiles before it
  yield;
  { const [k0, k1] = [7.5, 11.8], [z0, z1] = [33.5, H], y = P0 + 2.75; w.span('panel', [k0, k1], [P0, y], [z0, z1], WHITE, { us: .42 }); w.span('paint', [k0 - .04, k1 + .04], [y - .42, y + .02], [z0 - .04, z1], RED); w.face('paint', 'U', MID, y + .03, (z0 + z1) / 2, k1 - k0 - .1, z1 - z0, { col: rgb(0xa9aaa8) }); w.span('paint', [k0 - .02, k1 + .02], [P0, P0 + .22], [z0 - .02, z1], DARK); for (const [d, f] of [[k0, 'N'], [k1, 'S']] as [number, string][]) { const o = f === 'S' ? 1 : -1; w.face('ads', f, d + o * .03, P0 + 1.25, 36.4, 1.15, 1.75, { uv: ad(o + 4), lit: 1.1 }); w.box('paint', d + o * .06, P0 + .85, 39.4, .16, .7, .42, RED); w.face('nms', f, d + o * .05, y - .2, 37.8, 2.6, .325, { uv: INFO, lit: .8 }); } w.box('paint', MID, P0, z0 - .03, 1.5, 2.1, .06, rgb(0x59626a)); w.face('nms', 'W', MID, y - .2, z0 - .06, 3, .375, { uv: WAY, lit: .8 }); { const [x, z] = tf.ra([z0, z1]); block(x - .2, z + .2, tf.rd([k0 - .2, k1 + .2])); }
    const g = 28.6; for (let i = 0; i < 6; i++) w.add('paint', q > 1 ? gateT : gate0, 7.9 + i * .7, P0, g); for (const d of [7.35, 11.95]) { for (const z of [g - .7, g + 1.6, z0 - .1]) w.box('paint', d, P0, z, .06, 1.1, .06, STAIN); w.quad('glass', [d, P0 + .1, g - .7], [d, P0 + .1, z0], [d, P0 + 1.05, z0], [d, P0 + 1.05, g - .7], { col: C.glass }); w.pipe([[d, P0 + 1.1, g - .7], [d, P0 + 1.1, z0]], .03, STAIN, 8); } const [x, z] = tf.ra([g - 1, z0]); block(x, z, tf.rd([7.2, 12.1])); }
  // ---- flights in steel cladding from the bridge up through the ceiling to the street hall
  yield;
  for (const [d, n] of [[12.3, 1], [7, -1]] as [number, number][]) { const foot = n * 6; escalator(b, tf.d(d), tf.a(foot), -n * s, DECK, TOP + .05, 1.35); const z = foot - n * (TOP - DECK) * 1.75, x0 = Math.min(z, z + n * 3.4), x1 = Math.max(z, z + n * 3.4); w.span('paint', [d - .85, d + .85], [TOP - .55, TOP], [z - .05, z + .05], RED); w.face('paint', 'D', d, TOP - .012, (x0 + x1) / 2, 1.7, 3.4, { col: rgb(0xf4f3ea), lit: .95 }); for (const k of [-1, 1]) w.span('paint', [d + k * .85 - .05, d + k * .85 + .05], [TOP - .55, TOP], [x0, x1], RED); }
  // ---- signs and posters on the walls
  yield;
  for (const [d, f, a0, a1] of [[L0, 1, -98, 98], [R0, -1, -98, 98], [PIER[0], -1, H + 2, 98], [PIER[1], 1, H + 2, 98]] as [number, number, number, number][]) { const dir = f > 0 ? 'S' : 'N', p = e.plats.find(p => Math.abs(p.mid(0) - tf.d(d)) < 4 && !p.island); w.span('paint', f > 0 ? [d, d + .05] : [d - .05, d], [2.62, 2.98], [a0, a1], rgb(0x34383d)); let k = 0; for (let a = a0 + 4; a < a1 - 3; a += 8, k++) { const j = k % 3; if (j === 1) for (const o of [-.72, .72]) { w.rbox('paint', d + f * .05, 1.42, a + o, .1, 1.16, .98, DARK); w.face(o < 0 ? 'sign' : 'ads', dir, d + f * .108, 2, a + o, .84, 1.06, { uv: o < 0 ? (k % 2 ? U.poster : U.zone) : ad(k), lit: .85 }); } else { if (!j) b.names.push([tf.d(d), tf.a(a), 1.4]); w.face('nms', dir, d + f * .06, 2.8, a, 2.8, .35, { uv: j ? INFO : STRIP, lit: .85 }); } if (p && j === 1) e.wall.push({ p, a: tf.a(a), w: 2.4 }); } }
  // ---- track beds, tactile guides and the green steel that carries the wire
  yield;
  for (const t of [-4.65, 0, 19.2, 23.75]) trackBed(e, w, t, -END, END, rgb(0xa19d94), rgb(0x55575a), t < 5); for (const d of [-2.33, 21.5]) w.sw('mesh', () => [[d - .3, -.17], [d + .3, -.17]], -END, END, { col: DARK });
  yield;
  for (const [d, x, z] of [[-9.4, -99, 99], [3.75, -99, 99], [15.55, -99, 99], [28.7, -99, 99]]) for (const o of [-.17, 0, .17]) w.sw('paint', () => [[d + o - .06, P0 + .007], [d + o + .06, P0 + .007]], x, z, { col: GUIDE, step: 12 });
  yield;
  for (const d of [-6.9, 2.15, 17, 26]) { w.span('paint', [d - .09, d + .09], [4.95, 5.3], [-99, 99], GREEN); for (let a = -96; a <= 96; a += 12) { const f = Math.abs(a) > H ? (a > 0 ? (d < MID ? arch(L0, PIER[0]) : arch(PIER[1], R0)) : d < MID ? arch(L0, FLAT[0]) : arch(FLAT[1], R0))(d) : d < 0 || d > 20 ? 0 : TOP; if (f) w.box('paint', d, 5.3, a, .07, Math.max(.05, f - 5.3), .07, DARK); } }
  yield;
  if (q) for (let a = -96; a <= 96; a += 12) { if (Math.abs(a) < 6) continue; for (const [x, z] of [[-6.9, 2.15], [17, 26]]) w.beam('paint', [x, 5.78, a], [z, 5.78, a], .1, .14, DARK); }
  // ---- what the furniture may hang from, and people on the bridge
  yield;
  for (const p of e.plats) { if (!p.island) { e.covers.push({ p, a0: p.a0, a1: p.a1, y: 4.1 }); continue; } for (const r of [[-99, -20.5], [21, 28]] as [number, number][]) { const [a0, a1] = tf.ra(r); e.covers.push({ p, a0, a1, y: 4.1 }); } const [a0, a1] = tf.ra([H - .5, END]); block(a0, a1, tf.rd([PIER[0] - .1, PIER[1] + .1])); }
  yield;
  if (q) for (let i = 0; i < (q > 1 ? 14 : 7); i++) { const d = L0 + 2 + e.r() * (R0 - L0 - 4), a = (i % 2 ? 1.5 : -1.5) + (e.r() - .5); if (Math.abs(d - MID) > 2 || Math.abs(a) > 1.6) w.folk(d, DECK, a, i % 2 ? Math.PI / 2 : -Math.PI / 2, i % 3 ? [i % 2 ? R0 - 1.5 : L0 + 1.5, a] : undefined); }
  yield;
  function block(a0: number, a1: number, [d0, d1]: [number, number]) { for (const p of e.plats) if (p.L(0) < d1 && p.R(0) > d0) p.busy.push({ a0, a1, d0, d1 }); }
  yield;
  function busy(a: number, d: number, r: number) { const x = tf.a(a), z = tf.d(d); block(x - r, x + r, [z - r, z + r]); }
}
const ballT = latheT([[0, 0], [.09, .03], [.13, .12], [.09, .21], [0, .24]], 12);
export const gateT = merge([{ t: bevT(.2, .98, 1.35, .05), c: rgb(0xc9ced1) }, { t: bevT(.21, .05, 1.38, .02), y: .98, c: rgb(0x3a3f44) }, { t: bevT(.44, .62, .02, .008), x: .32, y: .3, c: rgb(0xb8d4da) }, { t: bevT(.1, .012, .14, .005), y: 1.032, z: -.5, c: rgb(0xe9b91f) }]), gate0 = merge([{ t: boxT(.2, 1, 1.35), c: rgb(0xc9ced1) }]);
