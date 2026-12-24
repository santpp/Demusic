import { type P3, type RGB, latheT, rgb } from './geo';
import { type Bldg, type Hall, building, column, hall, lightLine } from './arch';
import { C, CANOPY, K, ad, canopy, lift, nameBoard, signBox, stairs } from './kit';
import { U } from './signs';
import { type Env, gates } from './furnish';
import type { Plat } from './platforms';

const clampA = (p: Plat, a: number) => Math.max(p.a0, Math.min(p.a1, a));
/** Outer limits of the station from platforms and tracks near the centre. */
const bounds = (e: Env, near = 40) => {
  const P = e.plats.filter(p => p.a1 - p.a0 > 60 && Math.abs(p.mid(0)) < near), T = e.tr(0).filter(t => Math.abs(t) < near), lp = P.reduce((m, p) => (p.L(0) < m.L(0) ? p : m)), rp = P.reduce((m, p) => (p.R(0) > m.R(0) ? p : m)), tl = Math.min(...T), tR = Math.max(...T);
  return { wl: (a: number) => (tl < lp.L(0) ? tl - 2.6 : lp.L(clampA(lp, a))), wr: (a: number) => (tR > rp.R(0) ? tR + 2.6 : rp.R(clampA(rp, a))) };
};
type HallOpt = Omit<Hall, 'wl' | 'wr' | 'tracks' | 'a0' | 'a1'> & Partial<Pick<Hall, 'wl' | 'wr'>>;
/** Cavern between two reference positions; portal flags are for the low and the high end in the reference frame. */
function cavern(e: Env, a: [number, number], o: HallOpt): Hall {
  const [a0, a1] = e.tf.ra(a), B = o.wl ? null : bounds(e), h: Hall = { ...o, a0, a1, wl: o.wl ?? B!.wl, wr: o.wr ?? B!.wr, tracks: e.tr }; if (o.portal && e.tf.s < 0) h.portal = [o.portal[1], o.portal[0]]; e.shell = e.shell ?? [a0, a1]; hall(e.b, h); return h;
}
const arcC = (n: number, lo: number, hi: number, pw = 1): [number, number][] => Array.from({ length: n + 1 }, (_, i) => [i / n, lo + (hi - lo) * Math.sin(Math.PI * i / n) ** pw]);
/** Names, advertising and way-out signs on the wall behind side platforms. */
function wallDecor(e: Env, y: number, ads = true, bay?: [number, number]) {
  for (const p of e.plats) { if (p.island || p.a1 - p.a0 < 60) continue; const f = p.f, dir = f < 0 ? 'L' : 'R', W = (a: number) => (f < 0 ? p.R(a) : p.L(a)) + f * .2; let k = 0;
    for (let a = bay ? bay[0] + Math.ceil((p.a0 + 6 - bay[0]) / bay[1]) * bay[1] : p.a0 + 9; a < p.a1 - 6; a += bay ? bay[1] : 8, k++) { e.wall.push({ p, a, w: k % 3 === 0 ? 4.2 : k % 3 === 1 ? 1.4 : 2 }); if (k % 3 === 0) nameBoard(e.b, p, W(a), y, a, 1, false); else if (ads && k % 3 === 1) signBox(e.b, W(a), y - .55, a, 1.25, 2.1, dir, ad(k), { mat: 'ads', lit: 1.15, frame: C.steel, t: .36 }); else signBox(e.b, W(a), y, a, 2, .45, dir, U.exit, { lit: 1 }); } }
}
const capital = latheT([[1, 0], [1, .02], [1.15, .5], [1.9, .92], [2, 1]], 16);
/** Transverse concrete beam with haunches at both supports. */
function haunch(e: Env, a: number, d0: number, d1: number, top: number, end: number, mid: number, w: number, col: RGB) {
  const n = e.q < 2 ? 4 : Math.min(Math.abs(d0), Math.abs(d1)) > 24 ? 6 : 10, y = (t: number) => top - (mid + (end - mid) * Math.abs(2 * t - 1) ** 2.2), z = w / 2;
  for (let i = 0; i < n; i++) { const t = i / n, u = (i + 1) / n, x = d0 + (d1 - d0) * t, v = d0 + (d1 - d0) * u, yx = y(t), yv = y(u); e.b.quad('conc', [x, yx, a - z], [v, yv, a - z], [v, top, a - z], [x, top, a - z], { col, uv: [x * .25, 0, v * .25, .3] }); e.b.quad('conc', [v, yv, a + z], [x, yx, a + z], [x, top, a + z], [v, top, a + z], { col, uv: [x * .25, 0, v * .25, .3] }); e.b.quad('conc', [x, yx, a + z], [v, yv, a + z], [v, yv, a - z], [x, yx, a - z], { col: [col[0] * .9, col[1] * .9, col[2] * .9], uv: [x * .25, 0, v * .25, .2] }); }
}
/** Station building carried over the tracks, with stairs and lifts to each platform. */
export function overBuilding(e: Env, x: Bldg & { stair: number }) {
  const { b, tf } = e, [a0, a1] = tf.ra(x.a), [d0, d1] = tf.rd(x.d), y0 = x.y0!, s = (x.stair * tf.s) as 1 | -1, P = e.plats.filter(p => p.a0 < a1 + 14 && p.a1 > a0 - 14 && p.w > 2.8 && p.mid((a0 + a1) / 2) > d0 && p.mid((a0 + a1) / 2) < d1), T = e.tr((a0 + a1) / 2), was = b.inside, in0 = was;
  for (const p of P) b.addLamp({ d: p.mid((a0 + a1) / 2), y: y0 - .5, a0: a0 - 4, a1: a1 + 4, i: 3 }); b.ambient = .3; b.inside = (a, y) => (a > a0 && a < a1 && y < y0 - .02) || !!in0?.(a, y);
  b.sweep('conc', a => { void a; const n = Math.ceil((d1 - d0) / 3); return Array.from({ length: n + 1 }, (_, i) => [d1 - ((d1 - d0) * i) / n, y0]); }, a0, a1, { col: rgb(0xd6d3ca) });
  for (let a = a0 + 3; a < a1; a += 6) { b.box('conc', (d0 + d1) / 2, y0 - .42, a, d1 - d0, .42, .45, { col: rgb(0xcac7bd), us: .25 }); }
  const cols: number[] = [...P.map(p => p.line((a0 + a1) / 2)), d0 + .5, d1 - .5].filter(d => T.every(t => Math.abs(t - d) > 2.1));
  for (let a = a0 + 3; a < a1; a += 12) for (const d of cols) { const p = P.find(q => a >= q.a0 && a <= q.a1 && d > q.L(a) && d < q.R(a)), base = p ? p.h : -.6; column(b, d, base, a, .3, y0 - .42 - base, rgb(0xc9c5bb)); p?.busy.push({ a0: a - .4, a1: a + .4, d0: d - .4, d1: d + .4 }); }
  for (const p of P) for (let a = a0 + 2; a < a1; a += 4) b.box('paint', p.mid(a), y0 - .5, a, .16, .07, 1.5, { col: [1, 1, .97], lit: 2.6 });
  building(b, { ...x, a: [a0, a1], d: [d0, d1] });
  const edge = s > 0 ? a1 : a0; for (const p of P) { const top = y0 + .1, run = (top - p.h) * 1.75, foot = edge + s * run, m = Math.max(p.a0 + 1, Math.min(p.a1 - 1, foot)); if (Math.abs(m - foot) > .1) continue; const d = p.island ? p.mid(foot) : p.line(foot) + p.f * .75; stairs(b, d, foot, s > 0 ? -1 : 1, p.h, top, p.w > 4.6 ? 2.2 : 1.7, { glass: true }); p.busy.push({ a0: Math.min(edge, foot) - .6, a1: Math.max(edge, foot) + .6, d0: d - 1.2, d1: d + 1.2 }); const l = edge - s * 2.2; lift(b, d, l, p.h, y0 - .02, s > 0 ? 'F' : 'B', C.steel, 1.8, 1.9); p.busy.push({ a0: l - 1.4, a1: l + 1.4, d0: d - 1.1, d1: d + 1.1 }); }
  e.solid.push({ a0, a1, d0, d1, over: true });
}
/** Road bridge across the station. */
export function roadBridge(e: Env, a: number, w: number) {
  const { b } = e, T = e.tr(a), P = e.plats.filter(p => a > p.a0 && a < p.a1), l = Math.min(...T, ...P.map(p => p.L(a))) - 9, r = Math.max(...T, ...P.map(p => p.R(a))) + 9, m = (l + r) / 2, L = r - l, g = rgb(0xb9b5aa);
  for (const z of [-.38, -.13, .13, .38]) b.box('conc', m, 6.2, a + z * w, L, .75, .7, { col: g, us: .25 }); b.box('conc', m, 6.95, a, L, .28, w, { col: g, us: .25 }); b.panel('paint', m, 7.24, a, L, w - 1.6, 'U', { col: rgb(0x3e4042) }); for (const s of [-1, 1]) { b.box('conc', m, 7.2, a + s * (w / 2 - .15), L, .85, .25, { col: rgb(0xc9c6bd), us: .25 }); b.box('paint', m, 8.3, a + s * (w / 2 - .15), L, .06, .06, { col: C.steel }); }
  for (const d of [l + .5, r - .5]) b.box('conc', d, -1, a, 1, 7.3, w, { col: g, us: .25 });
}

