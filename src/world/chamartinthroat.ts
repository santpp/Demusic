// Both approaches to Chamartín, laid out after the open map: the covered throat and the fan of tracks south of the station with its
// three tunnel mouths, the yard towards Fuencarral, the M-30 bridges and the box underpass beyond them.
// a: metres south of the station centre along the southbound C-7 track, d: metres right (west) of it, y: metres above its rails.
import * as THREE from 'three';
import type { Quality } from '../types';
import { type Stand, Standing } from '../trains/standing';
import { stone } from './atochafan';
import { loadJson } from './load';
import type { Route } from './route';
import { canvas, rng } from './textures';
import { bedEdge, between, type Line, type TP, type Turnouts, YARD } from './turnouts';

interface Data { a0: number; ref: number[]; r0: number; rows: number[][]; /** Tracks beyond those of the routes: east, north, rail height in dm. */ far?: number[][]; /** Two high-speed tracks from their platforms to the tunnel mouths in the north: east, north in dm. */ av?: number[][] }
const N0 = -1118, N1 = -1397, S0 = 815, NEW = 776;
/** Middle of the newer Cercanías tunnel and of the high-speed one, by a. */
const lerpT = (T: number[][], x: number) => { if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x < T[i][0]) { const [a, p] = T[i - 1], [b, q] = T[i]; return p + (q - p) * (x - a) / (b - a); } return T[T.length - 1][1]; };
const newMid = (a: number) => lerpT([[776, 35.7], [800, 39.4], [850, 48.2], [900, 58]], a), aveMid = (a: number) => lerpT([[740, -16.9], [776, -15.4], [800, -14], [850, -12.9]], a);

