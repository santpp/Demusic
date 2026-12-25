import { type P3, type Prof, type RGB, rgb } from './geo';
import { building, column, hall, lightLine } from './arch';
import { C, lift, setFine, signBox, stairs, focus } from './kit';
import { U } from './signs';
import type { Env } from './furnish';
import type { Plat } from './platforms';

/*
 * Chamartín as it has been since the 2022-2026 works: red steel canopies with haunched arms over red concrete platforms,
 * the concourse bridging the tracks at the south end, its terracotta barrel vaults, white glazed ramp roofs and the white
 * high-speed hall on the east side. Positions are metres in the reference frame (C-7 northbound on track 12), from the open
 * map; shapes and colours follow Adif's own photographs of the station.
 */
const RED = rgb(0x86332a), OXIDE = rgb(0x6b2820), WHITE = rgb(0xeef0ef), SHEET = rgb(0x9fa4a6), UNDER = rgb(0x83868a), TERRA = rgb(0xa8503f), CONC = rgb(0xc2beb4), STAIN = rgb(0xaab0b4);
/** Track centres by number. 9 and 10 swing to the inner pair (9B, 10B) north of -117. */
const VIA = [-88.1, -84.8, -72.9, -69.5, -57.4, -53.8, -41.7, -38.6, -27.3, -15.8, -3.2, 0, 12.2, 15.6, 26.7, 30.6, 42, 46, 57.4, 68.6, 81, 86.2, 96.8, 101.4, 113];
/** High-speed platforms: edges, south and north end, ends of the old canopy, line of the building front. */
const HS: [d0: number, d1: number, a0: number, a1: number, c1: number, front: number][] = [[17.3, 25.05, -262, 287, 183, -227.7], [32.25, 40.35, -270, 330, 267, -227.7], [47.65, 55.75, -270, 335, 335, -227.7], [70.25, 79.35, -269, 191, 184, -227.7], [87.85, 95.15, -262, 185, 185, -190], [103.05, 111.35, -261, 184, 184, -190]];
type S = { p: Plat | null; a0: number; a1: number; h: number; L(a: number): number; R(a: number): number };

