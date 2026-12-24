import { type Builder, type P3, type Prof, type RGB, latheT, rgb, rng } from './geo';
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
const Rq = (b: Builder, m: string, at: At, u0: number, y0: number, u1: number, y1: number, o: number, col: RGB, us = 0, lit?: number) => b.quad(m, at(u0, y0, o), at(u1, y0, o), at(u1, y1, o), at(u0, y1, o), { col, lit, uv: us ? [u0 * us, 1 - y1 * us, u1 * us, 1 - y0 * us] : undefined });
export function building(b: Builder, x: Bldg) {
  const y0 = x.y0 ?? -.6, g = Math.max(0, y0), h = x.h, fl = x.floors ?? 1, wall = x.wall ?? 'plaster', tint = x.tint ?? C.cream, trim = x.trim ?? rgb(0xd9d4c6), us = wall === 'brick' ? .5 : wall === 'corr' ? 1 : .33, r = rng(Math.round(x.a[0] * 7 + x.d[0] * 3)), low = b.q < 1, win = x.win ?? 'grid';
  for (const [k, len, at] of faces(x)) {
    if (x.faces && !x.faces.includes(k)) continue; const n0 = Math.max(1, Math.ceil(len / 14)); for (let i = 0; i < n0; i++) Rq(b, wall, at, (len * i) / n0, y0, (len * (i + 1)) / n0, h, 0, tint, us);
    if (x.base) Rq(b, 'stone', at, 0, y0, len, g + 1, .05, x.base, .33);
    const cor = (y: number, t: number, o: number) => { b.quad('paint', at(-o, y, o), at(len + o, y, o), at(len + o, y + t, o), at(-o, y + t, o), { col: trim }); b.quad('paint', at(-o, y + t, o), at(len + o, y + t, o), at(len, y + t, 0), at(0, y + t, 0), { col: trim }); b.quad('paint', at(0, y, 0), at(len, y, 0), at(len + o, y, o), at(-o, y, o), { col: [trim[0] * .7, trim[1] * .7, trim[2] * .7] }); };
    if (win !== 'none' && win !== 'curtain') { cor(h - .35, .35, .22); for (let f = 1; f < fl; f++) cor(g + ((h - g) * f) / fl - .1, .16, .1); }
    if (x.quoin) for (const e of [0, len - .5]) Rq(b, 'stone', at, e, y0, e + .5, h, .05, trim, .7);
    const fh = (h - g) / fl;
    if (win === 'curtain' || win === 'band') {
      for (let f = 0; f < fl; f++) { const lo = g + f * fh + (win === 'band' ? 1.1 : .25), hi = g + (f + 1) * fh - .55, n = Math.max(1, Math.round((len - .8) / (low ? 3 : 1.6))); for (let i = 0; i < n; i++) { const u = .4 + ((len - .8) * i) / n, v = .4 + ((len - .8) * (i + 1)) / n; Rq(b, 'metal', at, u + .05, lo, v - .05, hi, .03, r() < .4 ? rgb(0x38505c) : rgb(0x4a6673), 0, .35 + r() * .9); } Rq(b, 'paint', at, .4, lo - .1, len - .4, hi + .1, .015, C.dark); if (win === 'curtain') Rq(b, 'paint', at, .4, (lo + hi) / 2 - .03, len - .4, (lo + hi) / 2 + .03, .05, C.dark); }
    } else if (win !== 'none') {
      const n = Math.max(1, Math.round((len - 1) / (x.bay ?? 3.4))), bw = (len - 1) / n, ww = Math.min(1.35, bw * .45);
      for (let f = 0; f < fl; f++) for (let i = 0; i < n; i++) {
        const u = .5 + bw * (i + .5), door = f === 0 && (n < 3 || i % 3 === 1), lo = g + f * fh + (door ? .02 : .95), hi = Math.min(g + f * fh + 2.55 + (win === 'arch' ? .1 : 0), g + (f + 1) * fh - .5), lit = r() < .55 ? .9 : .15, gc: RGB = door ? rgb(0x33454c) : r() < .3 ? rgb(0x5c7078) : rgb(0x3b4d56), w = ww / 2 + (door ? .12 : 0);
        Rq(b, 'paint', at, u - w - .16, lo - (door ? 0 : .1), u + w + .16, hi + (win === 'arch' ? 0 : .16), .02, trim); Rq(b, 'metal', at, u - w, lo, u + w, hi, .035, gc, 0, lit); Rq(b, 'paint', at, u - .03, lo, u + .03, hi, .05, trim); if (!low) Rq(b, 'paint', at, u - w, lo + (hi - lo) * .68, u + w, lo + (hi - lo) * .68 + .05, .05, trim);
        if (!door) b.quad('paint', at(u - w - .2, lo - .1, .16), at(u + w + .2, lo - .1, .16), at(u + w + .2, lo, .02), at(u - w - .2, lo, .02), { col: trim });
        if (win === 'arch') { const ns = low ? 4 : 8, arcq = (R: number, o: number, m: string, c: RGB, l?: number) => { for (let s = 0; s < ns; s++) { const t0 = (s / ns) * Math.PI, t1 = ((s + 1) / ns) * Math.PI, e = (t: number): P3 => at(u - Math.cos(t) * -R, hi + Math.sin(t) * R, o); b.quad(m, at(u, hi, o), e(t0), e(t1), e(t1), { col: c, lit: l }); } }; arcq(w + .16, .02, 'paint', trim); arcq(w, .035, 'metal', gc, lit); }
      }
    }
  }
  const [a0, a1] = x.a, [d0, d1] = x.d, e = x.eave ?? .45, rc = x.roofCol ?? rgb(0xa5583a), rise = x.rise ?? Math.min(3.2, Math.min(a1 - a0, d1 - d0) * .24), A0 = a0 - e, A1 = a1 + e, D0 = d0 - e, D1 = d1 + e, rf = x.roof ?? 'flat', along = a1 - a0 >= d1 - d0;
  if (rf === 'flat') { const p = .55; b.quad('conc', [d0, h, a0], [d1, h, a0], [d1, h, a1], [d0, h, a1], { col: rgb(0x9a978f), uv: [0, 0, 6, 6] }); for (const [k, len, at] of faces(x)) { if (x.faces && !x.faces.includes(k)) continue; Rq(b, 'paint', at, 0, h, len, h + p, .02, trim); b.quad('paint', at(0, h + p, .02), at(len, h + p, .02), at(len, h + p, -.25), at(0, h + p, -.25), { col: trim }); b.quad('paint', at(len, h, -.25), at(0, h, -.25), at(0, h + p, -.25), at(len, h + p, -.25), { col: trim }); } }
  else {
    const S = 1 / 1.6, m = x.wall === 'corr' || rf === 'mono' || rf === 'vault' ? 'corr' : 'roof', T = h + rise, fan = (p: P3[]) => { const w = Math.hypot(p[1][0] - p[0][0], p[1][2] - p[0][2]), l = Math.hypot(rise, Math.min(D1 - D0, A1 - A0) / 2); if (p.length === 4) b.quad(m, p[0], p[1], p[2], p[3], { col: rc, uv: [0, 0, w * S, l * S] }); else b.quad(m, p[0], p[1], p[2], p[2], { col: rc, uv: [0, 0, w * S, l * S] }); };
    if (rf === 'mono') { fan([[D0, h, A0], [D1, T, A0], [D1, T, A1], [D0, h, A1]]); b.quad('paint', [D0, h - .15, A1], [D1, T - .15, A1], [D1, T - .15, A0], [D0, h - .15, A0], { col: trim }); }
    else if (rf === 'vault') { const n = 10, q: Prof = Array.from({ length: n + 1 }, (_, i) => { const t = Math.PI * (i / n); return [(D0 + D1) / 2 - Math.cos(t) * (D1 - D0) / 2, h + Math.sin(t) * rise]; }); b.sweep('corr', q, A0, A1, { col: rc, vs: 1, smooth: true, step: 12 }); for (const z of [A0, A1]) for (let i = 0; i < n; i++) { const u: P3 = [q[i][0], q[i][1], z], v: P3 = [q[i + 1][0], q[i + 1][1], z], c: P3 = [(D0 + D1) / 2, h, z]; if (z === A0) b.quad('metal', c, v, u, u, { col: rgb(0x5c7078), lit: .5 }); else b.quad('metal', c, u, v, v, { col: rgb(0x5c7078), lit: .5 }); } }
    else {
      const ins = rf === 'hip' ? Math.min((D1 - D0) / 2, (A1 - A0) / 2) : rf === 'mansard' ? 1.3 : 0;
      if (rf === 'mansard') { const i = ins; fan([[D0, h, A0], [D1, h, A0], [D1 - i, T, A0 + i], [D0 + i, T, A0 + i]]); fan([[D1, h, A1], [D0, h, A1], [D0 + i, T, A1 - i], [D1 - i, T, A1 - i]]); fan([[D1, h, A0], [D1, h, A1], [D1 - i, T, A1 - i], [D1 - i, T, A0 + i]]); fan([[D0, h, A1], [D0, h, A0], [D0 + i, T, A0 + i], [D0 + i, T, A1 - i]]); b.quad('paint', [D0 + i, T, A0 + i], [D1 - i, T, A0 + i], [D1 - i, T, A1 - i], [D0 + i, T, A1 - i], { col: rc }); }
      else if (along) { const D = (D0 + D1) / 2, r0: P3 = [D, T, A0 + ins], r1: P3 = [D, T, A1 - ins]; fan([[D1, h, A0], [D1, h, A1], r1, r0]); fan([[D0, h, A1], [D0, h, A0], r0, r1]); if (ins) { fan([[D0, h, A0], [D1, h, A0], r0]); fan([[D1, h, A1], [D0, h, A1], r1]); } else { b.quad(wall, [d0, h, a0], [d1, h, a0], [D, T - .1, a0], [D, T - .1, a0], { col: tint, uv: [0, 0, 3, .8] }); b.quad(wall, [d1, h, a1], [d0, h, a1], [D, T - .1, a1], [D, T - .1, a1], { col: tint, uv: [0, 0, 3, .8] }); } }
      else { const A = (A0 + A1) / 2, r0: P3 = [D0 + ins, T, A], r1: P3 = [D1 - ins, T, A]; fan([[D0, h, A0], [D1, h, A0], r1, r0]); fan([[D1, h, A1], [D0, h, A1], r0, r1]); if (ins) { fan([[D1, h, A0], [D1, h, A1], r1]); fan([[D0, h, A1], [D0, h, A0], r0]); } else { b.quad(wall, [d1, h, a0], [d1, h, a1], [d1, T - .1, A], [d1, T - .1, A], { col: tint, uv: [0, 0, 3, .8] }); b.quad(wall, [d0, h, a1], [d0, h, a0], [d0, T - .1, A], [d0, T - .1, A], { col: tint, uv: [0, 0, 3, .8] }); } }
      b.quad('paint', [D0, h - .02, A1], [D1, h - .02, A1], [D1, h - .02, A0], [D0, h - .02, A0], { col: [trim[0] * .7, trim[1] * .7, trim[2] * .7] });
    }
  }
  if (x.sign) { const right = x.d[0] + x.d[1] > 0, d = right ? x.d[0] - .16 : x.d[1] + .16, m = (a0 + a1) / 2, w = Math.min(6.4, (a1 - a0) * .7); signBox(b, d, Math.min(h - .25, g + 3.35), m, w, w * .265, right ? 'L' : 'R', U.facade, { lit: .9 }); }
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
  for (const [bs, R] of [[h.bands, false], [h.bandsR ?? h.bands, true]] as [Band[], boolean][]) { if (R ? h.openRight : h.openLeft) continue; for (const q of bs) b.sweep(q.m, a => { const d = R ? h.wr(a) : h.wl(a), s = Math.max(1, Math.round((q.y1 - q.y0) / 1.3)), P: Prof = Array.from({ length: s + 1 }, (_, i) => { const y = q.y1 + ((q.y0 - q.y1) * i) / s; return [d, y, -y * (q.vs ?? .4)]; }); return R ? P.reverse() : P; }, h.a0, h.a1, { col: q.col, vs: q.vs ?? .4, lit: q.lit }); }
  b.sweep('paint', a => [[W(a, 0), -.5], [W(a, 1), -.5]], h.a0, h.a1, { col: [.16, .15, .14], step: 20 });
  const pc = h.portalCol ?? rgb(0x8d8a83);
  for (const e of [0, 1]) {
    if (h.portal && !h.portal[e]) continue; const a = e ? h.a1 : h.a0, L = h.wl(a), Rr = h.wr(a), T = h.tracks(a).filter(t => t > L + .5 && t < Rr - .5), cl: number[][] = []; for (const t of T) { const c = cl[cl.length - 1]; if (c && t - c[c.length - 1] < 6.6) c.push(t); else cl.push([t]); }
    let op = cl.map(c => { const m = (c[0] + c[c.length - 1]) / 2; return { x0: Math.max(L, Math.min(c[0] - 2.9, m - 5)), x1: Math.min(Rr, Math.max(c[c.length - 1] + 2.9, m + 5)), me: c.some(t => Math.abs(t) < .3) }; });
    for (let i = 0; i + 1 < op.length; i++) if (op[i].x1 > op[i + 1].x0) { const m = (op[i].x1 + op[i + 1].x0) / 2; if (op[i].me) op[i + 1].x0 = op[i].x1; else if (op[i + 1].me) op[i].x1 = op[i + 1].x0; else op[i].x1 = op[i + 1].x0 = m; } op = op.filter(o => o.x1 - o.x0 > 1);
    const cy = (d: number) => yAt(h.ceil.map(c => [W(a, c[0]), c[1]] as [number, number]), d) + .05, q = (x0: number, x1: number, lo: number) => { const n = Math.max(1, Math.ceil((x1 - x0) / 1.6)); for (let i = 0; i < n; i++) { const u = x0 + ((x1 - x0) * i) / n, v = x0 + ((x1 - x0) * (i + 1)) / n, m = h.portalMat ?? 'conc'; if (e) b.quad(m, [v, lo, a], [u, lo, a], [u, cy(u), a], [v, cy(v), a], { col: pc, uv: [-v * .25, 1 - cy(u) * .25, -u * .25, 1 - lo * .25] }); else b.quad(m, [u, lo, a], [v, lo, a], [v, cy(v), a], [u, cy(u), a], { col: pc, uv: [u * .25, 1 - cy(u) * .25, v * .25, 1 - lo * .25] }); } };
    let x = L; for (const o of op) { if (o.x0 > x) q(x, o.x0, -.5); q(o.x0, o.x1, 6); x = Math.max(x, o.x1); } if (x < Rr) q(x, Rr, -.5);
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
