import type { GiSite } from '../../world/gi';
import type { Space } from './geo';
import type { Env } from './furnish';

/** The box around the platforms in which light is worked out, with the lamps and the solid ground in it. */
export function giSite(e: Env, sp: Space, open: boolean): GiSite | undefined {
  const P = e.plats.filter(p => p.w > .5); if (!P.length) return; const o = [0, 0, 0, 0, 0], q = [0, 0, 0, 0, 0], a0 = Math.max(-150, Math.min(...P.map(p => p.a0)) - 8), a1 = Math.min(150, Math.max(...P.map(p => p.a1)) + 8);
  sp.at(0, 0, a0, o); sp.at(0, 0, a1, q); const l = Math.hypot(q[0] - o[0], q[2] - o[2]) || 1, ax: [number, number] = [(q[0] - o[0]) / l, (q[2] - o[2]) / l], u = (x: number, z: number) => x * ax[0] + z * ax[1], w = (x: number, z: number) => -x * ax[1] + z * ax[0];
  let u0 = 1e9, u1 = -1e9, w0 = 1e9, w1 = -1e9, y0 = 1e9, y1 = -1e9; const rail: number[] = [], solid: number[] = [], pad = e.ug ? 6 : 3, lamps: number[] = [], mid = (P: { L(a: number): number; R(a: number): number }, a: number) => [P.L(a), P.R(a)];
  for (let i = 0; i <= 24; i++) { sp.at(0, 0, a0 + (a1 - a0) * i / 24, o); rail.push(o[1]); y0 = Math.min(y0, o[1]); y1 = Math.max(y1, o[1]); u0 = Math.min(u0, u(o[0], o[2])); u1 = Math.max(u1, u(o[0], o[2])); w0 = Math.min(w0, w(o[0], o[2]) - 5); w1 = Math.max(w1, w(o[0], o[2]) + 5); }
  for (const p of P) for (let a = Math.max(a0, p.a0); a <= Math.min(a1, p.a1); a += .4) { const [L, R] = mid(p, a); if (Math.min(Math.abs(L), Math.abs(R)) > 26) continue; for (let d = Math.max(-34, L + .2); d < Math.min(34, R - .1); d += .4) { if (p.holes.some(h => a > h.a0 && a < h.a1 && d > h.d0 && d < h.d1)) continue; sp.at(d, p.h, a, o); solid.push(o[0], o[1], o[2]); const k = w(o[0], o[2]); w0 = Math.min(w0, k - pad); w1 = Math.max(w1, k + pad); } }
  w0 = Math.max(w0, -36); w1 = Math.min(w1, 36);
  // as high as what is built over the platforms
  let top = y1 + 6; for (const [, p] of e.b.parts) for (let i = 0; i < p.p.length; i += 9) { const y = p.p[i + 1]; if (y <= top) continue; const x = p.p[i], z = p.p[i + 2], a = u(x, z), b = w(x, z); if (a > u0 && a < u1 && b > w0 && b < w1) top = y; } top = Math.min(top + .6, y1 + 15);
  for (const m of e.b.lamps) { const n = Math.max(1, Math.ceil((m.a1 - m.a0) / 24)); for (let i = 0; i < n; i++) { sp.at(m.d, m.y, m.a0 + (m.a1 - m.a0) * i / n, o); sp.at(m.d, m.y, m.a0 + (m.a1 - m.a0) * (i + 1) / n, q); lamps.push(o[0], o[1], o[2], q[0], q[1], q[2], m.i, e.ug && (!e.b.inside || e.b.inside(m.a0, m.y)) ? 1 : 0); } }
  const under = e.c.tunnel, S = e.c.station.s, ends: [number, number] | null = e.ug ? [under && !under(S + a0) ? 1 : 0, under && !under(S + a1) ? 1 : 0] : null, y = y0 - 1.3; return { o: [u0 * ax[0] - w0 * ax[1], y, u0 * ax[1] + w0 * ax[0]], ax, size: [u1 - u0, top - y, w1 - w0], rail, lamps, solid, open, ends };
}
