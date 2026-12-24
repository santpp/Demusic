// Works out where platforms, walls and tracks are, from the mapped data and the real track positions.
import type { StationCtx } from '../../types';
import type { Style } from './config';
export const PY = .95, GAP = 1.32;
export interface Plat { side: 1 | -1; edge(s: number): number; w: number; wall: boolean; player: boolean } // side: outward direction from its track
export interface Plan { s0: number; a: number; b: number; pa: number; pb: number; other(s: number): number; sg: 1 | -1; plats: Plat[]; island: boolean; XR(s: number): number; XL(s: number): number; H: number }
export function plan(c: StationCtx, st: Style): Plan {
  const s0 = c.station.s, P = c.station.plats, near = P.length ? P : [[s0 - 30, s0 + 30, 1.32, 5.2]] as typeof P;
  let pa = Math.min(...near.map(p => p[0])), pb = Math.max(...near.map(p => p[1])); if (pb - pa < 58) { const m = (pa + pb) / 2; pa = m - 30; pb = m + 30; } const a = pa - 5, b = pb + 5;
  // second track: the closest one that is there along the whole platform
  const N = Math.ceil((b - a) / 4), T = Array.from({ length: N + 1 }, (_, i) => c.tracksAt(a + (b - a) * i / N)), mid = N >> 1; let best: number[] | null = null;
  for (const x0 of T[mid].filter(x => x !== 0 && Math.abs(x) > 1.8 && Math.abs(x) < 13)) { const v = new Array<number>(N + 1).fill(NaN); let hit = 0; for (const d of [1, -1]) { let x = x0; for (let i = mid; i >= 0 && i <= N; i += d) { const q = T[i].filter(t => t !== 0).sort((m, n) => Math.abs(m - x) - Math.abs(n - x))[0]; if (q !== undefined && Math.abs(q - x) < 1.2) { x = q; hit++; } v[i] = x; } } if (hit > N * .75 && (!best || Math.abs(x0) < Math.abs(best[mid]))) best = v; }
  const v = best ?? new Array<number>(N + 1).fill(-3.36); for (let k = 0; k < 2; k++) for (let i = 1; i < N; i++) v[i] = (v[i - 1] + 2 * v[i] + v[i + 1]) / 4;
  const other = (s: number) => { const u = Math.max(0, Math.min(N - 1e-6, (s - a) / (b - a) * N)), i = Math.floor(u); return v[i] + (v[i + 1] - v[i]) * (u - i); }, om = v[mid], sg: 1 | -1 = om < 0 ? -1 : 1, island = Math.abs(om) > 6.5;
  const lim = st.fam === 'box' ? 12 : 5, wid = (side: number, base: number) => { let w = 0; for (const p of near) { const m = (p[2] + p[3]) / 2; if (Math.sign(m) !== side) continue; const o = Math.max(Math.abs(p[2]), Math.abs(p[3])); if (o > base + 2) w = Math.max(w, o - base - GAP); } return w ? Math.min(lim, Math.max(3.6, w)) : 0; };
  let w1 = wid(-sg, 0), w2 = wid(sg, Math.abs(om)); if (island) { if (w1 > 5) w1 = 0; if (w2 > 5) w2 = 0; } w1 ||= w2 || 3.9; w2 ||= w1;
  const plats: Plat[] = [{ side: -sg as 1 | -1, edge: () => -sg * GAP, w: w1, wall: true, player: true }, { side: sg, edge: s => other(s) + sg * GAP, w: w2, wall: true, player: false }]; if (island) plats.push({ side: sg, edge: () => sg * GAP, w: Math.abs(om) - 2 * GAP, wall: false, player: true });
  const [R, L] = sg < 0 ? [plats[0], plats[1]] : [plats[1], plats[0]], XR = (s: number) => R.edge(s) + R.w, XL = (s: number) => L.edge(s) - L.w;
  return { s0, a, b, pa, pb, other, sg, plats, island, XR, XL, H: st.fam === 'box' ? 6.6 : 4.55 + .2 * (XR(s0) - XL(s0)) / 2 };
}