/** Butterfly canopy on one row of box columns: arms sweep up from the column to both edges, sheets run across the platform. */
function canopy(e: Env, s: S, a0: number, a1: number, white: boolean, cheap = false) {
  const { b, q } = e; if (a1 - a0 < 6) return; const F = b.fine && !cheap, col = white ? WHITE : RED, h = s.h, hw = (a: number) => (s.R(a) - s.L(a)) / 2 - .24, m = (a: number) => (s.L(a) + s.R(a)) / 2, yc = h + 4.42, ye = h + 4.86, top = white ? WHITE : SHEET, bot = white ? rgb(0xd9dddd) : UNDER;
  const Y = (t: number) => yc + (ye - yc) * Math.abs(t), D = (a: number, t: number) => m(a) + hw(a) * t; b.addLamp({ d: m((a0 + a1) / 2), y: yc - .25, a0, a1, i: 1.5 });
  // ribbed sheets: the ribs run across, so u is the distance along the platform
  for (const [y, c, up] of [[.12, top, true], [0, bot, false]] as [number, RGB, boolean][]) b.sweep('corr', a => { const P: Prof = [-1, 0, 1].map(t => [D(a, t), Y(t) + y, t * 1.4]); return up ? P : P.reverse(); }, a0, a1, { col: c, vs: 1, wall: true });
  for (const t of [-1, 1]) b.sweep('paint', a => { const d = D(a, t), P: Prof = [[d, Y(t) - .06], [d, Y(t) + .17]]; return t < 0 ? P : P.reverse(); }, a0, a1, { col: white ? WHITE : rgb(0xc3c7c8) });
  for (const [a, z] of [[a0, -1], [a1, 1]]) for (const t of [-1, 0]) { const u: P3 = [D(a, t), Y(t) - .02, a], v: P3 = [D(a, t + 1), Y(t + 1) - .02, a], k = (p: P3): P3 => [p[0], p[1] + .16, p[2]]; if (z < 0) b.quad('paint', u, v, k(v), k(u), { col: top }); else b.quad('paint', v, u, k(u), k(v), { col: top }); }
  const pur = q < 1 || cheap ? [] : q < 2 ? [-.66, .66] : [-.88, -.6, -.32, .32, .6, .88]; for (const t of pur) b.sweep('paint', a => { const d = D(a, t), y = Y(t); return [[d + .05, y], [d + .05, y - .13], [d - .05, y - .13], [d - .05, y]]; }, a0, a1, { col: white ? rgb(0xc9cdcd) : rgb(0x4a3a37) });
  // spine beam with the light fittings on its flanks
  b.sweep('paint', a => { const d = m(a); return [[d + .13, yc], [d + .13, yc - .34], [d - .13, yc - .34], [d - .13, yc]]; }, a0, a1, { col });
  const n = Math.max(1, Math.round((a1 - a0 - 4) / 10.5)), gap = (a1 - a0 - 4) / n;
  for (let i = 0; i <= n; i++) {
    const a = a0 + 2 + i * gap, d = m(a), k = .2, y1 = yc - .3; s.p?.busy.push({ a0: a - .35, a1: a + .35, d0: d - .35, d1: d + .35 });
    if (white) { column(b, d, h, a, .16, y1 - h, WHITE, 'paint', q < 2 ? 8 : 20); if (F) b.rbox('paint', d, h, a, .46, .03, .46, { col: C.steel }); }
    else if (F) { for (const x of [-1, 1]) b.rbox('paint', d + x * k, h, a, .024, y1 - h, .4, { col, r: .005 }); b.box('paint', d, h, a, .38, y1 - h, .3, { col, skip: 'ud' }); b.rbox('paint', d, h + .004, a, .62, .02, .62, { col: C.dark }); } else b.box('paint', d, h, a, .4, y1 - h, .4, { col, skip: 'ud' });
    // haunched arms: a quarter curve out of the column, then a long taper to the edge
    const N = F ? 8 : q ? 4 : 2, W = hw(a) + .07, bt = (u: number) => { const z = u * W; const arc = z < 1.5 ? 1.05 * (1 - Math.sin(Math.acos(1 - Math.max(0, z - k) / (1.5 - k)))) : 0; return Y(u) - .2 - .3 * (1 - u) - arc; }, us = Array.from({ length: N + 1 }, (_, j) => { const t = j / N; return k / W + (1 - k / W) * t ** 1.7; });
    for (const g of [-1, 1]) for (let j = 0; j < N; j++) {
      const u = us[j], v = us[j + 1], x = d + g * u * W, z = d + g * v * W, w = F ? .03 : .1, f = .1, A = (X: number, y: number, o: number): P3 => [X, y, a + o], yu = Y(u) - .02, yv = Y(v) - .02, Q = (p: P3, r: P3, c: P3, t: P3, flip: boolean) => (flip ? b.quad('paint', r, p, t, c, { col }) : b.quad('paint', p, r, c, t, { col }));
      Q(A(x, bt(u), -w), A(z, bt(v), -w), A(z, yv, -w), A(x, yu, -w), g < 0); Q(A(z, bt(v), w), A(x, bt(u), w), A(x, yu, w), A(z, yv, w), g < 0); Q(A(x, bt(u), f), A(z, bt(v), f), A(z, bt(v), -f), A(x, bt(u), -f), g < 0);
      if (F) { for (const o of [-1, 1]) Q(o < 0 ? A(x, bt(u), -f) : A(z, bt(v), f), o < 0 ? A(z, bt(v), -f) : A(x, bt(u), f), o < 0 ? A(z, bt(v) + .024, -f) : A(x, bt(u) + .024, f), o < 0 ? A(x, bt(u) + .024, -f) : A(z, bt(v) + .024, f), g < 0); Q(A(z, bt(v) + .024, f), A(x, bt(u) + .024, f), A(x, bt(u) + .024, w), A(z, bt(v) + .024, w), g > 0); if (j === N - 1) b.box('paint', z, bt(1), a, .024, yv - bt(1), .2, { col: white ? WHITE : rgb(0xb5402f) }); }
    }
  }
  // light fittings halfway along the arms, one a side in every bay, and one below the spine
  if (cheap && q < 2) return; for (let i = 0; i < n; i++) for (const t of cheap ? [-.52, .52] : [-.52, 0, .52]) { const a = a0 + 2 + (i + (t ? .5 : .28)) * gap, d = D(a, t), y = Y(t) - (t ? .13 : .34); if (F) b.rbox('paint', d, y - .07, a, .17, .07, 1.55, { col: rgb(0xd5d8d8), r: .015 }); b.box('paint', d, y - .1, a, .13, .035, 1.46, { col: [1, 1, .97], lit: 2.6 }); }
}
/** White roof that follows the stairs or ramp down from the building: folded, with glass triangles between its ribs. */
function rampRoof(e: Env, s: S, front: number, dir: number, len: number, y0: number, w: number) {
  const { b, q } = e, y1 = s.h + 4.95, end = front + dir * len, A0 = Math.min(front, end), A1 = Math.max(front, end), Y = (a: number) => y0 + (y1 - y0) * Math.min(1, Math.abs(a - front) / len), m = (a: number) => (s.L(a) + s.R(a)) / 2, W = (a: number) => Math.min(w, (s.R(a) - s.L(a)) / 2 - .3), rise = .55, low = q < 1;
  b.addLamp({ d: m((A0 + A1) / 2), y: (y0 + y1) / 2 - .4, a0: A0, a1: A1, i: 1.6 });
  for (const g of [-1, 1]) { // outer fold: opaque; inner fold: glazed triangles
    b.sweep('paint', a => { const P: Prof = [[m(a) + g * W(a) * .52, Y(a) + rise * .52], [m(a) + g * W(a), Y(a) + rise]]; return g > 0 ? P : P.reverse(); }, A0, A1, { col: WHITE }); b.sweep('paint', a => { const P: Prof = [[m(a) + g * W(a) * .52, Y(a) + rise * .52 - .04], [m(a) + g * W(a), Y(a) + rise - .04]]; return g > 0 ? P.reverse() : P; }, A0, A1, { col: rgb(0xe2e5e5) });
    b.sweep('paint', a => { const d = m(a) + g * W(a), P: Prof = [[d, Y(a) + rise - .34], [d, Y(a) + rise + .2]]; return g < 0 ? P : P.reverse(); }, A0, A1, { col: WHITE }); b.sweep('paint', a => { const d = m(a) + g * (W(a) - .06), P: Prof = [[d, Y(a) + rise - .34], [d, Y(a) + rise + .2]]; return g < 0 ? P.reverse() : P; }, A0, A1, { col: WHITE });
    b.sweep('glass', a => [[m(a), Y(a)], [m(a) + g * W(a) * .52, Y(a) + rise * .52]], A0, A1, { col: C.glass });
  }
  b.sweep('paint', a => { const d = m(a), y = Y(a); return [[d + .14, y + .02], [d + .14, y - .3], [d - .14, y - .3], [d - .14, y + .02], [d + .14, y + .02]]; }, A0, A1, { col: WHITE });
  const n = Math.round(len / (low ? 4 : 3)); for (let i = 0; i <= n; i++) { const a = A0 + (A1 - A0) * i / n, z = Math.min(A1, a + (A1 - A0) / n); for (const g of [-1, 1]) { b.beam('paint', [m(a) + g * .1, Y(a) - .1, a], [m(a) + g * (W(a) - .06), Y(a) + rise - .12, a], .1, .2, { col: WHITE }); if (!low && i < n) b.beam('paint', i % 2 ? [m(a) + g * .1, Y(a), a] : [m(a) + g * W(a) * .52, Y(a) + rise * .52, a], i % 2 ? [m(z) + g * W(z) * .52, Y(z) + rise * .52, z] : [m(z) + g * .1, Y(z), z], .05, .07, { col: WHITE }); } }
  for (let x = 2.6; x < len - .5; x += 5.2) { const a = front + dir * x, d = m(a); column(b, d, s.h, a, .15, Y(a) - .25 - s.h, WHITE, 'paint', low ? 6 : 16); s.p?.busy.push({ a0: a - .3, a1: a + .3, d0: d - .3, d1: d + .3 }); if (!low) for (const g of [-1, 1]) { b.rbox('paint', d + g * .22, Y(a) - .85, a, .13, .24, .13, { col: C.dark }); b.box('paint', m(a) + g * W(a) * .5, Y(a) + rise * .5 - .2, a + dir * 1.3, .08, .05, 1.5, { col: [1, 1, .97], lit: 2.8 }); } }
}
/** Escalator, or inclined moving walk when flat: steel cladding, glass sides, black handrails with turned ends. dir = 1 climbs ahead. */
function escalator(e: Env, d: number, a: number, dir: number, y0: number, y1: number, run: number, w: number, flat = false) {
  const { b, q } = e, E = a + dir * run, z = (t: number, o: number): P3 => [d, y0 + (y1 - y0) * t + o, a + (E - a) * t], at = (p: P3, x: number): P3 => [p[0] + x, p[1], p[2]], W = w / 2, quad = (m: string, A: P3, B: P3, D: P3, F: P3, f: boolean, c: RGB) => (f ? b.quad(m, A, B, D, F, { col: c }) : b.quad(m, B, A, F, D, { col: c }));
  const n = flat || !b.fine ? 0 : Math.round((y1 - y0) / .2); if (n) for (let i = 0; i < n; i++) { const p = z(i / n, 0), r = z((i + 1) / n, 0); quad('paint', at(p, -W + .1), at(p, W - .1), [d + W - .1, r[1], p[2]], [d - W + .1, r[1], p[2]], dir > 0, rgb(0x2b2e30)); quad('paint', [d - W + .1, r[1], p[2]], [d + W - .1, r[1], p[2]], at(r, W - .1), at(r, -W + .1), dir > 0, rgb(0x54585b)); } else quad('paint', at(z(0, .03), -W), at(z(0, .03), W), at(z(1, .03), W), at(z(1, .03), -W), dir > 0, rgb(0x46494c));
  quad('metal', at(z(0, -.55), W), at(z(0, -.55), -W), at(z(1, -.75), -W), at(z(1, -.75), W), dir > 0, STAIN);
  for (const x of [-W, W]) { const o = Math.sign(x), f = (o > 0) === (dir > 0); quad('metal', at(z(0, -.55), x), at(z(1, -.75), x), at(z(1, .16), x), at(z(0, .16), x), f, STAIN); quad('metal', at(z(0, .02), x - o * .1), at(z(1, .02), x - o * .1), at(z(1, .16), x - o * .1), at(z(0, .16), x - o * .1), !f, STAIN); quad('metal', at(z(0, .16), x - o * .1), at(z(1, .16), x - o * .1), at(z(1, .16), x), at(z(0, .16), x), (o > 0) === (dir > 0) ? false : true, STAIN);
    b.quad('glass', at(z(0, .16), x - o * .05), at(z(1, .16), x - o * .05), at(z(1, .92), x - o * .05), at(z(0, .92), x - o * .05), { col: C.glass }); const r = at(z(0, .95), x - o * .05), t = at(z(1, .95), x - o * .05), u = dir * .9; b.pipe('paint', [[r[0], y0 + .3, a - u * .9], [r[0], y0 + .55, a - u * 1.12], [r[0], y0 + .82, a - u], r, t, [t[0], y1 + .95, E + u], [t[0], y1 + .6, E + u * 1.2]], .038, { col: C.black }); b.quad('glass', [r[0], y0 + .05, a - u], [r[0], y0 + .1, a], [r[0], y0 + .92, a], [r[0], y0 + .8, a - u], { col: C.glass }); }
}
/** Train standing on another track: a body swept over the real shape of the car, with doors, windows and bogies. */
function parked(e: Env, d: number, a0: number, len: number, kind: 'ave' | 'civia' | 'talgo') {
  const { b, q } = e, sl = kind === 'ave', y = (t: number) => t, w = 1.47, top = sl ? 3.9 : 4.2, body = kind === 'civia' ? rgb(0xe9ebec) : rgb(0xf0f1f0), stripe = kind === 'civia' ? rgb(0xc21426) : rgb(0x7a1a4c), nose = sl ? 7.5 : 2.6, a1 = a0 + len;
  const sec = (k: number, h: number): [number, number][] => { const W = w * k, H = .35 + (top - .35) * h; return [[-W * .9, .35], [-W, .85], [-W, .35 + (H - .35) * .72], [-W * .86, .35 + (H - .35) * .9], [-W * .5, H - .06], [0, H], [W * .5, H - .06], [W * .86, .35 + (H - .35) * .9], [W, .35 + (H - .35) * .72], [W, .85], [W * .9, .35]]; };
  const f = (z: number) => { const t = Math.min(1, Math.min(z - a0, a1 - z) / nose); return t >= 1 ? [1, 1] : [.42 + .58 * Math.sin(t * 1.57) ** .6, (sl ? .32 : .55) + (sl ? .68 : .45) * Math.sin(t * 1.57) ** .8]; };
  const ends = q < 1 ? 2 : 7; for (const [z0, z1, st] of [[a0, a0 + nose, nose / ends], [a0 + nose, a1 - nose, 5], [a1 - nose, a1, nose / ends]]) b.sweep('metal', a => { const [k, h] = f(a); return sec(k, h).map(([x, yy]) => [d + x, y(yy)]); }, z0, z1, { col: body, smooth: true, step: Math.max(.5, st) });
  const car = sl ? 13.1 : kind === 'talgo' ? 13.1 : 18.4; for (const g of [-1, 1]) {
    const line = (m: string, y0: number, y1: number, c: RGB, o: number, z0: number, z1: number, lit?: number) => b.sweep(m, () => { const D = d + g * (w + o), P: Prof = [[D, y0], [D, y1]]; return g < 0 ? P : P.reverse(); }, z0, z1, { col: c, lit }); line('paint', sl ? 1.35 : 1.1, sl ? 1.58 : 1.42, stripe, .012, a0 + nose, a1 - nose); if (sl) line('paint', 1.16, 1.24, rgb(0xe07b28), .012, a0 + nose, a1 - nose);
    if (kind === 'civia') line('paint', 2.86, 3.05, stripe, .012, a0 + nose, a1 - nose);
    for (let z = a0 + nose + 1; z < a1 - nose - 4; z += car) { const zz = Math.min(z + car - 1.4, a1 - nose - .4); line('win', 1.92, 2.72, rgb(0x15191c), .014, z, zz); if (q > 1) for (let t = z + 1.6; t < zz - .4; t += 2) line('metal', 1.92, 2.72, rgb(0x2c3033), .018, t, t + .09); line('paint', .5, top - .55, rgb(0x33373a), .016, zz + .55, zz + .7); for (const t of kind === 'civia' ? [z + 3.6, z + 10.4] : [z + .1]) { line('paint', .62, 2.78, kind === 'civia' ? rgb(0xc21426) : rgb(0xdfe1e1), .02, t, t + 1.3); line('win', 1.75, 2.6, rgb(0x15191c), .026, t + .2, t + 1.1); } }
  }
  b.box('paint', d, -.12, (a0 + a1) / 2, 2.3, .5, len - nose * 1.4, { col: rgb(0x1f2224) }); for (const [z, g] of [[a0, 1], [a1, -1]]) { if (sl) b.box('win', d, 2.35, z + g * nose * .47, 1.6, .5, 1.5, { col: rgb(0x14181a) }); else { b.box('win', d, 2.1, z + g * .62, 2.05, 1.05, .9, { col: rgb(0x14181a) }); } for (const x of [-.75, .75]) b.box('paint', d + x, 1.12, z + g * (sl ? .5 : .16), .2, .13, .3, { col: g > 0 ? [1, .15, .1] : [1, 1, .9], lit: 2 }); }
  e.solid.push({ a0, a1, d0: d - 1.5, d1: d + 1.5 });
}
/** Terracotta barrel vault with a deep rim and a glazed end. */
function vault(e: Env, A: [number, number], D: [number, number], y: number, top: number) {
  const { b, q, tf } = e, [a0, a1] = tf.ra(A), [d0, d1] = tf.rd(D), m = (d0 + d1) / 2, w = (d1 - d0) / 2, n = q < 1 ? 8 : 20, P = (k: number, r: number): [number, number] => { const t = Math.PI * (1 - k / n); return [m + Math.cos(t) * w * r, y + Math.sin(t) * (top - y) * r]; };
  b.sweep('corr', () => Array.from({ length: n + 1 }, (_, i) => P(i, 1)), a0, a1, { col: TERRA, vs: .8, smooth: true, step: 12 });
  for (const [z, g] of [[a0, -1], [a1, 1]]) { const Z = z - g * 1.3; for (let i = 0; i < n; i++) { const o = P(i, 1), p = P(i + 1, 1), u = P(i, .93), v = P(i + 1, .93), Q = (A: P3, B: P3, E: P3, F: P3, c: RGB, mm = 'paint', lit?: number) => (g > 0 ? b.quad(mm, B, A, F, E, { col: c, lit }) : b.quad(mm, A, B, E, F, { col: c, lit })); Q([u[0], u[1], z], [v[0], v[1], z], [p[0], p[1], z], [o[0], o[1], z], RED); Q([u[0], u[1], Z], [v[0], v[1], Z], [v[0], v[1], z], [u[0], u[1], z], rgb(0x5f241d)); Q([u[0], y, Z], [v[0], y, Z], [v[0], v[1], Z], [u[0], u[1], Z], rgb(0x1d2326), 'win', .7); }
    if (q) for (let x = -w * .86; x < w * .88; x += 1.1) b.box('paint', m + x, y, Z + g * .05, .07, Math.sqrt(Math.max(0, .93 ** 2 - (x / w) ** 2)) * (top - y), .09, { col: OXIDE }); if (q) for (const k of [.3, .6]) { const x = w * Math.sqrt(.93 ** 2 - k * k); b.box('paint', m, y + k * (top - y), Z + g * .05, x * 2, .07, .09, { col: OXIDE }); } }
}
/** White cladding with punched triangles, as on the high-speed hall. */
function punched(e: Env, face: 'F' | 'B' | 'L' | 'R', at: number, u0: number, u1: number, y0: number, y1: number) { const { b, r } = e, st = .75; for (let u = u0; u < u1; u += st) for (let y = y0; y < y1; y += st) { if (r() < .28) continue; const k = .16 + r() * .1, i = r() < .5 ? 1 : -1, s = face === 'F' || face === 'L' ? -1 : 1, P = (x: number, Y: number): P3 => (face === 'F' || face === 'B' ? [u + s * x, y + Y, at] : [at, y + Y, u + s * x]), A = P(-k, -k * i), B = P(k, -k * i), D = P(0, k * i), [a, c] = i > 0 ? [A, B] : [B, A]; b.quad('paint', a, c, D, D, { col: rgb(0x3a3f42) }); } }