/** The reference line and the heights of the rails of the route being driven. */
class Site {
  readonly n: number; readonly x: number[] = []; readonly y: number[] = []; readonly z: number[] = []; readonly nx: number[] = []; readonly ny: number[] = []; private box: [number, number, number, number]; readonly own: [number, number];
  constructor(readonly D: Data, r: Route) {
    const n = (this.n = D.ref.length / 3); for (let i = 0; i < n; i++) { this.x.push(D.ref[i * 3] / 100); this.y.push(D.ref[i * 3 + 1] / 100); this.z.push(NaN); }
    for (let i = 0; i < n; i++) { const p = Math.max(0, i - 1), q = Math.min(n - 1, i + 1), dx = this.x[q] - this.x[p], dy = this.y[q] - this.y[p], l = Math.hypot(dx, dy); this.nx.push(dy / l); this.ny.push(-dx / l); }
    const st = r.stations.find(s => s.name.startsWith('Chamart'))!, i0 = Math.max(0, Math.floor((st.s - 2100) / 10)), i1 = Math.min(r.n - 1, Math.ceil((st.s + 2100) / 10)); let last = 0, first = -1;
    for (let i = 0; i < n; i++) { let b = 1600, k = -1; for (let j = i0; j <= i1; j++) { const e = (r.X[j] - this.x[i]) ** 2 + (-r.Z[j] - this.y[i]) ** 2; if (e < b) { b = e; k = j; } } if (k > i0 && k < i1) { last = r.Y[k] - D.ref[i * 3 + 2] / 100; if (first < 0) { first = i; for (let j = 0; j < i; j++) this.z[j] = D.ref[j * 3 + 2] / 100 + last; } } this.z[i] = D.ref[i * 3 + 2] / 100 + last; }
    for (let k = 0; k < 2; k++) for (let i = 1; i + 1 < n; i++) this.z[i] = (this.z[i - 1] + 2 * this.z[i] + this.z[i + 1]) / 4;
    this.box = [Math.min(...this.x) - 220, Math.max(...this.x) + 220, Math.min(...this.y) - 220, Math.max(...this.y) + 220]; const a = this.find(r.X[i0], -r.Z[i0]), b = this.find(r.X[i1], -r.Z[i1]); this.own = [a ? a[0] : D.a0, b ? b[0] : 960]; this.extend(r, st.s);
  }
  /** Pieces of the yard and of the lines leaving it that the route being driven does not carry, in steps of about 5 m. */
  readonly far: [number, number, number][][] = []; private near = new Map<string, [number, number, number][]>(); private bank = new Map<string, [number, number, number][]>();
  private static pick(m: Map<string, [number, number, number][]>, c: number, x: number, y: number, lim: number) { const i = Math.floor(x / c), j = Math.floor(y / c); let b = lim * lim, o: [number, number, number] | null = null; for (let u = i - 1; u <= i + 1; u++) for (let v = j - 1; v <= j + 1; v++) for (const p of m.get(`${u},${v}`) ?? []) { const e = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (e < b) { b = e; o = p; } } return o; }
  private static put(m: Map<string, [number, number, number][]>, c: number, p: [number, number, number]) { const k = `${Math.floor(p[0] / c)},${Math.floor(p[1] / c)}`, l = m.get(k); if (l) l.push(p); else m.set(k, [p]); }
  /** Whether a mast can stand here. */
  free(x: number, y: number) { return !Site.pick(this.near, 4, x, y, 2.5) && !Site.pick(this.bank, 24, x, y, 2.9); }
  /** Whether a track lies within a few metres. */
  rails(x: number, y: number) { return !!Site.pick(this.near, 4, x, y, 4) || !!Site.pick(this.bank, 24, x, y, 5.5); }
  private extend(r: Route, s: number) {
    if (!this.D.far) return; const add = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))); for (let i = 0; i <= n; i++) { const t = i / n; Site.put(this.near, 4, [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t]); } };
    /* close the gaps of a few metres where the survey cut a track in two */ const T = r.d.tracks.filter(t => !t.t && t.p.length > 5 && t.s[1] > s - 2500 && t.s[0] < s + 2500), E = T.flatMap(t => { const p = t.p, n = p.length; return [{ t, i: 0, x: p[0], y: p[1], h: Math.atan2(p[1] - p[4], p[0] - p[3]) }, { t, i: n - 3, x: p[n - 3], y: p[n - 2], h: Math.atan2(p[n - 2] - p[n - 5], p[n - 3] - p[n - 6]) }]; });
    for (const e of E) { if (e.h === 99) continue; let b = 900, f: typeof e | null = null; for (const o of E) { if (o.t === e.t) continue; const d = Math.hypot(o.x - e.x, o.y - e.y); if (d < b) { b = d; f = o; } } if (!f || b < 100) continue; b = 900; f = null; for (const o of E) { if (o.t === e.t) continue; const dx = o.x - e.x, dy = o.y - e.y, d = Math.hypot(dx, dy); if (d < b && (dx * Math.cos(e.h) + dy * Math.sin(e.h)) / d > .985 && Math.cos(o.h - e.h) < -.98) { b = d; f = o; } } if (!f) continue; const z = f.i ? f.t.p.slice(-3) : f.t.p.slice(0, 3); if (e.i) e.t.p.push(...z); else e.t.p.unshift(...z); f.h = e.h = 99; }
    /* beyond the ends of the route its side tracks lie level with the yard */ for (const { s: q, t, p } of r.d.tracks) if (!t && q[1] > s - 1200 && q[0] < s + 1200) for (let i = 0; i + 2 < p.length; i += 3) { const f = this.find(p[i] / 100, p[i + 1] / 100); if (!f || f[0] < N0 || f[0] > 775 || (f[0] > -338 && f[0] < 326)) continue; const z = this.at(f[0], 0)[2] * 100; if (Math.abs(z - p[i + 2]) < 300) p[i + 2] = Math.round(z); }
    for (const { s: q, t, p } of r.d.tracks) if (!t && q[1] > s - 2500 && q[0] < s + 2500) { /* drawn at the height of the route beside them */ const j0 = Math.max(0, Math.floor(q[0] / 10) - 3), j1 = Math.min(r.n - 1, Math.ceil(q[1] / 10) + 3), h = (i: number) => { let b = 1e12, k = j0; for (let j = j0; j <= j1; j++) { const e = (r.X[j] - p[i] / 100) ** 2 + (r.Z[j] + p[i + 1] / 100) ** 2; if (e < b) { b = e; k = j; } } const z = p[i + 2] / 100; return k > 0 && k < r.n - 1 && Math.abs(r.Y[k] - z) < 3 ? r.Y[k] : z; }; let z0 = h(0); for (let i = 0; i + 5 < p.length; i += 3) { const z1 = h(i + 3); add(p[i] / 100, p[i + 1] / 100, z0, p[i + 3] / 100, p[i + 4] / 100, z1); z0 = z1; } }
    for (let j = Math.max(0, Math.floor(s / 10) - 250); j < Math.min(r.n - 1, s / 10 + 250); j++) if (!r.tunnel(j * 10 + 5)) add(r.X[j], -r.Z[j], r.Y[j], r.X[j + 1], -r.Z[j + 1], r.Y[j + 1]);
    const level = (x: number, y: number, z: number) => { let b = 1e9, k = 0; for (let i = 0; i < this.n; i += 2) { const e = (this.x[i] - x) ** 2 + (this.y[i] - y) ** 2; if (e < b) { b = e; k = i; } } const a = this.D.a0 + k * 10, d = (x - this.x[k]) * this.nx[k] + (y - this.y[k]) * this.ny[k]; if (a < N0 || a > 330 || Math.abs(d) > 260 || Math.sqrt(b) > Math.abs(d) + 30) return z; const [l, u] = this.span(Math.max(-1000, Math.min(-338, a))), w = 1 - Math.min(1, Math.max(0, l - d, d - u) / 80); return z + (this.at(a, 0)[2] - z) * w; };
    for (const f of this.D.far) {
      const P: [number, number, number][] = []; for (let i = 0; i + 5 < f.length; i += 3) for (let k = 0; k < 3; k++) { const t = k / 3, v = (j: number) => (f[i + j] * (1 - t) + f[i + 3 + j] * t) / 10; P.push([v(0), v(1), v(2)]); } P.push([f[f.length - 3] / 10, f[f.length - 2] / 10, f[f.length - 1] / 10]);
      const has = P.map(p => Site.pick(this.near, 4, p[0], p[1], 1.1)); for (let i = 0; i < P.length; i++) { if (has[i]) continue; let j = i; while (j + 1 < P.length && !has[j + 1]) j++; const a = Math.max(0, i - 1), b = Math.min(P.length - 1, j + 1); { const run = P.slice(a, b + 1).map(p => [p[0], p[1], level(...p)] as [number, number, number]); /* meet the rails of the route's own tracks */ for (const [k, e] of [[a, 0], [b, run.length - 1]]) { const h = has[k]; if (!h) continue; const v = h[2] - run[e][2]; for (let m = 0; m < run.length; m++) run[m][2] += v * Math.max(0, 1 - Math.abs(m - e) / 16); } this.far.push(run); } i = j; }
    }
    for (const f of this.far) for (const p of f) Site.put(this.bank, 24, p);
  }
  /** The high-speed tracks from north to south, at the height of the rails drawn there. */
  fast() {
    return (this.D.av ?? []).map(a => { const P: { x: number; y: number; z: number }[] = []; for (let i = a.length - 2; i >= 0; i -= 2) { const x = a[i] / 10, n = a[i + 1] / 10; P.push({ x, z: -n, y: (Site.pick(this.near, 4, x, n, 3) ?? Site.pick(this.bank, 24, x, n, 5))?.[2] ?? NaN }); }
      let k = -1; P.forEach((p, i) => { if (p.y !== p.y) return; for (let j = k + 1; j < i; j++) P[j].y = k < 0 ? p.y : P[k].y + (p.y - P[k].y) * (j - k) / (i - k); k = i; }); for (let j = k + 1; j < P.length && k >= 0; j++) P[j].y = P[k].y; for (let n = 0; n < 6; n++) for (let i = 1; i + 1 < P.length; i++) P[i].y = (P[i - 1].y + 2 * P[i].y + P[i + 1].y) / 4; return P; });
  }
  /** Ground beside the tracks of `far`. */
  sink(x: number, y: number, h: number) { const p = Site.pick(this.bank, 24, x, y, 24); if (!p) return h; const o = Math.max(0, Math.hypot(p[0] - x, p[1] - y) - 9), v = p[2] - 1.1; return Math.max(v - .15 - o * .5, Math.min(v + o * .6, h)); }
  /** World east, north and rail height at (a, d). */
  at(a: number, d: number): [number, number, number] { const u = Math.max(0, Math.min(this.n - 1.001, (a - this.D.a0) / 10)), i = u | 0, t = u - i, m = (v: number[]) => v[i] * (1 - t) + v[i + 1] * t; return [m(this.x) + m(this.nx) * d, m(this.y) + m(this.ny) * d, m(this.z)]; }
  find(x: number, y: number): [number, number] | null {
    const [x0, x1, y0, y1] = this.box; if (x < x0 || x > x1 || y < y0 || y > y1) return null; let b = 1e9, a = 0, d = 0;
    for (let i = 0; i + 1 < this.n; i++) { const ux = this.x[i + 1] - this.x[i], uy = this.y[i + 1] - this.y[i], k = Math.max(0, Math.min(1, ((x - this.x[i]) * ux + (y - this.y[i]) * uy) / (ux * ux + uy * uy))), ex = x - this.x[i] - ux * k, ey = y - this.y[i] - uy * k, e = ex * ex + ey * ey; if (e < b) { b = e; a = this.D.a0 + (i + k) * 10; d = Math.sign(ex * uy - ey * ux) * Math.sqrt(e); } }
    return b < 230 * 230 ? [a, d] : null;
  }
  /** Track centres across the line at a. */
  row(a: number): number[] { if (a < -1000) return a > N0 ? [-4.4, 0, 8] : [-4.2, 0]; if (a > 790) return [0, 3.6]; const r = this.D.rows[Math.max(0, Math.min(this.D.rows.length - 1, Math.round((a - this.D.r0) / 5)))]; return r.map(v => v / 10); }
  /** Outer tracks of the group that belongs to the line. */
  span(a: number): [number, number] { const r = this.row(a), i0 = r.reduce((b, v, i) => (Math.abs(v) < Math.abs(r[b]) ? i : b), 0); let i = i0, j = i0; while (i > 0 && r[i] - r[i - 1] < 34) i--; while (j + 1 < r.length && r[j + 1] - r[j] < 34) j++; return [r[i], r[j]]; }
  clear(a: number, d: number, m: number) { for (const o of [-6, -3, 0, 3, 6]) if (this.row(a + o).some(t => Math.abs(t - d) < m)) return false; return true; }
}
let site: Site | null = null;
/** High-speed tracks north of Chamartín, for the trains on them. */
export const throatFast = () => site?.fast() ?? [];
/** Hands the tracks of the yard over to be joined with those of the route. */
export function throatLines(T: Turnouts) { for (const f of site?.far ?? []) T.add(f.map(p => ({ x: p[0], y: p[2], z: -p[1], s: NaN })), .87, false, YARD); }
export async function prepareThroat(r: Route) { site = r.line !== 'C-9' && /^C/.test(r.d.id) ? new Site(await loadJson<Data>('chamartin.json'), r) : null; }

