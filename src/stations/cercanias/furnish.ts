import type { StationCtx } from '../../types';
import { type Builder, type P3, type RGB, rgb } from './geo';
import { C, K, ad, face, led, nameBoard, occupied, signBox } from './kit';
import { LU, U } from './signs';
import type { Cfg, Tf } from './config';
import type { Hole, Plat } from './platforms';
import type { Spot } from './people';

export interface Cover { p: Plat; a0: number; a1: number; y: number }
export interface Env {
  b: Builder; c: StationCtx; cfg: Cfg; tf: Tf; plats: Plat[]; tr(a: number): number[]; q: number; r(): number; ug: boolean; ground(d: number, a: number): number;
  /** Roofed stretches with the height things can hang from. */
  covers: Cover[]; clear: [number, number, number, number][]; solid: (Hole & { over?: boolean })[]; shell: [number, number] | null; /** Real number of the driver's track, 0 if unknown. */ via: number; benches: { d: number; a: number; y: number; ry: number }[]; wall: { p: Plat; a: number; w: number }[];
}
const FAR = (q: number) => (q > 1 ? 42 : q ? 34 : 26);
const wAt = (p: Plat, a: number) => p.R(a) - p.L(a);
const cover = (e: Env, p: Plat, a: number) => e.covers.find(c => c.p === p && a > c.a0 + 1 && a < c.a1 - 1);
const hang = (e: Env, d: number, a: number, y: number, top: number, w: number, lr = false) => { for (const s of [-1, 1]) e.b.box('paint', d + (lr ? 0 : s * w * .4), y, a + (lr ? s * w * .4 : 0), .04, Math.max(.05, top - y), .04, { col: C.dark }); };
const shadow = (e: Env, d: number, y: number, a: number, w: number, l: number) => { if (e.q) e.b.panel('ao', d, y + .008, a, w, l, 'U', {}); };
/** Tracks are numbered from the left in the reference direction, the same whichever way the train runs. */
const viaOf = (e: Env, p: Plat, s: number, a: number) => { const T = [...e.tr(a)].sort((x, y) => x - y), g = s < 0 ? p.L(a) : p.R(a); let k = 0; T.forEach((t, i) => { if (Math.abs(t - g) < Math.abs(T[k] - g)) k = i; }); return U.via[Math.min(15, viaNo(k, T, e.tf.s, e.via) - 1)]; };
/** Number of the k-th track. Counted across the station, from whichever side agrees with the real number of the driver's track. */
export function viaNo(k: number, T: number[], s: number, real: number) { let o = 0; T.forEach((t, i) => { if (Math.abs(t) < Math.abs(T[o])) o = i; }); const n = T.length, a = o + 1 === real, b = n - o === real, up = a === b ? s > 0 : a;
  if (!a && !b && n < 6 && (real === 1 || real === 2)) { if (k === o) return real; const m = T.map((t, i) => [Math.abs(t), i]).sort((x, y) => x[0] - y[0]).findIndex(x => x[1] === k); return m === 1 ? 3 - real : m + 1; } // running lines are 1 and 2, sidings follow
  return up ? k + 1 : n - k; }
