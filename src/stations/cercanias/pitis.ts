import * as THREE from 'three';
import { type P3, type RGB, latheT, rgb, rng } from './geo';
import type { Env } from './furnish';
import { stairs } from './kit';
import { bake, canvasTex } from './tex';
import { P, V, east, platAt, r2, roof } from './east';
import { rodT } from './west';
import { emblem } from '../../world/screens';

/*
 * Pitis, after five photographs from the platforms and the open map.
 * From the photographs: dark red pavers with one yellow line, cream posts and beams under a dark blue ribbed ceiling, red name bands between the posts, black signs with red diamonds, wide
 * stair holes with dark marble and white tiles, yellow lift boxes, the two old yellow houses with tiled gables, the low cream hall on platform 2, tall slim totem, car park behind a mesh
 * fence with bent posts, double globe lamps, the notice at the platform end, dry bank with scrub, pines and rocks. From the map: outlines of houses and roofs, places of stairs and
 * passage. Estimates: heights, the inside of the car park, the stairs on the street side. Frame: C-7 towards Príncipe Pío, a ahead, d to the right.
 */
type G2 = CanvasRenderingContext2D;
const H = .68, CREAM = rgb(0xe8e4da), BLUE = rgb(0x3f7cc0), OCHRE = rgb(0xe3b458), PALEY = rgb(0xe6d3a4), MARB = rgb(0x4b5054), RED = rgb(0xbf2530), HOLE = [-60.6, -49.4] as const;
/** Pavers of 20 x 10 cm in running bond, across the platform; 2.4 m square. The tint comes from the platform. */
const bond = (g: G2, x0: number, w: number, h: number, m: number, seed: number, hue: (r: () => number) => string) => { const r = rng(seed), bw = w / (m / .2), bh = h / 24; g.save(); g.beginPath(); g.rect(x0, 0, w, h); g.clip(); g.fillStyle = '#8b827b'; g.fillRect(x0, 0, w, h); for (let j = 0; j < 24; j++) for (let i = -1; i < m / .2 + 1; i++) { const x = x0 + i * bw + (j % 2) * bw / 2; g.fillStyle = hue(r); g.fillRect(x + 1.5, j * bh + 1.5, bw - 3, bh - 3); g.fillStyle = 'rgba(255,245,235,.12)'; g.fillRect(x + 1.5, j * bh + 1.5, bw - 3, 3); } for (let i = 0; i < w * h / 70; i++) { g.fillStyle = `rgba(${r() < .6 ? '40,26,24' : '255,240,230'},${r() * .16})`; g.fillRect(x0 + r() * w, r() * h, 2, 2); } g.restore(); };
const pavers = () => canvasTex(1024, 1024, g => bond(g, 0, 1024, 1024, 2.4, 51, r => { const v = 200 + r() * 48; return `rgb(${v | 0},${v * .94 | 0},${v * .92 | 0})`; }), { aniso: 16 });
/** Edge from the track inwards, 1.25 m across and 2.4 m along: pale stone, pavers and one yellow line. */
const edge = () => canvasTex(512, 1024, g => { const r = rng(52); bond(g, 0, 512, 1024, 1.25, 53, q => { const v = .8 + q() * .28; return `rgb(${142 * v | 0},${102 * v | 0},${95 * v | 0})`; }); g.fillStyle = '#b9b1a5'; g.fillRect(0, 0, 176, 1024); for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${r() < .6 ? '60,54,48' : '250,246,238'},${r() * .2})`; g.fillRect(r() * 176, r() * 1024, 2, 2); } g.fillStyle = 'rgba(50,44,40,.65)'; for (const y of [0, 512]) g.fillRect(0, y, 176, 5); g.fillRect(172, 0, 5, 1024); g.fillStyle = '#dcae2f'; g.fillRect(322, 0, 46, 1024); for (let i = 0; i < 130; i++) { g.fillStyle = `rgba(128,84,72,${.2 + r() * .4})`; g.fillRect(320 + r() * 46, r() * 1024, 2 + r() * 9, 2 + r() * 5); } }, { aniso: 16 });
/** Dark polished marble slabs with pale veins, 1.2 m square. */
const marble = () => canvasTex(512, 512, g => { const r = rng(54); g.fillStyle = '#c4c8ca'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${r() < .5 ? '250,250,250' : '90,96,100'},${.06 + r() * .2})`; g.lineWidth = .6 + r() * 3; let x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += 20 + r() * 46; y += (r() - .5) * 46; g.lineTo(x, y); } g.stroke(); } g.fillStyle = 'rgba(30,34,36,.8)'; g.fillRect(0, 0, 512, 3); g.fillRect(0, 0, 3, 512); g.fillRect(256, 0, 2, 512); }, { aniso: 8 });

