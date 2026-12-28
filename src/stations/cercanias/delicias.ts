import * as THREE from 'three';
import { type Opt, type P3, type Prof, type RGB, latheT, rgb, rng } from './geo';
import { hall } from './arch';
import { C, ad, stairs } from './kit';
import { bake, canvasTex } from './tex';
import { adifLogo, emblem, face as font, pill } from '../../world/screens';
import type { Env } from './furnish';
import { escalator, gateT } from './nuevosministerios';
import { rodT, west, westMats } from './west';

/* Delicias: two side platforms, open to the sky under a row of small barrel vaults, and covered at the end towards Pirámides by the station
 * building, which is entered from the street above. After photographs of the street front and of the platforms from the gallery.
 * Taken from them: colours, posts, vaults, yellow escalators, tiled and granite walls, front with its signs. Estimates: the length of the bays,
 * all heights, the hall behind the front and its purple ceiling. */
const PALE = rgb(0xd9d8d2), RIB = rgb(0xb8786b), NAVY = rgb(0x232a3a), YEL = rgb(0xe8c020), TILE = rgb(0xc6c3b8), GRA = rgb(0x7f8689), FRAME = rgb(0x6b2a26), RED = rgb(0xc8202a), COPE = rgb(0x4e2a2c), PURPLE = rgb(0x6d5a80), BEAM = rgb(0x4a3a33), DARK = rgb(0x2a2c30), STEEL = rgb(0xb9bfc1), WALLW = rgb(0xe6e4dc), PAVE = rgb(0xc9c6bc), DASH = rgb(0xc4c3bd);
/** Along the line: street front, end of the street floor, mouth of the hall, last vault. Across: hall walls. Levels: platform, gallery, street floor, springing and crown of the hall ceiling. */
const FRONT = -139.5, SLAB = -102.8, MOUTH = -69, LAST = 124, X0 = -9.2, X1 = 7.4, P0 = .68, DECK = 6.6, FL = 12.2, SPR = 13, ROOF = 16.2, HIGH = 18.4, BAY = 5.3, LW = -8.75, RW = 6.0;
type G = CanvasRenderingContext2D;
type R4 = [number, number, number, number];
const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Granite cladding: slabs of 1.2 x .8 m, 4.8 m square. */
export const granite = () => canvasTex(1024, 1024, g => { const r = rng(12); for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) { const v = 226 + r() * 18 | 0; g.fillStyle = `rgb(${v},${v},${v + 2})`; g.fillRect(i * 256, j * 170.7, 256, 171); } for (let i = 0; i < 26000; i++) { const d = r(); g.fillStyle = `rgba(${d < .5 ? '40,44,52' : d < .8 ? '250,250,246' : '120,112,108'},${.1 + r() * .24})`; const k = 1 + r() * 3; g.fillRect(r() * 1024, r() * 1024, k, k); } g.fillStyle = 'rgba(38,40,46,.75)'; for (let i = 0; i < 4; i++) g.fillRect(i * 256, 0, 3, 1024); for (let j = 0; j < 6; j++) g.fillRect(0, j * 170.7, 1024, 3); }, { aniso: 8 });
/** Exposed pebbles in panels 2.4 m wide; 4.8 m square. */
const pebble = () => canvasTex(1024, 1024, g => { const r = rng(31); g.fillStyle = '#c9c7c0'; g.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 60000; i++) { const v = r(); g.fillStyle = `rgba(${v < .45 ? '88,88,86' : v < .8 ? '240,239,234' : '150,132,116'},${.12 + r() * .3})`; g.beginPath(); g.arc(r() * 1024, r() * 1024, .8 + r() * 1.7, 0, 7); g.fill(); } for (let i = 0; i < 30; i++) { const x = r() * 1024, h = 150 + r() * 500, q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(70,68,62,.1)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x, 0, 6 + r() * 30, h); } for (const x of [0, 512]) { g.fillStyle = 'rgba(60,60,58,.6)'; g.fillRect(x, 0, 6, 1024); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(x + 6, 0, 2, 1024); } }, { aniso: 8 });
/** Ribbed roof sheet: eight ribs across, with weathering along them; 1.6 m square. */
const ribs = () => canvasTex(512, 512, g => { const r = rng(9); for (let i = 0; i < 8; i++) { const q = g.createLinearGradient(i * 64, 0, i * 64 + 64, 0); for (const [x, v] of [[0, 150], [.12, 236], [.3, 255], [.42, 214], [.55, 176], [.86, 186], [1, 150]] as [number, number][]) q.addColorStop(x, `rgb(${v},${v},${v})`); g.fillStyle = q; g.fillRect(i * 64, 0, 64, 512); } for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${r() < .5 ? '60,44,40' : '255,240,232'},${r() * .12})`; g.fillRect(r() * 512, r() * 512, 4 + r() * 20, 30 + r() * 200); } }, { aniso: 8 });
/** Signs of the street front and of the platforms. */
const SG: R4 = [0, 0, .52, .31], NAME: R4 = [0, .32, .52, .54], LED: R4 = [.68, .34, 1, .52], EM: R4 = [.54, .32, .66, .56], TO: R4 = [0, .58, .5, .76], TOP2: R4 = [0, .78, .5, .96], OUT: R4 = [.5, .58, 1, .76], STR: R4 = [.5, .78, 1, .96];
const atlas = (g: G) => {
  const W = 2048, H = 1024, cell = (r: R4, bg: string) => { g.fillStyle = bg; g.fillRect(r[0] * W, r[1] * H, (r[2] - r[0]) * W, (r[3] - r[1]) * H); }, CR = '#f3d5a0'; g.clearRect(0, 0, W, H); g.textBaseline = 'middle';
  cell(SG, '#cf2417'); emblem(g, 382, 158, 104, CR, '#cf2417'); g.fillStyle = CR; g.beginPath(); g.arc(690, 158, 104, 0, 7); g.fill(); g.fillStyle = '#cf2417'; g.beginPath(); g.roundRect(645, 88, 90, 112, 22); g.fill(); g.fillRect(666, 70, 48, 12); g.fillStyle = CR; g.beginPath(); g.roundRect(658, 104, 64, 38, 7); g.fill(); for (const x of [664, 716]) { g.beginPath(); g.arc(x, 174, 9, 0, 7); g.fill(); } g.strokeStyle = '#cf2417'; g.lineWidth = 10; g.beginPath(); g.moveTo(660, 206); g.lineTo(638, 238); g.moveTo(720, 206); g.lineTo(742, 238); g.moveTo(646, 226); g.lineTo(734, 226); g.stroke();
  cell(NAME, '#cf2417'); g.fillStyle = CR; g.textAlign = 'center'; g.font = `600 128px ${font()}`; g.fillText('Delicias', 532, 444);
  cell(LED, '#0d0e0d'); g.fillStyle = '#c9d23a'; g.textAlign = 'center'; g.font = '700 74px "Courier New", monospace'; g.fillText('CERCANIAS MADRID', 1720, 440, 610); g.fillStyle = '#0d0e0d'; for (let i = 0; i < 656; i += 6) g.fillRect(1392 + i, 348, 1.6, 184); for (let i = 0; i < 184; i += 6) g.fillRect(1392, 348 + i, 656, 1.6);
  cell(EM, '#c31b2b'); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `800 190px ${font()}`; g.fillText('m', 1229, 415); for (let i = 0; i < 5; i++) { g.beginPath(); for (let k = 0; k < 10; k++) { const t = k * Math.PI / 5 - Math.PI / 2, R = k % 2 ? 6 : 14; g.lineTo(1149 + i * 40 + Math.cos(t) * R, 530 + Math.sin(t) * R); } g.fill(); }
  for (const [r, via, l1, l2] of [[TO, '1', 'Príncipe Pío', 'Villalba'], [TOP2, '2', 'Atocha', 'Chamartín']] as [R4, string, string, string][]) { cell(r, '#8c9094'); const x = r[0] * W, y = r[1] * H; g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = `700 120px ${font()}`; g.fillText(via, x + 40, y + 96); g.font = `600 58px ${font()}`; g.fillText(l1, x + 150, y + 58, 500); g.fillText(l2, x + 150, y + 130, 500); g.textBaseline = 'alphabetic'; let p = x + 640; for (const l of ['C1', 'C7', 'C10']) p += pill(g, l, p, y + 66, 54) + 12; g.textBaseline = 'middle'; }
  cell(OUT, '#8c9094'); g.fillStyle = '#0c8a45'; g.fillRect(1036, 606, 150, 160); g.strokeStyle = '#fff'; g.lineWidth = 14; g.beginPath(); g.moveTo(1111, 740); g.lineTo(1111, 636); g.moveTo(1074, 674); g.lineTo(1111, 634); g.lineTo(1148, 674); g.stroke(); g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = `700 84px ${font()}`; g.fillText('Salida', 1220, 650); g.font = `500 52px ${font()}`; g.fillText('Paseo de las Delicias', 1220, 728);
  cell(STR, '#2f3338'); g.fillStyle = '#f4323f'; g.fillRect(1024, .78 * H, 184, 184); emblem(g, 1116, .78 * H + 92, 66, '#ffffff', '#f4323f'); g.fillStyle = '#fff'; g.font = `700 104px ${font()}`; g.fillText('Delicias', 1244, .78 * H + 96);
};

/** Raised lettering of the infrastructure manager: green mark, grey name. */
const adif = (g: G) => { g.clearRect(0, 0, 512, 400); const h = 140, x = 20, y = 130, put = (c: string, a: number, z: number) => { g.save(); g.beginPath(); g.rect(a, 0, z, 400); g.clip(); adifLogo(g, x, y, h, c); g.restore(); }; put('#1a7f42', 0, 158); put('#6e7175', 158, 400); };

export function* delicias(e: Env): Generator<void, void> {
  const { b, q, tf } = e, w = west(e), s = tf.s, low = q < 1, hr = (e.c.due?.(e.c.index) ?? 43200) / 3600 % 24, day = Math.max(0, Math.min(1, (hr - 7) / 1.5, (20.5 - hr) / 1.5)), M = westMats(q > 1, atlas, adif);
  yield;
  e.own = u => { const S = (map: THREE.Texture, rough: number, metal = 0) => bake(new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: rough, metalness: metal }), u), m = M(u); return { ...m, dgr: S(granite(), .5), dpe: S(pebble(), .95), drb: S(ribs(), .6, .1) }; };
  yield;
  const uv = ([a, c, d, f]: R4): R4 => [a + .002, c + .003, d - .002, f - .003], Q = (m: string, [A, B, D, E]: P3[], n: P3, o: Opt) => { const u = [B[0] - A[0], B[1] - A[1], A[2] - B[2]], v = [E[0] - A[0], E[1] - A[1], A[2] - E[2]], N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], z = o.uv; if (N[0] * n[0] + N[1] * n[1] - N[2] * n[2] >= 0) w.quad(m, A, B, D, E, o); else w.quad(m, B, A, E, D, z ? { ...o, uv: [z[2], z[1], z[0], z[3]] } : o); };
  yield;
  e.shell = tf.ra([FRONT, -50]); const inHall = (a: number) => { const x = a * s + tf.a(0) * -s; return x < MOUTH + .02 && x > FRONT; }, inside = (a: number, y: number) => inHall(a) && y < ROOF - .1; b.inside = inside; b.ambient = .3 + .12 * day;
  // wider platform on the left, as in the photograph; the mapped outline stops short of its wall
  yield;
  const pl = e.plats.find(p => Math.abs(tf.d(-7) - p.mid(0)) < 2.4), pr = e.plats.find(p => Math.abs(tf.d(3.7) - p.mid(0)) < 2.4); if (pl) { const d = tf.d(LW + .3); if (s > 0) pl.L = () => d; else pl.R = () => d; pl.w = pl.R(0) - pl.L(0); }
  yield;
  const lamp = (d: number, y: number, a0: number, a1: number, i: number) => { const [x, z] = tf.ra([a0, a1]); b.addLamp({ d: tf.d(d), y, a0: x, a1: z, i }); };
  yield;
  lamp(-1.8, 11, SLAB + 3, MOUTH - 2, 1 + 2.4 * day); for (const d of [-8, 6.2]) { lamp(d, 5.2, SLAB, MOUTH - 1, 1.7); lamp(d < 0 ? -6.9 : 4.1, 5.6, FRONT + 2, SLAB - 2, 2.3); } lamp(-1.8, 14.6, FRONT + 6, SLAB, 2.2); lamp(-1.8, 9.5, MOUTH - 6, MOUTH - 1, 2.2 * day);
  // ---- track level under the building: tiled walls below, granite with tall windows above
  yield;
  const [l, r] = tf.rd([X0, X1]), low0 = [{ y0: P0 + .2, y1: 4.4, m: 'tile', col: TILE, vs: .6 }, { y0: -.5, y1: P0 + .2, m: 'conc', col: C.grey }]; { const [a0, a1] = tf.ra([FRONT, SLAB]); hall(b, { a0, a1, wl: () => l, wr: () => r, bands: [{ y0: 4.4, y1: 7, m: 'dgr', col: GRA, vs: .21 }, ...low0], ceil: [[0, 7], [1, 7]], ceilMat: 'conc', ceilCol: rgb(0xaeaba2), portal: s > 0 ? [true, false] : [false, true], tracks: e.tr }); }
  yield;
  b.indoor = false; const [m0, m1] = [SLAB, MOUTH], N = low ? 7 : 16, vault = (d: number) => SPR + 2.55 * Math.sqrt(Math.max(0, 1 - ((d - (X0 + X1) / 2) / ((X1 - X0) / 2)) ** 2));
  yield;
  { const [a0, a1] = tf.ra([m0, m1]); hall(b, { a0, a1, wl: () => l, wr: () => r, bands: [{ y0: 4.4, y1: SPR, m: 'dgr', col: GRA, vs: .21 }, ...low0], ceil: Array.from({ length: N + 1 }, (_, i) => { const t = (1 - Math.cos(Math.PI * i / N)) / 2; return [t, vault(X0 + (X1 - X0) * t)] as [number, number]; }), ceilMat: 'slat', ceilCol: PURPLE, ceilVs: .6, smooth: true, portal: [false, false], tracks: e.tr }); }
  yield;
  for (let a = m1 - 3.4; a > m0 + 1; a -= 5.4) { const K = low ? 6 : 14; for (let i = 0; i < K; i++) { const p = (k: number): P3 => { const d = X0 + (X1 - X0) * (1 - Math.cos(Math.PI * k / K)) / 2; return [d, vault(d) - .16, a]; }; w.beam('paint', p(i), p(i + 1), .34, .34, BEAM); } if (a - 2.7 > m0 + 2) { w.span('paint', [-3.3, -.3], [15.24, 15.65], [a - 4.2, a - 1.2], BEAM); w.face('paint', 'D', -1.8, 15.23, a - 2.7, 2.7, 2.7, { col: [.86, .93, 1], lit: .12 + 1.3 * day }); } }
  // windows in deep reveals between granite piers
  yield;
  for (const [d, f, o] of [[X0, 'S', 1], [X1, 'N', -1]] as [number, string, number][]) { const B = (a0: number, a1: number, y0: number, y1: number, t: number) => { const x: [number, number] = o > 0 ? [d, d + t] : [d - t, d], y: [number, number] = [y0, y1]; w.span('dgr', x, y, [a0, a1], GRA, { us: .21 }); }; let p0 = m0; for (let a = m1 - 3.1; a > m0 + 2.6; a -= 4.3) { w.face('paint', f, d + o * .02, 7.3, a, 1.25, 3.7, { col: [.93, .9, .78], lit: .1 + .85 * day }); if (q) { for (const y of [5.5, 7.3, 9.1]) w.box('paint', d + o * .05, y - .05, a, .1, .1, 1.25, FRAME); for (const z of [-.6, 0, .6]) w.box('paint', d + o * .05, 5.45, a + z, .09, 3.7, z ? .09 : .05, FRAME); } p0 = Math.max(p0, a + .7); }
    B(m0, m1, 4.4, 5.4, .42); B(m0, m1, 9.2, 10, .42); let hi = m1; for (let a = m1 - 3.1; a > m0 + 2.6; a -= 4.3) { B(a + .65, hi, 5.4, 9.2, .42); hi = a - .65; } B(m0, hi, 5.4, 9.2, .42);
    // cone lamps on the walls
    for (let a = m1 - 3; a > FRONT + 4; a -= 6) { const D = d + o * (a > m0 ? .02 : 0); w.pipe([[D, 4.5, a], [D + o * .55, 4.62, a]], .025, DARK, 6); w.add('paint', coneT, D + o * .62, 4.42, a, { col: PALE }); w.face('paint', 'D', D + o * .62, 4.45, a, .34, .34, { col: [1, .95, .82], lit: 2.6 }); } }
  // floor between the mapped platform and the hall walls
  yield;
  for (const p of [pl, pr]) if (p) { const o = p === pl ? -1 : 1, edge = tf.d(o < 0 ? X0 : X1), [a0, a1] = tf.ra([FRONT, MOUTH + .1]), x0 = Math.max(a0, p.a0), x1 = Math.min(a1, p.a1), right = edge > p.mid(0), V = 1 / 2.4; b.sweep('pave', a => { const i = right ? p.R(a) : p.L(a), P = [0, .5, 1].map(t => { const d = i + (edge - i) * t; return [d, P0, (d - p.ref(a)) * V] as Prof[number]; }); return right ? P : P.reverse(); }, x0, x1, { vs: V, col: PAVE }); }
  // ---- street floor over the far end, its edge and rail; gallery across the tracks and along both walls
  yield;
  w.span('conc', [X0, X1], [7, FL - .02], [SLAB - .5, SLAB], GRA, { us: .25 }); w.land('gran', FRONT + 4, SLAB, X0, X1, () => FL, rgb(0xb3aca4), .5, 4);
  yield;
  const plate = (d: [number, number], a: [number, number]) => { w.span('conc', d, [DECK - .5, DECK - .01], a, rgb(0xa9a69d), { us: .25 }); w.land('gran', a[0], a[1], d[0], d[1], () => DECK, rgb(0xc4bfb6), .5, 3); }; plate([X0, X1], [-93, -86]); for (const d of [[X0, X0 + 2], [X1 - 2, X1]] as [number, number][]) plate(d, [-86, -80.36]);
  yield;
  const fence = (P: P3[]) => { for (let i = 0; i + 1 < P.length; i++) { const A = P[i], B = P[i + 1], up = (p: P3, y: number): P3 => [p[0], p[1] + y, p[2]]; w.beam('paint', up(A, .5), up(B, .5), .1, .96, YEL); w.pipe([up(A, 1.08), up(B, 1.08)], .04, STEEL, 8); } };
  yield;
  fence([[X0 + 2, DECK, -80.36], [X0 + 2, DECK, -86], [X1 - 2, DECK, -86], [X1 - 2, DECK, -80.36]]); fence([[X0, DECK, -93], [-6.15, DECK, -93]]); fence([[2.55, DECK, -93], [X1, DECK, -93]]); fence([[X0, FL, SLAB - .1], [-6.15, FL, SLAB - .1]]); fence([[2.55, FL, SLAB - .1], [X1, FL, SLAB - .1]]);
  yield;
  { const [x0, x1] = tf.ra([FRONT, MOUTH]), [y0, y1] = tf.rd([X0 - .35, X1 + .35]); /* the ground ends inside the walls, not on their face */ e.floors.push({ a0: x0, a1: x1, lo: () => y0, hi: () => y1 }); }
  // yellow flights to the platforms, red ones up to the street floor
  yield;
  for (const d of [X0 + .98, X1 - .98]) { const foot = -70, o = d < 0 ? 1 : -1; escalator(b, tf.d(d), tf.a(foot), -s, P0, DECK, 1.45, YEL, 'paint'); const x = d + o * .77, end = foot - (DECK - P0) * 1.75; Q('paint', [[x, P0, foot + .9], [x, P0, foot], [x, P0 + 1, foot], [x, P0 + 1, foot + .9]], [o, 0, 0], { col: YEL }); Q('paint', [[x, P0 - .1, foot], [x, DECK - .85, end], [x, DECK + 1, end], [x, P0 + 1, foot]], [o, 0, 0], { col: YEL }); Q('paint', [[x - o * .1, P0 + .2, foot], [x - o * .1, DECK, end], [x - o * .1, DECK + 1, end], [x - o * .1, P0 + 1, foot]], [-o, 0, 0], { col: YEL }); w.pipe([[x - o * .05, P0 + .5, foot + 1.05], [x - o * .05, P0 + 1.02, foot + .9], [x - o * .05, P0 + 1.04, foot], [x - o * .05, DECK + 1.04, end], [x - o * .05, DECK + 1.04, end - .6]], .05, STEEL, 8); w.box('paint', x + o * .03, 2.6, foot - 3.1, .05, .42, .75, rgb(0x8d8772));
    const [x0, x1] = tf.ra([end - .5, foot + 1.3]), [y0, y1] = tf.rd([d - .95, d + .95]); for (const p of e.plats) if (p.L(0) < y1 + 2 && p.R(0) > y0 - 2) p.busy.push({ a0: x0, a1: x1, d0: y0, d1: y1 }); }
  yield;
  for (const d of [-5.1, 1.5]) escalator(b, tf.d(d), tf.a(-93), -s, DECK, FL, 1.5, rgb(0x8e2723), 'paint'); stairs(b, tf.d(-1.8), tf.a(-93), -s as 1 | -1, DECK, FL, 3.4, { glass: true });
  // ---- street hall: walls, dark ceiling, gates, glazed front
  yield;
  for (const [d, f] of [[X0, 'S'], [X1, 'N']] as [number, string][]) { w.wall('tile', f === 'S' ? [d, FRONT + 4] : [d, SLAB], f === 'S' ? [d, SLAB] : [d, FRONT + 4], FL, 15.8, TILE, .6); for (let a = SLAB - 6; a > FRONT + 10; a -= 9) w.face('ads', f, d + (f === 'S' ? .06 : -.06), FL + 1.7, a, 1.3, 1.85, { uv: ad(Math.round(-a)), lit: 1 }); }
  yield;
  w.face('slat', 'D', (X0 + X1) / 2, 15.8, (FRONT + 4 + SLAB) / 2, X1 - X0, SLAB - FRONT - 4, { col: rgb(0x6a4a46), uv: [0, 0, 8, 17] }); for (let a = SLAB - 3; a > FRONT + 6; a -= 5) for (const d of [-5.5, 1.9]) w.face('paint', 'D', d, 15.78, a, 1.6, .5, { col: [1, .97, .9], lit: 1.6 });
  yield;
  for (let i = 0; i < 14; i++) { const u = X0 + (X1 - X0) * i / 14, v = u + (X1 - X0) / 14, y = vault(u), z = vault(v); for (const n of [-1, 1]) Q('dgr', [[u, y, SLAB], [v, z, SLAB], [v, 15.8, SLAB], [u, 15.8, SLAB]], [0, 0, n], { col: GRA }); } if (q) for (let i = 0; i < 6; i++) w.add('paint', gateT, -4.4 + i * .78, FL, -116); for (const [u, v] of [[-7, -4.6], [-.3, X1]]) { w.quad('glass', [u, FL + .08, -116], [v, FL + .08, -116], [v, FL + 1.05, -116], [u, FL + 1.05, -116], { col: C.glass }); w.pipe([[u, FL + 1.1, -116], [v, FL + 1.1, -116]], .035, STEEL, 8); } w.box('paint', -8, FL, -117, 1.8, 2.4, 5, rgb(0x9d2a26));
  // ---- outside of the building
  yield;
  b.inside = null; b.ambient = .3; const OUT0 = X0 - .4, OUT1 = X1 + .4; for (const [d, f] of [[OUT0, -1], [OUT1, 1]]) { w.sw('dpe', () => { const y = -1.6, P: Prof = [[d, y, y * .21], [d, 7, 1.47], [d, ROOF, ROOF * .21]]; return f > 0 ? P.reverse() : P; }, FRONT + 3.5, MOUTH, { col: DASH, vs: .21 }); w.sw('paint', () => { const P: Prof = [[d + f * .1, ROOF - .05], [d + f * .1, ROOF + .22], [d - f * .3, ROOF + .22]]; return f > 0 ? P.reverse() : P; }, -118, MOUTH + .1, { col: COPE }); }
  yield;
  w.land('roof', -118, MOUTH, OUT0, OUT1, () => ROOF, rgb(0x9b9a95), .3, 9);
  // mouth: dark lintel, grey face above, two piers
  yield;
  const face = (m: string, dir: 'E' | 'W', a: number, d0: number, d1: number, y0: number, y1: number, col: RGB, k = .21) => w.face(m, dir, (d0 + d1) / 2, (y0 + y1) / 2, a, d1 - d0, y1 - y0, { col, uv: [d0 * k, -y1 * k, d1 * k, -y0 * k] });
  yield;
  face('dpe', 'E', MOUTH + .5, OUT0, OUT1, 10.6, ROOF, DASH); w.span('paint', [OUT0, OUT1], [9.5, 10.62], [MOUTH - .3, MOUTH + .56], rgb(0x1d1e22)); w.box('paint', (X0 + X1) / 2, ROOF - .05, MOUTH + .45, OUT1 - OUT0 + .2, .27, .4, COPE); for (const [d0, d1] of [[OUT0 - .02, X0 + .35], [X1 - .35, OUT1 + .02]] as [number, number][]) w.span('dgr', [d0, d1], [-1.4, 10.6], [MOUTH - .1, MOUTH + .5], GRA, { us: .21 }); b.inside = inside; face('dgr', 'W', MOUTH - .28, X0, X1, 10.6, 15.6, GRA); b.inside = null;
  // street front: two wings, recessed entrance, higher block behind
  yield;
  const F = FRONT, D0 = -1.8, IN = 4.7, WG = 10.6, UP = 9.2, B = F + 3.6, T1 = FL + 4.35, y0 = FL - 1.8;
  yield;
  for (const o of [-1, 1]) { const i = D0 + o * IN, x = D0 + o * WG, [u, v] = o < 0 ? [x, i] : [i, x]; face('dpe', 'W', F, u, v, y0, T1, DASH); w.wall('dpe', o < 0 ? [i, F] : [i, B], o < 0 ? [i, B] : [i, F], y0, T1, o < 0 ? rgb(0xe3e2dd) : DASH, .21); w.wall('dpe', o < 0 ? [x, B + 14] : [x, F], o < 0 ? [x, F] : [x, B + 14], y0 - 3, T1, DASH, .21); w.land('roof', F, B + 14, Math.min(u, v), Math.max(u, v), () => T1 - .02, rgb(0x9b9a95), .3, 7); face('dpe', 'E', B + 14, u, v, y0 - 6, T1, DASH); w.span('paint', [u - .08, v + .08], [T1 - .12, T1 + .12], [F - .1, F + .2], COPE); w.span('paint', [i - .14, i + .14], [T1 - .12, T1 + .12], [F, B], COPE); w.span('paint', [x - .14, x + .14], [T1 - .12, T1 + .12], [F, B + 14], COPE);
    // poster in its black frame, shop window in the reveal
    const pd = D0 + o * 7.6; w.span('paint', [pd - .86, pd + .86], [FL + .72, FL + 2.98], [F - .12, F], rgb(0x17181a)); w.face('ads', 'W', pd, FL + 1.85, F - .13, 1.5, 2.04, { uv: ad(o + 2), lit: .8 }); w.span('paint', [i - .06, i + .06], [FL, FL + 2.3], [F + 1.1, B], RED); for (const z of [F + 1.75, F + 2.95]) w.face('win', o < 0 ? 'S' : 'N', i - o * .075, FL + 1.4, z, 1, 1.55, { col: rgb(0x33403c) }); }
  yield;
  w.face('wsg', 'S', D0 - IN + .02, FL + 3.35, F + .62, .82, .86, { uv: uv(EM), lit: .5 });
  yield;
  const b0 = D0 - UP, b1 = D0 + UP, bz = B - .3; face('dpe', 'W', bz, b0, b1, FL + 3.4, HIGH, DASH); for (const [d, o] of [[b0, -1], [b1, 1]]) w.wall('dpe', o < 0 ? [d, -118] : [d, bz], o < 0 ? [d, bz] : [d, -118], T1 - .2, HIGH, DASH, .21); face('dpe', 'E', -118, b0, b1, ROOF - .1, HIGH, DASH); w.land('roof', bz, -118, b0, b1, () => HIGH - .03, rgb(0x9b9a95), .3, 9); w.span('paint', [b0 - .1, b1 + .1], [HIGH - .1, HIGH + .12], [bz - .12, bz + .16], COPE); for (const d of [b0, b1]) w.span('paint', [d - .12, d + .12], [HIGH - .1, HIGH + .12], [bz, -118], COPE); w.span('paint', [b0, b1], [HIGH - .1, HIGH + .12], [-118.2, -117.9], COPE);
  yield;
  w.span('paint', [D0 - IN, D0 + IN], [FL + 3.22, FL + 3.42], [bz - .3, B + .6], COPE); w.face('slat', 'D', D0, FL + 3.2, B - .1, 2 * IN, 1.2, { col: rgb(0x7a1f22), uv: [0, 0, 5, .7] });
  yield;
  w.span('paint', [-10.4, -4.4], [16.65, 18.22], [bz - .16, bz], RED); w.face('wsg', 'W', -7.4, 17.435, bz - .17, 6, 1.57, { uv: uv(SG), lit: .6 }); w.span('paint', [-2.3, 3.7], [17.05, 18.3], [bz - .16, bz], RED); w.face('wsg', 'W', .7, 17.675, bz - .17, 6, 1.25, { uv: uv(NAME), lit: .6 }); w.face('wlg', 'W', 0, 16.4, bz - .08, 3.1, 1.21, { uv: [0, .25, 1, .75], lit: .3 }); if (q) for (const d of [-9.2, -5.6, -1, 2.4]) { w.beam('paint', [d, HIGH + .14, bz + .05], [d, HIGH + .3, bz - .42], .05, .05, DARK); w.box('paint', d, HIGH + .2, bz - .5, .34, .14, .22, DARK); }
  // glazed screen with red frames
  yield;
  { const Z = B + .1, x0 = D0 - IN, x1 = D0 + IN; w.quad('glass', [x1, FL, Z], [x0, FL, Z], [x0, FL + 3.25, Z], [x1, FL + 3.25, Z], { col: rgb(0x39424a) }); for (const y of [0, 1.85, 3.1]) w.span('paint', [x0, x1], [FL + y, FL + y + (y ? .13 : .1)], [Z - .07, Z + .07], RED); for (const d of [x0 + .06, D0 - 2.05, D0 - .5, D0 + .5, D0 + 2.05, x1 - .06]) w.span('paint', [d - .055, d + .055], [FL, FL + (Math.abs(d - D0) < 1 ? 1.9 : 3.2)], [Z - .07, Z + .07], RED); for (const [u, v] of [[x0, D0 - 2.05], [D0 + 2.05, x1]] as [number, number][]) w.span('paint', [u, v], [FL, FL + .45], [Z - .05, Z + .05], RED); lamp(D0, FL + 3, B - 1.6, B - .6, 1.6); }
  // ---- forecourt: setts and a pink band before the doors, eased into the landscape
  yield;
  { const A0 = -166, d0 = -16, d1 = 13, lvl = (d: number, a: number) => { const k = sm(A0, A0 + 14, a) * sm(d0, d0 + 5, d) * (1 - sm(d1 - 5, d1, d)), g = w.G(d, a); return k > .999 ? FL : g + (FL - g) * k + .02; }, [x0, x1] = tf.ra([A0, F + 3.4]), [y0, y1] = tf.rd([d0, d1]); e.floors.push({ a0: x0 + .05, a1: x1, lo: () => y0 + .05, hi: () => y1 - .05 }); w.land('stone', A0, F - 3.2, d0, d1, lvl, rgb(0x9a8c7c), .9, 2.4); w.land('gran', F - 3.2, B + .2, d0, d1, lvl, rgb(0xcf9c88), .9, 2.2);
    if (q) { for (const d of [-14.2, -12.9, 9.9, 11.2]) { w.add('paint', rodT, d, lvl(d, F - 1.2) - .1, F - 1.2, { sc: [.055, 1.25, .055], col: rgb(0x2c3036) }); w.add('paint', capT, d, lvl(d, F - 1.2) + 1.13, F - 1.2, { col: rgb(0x2c3036) }); } w.rbox('paint', -12.1, FL - .02, F - .9, .62, 1.15, .55, rgb(0x4c545a), .08); w.rbox('paint', -12.1, FL + 1.12, F - .9, .5, .1, .44, rgb(0x3a4046), .04); w.box('paint', 7.9, FL + 1.55, F - .14, .7, .5, .28, rgb(0x9ea1a2)); for (const [d, a, k] of [[-14, -149, 1.35], [-13.6, -156, 1.2], [11.4, -148, 1.3], [10.8, -155, 1.25]]) w.plant('tree', d, lvl(d, a), a, rgb(0x8f8a55), k); w.folk(-3, FL, F - 5, 2.6, [-9, F - 14]); w.folk(-1.2, FL, F - 2, 0, [-1.4, F + 1.5]); w.folk(4, FL, F - 6, .8); w.folk(4.8, FL, F - 6.4, -2); } }
  // ---- open part: posts, barrel vaults, poster cases, walls
  yield;
  b.ambient = .16; const n = Math.floor((LAST - MOUTH - 3) / BAY), A = (i: number) => MOUTH + 3 + i * BAY, NV = low ? 5 : q > 1 ? 12 : 8, SP = 4.35, RI = 1.2;
  yield;
  for (const [p, o, inn, post] of [[pl, -1, -5.75, LW + .55], [pr, 1, 2.15, RW - .5]] as [typeof pl, number, number, number][]) { if (!p) continue; const [a0, a1] = tf.ra([A(0) - 1, A(n) + 1]), mid = (inn + post) / 2, out = post - o * .27, d0 = Math.min(inn, out), d1 = Math.max(inn, out); lamp(mid, 4.1, A(0), A(n), 1.9); e.covers.push({ p, a0: Math.max(a0, p.a0 + 1), a1: Math.min(a1, p.a1 - 1), y: SP - .1 });
    w.sw('paint', () => [[mid + .07, SP + .02], [mid + .07, SP - .14], [mid - .07, SP - .14], [mid - .07, SP + .02], [mid + .07, SP + .02]].reverse() as Prof, A(0), A(n), { col: NAVY });
    for (let i = 0; i <= n; i++) { const a = A(i); w.span('paint', [post - .25, post + .25], [P0 - .05, 8.2], [a - .25, a + .25], i ? PALE : DARK); w.span('paint', [d0, d1], [SP - .16, SP + .1], [a - .16, a + .16], i ? rgb(0x9c9b96) : NAVY); { const x = tf.a(a), z = tf.d(post); p.busy.push({ a0: x - .35, a1: x + .35, d0: z - .35, d1: z + .35 }); }
      if (i === n) break; const g = a + .14, L = BAY - .28, P = (k: number, h: number): [number, number] => { const t = Math.PI * (.06 + .88 * k / NV), c = Math.cos(Math.PI * .06), s0 = Math.sin(Math.PI * .06); return [g + L * (1 - Math.cos(t) / c) / 2, SP + h + RI * (Math.sin(t) - s0) / (1 - s0)]; };
      for (let k = 0; k < NV; k++) { const [u, y] = P(k, .1), [v, z] = P(k + 1, .1), [u1, y1] = P(k, 0), [v1, z1] = P(k + 1, 0), nx = -(z - y), ny = v - u; Q('drb', [[d0, y, u], [d1, y, u], [d1, z, v], [d0, z, v]], [0, ny, nx], { col: RIB, uv: [d0 / 1.6, k * .28, d1 / 1.6, k * .28 + .28] }); Q('paint', [[d0, y1, u1], [d1, y1, u1], [d1, z1, v1], [d0, z1, v1]], [0, -ny, -nx], { col: NAVY }); for (const [d, f] of [[d0, -1], [d1, 1]]) Q('paint', [[d, y1 - .06, u1], [d, z1 - .06, v1], [d, z + .03, v], [d, y + .03, u]], [f, 0, 0], { col: rgb(0x3a2a2c) }); }
      w.face('paint', 'D', mid, SP - .15, a + BAY / 2, .12, 1.6, { col: [1, .97, .9], lit: 2.2 });
      // poster cases with red frames between the posts, facing the platform
      if (i % 2 === 0 && (q || i % 4 === 0)) { const z = a + BAY / 2, d = post; for (const t of [-1.3, 1.3]) w.span('paint', [d - .05, d + .05], [P0, 3.1], [z + t - .05, z + t + .05], RED); w.span('paint', [d - .07, d + .07], [1.15, 3.1], [z - 1.3, z + 1.3], RED); for (const t of [-.62, .62]) w.face('ads', o < 0 ? 'S' : 'N', d - o * .08, 2.13, z + t, 1.12, 1.7, { uv: ad(i + (t > 0 ? 3 : 0)), lit: .9 }); const x = tf.a(z), y = tf.d(d); p.busy.push({ a0: x - 1.4, a1: x + 1.4, d0: y - .15, d1: y + .15 }); if (i % 4 === 0) e.wall.push({ p, a: x, w: 2.6 }); }
      else if (q && i % 4 === 1) { const z = a + BAY / 2, d = post + o * .1; b.names.push([tf.d(d), tf.a(z), 1.5]); w.box('paint', d, 2.2, z, .08, .62, 3, DARK); w.face('wsg', o < 0 ? 'S' : 'N', d - o * .045, 2.51, z, 2.96, .53, { uv: uv(STR), lit: .8 }); for (const t of [-1.4, 1.4]) w.box('paint', d, P0, z + t, .06, 1.6, .06, DARK); } }
    // board and direction sign at the first vault
    w.box('paint', mid, 3.0, A(0) - .35, 1.7, .46, .16, rgb(0x8c9094)); for (const [dir, z] of [['W', -.44], ['E', -.26]] as [string, number][]) w.face('wsg', dir, mid, 3.23, A(0) + z, 1.68, .3, { uv: uv(dir === 'W' ? (o < 0 ? TO : TOP2) : OUT), lit: .8 }); for (const t of [-.7, .7]) w.box('paint', mid + t, 3.46, A(0) - .35, .04, SP - 3.6, .04, DARK);
    w.rbox('paint', mid, 3.55, A(0) - .75, 1.75, .62, .3, rgb(0x17181a), .03); w.face('wsg', 'W', mid, 3.86, A(0) - .91, 1.62, .46, { uv: uv(LED), lit: 1.1 }); for (const t of [-.6, .6]) w.box('paint', mid + t, 4.17, A(0) - .75, .05, .2, .05, DARK);
    // outer wall
    const x = o < 0 ? LW : RW, H = o < 0 ? 4.3 : 2.5, [z0, z1] = [MOUTH, LAST + 2.4]; w.sw(o < 0 ? 'plaster' : 'conc', () => [[x - .12, -2.6, -.6], [x - .12, H, 1], [x + .12, H, 1.06], [x + .12, -2.6, 2.7]], z0, z1, { col: WALLW, vs: .24 }); w.sw('paint', () => [[x - .17, H - .02], [x - .17, H + .1], [x + .17, H + .1], [x + .17, H - .02]], z0, z1, { col: rgb(0xb7b4aa) }); w.box('conc', x, -2.6, LAST + 2.42, .24, H + 2.6, .06, WALLW);
  }
  // ---- drain between the tracks
  yield;
  { const [a0, a1] = [FRONT, LAST]; w.sw('conc', () => [[-2.3, -.3], [-2.3, -.17], [-1.3, -.17], [-1.3, -.3]], a0, a1, { col: rgb(0x8c867b), vs: .4 }); w.sw('mesh', () => [[-1.98, -.16], [-1.62, -.16]], a0, a1, { col: DARK }); }
  // ---- trees above the left wall, car park behind the right one
  yield;
  const gr = (d: number, a: number) => w.G(d, a); if (q) for (let a = -60, i = 0; a < 122; a += 9.5, i++) w.plant('tree', -12.6 - (i % 3) * .5, gr(-12.6, a), a, [rgb(0x8d8650), rgb(0x9c8a58), rgb(0x7f8148)][i % 3], 1.1 + (i % 4) * .1); if (q) for (let i = 0; i < (q > 1 ? 20 : 11); i++) { const a = -61 + i * 2.75 * (q > 1 ? 1 : 1.7); if ((i * 7) % 9 === 4) continue; w.car(9.7 + (i % 3) * .1, gr(9.7, a) + .02, a, Math.PI / 2, i * 5 + 1, 1, q > 1 && i < 12 ? 1 : 0); }
  // people on the gallery and in the street hall; what the furniture must keep away from
  yield;
  if (q) for (let i = 0; i < (q > 1 ? 9 : 5); i++) { const up = i % 3 === 2, d = -7 + e.r() * 11; w.folk(d, up ? FL : DECK, up ? -108 - e.r() * 20 : -87 - e.r() * 4, i % 2 ? Math.PI / 2 : -Math.PI / 2, up || i % 2 ? undefined : [d > 0 ? -7 : 5, -88.5]); }
  yield;
  { const [a0, a1] = tf.ra([FRONT, SLAB]); for (const p of [pl, pr]) if (p) e.covers.push({ p, a0: Math.max(a0, p.a0), a1: Math.min(a1, p.a1), y: 7 }); } b.inside = inside; b.ambient = .16;
}
const coneT = latheT([[.3, 0], [.27, .1], [.1, .24], [.05, .3], [0, .31]], 16), capT = latheT([[0, 0], [.08, .02], [.09, .09], [.05, .15], [0, .17]], 12);
