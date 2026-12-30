import type * as THREE from 'three';
import type { Uniforms } from './tex';
import type { StationCtx } from '../../types';
import { type Builder, type P3, type RGB, type Tmpl, rgb } from './geo';
import { BAND, C, K, ad, band, face, focus, led, nameBoard, occupied, signBox } from './kit';
import { LU, U, destFor, plain } from './signs';
import type { Cfg, Tf } from './config';
import { type Hole, type Plat, level } from './platforms';
import type { Spot } from './people';
import type { Stand } from '../../trains/standing';

export interface Floor { a0: number; a1: number; lo(a: number): number; hi(a: number): number }
export interface Cover { p: Plat; a0: number; a1: number; y: number; /** Underside of the roof over one place, where it is not level at y. */ at?(d: number, a: number): number; /** Clocks with a round lit face. */ round?: boolean }
export interface Env {
  /** Trains that stand in the station. */ yard: Stand[]; /** More people, drawn with lighter figures. */ folk?: Spot[]; /** Materials only this station uses, by part name. */ own?: (u: Uniforms) => Record<string, THREE.Material>;
  b: Builder; c: StationCtx; cfg: Cfg; tf: Tf; plats: Plat[]; tr(a: number): number[]; q: number; r(): number; ug: boolean; ground(d: number, a: number): number;
  /** Roofed stretches with the height things can hang from. */
  /** Real track numbers, where they cannot be counted off. */ num?: (p: Plat, side: number, a: number) => number; covers: Cover[]; /** False where the station's own file hangs the name bands. */ bands?: boolean; clear: [number, number, number, number][]; solid: (Hole & { over?: boolean; /** Stands on straight axes through this point. */ at?: number })[]; /** Paved areas, where the ground must not show. */ floors: Floor[]; shell: [number, number] | null; /** Real number of the driver's track, 0 if unknown. */ via: number; benches: { d: number; a: number; y: number; ry: number }[]; wall: { p: Plat; a: number; w: number }[];
}
const FAR = (q: number) => (q > 1 ? 42 : q ? 34 : 26);
const wAt = (p: Plat, a: number) => p.R(a) - p.L(a);
const cover = (e: Env, p: Plat, a: number) => e.covers.find(c => c.p === p && a > c.a0 + 1 && a < c.a1 - 1);
/** Round clock: rim one unit in radius and .16 deep, and the live dial of the station screens cut to a disc. */
const ringOf = (n: number, z: number[], uv: boolean): Tmpl => { const t: Tmpl = { p: [], n: [], uv: [], c: [], i: [] }, U = LU.clock; if (uv) { t.p.push(0, 0, 0); t.n.push(0, 0, 1); t.uv.push((U[0] + U[2]) / 2, 1 - (U[1] + U[3]) / 2); t.c.push(1, 1, 1); } for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, c = Math.cos(a), s = Math.sin(a), o = t.p.length / 3; for (const y of z) { t.p.push(c, s, y); t.n.push(uv ? 0 : c, uv ? 0 : s, uv ? 1 : 0); t.uv.push(U[0] + (U[2] - U[0]) * (.5 + c * .46), 1 - (U[1] + (U[3] - U[1]) * (.5 - s * .46))); t.c.push(1, 1, 1); } if (i) { if (uv) t.i.push(0, o - 1, o); else t.i.push(o - 2, o - 1, o + 1, o - 2, o + 1, o); } } return t; };
const drumT = ringOf(28, [.08, -.08], false), dialT = ringOf(28, [0], true);
const hang = (e: Env, d: number, a: number, y: number, top: number, w: number, lr = false) => { for (const s of [-1, 1]) e.b.rbox('paint', d + (lr ? 0 : s * w * .4), y, a + (lr ? s * w * .4 : 0), .04, Math.max(.05, top - y), .04, { col: C.dark }); };
const shadow = (e: Env, d: number, y: number, a: number, w: number, l: number) => { if (e.q) e.b.panel('ao', d, y + .008, a, w, l, 'U', {}); };
/** Tracks are numbered from the left in the reference direction, the same whichever way the train runs. */
const viaOf = (e: Env, p: Plat, s: number, a: number) => U.via[numOf(e, p, s, a) - 1];
function numOf(e: Env, p: Plat, s: number, a: number) { if (e.num) return e.num(p, s, a); const T = [...e.tr(a)].sort((x, y) => x - y), g = s < 0 ? p.L(a) : p.R(a); let k = 0; T.forEach((t, i) => { if (Math.abs(t - g) < Math.abs(T[k] - g)) k = i; }); return Math.min(16, viaNo(k, T, e.tf.s, e.via)); }
/** Destinations for the face of a band that looks to the left or the right of a platform; without a track there, those of the other side. */
const wayAt = (e: Env, p: Plat, s: number, a: number) => { if (!(s < 0 ? p.snapL : p.snapR)) s = -s; const g = s < 0 ? p.L(a) : p.R(a); return destFor(e.c, numOf(e, p, s, a), Math.abs(Math.abs(g) - 1.65) < .5 && Math.sign(g) === -s); };
/** Number of the k-th track. Counted across the station, from whichever side agrees with the real number of the driver's track. */
export function viaNo(k: number, T: number[], s: number, real: number) { let o = 0; T.forEach((t, i) => { if (Math.abs(t) < Math.abs(T[o])) o = i; }); const n = T.length, a = o + 1 === real, b = n - o === real, up = a === b ? s > 0 : a;
  if (!a && !b && n < 6 && (real === 1 || real === 2)) { if (k === o) return real; const m = T.map((t, i) => [Math.abs(t), i]).sort((x, y) => x[0] - y[0]).findIndex(x => x[1] === k); return m === 1 ? 3 - real : m + 1; } // running lines are 1 and 2, sidings follow
  return up ? k + 1 : n - k; }
