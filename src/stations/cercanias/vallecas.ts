import { type P3, type RGB, rgb } from './geo';
import { column } from './arch';
import { C, lift, signBox } from './kit';
import { U } from './signs';
import type { Env } from './furnish';

/*
 * Vallecas (1999): one island platform on a viaduct, above a round station hall 37 m across that stands in the street
 * between the two carriageways and is shared with the metro. Plan and position come from the open map; the facing of the
 * hall is kept plain because no picture of it was at hand.
 */
const CONC = rgb(0xc4c0b6), RIM = rgb(0xdadbd8), FRAME = rgb(0x6f777c);
export function vallecas(e: Env) {
  const { b, tf, q } = e, d = tf.d(-7), a = tf.a(-57), R = 18.5, n = q < 1 ? 24 : q < 2 ? 48 : 96, s = tf.s, top = -1.75;
  let lo = 0, hi = -9; for (let i = 0; i < 24; i++) { const t = i / 24 * Math.PI * 2, g = e.ground(d + Math.cos(t) * (R + .6), a + Math.sin(t) * (R + .6)); lo = Math.min(lo, g); hi = Math.max(hi, g); } if (top - lo < 2.6) return;
  const door = lo + 3.1, sill = Math.min(hi + .5, top - 2), head = top - .5;
  b.sp.rigid(a, () => {
    const at = (t: number, y: number, r = R): P3 => [d + Math.cos(t) * r, y, a + Math.sin(t) * r], ring = (m: string, y0: number, y1: number, r: number, col: RGB, us = 0, r1 = r, t0 = 0, t1 = Math.PI * 2, lit?: number) => { const k = Math.max(1, Math.round(n * (t1 - t0) / Math.PI / 2)); for (let i = 0; i < k; i++) { const u = t0 + (t1 - t0) * i / k, v = t0 + (t1 - t0) * (i + 1) / k; b.quad(m, at(u, y0, r), at(v, y0, r), at(v, y1, r1), at(u, y1, r1), { col, lit, uv: us ? [u * R * us, 1 - y1 * us, v * R * us, 1 - y0 * us] : undefined }); } };
    const isDoor = (t: number) => [0, Math.PI].some(c => Math.abs(Math.atan2(Math.sin(t - c), Math.cos(t - c))) < .2);
    ring('conc', lo - .8, sill, R, CONC, .25); ring('conc', head, top, R, CONC, .25);
    // glazed band all round, floor-height glass at the doors on both streets
    const N = q < 2 ? 40 : 72; for (let i = 0; i < N; i++) { const u = i / N * Math.PI * 2, v = (i + 1) / N * Math.PI * 2, w = (v - u) * R, o = i * 1.7, dr = isDoor((u + v) / 2), y0 = dr ? Math.max(lo, e.ground(...([d + Math.cos(u) * (R + .4), a + Math.sin(u) * (R + .4)] as [number, number]))) + .02 : sill, r = R + .03; b.quad('room', at(u, y0, r), at(v, y0, r), at(v, head, r), at(u, head, r), { col: [.5, .66, .5], lit: 1.1, uv: [o, head - lo, o + w, y0 - lo] }); b.quad('glass', at(u, y0, r + .05), at(v, y0, r + .05), at(v, head, r + .05), at(u, head, r + .05), { col: C.glass }); const p = at(u, y0, r + .06); if (q || !(i % 2)) b.beam('paint', p, [p[0], head, p[2]], .07, .1, { col: FRAME }); if (dr) b.beam('paint', at(u, Math.min(door, head), r + .06), at(v, Math.min(door, head), r + .06), .09, .1, { col: FRAME }); }
    ring('paint', sill - .08, sill, R + .1, FRAME); ring('paint', head, head + .08, R + .1, FRAME);
    // flat round roof with a projecting rim, tucked under the deck
    ring('paint', top, top + .4, R + 1.3, RIM); for (let i = 0; i < n; i++) { const u = i / n * Math.PI * 2, v = (i + 1) / n * Math.PI * 2; b.quad('conc', at(v, top), at(v, top, R + 1.3), at(u, top, R + 1.3), at(u, top), { col: rgb(0xb0ada5) }); b.quad('conc', at(u, top + .4, R + 1.3), at(v, top + .4, R + 1.3), at(v, top + .4, 0), at(u, top + .4, 0), { col: rgb(0x9f9c95) }); }
    // names over both doors, metro and Cercanías totem on the pavement
    for (const g of [-1, 1]) { signBox(b, d + g * (R + 1.42), top - .45, a, 5.4, 1.2, g > 0 ? 'R' : 'L', U.facade, { lit: .9 }); const D = d + g * (R + 3.4), A = a + 7.5, y = e.ground(D, A); b.box('paint', D, y - .3, A, .5, .5, 1.3, { col: C.dark }); b.box('paint', D, y + .2, A, .3, 3.9, 1.06, { col: [.9, .032, .05], lit: .25 }); for (const f of ['L', 'R'] as const) b.panel('sign', D + (f === 'R' ? .156 : -.156), y + 3.5, A, .98, .98, f, { uv: U.mark, lit: 1 }); for (const z of [-2.6, 2.6]) { const X = d + g * (R + .85), Y = e.ground(X, a + z); column(b, X, Y - .2, a + z, .13, top - Y + .2, FRAME, 'paint', 12); } }
  });
  const p = e.plats.find(x => x.island && Math.abs(x.mid(a) - d) < 4); if (p) { const z = tf.a(-66); lift(b, p.mid(z), z, p.h, p.h + 2.9, s > 0 ? 'F' : 'B', C.steel, 2, 2.2); p.busy.push({ a0: z - 1.9, a1: z + 1.9, d0: p.mid(z) - 1.2, d1: p.mid(z) + 1.2 }); }
}
