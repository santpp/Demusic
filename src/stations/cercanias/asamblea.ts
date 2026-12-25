import { type P3, type Prof, type RGB, rgb } from './geo';
import { column, hall, lightLine } from './arch';
import { C, ad } from './kit';
import { U } from './signs';
import type { Env } from './furnish';
import { trackBed } from './nuevosministerios';
import { west } from './west';

/* Asamblea de Madrid-Entrevías: a covered box under the boulevard, built 2004-2007 with two side platforms (documented). No photograph of the platforms
 * was found, so finishes, columns and the place of the ways out are estimates in the manner of stations of those years. */
const PALE = rgb(0xe9e6dc), BASE = rgb(0x5a5d60), RED = rgb(0xc8202c), SLAB = rgb(0xb7b3a9), ALU = rgb(0xdfe2e1), GRAN = rgb(0xb9b5ab), INK = rgb(0x2a2d30);
const L0 = -11.72, R0 = 5.72, MID = -2.95, END = 112, P0 = .68, TOP = 6.5;
/** Ways out through the walls behind the platforms, metres along. */
const OUT = [-46, 58], HALF = 2.1, HEAD = 3.35;

export function asamblea(e: Env) {
  const { b, q, tf } = e, w = west(e), low = q < 1; b.ambient = .24; e.shell = tf.ra([-END, END]); const [A0, A1] = e.shell;
  for (const d of [3.1, -9.1]) { lightLine(b, () => tf.d(d), 4.13, A0, A1, .2, 3, null); } lightLine(b, () => tf.d(MID), 5.85, A0, A1, .1, 1.1, [1.4, 6.6], true);
  for (const a of OUT) for (const n of [-1, 1]) { const [x, z] = tf.ra([a - 1.8, a + 1.8]); b.addLamp({ d: tf.d(n > 0 ? R0 + 3 : L0 - 3), y: 3.6, a0: x, a1: z, i: 2.4 }); }
  const [l, r] = tf.rd([L0, R0]);
  hall(b, { a0: A0, a1: A1, wl: () => l, wr: () => r, bands: [], ceil: [[0, TOP], [1, TOP]], ceilMat: 'conc', ceilCol: SLAB, portal: [true, true], portalCol: rgb(0xa9a59b), tracks: e.tr, openLeft: true, openRight: true });
  // ---- walls: grey base, tall pale panels, a red line, concrete above; open at the ways out
  for (const [d, n] of [[L0, 1], [R0, -1]] as [number, number][]) {
    const band = (m: string, y0: number, y1: number, col: RGB, a0: number, a1: number, k = .42, o = 0) => { const N = Math.max(1, Math.round((y1 - y0) / 1.2)), P: Prof = Array.from({ length: N + 1 }, (_, i) => [d + n * o, y1 + (y0 - y1) * i / N]); w.sw(m, () => (n > 0 ? P : [...P].reverse()), a0, a1, { wall: true, col, vs: k }); };
    let x = -END; for (const a of [...OUT, 1e3]) { const z = Math.min(END, a - HALF); band('conc', -.5, P0, C.grey, x, z); band('paint', P0, 1.02, BASE, x, z); band('panel', 1.02, 3.1, PALE, x, z, .48); band('panel', 3.22, 4.3, PALE, x, z, .48); band('paint', 3.1, 3.22, RED, x, z, 1, .015); if (a < 1e3) { band('conc', -.5, P0, C.grey, a - HALF, a + HALF); band('panel', HEAD, 4.3, PALE, a - HALF, a + HALF, .48); } x = a + HALF; }
    band('conc', 4.3, TOP, SLAB, -END, END, .25);
    // ---- a way out: portal, passage, steps and an escalator going up from the platform
    const F = n > 0 ? 'S' : 'N', D = (o: number) => d - n * o;
    for (const a of OUT) {
      const Q = (m: string, A: P3, B: P3, X: P3, Y: P3, col: RGB, flip: boolean, lit?: number) => (flip === n > 0 ? w.quad(m, B, A, Y, X, { col, lit, uv: [A[0] * .4 + A[2] * .4, -X[1] * .4, B[0] * .4 + B[2] * .4, -A[1] * .4] }) : w.quad(m, A, B, X, Y, { col, lit, uv: [A[0] * .4 + A[2] * .4, -X[1] * .4, B[0] * .4 + B[2] * .4, -A[1] * .4] }));
      w.land('gran', a - HALF, a + HALF, Math.min(D(-.02), D(3)), Math.max(D(-.02), D(3)), () => P0, rgb(0xd8d4ca), .5, 4);
      for (const z of [-1, 1]) { Q('panel', [d, P0, a + z * HALF], [D(9), P0, a + z * HALF], [D(9), 7.6, a + z * HALF], [d, HEAD, a + z * HALF], PALE, z > 0); w.box('paint', d + n * .06, P0, a + z * (HALF + .11), .16, HEAD - P0 + .22, .22, rgb(0xaeb4b8)); }
      w.box('paint', d + n * .06, HEAD, a, .16, .22, HALF * 2, rgb(0xaeb4b8)); Q('panel', [d, HEAD, a - HALF], [d, HEAD, a + HALF], [D(9), 7.6, a + HALF], [D(9), 7.6, a - HALF], rgb(0xd5d4cd), true); Q('paint', [D(8.9), 3.4, a - HALF], [D(8.9), 3.4, a + HALF], [D(8.9), 7.8, a + HALF], [D(8.9), 7.8, a - HALF], rgb(0xf2f0e8), false, .8);
      const N = low ? 9 : 18; for (let i = 0; i < N; i++) { const o = 2.6 + i * 6 / N, y = P0 + i * 3.4 / N; w.span('paint', [Math.min(D(o), D(o + 6 / N)), Math.max(D(o), D(o + 6 / N))], [y - .3, y + 3.4 / N], [a - HALF, a + .3], i % 2 ? rgb(0xb4b1a8) : rgb(0xaaa79e)); }
      w.quad('metal', ...(n > 0 === true ? [[D(2.3), P0 + .05, a + .5], [D(2.3), P0 + .05, a + 1.7], [D(8.6), P0 + 3.45, a + 1.7], [D(8.6), P0 + 3.45, a + .5]] : [[D(2.3), P0 + .05, a + 1.7], [D(2.3), P0 + .05, a + .5], [D(8.6), P0 + 3.45, a + .5], [D(8.6), P0 + 3.45, a + 1.7]]) as [P3, P3, P3, P3], { col: rgb(0x50545a) });
      for (const z of [.42, 1.8]) { w.quad('glass', [D(1.9), P0 + .1, a + z], [D(8.6), P0 + 3.5, a + z], [D(8.6), P0 + 4.4, a + z], [D(1.9), P0 + .95, a + z], { col: C.glass }); w.pipe([[D(1.6), P0 + .75, a + z], [D(2), P0 + 1, a + z], [D(8.6), P0 + 4.42, a + z]], .04, C.black, 6); } w.pipe([[D(2.4), P0 + .95, a - HALF + .08], [D(8.6), P0 + 4.35, a - HALF + .08]], .025, C.steel, 6);
      w.box('paint', d + n * .5, HEAD + .27, a, .12, .46, 2.3, INK); w.face('sign', F, d + n * .565, HEAD + .5, a, 1.9, .43, { uv: U.exit, lit: .95 }); const p = e.plats.find(p => Math.abs(p.mid(0) - tf.d(d - n * -2)) < 3); if (p) e.wall.push({ p, a: tf.a(a), w: 7 });
      // lift beside it
      const z = a + 4.1; w.box('paint', d + n * .05, P0, z, .14, 2.5, 1.7, rgb(0x8f979c)); w.box('metal', d + n * .1, P0, z, .1, 2.12, 1.1, rgb(0xc8ccce)); w.box('paint', d + n * .155, P0, z, .01, 2.12, .02, INK); w.face('sign', F, d + n * .13, P0 + 2.3, z, .3, .31, { uv: U.lift, lit: .9 });
    }
    // ---- aluminium ceiling over the platform, with its edge towards the track
    const x0 = d, x1 = n > 0 ? -8.05 : 2.05, P: Prof = [[x0, 4.3], [x0 + (x1 - x0) * .5, 4.24], [x1, 4.18]]; w.sw('slat', () => (n > 0 ? [...P].reverse() : P), -END, END, { col: ALU, vs: .9 }); bar(w, 'paint', n > 0 ? [x1, x1 + .1] : [x1 - .1, x1], [4.1, 4.62], [-END, END], rgb(0xc9cdcf)); bar(w, 'paint', n > 0 ? [x1 + .1, x1 + .115] : [x1 - .115, x1 - .1], [4.2, 4.3], [-END, END], RED);
    // name boards and posters on the wall
    const p = e.plats.find(p => Math.abs(p.mid(0) - tf.d(d + n * 2)) < 3); let k = 0; for (let a = -98; a <= 98; a += 9.5, k++) { if (OUT.some(o => a > o - 5 && a < o + 8)) continue; if (k % 2) { w.box('paint', d + n * .05, 1.35, a, .1, 1.5, 2.3, rgb(0x9aa1a6)); for (const o of [-.56, .56]) w.face(o < 0 ? 'ads' : 'sign', F, d + n * .105, 2.1, a + o, 1.02, 1.4, { uv: o < 0 ? ad(k) : k % 4 === 1 ? U.poster : U.zone, lit: .9 }); if (p) e.wall.push({ p, a: tf.a(a), w: 2.6 }); } else { w.box('paint', d + n * .04, 2.36, a, .09, .62, 4.1, rgb(0xd7dadb)); w.face('sign', F, d + n * .09, 2.67, a, 3.9, .571, { uv: U.name, lit: .85 }); } }
    if (p) e.covers.push({ p, a0: p.a0, a1: p.a1, y: 4.16 });
  }
  // ---- roof beams and the columns between the tracks
  for (let a = -108; a <= 108; a += low ? 12 : 6) { w.span('conc', [L0, R0], [5.92, TOP], [a - .3, a + .3], SLAB, { us: .25, skip: 'u' }); if (a % 12 === 0) { column(b, tf.d(MID), -.4, tf.a(a), .3, 6.3, rgb(0xcbc7bc), 'conc', low ? 8 : 18); if (q) w.box('paint', MID, 1.1, a, .64, .5, .64, RED); } } bar(w, 'conc', [MID - .42, MID + .42], [-.5, .12], [-END, END], GRAN, .25);
  for (const t of [-5.92, 0]) trackBed(e, w, t, -END, END, rgb(0x98958c), null, true);
}
/** Bar of rectangular section that follows the curve of the track. */
export function bar(w: ReturnType<typeof west>, m: string, [x0, x1]: [number, number], [y0, y1]: [number, number], a: [number, number], col: RGB, vs = 1) { w.sw(m, () => [[x0, y0], [x0, y1], [x1, y1], [x1, y0], [x0, y0]], a[0], a[1], { col, vs }); }