type Fn = (e: Env) => void;
export const BESPOKE: Record<string, Fn> = {
  /** Moneo's commuter hall: slender round columns, haunched concrete beams, thin slab and roof lights, brick side walls. */
  atocha(e) {
    const { b, tf, q } = e, A: [number, number] = [-131, 114], [a0, a1] = tf.ra(A), [w0, w1] = tf.rd([-60.2, 16.2]), top = 10.6, P = e.plats.filter(p => p.a1 - p.a0 > 60 && p.w > 4), lines = P.map(p => p.mid(0)).sort((x, y) => x - y), step = 9, conc = rgb(0xd3cec3);
    b.ambient = .2; const sup = [w0, ...lines, w1].filter((x, i, v) => !i || x - v[i - 1] > 3);
    for (let i = 0; i + 1 < sup.length; i++) if (sup[i + 1] - sup[i] > 6) b.addLamp({ d: (sup[i] + sup[i + 1]) / 2, y: top - .4, a0, a1, i: 3 }); for (const p of P) lightLine(b, a => p.mid(a), 5.55, Math.max(a0, p.a0), Math.min(a1, p.a1), .14, 1.9, [1.6, 2.9]);
    const [m0, m1] = tf.ra([70, 104]), mz = 6.62; for (const p of P) for (const z of [-.25, .25]) b.addLamp({ d: p.mid(0) + z * p.w, y: mz - .2, a0: m0, a1: m1, i: 1.6 });
    const wall = [{ y0: 7.4, y1: top, m: 'conc', col: conc }, { y0: -.5, y1: 7.4, m: 'brick', col: [.74, .66, .6] as RGB, vs: .5 }];
    const ave = tf.s > 0 ? w0 : w1, sd = tf.s > 0 ? -1 : 1; // the side facing the AVE platforms is open between its columns, so the high-speed trains can be seen
    for (const [y0, y1] of [[-.5, .95], [7.4, top]]) b.box('conc', ave + sd * .25, y0, (a0 + a1) / 2, .5, y1 - y0, a1 - a0, { col: conc, us: .25 }); for (let a = a0 + .5; a < a1; a += 9) b.box('conc', ave + sd * .25, .95, a, .5, 6.45, .8, { col: conc, us: .25 });
    cavern(e, A, { wl: () => w0, wr: () => w1, openLeft: tf.s > 0, openRight: tf.s < 0, bands: wall, ceil: [[0, top], [1, top]], ceilMat: 'conc', ceilCol: conc, ceilVs: .25, portal: [false, true], portalMat: 'conc', portalCol: rgb(0xb7b2a6) });
    const n = Math.floor((a1 - a0) / step);
    for (let i = 0; i <= n; i++) {
      const a = a0 + (a1 - a0 - n * step) / 2 + i * step; for (let k = 0; k + 1 < sup.length; k++) haunch(e, a, sup[k], sup[k + 1], top, 1.55, .62, .5, conc);
      for (const p of P) { if (a < p.a0 + .5 || a > p.a1 - .5) { const d = p.mid(clampA(p, a)); if (e.tr(a).every(t => Math.abs(t - d) > 2.3)) column(b, d, -.4, a, .38, top - 1.1, conc); continue; } const d = p.mid(a); column(b, d, p.h, a, .38, top - 2.3 - p.h, conc, 'conc', q < 1 ? 8 : q < 2 || Math.abs(d) > 24 ? 10 : 18); b.add('conc', capital, d, top - 2.3, a, { sc: [.38, .8, .38], col: conc }); b.box('paint', d, p.h, a, .84, .14, .84, { col: rgb(0x8f8b83) }); p.busy.push({ a0: a - .5, a1: a + .5, d0: d - .5, d1: d + .5 }); }
      if (i < n) for (let k = 0; k + 1 < sup.length; k++) { const s = sup[k + 1] - sup[k]; if (s < 6) continue; const nn = s > 12 ? 2 : 1; for (let z = 0; z < nn; z++) { const d = sup[k] + s * (nn === 1 ? .5 : .3 + z * .4), c = a + step / 2, W = 3, H = .5; // roof light: coffer frame and glowing glass
          for (const [x, zz, ww, ll] of [[-W / 2, 0, .16, W], [W / 2, 0, .16, W], [0, -W / 2, W, .16], [0, W / 2, W, .16]]) b.box('conc', d + x, top - H, c + zz, ww, H, ll, { col: conc }); b.panel('paint', d, top - .03, c, W - .1, W - .1, 'D', { col: rgb(0xe9f3fa), lit: 1.55 }); if (q) for (const x of [-.5, .5]) { b.box('paint', d + x, top - .1, c, .06, .07, W, { col: C.dark }); b.box('paint', d, top - .1, c + x, W, .07, .06, { col: C.dark }); } } }
      if (i < n && q) for (let k = 0; k + 1 < sup.length; k++) b.box('conc', (sup[k] + sup[k + 1]) / 2, top - .34, a + step / 2, .22, .34, step - .5, { col: conc, us: .25 });
    }
    // concourse bridge over the north end with stairs, escalators and gates
    const c = (m0 + m1) / 2, o0 = a0 + (a1 - a0 - n * step) / 2, cl = o0 + (Math.round((c - o0) / step - .5) + .5) * step, L = w1 - w0, s = -tf.s as 1 | -1, edge = s > 0 ? m1 : m0, fl = mz + .5; b.sweep('conc', () => Array.from({ length: 25 }, (_, i) => [w1 - (L * i) / 24, mz]), m0, m1, { col: rgb(0xc4bfb4) }); b.sweep('gran', () => Array.from({ length: 25 }, (_, i) => [w0 + (L * i) / 24, fl, i * L / 24 * .4]), m0, m1, { col: rgb(0xb9b4aa), vs: .4 });
    for (const x of [m0, m1]) { b.box('conc', (w0 + w1) / 2, mz - .5, x, L, 1.05, .3, { col: rgb(0xbdb8ac), us: .25 }); b.panel('glass', (w0 + w1) / 2, fl + .6, x, L, 1.05, 'B', { col: C.glass }); b.box('paint', (w0 + w1) / 2, fl + 1.12, x, L, .07, .1, { col: C.steel }); for (let d = w0 + 1; d < w1; d += 2.4) b.box('paint', d, fl, x, .05, 1.12, .07, { col: C.steel }); }
    for (const p of P) { const run = (fl - p.h) * 1.75, foot = edge + s * run, w = p.w > 6 ? 1.5 : 1.2, x = p.w > 6.4 ? 1.22 : p.w > 6 ? .95 : .72; stairs(b, p.mid(foot) - x, foot, s > 0 ? -1 : 1, p.h, fl, w, { glass: true }); stairs(b, p.mid(foot) + x, foot, s > 0 ? -1 : 1, p.h, fl, w * .72, { glass: true, col: rgb(0x55595c) }); p.busy.push({ a0: Math.min(edge, foot) - .8, a1: Math.max(edge, foot) + .8, d0: p.mid(foot) - 1.9, d1: p.mid(foot) + 1.9 }); lift(b, p.mid(cl), cl, p.h, fl + 2.6, s > 0 ? 'F' : 'B', C.dark, 1.9, 2.1); p.busy.push({ a0: cl - 1.5, a1: cl + 1.5, d0: p.mid(cl) - 1.2, d1: p.mid(cl) + 1.2 }); for (const z of [-.25, .25]) for (let a = m0 + 2; a < m1 - 2; a += 4) b.box('paint', p.mid(a) + z * p.w, mz - .1, a, .14, .08, 1.4, { col: [1, 1, .97], lit: 2.6 }); signBox(b, p.mid(edge), mz - .85, edge + s * .22, 2.6, .59, 'B', U.exit, { back: U.exit, lit: 1 }); e.covers.push({ p, a0: Math.max(m0, p.a0), a1: Math.min(m1, p.a1), y: mz }); }
    gates(b, (w0 + w1) / 2, fl, c, 12, C.steel);
    for (const p of P) { const x0 = Math.max(a0, p.a0) + 4, x1 = s > 0 ? Math.min(a1, p.a1) - 4 : Math.min(a1, p.a1) - 4; e.covers.push({ p, a0: s > 0 ? edge + 13 : x0, a1: s > 0 ? x1 : edge - 13, y: 5.5 }); void x1; }
    // open south front: deep concrete fascia over the tracks
    const f = tf.s > 0 ? a0 : a1; b.box('conc', (w0 + w1) / 2, 8.4, f - tf.s * .3, L + 1, 4.2, .6, { col: conc, us: .25 }); e.shell = [a0, a1];
  },
  /** Broad shallow vault over two tracks and wide side platforms, white panels and pale aluminium ceiling trays. */
  recoletos(e) {
    const { b, q } = e, wh = rgb(0xecebe6); b.ambient = .24; const [a0, a1] = e.tf.ra([-110, 110]), B = bounds(e), W = (a: number, t: number) => B.wl(a) + (B.wr(a) - B.wl(a)) * t, prof = arcC(18, 3.75, 7.9, .75), yv = (t: number) => 3.75 + 4.15 * Math.sin(Math.PI * t) ** .75;
    for (const p of e.plats) { const f = p.f; lightLine(b, a => (f < 0 ? p.L(a) + 1.5 : p.R(a) - 1.5), 4.62, a0, a1, .22, 2.7, null); lightLine(b, a => p.line(a) + f * 1.2, 3.9, a0, a1, .16, 1.5, [2.4, 1.2]); }
    cavern(e, [-110, 110], { bands: [{ y0: 2.95, y1: 3.8, m: 'paint', col: rgb(0x6d757b) }, { y0: 0, y1: 2.95, m: 'panel', col: wh, vs: .42 }, { y0: -.5, y1: 0, m: 'conc', col: C.grey }], ceil: prof, ceilMat: 'panel', ceilCol: wh, ceilVs: .42, smooth: true, portal: [true, true], portalCol: rgb(0x9d9a93) });
    for (let a = a0 + 5; a < a1; a += q < 1 ? 20 : 10) for (let i = 0; i < 18; i++) { const t0 = i / 18, t1 = (i + 1) / 18; b.beam('paint', [W(a, t0), yv(t0) - .07, a], [W(a, t1), yv(t1) - .07, a], .3, .16, { col: rgb(0xd5d5d0) }); }
    for (const p of e.plats) { const f = p.f, ed = (a: number) => (f < 0 ? p.L(a) + .75 : p.R(a) - .75), bk = (a: number) => (f < 0 ? Math.min(p.R(a) - .4, p.L(a) + 8) : Math.max(p.L(a) + .4, p.R(a) - 8)); // suspended trays over the platform
      b.sweep('slat', a => { const x = ed(a), y = bk(a), m: [number, number][] = [[x, 4.7], [x + (y - x) * .5, 4.35], [y, 4.0]]; return f < 0 ? m.reverse() : m; }, p.a0, p.a1, { col: rgb(0xe8eae8), vs: .8 }); b.sweep('slat', a => { const x = ed(a), y = bk(a), m: [number, number][] = [[x, 4.78], [y, 4.08]]; return f < 0 ? m : m.reverse(); }, p.a0, p.a1, { col: rgb(0xb9bcba), vs: .8 }); b.sweep('paint', a => { const x = ed(a); return f < 0 ? [[x, 4.6], [x, 4.86]] : [[x, 4.86], [x, 4.6]]; }, p.a0, p.a1, { col: rgb(0xd0d3d2) }); e.covers.push({ p, a0: p.a0, a1: p.a1, y: 4.25 }); }
    wallDecor(e, 2.55);
  },
  /** Wide hall with one very broad platform between the inner tracks, flat ceiling and rows of clad columns. */
  nm(e) {
    const { b, q } = e; b.ambient = .24; const [a0, a1] = e.tf.ra([-108, 108]), y = 6.9; for (const p of e.plats) { const n = p.w > 10 ? 4 : p.w > 6 ? 2 : 1; for (let i = 0; i < n; i++) lightLine(b, a => p.L(a) + p.w * ((i + .5) / n), 4.52, p.a0, p.a1, .3, n > 2 ? 1.8 : 2.3, [2.4, .8]); }
    const T = e.tr(0).filter(t => Math.abs(t) < 32), wl = Math.min(...T); void wl; cavern(e, [-108, 108], { bands: [{ y0: 3.3, y1: y, m: 'conc', col: rgb(0x9a9a98) }, { y0: 2.85, y1: 3.3, m: 'paint', col: C.blue }, { y0: 0, y1: 2.85, m: 'panel', col: rgb(0xe6e6e0), vs: .42 }, { y0: -.5, y1: 0, m: 'conc', col: C.grey }], ceil: [[0, y], [1, y]], ceilMat: 'conc', ceilCol: rgb(0x8f8e8b), portal: [true, true], portalCol: rgb(0x8b8984) });
    for (const p of e.plats) {
      const x0 = (a: number) => p.L(a) + (p.snapL ? .5 : .02), x1 = (a: number) => p.R(a) - (p.snapR ? .5 : .02), n = Math.max(1, Math.round(p.w / 2)); b.sweep('slat', a => Array.from({ length: n + 1 }, (_, i) => [x1(a) + ((x0(a) - x1(a)) * i) / n, 4.55]), p.a0, p.a1, { col: rgb(0xeceeec), vs: 1 }); for (const [s, at] of [[-1, x0], [1, x1]] as [number, typeof x0][]) b.sweep('paint', a => (s < 0 ? [[at(a), 4.45], [at(a), 5]] : [[at(a), 5], [at(a), 4.45]]), p.a0, p.a1, { col: rgb(0xd6d9da) }); e.covers.push({ p, a0: p.a0, a1: p.a1, y: 4.55 });
      const rows = p.w > 10 ? [.3, .7] : p.w > 6 && p.island ? [.5] : []; for (let a = p.a0 + 5; a < p.a1 - 3; a += 9) for (const t of rows) { const d = p.L(a) + p.w * t; column(b, d, p.h, a, .42, 4.55 - p.h, rgb(0xdadcdb), 'panel', q < 1 ? 8 : 20); b.add('paint', ring, d, p.h, a, { col: C.steel }); b.add('paint', ring, d, p.h + 2.45, a, { col: C.blue }); p.busy.push({ a0: a - .5, a1: a + .5, d0: d - .5, d1: d + .5 }); }
    }
    for (const x of midGaps(e)) for (let a = a0 + 4; a < a1; a += 6) b.box('conc', x, -.4, a, .5, y + .4, .8, { col: rgb(0xa9a7a1), us: .25 });
    for (let a = a0 + 3; a < a1; a += q < 1 ? 12 : 6) { const B = bounds(e); b.box('conc', (B.wl(a) + B.wr(a)) / 2, y - .5, a, B.wr(a) - B.wl(a), .5, .5, { col: rgb(0x9b9995), us: .25 }); }
    for (const p of e.plats) if (p.w > 9) for (const [z, s] of [[-34, 1], [34, -1]] as [number, 1 | -1][]) { const d = p.mid(z), foot = z, end = stairs(b, d, foot, s, p.h, 4.5, 3.2, { glass: true }); p.busy.push({ a0: Math.min(foot, end) - .8, a1: Math.max(foot, end) + .8, d0: d - 1.8, d1: d + 1.8 }); b.panel('paint', d, 4.53, end + s * -1.6, 3.3, 3.4, 'D', { col: [.6, .6, .59], lit: .55 }); }
    wallDecor(e, 2.3);
  },
  asamblea(e) {
    const { b } = e, y = 7.4; b.ambient = .26; const [a0, a1] = e.tf.ra([-113, 113]); for (const p of e.plats) { lightLine(b, a => p.mid(a) - p.f * .2, 4.55, a0, a1, .24, 2.7, [2.4, .9]); e.covers.push({ p, a0: p.a0, a1: p.a1, y: 4.6 }); }
    const m = (e.tr(0)[0] + e.tr(0)[1]) / 2; b.addLamp({ d: m, y: 6.8, a0, a1, i: 1.5 });
    cavern(e, [-113, 113], { bands: [{ y0: 3.5, y1: y, m: 'conc', col: rgb(0xc3bfb5) }, { y0: 3.15, y1: 3.5, m: 'paint', col: C.red }, { y0: 0, y1: 3.15, m: 'tile', col: rgb(0xe9e5da), vs: .5 }, { y0: -.5, y1: 0, m: 'conc', col: C.grey }], ceil: [[0, y], [1, y]], ceilMat: 'conc', ceilCol: rgb(0xb5b2a9), portal: [true, true] });
    for (let a = a0 + 4; a < a1; a += 8) { const t = e.tr(a), c = t.length > 1 ? (t[0] + t[1]) / 2 : m; if (t.length > 1 && t[1] - t[0] > 5.2) column(b, c, -.4, a, .32, y - .2, rgb(0xcbc7bc)); const B = bounds(e); b.box('conc', (B.wl(a) + B.wr(a)) / 2, y - .6, a, B.wr(a) - B.wl(a), .6, .5, { col: rgb(0xbcb8ae), us: .25 }); }
    trays(e); wallDecor(e, 2.45);
  },
  piramides(e) { pasillo(e, [-95, 95], true, true); },
  /** Covered at the Pirámides end, then open to the sky. */
  delicias(e) { pasillo(e, [-139.5, -50], true, false); const { b, tf } = e, s = tf.s, [a0, a1] = tf.ra([-134, -69]), B = bounds(e); building(b, { a: [a0, a1], d: [B.wl(0) - 1, B.wr(0) + 1], y0: 7.2, h: 11.5, wall: 'brick', tint: [1, .95, .9], trim: rgb(0xe3dccb), win: 'arch', roof: 'flat', sign: false }); const z = tf.a(-50); b.box('conc', (B.wl(z) + B.wr(z)) / 2, 6.3, z + s * .2, B.wr(z) - B.wl(z) + 2, 1.5, .5, { col: rgb(0xc9c4b7), us: .25 }); signBox(b, (B.wl(z) + B.wr(z)) / 2, 7.1, z + s * .52, 6, .88, s > 0 ? 'F' : 'B', U.name, { lit: .9 }); obelisk(e, tf.a(-60), B.wr(0) + 9); },
  /** Platforms in a cutting, partly below the street-level building: plain light panel walls behind them. */
  mirasierra(e) {
    const { b, tf } = e, [a0, a1] = tf.ra([-124, -19]); for (const p of e.plats) { if (p.island) continue; const f = p.f, W = (a: number) => (f < 0 ? p.R(a) + .02 : p.L(a) - .02), x0 = Math.max(a0, p.a0), x1 = Math.min(a1, p.a1), sw = (m: string, y0: number, y1: number, col: RGB, o = 0) => b.sweep(m, a => { const d = W(a) + f * o; return f < 0 ? [[d, y0], [d, y1]] : [[d, y1], [d, y0]]; }, x0, x1, { col, wall: true, vs: .42 }); void 0;
      b.addLamp({ d: p.line(0), y: 4.4, a0: x0, a1: x1, i: 1.2 }); sw('panel', p.h, 3.9, rgb(0xe4e5e2)); sw('paint', 3.0, 3.18, C.blue, .02); b.sweep('conc', a => { const d = W(a); return f < 0 ? [[d - .08, 3.9], [d - .08, 4.05], [d + .3, 4.05], [d + .3, -1]] : [[d - .3, -1], [d - .3, 4.05], [d + .08, 4.05], [d + .08, 3.9]]; }, x0, x1, { col: rgb(0xb8b4aa), vs: .25 }); e.solid.push({ a0: x0, a1: x1, d0: W(0) - .5, d1: W(0) + .5 }); }
  },
  /** Large inclined steel roof over the building and the platform beside it. */
  pozo(e) {
    const { b, tf, q } = e, [a0, a1] = tf.ra([-40, 22]), Y = (c: number) => 5.1 + ((-5.7 - c) / 22.4) * 4.9, P = (c: number, y: number): [number, number] => [tf.d(c), y], blue = rgb(0x8fa3b0), top: [number, number][] = [P(-28.1, Y(-28.1) + .3), P(-17, Y(-17) + .3), P(-5.7, 5.4)], bot: [number, number][] = [P(-28.1, Y(-28.1)), P(-22, Y(-22)), P(-14, Y(-14)), P(-9, Y(-9)), P(-5.7, 5.1)], flip = tf.s < 0; if (flip) { top.reverse(); bot.reverse(); }
    b.addLamp({ d: tf.d(-7.5), y: 5, a0, a1, i: 1.8 }); b.addLamp({ d: tf.d(-16), y: 6.6, a0, a1, i: 1.6 }); b.sweep('corr', top, a0 - 1, a1 + 1, { col: blue, vs: 1 }); b.sweep('slat', bot.reverse(), a0 - 1, a1 + 1, { col: rgb(0xdfe4e6), vs: .8 });
    for (const [z, k] of [[a0 - 1, 1], [a1 + 1, 0]]) { const u: P3[] = [[top[0][0], top[0][1] - .3, z], [top[2][0], top[2][1] - .3, z], [top[2][0], top[2][1], z], [top[0][0], top[0][1], z]]; if (k) b.quad('paint', u[0], u[1], u[2], u[3], { col: C.dark }); else b.quad('paint', u[1], u[0], u[3], u[2], { col: C.dark }); }
    for (let a = a0 + 1; a <= a1; a += q < 1 ? 12 : 6) { b.beam('paint', [tf.d(-27.6), Y(-27.6) - .2, a], [tf.d(-5.9), Y(-5.9) - .2, a], .16, .36, { col: C.steel }); for (const c of [-9.1, -20]) b.add('paint', pole, tf.d(c), c > -10 ? .68 : -.5, a, { sc: [1, Y(c) - .3 - (c > -10 ? .68 : -.5), 1], col: C.steel }); for (const p of e.plats) if (Math.abs(p.mid(a) - tf.d(-7)) < 3) p.busy.push({ a0: a - .3, a1: a + .3, d0: tf.d(-9.1) - .3, d1: tf.d(-9.1) + .3 }); b.box('paint', tf.d(-7), Y(-7) - .1, a + 2.5, .14, .08, 1.5, { col: [1, 1, 1], lit: 2.6 }); }
    building(b, { a: tf.ra([-38, 20]), d: tf.rd([-26, -10.4]), h: 4.9, wall: 'panel', tint: rgb(0xe2e4e2), win: 'curtain', trim: C.steel, roof: 'flat', sign: true }); e.solid.push({ a0, a1, d0: Math.min(tf.d(-28), tf.d(-7)), d1: Math.max(tf.d(-28), tf.d(-7)) }); const p = e.plats.find(x => Math.abs(x.mid(0) - tf.d(-7)) < 3); if (p) e.covers.push({ p, a0, a1, y: 5 });
  },
  /** A plain upright stone beside the building. */
  memorial(e) { const { b, tf } = e; b.box('stone', tf.d(-15.5), -.5, tf.a(-55), 1.1, 3.4, .5, { col: rgb(0xb9b5ab), us: .5 }); b.box('stone', tf.d(-15.5), -.5, tf.a(-55), 3, .5, 2.4, { col: rgb(0xa5a199), us: .5 }); },
  /** Southern half below the station building, then long open platforms with steel canopies. */
  chamartin(e) {
    const { b, tf, q } = e, A: [number, number] = [-236, -64], [a0, a1] = tf.ra(A), T = e.tr(0), P = e.plats.filter(p => p.w > 4), wl = Math.min(...T, ...P.map(p => p.L(0))) - 3, wr = Math.max(...T, ...P.map(p => p.R(0))) + 3, y = 7.1; b.ambient = .2;
    b.inside = (a, h) => a > a0 && a < a1 && h < y + .01; for (const p of P) { const x0 = Math.max(a0, p.a0), x1 = Math.min(a1, p.a1); for (const t of p.w > 7 ? [.28, .72] : [.5]) lightLine(b, a => p.L(a) + p.w * t, 5.3, x0, x1, .2, 2.4, [2.4, 1.6]); if (x1 - x0 > 20) e.covers.push({ p, a0: x0, a1: x1, y: 5.3 }); }
    cavern(e, A, { wl: () => wl, wr: () => wr, bands: [{ y0: -.5, y1: y, m: 'conc', col: rgb(0xb1ada4) }], ceil: [[0, y], [1, y]], ceilMat: 'conc', ceilCol: rgb(0xb3b0a8), portal: [true, false] }); e.shell = tf.ra([-236, -203]);
    for (let a = a0 + 6; a < a1; a += 12) { b.box('conc', (wl + wr) / 2, y - .7, a, wr - wl, .7, .7, { col: rgb(0xaaa69d), us: .25 }); for (const p of P) if (a > p.a0 && a < p.a1) { const d = p.mid(a); column(b, d, p.h, a, .4, y - .7 - p.h, rgb(0xc5c1b8), 'conc', q < 1 ? 8 : 16); p.busy.push({ a0: a - .5, a1: a + .5, d0: d - .5, d1: d + .5 }); } }
    building(b, { a: [a0, a1], d: [wl, wr], y0: y, h: 16.5, floors: 2, wall: 'conc', tint: rgb(0xd9d6cd), win: 'band', trim: rgb(0x8d8a83), roof: 'flat', faces: tf.s > 0 ? 'FLR' : 'BLR' }); const fr = tf.a(-64), dir = tf.s > 0 ? 'F' : 'B'; signBox(b, 0, 9, fr + tf.s * .4, 13, 1.9, dir, U.name, { lit: 1 });
    const [c0, c1] = tf.ra([-49, 186]); for (const p of P) { canopy(b, p, Math.max(c0, p.a0 + 2), Math.min(c1, p.a1 - 2), { ...CANOPY.wing, pitch: 11, paint: rgb(0x6c757b) }, q); e.covers.push({ p, a0: Math.max(c0, p.a0 + 2), a1: Math.min(c1, p.a1 - 2), y: 3.85 }); }
    // stairs from the vestibule down to every platform, just outside the building front
    for (const p of P) { const s = tf.s, foot = tf.a(-52.6), top = y + .05, d = p.mid(foot); if (p.w < 5 || foot < p.a0 + 1 || foot > p.a1 - 1) continue; stairs(b, d, foot, -s as 1 | -1, p.h, top, 2, { glass: true }); p.busy.push({ a0: Math.min(foot, tf.a(-64)) - .8, a1: Math.max(foot, tf.a(-64)) + .8, d0: d - 1.3, d1: d + 1.3 }); }
  },
  /** Open platforms beside the old Estación del Norte: long arrivals building with the iron and glass shed behind it. */
  pio(e) {
    const { b, tf } = e, R = (a: [number, number], d: [number, number]) => ({ a: tf.ra(a), d: tf.rd(d) }), stone = rgb(0xe8dcc2), s = tf.s;
    building(b, { ...R([-150, 56], [26.2, 41]), h: 13.4, floors: 3, wall: 'plaster', tint: rgb(0xe6d3b1), trim: rgb(0xf3ecdc), base: stone, roof: 'mansard', roofCol: rgb(0x59626b), rise: 3, win: 'arch', quoin: true, bay: 4.3 }); for (const c of [-152, -47, 47]) building(b, { ...R([c, c + 11], [25.6, 42]), h: 16.5, floors: 3, wall: 'plaster', tint: stone, trim: rgb(0xf1e9d7), base: stone, roof: 'mansard', roofCol: rgb(0x59626b), rise: 4.2, win: 'arch', quoin: true, bay: 3.6 });
    building(b, { ...R([-150, 60], [44, 84]), h: 13, wall: 'metal', tint: rgb(0x6d7f86), trim: C.iron, win: 'curtain', roof: 'vault', roofCol: rgb(0x9fb0b4), rise: 11 }); shedRibs(e, R([-150, 60], [44, 84]), 13, 11);
    b.ambient = .24; const [a0, a1] = tf.ra([73, 98]), in0: [number, number] = [a0, a1]; b.inside = (a, y) => a > in0[0] && a < in0[1] && y < 7.05; const [w0, w1] = tf.rd([-33, 19]); for (const p of e.plats) lightLine(b, a => p.mid(a), 5.6, a0, Math.min(a1, p.a1), .2, 2.2, [1.8, 1.2]);
    cavern(e, [73, 98], { wl: () => w0, wr: () => w1, bands: [{ y0: -.5, y1: 7, m: 'conc', col: rgb(0xb7b3a9) }], ceil: [[0, 7], [1, 7]], ceilMat: 'conc', ceilCol: rgb(0xaaa79e), portal: [false, true] }); for (const z of [a0 + 4, a0 + 12, a0 + 20]) b.box('conc', (w0 + w1) / 2, 6.35, z, w1 - w0, .65, .6, { col: rgb(0xa5a199), us: .25 });
    building(b, { a: tf.ra([73, 112]), d: [w0, w1], y0: 7.02, h: 13, floors: 1, wall: 'panel', tint: rgb(0xd9dad6), win: 'curtain', trim: C.dark, roof: 'flat', faces: s > 0 ? 'BLR' : 'FLR' }); signBox(b, 0, 8.4, tf.a(73) - s * .4, 7, 1.03, s > 0 ? 'B' : 'F', U.name, { lit: 1 });
    for (const p of e.plats) { if (p.w < 4 || p.a1 - p.a0 < 60) continue; const z = tf.a(66), d = p.island ? p.mid(z) : p.line(z), end = z + s * (7 - p.h) * 1.75; stairs(b, d, z, s as 1 | -1, p.h, 7, 2, { glass: true }); p.busy.push({ a0: Math.min(z, end) - .6, a1: Math.max(z, end) + .6, d0: d - 1.3, d1: d + 1.3 }); }
  },
};
const ring = latheT([[.43, 0], [.45, .01], [.45, .2], [.43, .21]], 20), pole = latheT([[.16, 0], [.16, .02], [.12, .03], [.12, 1]], 12);
const midGaps = (e: Env) => { const T = e.tr(0), o: number[] = []; for (let i = 0; i + 1 < T.length; i++) if (T[i + 1] - T[i] > 4.1 && T[i + 1] - T[i] < 5.4 && Math.abs(T[i]) < 34) o.push((T[i] + T[i + 1]) / 2); return e.ug ? o.filter(() => false) : o; };
/** Suspended lighting trays above side platforms. */
function trays(e: Env) { for (const p of e.plats) { const f = p.f, a0 = p.a0, a1 = p.a1; e.b.sweep('slat', a => (f < 0 ? [[Math.min(p.R(a), p.L(a) + 3.6), 4.6], [p.L(a) + .7, 4.6]] : [[p.R(a) - .7, 4.6], [Math.max(p.L(a), p.R(a) - 3.6), 4.6]]), a0, a1, { col: rgb(0xe6e8e6), vs: 1 }); e.b.sweep('paint', a => { const d = f < 0 ? p.L(a) + .7 : p.R(a) - .7; return f < 0 ? [[d, 4.5], [d, 4.95]] : [[d, 4.95], [d, 4.5]]; }, a0, a1, { col: C.steel }); } }
/** Stations of the Pasillo Verde line: concrete box with tiled walls and a green band. */
function pasillo(e: Env, r: [number, number], lo: boolean, hi: boolean) {
  const { b, tf } = e, y = 7, [a0, a1] = tf.ra(r); b.ambient = .26; if (!e.ug) b.inside = (a, h) => a > a0 && a < a1 && h < y + .05;
  for (const p of e.plats) { const x0 = Math.max(a0, p.a0), x1 = Math.min(a1, p.a1); lightLine(b, a => p.mid(a), 4.55, x0, x1, .24, 2.7, [2.4, .9]); e.covers.push({ p, a0: x0, a1: x1, y: 4.6 }); }
  cavern(e, r, { bands: [{ y0: 3.5, y1: y, m: 'conc', col: rgb(0xb9b6ac) }, { y0: 3.05, y1: 3.5, m: 'paint', col: C.green }, { y0: 0, y1: 3.05, m: 'tile', col: rgb(0xeee7d6), vs: .5 }, { y0: -.5, y1: 0, m: 'conc', col: C.grey }], ceil: [[0, y], [1, y]], ceilMat: 'conc', ceilCol: rgb(0xaeaba2), portal: [lo, hi] });
  const B = bounds(e); for (let a = a0 + 3; a < a1; a += 6) { b.box('conc', (B.wl(a) + B.wr(a)) / 2, y - .65, a, B.wr(a) - B.wl(a), .65, .5, { col: rgb(0xb3b0a6), us: .25 }); for (const p of e.plats) if (a > p.a0 && a < p.a1) { const d = p.f < 0 ? p.R(a) - .14 : p.L(a) + .14; b.box('conc', d, p.h, a, .28, y - .65 - p.h, .5, { col: rgb(0xc6c2b7), us: .25 }); } }
  if (e.ug) { trays(e); wallDecor(e, 2.4, true, [a0 + 6, 12]); }
}
function obelisk(e: Env, a: number, d: number) { e.b.beam('stone', [d, -.6, a], [d, 24, a], 2.2, 2.2, { col: rgb(0xd8d2c4) }); e.b.add('stone', latheT([[1.56, 0], [0, 3]], 4), d, 24, a, { ry: Math.PI / 4, col: rgb(0xd8d2c4) }); }
function shedRibs(e: Env, x: { a: [number, number]; d: [number, number] }, h: number, rise: number) { const n = e.q < 1 ? 8 : 16, m = (x.d[0] + x.d[1]) / 2, w = (x.d[1] - x.d[0]) / 2 + .55; for (let a = x.a[0]; a <= x.a[1] + .1; a += e.q < 1 ? 30 : 15) for (let i = 0; i < n; i++) { const f = (k: number): P3 => { const t = Math.PI * k / n; return [m - Math.cos(t) * w, h + Math.sin(t) * (rise + .15), a]; }; e.b.beam('paint', f(i), f(i + 1), .3, .3, { col: C.iron }); } }
void K; void lift;
