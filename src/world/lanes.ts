// Where other trains can run: the mapped side tracks joined into long lanes that never come near the player's track or one another.
import type { Route } from './route';

export interface Pt { x: number; y: number; z: number; s: number }
export interface Nb { pts: Pt[]; tunnel: boolean; /** Metre gauge: none of the trains here fit it. */ narrow?: boolean }
export interface Lane {
  n: number; x: Float64Array; y: Float64Array; z: Float64Array; /** Route metres beside each point. */ s: Float64Array; /** Metres along the lane. */ d: Float64Array; tun: Uint8Array; /** Metres right of the player's track. */ lat: Float32Array; len: number;
  /** 1: trains run the way the player does, -1: the other way. */ dir: 1 | -1; hs: boolean; /** Fastest the curves allow, m/s. */ v: Float32Array;
  /** Cant of the track as a slope to its right. */ k: Float32Array | null;
  /** Platforms: middle and length, in lane metres. */ stops: { d: number; len: number }[];
}
/** Least distance between middles of tracks for two trains to pass, and what a lane is moved out to where the map draws it closer. */
const NEAR = 3.2, CELL = 12, EASE = .35;
class Near {
  private m = new Map<number, number[]>(); private key(x: number, z: number) { return Math.floor(x / CELL) * 100003 + Math.floor(z / CELL); }
  seg(ax: number, ay: number, az: number, bx: number, by: number, bz: number) { const c = new Set<number>(); for (const [x, z] of [[ax, az], [bx, bz], [(ax + bx) / 2, (az + bz) / 2]]) for (const u of [-NEAR, NEAR]) for (const w of [-NEAR, NEAR]) c.add(this.key(x + u, z + w)); for (const k of c) { let l = this.m.get(k); if (!l) this.m.set(k, l = []); l.push(ax, ay, az, bx, by, bz); } }
  line(P: { x: number; y: number; z: number }[]) { for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], k = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 10)); for (let j = 0; j < k; j++) { const f = (t: number) => [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t], u = f(j / k), v = f((j + 1) / k); this.seg(u[0], u[1], u[2], v[0], v[1], v[2]); } } }
  /** Metres to the nearest line on the same level. */
  at(x: number, y: number, z: number) { const l = this.m.get(this.key(x, z)); let b = 1e9; if (l) for (let i = 0; i < l.length; i += 6) { const ux = l[i + 3] - l[i], uz = l[i + 5] - l[i + 2], q = ux * ux + uz * uz || 1, k = Math.max(0, Math.min(1, ((x - l[i]) * ux + (z - l[i + 2]) * uz) / q)); if (Math.abs(l[i + 1] + (l[i + 4] - l[i + 1]) * k - y) > 4.5) continue; const e = Math.hypot(l[i] + ux * k - x, l[i + 2] + uz * k - z); if (e < b) b = e; } return b; }
}
/** Stations where trains already stand on the outer tracks. */
const BUSY = /^(Atocha|Chamartín|Príncipe Pío|Villalba|El Escorial|Vallecas)/;
/** Join pieces end to end, longest run first, and leave out what comes too close to a track already taken. */
export function lanes(r: Route, nb: Nb[], keep: { x: number; y: number; z: number }[][] = [], fast: { x: number; y: number; z: number }[][] = []): { run: Lane[]; side: Lane[] } {
  const least = r.metro ? 2.6 : NEAR - EASE, room = r.metro ? 2.85 : NEAR, near = new Near(), own: Pt[] = []; for (let i = 0; i < r.n; i++) own.push({ x: r.X[i], y: r.Y[i], z: r.Z[i], s: i * r.d.step }); near.line(own); for (const k of keep) near.line(k); for (const k of fast) near.line(k);
  interface P { p: Pt[]; t: boolean; len: number; best: number; next: number }
  // the pieces of a line are cut where the route's flags change; each runs forwards
  const S: P[] = []; for (const t of nb) { let p = t.pts; if (p.length < 2) continue; if (p[0].s > p[p.length - 1].s) p = [...p].reverse(); let len = 0; for (let i = 1; i < p.length; i++) len += Math.hypot(p[i].x - p[i - 1].x, p[i].z - p[i - 1].z); if (len > 1) S.push({ p, t: t.tunnel, len, best: 0, next: -1 }); }
  const head = new Map<string, number[]>(), kk = (x: number, z: number) => `${Math.round(x / 2)},${Math.round(z / 2)}`; S.forEach((s, i) => { const a = s.p[0], k = kk(a.x, a.z), l = head.get(k); if (l) l.push(i); else head.set(k, [i]); });
  const used = new Uint8Array(S.length), way = (a: Pt, b: Pt) => Math.atan2(b.z - a.z, b.x - a.x), link = (i: number) => { const p = S[i].p, e = p[p.length - 1], w = way(p[Math.max(0, p.length - 3)], e), o: [number, number][] = []; for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) for (const j of head.get(kk(e.x + u * 2, e.z + v * 2)) ?? []) { if (j === i) continue; const q = S[j].p, g = Math.hypot(q[0].x - e.x, q[0].z - e.z), t = Math.abs(((way(q[0], q[Math.min(2, q.length - 1)]) - w + 9.4248) % 6.2832) - 3.1416); if (g < 1.6 && t < .16 && Math.abs(q[0].y - e.y) < 1.5) o.push([j, t]); } return o; };
  const L = S.map((_, i) => link(i)), run: Lane[] = [], side: Lane[] = [], order = S.map((_, i) => i).sort((a, b) => S[b].p[0].s - S[a].p[0].s);
  const flat = (p: Pt) => { const f = r.frame(Math.max(0, Math.min(r.length, p.s))); return (p.x - f.p.x) * f.r.x + (p.z - f.p.z) * f.r.z; };
  const make = (P: (Pt & { t: boolean })[], still = false): Lane => {
    const n = P.length, o: Lane = { n, x: new Float64Array(n), y: new Float64Array(n), z: new Float64Array(n), s: new Float64Array(n), d: new Float64Array(n), tun: new Uint8Array(n), lat: new Float32Array(n), v: new Float32Array(n), len: 0, dir: -1, hs: false, k: null, stops: [] };
    /* a few centimetres outwards where the map has the pair too close */ if (!still) { const by = P.map(p => { const w = flat(p); return Math.abs(w) < room + .02 ? (room + .02 - Math.abs(w)) * Math.sign(w) : 0; }); if (by.some(b => b)) { const top = by.map((_, i) => { let m = 0; for (let j = Math.max(0, i - 4); j <= Math.min(n - 1, i + 4); j++) if (Math.abs(by[j]) * (1 - Math.abs(j - i) / 9) > Math.abs(m)) m = by[j] * (1 - Math.abs(j - i) / 9); return m; }); P = P.map((p, i) => { const f = r.frame(Math.max(0, Math.min(r.length, p.s))); return { ...p, x: p.x + f.r.x * top[i], z: p.z + f.r.z * top[i] }; }); } }
    P.forEach((p, i) => { o.x[i] = p.x; o.y[i] = p.y; o.z[i] = p.z; o.s[i] = p.s; o.tun[i] = p.t ? 1 : 0; o.lat[i] = flat(p); if (i) o.d[i] = o.d[i - 1] + Math.hypot(p.x - P[i - 1].x, p.z - P[i - 1].z); }); o.len = o.d[n - 1];
    if (!still && !r.metro) { const k = new Float32Array(n); for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], h = Math.hypot(b.x - a.x, b.z - a.z) || 1; k[i] = r.lean(P[i], (b.x - a.x) / h, (b.z - a.z) / h); } if (k.some(v => v)) o.k = k; }
    for (let i = 0; i < n; i++) { let a = i, b = i; while (a > 0 && o.d[i] - o.d[a] < 25) a--; while (b < n - 1 && o.d[b] - o.d[i] < 25) b++; const w = (j: number, k: number) => Math.atan2(o.z[k] - o.z[j], o.x[k] - o.x[j]), c = a < i && b > i ? Math.abs(((w(i, b) - w(a, i) + 9.4248) % 6.2832) - 3.1416) / ((o.d[b] - o.d[a]) / 2) : 0; o.v[i] = Math.min(75, Math.sqrt(1.3 / Math.max(1e-5, c))); }
    return o;
  };
  for (;;) {
    // longest chain left: pieces run up the line, so later ones are settled first
    let top = -1; for (const i of order) { if (used[i]) continue; S[i].best = S[i].len; S[i].next = -1; for (const [j, t] of L[i]) if (!used[j] && S[j].p[0].s >= S[i].p[0].s && S[j].best * (1 - t) + S[i].len > S[i].best) { S[i].best = S[j].best * (1 - t) + S[i].len; S[i].next = j; } if (top < 0 || S[i].best > S[top].best) top = i; }
    if (top < 0 || S[top].best < 120) break; const pts: (Pt & { t: boolean })[] = [];
    for (let i = top; i >= 0; i = S[i].next) { used[i] = 1; for (const p of S[i].p) { const l = pts[pts.length - 1]; if (!l || Math.hypot(p.x - l.x, p.z - l.z) > .8) pts.push({ ...p, t: S[i].t }); } }
    // steps in height where pieces meet are spread out
    for (let k = 0; k < 3; k++) for (let i = 1; i + 1 < pts.length; i++) if (Math.abs(pts[i + 1].y - pts[i].y) > .06 * Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].z - pts[i].z)) pts[i].y = (pts[i - 1].y + pts[i].y * 2 + pts[i + 1].y) / 4;
    const busy = (p: Pt) => { const l = Math.abs(flat(p)); return l > 6.5 && r.stations.some(s => BUSY.test(s.name) && Math.abs(s.s - p.s) < 330); };
    let a = -1; for (let i = 0; i <= pts.length; i++) { const p = pts[i], ok = p && near.at(p.x, p.y, p.z) >= least && !busy(p); if (ok && a < 0) a = i; if (!ok && a >= 0) { if (i - a > 4) { const l = make(pts.slice(a, i)); if (l.len > 700) run.push(l); else if (l.len > 125) side.push(l); if (l.len > 125) near.line(pts.slice(a, i)); } a = -1; } }
  }
  const beside = (p: { x: number; z: number }) => { let b = 1e18, k = 0; for (let j = 0; j < r.n; j += 2) { const e = (r.X[j] - p.x) ** 2 + (r.Z[j] - p.z) ** 2; if (e < b) { b = e; k = j; } } return k * r.d.step; };
  // every second track runs the other way, counted from the player's
  const at = new Map<number, number[]>(); for (const l of run) for (let i = 0; i < l.n; i += 2) { const k = Math.round(l.s[i] / 30), q = at.get(k); if (q) q.push(l.lat[i]); else at.set(k, [l.lat[i]]); }
  for (const l of run) { let v = 0; for (let i = 0; i < l.n; i += 2) { const w = l.lat[i], q: number[] = []; for (const o of at.get(Math.round(l.s[i] / 30)) ?? []) if (o * w > 0 && Math.abs(o) < Math.abs(w) - 1.5 && !q.some(e => Math.abs(e - o) < 1.5)) q.push(o); v += q.length % 2 ? 1 : -1; } l.dir = v > 0 ? 1 : -1; plats(r, l); }
  for (const f of fast) { if (f.length < 9) continue; const l = make(f.map(p => ({ ...p, s: beside(p), t: false })), true); l.hs = true; l.dir = 1; run.push(l); }
  return { run, side };
}
/** Platforms beside a lane. */
function plats(r: Route, l: Lane) {
  for (const st of r.stations) { let k = -1; for (let i = 0; i < l.n; i++) if (Math.abs(l.s[i] - st.s) < 40 && (k < 0 || Math.abs(l.s[i] - st.s) < Math.abs(l.s[k] - st.s))) k = i; if (k < 0) continue; const w = l.lat[k], p = st.plats.find(q => { const c = (q[0] + q[1]) / 2; return Math.abs(c - st.s) < 80 && [q[2], q[3]].some(e => Math.abs(e - w) > .8 && Math.abs(e - w) < 2.6); }); if (!p) continue; const m = (p[0] + p[1]) / 2; let i = k; while (i > 0 && l.s[i] > m) i--; while (i + 1 < l.n && l.s[i] < m) i++; l.stops.push({ d: l.d[i], len: p[1] - p[0] }); }
}
export type Kind = 'civia' | 's446' | 'r450' | 'md' | 's130' | 'ic' | 'avant' | 's103' | 's102' | 's112' | 'avlo' | 'ouigo' | 'iryo' | 'metro';
export interface Run { lane: Lane; dir: 1 | -1; kind: Kind; units: number; len: number; /** Lane metres of the front. */ d: number; v: number; top: number; next: number; dwell: number; /** Commuter trains call everywhere. */ calls: boolean; id: number; hint: number; age: number }
/** Position on a lane; `o` keeps the segment last used. */
export function along(l: Lane, d: number, out: { x: number; y: number; z: number }, o: { hint: number }) {
  let i = Math.min(l.n - 2, Math.max(0, o.hint)); while (i > 0 && l.d[i] > d) i--; while (i + 2 < l.n && l.d[i + 1] < d) i++; o.hint = i; const k = (d - l.d[i]) / (l.d[i + 1] - l.d[i]), sm = (a: Float64Array) => { const p1 = a[i], p2 = a[i + 1], p0 = i ? a[i - 1] : 2 * p1 - p2, p3 = i + 2 < l.n ? a[i + 2] : 2 * p2 - p1; return p1 + .5 * k * (p2 - p0 + k * (2 * p0 - 5 * p1 + 4 * p2 - p3 + k * (3 * (p1 - p2) + p3 - p0))); };
  out.x = sm(l.x); out.y = l.y[i] + (l.y[i + 1] - l.y[i]) * k; out.z = sm(l.z); return i;
}
export interface Now { s: number; v: number; time: number; x: number; y: number; z: number }
export interface Opts { double: boolean; weekend: boolean; low: boolean; lengths: (k: Kind) => number; /** Classes on the high-speed tracks, and of regional and long-distance trains on the others. */ fast: Kind[]; slow: Kind[]; r450: boolean; rnd?: () => number }
const SEE = 1250, SEE_T = 750;
/** Which trains run, where and how fast. Knows nothing of drawing, so it can be run for an hour in a test. */
export class Plan {
  readonly runs: Run[] = []; readonly parked: { lane: Lane; kind: Kind; units: number; d: number; dir: 1 | -1; len: number; hint: number }[] = []; private wait = { opp: 0, same: 0, hs: 0 }; private ids = 0; private last = NaN; private R: () => number; private fresh = true; /** Spawned since the start, by reason, for checks. */ readonly count = { opp: 0, same: 0, hs: 0 };
  private r: Route; get metro() { return this.r.metro; }
  constructor(readonly route: Route, readonly lanes: Lane[], side: Lane[], readonly o: Opts) {
    this.r = route;
    this.R = o.rnd ?? Math.random; const r = route; if (r.metro) return; let k = 0; // trains put away on sidings, always the same ones
    for (const l of side) { const m = l.n >> 1; if (Math.abs(l.lat[m]) < 7.5 || l.tun.some(t => t)) continue; k++; /* the big stations have their own standing trains */ if (r.stations.some(s => Math.abs(s.s - l.s[m]) < (/^(Atocha|Chamartín)/.test(s.name) ? 1300 : BUSY.test(s.name) ? 420 : 130)) || this.parked.filter(p => Math.hypot(p.lane.x[p.lane.n >> 1] - l.x[m], p.lane.z[p.lane.n >> 1] - l.z[m]) < 1000).length > (o.low ? 0 : 2)) continue; const kind: Kind = k % 4 === 3 && o.slow.includes('md') ? 'md' : k % 2 ? 'civia' : 's446', L = o.lengths(kind); if (l.len < L + 24 || k % 5 === 4) continue; const n = l.len > 2 * L + 30 && kind !== 'md' && k % 3 === 0 ? 2 : 1; this.parked.push({ lane: l, kind, units: n, len: n * L, d: (l.len + n * L) / 2, dir: 1, hint: l.n >> 1 }); }
  }
  private peak(t: number) { const h = t / 3600 % 24; return (h > 6.5 && h < 9.5) || (h > 14 && h < 16) || (h > 17 && h < 21) ? 1 : h < 5.5 ? 3 : 2; }
  private pick(hs: boolean): [Kind, number] {
    const o = this.o, r = this.R(), any = (k: Kind[]) => k[Math.floor(this.R() * k.length)]; if (this.r.metro) return ['metro', 1]; if (hs) return [any(o.fast), 1];
    const c10 = this.r.line === 'C-10'; if (o.slow.length && r < (/^(C-8|Reg)/.test(this.r.line) ? .3 : c10 ? .16 : .06)) return [any(o.slow), 1]; const q = this.R(); return q < .1 && o.r450 ? ['r450', 1] : [q < .7 ? 'civia' : 's446', c10 ? (o.weekend ? 1 : 2) : o.double && q > .5 ? 2 : 1];
  }
  /** Can the player see this spot? */
  private shown(l: Lane, i: number, n: Now, inside: boolean) { const e = Math.hypot(l.x[i] - n.x, l.z[i] - n.z); if (e > SEE) return false; const t = !!l.tun[i]; if (t !== inside) return e < 700; return !t || e < SEE_T; }
  private idx(l: Lane, d: number) { let a = 0, b = l.n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (l.d[m] <= d) a = m; else b = m; } return a; }
  private free(l: Lane, a: number, b: number) { const lo = Math.min(a, b) - 320, hi = Math.max(a, b) + 320; return !this.runs.some(t => t.lane === l && Math.max(t.d, t.d - t.dir * t.len) > lo && Math.min(t.d, t.d - t.dir * t.len) < hi); }
  private put(l: Lane, dir: 1 | -1, kind: Kind, units: number, len: number, d: number, top: number, calls: boolean): Run { const t: Run = { lane: l, dir, kind, units, len, d, v: 0, top, next: NaN, dwell: 0, calls, id: ++this.ids, hint: this.idx(l, d), age: 0 }; this.runs.push(t); return t; }
  /** High-speed tracks: a train comes out of the tunnel, stands at its platform and goes back. */
  private fast(n: Now, own: boolean) {
    let k = 0; for (const l of this.lanes) { if (!l.hs || !this.o.fast.length) continue; k++; const m = l.n - 12, near = Math.min(Math.hypot(l.x[m] - n.x, l.z[m] - n.z), Math.hypot(l.x[l.n >> 1] - n.x, l.z[l.n >> 1] - n.z)); if (near > 2600 || this.runs.some(t => t.lane === l)) continue; const [kind] = this.pick(true), len = this.o.lengths(kind);
      if (own || near > SEE) { const t = this.put(l, 1, kind, 1, len, k % 2 ? l.len - 6 : l.len * .35, 44, false); if (k % 2) { t.dwell = 25 + this.R() * 40; t.next = 0; } else t.v = Math.min(30, this.cap(t, t.d)); } else this.put(l, 1, kind, 1, len, 0, 44, false).v = 40; this.count.hs++; return true; } return false;
  }
  private spawn(why: 'opp' | 'same', n: Now): boolean {
    const inside = this.r.tunnel(n.s), own = this.fresh, C: { l: Lane; d: number; w: number }[] = [];
    for (const l of this.lanes) {
      if (l.hs || (why === 'opp') !== (l.dir < 0)) continue;
      // same way: from behind when the player is slow, or ahead when he is fast
      const lead = l.dir < 0 ? 1 : n.v > 24 && this.R() < .5 ? 1 : -1; let best = -1, bw = 1e9;
      for (let i = 0; i < l.n; i += 2) { const e = Math.hypot(l.x[i] - n.x, l.z[i] - n.z); if (e > 2600 || (l.s[i] - n.s) * lead < (own ? 350 : 150) || (own ? e < 350 : this.shown(l, i, n, inside))) continue; const w = own ? Math.abs(e - 600) : e; if (w < bw) { bw = w; best = i; } }
      if (best < 0) continue; // it must have somewhere to go: past the player and well beyond, or as far ahead of him
      if (l.dir < 0 ? l.s[0] > n.s - 250 : l.s[l.n - 1] < Math.min(this.r.length - 400, n.s + 1300)) continue; C.push({ l, d: l.d[best], w: 1 / (1 + Math.abs(l.lat[best])) });
    }
    if (!C.length) return false; let q = this.R() * C.reduce((a, c) => a + c.w, 0), c = C[0]; for (const e of C) { c = e; q -= e.w; if (q <= 0) break; }
    const l = c.l, dir = l.dir, [kind, n0] = this.pick(false), one = this.o.lengths(kind);
    for (let u = n0; u > 0; u--) {
      // the whole train on the lane, its tail out of sight too
      const len = one * u, d = dir > 0 ? Math.max(c.d, len + 4) : Math.min(c.d, l.len - len - 4); if (d < 4 || d > l.len - 4) continue; if (!own && [0, .5, 1].some(q => this.shown(l, this.idx(l, d - dir * len * q), n, inside))) continue; if (!this.free(l, d, d - dir * len)) continue;
      const calls = kind === 'civia' || kind === 's446' || kind === 'r450' || kind === 'metro', t = this.put(l, dir, kind, u, len, d, kind === 'metro' ? 15 : calls ? (why === 'same' ? 30 : 24 + this.R() * 6) : 38, calls); t.v = this.cap(t, d) * .9; this.count[why]++; return true;
    } return false;
  }
  /** Speed the line allows here. */
  private cap(t: Run, d: number) { const i = this.idx(t.lane, d), s = t.lane.s[i]; let v = Math.min(t.top, t.lane.v[i]); if (!t.lane.hs) v = Math.min(v, Math.max(8, this.r.limit(Math.max(0, Math.min(this.r.length, s))) / 3.6 * (t.calls ? 1 : 1.1))); else if (t.lane.len - d < 420) v = Math.min(v, 14 + (t.lane.len - d) / 25); return v; }
  update(dt: number, n: Now) {
    if (Math.abs(n.s - this.last) > 400 + n.v * dt * 3) { this.runs.length = 0; this.fresh = true; this.wait = { opp: 0, same: 0, hs: 0 }; } this.last = n.s; dt = Math.min(dt, 60); while (dt > 0) { const h = Math.min(.5, dt); this.step(h, n); dt -= h; }
  }
  private step(dt: number, n: Now) {
    const inside = this.r.tunnel(n.s), own = this.fresh, low = this.o.low, pk = this.peak(n.time), W = this.wait, most = low ? 2 : this.r.metro ? 1 : this.o.r450 || this.o.slow.length > 1 ? 7 : 5;
    W.opp -= dt; W.same -= dt; W.hs -= dt; const full = this.runs.length >= most, gap = (a: number, b: number) => a + this.R() * (b - a);
    if (W.opp <= 0 && !full) W.opp = this.spawn('opp', n) ? this.r.metro ? gap(150, 210) : pk === 1 ? gap(105, 210) : pk === 2 ? gap(240, 480) : gap(700, 1300) : 5; 
    if (!low && !this.r.metro) { if (W.same <= 0 && !full) W.same = this.spawn('same', n) ? gap(150, 300) * (pk > 1 ? 1.7 : 1) : 9; if (W.hs <= 0) W.hs = this.fast(n, own) ? own ? .1 : gap(20, 70) * (pk > 2 ? 9 : 1) : own ? 60 : 15; }
    this.fresh = false;
    for (let k = this.runs.length - 1; k >= 0; k--) {
      const t = this.runs[k], l = t.lane; t.age += dt; let stop = t.dir > 0 ? l.len - (l.hs ? 6 : 3) - t.d : l.hs ? 1e4 : t.d - 3; // to the end of the track
      for (const o of this.runs) if (o !== t && o.lane === l) { const g = (o.d - o.dir * o.len - t.d) * t.dir; if (o.dir === t.dir && (o.d - t.d) * t.dir > 0) stop = Math.min(stop, g - 90); }
      if (t.dwell > 0) { t.dwell -= dt; t.v = 0; if (l.hs && t.dwell <= 0) { t.dir = -1; t.d -= t.len; /* the other cab leads now */ } continue; }
      if (l.hs) { if (t.dir > 0 && stop < .6 && t.v < 1) { t.dwell = 90 + this.R() * 120; t.v = 0; continue; } if (t.dir < 0 && t.d < -t.len) { this.runs.splice(k, 1); continue; } }
      if (t.calls) for (const p of l.stops) { if (p.len + 12 < t.len) continue; const g = (p.d + t.dir * t.len / 2 - t.d) * t.dir; if (g > -.6 && g < stop && t.next !== p.d) { stop = g; if (g < .6 && t.v < 1.2) { t.v = 0; t.next = p.d; t.dwell = this.r.metro ? 22 : 24 + this.R() * 14; } } }
      if (t.dwell > 0) continue; const b = .75, want = Math.min(this.cap(t, t.d), this.cap(t, t.d + t.dir * t.v * t.v / 2 / b * .8), Math.sqrt(2 * b * Math.max(0, stop - .25)));
      t.v = want > t.v ? Math.min(want, t.v + (l.hs ? .45 : .75) * dt) : Math.max(want, t.v - 1.3 * dt); if (stop < .3) t.v = Math.min(t.v, stop <= .05 ? 0 : .4); t.d += t.dir * t.v * dt;
      // gone for good once nothing of it can be seen
      const a = this.idx(l, t.d), c = this.idx(l, t.d - t.dir * t.len), m = (a + c) >> 1; if (l.hs) { if (Math.hypot(l.x[a] - n.x, l.z[a] - n.z) > 4200) this.runs.splice(k, 1); continue; } if (t.age > 4 && ![a, m, c].some(i => this.shown(l, i, n, inside))) { const e = Math.hypot(l.x[a] - n.x, l.z[a] - n.z), going = t.dir < 0 ? l.s[a] < n.s : l.s[c] > n.s + 600 || e > 2600 || t.age > 400; if (going || e > 3400) this.runs.splice(k, 1); }
    }
  }
}
