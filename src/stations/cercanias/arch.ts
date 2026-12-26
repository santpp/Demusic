import { type Builder, type P3, type Prof, type RGB, type UV, latheT, rgb, rng } from './geo';
import { C, signBox } from './kit';
import { U } from './signs';

export interface Bldg {
  a: [number, number]; d: [number, number]; h: number; y0?: number; floors?: number; wall?: string; tint?: RGB; base?: RGB; roof?: 'flat' | 'hip' | 'gable' | 'mono' | 'mansard' | 'vault'; roofCol?: RGB; rise?: number;
  win?: 'grid' | 'arch' | 'band' | 'curtain' | 'none'; trim?: RGB; bay?: number; sign?: boolean; quoin?: boolean; faces?: string; eave?: number; clock?: boolean;
}
type At = (u: number, y: number, o: number) => P3;
const faces = (x: { a: [number, number]; d: [number, number] }): [string, number, At][] => [
  ['R', x.a[1] - x.a[0], (u, y, o) => [x.d[1] + o, y, x.a[0] + u]], ['L', x.a[1] - x.a[0], (u, y, o) => [x.d[0] - o, y, x.a[1] - u]],
  ['F', x.d[1] - x.d[0], (u, y, o) => [x.d[1] - u, y, x.a[1] + o]], ['B', x.d[1] - x.d[0], (u, y, o) => [x.d[0] + u, y, x.a[0] - o]]];
