import { type P3, type RGB, latheT, rgb } from './geo';
import { type Bldg, type Hall, building, column, hall, lightLine } from './arch';
import { C, CANOPY, K, ad, canopy, lift, nameBoard, signBox, stairs } from './kit';
import { U } from './signs';
import { type Env, gates } from './furnish';
import type { Plat } from './platforms';
import { atochaCercanias } from './atochacerc';
import { principepio } from './principepio';
import { chamartin } from './chamartin';
import { vallecas } from './vallecas';
import { pinar } from './pinar';
import { aravaca } from './aravaca';
import { barrial } from './barrial';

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
/** Station building carried over the tracks, with stairs and lifts to each platform. */
export function overBuilding(e: Env, x: Bldg & { stair: number }) {
  const { b, tf } = e, [a0, a1] = tf.ra(x.a), [d0, d1] = tf.rd(x.d), y0 = x.y0!, s = (x.stair * tf.s) as 1 | -1, P = e.plats.filter(p => p.a0 < a1 + 14 && p.a1 > a0 - 14 && p.w > 2.8 && p.mid((a0 + a1) / 2) > d0 && p.mid((a0 + a1) / 2) < d1), T = e.tr((a0 + a1) / 2), was = b.inside, in0 = was;
  for (const p of P) b.addLamp({ d: p.mid((a0 + a1) / 2), y: y0 - .5, a0: a0 - 4, a1: a1 + 4, i: 3 }); b.ambient = .3; b.inside = (a, y) => (a > a0 && a < a1 && y < y0 - .02) || !!in0?.(a, y);
  const m = (a0 + a1) / 2, sag = b.sp.sharp(a0, a1) * ((a1 - a0) / 2) ** 2 / 2; b.sp.rigid(m, () => {
  b.sweep('conc', a => { void a; const n = Math.ceil((d1 - d0) / 3); return Array.from({ length: n + 1 }, (_, i) => [d1 - ((d1 - d0) * i) / n, y0]); }, a0, a1, { col: rgb(0xd6d3ca) });
  for (let a = a0 + 3; a < a1; a += 6) { b.box('conc', (d0 + d1) / 2, y0 - .42, a, d1 - d0, .42, .45, { col: rgb(0xcac7bd), us: .25 }); }
  const cols: number[] = [...P.map(p => p.line((a0 + a1) / 2)), d0 + .5, d1 - .5].filter(d => T.every(t => Math.abs(t - d) > 2.1 + sag * .7));
  for (let a = a0 + 3; a < a1; a += 12) for (const d of cols) { const p = P.find(q => a >= q.a0 && a <= q.a1 && d > q.L(a) && d < q.R(a)), base = p ? p.h : -.6; column(b, d, base, a, .3, y0 - .42 - base, rgb(0xc9c5bb)); p?.busy.push({ a0: a - .4, a1: a + .4, d0: d - .4, d1: d + .4 }); }
  for (const p of P) for (let a = a0 + 2; a < a1; a += 4) b.box('paint', p.mid(a), y0 - .5, a, .16, .07, 1.5, { col: [1, 1, .97], lit: 2.6 });
  building(b, { ...x, a: [a0, a1], d: [d0, d1] }); });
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
  pinar, aravaca, barrial,
  atocha: atochaCercanias,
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
    building(b, { a: tf.ra([-38, 20]), d: tf.rd([-26, -10.4]), h: 4.9, wall: 'panel', tint: rgb(0xe2e4e2), win: 'curtain', trim: C.steel, roof: 'flat', sign: true }); { const A = tf.ra([-38, 20]), D = tf.rd([-26, -10.4]); e.solid.push({ a0: A[0], a1: A[1], d0: D[0], d1: D[1] }); } const p = e.plats.find(x => Math.abs(x.mid(0) - tf.d(-7)) < 3); if (p) e.covers.push({ p, a0, a1, y: 5 });
  },
  /** A plain upright stone beside the building. */
  memorial(e) { const { b, tf } = e; b.box('stone', tf.d(-15.5), -.5, tf.a(-55), 1.1, 3.4, .5, { col: rgb(0xb9b5ab), us: .5 }); b.box('stone', tf.d(-15.5), -.5, tf.a(-55), 3, .5, 2.4, { col: rgb(0xa5a199), us: .5 }); },
  chamartin,
  vallecas,
  pio: principepio,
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
void K; void lift;