const BANDS = r2(0, 884, 1240, 70), DIA = [1, 2, 3].map(n => r2(1250 + (n - 1) * 130, 884, 128, 100)), OUT = r2(0, 960, 620, 56), NOGO = r2(1650, 884, 196, 136), RUN = r2(1850, 884, 120, 70), WARN = r2(1850, 958, 180, 60), NAMER = r2(640, 960, 420, 56);
const extra = (g: G2) => {
  const dark = '#2b2e33', red = '#c4242e'; g.textBaseline = 'middle'; g.textAlign = 'left'; const box = (x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, txt = (t: string, x: number, y: number, s: number, c = '#fff', w?: number) => { g.fillStyle = c; g.font = `700 ${s}px Arial, sans-serif`; g.fillText(t, x, y, w); };
  const arrow = (x: number, y: number, a: number) => { g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.moveTo(18, 0); g.lineTo(-18, 0); g.moveTo(-4, -13); g.lineTo(-18, 0); g.lineTo(-4, 13); g.stroke(); g.restore(); };
  box(0, 884, 300, 70, dark); arrow(40, 919, 0); txt('Salida - Exit', 76, 920, 36, '#fff', 210); box(300, 884, 320, 70, red); txt('Pitis', 420, 920, 46); box(620, 884, 340, 70, '#eeece6'); for (const [y, c] of [[908, '#d5202c'], [932, '#6f7072']] as const) { box(640, y, 300, 5, c); for (let x = 644; x < 940; x += 24) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y + 2, 5, 0, 7); g.fill(); g.strokeStyle = '#444'; g.lineWidth = 2; g.stroke(); } } box(960, 884, 280, 70, red); txt('Pitis', 1050, 920, 46);
  for (const n of [1, 2, 3]) { const x = 1250 + (n - 1) * 130; box(x, 884, 128, 100, dark); txt('Vía·Platform', x + 14, 898, 15, '#e8e8e6'); g.fillStyle = red; g.beginPath(); g.moveTo(x + 64, 908); g.lineTo(x + 100, 944); g.lineTo(x + 64, 980); g.lineTo(x + 28, 944); g.fill(); g.textAlign = 'center'; txt(String(n), x + 64, 946, 42); g.textAlign = 'left'; }
  box(0, 960, 620, 56, dark); arrow(40, 988, -Math.PI / 2); emblem(g, 96, 988, 20, '#d8301f', dark); box(130, 966, 240, 44, '#eeece6'); txt('Pitis  C-7  C-8', 146, 990, 28, '#2b2e33', 210); txt('Salida - Exit', 400, 990, 34, '#fff', 200); box(640, 960, 420, 56, red); emblem(g, 676, 988, 20, '#ffffff', red); txt('Pitis', 790, 990, 42);
  box(1650, 884, 196, 136, '#b81f2b'); g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(1672, 940, 12, 0, 7); g.moveTo(1664, 932); g.lineTo(1680, 948); g.stroke(); txt('PROHIBIDO EL PASO', 1690, 906, 14); txt('Solo personal autorizado', 1690, 928, 11.5); txt('NO TRESPASSING', 1690, 966, 14); txt('Authorized personnel only', 1690, 988, 11.5);
  box(1850, 884, 120, 70, '#128a50'); box(1860, 894, 26, 48, '#fff'); g.fillStyle = '#fff'; g.beginPath(); g.arc(1916, 902, 6, 0, 7); g.fill(); g.lineWidth = 7; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(1912, 910); g.lineTo(1908, 924); g.lineTo(1924, 938); g.moveTo(1908, 924); g.lineTo(1894, 936); g.moveTo(1934, 940); g.lineTo(1960, 912); g.stroke(); box(1850, 958, 180, 60, '#dc5a2a'); txt('No cruzar las vías', 1898, 978, 14, '#fff', 124); txt('Use el paso inferior', 1898, 998, 13, '#fff', 124); box(1858, 966, 32, 44, '#fff');
};
const globeT = latheT([[0, 0], [.09, .01], [.19, .1], [.21, .2], [.16, .33], [.06, .39], [0, .395]], 18), hoodT = latheT([[.23, .2], [.24, .22], [.19, .34], [.08, .43], [0, .44]], 18), rockT = latheT([[1, 0], [1.02, .3], [.86, .62], [.55, .9], [.2, 1], [0, 1.02]], 7);