/** Splits a long run into short pieces, so that everything on a wall follows the curve of the track alike. */
const run = (b: Builder, u0: number, u1: number, f: (u: number, v: number) => void) => { const n = Math.max(1, Math.ceil((u1 - u0) / (b.q < 1 ? 7 : 3.5))); for (let i = 0; i < n; i++) f(u0 + ((u1 - u0) * i) / n, u0 + ((u1 - u0) * (i + 1)) / n); };
const Rq = (b: Builder, m: string, at: At, u0: number, y0: number, u1: number, y1: number, o: number, col: RGB, us = 0, lit?: number) => run(b, u0, u1, (u, v) => b.quad(m, at(u, y0, o), at(v, y0, o), at(v, y1, o), at(u, y1, o), { col, lit, uv: us ? [u * us, 1 - y1 * us, v * us, 1 - y0 * us] : undefined }));
/** Window glass: darker towards the sill, picking up the sky above. */
const pane = (b: Builder, at: At, u0: number, y0: number, u1: number, y1: number, o: number, k: number, lit: number) => { const lo: RGB = [.05 * k, .075 * k, .09 * k], hi: RGB = [.17 * k, .27 * k, .34 * k]; b.quad('win', at(u0, y0, o), at(u1, y0, o), at(u1, y1, o), at(u0, y1, o), { cols: [lo, lo, hi, hi], lit }); };
/** Glazing with a lit room behind it: floor and ceiling are heights above the rail. */
const vista = (b: Builder, at: At, u0: number, y0: number, u1: number, y1: number, o: number, floor: number, ceil: number, sh = 0) => { const s = ((ceil - floor) / 10) ** (1 / 2.4) * 1.055 - .055; b.quad('room', at(u0, y0, o), at(u1, y0, o), at(u1, y1, o), at(u0, y1, o), { col: [.5, s, .5], uv: [u0 + sh, y1 - floor, u1 + sh, y0 - floor] }); };
/** Projecting surround with reveals, so that openings read as recessed. */
const surround = (b: Builder, at: At, u0: number, y0: number, u1: number, y1: number, t: number, dep: number, col: RGB, sides = 'LRTB') => {
  const dk: RGB = [col[0] * .62, col[1] * .62, col[2] * .62], q = (p: P3, r: P3, s: P3, v: P3, c: RGB) => b.quad('paint', p, r, s, v, { col: c }), T = sides.includes('T') ? t : 0;
  for (const [k, x, X, i] of [['L', u0 - t, u0, u0], ['R', u1, u1 + t, u1]] as [string, number, number, number][]) { if (!sides.includes(k)) continue; q(at(x, y0, dep), at(X, y0, dep), at(X, y1 + T, dep), at(x, y1 + T, dep), col); if (k === 'L') { q(at(i, y0, dep), at(i, y0, 0), at(i, y1, 0), at(i, y1, dep), dk); q(at(x, y0, 0), at(x, y0, dep), at(x, y1 + T, dep), at(x, y1 + T, 0), dk); } else { q(at(i, y0, 0), at(i, y0, dep), at(i, y1, dep), at(i, y1, 0), dk); q(at(X, y0, dep), at(X, y0, 0), at(X, y1 + T, 0), at(X, y1 + T, dep), dk); } }
  if (T) run(b, u0, u1, (u, v) => { q(at(u, y1, dep), at(v, y1, dep), at(v, y1 + t, dep), at(u, y1 + t, dep), col); q(at(u, y1, 0), at(v, y1, 0), at(v, y1, dep), at(u, y1, dep), dk); });
  if (sides.includes('B')) run(b, u0 - t, u1 + t, (u, v) => { q(at(u, y0 - t, dep + .08), at(v, y0 - t, dep + .08), at(v, y0, dep + .08), at(u, y0, dep + .08), col); q(at(u, y0, dep + .08), at(v, y0, dep + .08), at(v, y0, 0), at(u, y0, 0), col); });
};
export function building(b: Builder, x: Bldg) {
  const y0 = x.y0 ?? -.6, g = Math.max(0, y0), h = x.h, fl = x.floors ?? 1, wall = x.wall ?? 'plaster', tint = x.tint ?? C.cream, trim = x.trim ?? rgb(0xd9d4c6), us = wall === 'brick' ? .5 : wall === 'corr' ? 1 : .33, r = rng(Math.round(x.a[0] * 7 + x.d[0] * 3)), low = b.q < 2, win = x.win ?? 'grid';
  for (const [k, len, at] of faces(x)) {
    if (x.faces && !x.faces.includes(k)) continue; Rq(b, wall, at, 0, y0, len, h, 0, tint, us);
    if (x.base) Rq(b, 'stone', at, 0, y0, len, g + 1, .05, x.base, .33);
    const cor = (y: number, t: number, o: number) => run(b, 0, len, (u, v) => { const U = u ? u : -o, V = v < len ? v : len + o; b.quad('paint', at(U, y, o), at(V, y, o), at(V, y + t, o), at(U, y + t, o), { col: trim }); b.quad('paint', at(U, y + t, o), at(V, y + t, o), at(v, y + t, 0), at(u, y + t, 0), { col: trim }); b.quad('paint', at(u, y, 0), at(v, y, 0), at(V, y, o), at(U, y, o), { col: [trim[0] * .7, trim[1] * .7, trim[2] * .7] }); });
    if (win !== 'none' && win !== 'curtain') { cor(h - .35, .35, .22); for (let f = 1; f < fl; f++) cor(g + ((h - g) * f) / fl - .1, .16, .1); }
    if (x.quoin) for (const e of [0, len - .5]) Rq(b, 'stone', at, e, y0, e + .5, h, .05, trim, .7);
    const fh = (h - g) / fl, sh = k.charCodeAt(0) * 3.7;
    if (win === 'curtain' || win === 'band') {
      for (let f = 0; f < fl; f++) { const lo = g + f * fh + (win === 'band' ? 1.1 : .25), hi = g + (f + 1) * fh - .55, n = Math.max(1, Math.round((len - .8) / (low ? 3 : 1.6))); for (let i = 0; i < n; i++) { const u = .4 + ((len - .8) * i) / n, v = .4 + ((len - .8) * (i + 1)) / n; if (k === 'F' || k === 'B') pane(b, at, u + .03, lo, v - .03, hi, .075, .9, .5); else vista(b, at, u + .03, lo, v - .03, hi, .075, g + f * fh, g + f * fh + Math.min(fh, 4.2), sh + f * 23); if (!low) surround(b, at, u + .035, lo, v - .035, hi, .035, .14, C.steel, 'LR'); } Rq(b, 'paint', at, .4, lo - .1, len - .4, hi + .1, .035, C.dark); if (!low) surround(b, at, .4, lo, len - .4, hi, .12, .2, trim); if (win === 'curtain') { const z = lo + (hi - lo) * .7; Rq(b, 'paint', at, .4, z - .035, len - .4, z + .035, .13, C.steel); } }
    } else if (win !== 'none') {
      const n = Math.max(1, Math.round((len - 1) / (x.bay ?? 3.4))), bw = (len - 1) / n, ww = Math.min(1.35, bw * .45);
      for (let f = 0; f < fl; f++) for (let i = 0; i < n; i++) {
        const u = .5 + bw * (i + .5), door = f === 0 && (n < 3 || i % 3 === 1), lo = g + f * fh + (door ? .02 : .95), hi = Math.min(g + f * fh + 2.55 + (win === 'arch' ? .1 : 0), g + (f + 1) * fh - .5), lit = r() < .55 ? .9 : .15, gc: RGB = door ? rgb(0x33454c) : r() < .3 ? rgb(0x5c7078) : rgb(0x3b4d56), w = ww / 2 + (door ? .12 : 0);
        if (low) Rq(b, 'paint', at, u - w - .16, lo - (door ? 0 : .1), u + w + .16, hi + (win === 'arch' ? 0 : .16), .02, trim); else surround(b, at, u - w, lo, u + w, hi, .16, .15, trim, (win === 'arch' ? 'LR' : 'LRT') + (door ? '' : 'B')); pane(b, at, u - w, lo, u + w, hi, .075, door ? .7 : .8 + r() * .5, lit); Rq(b, 'paint', at, u - .03, lo, u + .03, hi, .11, trim); if (!low) Rq(b, 'paint', at, u - w, lo + (hi - lo) * .68, u + w, lo + (hi - lo) * .68 + .05, .11, trim);
        if (!door && low) b.quad('paint', at(u - w - .2, lo - .1, .16), at(u + w + .2, lo - .1, .16), at(u + w + .2, lo, .02), at(u - w - .2, lo, .02), { col: trim });
        if (win === 'arch') { const ns = low ? 4 : 8, arcq = (R: number, o: number, m: string, c: RGB, l?: number) => { for (let s = 0; s < ns; s++) { const t0 = (s / ns) * Math.PI, t1 = ((s + 1) / ns) * Math.PI, e = (t: number): P3 => at(u - Math.cos(t) * -R, hi + Math.sin(t) * R, o); b.quad(m, at(u, hi, o), e(t0), e(t1), e(t1), { col: c, lit: l }); } }; if (low) arcq(w + .16, .02, 'paint', trim); else for (let s = 0; s < ns; s++) { const e = (k: number, R: number, o: number): P3 => at(u + Math.cos(k * Math.PI / ns) * R, hi + Math.sin(k * Math.PI / ns) * R, o); b.quad('paint', e(s, w, .15), e(s, w + .16, .15), e(s + 1, w + .16, .15), e(s + 1, w, .15), { col: trim }); b.quad('paint', e(s, w, 0), e(s, w, .15), e(s + 1, w, .15), e(s + 1, w, 0), { col: [trim[0] * .6, trim[1] * .6, trim[2] * .6] }); } arcq(w, .075, 'win', [.17, .27, .34], lit); if (!low) Rq(b, 'paint', at, u - .03, hi, u + .03, hi + w, .11, trim); }
      }
    }
  }
  const [a0, a1] = x.a, [d0, d1] = x.d, e = x.eave ?? .45, rc = x.roofCol ?? rgb(0xa5583a), rise = x.rise ?? Math.min(3.2, Math.min(a1 - a0, d1 - d0) * .24), A0 = a0 - e, A1 = a1 + e, D0 = d0 - e, D1 = d1 + e, rf = x.roof ?? 'flat', along = a1 - a0 >= d1 - d0;
  if (rf === 'flat') { const p = .55; b.quad('conc', [d0, h, a0], [d1, h, a0], [d1, h, a1], [d0, h, a1], { col: rgb(0x9a978f), uv: [0, 0, 6, 6] }); for (const [k, len, at] of faces(x)) { if (x.faces && !x.faces.includes(k)) continue; Rq(b, 'paint', at, 0, h, len, h + p, .02, trim); run(b, 0, len, (u, v) => { b.quad('paint', at(u, h + p, .02), at(v, h + p, .02), at(v, h + p, -.25), at(u, h + p, -.25), { col: trim }); b.quad('paint', at(v, h, -.25), at(u, h, -.25), at(u, h + p, -.25), at(v, h + p, -.25), { col: trim }); }); } }
  else {
    const S = 1 / 1.6, m = x.wall === 'corr' || rf === 'mono' || rf === 'vault' ? 'corr' : 'roof', T = h + rise, fan = (p: P3[]) => { const w = Math.hypot(p[1][0] - p[0][0], p[1][2] - p[0][2]), l = Math.hypot(rise, Math.min(D1 - D0, A1 - A0) / 2); if (p.length === 4) b.quad(m, p[0], p[1], p[2], p[3], { col: rc, uv: [0, 0, w * S, l * S] }); else b.quad(m, p[0], p[1], p[2], p[2], { col: rc, uv: [0, 0, w * S, l * S] }); };
    if (rf === 'mono') { fan([[D0, h, A0], [D1, T, A0], [D1, T, A1], [D0, h, A1]]); b.quad('paint', [D0, h - .15, A1], [D1, T - .15, A1], [D1, T - .15, A0], [D0, h - .15, A0], { col: trim }); }
    else if (rf === 'vault') { const n = 10, q: Prof = Array.from({ length: n + 1 }, (_, i) => { const t = Math.PI * (i / n); return [(D0 + D1) / 2 - Math.cos(t) * (D1 - D0) / 2, h + Math.sin(t) * rise]; }); b.sweep('corr', q, A0, A1, { col: rc, vs: 1, smooth: true, step: 12 }); for (const z of [A0, A1]) for (let i = 0; i < n; i++) { const [u, y] = q[i], [v, Y] = q[i + 1], uv: UV = [u * .625, 0, v * .625, .8]; if (z === A0) b.quad('corr', [u, h, z], [v, h, z], [v, Y, z], [u, y, z], { col: rc, uv }); else b.quad('corr', [v, h, z], [u, h, z], [u, y, z], [v, Y, z], { col: rc, uv }); } }
    else {
      const ins = rf === 'hip' ? Math.min((D1 - D0) / 2, (A1 - A0) / 2) : rf === 'mansard' ? 1.3 : 0;
      if (rf === 'mansard') { const i = ins; fan([[D0, h, A0], [D1, h, A0], [D1 - i, T, A0 + i], [D0 + i, T, A0 + i]]); fan([[D1, h, A1], [D0, h, A1], [D0 + i, T, A1 - i], [D1 - i, T, A1 - i]]); fan([[D1, h, A0], [D1, h, A1], [D1 - i, T, A1 - i], [D1 - i, T, A0 + i]]); fan([[D0, h, A1], [D0, h, A0], [D0 + i, T, A0 + i], [D0 + i, T, A1 - i]]); b.quad('paint', [D0 + i, T, A0 + i], [D1 - i, T, A0 + i], [D1 - i, T, A1 - i], [D0 + i, T, A1 - i], { col: rc }); }
      else if (along) { const D = (D0 + D1) / 2, r0: P3 = [D, T, A0 + ins], r1: P3 = [D, T, A1 - ins]; fan([[D1, h, A0], [D1, h, A1], r1, r0]); fan([[D0, h, A1], [D0, h, A0], r0, r1]); if (ins) { fan([[D0, h, A0], [D1, h, A0], r0]); fan([[D1, h, A1], [D0, h, A1], r1]); } else { b.quad(wall, [d0, h, a0], [d1, h, a0], [D, T - .1, a0], [D, T - .1, a0], { col: tint, uv: [0, 0, 3, .8] }); b.quad(wall, [d1, h, a1], [d0, h, a1], [D, T - .1, a1], [D, T - .1, a1], { col: tint, uv: [0, 0, 3, .8] }); } }
      else { const A = (A0 + A1) / 2, r0: P3 = [D0 + ins, T, A], r1: P3 = [D1 - ins, T, A]; fan([[D0, h, A0], [D1, h, A0], r1, r0]); fan([[D1, h, A1], [D0, h, A1], r0, r1]); if (ins) { fan([[D1, h, A0], [D1, h, A1], r1]); fan([[D0, h, A1], [D0, h, A0], r0]); } else { b.quad(wall, [d1, h, a0], [d1, h, a1], [d1, T - .1, A], [d1, T - .1, A], { col: tint, uv: [0, 0, 3, .8] }); b.quad(wall, [d0, h, a1], [d0, h, a0], [d0, T - .1, A], [d0, T - .1, A], { col: tint, uv: [0, 0, 3, .8] }); } }
      b.quad('paint', [D0, h - .02, A1], [D1, h - .02, A1], [D1, h - .02, A0], [D0, h - .02, A0], { col: [trim[0] * .7, trim[1] * .7, trim[2] * .7] });
    }
  }
  if (x.sign) { const right = x.d[0] + x.d[1] > 0, d = right ? x.d[0] - .16 : x.d[1] + .16, m = (a0 + a1) / 2, w = Math.min(6.4, (a1 - a0) * .7); signBox(b, d + (right ? -.12 : .12), Math.min(h - .25, g + 3.35), m, w, w * .265, right ? 'L' : 'R', U.facade, { lit: .9 }); }
}