export function furnish(e: Env, p: Plat, idx: number) {
  const { b, q, cfg } = e, f = p.f, h = p.h, len = p.a1 - p.a0, ry = face(f), dark = cfg.accent, via = (s: number, a: number) => viaOf(e, p, s, a), back = (a: number) => p.line(a) - (p.island ? 0 : 0);
  const off = Math.abs(p.mid((p.a0 + p.a1) / 2)); if (off > FAR(q)) return; let k = idx * 2; const step = q < 1 ? 13 : off > 24 ? 13 : q > 1 ? 6.6 : 8.5;
  const put = (t: string, a: number, off = 0, r = ry, w = .9, l = 1.2) => { const d = p.line(a) + f * off; if (t === 'bench') { e.benches.push({ d, a, y: h, ry: r }); if (q < 1 || q < 2 && Math.abs(p.mid(a)) > 9) t = 'benchLow'; } b.add('paint', K[t], d, h, a, { ry: r }); shadow(e, d, h, a, w * 1.5, l * 1.35); p.busy.push({ a0: a - l / 2, a1: a + l / 2, d0: d - w / 2, d1: d + w / 2 }); };
  const poles = [...p.busy], low = (a: number) => e.wall.some(w => w.p === p && Math.abs(w.a - a) < w.w / 2 + .75);
  for (let a = p.a0 + 8 + (idx % 3); a < p.a1 - 7; a += step) {
    if (occupied(p, a, 1.7)) { let ok = false; for (const x of [1.8, -1.8, 2.8]) if (!occupied(p, a + x, 1.5)) { a += x; ok = true; break; } if (!ok) continue; }
    const cv = cover(e, p, a), core = !!cv || Math.abs(a) < 45, i = k++;
    if (!core && i % 3) continue;
    switch (wAt(p, a) < 2.9 ? 9 : e.ug && low(a) && ![0, 1, 3, 6].includes(i % 9) ? (i % 2 ? 1 : 0) : i % 9) {
      case 9: break;
      case 0: case 3: case 6: if (p.island) { put('bench', a, 0, Math.PI / 2, .8, 2); if (wAt(p, a) > 5.4) put('bench', a, -.62, -Math.PI / 2, .8, 2); } else put('bench', a, .3, ry, .8, 2); break;
      case 1: put(q > 1 && i % 2 ? 'bins' : 'bin', a, .15, ry, .6, .8); if (q) put('ext', a + 1.4, .1, ry, .3, .3); break;
      case 2: case 7: { if (e.ug && !p.island) { put('bench', a, .3, ry, .8, 2); break; } const d = back(a) + f * .1; b.box('paint', d, h, a - .72, .07, 2.1, .07, { col: C.steel }); b.box('paint', d, h, a + .72, .07, 2.1, .07, { col: C.steel }); signBox(b, d, h + 1.25, a, 1.02, 1.72, f < 0 ? 'L' : 'R', ad(i + idx * 3), { mat: 'ads', back: p.island ? ad(i + 5) : undefined, lit: .8, t: .16, frame: C.steel }); shadow(e, d, h, a, .7, 1.9); p.busy.push({ a0: a - .8, a1: a + .8, d0: d - .15, d1: d + .15 }); break; }
      case 4: { const d = back(a) + f * .1; for (const z of [-.66, .66]) { b.box('paint', d, h, a + z, .06, 2.15, .06, { col: C.dark }); if (z > 0) signBox(b, d, h + 1.45, a + z, .9, 1.25, f < 0 ? 'L' : 'R', LU.list, { back: p.island ? LU.list : undefined, mat: 'led', lit: 1.2 }); else signBox(b, d, h + 1.4, a + z, .82, 1.25, f < 0 ? 'L' : 'R', U.poster, { back: p.island ? U.zone : undefined, lit: .7 }); } p.busy.push({ a0: a - 1.2, a1: a + 1.2, d0: d - .1, d1: d + .1 }); break; }
      case 5: if (core && (p.vends = (p.vends ?? 0) + 1) < 3 && (!p.island || wAt(p, a) > 6.2)) { const d = back(a) + f * .32, t = i % 2 ? U.vend : U.tick; b.box('paint', d, h, a, .82, 1.85, 1.02, { col: rgb(0x9da5aa) }); b.box('paint', d, h, a, .86, .12, 1.06, { col: C.dark }); b.box('paint', d, h + 1.85, a, .86, .05, 1.06, { col: C.dark }); if (p.island) b.panel('sign', d - f * .418, h + .98, a, .98, 1.7, f < 0 ? 'R' : 'L', { uv: U.tick, lit: .7 }); else for (let k = 0; k < (q > 1 ? 5 : 0); k++) for (const z of [-1, 1]) b.box('paint', d, h + .35 + k * .07, a + z * .512, .5, .03, .02, { col: C.dark }); b.panel('sign', d + f * .418, h + .98, a, .98, 1.7, f < 0 ? 'L' : 'R', { uv: t, lit: 1.1 }); shadow(e, d, h, a, 1.4, 1.7); p.busy.push({ a0: a - .7, a1: a + .7, d0: d - .5, d1: d + .5 }); } else put('bin', a, .15, ry, .6, .8); break;
      default: put('help', a, .1, ry, .4, .4);
    }
  }
  // hanging signs, departure boards, clock, loudspeakers and cameras
  for (const cv of e.covers.filter(c => c.p === p)) {
    if (off > 30 && q < 2) continue;
    const L = cv.a1 - cv.a0, n = Math.max(1, Math.round(L / (q < 1 ? 45 : off > 24 ? 60 : 32))), top = cv.y, md = (x: number) => (p.island ? p.mid(x) : (p.L(x) + p.R(x)) / 2), y = Math.min(top - .5, h + 3.05);
    // keep hanging signs off the columns
    const Z = (x: number, d = md(x)) => { for (const o of [0, .9, -.9, 1.7, -1.7]) if (!poles.some(k => k.a1 - k.a0 < 1.3 && Math.abs((k.a0 + k.a1) / 2 - x - o) < (k.a1 - k.a0) / 2 + .25 && Math.abs((k.d0 + k.d1) / 2 - d) < 1.5)) return x + o; return x; }, fit = (x: number) => x > cv.a0 + 1.2 && x < cv.a1 - 1.2;
    for (let i = 0; i < n; i++) {
      // one item every nine metres or more: board or clock, way out, track number; names sit between them
      const a = cv.a0 + (L * (i + .5)) / n, k = Math.max(.72, Math.min(1, L / n / 32)), zb = Z(a - 11 * k), ze = Z(a - 1), zv = a + 9 * k;
      if (fit(zb) && wAt(p, zb) > 2.6) { if (i % 2) { const m = md(zb); b.box('paint', m, y - .4, zb, .78, .8, .16, { col: C.dark }); b.both('led', m, y, zb, .7, .7, 'B', { uv: LU.clock, lit: 1 }, .18); hang(e, m, zb, y + .4, top, .5); } else { const m = md(zb), wd = Math.min(1.8, wAt(p, zb) - 1.2), Y = Math.min(y, top - .62); led(b, m, Y, zb, wd, p.main ? (p.island && (i >> 1) % 2 ? 1 : 0) : 1 + e.plats.filter(x => !x.main).indexOf(p) % 3); hang(e, m, zb, Y + wd * .28, top, wd); } }
      if ((q || !i) && fit(ze) && wAt(p, ze) > 2.6) { const m = md(ze), w = Math.min(1.7, wAt(p, ze) - 1.4); signBox(b, m, y - .1, ze, w, w * .226, 'B', U.exit, { back: U.exit, lit: .8 }); hang(e, m, ze, y + .1, top, w); }
      if (q && fit(zv)) { const v = p.snapL && p.snapR ? [-1, 1] : [f]; v.forEach((s, j) => { if (wAt(p, zv) <= (j ? 5 : 2)) return; const d = s < 0 ? p.L(zv) + 1.1 : p.R(zv) - 1.1, z = Z(zv, d); signBox(b, d, y + .1, z, .56, .5, 'B', via(s, z), { back: via(s, z), lit: .8 }); hang(e, d, z, y + .35, top, .5); }); }
      if (q) { const m = md(a); b.add('paint', K.cctv, m, top, a + 13 * k, { ry: i % 2 ? Math.PI : 0 }); b.add('paint', K.horn, m, top, a - 6 * k, { ry: i % 2 ? Math.PI : 0 }); }
      const nb = [4, 5.2, 2.8, 6.2, 1.8].map(o => a + o * k).find(x => { const d = p.island ? p.mid(x) : p.line(x) + f * .25; return !poles.some(o => o.a1 - o.a0 < 1.3 && Math.abs((o.a0 + o.a1) / 2 - x) < 1.5 && Math.abs((o.d0 + o.d1) / 2 - d) < .45) && ![-5, -2.5, 0, 2.5, 5].some(o => low(x + o)); }) ?? NaN; if (nb === nb && (!e.ug || p.island) && L > 12 && wAt(p, nb) > 1.8 && !(p.island && p.w < 4.4 && occupied(p, nb, .5))) { const d = p.island ? p.mid(nb) : p.line(nb) + f * .25, yn = Math.min(top - .4, h + 2.75); nameBoard(b, p, d, yn, nb, .86); hang(e, d, nb, yn + .28, top, 2.6, true); }
    }
  }
  // name boards on posts beyond the canopies, square to the driver at both ends
  for (const [a, dir] of [[p.a0 + 5, 'F'], [p.a1 - 5, 'B']] as [number, 'F' | 'B'][]) {
    if (len < 60 || e.ug && Math.abs(p.mid(a)) > 40) continue; const w = Math.min(2.9, Math.min(p.w, wAt(p, a)) - 1.9); if (w < 1.3 || occupied(p, a, 1)) continue; const d = p.island ? p.mid(a) : p.line(a) + f * (w / 2 - .1);
    for (const s of [-1, 1]) b.box('paint', d + s * w * .42, h, a, .08, 2.7, .08, { col: C.steel }); signBox(b, d, h + 2.35, a, w, w * .1465, 'B', U.name, { back: U.name, lit: .8 }); void dir;
  }
  if (!e.ug) for (let a = p.a0 + 20; a < p.a1 - 15; a += 30) { if (cover(e, p, a) || occupied(p, a, 1.8) || wAt(p, a) < 2.2) continue; const d = p.line(a); for (const s of [-1.6, 1.6]) b.box('paint', d, h, a + s, .08, 2.8, .08, { col: C.steel }); nameBoard(b, p, d, h + 2.45, a); p.busy.push({ a0: a - 2, a1: a + 2, d0: d - .1, d1: d + .1 }); }
  // stopping points and door-check monitors for the driver
  for (const side of [p.snapL ? -1 : 0, p.snapR ? 1 : 0]) if (side) for (const [t, uv] of [[51.5, U.stop5], [Math.min(100, p.a1 - 1.5), U.stop10]] as [number, typeof U.stop5][]) {
    if (t > p.a1 - 1 || t < p.a0) continue; const d = side < 0 ? p.L(t) + .55 : p.R(t) - .55; if (Math.abs((side < 0 ? p.L(t) : p.R(t)) * 1) > 2.5 && q < 2) continue;
    b.box('paint', d, h, t + .075, .07, 2.75, .07, { col: C.steel }); signBox(b, d, h + 2.45, t, .46, .49, 'B', uv, { lit: .9, t: .05 }); if (uv === U.stop5 || p.a1 > 95) { b.box('paint', d, h + 1.62, t, .5, .36, .3, { col: C.dark }); b.panel('paint', d, h + 1.8, t - .155, .44, .29, 'B', { col: rgb(0x4d6f7d), lit: 1 }); }
  }
  // passengers stop at a barrier at each end; relay cabinets stand behind it
  if (!e.ug) for (const s of [-1, 1]) {
    const a = s < 0 ? p.a0 + 1.4 : p.a1 - 1.4, l = p.L(a) + (p.snapL ? .95 : .15), R = p.R(a) - (p.snapR ? .95 : .15), w = R - l, m = (l + R) / 2; if (w < .8 || e.shell && a > e.shell[0] && a < e.shell[1]) continue;
    const n = Math.max(1, Math.round(w / 1.4)); for (let i = 0; i <= n; i++) b.box('paint', l + (w * i) / n, h, a, .06, 1.1, .06, { col: C.steel }); for (const y of [.14, 1.08]) b.beam('paint', [l, h + y, a], [R, h + y, a], .05, .05, { col: C.steel });
    b.panel('mesh', m, h + .6, a, w, .92, 'B', { col: C.steel, uv: [0, 0, w, 1] }); b.box('paint', m, h, a, .06, 1.95, .06, { col: C.steel }); signBox(b, m, h + 1.72, a, .46, .49, 'B', U.nocross, { back: U.nocross, lit: .5, t: .04 });
  }
  if (!e.ug && q && !p.island) { const a = p.f * (idx % 2 ? 1 : -1) > 0 ? p.a1 - 8 : p.a0 + 8, d = p.line(a); if (!occupied(p, a, 1.6)) { for (const z of [-.62, .62]) { b.box('paint', d, h, a + z, .5, 1.45, 1.1, { col: rgb(0x9ea5a4) }); b.box('paint', d, h + 1.45, a + z, .6, .06, 1.2, { col: rgb(0x7f8685) }); b.box('paint', d + f * .256, h + .12, a + z, .01, 1.2, .02, { col: C.dark }); } p.busy.push({ a0: a - 1.3, a1: a + 1.3, d0: d - .3, d1: d + .3 }); } }
  fence(e, p); void dark;
}
function fence(e: Env, p: Plat) {
  const { b, q, cfg } = e, kind = cfg.fence ?? 'mesh', h = p.h, col = kind === 'wall' ? C.grey : cfg.accent;
  for (const [open, at, s] of [[p.openL, p.L, -1], [p.openR, p.R, 1]] as [boolean, (a: number) => number, number][]) {
    if (!open || e.ug) continue; const st = q < 1 ? 6 : 3;
    for (let a = p.a0; a < p.a1 - .1; a += st) {
      const z = Math.min(p.a1, a + st), m = (a + z) / 2, d0 = at(a) - s * .12, d1 = at(z) - s * .12; const near = e.solid.find(o => !o.over && m > o.a0 - .5 && m < o.a1 + .5 && d0 > o.d0 - 3.4 && d0 < o.d1 + 3.4);
      if (near) { // paving carried on to the building wall
        const x0 = at(a), x1 = at(z), w = s > 0 ? near.d0 : near.d1, g = s * (w - x0); if (g > .1 && s * (w - x1) > .1 && !e.tr(m).some(t => s * (t - x0) > -1 && s * (t - w) < 1.7)) {
          const u = 1 / 2.4, A: [number, number, number] = [x0, h - .004, a], B: [number, number, number] = [x1, h - .004, z], D: [number, number, number] = [w, h - .004, a], E: [number, number, number] = [w, h - .004, z], pv = { col: cfg.pave ?? ([.78, .76, .72] as RGB), uv: [0, a * u, g * u, z * u] as [number, number, number, number] };
          if (s > 0) b.quad('pave', A, D, E, B, pv); else b.quad('pave', D, A, B, E, { ...pv, uv: [-g * u, a * u, 0, z * u] });
          const cap = (y: number, dir: number) => { const l = Math.min(at(y), w), r = Math.max(at(y), w), o = { col: C.grey, uv: [0, 0, g * .25, .3] as [number, number, number, number] }; if (dir < 0) b.quad('conc', [l, -.6, y], [r, -.6, y], [r, h, y], [l, h, y], o); else b.quad('conc', [r, -.6, y], [l, -.6, y], [l, h, y], [r, h, y], o); };
          if (a - st < near.a0 - .5) cap(a, -1); if (z + .01 > near.a1 - 1 || z >= p.a1 - .1) cap(z, 1);
        } continue;
      }
      if (e.shell && m > e.shell[0] && m < e.shell[1]) continue;
      b.box('paint', d0, h, a, .07, 1.95, .07, { col });
      if (kind === 'wall') { b.beam('conc', [d0, h + .5, a], [d1, h + .5, z], .14, 1, { col: C.grey }); b.quad('mesh', [d0, h + 1, a], [d1, h + 1, z], [d1, h + 1.9, z], [d0, h + 1.9, a], { col: C.steel, uv: [0, 0, st, 1] }); }
      else if (kind === 'rail') { for (const y of [.35, .7, 1.1]) b.beam('paint', [d0, h + y, a], [d1, h + y, z], .05, .05, { col }); b.quad('mesh', [d0, h + .05, a], [d1, h + .05, z], [d1, h + 1.1, z], [d0, h + 1.1, a], { col: C.steel, uv: [0, 0, st, 1] }); }
      else { b.quad('mesh', [d0, h + .05, a], [d1, h + .05, z], [d1, h + 1.9, z], [d0, h + 1.9, a], { col, uv: [0, 0, st, 2] }); b.beam('paint', [d0, h + 1.92, a], [d1, h + 1.92, z], .05, .05, { col }); }
    }
  }
}
/** Lamp posts on open stretches; must run before the slabs so their light is baked. */
export function lampPosts(e: Env, p: Plat) {
  if (e.ug) return; const f = p.f, fern = e.cfg.lamp === 'fernando';
  for (let a = p.a0 + 8; a < p.a1 - 4; a += e.q < 1 ? 32 : 24) {
    if (cover(e, p, a) || occupied(p, a, .8) || e.shell && a > e.shell[0] && a < e.shell[1]) continue; const d = p.line(a), y = p.h;
    e.b.addLamp({ d: d + (p.island || fern ? 0 : f), y: y + (fern ? 3.6 : 5.4), a0: a, a1: a, i: fern ? 2.6 : 3.4 }); e.b.add('paint', K[fern ? 'fernando' : p.island ? 'post2' : 'post'], d, y, a, { ry: face(f) });
    if (fern) e.b.add('paint', K.globe, d, y + 3.25, a, { col: [1, .9, .7], lit: 1.9 }); else for (const s of p.island ? [-1, 1] : [f]) e.b.panel('paint', d + s, y + 5.45, a, .22, .54, 'D', { col: [1, .96, .88], lit: 3 });
    p.busy.push({ a0: a - .3, a1: a + .3, d0: d - .3, d1: d + .3 }); shadow(e, d, y, a, .7, .7);
  }
}
/** Waiting passengers: loose groups around entrances, benches and canopies, with empty stretches between them. */
export function crowdSpots(e: Env): Spot[] {
  const { r, b, cfg, q } = e, out: Spot[] = [], n = Math.round((q > 1 ? 32 : q ? 22 : 12) * Math.min(q > 1 ? 1.6 : 1.4, cfg.crowd)), W = e.plats.filter(p => p.a1 - p.a0 > 20).map(p => ({ p, w: (p.main ? 6 : 1) * Math.min(1, (p.a1 - p.a0) / 150) * (Math.abs(p.mid(0)) > 35 ? .3 : 1), A: anchors(p) })), tot = W.reduce((s, x) => s + x.w, 0) || 1;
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
/** Seats: people sitting on benches already placed. */
export function seated(e: Env, max: number): Spot[] { const out: Spot[] = []; for (const x of e.benches) for (const o of [-.62, 0, .62]) if (out.length < max && Math.abs(x.d) < 22 && e.r() < .2) { const c = Math.cos(x.ry), s = Math.sin(x.ry); out.push({ d: x.d + o * c, y: x.y, a: x.a + o * s, ry: x.ry, seat: true, lit: Math.min(1.1, e.b.light(x.d, x.y + 1, x.a, 0, 1) * .85) }); } return out; }
/** Ticket gates and machines on a concourse floor. */
export function gates(b: Builder, d: number, y: number, a: number, n: number, col: RGB) { for (let i = 0; i <= n; i++) b.add('paint', K.gate, d + (i - n / 2) * .95, y, a, {}); b.box('paint', d, y + 2.5, a, n * .95 + .6, .3, .25, { col }); }
export const poly = (b: Builder, m: string, p: P3[], col: RGB, lit?: number) => { for (let i = 1; i + 1 < p.length; i += 2) b.quad(m, p[0], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)], { col, lit }); };