/** Is a wall sign behind this spot? Nothing tall or wide may stand in front of it. */
export const signAt = (e: Env, p: Plat, a: number, m = .75) => e.wall.some(w => w.p === p && Math.abs(w.a - a) < w.w / 2 + m);
export function furnish(e: Env, p: Plat, idx: number) {
  focus(e.b, p); const { b, q, cfg } = e, f = p.f, h = p.h, len = p.a1 - p.a0, ry = face(f), dark = cfg.accent, via = (s: number, a: number) => viaOf(e, p, s, a), back = (a: number) => p.line(a) - (p.island ? 0 : 0);
  const off = Math.abs(p.mid((p.a0 + p.a1) / 2)); if (off > FAR(q)) return; let k = idx * 2; const step = q < 1 ? 13 : off > 24 ? 13 : q > 1 ? 6.6 : 8.5;
  const put = (t: string, a: number, off = 0, r = ry, w = .9, l = 1.2) => { const d = p.line(a) + f * off; r -= Math.atan((p.line(a + 1.5) - p.line(a - 1.5)) / 3); if (t === 'bench') { e.benches.push({ d, a, y: h, ry: r }); if (q < 1 || q < 2 && Math.abs(p.mid(a)) > 9) t = 'benchLow'; } b.add('paint', K[t], d, h, a, { ry: r }); shadow(e, d, h, a, w * 1.5, l * 1.35); p.busy.push({ a0: a - l / 2, a1: a + l / 2, d0: d - w / 2, d1: d + w / 2 }); };
  const near0 = Math.abs(p.L(0)) < Math.abs(p.R(0)) ? -1 : 1, help: number[] = [], poles = [...p.busy], low = (a: number, m = .75) => signAt(e, p, a, m);
  for (let a = p.a0 + 8 + (idx % 3); a < p.a1 - 7; a += step) {
    if (occupied(p, a, 1.7)) { let ok = false; for (const x of [1.8, -1.8, 2.8]) if (!occupied(p, a + x, 1.5)) { a += x; ok = true; break; } if (!ok) continue; }
    if (!e.ug && low(a, 1.2)) continue; const cv = cover(e, p, a), core = !!cv || Math.abs(a) < 45, i = k++;
    if (!core && i % 3) continue;
    switch (wAt(p, a) < 2.9 ? 9 : e.ug && low(a) && ![0, 1, 3, 6].includes(i % 9) ? (i % 2 ? 1 : 0) : i % 9) {
      case 9: break;
      case 0: case 3: case 6: if (p.island) { put('bench', a, 0, Math.PI / 2, .8, 2); if (wAt(p, a) > 5.4) put('bench', a, -.62, -Math.PI / 2, .8, 2); } else put('bench', a, .3, ry, .8, 2); break;
      case 1: put(q > 1 && i % 2 ? 'bins' : 'bin', a, .15, ry, .6, .8); if (q) put('ext', a + 1.4, .1, ry, .3, .3); break;
      case 2: case 7: { if (e.ug && !p.island) { put('bench', a, .3, ry, .8, 2); break; } const d = back(a) + f * .1; b.rbox('paint', d, h, a - .72, .07, 2.1, .07, { col: C.steel }); b.rbox('paint', d, h, a + .72, .07, 2.1, .07, { col: C.steel }); signBox(b, d, h + 1.25, a, 1.02, 1.72, f < 0 ? 'L' : 'R', ad(i + idx * 3), { mat: 'ads', back: p.island ? ad(i + 5) : undefined, lit: .8, t: .16, frame: C.steel }); shadow(e, d, h, a, .7, 1.9); p.busy.push({ a0: a - .8, a1: a + .8, d0: d - .15, d1: d + .15 }); break; }
      case 4: { const d = back(a) + f * .1; for (const z of [-.66, .66]) { b.rbox('paint', d, h, a + z, .06, 2.15, .06, { col: C.dark }); if (z > 0) signBox(b, d, h + 1.45, a + z, .9, 1.25, f < 0 ? 'L' : 'R', LU.list, { back: p.island ? LU.list : undefined, mat: 'led', lit: 1.2 }); else signBox(b, d, h + 1.4, a + z, .82, 1.25, f < 0 ? 'L' : 'R', U.poster, { back: p.island ? U.zone : undefined, lit: .7 }); } p.busy.push({ a0: a - 1.2, a1: a + 1.2, d0: d - .1, d1: d + .1 }); break; }
      case 5: if (core && (p.vends = (p.vends ?? 0) + 1) < 3 && (!p.island || wAt(p, a) > 6.2)) { const d = back(a) + f * .32, t = i % 2 ? U.vend : U.tick; b.rbox('paint', d, h, a, .82, 1.85, 1.02, { col: rgb(0x9da5aa) }); b.rbox('paint', d, h, a, .86, .12, 1.06, { col: C.dark }); b.rbox('paint', d, h + 1.85, a, .86, .05, 1.06, { col: C.dark }); if (p.island) b.panel('sign', d - f * .418, h + .98, a, .98, 1.7, f < 0 ? 'R' : 'L', { uv: U.tick, lit: .7 }); else for (let k = 0; k < (q > 1 ? 5 : 0); k++) for (const z of [-1, 1]) b.rbox('paint', d, h + .35 + k * .07, a + z * .512, .5, .03, .02, { col: C.dark }); b.panel('sign', d + f * .418, h + .98, a, .98, 1.7, f < 0 ? 'L' : 'R', { uv: t, lit: 1.1 }); shadow(e, d, h, a, 1.4, 1.7); p.busy.push({ a0: a - .7, a1: a + .7, d0: d - .5, d1: d + .5 }); } else put('bin', a, .15, ry, .6, .8); break;
      default: help.push(a);
    }
  }
  // hanging signs, departure boards, clock, loudspeakers and cameras
  for (const cv of e.covers.filter(c => c.p === p)) {
    if (off > 30 && q < 2) continue;
    const L = cv.a1 - cv.a0, n = Math.max(1, Math.round(L / (q < 1 ? 45 : off > 24 ? 60 : 32))), top = cv.y, up = (d: number, x: number) => cv.at?.(d, x) ?? top, md = (x: number) => (p.island ? p.mid(x) : (p.L(x) + p.R(x)) / 2), y = Math.min(top - .5, h + 3.05);
    // keep hanging signs off the columns
    const Z = (x: number, d = md(x)) => { for (const o of [0, .9, -.9, 1.7, -1.7]) if (!poles.some(k => k.a1 - k.a0 < 1.3 && Math.abs((k.a0 + k.a1) / 2 - x - o) < (k.a1 - k.a0) / 2 + .25 && Math.abs((k.d0 + k.d1) / 2 - d) < 1.5)) return x + o; return x; }, fit = (x: number) => x > cv.a0 + 1.2 && x < cv.a1 - 1.2;
    for (let i = 0; i < n; i++) {
      // one item every nine metres or more: board or clock, way out, track number; names sit between them
      const a = cv.a0 + (L * (i + .5)) / n, k = Math.max(.72, Math.min(1, L / n / 32)), zb = Z(a - 11 * k), ze = Z(a - 1), zv = a + 9 * k;
      if (fit(zb) && wAt(p, zb) > 2.6) { if (i % 2 && cv.round) { const m = md(zb); b.add('paint', drumT, m, y, zb, { sc: [.44, .44, 1], col: C.dark }); for (const s of [0, Math.PI]) b.add('led', dialT, m, y, zb + (s ? .085 : -.085), { ry: s, sc: [.4, .4, 1], col: [.8, .92, 1.15], lit: 1.9 }); hang(e, m, zb, y + .4, up(m, zb), .3); } else if (i % 2) { const m = md(zb); b.rbox('paint', m, y - .4, zb, .78, .8, .16, { col: C.dark }); b.both('led', m, y, zb, .7, .7, 'B', { uv: LU.clock, lit: 1 }, .18); hang(e, m, zb, y + .4, up(m, zb), .5); } else { const m = md(zb), wd = Math.min(1.8, wAt(p, zb) - 1.2), Y = Math.min(y, top - .62); led(b, m, Y, zb, wd, p.main ? (p.island && (i >> 1) % 2 ? 1 : 0) : 1 + e.plats.filter(x => !x.main).indexOf(p) % 3); hang(e, m, zb, Y + wd * .28, up(m, zb), wd); } }
      if ((q || !i) && fit(ze) && wAt(p, ze) > 2.6) { const m = md(ze), w = Math.min(1.7, wAt(p, ze) - 1.4); signBox(b, m, y - .1, ze, w, w * .226, 'B', U.exit, { back: U.exit, lit: .8 }); hang(e, m, ze, y + .1, up(m, ze), w); }
      if (q && fit(zv)) { const v = p.snapL && p.snapR ? [-1, 1] : [f]; v.forEach((s, j) => { if (wAt(p, zv) <= (j ? 5 : 2)) return; const d = s < 0 ? p.L(zv) + 1.1 : p.R(zv) - 1.1, z = Z(zv, d); signBox(b, d, y + .1, z, .56, .5, 'B', via(s, z), { back: via(s, z), lit: .8 }); hang(e, d, z, y + .35, up(d, z), .5); }); }
      if (q) { const m = md(a); b.add('paint', K.cctv, m, up(m, a + 13 * k), a + 13 * k, { ry: i % 2 ? Math.PI : 0 }); b.add('paint', K.horn, m, up(m, a - 6 * k), a - 6 * k, { ry: i % 2 ? Math.PI : 0 }); }
if (plain(e.c.station.name) || e.bands === false) { const nb = [4, 5.2, 2.8, 6.2, 1.8].map(o => a + o * k).find(x => { const d = p.island ? p.mid(x) : p.line(x) + f * .25; return !poles.some(o => o.a1 - o.a0 < 1.3 && Math.abs((o.a0 + o.a1) / 2 - x) < 1.5 && Math.abs((o.d0 + o.d1) / 2 - d) < .45) && ![-5, -2.5, 0, 2.5, 5].some(o => low(x + o)); }) ?? NaN; if (nb === nb && (!e.ug || p.island) && L > 12 && wAt(p, nb) > 1.8 && !(p.island && p.w < 4.4 && occupied(p, nb, .5))) { const d = p.island ? p.mid(nb) : p.line(nb) + f * .25, yn = Math.min(top - .4, h + 2.75); nameBoard(b, p, d, yn, nb, .86); hang(e, d, nb, yn + .28, up(d, nb), 2.6, true); } }
      else if (e.ug && !p.island || wAt(p, a) <= 1.8) { /* the wall has the names */ }
      else { // the long band hangs beside the columns, in the free stretch up to the next board
        const lo = Math.max(cv.a0 + .6, fit(ze) ? ze + .5 : 0), hi = Math.min(cv.a1 - .6, i < n - 1 ? a + L / n - 11 * k - 2.1 : 1e9), S = BAND.reduce((x, y) => x + y, 0), m = hi - lo > S ? 3 : hi - lo > BAND[0] + BAND[1] ? 2 : hi - lo > BAND[0] ? 1 : 0, l = BAND.slice(0, m).reduce((x, y) => x + y, 0), yn = Math.min(top - .32, h + 2.86), D = (x: number) => { const o = p.snapL && p.snapR ? (near0 < 0 ? -.34 : .34) : f * .34; return (p.island ? p.mid(x) : p.line(x)) + o; }, hits = (x: number) => poles.some(o => o.a1 > x - .15 && o.a0 < x + l + .15 && Math.abs((o.d0 + o.d1) / 2 - D((o.a0 + o.a1) / 2)) < (o.d1 - o.d0) / 2 + .02) || !e.ug && !p.island && [0, .25, .5, .75, 1].some(t => low(x + l * t, .4));
        if (m) for (let x = lo + Math.min(1.2, (hi - lo - l) / 2); x < hi - l + .01; x += .5) if (!hits(x)) { band(b, D, yn, x, [wayAt(e, p, -1, x), wayAt(e, p, 1, x)], m); for (let z = x + .5; z < x + l; z += (l - 1) / (m > 1 ? 2 : 1)) b.rbox('paint', D(z), yn + .24, z, .04, Math.max(.05, up(D(z), z) - yn - .24), .04, { col: C.dark }); break; }
      }
    }
  }
  // an end where another piece of the same platform goes on is no end
  const goes = (s: number) => { const a = s < 0 ? p.a0 : p.a1; return e.plats.some(o => o !== p && a + s * 1.5 > o.a0 && a + s * 1.5 < o.a1 && o.a0 - 1 < a && o.a1 + 1 > a && Math.min(o.R(a), p.R(a)) - Math.max(o.L(a), p.L(a)) > 1); };
  // name boards on posts beyond the canopies, square to the driver at both ends
  for (const [a, dir] of [[p.a0 + 5, 'F'], [p.a1 - 5, 'B']] as [number, 'F' | 'B'][]) {
    if (goes(dir === 'F' ? -1 : 1) || len < 60 || e.ug && Math.abs(p.mid(a)) > 40) continue; const w = Math.min(2.9, Math.min(p.w, wAt(p, a)) - 1.9); if (w < 1.3 || occupied(p, a, 1)) continue; const d = p.island ? p.mid(a) : p.line(a) + f * (w / 2 - .1);
    for (const s of [-1, 1]) b.rbox('paint', d + s * w * .42, h, a, .08, 2.7, .08, { col: C.steel }); signBox(b, d, h + 2.35, a, w, w * .1465, 'B', U.name, { back: U.name, lit: .8 }); void dir;
  }
  if (!e.ug && cfg.lamp !== 'own') for (let a = p.a0 + 20; a < p.a1 - 15; a += 30) { if (cover(e, p, a) || occupied(p, a, 1.8) || wAt(p, a) < 2.2 || low(a, 2.4)) continue; if (plain(e.c.station.name)) { const d = p.line(a); for (const s of [-1.6, 1.6]) b.rbox('paint', d, h, a + s, .08, 2.8, .08, { col: C.steel }); nameBoard(b, p, d, h + 2.45, a); p.busy.push({ a0: a - 2, a1: a + 2, d0: d - .1, d1: d + .1 }); continue; }
    // name, destinations and way out, each on its own pair of steel posts with a red inner edge
    for (const [i, o, l] of [[0, 0, 3], [1, 3.7, 2.9], [2, -3.4, 1.94]] as const) { const x = a + o * (f < 0 ? -1 : 1); if (i && (!q || Math.abs(p.mid(a)) > 26 || x < p.a0 + 6 || x > p.a1 - 6 || occupied(p, x, l / 2 + .2) || cover(e, p, x) || low(x, 1.6))) continue; const d = p.line(x), k = h + 2.42; for (const s of [-1, 1]) { b.rbox('paint', d, h, x + s * l / 2, .1, 2.66, .11, { col: C.steel }); b.rbox('paint', d, h, x + s * (l / 2 - .075), .07, 2.64, .04, { col: rgb(0xc81c2a) }); }
      const uv = (s: number) => i === 0 ? U.name : i === 1 ? U.dest[wayAt(e, p, s, x)] : U.exit, own = f < 0 ? -1 : 1; signBox(b, d, k, x, l - .15, i === 2 ? .42 : .43, f < 0 ? 'L' : 'R', uv(own), { back: uv(-own), lit: .75, t: .06 }); p.busy.push({ a0: x - l / 2, a1: x + l / 2, d0: d - .1, d1: d + .1 }); } }
  // help posts come last, at the nearest spot clear of every name board
  for (const a of help) for (let i = 0; i < 37; i++) { const x = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .5, d = p.line(x) + f * .1; if (x < p.a0 + 4 || x > p.a1 - 4 || wAt(p, x) < 2.9 || occupied(p, x, .7) || !e.ug && low(x, 1.2) || b.names.some(n => Math.abs(n[0] - d) < 2.6 && Math.abs(n[1] - x) < n[2] + 1.7)) continue; put('help', x, .1, ry, .4, .4); break; }
  // stopping points and door-check monitors for the driver
  for (const side of [p.snapL ? -1 : 0, p.snapR ? 1 : 0]) if (side) { const at0 = Math.max(p.a0 + 1, Math.min(p.a1 - 1, 0)), near = Math.abs(side < 0 ? p.L(at0) : p.R(at0)) < 2.5, ours = near && e.c.stop !== undefined ? Math.min(e.c.stop - e.c.station.s + 1.6, p.a1 - .2) : 0, own = near && e.c.stop !== undefined; if (own && (e.c.stop! - e.c.station.s < p.a0 || e.c.stop! - e.c.station.s > p.a1 + 1)) continue; /* the train stops along another piece */ const ten = own ? Math.min((p.a0 + p.a1) / 2 + 99.8, p.a1 - .9) : Math.min(100, p.a1 - 1.5); // on the player's track the board stands where the train must stop
    for (const [t, uv] of [[ours || 51.5, U.stop5], [ten, U.stop10]] as [number, typeof U.stop5][]) {
    if (uv === U.stop10 && ours && (!!e.c.station.halt || e.c.index === e.c.count - 1 || (e.c.coaches ?? 0) > 9 || Math.abs(t - ours) < 4) || t > p.a1 - (ours ? 0 : 1) || t < p.a0) continue; const d = side < 0 ? p.L(t) + .55 : p.R(t) - .55; if (Math.abs((side < 0 ? p.L(t) : p.R(t)) * 1) > 2.5 && q < 2) continue;
    const g = level(p, t); b.rbox('paint', d, g, t + .075, .07, h + 2.75 - g, .07, { col: C.steel }); signBox(b, d, h + 2.45, t, .46, .49, 'B', uv, { lit: .9, t: .05 }); if (uv === U.stop5 || p.a1 > 95) { b.rbox('paint', d, h + 1.62, t, .5, .36, .3, { col: C.dark }); b.panel('paint', d, h + 1.8, t - .155, .44, .29, 'B', { col: rgb(0x4d6f7d), lit: 1 }); }
  } }
  // passengers stop at a barrier at each end; relay cabinets stand behind it
  if (!e.ug) for (const s of [-1, 1]) {
    if (goes(s) || p.ramps?.includes(s)) continue; const a = s < 0 ? p.a0 + 1.4 : p.a1 - 1.4, l = p.L(a) + (p.snapL ? .95 : .15), R = p.R(a) - (p.snapR ? .95 : .15), w = R - l, m = (l + R) / 2; if (w < .8 || e.shell && a > e.shell[0] && a < e.shell[1]) continue;
    const g = level(p, a), n = Math.max(1, Math.round(w / 1.4)); for (let i = 0; i <= n; i++) b.rbox('paint', l + (w * i) / n, g, a, .06, 1.1, .06, { col: C.steel }); for (const y of [.14, 1.08]) b.pipe('paint', [[l, g + y, a], [R, g + y, a]], .024, { col: C.steel });
    b.panel('mesh', m, g + .6, a, w, .92, 'B', { col: C.steel, uv: [0, 0, w, 1] }); b.rbox('paint', m, g, a, .06, 1.95, .06, { col: C.steel }); signBox(b, m, g + 1.72, a, .46, .49, 'B', U.nocross, { back: U.nocross, lit: .5, t: .04 });
  }
  if (!e.ug && q && !p.island) { const a = p.f * (idx % 2 ? 1 : -1) > 0 ? p.a1 - 8 : p.a0 + 8, d = p.line(a); if (!occupied(p, a, 1.6) && !low(a, 1.4)) { for (const z of [-.62, .62]) { b.rbox('paint', d, h, a + z, .5, 1.45, 1.1, { col: rgb(0x9ea5a4) }); b.rbox('paint', d, h + 1.45, a + z, .6, .06, 1.2, { col: rgb(0x7f8685) }); b.rbox('paint', d + f * .256, h + .12, a + z, .01, 1.2, .02, { col: C.dark }); } p.busy.push({ a0: a - 1.3, a1: a + 1.3, d0: d - .3, d1: d + .3 }); } }
  gapWarnings(e, p); fence(e, p); void dark;
}
/** Line of a building's wall towards the platform, in track coordinates, with the stretch it covers. */
function front(e: Env, o: Env['solid'][number], s: number) {
  const w = s > 0 ? o.d0 : o.d1; if (o.at === undefined) return { a0: o.a0, a1: o.a1, d: () => w };
  const P = Array.from({ length: 9 }, (_, i) => e.b.sp.unbend(w, o.a0 + (o.a1 - o.a0) * i / 8, o.at!)); return { a0: P[0][1], a1: P[8][1], d: (a: number) => { let i = 0; while (i < 7 && a > P[i + 1][1]) i++; const t = (a - P[i][1]) / (P[i + 1][1] - P[i][1]); return P[i][0] + (P[i + 1][0] - P[i][0]) * Math.max(0, Math.min(1, t)); } };
}
/** Highest ground around a point. */
const crest = (e: Env, d: number, a: number, w = 1.2) => { let g = -9; for (const x of [-w, 0, w]) for (const z of [-w, 0, w]) g = Math.max(g, e.ground(d + x, a + z)); return g; };
/** Low retaining wall where the ground stands higher than the paving behind a platform. */
function retain(e: Env, h: number, d: (a: number) => number, s: number, a0: number, a1: number) {
  const n = Math.max(2, Math.ceil((a1 - a0) / 4)), G = Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return crest(e, d(a) + s * .8, a); }), at = (a: number) => { const u = Math.min(n - 1e-4, Math.max(0, (a - a0) / (a1 - a0) * n)), i = Math.floor(u); return G[i] + (G[i + 1] - G[i]) * (u - i); };
  const up = (i: number) => i >= 0 && i < n && Math.max(G[i], G[i + 1]) >= h - .04;
  for (let i = 0; i <= n; i++) if (up(i) !== up(i - 1)) { const a = a0 + (a1 - a0) * i / n, y = Math.max(h + .1, G[i] + .16) + .05; e.b.rbox('conc', d(a) + s * .125, -.8, a, .34, y + .8, .3, { col: C.grey, r: .03 }); } // a pier closes each end
  for (let i = 0; i < n; i++) { if (!up(i)) continue; e.b.sweep('conc', a => { const x = d(a), y = Math.max(h + .1, at(a) + .16), q: [number, number][] = [[x - s * .02, h - .1], [x - s * .02, y - .03], [x + s * .01, y], [x + s * .24, y], [x + s * .27, y - .03], [x + s * .27, -.8]]; return s > 0 ? q : q.reverse(); }, a0 + (a1 - a0) * i / n, a0 + (a1 - a0) * (i + 1) / n, { col: C.grey, wall: true }); }
}
/** Closes the outer side of a platform: paving up to a building, otherwise a fence. */
function fence(e: Env, p: Plat) {
  const { b, q, cfg } = e, kind = cfg.fence ?? 'mesh', h = p.h, col = kind === 'wall' ? C.grey : cfg.accent, V = 1 / 2.4;
  for (const [open, at, s] of [[p.openL, p.L, -1], [p.openR, p.R, 1]] as [boolean, (a: number) => number, number][]) {
    if (!open || e.ug) continue; const shut: [number, number][] = e.shell ? [[...e.shell]] : [];
    for (const o of e.solid) {
      if (o.over) continue; const F = front(e, o, s), a0 = Math.max(p.a0, F.a0), a1 = Math.min(p.a1, F.a1), m = (a0 + a1) / 2; if (a1 - a0 < 1.5) continue; const edge = at(m) - s * .12; if (edge < Math.min(F.d(m), o.d0) - 3.4 || edge > Math.max(F.d(m), o.d1) + 3.4) continue;
      const g = s * (F.d(m) - at(m)); shut.push([a0, a1]); if (g < .06 || e.tr(m).some(t => s * (t - at(m)) > -1 && s * (t - F.d(m)) < 1.7)) continue;
      const k = Math.max(1, Math.round(g / 1.6)); b.sweep('pave', a => { const x = at(a), z = F.d(a) + s * .3, P = Array.from({ length: k + 1 }, (_, i): [number, number, number] => { const d = x + (z - x) * i / k; return [d, h, (d - p.ref(a)) * V]; }); return s > 0 ? P : P.reverse(); }, a0, a1, { vs: V, col: cfg.pave ?? [.755, .72, .655] });
      e.floors.push({ a0, a1, lo: a => Math.min(at(a), F.d(a) + s * .5) - .1, hi: a => Math.max(at(a), F.d(a) + s * .5) + .1 });
      for (const [a, z] of [[a0, -1], [a1, 1]] as [number, 1 | -1][]) { // both ends: a face down to the ground, held back where that is higher, and a gate
        if (a < p.a0 + .3 && z < 0 || a > p.a1 - .3 && z > 0) continue; const x = at(a), w = F.d(a) + s * .1, l = Math.min(x, w), r = Math.max(x, w), G = Math.max(crest(e, l, a), crest(e, r, a)), L = Math.min(e.ground(l, a + z), e.ground(r, a + z), 0) - .6, o = { col: C.grey, uv: [0, 0, g * .25, .3] as [number, number, number, number] };
        if (z < 0) b.quad('conc', [l, L, a], [r, L, a], [r, h, a], [l, h, a], o); else b.quad('conc', [r, L, a], [l, L, a], [l, h, a], [r, h, a], o); if (r - l < .35) continue;
        const Y = Math.max(h, G > h - .04 ? G + .16 : h); if (Y > h) b.rbox('conc', (l + r) / 2, h - .3, a + z * .1, r - l, Y - h + .3, .24, { col: C.grey, r: .03 });
        for (const x of [l + .05, r - .05]) b.rbox('paint', x, Y, a, .05, 1.25, .05, { col }); for (const y of [.1, 1.2]) b.pipe('paint', [[l + .05, Y + y, a], [r - .05, Y + y, a]], .02, { col }); b.panel('mesh', (l + r) / 2, Y + .65, a, r - l - .1, 1.1, 'B', { col, uv: [0, 0, r - l, 1.2] });
      }
    }
    // what is left gets a fence, its rails bent with the platform and its panels straight between posts
    shut.sort((x, y) => x[0] - y[0]); const runs: [number, number][] = []; let c = p.a0; for (const [x, y] of shut) { if (x > c + .4) runs.push([c, x]); c = Math.max(c, y); } if (p.a1 > c + .4) runs.push([c, p.a1]);
    for (const [r0, r1] of runs) {
      retain(e, h, at, s, r0, r1); if (kind === 'own') continue; const d = (a: number) => at(a) - s * .12, st = q < 1 ? 6 : b.sp.sharp(r0, r1) > 1 / 700 ? 2 : 3, n = Math.max(1, Math.round((r1 - r0) / st)), T = kind === 'rail' ? 1.1 : 1.92;
      if (kind === 'wall') b.sweep('conc', a => { const x = d(a), P: [number, number][] = [[x + .08, h], [x + .08, h + .93], [x + .11, h + .95], [x + .1, h + 1.02], [x - .1, h + 1.02], [x - .11, h + .95], [x - .08, h + .93], [x - .08, h]]; return P.reverse(); }, r0, r1, { col: C.grey, wall: true });
      else for (const y of kind === 'rail' ? [.35, .7, 1.1] : b.fine ? [.12, 1.92] : [1.92]) b.tube('paint', d, h + y, r0, r1, y > 1 ? .027 : .02, { col });
      for (let i = 0; i <= n; i++) {
        const a = r0 + (r1 - r0) * i / n, x = d(a); if (b.fine) { if (kind !== 'wall') b.rbox('paint', x, h, a, .16, .014, .16, { col }); b.pipe('paint', [[x, h, a], [x, h + T + .03, a]], .03, { col, seg: 10 }); } else b.box('paint', x, h, a, .07, T + .03, .07, { col }); if (i === n) break;
        const z = r0 + (r1 - r0) * (i + 1) / n, y0 = kind === 'wall' ? 1 : .05; b.quad('mesh', [x, h + y0, a], [d(z), h + y0, z], [d(z), h + T - .02, z], [x, h + T - .02, a], { col: kind === 'mesh' ? col : C.steel, uv: [0, 0, z - a, kind === 'mesh' ? 2 : 1] });
      }
    }
  }
}
/** Curved platforms: a bright edge line, plates on the paving and boards that warn of the wider gap. */
export const CURVE = 1 / 900, GAP_UV = { floor: [0, 0, 1, .375] as const, sign: [0, .375, 1, 1] as const };
export function gapWarnings(e: Env, p: Plat) {
  const { b, q } = e, h = p.h, W = .95, near = Math.abs(p.mid(Math.max(p.a0, Math.min(p.a1, 0)))) < 30; if (q < 1 || !near) return 0; let n = 0;
  for (const s of [p.snapL ? -1 : 0, p.snapR ? 1 : 0]) {
    if (!s) continue; const at = s < 0 ? p.L : p.R, on = (a: number) => Math.abs(b.sp.bend(a)) > CURVE;
    for (let a = p.a0; a < p.a1 - 1;) { if (!on(a)) { a += 4; continue; } let z = a; while (z < p.a1 && on(z)) z += 4; z = Math.min(z, p.a1); if (z - a > 10) b.sweep('paint', x => { const d = at(x) - s * -.04, P: [number, number][] = [[d - s * .036, h + .005], [d - s * .135, h + .005]]; return s > 0 ? P.reverse() : P; }, a, z, { col: rgb(0xffc400) }); a = z + 1; }
    for (let a = Math.ceil((p.a0 + 6) / 13) * 13; a < p.a1 - 4; a += 13) { if (!on(a) || wAt(p, a) < 2.6) continue; const d = at(a) - s * 1.56; if (p.holes.concat(p.busy).some(o => o.a1 > a - W && o.a0 < a + W && o.d1 > d - .2 && o.d0 < d + .2)) continue; const y = h + .006, t = .178; n++; b.quad('gap', [d - s * t, y, a + s * W], [d - s * t, y, a - s * W], [d + s * t, y, a - s * W], [d + s * t, y, a + s * W], { uv: [...GAP_UV.floor] }); }
  }
  let k = 0; for (const a0 of [-34, 6, 46, -74]) { if (k > 2) break; const a = [0, 2.5, -2.5, 5, -5, 8].map(o => a0 + o).find(a => a > p.a0 + 6 && a < p.a1 - 6 && Math.abs(b.sp.bend(a)) > CURVE && !occupied(p, a, 1.7) && wAt(p, a) > 2.4 && !signAt(e, p, a, 1.4)); if (a === undefined) continue; k++; n++; const d = p.line(a), dir = p.f < 0 ? 'L' : 'R'; for (const z of [-1.06, 1.06]) b.rbox('paint', d, h, a + z, .06, 2.45, .06, { col: C.steel }); signBox(b, d, h + 2.12, a, 2, .625, dir, [...GAP_UV.sign], { back: p.island ? [...GAP_UV.sign] : undefined, mat: 'gap', lit: .7 }); p.busy.push({ a0: a - 1, a1: a + 1, d0: d - .1, d1: d + .1 }); }
  return n;
}
/** Lamp posts on open stretches; must run before the slabs so their light is baked. */
export function lampPosts(e: Env, p: Plat) {
  if (e.ug || e.cfg.lamp === 'own') return; focus(e.b, p); const f = p.f, fern = e.cfg.lamp === 'fernando';
  for (let a0 = p.a0 + 8; a0 < p.a1 - 4; a0 += e.q < 1 ? 32 : 24) {
    let a = a0; while (signAt(e, p, a, .4)) a += .5; if (cover(e, p, a) || occupied(p, a, .8) || e.shell && a > e.shell[0] && a < e.shell[1]) continue; const d = p.line(a), y = p.h;
    e.b.addLamp({ d: d + (p.island || fern ? 0 : f), y: y + (fern ? 3.6 : 5.4), a0: a, a1: a, i: fern ? 2.6 : 3.4 }); e.b.add('paint', K[fern ? 'fernando' : p.island ? 'post2' : 'post'], d, y, a, { ry: face(f) });
    if (fern) e.b.add('paint', K.globe, d, y + 3.25, a, { col: [1, .9, .7], lit: 1.9 }); else for (const s of p.island ? [-1, 1] : [f]) e.b.panel('paint', d + s, y + 5.45, a, .22, .54, 'D', { col: [1, .96, .88], lit: 3 });
    p.busy.push({ a0: a - .3, a1: a + .3, d0: d - .3, d1: d + .3 }); shadow(e, d, y, a, .7, .7);
  }
}
/** Waiting passengers: loose groups around entrances, benches and canopies, with empty stretches between them. */
export function crowdSpots(e: Env): Spot[] {
  const { r, b, cfg, q } = e, out: Spot[] = [], n = Math.round((q > 1 ? 32 : q ? 22 : 12) * Math.min(q > 1 ? 1.6 : 1.4, cfg.crowd) * (.45 + .75 * (e.c.rush ?? .7))), W = e.plats.filter(p => p.a1 - p.a0 > 20).map(p => ({ p, w: (p.main ? 6 : 1) * Math.min(1, (p.a1 - p.a0) / 150) * (Math.abs(p.mid(0)) > 35 ? .3 : 1), A: anchors(p) })), tot = W.reduce((s, x) => s + x.w, 0) || 1;
  function anchors(p: Plat): { a: number; d?: number; s: number; w: number }[] {
    const A: { a: number; d?: number; s: number; w: number }[] = [], lim = (a: number) => Math.max(p.a0 + 4, Math.min(p.a1 - 4, a));
    for (const o of p.holes.concat(p.busy)) if (o.a1 - o.a0 > 4.5) A.push({ a: lim((r() < .5 ? o.a0 - 3 : o.a1 + 3)), s: 4.5, w: 2.2 });
    for (const x of e.benches) if (x.a > p.a0 && x.a < p.a1 && x.d > p.L(x.a) && x.d < p.R(x.a) && Math.abs(x.a) < 80 && r() < .4) A.push({ a: x.a + (r() < .5 ? -1.7 : 1.7), d: x.d, s: 1, w: .8 });
    for (const c of e.covers) if (c.p === p) for (let k = 0; k < 3; k++) A.push({ a: lim(c.a0 + (c.a1 - c.a0) * r()), s: 5, w: 1.4 });
    A.push({ a: lim((r() - .5) * 150), s: 9, w: .7 }); return A;
  }
  const put = (p: Plat, d: number, a: number, ry: number) => {
    if (a < p.a0 + 1.5 || a > p.a1 - 1.5 || out.length >= n) return false; const eg = wAt(p, a) > 4 ? 1.7 : 1.4, lo = p.L(a) + (p.snapL ? eg : .55), hi = p.R(a) - (p.snapR ? eg : .55);
    if (d < lo || d > hi || e.tr(a).some(t => Math.abs(t - d) < 1.65 + eg) || out.filter(u => Math.abs(u.a - a) < 5).length > 5 || out.some(u => Math.hypot(u.d - d, u.a - a) < .62) || p.holes.concat(p.busy).some(o => a > o.a0 - .35 && a < o.a1 + .35 && d > o.d0 - .35 && d < o.d1 + .35)) return false;
    const mainL = Math.abs(p.L(a) - 1.65) < .5, mainR = Math.abs(p.R(a) + 1.65) < .5; out.push({ d, y: p.h, a, ry, lit: Math.min(1.15, b.light(d, p.h + 1.2, a, 0, 1) * .85), edge: mainL ? p.L(a) : mainR ? p.R(a) : undefined }); return true;
  };
  for (let i = 0; i < n * 12 && out.length < n; i++) {
    let z = r() * tot, P = W[0]; for (const x of W) { if ((z -= x.w) <= 0) { P = x; break; } } if (!P) break; const p = P.p; let y = r() * P.A.reduce((s, x) => s + x.w, 0), k = P.A[0]; for (const x of P.A) { if ((y -= x.w) <= 0) { k = x; break; } }
    const a = k.a + (r() + r() - 1) * k.s, w = wAt(p, a), left = p.snapL && (!p.snapR || r() < .5), t = Math.min(.95, .12 + r() ** .8 * .85), D = k.d !== undefined ? k.d - p.f * r() * .5 : p.island ? p.L(a) + w * (.2 + .6 * r()) : left ? p.L(a) + Math.min(w, 8) * t : p.R(a) - Math.min(w, 8) * t, track = left ? Math.PI / 2 : -Math.PI / 2, size = r();
    if (size < .5) { const u = r(), back = !p.island && t > .8; put(p, D, a, back || u < .45 ? track + (r() - .5) * 1.7 : u < .72 ? (r() - .5) * 1.1 : Math.PI + (r() - .5) * 1.1); }
    else { const m = size < .86 ? 2 : 3, th = r() * 6.28, R = m === 2 ? .4 : .5; for (let j = 0; j < m; j++) { const h = th + (j * 2 * Math.PI) / m + (r() - .5) * .3, dd = Math.cos(h) * R, da = Math.sin(h) * R; put(p, D + dd, a + da, Math.atan2(dd, -da) + (r() - .5) * .5); } }
  }
  return out;
}
/** People who will get off the train: each walks to a way out of the platform. */
export function arrivals(e: Env, n: number): Spot[] {
  const p = e.plats.find(q => q.main && q.a0 < 0 && q.a1 > 0 && (Math.abs(q.L(0) - 1.65) < .5 || Math.abs(q.R(0) + 1.65) < .5)); if (!p) return [];
  const left = Math.abs(p.L(0) - 1.65) < .5, dir = left ? 1 : -1, ways = p.holes.concat(p.busy).filter(o => o.a1 - o.a0 > 3.5).map(o => (o.a0 + o.a1) / 2), ends = [p.a0 + 3, p.a1 - 3], out: Spot[] = [];
  for (let i = 0; i < n; i++) { // walk along a clear lane near the edge, then turn in at the stairs, the lift or the end of the platform
    const from = (e.r() - .5) * 150, W = ways.length ? ways : ends, to = W.reduce((m, x) => (Math.abs(x - from) < Math.abs(m - from) ? x : m)) + (e.r() - .5) * 2, a = Math.max(p.a0 + 2, Math.min(p.a1 - 2, to)), E = left ? p.L(a) : p.R(a);
    out.push({ d: E + dir * (1.1 + e.r() * .9), y: p.h, a, ry: 0, lit: Math.min(1.15, e.b.light(E + dir, p.h + 1.2, a, 0, 1) * .85), edge: E, off: dir });
  }
  return out;
}
/** Seats: people sitting on benches already placed. */
export function seated(e: Env, max: number): Spot[] { const out: Spot[] = []; for (const x of e.benches) for (const o of [-.62, 0, .62]) if (out.length < max && Math.abs(x.d) < 22 && e.r() < .2) { const c = Math.cos(x.ry), s = Math.sin(x.ry); out.push({ d: x.d + o * c, y: x.y, a: x.a + o * s, ry: x.ry, seat: true, lit: Math.min(1.1, e.b.light(x.d, x.y + 1, x.a, 0, 1) * .85) }); } return out; }
/** Ticket gates and machines on a concourse floor. */
export function gates(b: Builder, d: number, y: number, a: number, n: number, col: RGB) { for (let i = 0; i <= n; i++) b.add('paint', K.gate, d + (i - n / 2) * .95, y, a, {}); b.rbox('paint', d, y + 2.5, a, n * .95 + .6, .3, .25, { col }); }
export const poly = (b: Builder, m: string, p: P3[], col: RGB, lit?: number) => { for (let i = 1; i + 1 < p.length; i += 2) b.quad(m, p[0], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)], { col, lit }); };
