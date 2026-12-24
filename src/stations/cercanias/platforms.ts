import type { PlatformRect, StationCtx } from '../../types';
import type { Builder, P3, Prof, RGB } from './geo';

/** Distance from a track centre to the platform edge. */
export const EDGE = 1.65;
export interface Hole { a0: number; a1: number; d0: number; d1: number }
export interface Plat {
  a0: number; a1: number; h: number; L(a: number): number; R(a: number): number;
  /** True where a track runs beside that edge. */
  snapL: boolean; snapR: boolean; island: boolean;
  /** Side platforms: direction of the track (-1 left, 1 right). */
  f: -1 | 1; w: number;
  /** Furniture and column line. */
  line(a: number): number; mid(a: number): number;
  openL: boolean; openR: boolean; // free outer edge: needs a fence
  holes: Hole[]; busy: Hole[]; main: boolean; vends?: number;
}
const ST = 5;
/** Tracks beside the platforms. Lines crossing at a steep angle run at another level (C-5 at Méndez Álvaro) and are left out. */
export function cachedTracks(c: StationCtx) { const m = new Map<number, number[]>(), at = (k: number) => { let t = m.get(k); if (!t) m.set(k, (t = c.tracksAt(c.station.s + k / 2))); return t; }, f = new Map<number, number[]>(); return (a: number) => { const k = Math.round(a * 2); let t = f.get(k); if (!t) { const A = at(k - 2), B = at(k + 2); f.set(k, (t = at(k).filter(x => A.some(y => Math.abs(x - y) < .8) || B.some(y => Math.abs(x - y) < .8)))); } return t; }; }
/** Turn mapped rectangles into slabs whose edges follow the real neighbouring tracks, never overlapping one. */
export function layout(rects: PlatformRect[], tr: (a: number) => number[], h: number): Plat[] {
  const out: Plat[] = [], rs = rects.map(r => [...r] as PlatformRect).filter(r => r[1] - r[0] > 6);
  for (const p of rs) for (const q of rs) if (p !== q && Math.min(p[1], q[1]) - Math.max(p[0], q[0]) > 5 && p[3] > q[2] && p[3] < q[3] && p[2] < q[2]) { if (p[3] - q[2] < 1.6) q[2] = p[3]; else p[3] = q[2]; }
  for (const r of rs) {
    interface Row { a: number; seg: [number, number, boolean, boolean][] } const rows: Row[] = [], n = Math.max(1, Math.round((r[1] - r[0]) / ST));
    for (let i = 0; i <= n; i++) {
      const a = r[0] + ((r[1] - r[0]) * i) / n, T = tr(a); let segs: [number, number][] = [[r[2], r[3]]];
      for (const t of T) segs = segs.flatMap(([x, y]) => (t + EDGE <= x || t - EDGE >= y ? [[x, y] as [number, number]] : ([[x, t - EDGE], [t + EDGE, y]] as [number, number][]).filter(s => s[1] - s[0] > 1.3)));
      rows.push({ a, seg: segs.map(([x, y]) => {
        let sl = false, sr = false; const lo = Math.max(...T.filter(t => t <= x - EDGE + .01), -1e9), hi = Math.min(...T.filter(t => t >= y + EDGE - .01), 1e9), blockL = rs.some(q => q !== r && a >= q[0] && a <= q[1] && q[3] <= x + .3 && q[3] > lo), blockR = rs.some(q => q !== r && a >= q[0] && a <= q[1] && q[2] >= y - .3 && q[2] < hi);
        if (x - lo < 4.3 && !blockL) { x = lo + EDGE; sl = true; } if (hi - y < 4.3 && !blockR) { y = hi - EDGE; sr = true; } return [x, y, sl, sr] as [number, number, boolean, boolean];
      }).filter(s => s[1] - s[0] > 1.2) });
    }
    // group rows into continuous runs
    let i = 0;
    while (i < rows.length) {
      const k = rows[i].seg.length; let j = i; while (j + 1 < rows.length && rows[j + 1].seg.length === k && rows[j + 1].seg.every((s, q) => Math.abs(s[0] - rows[j].seg[q][0]) < 1.4 && Math.abs(s[1] - rows[j].seg[q][1]) < 1.4)) j++;
      const run = rows.slice(i, j + 1);
      if (run.length > 1) for (let q = 0; q < k; q++) {
        const A = run.map(x => x.a), sm = (v: number[]) => v.map((x, z) => (z && z < v.length - 1 ? (v[z - 1] + 2 * x + v[z + 1]) / 4 : x)), l = sm(run.map(x => x.seg[q][0])), rr = sm(run.map(x => x.seg[q][1])), maj = (z: 2 | 3) => run.filter(x => x.seg[q][z]).length > run.length / 2;
        const at = (v: number[]) => (a: number) => { const u = Math.min(A.length - 1.0001, Math.max(0, (a - A[0]) / (A[1] - A[0]))), z = Math.floor(u); return v[z] + (v[z + 1] - v[z]) * (u - z); };
        const L0 = at(l), R0 = at(rr), G = EDGE - .04, L = (a: number) => { const x = L0(a), m = (x + R0(a)) / 2; let v = x; for (const z of [-2.5, 0, 2.5]) for (const t of tr(a + z)) if (t < m && t + G - Math.abs(z) * .02 > v) v = t + G - Math.abs(z) * .02; return v; }, R = (a: number) => { const x = R0(a), m = (L0(a) + x) / 2; let v = x; for (const z of [-2.5, 0, 2.5]) for (const t of tr(a + z)) if (t >= m && t - G + Math.abs(z) * .02 < v) v = t - G + Math.abs(z) * .02; return v; }; while (A.length > 3 && R(A[A.length - 1]) - L(A[A.length - 1]) < 1.6) A.pop(); const snapL = maj(2), snapR = maj(3), island = snapL && snapR, f: -1 | 1 = snapL ? -1 : 1, a0 = A[0], a1 = A[A.length - 1], m = (a0 + a1) / 2, mid = (a: number) => (L(a) + R(a)) / 2;
        const other = (side: -1 | 1) => rs.some(o => o !== r && o[0] < m && o[1] > m && (side < 0 ? Math.abs(o[3] - L(m)) < 1 : Math.abs(o[2] - R(m)) < 1));
        out.push({ a0, a1, h, L, R, snapL, snapR, island, f, w: R(m) - L(m), mid, line: island ? mid : f < 0 ? a => Math.min(R(a) - .5, L(a) + 6.5) : a => Math.max(L(a) + .5, R(a) - 6.5), openL: !snapL && !other(-1), openR: !snapR && !other(1), holes: [], busy: [], main: Math.abs(L(m) - EDGE) < .5 || Math.abs(R(m) + EDGE) < .5 });
      }
      i = j + 1;
    }
  }
  return out;
}
export interface SlabStyle { ramp?: boolean; pave: string; tint: RGB; edge?: RGB; wall?: RGB }
export function buildSlab(b: Builder, p: Plat, s: SlabStyle, groundAt: (d: number, a: number) => number) {
  const h = p.h, V = 1 / 2.4, E = 1.25, wall = s.wall ?? [.62, .61, .58], ud = (d: number) => d * V;
  const cuts = [p.a0, ...p.holes.flatMap(q => [q.a0, q.a1]), p.a1].sort((x, y) => x - y);
  for (let i = 0; i + 1 < cuts.length; i++) {
    const a0 = Math.max(p.a0, cuts[i]), a1 = Math.min(p.a1, cuts[i + 1]); if (a1 - a0 < .02) continue; const hole = p.holes.find(q => q.a0 <= a0 + .01 && q.a1 >= a1 - .01);
    const eL = (a: number) => (p.snapL ? p.L(a) + Math.min(E, p.w * .4) : p.L(a)), eR = (a: number) => (p.snapR ? p.R(a) - Math.min(E, p.w * .4) : p.R(a));
    if (p.snapL) b.sweep('edge', a => [[p.L(a) - .04, h, 0], [eL(a), h, 1]], a0, a1, { vs: V, col: s.edge });
    if (p.snapR) b.sweep('edge', a => [[eR(a), h, 1], [p.R(a) + .04, h, 0]], a0, a1, { vs: V, col: s.edge });
    // main surface, split so light and texture interpolate well
    const strips = (x: (a: number) => number, y: (a: number) => number) => { const m = (a0 + a1) / 2, n = Math.max(1, Math.round((y(m) - x(m)) / 2)); b.sweep(s.pave, a => Array.from({ length: n + 1 }, (_, k) => { const d = x(a) + ((y(a) - x(a)) * k) / n; return [d, h, ud(d)]; }), a0, a1, { vs: V, col: s.tint }); };
    if (!hole) strips(eL, eR); else { strips(eL, () => hole.d0); strips(() => hole.d1, eR); }
  }
  // faces towards the tracks: coping, shadow gap, wall
  const base = -.95, side = (R: boolean) => (a: number): Prof => { const d = R ? p.R(a) + .04 : p.L(a) - .04, k = R ? -1 : 1, q: Prof = [[d + k * .16, base, undefined, .5], [d + k * .16, h - .17, undefined, .62], [d, h - .14, undefined, .8], [d, h, undefined, 1.25]]; return R ? q.reverse() : q; };
  if (p.snapL) b.sweep('conc', side(false), p.a0, p.a1, { col: wall, wall: true }); if (p.snapR) b.sweep('conc', side(true), p.a0, p.a1, { col: wall, wall: true });
  // outer faces down to the ground
  for (const R of [false, true]) if (R ? !p.snapR : !p.snapL) b.sweep('conc', a => { const d = R ? p.R(a) : p.L(a), g = Math.min(-.5, groundAt(d + (R ? 1 : -1), a) - .3), q: Prof = [[d, g], [d, h]]; return R ? q.reverse() : q; }, p.a0, p.a1, { col: wall, step: 10, wall: true });
  for (const [a, e] of [[p.a0, -1], [p.a1, 1]]) {
    const l = p.L(a), r = p.R(a), g = Math.min(groundAt(l, a + e), groundAt((l + r) / 2, a + e), groundAt(r, a + e)), lo = Math.min(base, g - .4), vv = (h - lo) * .25; if (e < 0) b.quad('conc', [l, lo, a], [r, lo, a], [r, h, a], [l, h, a], { col: wall, uv: [0, 0, (r - l) * .25, vv] }); else b.quad('conc', [r, lo, a], [l, lo, a], [l, h, a], [r, h, a], { col: wall, uv: [0, 0, (r - l) * .25, vv] });
    if (!s.ramp || r - l < 2.4 || g < -1.9) continue; // staff ramp down to the track
    const n = 5.5, x0 = p.snapL && p.snapR ? l + .5 : p.snapL ? r - 1.9 : l + .1, x1 = p.snapL && p.snapR ? r - .5 : p.snapL ? r - .1 : l + 1.9, y1 = -.5, A = (k: number) => a + e * n * k, Y = (k: number) => h - .02 + (y1 - h) * k;
    for (let k = 0; k < 4; k++) { const u = k / 4, v = (k + 1) / 4, q: P3[] = [[x0, Y(u), A(u)], [x1, Y(u), A(u)], [x1, Y(v), A(v)], [x0, Y(v), A(v)]], uv: [number, number, number, number] = [0, u, (x1 - x0) * .25, v]; if (e > 0) b.quad('conc', q[0], q[1], q[2], q[3], { col: wall, uv }); else b.quad('conc', q[3], q[2], q[1], q[0], { col: wall, uv }); }
    for (const x of [x0, x1]) { const q: P3[] = [[x, lo, a], [x, lo, A(1)], [x, y1, A(1)], [x, h - .02, a]], f = (x === x1) === (e > 0); if (f) b.quad('conc', q[0], q[1], q[2], q[3], { col: wall, uv: [0, 0, 1.3, .3] }); else b.quad('conc', q[1], q[0], q[3], q[2], { col: wall, uv: [0, 0, 1.3, .3] }); }
  }
}