/** Ceiling height helper for a polyline given left to right. */
const yAt = (c: [number, number][], d: number) => { if (d <= c[0][0]) return c[0][1]; for (let i = 0; i + 1 < c.length; i++) if (d <= c[i + 1][0]) return c[i][1] + ((c[i + 1][1] - c[i][1]) * (d - c[i][0])) / (c[i + 1][0] - c[i][0] || 1); return c[c.length - 1][1]; };
export interface Band { y0: number; y1: number; m: string; col: RGB; vs?: number; lit?: number }
export interface Hall {
  a0: number; a1: number; wl(a: number): number; wr(a: number): number; bands: Band[]; bandsR?: Band[];
  /** Ceiling profile, left to right; t is 0..1 across the hall. */
  ceil: [t: number, y: number][]; ceilMat: string; ceilCol: RGB; ceilVs?: number; smooth?: boolean; portal?: [boolean, boolean]; portalCol?: RGB; portalMat?: string; tracks(a: number): number[]; openLeft?: boolean; openRight?: boolean;
}
export function hall(b: Builder, h: Hall) {
  const W = (a: number, t: number) => h.wl(a) + (h.wr(a) - h.wl(a)) * t, was = b.indoor; b.indoor = true;
  const fine: [number, number][] = []; for (let i = 0; i + 1 < h.ceil.length; i++) { const n = b.q < 1 ? 2 : Math.max(1, Math.round(((h.ceil[i + 1][0] - h.ceil[i][0]) * (h.wr(0) - h.wl(0))) / 1.6)); for (let k = 0; k < n; k++) { const f = k / n; fine.push([h.ceil[i][0] + (h.ceil[i + 1][0] - h.ceil[i][0]) * f, h.ceil[i][1] + (h.ceil[i + 1][1] - h.ceil[i][1]) * f]); } } fine.push(h.ceil[h.ceil.length - 1]);
  if (h.ceilMat) b.sweep(h.ceilMat, a => [...fine].reverse().map(c => [W(a, c[0]), c[1]]), h.a0, h.a1, { col: h.ceilCol, vs: h.ceilVs ?? .4, smooth: h.smooth });
  for (const [bs, R] of [[h.bands, false], [h.bandsR ?? h.bands, true]] as [Band[], boolean][]) { if (R ? h.openRight : h.openLeft) continue; for (const q of bs) b.sweep(q.m, a => { const d = R ? h.wr(a) : h.wl(a), s = Math.max(1, Math.round((q.y1 - q.y0) / 1.3)), P: Prof = Array.from({ length: s + 1 }, (_, i) => { const y = q.y1 + ((q.y0 - q.y1) * i) / s; return [d, y]; }); return R ? P.reverse() : P; }, h.a0, h.a1, { wall: true, col: q.col, vs: q.vs ?? .4, lit: q.lit }); }
  b.sweep('conc', a => [[W(a, 0), -.5], [W(a, 1), -.5]], h.a0, h.a1, { col: [.46, .43, .39], step: 20 });
  const pc = h.portalCol ?? rgb(0x8d8a83);
  for (const e of [0, 1]) {
    if (h.portal && !h.portal[e]) continue; const a = e ? h.a1 : h.a0, L = h.wl(a), Rr = h.wr(a), T = h.tracks(a).filter(t => t > L + .5 && t < Rr - .5), cl: number[][] = []; for (const t of T) { const c = cl[cl.length - 1]; if (c && t - c[c.length - 1] < 6.6) c.push(t); else cl.push([t]); }
    let op = cl.map(c => { const m = (c[0] + c[c.length - 1]) / 2; return { x0: Math.max(L, Math.min(c[0] - 2.9, m - 5)), x1: Math.min(Rr, Math.max(c[c.length - 1] + 2.9, m + 5)), me: false }; }); cl.forEach((c, i) => { if (c.some(t => Math.abs(t) < .3)) op[i] = { x0: Math.max(L, c[0] - 2.6), x1: Math.min(Rr, c[c.length - 1] + 2.6), me: true }; });
    for (let i = 0; i + 1 < op.length; i++) if (op[i].x1 > op[i + 1].x0) { const m = (op[i].x1 + op[i + 1].x0) / 2; if (op[i].me) op[i + 1].x0 = op[i].x1; else if (op[i + 1].me) op[i].x1 = op[i + 1].x0; else op[i].x1 = op[i + 1].x0 = m; } op = op.filter(o => o.x1 - o.x0 > 1);
    const cy = (d: number) => yAt(h.ceil.map(c => [W(a, c[0]), c[1]] as [number, number]), d) + .05;
    // both faces are drawn: one is seen from the platforms, the other on the way in
    const m = h.portalMat ?? 'conc', strip = (u: number, v: number, l0: number, l1: number) => { const t0 = cy(u), t1 = cy(v); if (l0 >= t0 && l1 >= t1) return; const y0 = Math.min(l0, t0), y1 = Math.min(l1, t1), z = a + (e ? -.02 : .02), F = (z: number) => b.quad(m, [u, y0, z], [v, y1, z], [v, t1, z], [u, t0, z], { col: pc, uv: [u * .25, 1 - t0 * .25, v * .25, 1 - y0 * .25] }), R = (z: number) => b.quad(m, [v, y1, z], [u, y0, z], [u, t0, z], [v, t1, z], { col: pc, uv: [-v * .25, 1 - t1 * .25, -u * .25, 1 - y0 * .25] }); if (e) { F(z); R(a); } else { R(z); F(a); } };
    const q = (x0: number, x1: number, lo: number) => { const n = Math.max(1, Math.ceil((x1 - x0) / 1.6)); for (let i = 0; i < n; i++) strip(x0 + ((x1 - x0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n, lo, lo); };
    // opening for the player's line: just inside the lined bore that starts behind it
    const bore = (l: number, r: number) => { const c = (l + r) / 2, w = (r - l) / 2, s0 = Math.min(5.7, Math.max(2.2, 5.7 - w * .42)), n = b.q < 1 ? 12 : 24, f = (x: number) => s0 + (6.6 - s0) * Math.max(0, 1 - ((x - c) / w) ** 2) ** (w > 6.5 ? .23 : .4), X = Array.from({ length: n + 1 }, (_, i) => c - w * Math.cos(Math.PI * i / n)); for (let i = 0; i < n; i++) strip(X[i], X[i + 1], f(X[i]), f(X[i + 1])); };
    let x = L; for (const o of op) { if (o.x0 > x) q(x, o.x0, -.5); if (o.me) bore(o.x0, o.x1); else q(o.x0, o.x1, 6); x = Math.max(x, o.x1); } if (x < Rr) q(x, Rr, -.5);
    const s = e ? 1 : -1; for (const o of op) if (!o.me) { // short dark tunnel for tracks the engine does not enclose
      for (let i = 0; i < 4; i++) { const f = (z: number) => [.5, .24, .1, .04, .01][z], p = a + s * i * 7, r = a + s * (i + 1) * 7, c = (k: number): RGB => [f(k) * .5, f(k) * .48, f(k) * .45], Q = (A: P3, B: P3, D: P3, E: P3, k0: number, k1: number) => b.quad('paint', A, B, D, E, { cols: [c(k0), c(k1), c(k1), c(k0)], lit: 1 }); const l = o.x0, g = o.x1; if (s > 0) { Q([l, -.5, p], [l, -.5, r], [l, 6, r], [l, 6, p], i, i + 1); Q([g, 6, p], [g, 6, r], [g, -.5, r], [g, -.5, p], i, i + 1); Q([l, 6, p], [l, 6, r], [g, 6, r], [g, 6, p], i, i + 1); } else { Q([l, 6, p], [l, 6, r], [l, -.5, r], [l, -.5, p], i, i + 1); Q([g, -.5, p], [g, -.5, r], [g, 6, r], [g, 6, p], i, i + 1); Q([g, 6, p], [g, 6, r], [l, 6, r], [l, 6, p], i, i + 1); } }
      const z = a + s * 27.9; b.panel('paint', (o.x0 + o.x1) / 2, 2.7, z, o.x1 - o.x0, 6.6, s > 0 ? 'B' : 'F', { col: [0, 0, 0], lit: 0 });
    }
  }
  b.indoor = was;
}
/** Continuous light line with its baked glow. */
export function lightLine(b: Builder, d: (a: number) => number, y: number, a0: number, a1: number, w: number, i: number, dash: [number, number] | null, body = true) {
  const m = (a0 + a1) / 2; b.addLamp({ d: d(m), y: y - .1, a0, a1, i }); if (!body) return;
  if (!dash) b.sweep('paint', a => [[d(a) + w / 2, y], [d(a) - w / 2, y]], a0, a1, { col: [1, 1, .97], lit: 2.6, step: 10 }); else for (let a = a0 + dash[1] / 2; a < a1 - dash[0]; a += dash[0] + dash[1]) b.panel('paint', d(a + dash[0] / 2), y, a + dash[0] / 2, w, dash[0], 'D', { col: [1, 1, .97], lit: 2.6 });
}
export const column = (b: Builder, d: number, y: number, a: number, r: number, h: number, col: RGB, m = 'conc', seg = 14) => b.add(m, colT(seg), d, y, a, { sc: [r, h, r], col });
const cols = new Map<number, ReturnType<typeof latheT>>(); const colT = (s: number) => { let t = cols.get(s); if (!t) cols.set(s, (t = latheT([[1, 0], [1, .34], [1, .67], [1, 1]], s))); return t; };