const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Corners of the M-30 carriageways over the line, as (a, d), from north to south. */
const M30: [number, number][] = [[-1094, -1067], [-1064, -1047], [-1044, -1018]].map(x => x as [number, number]);
const skew = (d: number) => (35 - d) * .37, deckTop = 7.4;
const onDeck = (a: number, d: number) => d > -34 && d < 40 && a - skew(d) > M30[0][0] && a - skew(d) < M30[2][1];
/** Height of a motorway bridge at a world position, for the traffic on it. */
export function bridgeLevel(x: number, z: number): number | null { const q = site?.find(x, -z); if (q && q[0] > 326 && q[0] < 450 && q[1] > -104 && q[1] < 90) return site!.at(q[0], 0)[2] + 7.35; if (!q || !onDeck(q[0], q[1])) return null; return site!.at(q[0], 0)[2] + deckTop; }
/** Ground: level across the tracks, banks at the sides, cover above the tunnels. The elevation model has roofs and embankments smeared over the line. */
export function throatLevel(x: number, y: number, h: number) {
  const S = site; if (S) h = S.sink(x, y, h); const q = S?.find(x, y); if (!S || !q) return h; const [a, d] = q; if (a < -1940 || a > 950 || (a > -338 && a < 200)) return h;
  const r = S.at(a, 0)[2]; let v = h - r; const low = (l: number, u: number, up: number, down = .35) => { const o = Math.max(l - d, d - u, 0); v = Math.max(-1 - o * down, Math.min(-1 + o * up, v)); }, cover = (o: number, to: number, f: number) => { v = Math.max(v, to - Math.max(0, o) * f); };
  if (a >= 200) {
    if (a < 452) low(-110, 91, .95); else if (a < 770) { let l = 1e9, u = -1e9; for (const k of [-24, -12, 0, 12, 24]) { const [p, w] = S.span(Math.min(772, Math.max(330, a + k))); l = Math.min(l, p); u = Math.max(u, w); } low(l - 6, u + 6, .62); }
    else if (a < 827) { const c = newMid(a); d > 21 ? low(c - 11, c + 11, .7) : low(-28, 12.5, .7); }
    else { cover(Math.abs(d) - 75, 7.8, .3); }
  } else if (a > -1000) { let l = 1e9, u = -1e9; for (const k of [-24, -12, 0, 12, 24]) { const [p, w] = S.span(Math.max(-1000, Math.min(-338, a + k))); l = Math.min(l, p); u = Math.max(u, w); } low(l - 7, u + 7, .5); }
  else if (a > N0 - 9) { low(-11.5, 14, 1.05); const k = a - skew(d), w = sm(M30[0][0] - 22, M30[0][0] - 2, k) * (1 - sm(M30[2][1] + 2, M30[2][1] + 22, k)), o = Math.max(-20 - d, d - 24); if (o > 0 && w > 0) v += (Math.max(v, deckTop - .25 - Math.max(0, o - 20) * .045) - v) * w * Math.min(1, o / 8); }
  else if (a > N1 + 9) cover(Math.abs(d + 2) - 26, 7.6, .3);
  else if (a > -1860) low(-10.5, 6.5, 1.1);
  return r + v;
}
/** Where the track bed of the yard lies: nothing grows there. */
export function throatBed(x: number, z: number) { const q = site?.find(x, -z); if (!q || q[0] > 830 || q[0] < N0 || (q[0] > -338 && q[0] < 325)) return false; const [l, u] = site!.span(q[0]); return q[1] > l - 6 && q[1] < u + 6; }
/** Streets of the map that run over or under the line here: no car is parked on the tracks. */
export function throatKerb(x: number, y: number) { if (site?.sink(x, y, 1e6) !== 1e6 && !site?.free(x, y)) return true; const q = site?.find(x, y); if (!q) return false; const [a, d] = q; return (a > 200 && a < 470 && d > -112 && d < 92) || (a > 470 && a < 776 && throatBed(x, -y)) || (a < -338 && a > N0 && throatBed(x, -y)) || (a <= N0 && a > -1860 && d > -14 && d < 10); }
/** Tracks in and beside the yard: no tree stands on them. */
export function throatRails(x: number, y: number) { if (!site) return false; if (site.rails(x, y)) return true; const q = site.find(x, y); if (!q || q[0] < N0 || q[0] > 812 || (q[0] > -338 && q[0] < 325)) return false; for (const o of [-30, -15, 0, 15, 30]) { const [l, u] = site.span(Math.max(q[0] < 0 ? N0 : 326, Math.min(q[0] < 0 ? -338 : 812, q[0] + o))); if (q[1] > l - 9 && q[1] < u + 9) return true; } return false; }
/** Waste ground beside the yard towards the M-30, with scrub and a few trees. */
export function throatScrub(x: number, y: number) { const q = site?.find(x, y); if (!q || q[0] < N0 || q[0] > -560) return false; const [l, u] = site!.span(Math.max(-1000, q[0])); return (q[1] < l - 9 && q[1] > l - 150) || (q[1] > u + 9 && q[1] < u + 45); }
/** Position of a route point in the yard, or null when it is elsewhere. */
export function throatPlace(p: { x: number; z: number }) { const q = site?.find(p.x, -p.z); return q && Math.abs(q[1]) < 60 && q[0] > -1950 && q[0] < 940 ? q[0] : null; }
/** Portals across all tracks stand here. */
export const throatPortals = (a: number) => (a > -990 && a < -342) || (a > 488 && a < 770);
/** Tunnels built as concrete boxes. */
export const throatBox = (a: number) => a < N0 + 60 && a > N1 - 60;

type RGB = [number, number, number];
const hex = (c: number): RGB => { const k = new THREE.Color(c); return [k.r, k.g, k.b]; };
const CONC = hex(0xb9b4a8), DARKC = hex(0x8f8b82), SOFF = hex(0x8b8880), STEEL = hex(0x7d868b), WHITE = hex(0xdadbd8), BLACK = hex(0x101112), RED = hex(0x86332a), YEL = hex(0xd9a11c), RUST = hex(0x74503c), GREY = hex(0x5f656a), ASPH = hex(0x4c4b4a), GREEN = hex(0x5b6b52);
type Kind = 'conc' | 'paint' | 'bed' | 'lamp' | 'glow';
/** Board-marked concrete, pale, with a pour joint, tie holes and faint water marks; tiles without a visible pattern. */
const plainTex = () => canvas(512, 512, c => {
  const r = rng(77); c.fillStyle = '#cfccc4'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 2600; i++) { const v = r() > .5; c.fillStyle = v ? 'rgba(255,255,250,.05)' : 'rgba(70,66,58,.045)'; c.fillRect(r() * 512, r() * 512, 1 + r() * 5, 1 + r() * 4); }
  for (let y = 0; y < 512; y += 16) { c.fillStyle = `rgba(80,76,68,${.02 + r() * .04})`; c.fillRect(0, y, 512, 1 + r()); }
  for (let i = 0; i < 34; i++) { const x = r() * 500, w = 3 + r() * 14, g = c.createLinearGradient(x, 0, x + w, 0), a = .02 + r() * .045; g.addColorStop(0, 'rgba(84,78,66,0)'); g.addColorStop(.5, `rgba(84,78,66,${a})`); g.addColorStop(1, 'rgba(84,78,66,0)'); c.fillStyle = g; c.fillRect(x, 0, w, 512); }
  c.fillStyle = 'rgba(70,66,60,.28)'; c.fillRect(0, 0, 2, 512); c.fillRect(0, 0, 512, 1.5); c.fillStyle = 'rgba(60,56,50,.3)'; for (const x of [128, 384]) for (const y of [128, 384]) { c.beginPath(); c.arc(x, y, 2.2, 0, 7); c.fill(); }
});
class Buf { p: number[] = []; n: number[] = []; u: number[] = []; c: number[] = []; }
type V = [number, number, number];