export function chamartin(e: Env) {
  const { b, tf, q } = e, s = tf.s, dir = s > 0 ? 'F' : 'B', cx = (a: [number, number], d: [number, number]) => ({ a: tf.ra(a), d: tf.rd(d) }), main = e.plats.filter(p => p.w > 4); b.ambient = .2;
  // C-10 starts on track 9, whose platform is only its southern part: carry it across the dead-end 9B so that the train has a platform beside it
  const via = [...VIA]; if (s < 0 && Math.abs(tf.d(-23.65)) < 1) { via[8] = -23.65; for (const p of main) if (p.L(0) > 3 && p.L(0) < 7) { const L = p.L; p.L = a => Math.min(L(a), 1.67); p.w = p.R(0) - p.L(0); p.mid = a => (p.L(a) + p.R(a)) / 2; p.ref = p.L; p.line = p.mid; p.main = true; } }
  // red concrete paving instead of tiles
  const sw = b.sweep.bind(b); b.sweep = (m, p, a0, a1, o) => sw(m === 'pave' ? 'conc' : m, p, a0, a1, o);
  // concourse over the tracks: dark soffit on columns, open at the north end
  const w0 = tf.rd([-100, 123.5]), yS = 6.15, [h0, h1] = tf.ra([-331, -208.4]), in0 = b.inside; b.inside = (a, y) => (a > h0 && a < h1 && y < yS + .02) || !!in0?.(a, y); for (const p of main) { const x0 = Math.max(h0, p.a0), x1 = Math.min(h1, p.a1); if (x1 - x0 > 3) { for (const t of p.w > 7 ? [.27, .73] : [.5]) lightLine(b, a => p.L(a) + p.w * t, 5.25, x0, x1, .2, 2.2, [2.4, 1.6]); e.covers.push({ p, a0: x0, a1: x1, y: 5.3 }); } }
  hall(b, { a0: h0, a1: h1, wl: () => w0[0], wr: () => w0[1], tracks: e.tr, bands: [{ y0: -.5, y1: yS, m: 'conc', col: rgb(0xb1ada4) }], ceil: [[0, yS], [1, yS]], ceilMat: 'conc', ceilCol: rgb(0x8f8d88), portal: s > 0 ? [true, false] : [false, true] }); e.shell = s > 0 ? [h0, h1 + 1] : [h0 - 1, h1];
  e.floors.push({ a0: h0, a1: h1, lo: () => w0[0], hi: () => w0[1] });
  const slabs: S[] = [];
  for (const p of main) { slabs.push({ p, a0: p.a0, a1: p.a1, h: p.h, L: a => p.L(Math.max(p.a0, Math.min(p.a1, a))), R: a => p.R(Math.max(p.a0, Math.min(p.a1, a))) }); if (Math.abs(p.mid(0)) < 90) p.openL = p.openR = false; }
  // --- high-speed side: slab track and platforms that the line data does not carry
  const T = e.tr(0), near = (d: number) => T.some(t => Math.abs(t - d) < 1.6);
  { const [d0, d1] = tf.rd([13.8, 119]), [a0, a1] = tf.ra([-331, 335]); b.sweep('conc', [[d0, -.42], [(d0 + d1) / 2, -.42], [d1, -.42]], a0, a1, { col: rgb(0x9b968c), step: 10 }); e.floors.push({ a0, a1, lo: () => d0, hi: () => d1 }); }
  for (let i = 13; i < 25; i++) { const d = tf.d(VIA[i]); if (near(d)) continue; const [a0, a1] = tf.ra([-331, 335]); b.sweep('conc', [[d - 1.3, -.42], [d - 1.3, -.2], [d + 1.3, -.2], [d + 1.3, -.42]], a0, a1, { col: rgb(0xb5b1a7), step: 10 }); for (const g of [-.75, .75]) { b.sweep('metal', [[d + g - .036, -.2], [d + g - .036, 0], [d + g + .036, 0], [d + g + .036, -.2]], a0, a1, { col: rgb(0x9b8f86), step: 10 }); } }
  for (const [x0, x1, y0, y1, c1, fr] of HS) {
    const [d0, d1] = tf.rd([x0, x1]), [a0, a1] = tf.ra([y0, Math.min(335, y1)]), m = (d0 + d1) / 2, p = main.find(z => Math.abs(z.mid(0) - m) < 3) ?? null, S0: S = p ? slabs.find(z => z.p === p)! : { p: null, a0, a1, h: .76, L: () => d0, R: () => d1 }; if (Math.abs(m) > 128) continue;
    if (!p) { const h = .76, k = rgb(0x9f6259); b.sweep('conc', [[d0 + 1.5, h], [m, h], [d1 - 1.5, h]], a0, a1, { col: k, step: 10 }); for (const g of [-1, 1]) { const D = g < 0 ? d0 : d1, Q: Prof = [[D, h, 0], [D - g * 1.5, h, 1]]; b.sweep('edge', g < 0 ? Q : Q.reverse(), a0, a1, { step: 10, vs: .42 }); const F: Prof = [[D, -.45], [D, h]]; b.sweep('conc', g < 0 ? F : F.reverse(), a0, a1, { col: CONC, wall: true, step: 10 }); } b.quad('conc', [d0, -.45, a0], [d1, -.45, a0], [d1, h, a0], [d0, h, a0], { col: CONC }); b.quad('conc', [d1, -.45, a1], [d0, -.45, a1], [d0, h, a1], [d1, h, a1], { col: CONC }); }
    if (Math.abs(m) > 24) setFine(b, false); else focus(b, main[0]); const f = tf.a(fr), run = 31, end = fr + 38; rampRoof(e, S0, f, s, 38, 11.2, 3.6); for (const x of [-1.05, 1.05]) escalator(e, m + x * 1.05, f + s * run, -s, S0.h, 7.05, run, 1.5, true); S0.p?.busy.push({ a0: Math.min(f, f + s * run) - 1.5, a1: Math.max(f, f + s * run) + 1.5, d0: m - 2, d1: m + 2 });
    const [q0, q1] = tf.ra([end + 1, Math.min(c1, 335)]); canopy(e, S0, Math.max(q0, S0.a0 + .3), Math.min(q1, S0.a1 - .3), false, Math.abs(m) > 34); if (S0.p) e.covers.push({ p: S0.p, a0: q0, a1: Math.min(q1, S0.p.a1), y: S0.h + 4.05 });
  }
  // --- commuter and regional platforms, tracks 1 to 13
  for (const S1 of slabs) {
    const p = S1.p!, ref = s * p.mid(0) + (tf.d(0) * -s); if (ref > 14) continue; setFine(b, Math.abs(p.mid(Math.max(p.a0, Math.min(p.a1, 0)))) < 21); const far = Math.abs(p.mid(0)) > 34, fr = ref < -48 ? -222.6 : ref > 0 ? -218.2 : -208.2, f = tf.a(fr), nth = ref < -56 ? 117 : 123.6, cut: [number, number, boolean][] = [[fr + 19, -62, false], [-62, -14, true], [-14, nth, false]];
    for (const [x, y, w] of cut) { const [a0, a1] = tf.ra([x, y]), l = Math.max(a0, p.a0 + .3), r = Math.min(a1, p.a1 - .3); if (r - l < 6) continue; canopy(e, S1, l, r, w, far); e.covers.push({ p, a0: l, a1: r, y: p.h + 4.05 }); }
    // stairs and escalator from the footbridge, under a short white roof; lift against the building
    const a = f + s * 12.4, d = p.mid(a); if (a < p.a0 + 1 || a > p.a1 - 1) continue; const wide = p.w > 7, x = wide ? 1.05 : .78; rampRoof(e, S1, f, s, 18, 10.4, Math.min(3.7, p.w / 2 - .3)); stairs(b, d - x, a, -s as 1 | -1, p.h, 7.05, wide ? 1.7 : 1.3, { glass: true, col: rgb(0xb4b0a8) }); escalator(e, d + x, a, -s, p.h, 7.05, 11.2, 1.25); p.busy.push({ a0: Math.min(f, a) - 1.4, a1: Math.max(f, a) + 1.4, d0: d - 2.1, d1: d + 2.1 }); const l = f - s * 4.6; if (l > p.a0 + 2 && l < p.a1 - 2) { lift(b, p.mid(l), l, p.h, yS, s > 0 ? 'F' : 'B', C.steel, 1.9, 2.1); p.busy.push({ a0: l - 1.5, a1: l + 1.5, d0: p.mid(l) - 1.2, d1: p.mid(l) + 1.2 }); }
  }
  setFine(b, q > 1);
  for (let z = -324; z < -212; z += 12) { const a = tf.a(z); for (const p of main) if (a > p.a0 + .5 && a < p.a1 - .5) { const d = p.mid(a); if (p.busy.some(o => a > o.a0 - .5 && a < o.a1 + .5 && d + .5 > o.d0 && d - .5 < o.d1)) continue; b.rbox('conc', d, p.h, a, .7, yS - p.h, .9, { col: CONC, r: .03 }); p.busy.push({ a0: a - .6, a1: a + .6, d0: d - .45, d1: d + .45 }); } if (q) b.box('conc', (w0[0] + w0[1]) / 2, yS - .5, a, w0[1] - w0[0], .5, .8, { col: rgb(0x9f9c94), us: .25 }); }
  // --- the building above: glazed front with a white fascia, in the steps of the real outline
  const deck = (a: [number, number], d: [number, number], y0: number, y1: number, col: RGB, m = 'paint') => { const A = tf.ra(a), D = tf.rd(d); b.box(m, (D[0] + D[1]) / 2, y0, (A[0] + A[1]) / 2, D[1] - D[0], y1 - y0, A[1] - A[0], { col, us: m === 'conc' ? .25 : 0 }); };
  const front = (a: number, d: [number, number], y1: number, over: number) => { // curtain wall on a slab edge, leaning mullions, projecting white roof edge
    const [x0, x1] = tf.rd(d), z = tf.a(a), W = x1 - x0, m = (x0 + x1) / 2; b.panel('room', m, (7.1 + y1) / 2, z, W, y1 - 7.1, dir, { col: [.5, .78, .5], uv: [x0 + 400, y1 - 7.05, x1 + 400, .05] }); b.panel('glass', m, (7.1 + y1) / 2, z + s * .1, W, y1 - 7.1, dir, { col: rgb(0x7fb0ae) });
    for (let x = x0; x <= x1 + .01; x += q < 1 ? 6 : 1.75) b.box('paint', Math.min(x1 - .05, x + .05), 7.05, z + s * .12, .07, y1 - 7.05, .16, { col: C.steel }); for (const y of [7.05, 8.15, y1 - 1.5]) b.box('paint', m, y, z + s * .12, W, .07, .12, { col: C.steel }); b.box('paint', m, yS, z + s * .2, W + .4, .95, .5, { col: rgb(0xdcdedc) }); b.box('paint', m, y1, z + s * over / 2, W + .6, 1.25, over + .4, { col: WHITE }); };
  front(-208.4, [-46.3, 4.2], 11.6, 1.6); front(-218.2, [4.2, 24.2], 11.6, 1.6); front(-227.7, [24.2, 88], 11.8, 2.2); front(-222.8, [-100, -46.3], 11.6, 1.2);
  for (const [a, d] of [[[-227, -209], [-46.3, 4.2]], [[-227, -218.8], [4.2, 24.2]], [[-275, -223.4], [-100, -46.3]], [[-275, -227], [-46.3, 88]]] as [[number, number], [number, number]][]) { deck(a, d, 11.6, 12.7, rgb(0xb9bab6), 'conc'); } deck([-331, -275], [-100, 60], yS, 7.2, rgb(0xb4aea4), 'conc');
  for (const [d, x] of [[-46.3, [-223, -208.6]], [4.2, [-218.4, -208.6]], [24.2, [-228, -218.4]]] as [number, [number, number]][]) { const A = tf.ra(x), D = tf.d(d); b.box('paint', D, yS, (A[0] + A[1]) / 2, .3, 6.5, A[1] - A[0], { col: rgb(0xdfe2e1) }); }
  // brick parapet and vaults of 1975 behind
  for (const d of [[-93.3, -80.3], [-78.6, -65.5], [-47, -34.4], [-31.4, -11.6], [-7.6, 4.1], [7.5, 19.5], [23.3, 35.3], [38.1, 50.4], [76.3, 84.3]] as [number, number][]) vault(e, [-272.5, -231.4], d, 12.6, 12.6 + Math.min(8.6, (d[1] - d[0]) * .52)); vault(e, [-331, -231.5], [-62.2, -49.5], 12.6, 19.2);
  building(b, { ...cx([-331, -275], [-100, -62]), y0: 7.1, h: 12.4, floors: 1, wall: 'brick', tint: [1, .9, .82], win: 'band', trim: CONC, roof: 'flat' }); building(b, { ...cx([-333, -276], [24, 57]), y0: 7.1, h: 13.6, floors: 1, wall: 'brick', tint: [1, .9, .82], win: 'band', trim: CONC, roof: 'flat' });
  // everything from here is 100 m or more from the player's platforms: medium detail is enough
  const far = b as { q: number }; far.q = Math.min(q, 1);
  // hotel tower: brick bands and window strips, red crown
  building(b, { ...cx([-331, -271.5], [-126.7, -105.9]), y0: 0, h: 47, floors: 14, wall: 'brick', tint: [1, .86, .76], win: 'band', trim: rgb(0xb98a72), roof: 'flat' }); building(b, { ...cx([-318, -306], [-128, -104.6]), y0: 0, h: 54, wall: 'brick', tint: [.95, .8, .7], win: 'none', trim: RED, roof: 'flat' }); vault(e, [-303, -273], [-121, -109], 47.4, 52.4);
  building(b, { ...cx([-271, -129.5], [-114.5, -100.4]), h: 13.5, floors: 4, wall: 'brick', tint: [1, .88, .78], win: 'band', trim: CONC, roof: 'flat' }); building(b, { ...cx([-129, -64], [-128.6, -100.2]), h: 5.4, wall: 'brick', tint: [1, .88, .78], win: 'band', trim: CONC, roof: 'flat' });
  far.q = q;
  // --- white high-speed hall over tracks 22 to 25, on broad concrete piers, its end leaning out
  { const D = tf.rd([87.9, 123]), A = tf.ra([-275, -190]), zf = tf.a(-190), lean = s * 2.4, y0 = yS, y1 = 15.2, x0 = D[0], x1 = D[1], out: 'L' | 'R' = s > 0 ? 'R' : 'L', X = s > 0 ? x1 : x0, zb = tf.a(-275), P = (d: number, y: number): P3 => [d, y, zf + lean * (y - y0) / (y1 - y0)];
    const fq = (m: string, a: P3, c: P3, u: P3, v: P3, o: { col: RGB; uv?: [number, number, number, number] }) => (s > 0 ? b.quad(m, c, a, v, u, o) : b.quad(m, a, c, u, v, o)); fq('paint', P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1), { col: WHITE });
    const G = (d: number, y: number): P3 => { const p = P(d, y); return [p[0], p[1], p[2] + s * .06]; }; fq('glass', G(x0 + 1.5, 7.2), G(x1 - 9, 7.2), G(x1 - 9, 12.2), G(x0 + 1.5, 12.2), { col: rgb(0x7fb0ae) }); fq('win', G(x0 + 1.5, 7.2), G(x1 - 9, 7.2), G(x1 - 9, 12.2), G(x0 + 1.5, 12.2), { col: rgb(0x3f5f62) }); if (q) for (let d = x0 + 1.5; d < x1 - 8.9; d += 2.1) b.beam('paint', G(d, 7.2), G(d, 12.2), .08, .1, { col: C.steel });
    const side = (d: number, r: boolean) => { const u: P3[] = [[d, y0, zb], P(d, y0), P(d, y1), [d, y1, zb]]; if (r === s > 0) b.quad('paint', u[0], u[1], u[2], u[3], { col: WHITE }); else b.quad('paint', u[1], u[0], u[3], u[2], { col: WHITE }); }; side(x1, true); side(x0, false); const tq: P3[] = [[x0, y1, zb], [x1, y1, zb], P(x1, y1), P(x0, y1)]; if (s > 0) b.quad('conc', tq[0], tq[1], tq[2], tq[3], { col: CONC }); else b.quad('conc', tq[3], tq[2], tq[1], tq[0], { col: CONC });
    const z = tf.ra([-273, -238]); b.panel('room', X + s * .05, 9.4, (z[0] + z[1]) / 2, z[1] - z[0], 4, out, { col: [.5, .7, .5], uv: [0, 4.2, z[1] - z[0], .2] }); if (q) { punched(e, out, X + s * .06, z[0], z[1], 12.4, 14.2); const w = tf.ra([-228, -203]); punched(e, out, X + s * .06, w[0], w[1], 7.4, 9); punched(e, out, X + s * .06, w[0] + 2, w[1], 12, 13.6); punched(e, dir, zf + s * 3, x1 - 7.5, x1 - 2, 13, 14.4); }
    for (let i = 0; i < 6; i++) { const a = A[0] + 6 + (A[1] - A[0] - 12) * i / 5; for (const d of [x1 - .9, x0 + .1]) b.rbox('conc', d, -.5, a, 1.5, y0 + .5, 2, { col: CONC, r: .04 }); } }
  // --- neighbours on the west side, seen across the tracks
  far.q = Math.min(q, 1);
  building(b, { ...cx([16.5, 62.4], [-120.4, -99.4]), h: 9, floors: 3, wall: 'brick', tint: [1, .84, .74], win: 'band', trim: rgb(0xc9b6a4), roof: 'flat' }); building(b, { ...cx([65.1, 133.8], [-122, -101]), h: 3.4, wall: 'brick', tint: [1, .84, .74], win: 'none', roof: 'vault', rise: 3.2, roofCol: rgb(0x7e3a34) }); building(b, { ...cx([166.3, 224.9], [-113.5, -88]), h: 10.5, floors: 3, wall: 'brick', tint: [.92, .74, .64], win: 'band', trim: rgb(0xb08a76), roof: 'flat' }); building(b, { ...cx([-99, -64], [114.3, 122]), h: 4.6, wall: 'panel', tint: WHITE, win: 'band', trim: C.steel, roof: 'flat' }); building(b, { ...cx([91, 121], [117.4, 129.6]), h: 6.8, floors: 2, wall: 'plaster', tint: rgb(0xe8e2d6), win: 'grid', trim: rgb(0xd0c7b7), roof: 'flat' });
  far.q = q;
  // station name on the front, readable from the platforms
  signBox(b, tf.d(-21), 12.25, tf.a(-208.4) + s * 2.1, 15, 1.0, dir, U.facade, { lit: 1 });
  // trains standing on tracks the player never uses or meets
  for (const [k, z, l, t] of [[1, 60, 98, 'civia'], [4, -20, 98, 'civia'], [13, 10, 200, 'talgo'], [16, -85, 200, 'ave'], [18, 40, 200, 'ave'], [20, -70, 200, 'ave'], [23, -110, 200, 'ave']] as [number, number, number, 'ave' | 'civia' | 'talgo'][]) { const d = tf.d(VIA[k]); if (Math.abs(d) < 12) continue; const [a0, a1] = tf.ra([z - l / 2, z + l / 2]); parked(e, d, a0, a1 - a0, t); }
  // real track numbers: 1 to 25 from west to east
  const own = via.map(d => tf.d(d)), T1 = e.tr(0), me = [...T1].sort((x, y) => x - y), i0 = me.reduce((m, t, i) => (Math.abs(t) < Math.abs(me[m]) ? i : m), 0), real = own.reduce((m, t, i) => (Math.abs(t) < Math.abs(own[m]) ? i : m), 0) + 1, have = s > 0 ? i0 + 1 : me.length - i0; for (let i = have; i < real; i++) T1.push(-s * (300 + i)); e.tr = () => own;
}