export function* pitis(e: Env): Generator<void, void> {
  const w = east(e, { name: 'Pitis', lines: ['C7', 'C8'], way: 'Salida  Metro', extra }), { b, tf, q } = e, { span, rbox, box, sign, face, quad, G, plant, pipe, add, beam } = w, F = q > 1, base = e.own!;
  yield;
  e.own = u => { const M = (map: THREE.Texture, roughness: number) => { const m = bake(new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness }), u); m.addEventListener('dispose', () => map.dispose()); return m; }; return { ...base(u), pave: M(pavers(), .88), edge: M(edge(), .86), pmb: M(marble(), .28) }; };
  yield;
  const isl = platAt(e, 5), two = platAt(e, -9.5), sd = tf.s;
  // ---- both canopies: dark blue sheet over cream beams, two rows of posts
  yield;
  const S = { th: .09, post: 'round', pitch: 6.1, paint: CREAM, edge: rgb(0xd9d2c2), edgeH: .12, topCol: rgb(0x8f8a80), botCol: BLUE, bot: 'corr', light: 'dash', rib: .2 } as const;
  yield;
  roof(e, isl, [-77, 5], { ...S, prof: [[0, H + 3.95], [.5, H + 3.5], [1, H + 3.95]], t: [.27, .73] }); roof(e, two, [-76.2, 4.7], { ...S, prof: [[0, H + 4.05], [1, H + 3.4]], t: [.24, .86], depth: 5.7 });
  yield;
  if (q) for (const [ds, f] of [[[2.5, 3.8, 6.4, 7.7], (d: number) => H + 3.5 + Math.abs(d - 5.05) / 3.2 * .45], [[-6.4, -7.7, -9, -10.3], (d: number) => H + 4.05 - (-5.8 - d) / 5.5 * .65]] as [number[], (d: number) => number][]) for (const d of ds) w.sw('paint', () => { const y = f(d) - .11; return [[d + .05, y - .07], [d - .05, y - .07]]; }, -76, 4, { col: CREAM });
  // ---- stair holes: marble parapets, white tiles, steel rails; then the lift boxes
  yield;
  for (const [p, d, n] of [[isl, 5.05, 1], [two, -8.4, 2]] as const) if (p) {
    const W = 2.3, [a0, a1] = HOLE, x0 = d - W / 2, x1 = d + W / 2, lo = -3.2, bottom = a1 - (H - lo) * 1.75; { const [u, v] = tf.ra([a0, a1]), [g, h] = tf.rd([x0, x1]); p.holes.push({ a0: u, a1: v, d0: g, d1: h }); } w.busy(d, (a0 + a1) / 2, W / 2 + .3, (a1 - a0) / 2 + .7);
    stairs(b, tf.d(d), tf.a(bottom), sd as 1 | -1, lo, H, W - .06, { under: false, rail: false }); box('conc', d, lo - .1, (a0 + bottom) / 2, W, .1, bottom - a0, rgb(0x6b6f72), { us: .4 });
    const wl = (m: string, dir: 'N' | 'S' | 'E', y0: number, y1: number, col: RGB) => { if (dir === 'E') quad(m, [x1, y0, a0], [x0, y0, a0], [x0, y1, a0], [x1, y1, a0], { col, uv: [0, y0 * .83, W * .83, y1 * .83] }); else if (dir === 'S') quad(m, [x0, y0, a0], [x0, y0, a1], [x0, y1, a1], [x0, y1, a0], { col, uv: [0, y0 * .83, (a1 - a0) * .83, y1 * .83] }); else quad(m, [x1, y0, a1], [x1, y0, a0], [x1, y1, a0], [x1, y1, a1], { col, uv: [0, y0 * .83, (a1 - a0) * .83, y1 * .83] }); };
    for (const dir of ['N', 'S', 'E'] as const) { wl('wwb', dir, lo, H - .35, [.98, .98, .96]); wl('pmb', dir, H - .35, H, MARB); } face('paint', 'E', d, lo + 1.1, a0 + .02, 1.8, 2.2, { col: [.05, .05, .055] }); sign(['E', d, lo + 2.45, a0 + .05, 1.5, .32], OUT, 1.1);
    for (const x of [x0 - .07, x1 + .07]) { span('pmb', [x - .07, x + .07], [H, H + .92], [a0 - .14, a1], MARB, { us: .83 }); span('paint', [x - .1, x + .1], [H + .92, H + .96], [a0 - .17, a1 + .02], rgb(0x6d7276)); pipe([[x, H + .96, a1 - .1], [x, H + 1.1, a1 - .1], [x, H + 1.1, a0], [x, H + .96, a0]], .024, P.steel, 8); } span('pmb', [x0 - .14, x1 + .14], [H, H + .92], [a0 - .14, a0], MARB, { us: .83 }); span('paint', [x0 - .17, x1 + .17], [H + .92, H + .96], [a0 - .17, a0 + .02], rgb(0x6d7276)); pipe([[x0, H + 1.1, a0 - .07], [x1, H + 1.1, a0 - .07]], .024, P.steel, 8);
    for (const x of [x0 + .1, x1 - .1]) for (const y of [.62, .92]) pipe([[x, H + y, a1 + .45], [x, H + y, a1], [x, lo + y, bottom], [x, lo + y, a0 + .5]], .024, P.steel, 8); for (const x of [x0 + .1, x1 - .1]) { rbox('paint', x, H, a1 + .45, .06, .96, .06, P.steel, .01); rbox('paint', x, lo, bottom - .3, .08, 1.15, .08, RED, .01); } if (q) for (let k = 1; k < 5; k++) { const a = a1 + (bottom - a1) * k / 5, y = H + (lo - H) * k / 5; for (const x of [x0 + .02, x1 - .02]) rbox('paint', x, y + .6, a, .14, .04, .04, P.steel, .005); }
    b.addLamp({ d: tf.d(d), y: -.8, a0: tf.ra([a0, bottom])[0], a1: tf.ra([a0, bottom])[1], i: .8 });
    sign(['E', d, H + 2.62, a1 + .2, 3.1, .3], OUT, .9, P.dark, .08); sign(['W', d, H + 2.62, a1 + .12, 3.1, .3], BANDS, .9); void n;
    // lift box: yellow panels, orange corners, steel door
    const l = n === 1 ? -68.9 : -70.6, X = 1.05; span('plaster', [d - X, d + X], [H, H + 3.02], [l - 1.25, l + 1.25], OCHRE, { us: .5 }); for (const x of [-X, X]) for (const z of [-1.25, 1.25]) rbox('paint', d + x, H, l + z, .12, 3.05, .12, rgb(0xa9672c), .015); for (const s of [-1, 1]) { box('paint', d + s * (X + .005), H + 1.5, l, .02, .04, 2.4, rgb(0xb98a3a)); box('paint', d + s * (X + .005), H + .7, l, .02, .04, 2.4, rgb(0xb98a3a)); } rbox('paint', d, H, l + 1.27, 1.22, 2.3, .06, rgb(0x8c9295), .01); for (const x of [-.27, .27]) box('paint', d + x, H + .03, l + 1.31, .52, 2.12, .02, rgb(0xb9bfc1)); face('wsg', 'E', d + .84, H + 1.15, l + 1.27, .2, .3, { uv: V.park, lit: .5 }); w.busy(d, l, X + .15, 1.5);
  }
  // ---- red name bands between the posts, black diamonds, benches, machines
  yield;
  for (const [d, dirs, as] of [[3.42, ['N', 'S'], [-73.9, -43.5, -31.2, -18.9, -6.6]], [6.68, ['N', 'S'], [-43.5, -31.2, -18.9, -6.6]], [-7.15, ['S', 'N'], [-73, -42.5, -30.2, -17.9, -5.6]]] as [number, ('N' | 'S')[], number[]][]) for (const a of as) { if (Math.abs(a) > 70) continue; span('paint', [d - .035, d + .035], [H + 2.42, H + 2.76], [a - 3, a + 3], P.dark); for (const s of dirs) sign([s, d + (s === 'S' ? .045 : -.045), H + 2.59, a, 5.96, .33], BANDS, .85); for (const z of [-2.8, 2.8]) for (const k of [0]) box('paint', d, H + 2.76, a + z + k, .04, .8, .04, CREAM); }
  yield;
  for (const [d, a, n] of [[2.55, -37.4, 0], [7.35, -37.4, 2], [2.55, -12.7, 0], [7.35, -12.7, 2], [-6.5, -36.4, 1], [-6.5, -11.8, 1], [2.55, -74, 0], [7.35, -74, 2]] as const) { sign(['W', d, H + 2.92, a - .05, .96, .75], DIA[n], .95); sign(['E', d, H + 2.92, a + .05, .96, .75], DIA[n], .95); box('paint', d, H + 2.54, a, .98, .77, .08, P.dark); box('paint', d, H + 3.3, a, .05, .5, .05, CREAM); }
  yield;
  for (const c of e.covers) c.round = true; for (const [d, a] of [[4.1, -47.6], [-9.7, -47.6]]) sign(['E', d, H + 2.75, a, .6, .35], RUN, 1, P.white, .04);
  yield;
  for (const [d, a, f] of [[3.42, -40.4, -1], [3.42, -28, -1], [6.68, -34.2, 1], [6.68, -21.8, 1], [3.42, -9.6, -1], [6.68, -3.6, 1], [-11.6, -39.4, 1], [-11.9, -26, 1], [-11.9, -20, 1], [-11.9, -9.4, 1]] as const) { rbox('conc', d, H, a, .42, .36, .5, PALEY, .03); for (const z of [-.86, .86]) rbox('conc', d, H, a + z, .42, .36, .22, PALEY, .03); for (const [x, y, k] of [[-.12, .4, 0], [.12, .4, 0], [-.27, .66, 1], [-.29, .86, 1]]) rbox('paint', d + x * f, H + y, a, k ? .035 : .2, k ? .13 : .035, 2.2, k ? rgb(0x5f8f93) : rgb(0xa9b0b0), .012); for (const z of [-1.1, 0, 1.1]) beam('paint', [d - .16 * f, H + .36, a + z], [d - .3 * f, H + .98, a + z], .05, .05, RED); w.busy(d, a, .5, 1.3); }
  // ---- uncovered ends: double globe lamps, free-standing bands, notices
  yield;
  const lamp2 = (d: number, a: number) => { add('paint', rodT, d, H, a, { sc: [.07, .5, .07], col: P.dark }); add('paint', rodT, d, H + .5, a, { sc: [.04, 3.3, .04], col: P.dark }); beam('paint', [d, H + 3.72, a - .55], [d, H + 3.72, a + .55], .04, .04, P.dark); for (const z of [-.55, .55]) { add('paint', globeT, d, H + 3.74, a + z, { col: rgb(0xe9e6da), lit: 1.7 }); add('paint', hoodT, d, H + 3.74, a + z, { col: P.dark }); } w.busy(d, a, .15, .15); };
  yield;
  for (const a of [-172, -155, -138, -121, -104, 16, 32, 47]) lamp2(-12.7, a); for (const a of [-111, -99, -83, 14, 31, 48, 65, 81]) lamp2(a > 70 ? 3.9 : 5, a);
  yield;
  const stand = (d: number, a: number, L: number, uv: typeof OUT, post: RGB, h = .36) => { for (const z of [-L / 2, L / 2]) rbox('paint', d, H, a + z, .1, 2.9, .1, post, .015); span('paint', [d - .035, d + .035], [H + 2.5, H + 2.5 + h], [a - L / 2, a + L / 2], P.dark); for (const s of ['N', 'S'] as const) sign([s, d + (s === 'S' ? .045 : -.045), H + 2.5 + h / 2, a, L - .02, h], uv, .85); w.busy(d, a - L / 2, .15, .15); w.busy(d, a + L / 2, .15, .15); };
  yield;
  for (const [d, c] of [[4.4, P.steel], [-10.2, RED]] as const) { stand(d, -93, 3, NAMER, c); stand(d, -89, 3, NAMER, c); stand(d, -80.6, 3.4, OUT, c); } stand(4.6, 22, 3, NAMER, P.steel); stand(4.6, 57, 3, NAMER, P.steel); stand(-10.2, 24, 3, NAMER, RED);
  yield;
  for (const [a, dir, D] of [[-116.6, 'E', 4.9], [98, 'W', 3.5]] as const) { for (const x of [-.62, .62]) { rbox('paint', D + x * .8, H, a, .08, 1.95, .08, rgb(0x5a6064), .01); rbox('paint', D + x * .8, H, a, .2, .03, .2, P.dark); } sign([dir, D, H + 1.5, a, 1.24, .86], NOGO, .5, rgb(0x8f1b25), .05); w.busy(D, a, .8, .2); } for (const a of [-88, -26, 40]) sign(['N', 1.6, H - .3, a, 1.05, .35], WARN, .3);

  // ================ houses and streets behind platform 2
  yield;
  const T0 = -20.6; w.solid([-99.6, -73.6], [-27, -14.6]); w.solid([-34.4, -4.6], [-19.4, -12.85]);
  yield;
  yield* b.sp.rigidly(tf.a(0), function* () {
    // old station house: two floors, gables to both sides and one over the doors
    const old = { y0: H - .5, wall: 'plaster', tint: OCHRE, base: rgb(0xcbb48c), trim: rgb(0xf1e6d2), roof: 'gable', roofCol: rgb(0xb0623d), win: 'arch', quoin: true, floors: 2 } as const, tidy = (a0: number, a1: number, d0: number, d1: number, y: number) => { for (const a of [a0, a1]) for (const d of [d0, d1]) for (let k = 0; k < (q ? 10 : 0); k++) rbox('paint', d, H + k * .66, a, k % 2 ? .5 : .74, .36, k % 2 ? .74 : .5, rgb(0xd9823c), .02); span('paint', [d0 - .12, d1 + .12], [y, y + .22], [a0 - .12, a1 + .12], rgb(0xf0e4cd)); };
    yield;
    w.bld({ ...old, a: [-99.3, -73.9], d: [-26.6, -14.9], h: H + 6.8, rise: 2.9 }); tidy(-99.3, -73.9, -26.6, -14.9, H + 3.4); w.bld({ ...old, a: [-90.6, -82.6], d: [-23.5, -14.4], h: H + 6.8, rise: 2.5 });
    yield;
    w.bld({ ...old, a: [-125.2, -112.2], d: [-33.4, -21.6], h: G(-28, -111) + 6.6, y0: G(-28, -111) - .6, rise: 2.7 }); w.bld({ ...old, a: [-125.2, -112.2], d: [-52.5, -34.5], h: G(-44, -111) + 6.2, y0: G(-44, -111) - .6, rise: 2.7 });
    yield;
    for (const [a, d, y] of [[-73.88, -20.75, H + 8.1], [-112.17, -27.5, G(-28, -111) + 7.7]] as const) { const pts = Array.from({ length: 17 }, (_, i): P3 => [d + Math.cos(i * Math.PI / 8) * .55, y + Math.sin(i * Math.PI / 8) * .55, a + .05]); pipe(pts, .08, rgb(0xf0e4cd), 6); face('win', 'E', d, y, a + .03, .78, .78, { col: rgb(0x2c3a42) }); }
    yield;
    for (const x of [-24.4, -20.75, -17.1]) { rbox('paint', x, H, -73.86, 1.4, 2.75, .12, rgb(0xf0e4cd), .02); rbox('paint', x, H, -73.82, 1.05, 2.45, .12, rgb(0x3c4247), .02); face('win', 'E', x, H + 1.75, -73.75, .8, 1.1, { col: rgb(0x2c3a42) }); }
    yield;
    sign(['E', -20.75, H + 4.6, -73.8, 3, .4], NAMER, .8, P.dark, .06); sign(['S', -14.3, H + 4.5, -86.6, 3.6, .48], NAMER, .8, P.dark, .06);
    // low cream hall on the platform: joints, dark openings, orange machines
    yield;
    { const f = -12.85, z0 = -34.2, z1 = -4.8; span('plaster', [-19.2, f], [H - 1.5, H + 3.5], [z0, z1], PALEY, { us: .4 }); span('paint', [-19.35, f + .15], [H + 3.42, H + 3.6], [z0 - .15, z1 + .15], rgb(0xd3c49d)); span('conc', [-19.1, f - .1], [H + 3.58, H + 3.62], [z0 + .1, z1 - .1], rgb(0x9b978d), { us: .2 }); for (let a = z0 + 2.45; a < z1; a += 2.45) box('paint', f + .01, H, a, .02, 3.4, .04, rgb(0xb9a97f)); box('paint', f + .02, H, (z0 + z1) / 2, .05, .3, z1 - z0, rgb(0xb7a57c));
      for (const [a, W] of [[-30, 2], [-15.8, 3.2], [-7, 1.6]] as const) { rbox('paint', f + .03, H, a, .1, 2.5, W, P.dark, .02); face('room', 'S', f + .09, H + 1.2, a, W - .2, 2.3, { col: [.5, .66, .46], uv: [a, 2.3, a + W, .1] }); face('glass', 'S', f + .1, H + 1.2, a, W - .2, 2.3, { col: P.glass }); } for (const a of [-23.6, -22.5, -11.8]) { rbox('paint', f + .42, H, a, .74, 1.95, .98, rgb(0xd2491f), .04); face('wsg', 'S', f + .795, H + 1.35, a, .62, .82, { uv: V.map, lit: 1 }); box('paint', f + .8, H + .5, a, .02, .26, .5, P.dark); w.busy(f + .45, a, .5, .6); } rbox('paint', -16, H + 3.6, -26, 1.3, .9, 2, rgb(0xc4c6c1), .04); rbox('paint', -16.5, H + 3.6, -10.5, 1.2, .8, 1.6, rgb(0xc4c6c1), .04); for (let a = -33; a < -6; a += 6.4) if (q) face('win', 'N', -19.22, H + 2.1, a + 3, 2.2, 1, { col: rgb(0x33424b) }); }
    // paved terrace beside the stairs and the car park fence: ochre wall, posts bent inwards
    yield;
    { const m = (d: number) => H - .004 - (d < -14 ? 0 : 0); w.cut([-73.6, -34.2], [T0, -12.6]); w.land('pave', -73.8, -34.1, T0, -13.2, m, rgb(0xa98379), 1 / 2.4, 4); if (q) for (const d of [-14.6, -16.6, -18.6]) quad('wmk', [d - .18, H + .008, -73.6], [d + .18, H + .008, -73.6], [d + .18, H + .008, -34.4], [d - .18, H + .008, -34.4], { col: rgb(0x8a4a44) }); w.solid([-73.8, -34.2], [-20.5, -13.42]); }
    yield;
    const bent = (a0: number, a1: number, d: number, lo: number) => { span('plaster', [d - .12, d + .12], [lo - 1.2, lo + .5], [a0, a1], rgb(0xd9b468), { us: .5 }); span('paint', [d - .15, d + .15], [lo + .5, lo + .55], [a0, a1], rgb(0xc7a35c)); const n = Math.max(1, Math.round((a1 - a0) / 2.5)), y0 = lo + .55, C = rgb(0x6f767b), pt = (a: number): P3[] => [[d, y0 - .3, a], [d, y0 + 1.75, a], [d + .16, y0 + 2.05, a], [d + .5, y0 + 2.3, a]]; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, p = pt(a); for (let k = 0; k < 3; k++) beam('paint', p[k], p[k + 1], .09, .09, C); if (i === n) break; const z = pt(a0 + (a1 - a0) * (i + 1) / n), L = (a1 - a0) / n; for (const [k, h0, h1] of [[1, 0, 2.05], [2, 2.05, 2.4], [3, 2.4, 2.8]] as const) { const A = k === 1 ? [d, y0 + .05, a] as P3 : p[k - 1], B = k === 1 ? [d, y0 + .05, z[0][2]] as P3 : z[k - 1]; for (const s of [0, 1]) s ? quad('mesh', A, B, z[k], p[k], { col: C, uv: [0, h0, L, h1] }) : quad('mesh', B, A, p[k], z[k], { col: C, uv: [L, h0, 0, h1] }); } beam('paint', p[3], z[3], .04, .04, C); beam('paint', p[1], z[1], .035, .035, C); } };
    yield;
    bent(-73.4, -34.6, T0 - .12, H); bent(-181, -100, -13.7, H); bent(-4.4, 54, -13.7, H);
    // car park across the fence
    yield;
    const Y = (d: number, a: number) => G(d, a) + .06; w.sheet('wtar', [-72, -2], [-39.6, -21.2], P.tar, .4, { f: Y }); w.bays([-68, -44], -24.2, -1, { seed: 4, fill: .8, det: F ? 1 : 0 }); w.bays([-34, -19], -24.2, -1, { seed: 6, fill: .7 }); w.bays([-60, -8], -33.6, 1, { seed: 9, fill: .75, det: F ? 1 : 0 }); for (const a of [-58, -36, -14]) w.lamp(-29.6, a, undefined, 6.5, 'arm', 1); rbox('conc', -23.2, G(-23, -41) - .2, -41, 3.4, 3.1, 5.6, PALEY, .05); rbox('paint', -23.2, G(-23, -41) + 2.9, -41, 3.7, .16, 5.9, rgb(0xc9bb95), .03);
    // square with the tall totem and the stairs to the passage and the metro
    yield;
    w.sheet('wsl', [-108, -72], [-44, -27.4], rgb(0xb9a79c), .5); w.totem(-31.4, -74.6, undefined, 11.5); { const y = Math.max(G(-34.5, -84), G(-34.5, -78)) + .07, D = -36.2, a0 = -88, a1 = -78; w.cut([a0, a1], [D - 1.5, D + 1.5]); stairs(b, tf.d(D), tf.a(a1 - 2.6 * 1.75), sd as 1 | -1, y - 2.6, y, 2.9, { under: false, rail: false }); box('conc', D, y - 2.7, (a0 + a1 - 4.5) / 2, 3, .1, a1 - 4.5 - a0, rgb(0x6b6f72), { us: .4 }); for (const s of [-1, 1]) { span('wwb', [D + s * 1.6 - .1, D + s * 1.6 + .1], [y - 2.7, y], [a0, a1], [.96, .96, .94], { us: .5 }); span('pmb', [D + s * 1.6 - .1, D + s * 1.6 + .1], [y, y + .95], [a0 - .1, a1], MARB, { us: .83 }); pipe([[D + s * 1.6, y + 1.08, a1], [D + s * 1.6, y + 1.08, a0]], .024, P.steel, 8); } span('pmb', [D - 1.7, D + 1.7], [y - .4, y + .95], [a0 - .2, a0], MARB, { us: .83 }); span('wwb', [D - 1.6, D + 1.6], [y - 2.7, y - .4], [a0 - .1, a0 + .02], [.96, .96, .94], { us: .5 }); face('paint', 'E', D, y - 1.5, a0 + .04, 2.2, 2.2, { col: [.05, .05, .055] }); sign(['E', D, y + .5, a0 + .03, 2.4, .32], V.way, .8); w.board(D - 3.4, a1 - 1, 'S', V.metro, 1.3, .9, G(D - 3.4, a1 - 1)); }
    yield;
    for (const [d, a, k] of [[-30, -104, 1], [-41, -100, 1.1], [-41.8, -76, 1], [-29.4, -92, .85], [-41, -62, 1], [-41, -40, 1.1], [-41, -20, .95], [-40.6, -4, 1.05]] as const) w.tree(d, a, k); for (const a of [-98, -80]) w.lamp(-40, a, undefined, 6); w.bench(-32, -96, 1); w.bench(-32, -90, 1); w.folk(-33, G(-33, -92) + .06, -92, .4, [-33.6, -104]); w.folk(-31.5, G(-31.5, -80) + .06, -80, 2); w.folk(-18, H, -58, 0, [-17.6, -40]); w.folk(-17, H, -70, 1.6);
    // green strip along the car park, trees behind the far end of platform 2
    yield;
    if (q) for (let a = -178, i = 0; a < 54; a += 3.4, i++) { if (a > -128 && a < 0) continue; const k = (i * 5) % 9; plant(k < 6 ? 'bush' : 'tuft', -15.2 - (k % 3) * .7, G(-15.4, a) - .05, a, k % 2 ? P.olive : P.leaf, .8 + k * .06); if (k === 4) plant('tree', -19.5, G(-19.5, a), a, P.leaf, .95 + (i % 3) * .12); }

    // ================ dry bank beyond the tracks: scrub, pines and rocks
    yield;
    const r = rng(61), n = F ? 170 : q ? 80 : 26; for (let i = 0; i < n; i++) { const a = -176 + 340 * (i + r()) / n, d = 25.5 + r() * r() * 20, g = G(d, a), k = r(); if (k < .5) plant('bush', d, g - .12, a, k < .2 ? rgb(0x7d7a45) : k < .36 ? rgb(0x93804c) : P.olive, [1 + r() * .9, .7 + r() * .9, 1 + r() * .9]); else if (k < .74) plant('tuft', d, g, a, rgb(0xb7a565), 1 + r() * .7); else if (k < .9) add('wst', rockT, d, g - .25, a, { sc: [.5 + r() * 1.1, .5 + r() * .8, .5 + r() * 1.2], ry: r() * 6, col: rgb(0xd8c39c) }); else if (d > 28) plant('tree', d + 2, G(d + 2, a), a, rgb(0x4e6b3a), 1 + r() * .5); }
    yield;
    for (const [d, a, k] of [[33, -92, 1.5], [35, -66, 1.3], [34, -20, 1.55], [36, 26, 1.4], [33, 61, 1.25], [35, 104, 1.5]] as const) plant('tree', d, G(d, a), a, rgb(0x466238), k);
  });
}