export class Throat {
  readonly group = new THREE.Group(); private own: { dispose(): void }[] = []; private S = site!; private o: V; private cur = new Map<Kind, Buf>(); private mats: Record<Kind, THREE.Material>; private lamp: THREE.MeshBasicMaterial; /** Plain concrete of the walls and portals. */ readonly wall: THREE.MeshStandardMaterial; private yard?: Standing; private dark = { value: 0 };
  static make(q: Quality, T: Turnouts) { return site ? new Throat(q, T) : null; }
  private constructor(private q: Quality, private T: Turnouts) {
    this.o = this.S.at(0, 0); const plain = plainTex(), paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .65, metalness: .1 }); this.lamp = new THREE.MeshBasicMaterial({ color: 0x404040, toneMapped: false }); const gravel = new THREE.MeshStandardMaterial({ map: stone(), vertexColors: true, roughness: 1 }); this.own.push(gravel, gravel.map!); const glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); this.own.push(paint, this.lamp, glow);
    this.wall = new THREE.MeshStandardMaterial({ map: plain, color: 0xc4c0b6, roughness: .95 }); const wall = this.wall.clone(); wall.vertexColors = true; wall.color.setScalar(1.3); this.own.push(plain, this.wall, wall); this.mats = { conc: wall, paint, bed: gravel, lamp: this.lamp, glow }; this.group.name = 'throat';
    this.bed(); this.further(); this.covered(); this.mouths(); this.motorway(); this.box(); if (q !== 'low') { this.fittings(); this.wagons(); } this.stabled();
  }
  /** Bed height drawn for the whole set of absolute positions relative to the station centre. */
  private v(a: number, d: number, y: number): V { const [x, n, z] = this.S.at(a, d); return [x - this.o[0], z - this.o[2] + y, -(n - this.o[1])]; }
  private buf(k: Kind) { let b = this.cur.get(k); if (!b) this.cur.set(k, (b = new Buf())); return b; }
  private quad(k: Kind, a: V, b: V, c: V, e: V, col: RGB, uv?: number[], cols?: RGB[]) {
    const B = this.buf(k), x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], X = e[0] - a[0], Y = e[1] - a[1], Z = e[2] - a[2]; let nx = y * Z - z * Y, ny = z * X - x * Z, nz = x * Y - y * X; const l = Math.hypot(nx, ny, nz); if (l < 1e-4) { nx = nz = 0; ny = 1; } else { nx /= l; ny /= l; nz /= l; }
    const f = (p: V): [number, number] => (Math.abs(ny) > .7 ? [p[0] / 9, p[2] / 9] : [(Math.abs(nx) > Math.abs(nz) ? p[2] : p[0]) / 9, p[1] / 9]), U = uv ?? [...f(a), ...f(b), ...f(c), ...f(e)]; [a, b, c, a, c, e].forEach((p, i) => { const j = [0, 1, 2, 0, 2, 3][i]; B.p.push(...p); B.n.push(nx, ny, nz); B.u.push(U[j * 2], U[j * 2 + 1]); B.c.push(...(cols ? cols[j] : col)); });
  }
  /** Turn what has been gathered into meshes. */
  private flush(shadow = true) { for (const [k, b] of this.cur) { if (!b.p.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); const m = new THREE.Mesh(g, this.mats[k]); m.castShadow = shadow && (k === 'conc' || k === 'paint'); m.receiveShadow = true; this.group.add(m); this.own.push(g); } this.cur.clear(); }
  /** Prism over a plan given as (a, d) corners, anticlockwise seen from above when `ccw`; heights follow the rails at `ref` when given. */
  private prism(k: Kind, P: [number, number][], y0: number, y1: number, col: RGB, o: { top?: RGB; topK?: Kind; under?: RGB; ref?: number } = {}) {
    const h = (i: number, y: number): V => { const [a, d] = P[i], p = this.v(a, d, y); if (o.ref !== undefined) p[1] = this.S.at(o.ref, 0)[2] - this.o[2] + y; return p; }, n = P.length; let s = 0; const q = P.map((_, i) => h(i, 0)); for (let i = 0; i < n; i++) { const e = q[(i + 1) % n]; s += q[i][0] * e[2] - e[0] * q[i][2]; } const I = P.map((_, i) => (s < 0 ? i : n - 1 - i)); // anticlockwise from above
    for (let j = 0; j < n; j++) { const i = I[j], e = I[(j + 1) % n]; this.quad(k, h(i, y0), h(e, y0), h(e, y1), h(i, y1), col); }
    for (let j = 1; j + 1 < n; j += 2) { const a = I[0], b = I[j], c = I[j + 1], e = I[Math.min(n - 1, j + 2)]; this.quad(o.topK ?? k, h(a, y1), h(b, y1), h(c, y1), h(e, y1), o.top ?? col); this.quad(k, h(e, y0), h(c, y0), h(b, y0), h(a, y0), o.under ?? col); }
  }
  /** Long piece between two offsets that follows the curve. */
  private run(k: Kind, a0: number, a1: number, l: number | ((a: number) => number), r: number | ((a: number) => number), y0: number | ((a: number) => number), y1: number | ((a: number) => number), col: RGB, o: { top?: RGB; topK?: Kind; under?: RGB; step?: number } = {}) {
    const f = (x: number | ((a: number) => number), a: number) => (typeof x === 'number' ? x : x(a)), Q = (a: V, b: V, c: V, e: V, l: RGB, m = k) => this.quad(m, e, c, b, a, l), n = Math.max(1, Math.ceil((a1 - a0) / (o.step ?? 10))), P = (a: number): V[] => [this.v(a, f(l, a), f(y0, a)), this.v(a, f(r, a), f(y0, a)), this.v(a, f(r, a), f(y1, a)), this.v(a, f(l, a), f(y1, a))]; let p = P(a0);
    Q(p[1], p[0], p[3], p[2], col); for (let i = 1; i <= n; i++) { const q = P(a0 + (a1 - a0) * i / n); Q(p[3], q[3], q[2], p[2], o.top ?? col, o.topK ?? k); Q(p[0], p[1], q[1], q[0], o.under ?? col); Q(p[1], p[2], q[2], q[1], col); Q(p[3], p[0], q[0], q[3], col); p = q; } Q(p[0], p[1], p[2], p[3], col);
  }
  /** Box standing at (a, d), w across, l along. */
  private block(k: Kind, a: number, d: number, y: number, w: number, h: number, l: number, col: RGB, o: { top?: RGB } = {}) { this.prism(k, [[a - l / 2, d - w / 2], [a + l / 2, d - w / 2], [a + l / 2, d + w / 2], [a - l / 2, d + w / 2]], y, y + h, col, { ...o, ref: a }); }
  /** Ballast from track to track and gravel between the groups. */
  private bed() {
    const S = this.S, W = this.q === 'low' ? 4 : 2, sm3 = (v: number[], n: number) => { for (; n > 0; n--) v = v.map((x, i) => (v[Math.max(0, i - 1)] + 2 * x + v[Math.min(v.length - 1, i + 1)]) / 4); return v; };
    for (const [a0, a1] of [[-1115, -338], [326, 812]]) {
      const N = Math.ceil((a1 - a0) / 5), T: number[][] = [], w = a0 < 0 ? 4 : 1; let L: number[] = [], U: number[] = []; for (let i = 0; i <= N; i++) { const a = Math.min(a1, a0 + i * 5), [l, u] = S.span(a); T.push(S.row(a)); L.push(l); U.push(u); }
      const wide = (v: number[], f: (...x: number[]) => number) => v.map((_, i) => f(...v.slice(Math.max(0, i - w), i + w + 1))); L = sm3(wide(L, Math.min), w * 2).map(v => v - 7); U = sm3(wide(U, Math.max), w * 2).map(v => v + 7);
      const P = (i: number, d: number): [V, number] => { const a = Math.min(a1, a0 + i * 5), e = Math.min(d - L[i], U[i] - d); let b = 99; for (const t of T[i]) b = Math.min(b, Math.abs(t - d)); const g = sm(3, 6, b); return [this.v(a, d, -.46 - .16 * g - .45 * (1 - sm(0, 4, e))), (.86 - .16 * g) * (1 + .05 * Math.sin(a * .07 + d * .19) + .04 * Math.sin(a * .031 - d * .083))]; }, tone = (b: number): RGB => [b * 1.2, b * 1.16, b * 1.1];
      for (let i = 0; i < N; i++) { const c0 = Math.floor(Math.min(L[i], L[i + 1]) / W), c1 = Math.ceil(Math.max(U[i], U[i + 1]) / W), at = (r: number, c: number) => P(r, Math.max(L[r], Math.min(U[r], c * W))); let p = at(i, c0), q = at(i + 1, c0); for (let c = c0; c < c1; c++) { const s = at(i, c + 1), t = at(i + 1, c + 1); this.quad('bed', p[0], s[0], t[0], q[0], tone(p[1]), [p, s, t, q].flatMap(x => [x[0][0] / 4.8, x[0][2] / 4.8]), [p, s, t, q].map(x => tone(x[1]))); p = s; q = t; } if (i % 30 === 29) this.flush(); } this.flush();
    }
  }
  /** The tracks of the yard and the lines to the north-east that the route does not carry: ballast, sleepers, rails and masts. */
  private further() {
    const S = this.S, O = this.o, cells = new Map<string, [Line, TP, TP][]>(); for (const l of this.T.lines) for (let i = 0; i + 1 < l.p.length; i++) { const a = l.p[i], b = l.p[i + 1]; if (a.by !== YARD) continue; const k = `${Math.floor(a.x / 350)},${Math.floor(-a.z / 350)}`, c = cells.get(k); if (c) c.push([l, a, b]); else cells.set(k, [[l, a, b]]); }
    const step = this.q === 'high' ? .6 : this.q === 'medium' ? 1.2 : 0, B: RGB = [.55, .49, .41], E: RGB = [.46, .41, .34], TIE: RGB = [.27, .25, .22], RAIL: RGB = [.42, .4, .38], W = 1.8, S1 = 1.6;
    for (const L of cells.values()) {
      for (const [l, a, b] of L) {
        const n = b.d - a.d, P = (t: number, d: number, y: number, u = 0): V => { const tx = a.tx + (b.tx - a.tx) * t, tz = a.tz + (b.tz - a.tz) * t; return [a.x + (b.x - a.x) * t - tz * d + tx * u - O[0], a.y + (b.y - a.y) * t + y - O[2], a.z + (b.z - a.z) * t + tx * d + tz * u + O[1]]; };
        const sa = this.T.sides(l, between(a, b, .01)), sb = this.T.sides(l, between(a, b, .99)), edge = (q: number[], i: number) => bedEdge(q[i], q[i + 2], W, S1), [al, ar, bl, br] = [edge(sa, 0), edge(sa, 1), edge(sb, 0), edge(sb, 1)], top = (e: number[]) => (e[1] <= e[0] ? e[2] : -.2), bed = (Q: V[], c: RGB) => this.quad('bed', Q[0], Q[1], Q[2], Q[3], c, Q.flatMap(p => [p[0] / 4.8, p[2] / 4.8]));
        bed([P(0, -al[0], top(al)), P(0, ar[0], top(ar)), P(1, br[0], top(br)), P(1, -bl[0], top(bl))], B); if (al[1] > al[0] || bl[1] > bl[0]) bed([P(0, -al[1], al[2]), P(0, -al[0], top(al)), P(1, -bl[0], top(bl)), P(1, -bl[1], bl[2])], E); if (ar[1] > ar[0] || br[1] > br[0]) bed([P(0, ar[0], top(ar)), P(0, ar[1], ar[2]), P(1, br[1], br[2]), P(1, br[0], top(br))], E);
        for (const s of [-1, 1]) for (const r of this.T.pieces(l, s, a.d, b.d)) { const g = s * l.g; this.quad('paint', P(r.a, g + r.l0, r.h), P(r.a, g + r.r0, r.h), P(r.b, g + r.r1, r.h), P(r.b, g + r.l1, r.h), RAIL); }
        if (step) for (let w = Math.ceil(a.d / step) * step; w < b.d; w += step) { const t = (w - a.d) / n, c = this.T.bearer(l, between(a, b, t)); if (!c) continue; const h = c.w / 2; this.quad('paint', P(t, c.c - h, -.17, -h * c.sin - .13), P(t, c.c + h, -.17, h * c.sin - .13), P(t, c.c + h, -.17, h * c.sin + .13), P(t, c.c - h, -.17, -h * c.sin + .13), TIE); }
        for (const g of l.gear) if (g.d >= a.d && g.d < b.d) { const t = (g.d - a.d) / n; for (const [d, w, y, h, c] of [[1.95, .55, .14, 1, GREY], [.42, 2.6, -.1, .07, BLACK]] as [number, number, number, number, RGB][]) this.quad('paint', P(t, g.side * d - w / 2, y, -h / 2), P(t, g.side * d + w / 2, y, -h / 2), P(t, g.side * d + w / 2, y, h / 2), P(t, g.side * d - w / 2, y, h / 2), c); }
      } this.flush(false);
    }
    // masts every 50 m, beside the track where there is room, and the wire they carry
    const wire: number[] = []; for (const f of S.far) { const n = f.length; if (n < 24) continue; let li = -99; for (let i = 2; i < n - 1; i += 10) { const a = f[i - 1], b = f[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l; let d = 0; for (const o of [3.2, -3.2, 3.9, -3.9, 4.8, -4.8, 6, -6]) if (S.free(f[i][0] + nx * o, f[i][1] + ny * o)) { d = o; break; } if (!d) continue;
        const T = (o: number, y: number): V => [f[i][0] + nx * o - this.o[0], f[i][2] + y - this.o[2], -(f[i][1] + ny * o - this.o[1])], bar = (p: V, q: V, w: number) => { const u = Math.abs(q[1] - p[1]) > 2 ? [[w, 0, 0], [0, 0, w]] : [[0, w, 0], [nx ? ny * w : w, 0, nx * w]]; for (const e of u) { const A: V = [p[0] - e[0], p[1] - e[1], p[2] - e[2]], B: V = [p[0] + e[0], p[1] + e[1], p[2] + e[2]], C: V = [q[0] + e[0], q[1] + e[1], q[2] + e[2]], D: V = [q[0] - e[0], q[1] - e[1], q[2] - e[2]]; this.quad('paint', A, B, C, D, STEEL); this.quad('paint', D, C, B, A, STEEL); } };
        bar(T(d, -1.2), T(d, 7.7), .13); bar(T(d, 7), T(0, 6.6), .035); bar(T(d, 5.9), T(0, 5.4), .035); if (i - li < 24) { const K = (t: number): V => { const v = li + (i - li) * t, k = Math.min(n - 2, v | 0), e = v - k; return [f[k][0] * (1 - e) + f[k + 1][0] * e - this.o[0], f[k][2] * (1 - e) + f[k + 1][2] * e - this.o[2], -(f[k][1] * (1 - e) + f[k + 1][1] * e - this.o[1])]; }; for (let k = 0; k < 5; k++) { const p = K(k / 5), q = K((k + 1) / 5), sag = (t: number) => 5.75 + .85 * 4 * (t - .5) ** 2; wire.push(p[0], p[1] + 5.3, p[2], q[0], q[1] + 5.3, q[2], p[0], p[1] + sag(k / 5), p[2], q[0], q[1] + sag((k + 1) / 5), q[2]); } } li = i; } } this.flush();
    if (wire.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3)); const m = new THREE.LineBasicMaterial({ color: 0x2c2e30 }); this.own.push(g, m); this.group.add(new THREE.LineSegments(g, m)); }
  }
  /** Columns between the tracks, every `step` metres. */
  private columns(a0: number, a1: number, d0: number, d1: number, step: number, top: number) {
    for (let a = a0; a <= a1; a += this.q === 'low' ? step * 2 : step) { const T = [d0 - 2.4, ...this.S.row(a).filter(t => t > d0 - 1 && t < d1 + 1), d1 + 2.4]; let last = -1e9; for (let i = 0; i + 1 < T.length; i++) { const d = (T[i] + T[i + 1]) / 2; if (T[i + 1] - T[i] < 4.9 || d < d0 + .6 || d > d1 - .6 || d - last < 6 || !this.S.clear(a, d, 2.3)) continue; last = d; this.block('conc', a, d, -.9, .75, top + .9, 1.1, CONC); this.block('paint', a, d, -.4, .8, 1.5, 1.15, hex(0xb8a24a)); this.block('conc', a, d, top - .45, 1.5, .45, 1.6, SOFF); } }
  }
  /** Station slab, street bridges and the car park deck over the southern throat. */
  private covered() {
    const y = 6.15, E = (a: number) => (a < 340 ? -84 : a < 352 ? -62 : -30), hi = this.q !== 'low';
    // the slab itself, in the steps of the building's outline
    this.run('conc', 326.5, 340, -84, 88.5, y, 7.3, CONC, { under: SOFF }); this.run('conc', 340, 352, -62, 88.5, y, 7.3, CONC, { under: SOFF }); this.run('conc', 352, 450, -30, 88.5, y, 7.3, CONC, { under: SOFF }); this.run('conc', 450, 485, -38, 10.6, y, 7.05, CONC, { under: SOFF, top: ASPH });
    for (let a = 332; a < 485; a += 12) { const [l, r] = a < 450 ? [E(a), 88.5] : [-38, 10.6]; this.run('conc', a - .4, a + .4, l, r, y - .42, y + .01, hex(0x9d9a92), { step: 2 }); }
    this.flush(); this.columns(332, 446, -30, 88, 12, y); this.columns(332, 346, -84, -30, 12, y); this.columns(456, 482, -38, 10.6, 12, y); this.run('conc', 326.5, 453, 88, 89, -1.4, 7.3, DARKC);
    // strip lights along the walkways between the tracks
    for (let a = 330; a < 484; a += 9) for (let i = 0, T = this.S.row(a); i + 1 < T.length; i++) { const d = (T[i] + T[i + 1]) / 2; if (T[i + 1] - T[i] < 4.9 || d < (a < 450 ? E(a) + 2 : -37) || d > (a < 450 ? 87 : 9.5) || (!hi && i % 2)) continue; this.block('glow', a, d, y - .62, .16, .07, 2, [1.5, 1.55, 1.5]); }
    // parking floors above, seen by trains from the south
    this.run('conc', 449.6, 450, -30, 88.5, 7.3, 8.35, WHITE); this.run('conc', 338, 446, -28, 82, 10.3, 11.5, WHITE, { top: ASPH }); this.run('paint', 345, 438, -22, 76, 7.3, 10.3, hex(0x2c2f31)); for (let d = -26; d < 82; d += 9) this.block('conc', 445, d, 7.3, .6, 3, .6, CONC); this.run('conc', 352, 450, -30, -29.6, 7.3, 8.3, WHITE);
    for (const d of [-6, 22, 56]) this.block('conc', 392, d, 11.5, 8, 3.1, 14, hex(0xa9604c)); for (const [a0, a1, d0, d1] of [[484.7, 485, -38, 10.6], [450, 485, -38, -37.7], [450, 485, 10.3, 10.6]]) this.run('conc', a0, a1, d0, d1, 7.05, 8.05, WHITE);
    // the two carriageways and the footbridge of Calle de la Hiedra over the high-speed tracks
    for (const [a0, a1] of [[357, 369], [373, 384.5], [388, 391]]) { this.run('conc', a0, a1, -104, -29.5, 6.3, 7.35, CONC, { top: a1 - a0 > 5 ? ASPH : CONC, under: SOFF, step: 6 }); for (const a of [a0, a1 - .3]) { this.run('conc', a, a + .3, -104, -29.5, 7.35, 7.95, WHITE); this.run('paint', a + .1, a + .2, -104, -29.5, 8.35, 8.43, STEEL); } for (const d of [-101, ...[-94, -88, -82, -76, -70, -66, -60, -55, -44, -42].filter(x => this.S.clear((a0 + a1) / 2, x, 2.6)).filter((x, i, l) => !i || x - l[i - 1] > 9)]) this.run('conc', a0 + .6, a1 - .6, d - .5, d + .5, -1.2, 6.31, CONC); }
    this.run('conc', 352, 420, -106, -105, -1.4, 7.4, DARKC); this.flush();
    // retaining walls that go down with the ground beyond the building
    const w = (a: number) => this.S.span(Math.min(700, a))[1] + 6.2, z = (a: number) => lerpT([[453, 5.4], [500, 3.4], [600, 1.7], [760, 1.5]], a); this.run('conc', 453, 760, a => w(a), a => w(a) + .5, -1.6, z, CONC); this.run('conc', 453, 760, a => w(a) - .08, a => w(a) + .62, a => z(a), a => z(a) + .16, WHITE);
    const l = (a: number) => this.S.span(Math.min(740, a))[0] - 6.4, v = (a: number) => lerpT([[420, 3.6], [540, 2.4], [640, .9], [740, .9]], a); this.run('conc', 420, 740, a => l(a) - .5, a => l(a), -1.6, v, CONC); this.run('conc', 420, 740, a => l(a) - .62, a => l(a) + .08, a => v(a), a => v(a) + .16, WHITE); this.flush();
  }
  /** Concrete front with an opening of half-width w and height h round `mid`. */
  private front(a: number, mid: number, w: number, h: number, d0: number, d1: number, top: number, dir = 1) {
    const s = dir > 0 ? 0 : -1, A = a + s, B = a + s + 1; this.run('conc', A, B, d0, mid - w, -1.5, top, CONC); this.run('conc', A, B, mid + w, d1, -1.5, top, CONC); this.run('conc', A, B, mid - w, mid + w, h, top, CONC); for (const g of [-1, 1]) { const x = mid + g * w; this.prism('conc', [[A, x], [B, x], [B, x - g * .8], [A, x - g * .8]], h - .5, h + .01, CONC); } // haunches
    this.run('conc', A - .15, B + .15, d0 - .15, d1 + .15, top, top + .28, WHITE); for (let d = d0; d <= d1; d += 1.8) this.block('paint', a + dir * .3, d, top + .28, .06, 1.05, .06, STEEL); for (const y of [.75, 1.3]) this.run('paint', a + dir * .3 - .03, a + dir * .3 + .03, d0, d1, top + y, top + y + .05, STEEL);
  }
  /** Mouths of the two tunnels to Nuevos Ministerios and of the high-speed one. */
  private mouths() {
    const bore = (mid: (a: number) => number, a1: number, w: number, tr: number[], slab: RGB, near = 1e9) => { const l = (a: number) => mid(a) - w, r = (a: number) => mid(a) + w; this.run('conc', NEW, a1, a => l(a) - .6, l, -1.4, 6.5, DARKC); this.run('conc', NEW, a1, r, a => r(a) + .6, -1.4, 6.5, DARKC); this.run('conc', NEW, a1, a => l(a) - 5, a => Math.min(near, r(a) + 5), 6.45, 7.3, SOFF, { top: hex(0x8d8768) }); this.run('conc', NEW, a1, l, r, -.6, -.22, slab); this.run('paint', a1 - .3, a1, l, r, -.3, 6.5, BLACK);
      for (const t of tr) for (const g of [-.87, .87]) this.run('paint', NEW - 6, a1, a => mid(a) + t + g - .04, a => mid(a) + t + g + .04, -.22, 0, RUST, { top: hex(0xb9bcc0) }); for (let a = NEW + 12; a < a1 - 6; a += 16) this.block('glow', a, l(a) + .12, 3, .08, .12, 1, [.95, 1, 1]); for (const g of [-1, 1]) this.run('conc', NEW, a1, a => mid(a) + g * (w - .45) - .45, a => mid(a) + g * (w - .45) + .45, -.5, .25, DARKC); };
    bore(newMid, 838, 4.9, [-2, 2], hex(0x9c988f)); bore(aveMid, 822, 4.5, [-2, 2], hex(0xaaa69c), -8.3); this.front(NEW, newMid(NEW), 4.9, 6.2, 24, 48, 8.4); this.front(NEW, aveMid(NEW), 4.5, 6.2, -28, -7.4, 8.4);
    // the older mouth, set back between the other two: retaining walls and cover; the opening itself is part of the line
    this.run('conc', NEW, S0 + 1, -8.2, -7.4, -1.5, 8.4, CONC); this.run('conc', NEW, S0 + 1, -8.35, -7.25, 8.4, 8.68, WHITE); this.run('conc', S0 + .9, 838, -10, 14, 6.9, 7.4, SOFF, { top: hex(0x8d8768) });
    const h = (a: number) => lerpT([[768, 1.4], [S0, 8.4]], a); this.run('conc', 768, S0 + 1, 10.6, 11.3, -1.5, h, CONC); this.run('conc', 768, S0 + 1, 10.45, 11.45, h, a => h(a) + .25, WHITE); this.run('conc', S0, S0 + 1, 7.5, 24, -1.5, 8.4, CONC); this.run('conc', S0 - .1, S0 + 1.1, -8.3, 24, 8.68, 8.95, WHITE);
    const g = (a: number) => lerpT([[752, 1.2], [NEW, 8.4]], a); for (const d of [24, 47.4]) this.run('conc', 748, NEW, d, d + .6, -1.5, g, CONC); this.run('conc', 748, NEW, -28, -27.4, -1.5, g, CONC); this.flush();
  }
  /** M-30: three skew decks on wall piers, with daylight between them. */
  private motorway() {
    const at = (k: number, d: number): [number, number] => [k + skew(d), d], sl = (k0: number, k1: number, d0: number, d1: number): [number, number][] => [at(k0, d0), at(k1, d0), at(k1, d1), at(k0, d1)], ref = -1045;
    for (const [k0, k1] of M30) {
      this.prism('conc', sl(k0, k1, -34, 40), 6.2, deckTop, CONC, { top: ASPH, under: SOFF, ref }); for (let k = k0 + 1.6; k < k1; k += 3.1) this.prism('conc', sl(k - .3, k + .3, -17, 21), 5.75, 6.22, hex(0xa39f95), { ref }); for (const k of [k0, k1 - .35]) { this.prism('conc', sl(k, k + .35, -34, 40), deckTop, deckTop + .75, WHITE, { ref }); this.prism('paint', sl(k + .12, k + .22, -34, 40), deckTop + 1.05, deckTop + 1.13, STEEL, { ref }); }
      for (let k = k0 + 3.6; k < k1 - 2; k += 3.6) for (let d = -33; d < 39; d += 9) this.prism('paint', sl(k - .06, k + .06, d, d + 3.5), deckTop, deckTop + .02, WHITE, { ref });
      for (const d of [-9.4, 13.2]) for (let k = k0 + 2.4; k < k1 - 1; k += 5) this.prism('conc', sl(k - .8, k + .8, d - .45, d + .45), -1.2, 5.8, CONC, { ref }); for (const [d0, d1] of [[-34, -17], [21, 40]]) this.prism('conc', sl(k0, k1, d0, d1), -1.6, 6.21, DARKC, { ref }); }
    this.flush();
  }
  /** Straight walls beside the line on both sides of the box underpass, with a cover over its ends. */
  private box() {
    const L = -8.6, R = 4.8; for (const [a0, a1, H] of [[N0, -1100, [[N0, 8.2], [-1100, 3.4]]], [-1100 as number, -1096, [[-1100, 3.4], [-1096, 3]]], [-1860, N1, [[-1860, .4], [-1760, 1.6], [-1600, 3], [-1425, 3.6], [N1, 8.2]]]] as [number, number, number[][]][]) { const y = (a: number) => lerpT(H, a); for (const [d, g] of [[L, -1], [R, 1]]) { const rr = a0 > -1200 && g > 0 ? 7.6 : 0; const l = d + rr + (g < 0 ? -.55 : 0); this.run('conc', a0, a1, l, l + .55, -1.6, y, CONC); this.run('conc', a0, a1, l - .1, l + .65, y, a => y(a) + .18, WHITE); } }
    for (const [a0, a1] of [[N0 - 19, N0 - .9], [N1 + .9, N1 + 19]]) this.run('conc', a0, a1, -20, 16, 6.95, 7.5, SOFF, { top: hex(0x8d8768) });
    for (const a of [N0, N1]) { const s = a === N0 ? -1 : 0; this.run('conc', a + s, a + s + 1, -22, -9, -1.5, 8.2, CONC); this.run('conc', a + s, a + s + 1, a === N0 ? 5 : 5, 18, -1.5, 8.2, CONC); this.run('conc', a + s - .1, a + s + 1.1, -22, 18, 8.2, 8.45, WHITE); for (let d = -22; d <= 18; d += 1.8) this.block('paint', a, d, 8.45, .06, 1, .06, STEEL); for (const y of [9, 9.4]) this.run('paint', a - .03, a + .03, -22, 18, y, y + .05, STEEL); } this.flush();
  }
  /** Relay huts, cabinets, lighting masts, point machines, signals, troughs and fences. */
  private fittings() {
    const S = this.S, r = rng(31), hi = this.q === 'high';
    for (const [a0, a1] of [[-985, -345], [490, 772]]) {
      for (let a = a0, i = 0; a < a1; a += 48, i++) { const [l, u] = S.span(a); for (const d of [l - 5.6, u + 5.4, ...(hi ? [this.gap(a, l, u, 7)] : [])]) { if (d === null || !S.clear(a, d, 2.4)) continue; const H = 14; this.block('paint', a, d, -.8, .26, H, .26, STEEL); this.block('conc', a, d, -.9, 1, .5, 1, CONC); this.block('paint', a, d, H - 1, 2.2, .12, .5, STEEL); for (const o of [-.75, 0, .75]) { this.block('paint', a, d + o, H - .88, .5, .32, .42, GREY); this.block('lamp', a, d + o, H - 1.0, .4, .1, .34, WHITE); } } }
      for (let a = a0 + 14; a < a1; a += 31) { const [l, u] = S.span(a), d = r() < .5 ? l - 4.9 : u + 4.8; if (!S.clear(a, d, 2.5)) continue; const n = 1 + (r() * 3 | 0); for (let i = 0; i < n; i++) this.block('paint', a + i * 1.15, d, -.7, .55, 1.45, .9, r() < .3 ? GREEN : WHITE); }
      this.flush();
      // colour light signals on posts between the tracks
      for (let a = a0 + 60; a < a1 - 20; a += hi ? 67 : 134) { const T = S.row(a); for (let i = 0; i + 1 < T.length; i += 2) { const d = (T[i] + T[i + 1]) / 2; if (T[i + 1] - T[i] < 4.7 || T[i] > -2 && T[i] < 1 || !S.clear(a, d, 2.1)) continue; const f = i % 4 ? 1 : -1; this.block('paint', a, d, -.5, .13, 4.2, .13, STEEL); this.block('paint', a, d, 3.4, .46, 1.3, .16, BLACK); this.block('glow', a + f * .1, d, 3.62, .17, .17, .03, i % 6 ? [2, .12, .06] : [.1, 1.6, .5]); this.block('paint', a, d, 1.8, .4, .5, .06, WHITE); } }
      // concrete cable troughs and the fence along the edge
      for (let a = a0; a < a1 - 10; a += 10) { const [l, u] = S.span(a), [l2, u2] = S.span(a + 10); for (const [x, y] of [[l - 3.9, l2 - 3.9], [u + 3.9, u2 + 3.9]]) { if (Math.abs(x - y) > 5) continue; this.run('conc', a, a + 10, b => x + (y - x) * (b - a) / 10 - .25, b => x + (y - x) * (b - a) / 10 + .25, -.8, -.48, CONC); const e = x < 0 ? -2.9 : 2.9; if (a > 740) continue; const F = (b: number) => x + (y - x) * (b - a) / 10 + e; for (const b of [a, a + 3.3, a + 6.6]) this.block('conc', b, F(b), -.9, .11, 2.6, .11, CONC); for (const h of [.1, .7, 1.25, 1.6]) this.run('paint', a, a + 10, b => F(b) - .012, b => F(b) + .012, h, h + .025, GREY); } }
      this.flush();
    }
    for (const [a, d, w, l] of [[-930, 38, 3.2, 9], [-655, 44, 3, 7], [-430, 57, 3, 8], [-440, -30, 2.8, 6], [520, 0, 0, 0], [560, 31, 3, 8], [668, 17, 2.8, 7], [712, 17, 2.6, 4], [726, -30, 3, 9]] as number[][]) { if (!w || !S.clear(a, d, w / 2 + 2.2)) continue; this.block('conc', a, d, -.9, w, 3.4, l, hex(0xc9bfa9)); this.block('conc', a, d, 2.5, w + .5, .22, l + .5, WHITE); this.block('paint', a - l / 4, d, -.6, w + .06, 2.1, .95, GREEN); this.block('paint', a + l / 4, d, 1.2, w + .06, .6, .9, GREY); } this.flush();
  }
  /** Middle of the widest gap between tracks, when it is at least `min` wide. */
  private gap(a: number, l: number, u: number, min: number) { const T = this.S.row(a); let b = min, d: number | null = null; for (let i = 0; i + 1 < T.length; i++) if (T[i] >= l && T[i + 1] <= u && T[i + 1] - T[i] > b) { b = T[i + 1] - T[i]; d = (T[i] + T[i + 1]) / 2; } return d; }
  /** Follows the track that passes (a, d) for b metres. */
  private trace(a: number, d: number, b: number) { const P: [number, number][] = [], s = Math.sign(b); let x = d, m = 0; for (let i = 0; i <= Math.abs(b); i += 5) { const T = this.S.row(a + i * s), g = x + m, n = T.reduce((p, t) => (Math.abs(t - g) < Math.abs(p - g) ? t : p), 1e9); if (Math.abs(n - g) > 1.2) break; if (i) m = Math.max(-1, Math.min(1, n - x)); x = n; P.push([a + i * s, x]); } return P; }
  /** Works train in the sidings: hoppers, flat wagons with sleepers and a tamping machine. */
  private wagons() {
    const put = (a: number, d: number, n: number, kind: (i: number) => number) => { const P = this.trace(a, d, n * 15 + 10), D = (x: number) => { const u = Math.max(0, Math.min(P.length - 1.001, (x - a) / 5)), i = u | 0; return P[i][1] * (1 - u + i) + P[Math.min(P.length - 1, i + 1)][1] * (u - i); }; for (let i = 0; i < n; i++) { const c = a + 9 + i * 15; if (c + 7.5 > a + P.length * 5 - 5) break; const k = kind(i), R = (x: number, o: number, y: number, w: number, h: number, l: number, col: RGB) => this.block('paint', c + x, D(c + x) + o, y, w, h, l, col);
      for (const b of [-4.6, 4.6]) { R(b, 0, .35, 2, .5, 2.6, GREY); for (const w of [-.9, .9]) for (const g of [-.8, .8]) R(b + w, g, 0, .14, .9, .85, RUST); } R(0, 0, .95, 2.5, .3, 13, GREY); for (const e of [-6.8, 6.8]) for (const g of [-.88, .88]) R(e, g, 1, .4, .35, .5, BLACK);
      if (k === 0) { R(0, 0, 2, 2.9, 1.7, 11.6, hex(0x8c5a3a)); R(0, 0, 1.25, 1.5, .8, 9, hex(0x6f4a34)); R(0, 0, 3.7, 2.5, .15, 11, hex(0x9a9184)); for (let x = -5.4; x <= 5.4; x += 1.8) for (const g of [-1.48, 1.48]) R(x, g, 2, .08, 1.7, .1, hex(0x754a30)); } else if (k === 1) { for (let y = 0; y < 3; y++) for (let x = -5.5; x < 5.6; x += .62) R(x, 0, 1.3 + y * .34, 2.6, .2, .26, CONC); } else { R(1.5, 0, 1.25, 2.8, 2.3, 8.4, YEL); R(-5, 0, 1.25, 2.8, 2.6, 2.6, YEL); R(-5.4, 0, 2.5, 2.86, .9, 1.9, BLACK); R(1.5, 0, 2.6, 2.86, .5, 6, hex(0x33383b)); R(1.5, 0, 3.55, 2.2, .3, 7, GREY); R(-2.7, 0, .5, 2.4, 1.6, 1.8, hex(0x3a3d40)); } } };
    put(-668, this.near(-668, 28), 6, i => (i < 4 ? 0 : 1)); put(-640, this.near(-640, 36), 4, i => (i === 0 ? 2 : 1)); this.flush(); put(-690, this.near(-690, 24), 5, () => 0); this.flush();
  }
  private near(a: number, d: number) { return this.S.row(a).reduce((p, t) => (Math.abs(t - d) < Math.abs(p - d) ? t : p), 1e9); }
  /** Commuter trains stabled in the yard. */
  private stabled() {
    if (this.q === 'low') return; const L: Stand[] = [], P: [number, number][][] = [];
    for (const [a, d, kind, dir] of [[-600, 47, 'civia', 1], [-560, 32, 's446', -1], [-690, 32, 'civia', 1], [-500, -73, 'civia', -1], [-560, -24, 's446', 1]] as [number, number, Stand['kind'], number][]) { const len = kind === 'civia' ? 98 : 76, t = this.trace(a, this.near(a, d), len + 10); if (t.length * 5 < len + 8) continue; P.push(t); L.push({ kind, d: P.length - 1, a: a + 5 + len / 2, dir }); }
    if (!L.length) return; this.yard = new Standing(L, { at: (i, y, a, o) => { const T = P[i], u = Math.max(0, Math.min(T.length - 1.001, (a - T[0][0]) / 5)), k = u | 0, w = u - k, d = T[k][1] * (1 - w) + T[k + 1][1] * w, p = this.v(a, d, y); o[0] = p[0]; o[1] = p[1]; o[2] = p[2]; } }, this.q, this.dark); this.group.add(this.yard.group);
  }
  rebase(o: THREE.Vector3) { this.group.position.set(this.o[0] - o.x, this.o[2] - o.y, -this.o[1] - o.z); }
  tick(night: number, a: number | null) { this.group.visible = a !== null; if (a === null) return; this.dark.value = night; const k = .25 + night * 1.6; this.lamp.color.setRGB(k, k * .97, k * .88); this.yard?.update(); }
  dispose() { this.yard?.dispose(); for (const o of this.own) o.dispose(); this.group.removeFromParent(); }
}
