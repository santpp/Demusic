import type { PlatformRect, StationCtx } from '../../types';
import type { Builder, P3, Prof, RGB } from './geo';

/** Distance from a track centre to the platform edge. */
export const EDGE = 1.65;
/** Extra clearance in curves: the middle of a car hangs inwards and its ends outwards, both by about 36 / R metres. */
export const throwAt = (k: number) => Math.min(.14, 36 * Math.abs(k));
export interface Hole { a0: number; a1: number; d0: number; d1: number; /** The whole width is left out: the station's own file draws a dip down to a boarded crossing, whose surface lies at this height. */ cut?(a: number): number }
/** Height of the surface of a platform, dips at crossings included. */
export const level = (p: Plat, a: number) => p.holes.find(q => q.cut && a >= q.a0 && a <= q.a1)?.cut!(a) ?? p.h;
export interface Plat {
  a0: number; a1: number; h: number; L(a: number): number; R(a: number): number;
  /** True where a track runs beside that edge. */
  snapL: boolean; snapR: boolean; island: boolean;
  /** Side platforms: direction of the track (-1 left, 1 right). */
  f: -1 | 1; w: number;
  /** Edge the paving is laid out from. */
  ref(a: number): number;
  /** Furniture and column line. */
  line(a: number): number; mid(a: number): number;
  openL: boolean; openR: boolean; // free outer edge: needs a fence
  holes: Hole[]; busy: Hole[]; main: boolean; vends?: number; /** Ends (-1 first, 1 last) from which it ramps down to a foot crossing: open, without a barrier. */ ramps?: number[];
}
const ST = 2.5;
/** Tracks beside the platforms. Lines crossing at a steep angle run at another level (C-5 at Méndez Álvaro) and are left out. */
export function cachedTracks(c: StationCtx) { const m = new Map<number, number[]>(), at = (k: number) => { let t = m.get(k); if (!t) m.set(k, (t = c.tracksAt(c.station.s + k / 2))); return t; }, f = new Map<number, number[]>(); return (a: number) => { const k = Math.round(a * 2); let t = f.get(k); if (!t) { const A = at(k - 2), B = at(k + 2); f.set(k, (t = at(k).filter(x => A.some(y => Math.abs(x - y) < .8) || B.some(y => Math.abs(x - y) < .8)))); } return t; }; }
/** Turn mapped rectangles into slabs whose edges follow the real neighbouring tracks, never overlapping one. */
export function layout(rects: PlatformRect[], tr: (a: number) => number[], h: number, bend: (a: number) => number = () => 0, /** Each rectangle is one platform: where a track cuts across it, only the strip that goes on counts. */ one = false): Plat[] {
  const out: Plat[] = [], rs = rects.map(r => [...r] as PlatformRect).filter(r => r[1] - r[0] > 6);
  for (const p of rs) for (const q of rs) if (p !== q && Math.min(p[1], q[1]) - Math.max(p[0], q[0]) > 5 && p[3] > q[2] && p[3] < q[3] && p[2] < q[2]) { if (p[3] - q[2] < 1.6) q[2] = p[3]; else p[3] = q[2]; }
  for (const r of rs) {
    interface Row { a: number; seg: [number, number, boolean, boolean][] } const rows: Row[] = [], n = Math.max(1, Math.round((r[1] - r[0]) / ST));
    for (let i = 0; i <= n; i++) {
      const a = r[0] + ((r[1] - r[0]) * i) / n, T = tr(a); let segs: [number, number][] = [[r[2], r[3]]];
      for (const t of T) segs = segs.flatMap(([x, y]) => (t + EDGE <= x || t - EDGE >= y ? [[x, y] as [number, number]] : ([[x, t - EDGE], [t + EDGE, y]] as [number, number][]).filter(s => s[1] - s[0] > 1.3)));
      if (one && segs.length > 1) { const w = rows[rows.length - 1]?.seg[0], m = w ? (w[0] + w[1]) / 2 : (r[2] + r[3]) / 2; segs = [segs.reduce((x, y) => (Math.abs((y[0] + y[1]) / 2 - m) < Math.abs((x[0] + x[1]) / 2 - m) ? y : x))]; }
      rows.push({ a, seg: segs.map(([x, y]) => {
        let sl = false, sr = false; const lo = Math.max(...T.filter(t => t <= x - EDGE + .01), -1e9), hi = Math.min(...T.filter(t => t >= y + EDGE - .01), 1e9), blockL = rs.some(q => q !== r && a >= q[0] && a <= q[1] && q[3] <= x + .3 && q[3] > lo), blockR = rs.some(q => q !== r && a >= q[0] && a <= q[1] && q[2] >= y - .3 && q[2] < hi);
        const g = EDGE + throwAt(bend(a)); if (x - lo < 4.3 && !blockL) { x = lo + g; sl = true; } if (hi - y < 4.3 && !blockR) { y = hi - g; sr = true; } return [x, y, sl, sr] as [number, number, boolean, boolean];
      }).filter(s => s[1] - s[0] > 1.2) });
    }
    // group rows into continuous runs
    let i = 0;
    while (i < rows.length) {
      const k = rows[i].seg.length; let j = i; while (j + 1 < rows.length && rows[j + 1].seg.length === k && rows[j + 1].seg.every((s, q) => Math.abs(s[0] - rows[j].seg[q][0]) < 1.4 && Math.abs(s[1] - rows[j].seg[q][1]) < 1.4)) j++;
      const part = rows.slice(i, j + 1), last = part[part.length - 1];
      if (part.length > 1) for (let q = 0; q < k; q++) {
        // where the width changes at once, the narrower strip reaches the wider one: no hole between them
        const in_ = (w: Row | undefined, s: Row['seg'][number]) => !!w?.seg.some(x => x[0] < s[0] + .3 && x[1] > s[1] - .3 && x[1] - x[0] > s[1] - s[0] + .5), run = [...(in_(rows[i - 1], part[0].seg[q]) ? [{ a: rows[i - 1].a, seg: part[0].seg }] : []), ...part, ...(in_(rows[j + 1], last.seg[q]) ? [{ a: rows[j + 1].a, seg: last.seg }] : [])];
        const A = run.map(x => x.a), maj = (z: 2 | 3) => run.filter(x => x.seg[q][z]).length > run.length / 2;
        // stretches that follow a track are exact; the rest is eased into them
        const sm = (k: 0 | 1) => { let v = run.map(x => x.seg[q][k]); for (let n = 0; n < 8; n++) v = v.map((x, z) => (run[z].seg[q][k ? 3 : 2] || !z || z === v.length - 1 ? x : (v[z - 1] + 2 * x + v[z + 1]) / 4)); return v; }, l = sm(0), rr = sm(1);
        const at = (v: number[]) => (a: number) => { const u = Math.min(A.length - 1.0001, Math.max(0, (a - A[0]) / (A[1] - A[0]))), z = Math.floor(u), t = u - z, p1 = v[z], p2 = v[z + 1], p0 = z ? v[z - 1] : 2 * p1 - p2, p3 = z + 2 < A.length ? v[z + 2] : 2 * p2 - p1; return p1 + .5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0))); };
        const L0 = at(l), R0 = at(rr), G = EDGE - .04, L = (a: number) => { const x = L0(a), m = (x + R0(a)) / 2; let v = x; for (const t of tr(a)) if (t < m && t + G > v) v = t + G; return v; }, R = (a: number) => { const x = R0(a), m = (L0(a) + x) / 2; let v = x; for (const t of tr(a)) if (t >= m && t - G < v) v = t - G; return v; }; while (A.length > 3 && R(A[A.length - 1]) - L(A[A.length - 1]) < 1.6) A.pop(); const snapL = maj(2), snapR = maj(3), island = snapL && snapR, f: -1 | 1 = snapL ? -1 : 1, a0 = A[0], a1 = A[A.length - 1], m = (a0 + a1) / 2, mid = (a: number) => (L(a) + R(a)) / 2;
        const other = (side: -1 | 1) => rs.some(o => o !== r && o[0] < m && o[1] > m && (side < 0 ? Math.abs(o[3] - L(m)) < 1 : Math.abs(o[2] - R(m)) < 1));
        out.push({ a0, a1, h, L, R, snapL, snapR, island, f, w: R(m) - L(m), mid, ref: snapL || !snapR ? L : R, line: island ? mid : f < 0 ? a => Math.min(R(a) - .5, L(a) + 6.5) : a => Math.max(L(a) + .5, R(a) - 6.5), openL: !snapL && !other(-1), openR: !snapR && !other(1), holes: [], busy: [], main: Math.abs(L(m) - EDGE) < .5 || Math.abs(R(m) + EDGE) < .5 });
      }
      i = j + 1;
    }
  }
  return out;
}
export interface SlabStyle { ramp?: boolean; pave: string; tint: RGB; edge?: RGB; wall?: RGB }
export function buildSlab(b: Builder, p: Plat, s: SlabStyle, groundAt: (d: number, a: number) => number) {
  const h = p.h, V = 1 / 2.4, E = 1.25, wall = s.wall ?? [.62, .61, .58], ud = (d: number, a: number) => (d - p.ref(a)) * V, fine = b.q > 1, N = .035; // N: rounded nosing
  const cuts = [p.a0, ...p.holes.flatMap(q => [q.a0, q.a1]), p.a1].sort((x, y) => x - y);
  for (let i = 0; i + 1 < cuts.length; i++) {
    const a0 = Math.max(p.a0, cuts[i]), a1 = Math.min(p.a1, cuts[i + 1]); if (a1 - a0 < .02) continue; const hole = p.holes.find(q => q.a0 <= a0 + .01 && q.a1 >= a1 - .01); if (hole?.cut) continue;
    const eL = (a: number) => (p.snapL ? p.L(a) + Math.min(E, p.w * .4) : p.L(a)), eR = (a: number) => (p.snapR ? p.R(a) - Math.min(E, p.w * .4) : p.R(a));
    if (p.snapL) b.sweep('edge', a => [[p.L(a) - .04 + (fine ? N : 0), h, 0], [eL(a), h, 1]], a0, a1, { vs: V, col: s.edge });
    if (p.snapR) b.sweep('edge', a => [[eR(a), h, 1], [p.R(a) + .04 - (fine ? N : 0), h, 0]], a0, a1, { vs: V, col: s.edge });
    // main surface, split so light and texture interpolate well
    const strips = (x: (a: number) => number, y: (a: number) => number) => { const m = (a0 + a1) / 2, n = Math.max(1, Math.round((y(m) - x(m)) / 2)); b.sweep(s.pave, a => Array.from({ length: n + 1 }, (_, k) => { const d = x(a) + ((y(a) - x(a)) * k) / n; return [d, h, ud(d, a)]; }), a0, a1, { vs: V, col: s.tint }); };
    if (!hole) strips(eL, eR); else { strips(eL, () => hole.d0); strips(() => hole.d1, eR); }
  }
  // faces towards the tracks: coping, shadow gap, wall
  const base = -.95, dips = p.holes.filter(q => q.cut).sort((x, y) => x.a0 - y.a0), runs: [number, number][] = []; { let a = p.a0; for (const q of dips) { if (q.a0 > a + .05) runs.push([a, q.a0]); a = Math.max(a, q.a1); } if (p.a1 > a + .05) runs.push([a, p.a1]); } for (const [z0, z1] of runs) {
  const side = (R: boolean) => (a: number): Prof => { const d = R ? p.R(a) + .04 : p.L(a) - .04, k = R ? -1 : 1, q: Prof = [[d + k * .16, base, undefined, .5], [d + k * .16, h - .17, undefined, .62], [d, h - .14, undefined, .8], [d, fine ? h - N : h, undefined, 1.25]]; return R ? q.reverse() : q; };
  if (fine) for (const R of [false, true]) if (R ? p.snapR : p.snapL) b.sweep('conc', a => { const d = R ? p.R(a) + .04 : p.L(a) - .04, k = R ? -1 : 1, q: Prof = [0, 1, 2, 3].map(i => { const t = i / 3 * Math.PI / 2; return [d + k * N * (1 - Math.cos(t)), h - N * (1 - Math.sin(t)), undefined, 1.25]; }); return R ? q.reverse() : q; }, z0, z1, { col: wall, smooth: true });
  if (p.snapL) b.sweep('conc', side(false), z0, z1, { col: wall, wall: true }); if (p.snapR) b.sweep('conc', side(true), z0, z1, { col: wall, wall: true });
  // outer faces down to the ground
  for (const R of [false, true]) if (R ? !p.snapR : !p.snapL) b.sweep('conc', a => { const d = R ? p.R(a) : p.L(a), g = Math.min(-.5, groundAt(d + (R ? 1 : -1), a) - .3), q: Prof = [[d, g], [d, h]]; return R ? q.reverse() : q; }, z0, z1, { col: wall, step: 10, wall: true }); }
  for (const [a, e] of [[p.a0, -1], [p.a1, 1]]) {
    if (dips.some(q => q.a0 <= a + .01 && q.a1 >= a - .01)) continue;
    const l = p.L(a), r = p.R(a), g = Math.min(groundAt(l, a + e), groundAt((l + r) / 2, a + e), groundAt(r, a + e)), lo = Math.min(base, g - .4), vv = (h - lo) * .25; if (e < 0) b.quad('conc', [l, lo, a], [r, lo, a], [r, h, a], [l, h, a], { col: wall, uv: [0, 0, (r - l) * .25, vv] }); else b.quad('conc', [r, lo, a], [l, lo, a], [l, h, a], [r, h, a], { col: wall, uv: [0, 0, (r - l) * .25, vv] });
    if (!s.ramp || r - l < 2.4 || g < -1.9) continue; // staff ramp down to the track
    const n = 5.5, x0 = p.snapL && p.snapR ? l + .5 : p.snapL ? r - 1.9 : l + .1, x1 = p.snapL && p.snapR ? r - .5 : p.snapL ? r - .1 : l + 1.9, y1 = -.5, A = (k: number) => a + e * n * k, Y = (k: number) => h - .02 + (y1 - h) * k;
    for (let k = 0; k < 4; k++) { const u = k / 4, v = (k + 1) / 4, q: P3[] = [[x0, Y(u), A(u)], [x1, Y(u), A(u)], [x1, Y(v), A(v)], [x0, Y(v), A(v)]], uv: [number, number, number, number] = [0, u, (x1 - x0) * .25, v]; if (e > 0) b.quad('conc', q[0], q[1], q[2], q[3], { col: wall, uv }); else b.quad('conc', q[3], q[2], q[1], q[0], { col: wall, uv }); }
    for (const x of [x0, x1]) { const q: P3[] = [[x, lo, a], [x, lo, A(1)], [x, y1, A(1)], [x, h - .02, a]], f = (x === x1) === (e > 0); if (f) b.quad('conc', q[0], q[1], q[2], q[3], { col: wall, uv: [0, 0, 1.3, .3] }); else b.quad('conc', q[1], q[0], q[3], q[2], { col: wall, uv: [0, 0, 1.3, .3] }); }
  }
}
