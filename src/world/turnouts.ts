// Turnouts and crossings. The survey gives tracks as loose pieces that end in a corner, or half a metre short of the track they join. Here the
// pieces become long lines whose ends leave the other track tangentially, and every place where rails meet gets blades, frogs, wing and check
// rails, one bed of ballast and bearers under both tracks. Knows nothing of drawing: the railway, the fan at Atocha and the yard of Chamartín
// ask it what lies along each piece of rail. World metres (east, up, -north); to the right of a track is (-tz, tx).
import type { Route } from './route';

/** Who draws the piece that starts at a point. */
export const RAILWAY = 0, FAN = 1, YARD = 2;
export interface TP { x: number; y: number; z: number; tx: number; tz: number; /** Place along the route; NaN where the fan or the yard draw. */ s: number; /** Metres along the line. */ d: number; tun: boolean; by: number }
/** Piece of rail head between two distances: its edges right of the rail's middle at both ends, `h` above the rails. */
export interface Part { a: number; b: number; l0: number; r0: number; l1: number; r1: number; h: number; /** Ordinary rail with foot and web. */ full: boolean; /** Side on which it lies on another rail, which has no face. */ bare: number }
export interface Line {
  id: number; p: TP[]; /** Half the distance between the middles of the rails. */ g: number; /** Left and right rail: stretches left out, and what lies there instead. */ cuts: [[number, number][], [number, number][]]; parts: [Part[], Part[]]; /** Where the track beside it begins, or crosses. */ breaks: number[];
  /** Point machines, on this side of the track. */ gear: { d: number; side: number }[]; /** Ends that are left as they are, and ends that hang free. */ seal: [boolean, boolean]; free: [boolean, boolean]; /** Track of the fan it comes from. */ tag: number; /** Metres laid anew at each end, and the line it joins there. */ eased: [number, number]; joins: [Line | null, Line | null]; /** Surveyed with its points: ends where it should. */ sure?: boolean;
}
export interface Joint { on: Line; line: Line; end: 0 | 1; x: number; z: number; s: number; /** Sideways gap and corner in the survey. */ gap: number; angle: number; /** Radius against the other track, metres from tangent to survey. */ r: number; len: number }
export interface Crossing { a: Line; b: Line; x: number; z: number; s: number; angle: number; acute: boolean }
interface Spot { d: number; lat: number; y: number; tx: number; tz: number; s: number; i: number }
interface End { l: Line; e: 0 | 1; x: number; y: number; z: number; /** Into the line. */ dx: number; dz: number; /** Angle to the player's track beside it, -1 without one, and how far off that lies. */ own: number; off: number; mate: End | null; n: number }
/** Half a rail head, flangeway, width of a check rail; how far a rail reaches over the one it lies against, and how much higher. */
const H = .036, F = .05, CHECK = .055, LAP = .015, OVER = .0015, CELL = 10;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t, hyp = Math.hypot;
export const between = (a: TP, b: TP, t: number): TP => { const tx = lerp(a.tx, b.tx, t), tz = lerp(a.tz, b.tz, t), l = hyp(tx, tz) || 1; return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t), tx: tx / l, tz: tz / l, s: lerp(a.s, b.s, t), d: lerp(a.d, b.d, t), tun: a.tun, by: a.by }; };
const point = (x: number, y: number, z: number, s: number, tun: boolean, by: number): TP => ({ x, y, z, tx: 0, tz: 0, s, d: 0, tun, by });

export class Turnouts {
  readonly own: Line; readonly lines: Line[] = []; readonly joints: Joint[] = []; readonly crossings: Crossing[] = []; private grid = new Map<number, number[]>(); private raw: Line[] = [];
  /** `fine`: with frogs, blades and machines, not only joined rails. */
  constructor(private route: Route, gauge: number, private fine: boolean) {
    const p: TP[] = [], o = this.own = this.line(p, gauge), n = Math.ceil(route.length / 5); for (let i = 0; i <= n; i++) p.push(this.along(Math.min(route.length, i * 5))); this.lines.push(o); this.enter(o);
  }
  private along(s: number): TP { const f = this.route.frame(Math.max(0, Math.min(this.route.length, s))), h = hyp(f.t.x, f.t.z) || 1; return { x: f.p.x, y: f.p.y, z: f.p.z, tx: f.t.x / h, tz: f.t.z / h, s, d: s, tun: this.route.tunnel(s), by: RAILWAY }; }
  private line(p: TP[], g: number, seal: [boolean, boolean] = [false, false], tag = -1): Line { return { id: 0, p, g, cuts: [[], []], parts: [[], []], breaks: [], gear: [], seal, free: [false, false], tag, eased: [0, 0], joins: [null, null] }; }
  /** A piece of another track. */
  add(p: { x: number; y: number; z: number; s: number }[], g: number, tun: boolean, by: number, seal: [boolean, boolean] = [false, false], tag = -1, sure = false) { const q: TP[] = []; for (const v of p) { const l = q[q.length - 1]; if (!l || hyp(v.x - l.x, v.z - l.z) > .02) q.push(point(v.x, v.y, v.z, v.s, tun, by)); } /* those of the fan and the yard are drawn point to point: round off the corners */ if (by !== RAILWAY) for (let k = 0; k < 3; k++) { let x = q[0].x, z = q[0].z; for (let i = 1; i + 1 < q.length; i++) { const u = q[i].x, w = q[i].z; q[i].x = (x + 2 * u + q[i + 1].x) / 4; q[i].z = (z + 2 * w + q[i + 1].z) / 4; x = u; z = w; } } if (q.length > 1) { const l = this.line(q, g, seal, tag); l.sure = sure; this.measure(l); this.raw.push(l); } }
  private measure(l: Line) { const P = l.p, n = P.length; for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], h = hyp(b.x - a.x, b.z - a.z) || 1; P[i].tx = (b.x - a.x) / h; P[i].tz = (b.z - a.z) / h; P[i].d = i ? P[i - 1].d + hyp(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z) : 0; } }
  private key(i: number, j: number) { return i * 65536 + j; }
  private enter(l: Line) { const n = l.id * 65536 * 4; for (let i = 0; i + 1 < l.p.length; i++) { const a = l.p[i], b = l.p[i + 1], x1 = Math.floor(Math.max(a.x, b.x) / CELL), z1 = Math.floor(Math.max(a.z, b.z) / CELL); for (let x = Math.floor(Math.min(a.x, b.x) / CELL); x <= x1; x++) for (let z = Math.floor(Math.min(a.z, b.z) / CELL); z <= z1; z++) { const k = this.key(x, z), c = this.grid.get(k); if (c) c.push(n + i); else this.grid.set(k, [n + i]); } } }
  /** Tracks that pass beside a point on about the same level, within `r` metres. */
  near(p: { x: number; y: number; z: number; tx: number; tz: number }, r: number, self: Line | null, level = .6): { l: Line; lat: number; dy: number; d: number; /** Sine of the angle between them, positive when it runs off to the right. */ sin: number }[] {
    const o: { l: Line; lat: number; dy: number; d: number; sin: number }[] = [], x1 = Math.floor((p.x + r) / CELL), z1 = Math.floor((p.z + r) / CELL), M = 65536 * 4, seen: number[] = [];
    for (let x = Math.floor((p.x - r) / CELL); x <= x1; x++) for (let z = Math.floor((p.z - r) / CELL); z <= z1; z++) { const c = this.grid.get(this.key(x, z)); if (c) for (const q of c) {
      const l = this.lines[Math.floor(q / M)]; if (l === self) continue; const i = q % M, a = l.p[i], b = l.p[i + 1], ax = a.x - p.x, az = a.z - p.z, bx = b.x - p.x, bz = b.z - p.z, da = ax * p.tx + az * p.tz, db = bx * p.tx + bz * p.tz; if (da * db > 0 || da === db) continue;
      const t = da / (da - db), lat = (az + (bz - az) * t) * p.tx - (ax + (bx - ax) * t) * p.tz, dy = a.y + (b.y - a.y) * t - p.y; if (Math.abs(lat) > r || Math.abs(dy) > level || seen.includes(q)) continue;
      const h = hyp(b.x - a.x, b.z - a.z) || 1, f = Math.sign(db - da), sin = f * ((b.z - a.z) * p.tx - (b.x - a.x) * p.tz) / h; if (Math.abs(sin) > .6) continue; seen.push(q); o.push({ l, lat, dy, d: a.d + (b.d - a.d) * t, sin });
    } } return o;
  }
  /** Place on a line. */
  at(l: Line, d: number): TP { if (l === this.own) return this.along(d); const P = l.p; let a = 0, b = P.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (P[m].d <= d) a = m; else b = m; } return between(P[a], P[b], (d - P[a].d) / (P[b].d - P[a].d || 1)); }
  /** Where a point lies beside a line: searched from segment `i0` on, or everywhere. */
  private beside(l: Line, x: number, z: number, i0 = -1): Spot {
    const P = l.p, lo = i0 < 0 ? 0 : Math.max(0, i0 - 8), hi = i0 < 0 ? P.length - 2 : Math.min(P.length - 2, i0 + 8); let m = 1e18, k = 0, t = 0; for (let i = lo; i <= hi; i++) { const ux = P[i + 1].x - P[i].x, uz = P[i + 1].z - P[i].z, v = ((x - P[i].x) * ux + (z - P[i].z) * uz) / (ux * ux + uz * uz || 1), c = Math.max(0, Math.min(1, v)), e = (P[i].x + ux * c - x) ** 2 + (P[i].z + uz * c - z) ** 2; if (e < m) { m = e; k = i; t = (i === 0 && v < 0) || (i === P.length - 2 && v > 1) ? v : c; } }
    let q = between(P[k], P[k + 1], t); if (l === this.own) for (let n = 0; n < 2; n++) q = this.along(q.d + (x - q.x) * q.tx + (z - q.z) * q.tz); return { d: q.d, lat: (z - q.z) * q.tx - (x - q.x) * q.tz, y: q.y, tx: q.tx, tz: q.tz, s: q.s, i: k };
  }

  /** Joins everything that was added. */
  solve() {
    this.chain(); this.raw = this.raw.filter(l => !this.shadow(l)); for (const l of this.raw) { this.measure(l); l.id = this.lines.length; this.lines.push(l); this.enter(l); } this.attach(); for (let n = 0; n < 2; n++) for (const j of this.joints) this.level(j);
    for (const l of this.lines) if (l !== this.own) this.measure(l); this.grid.clear(); for (const l of this.lines) this.enter(l); for (const j of this.joints) j.on.breaks.push(this.beside(j.on, j.x, j.z).d);
    this.meet(); this.points(); for (const l of this.lines) { l.breaks.sort((a, b) => a - b); for (const r of [0, 1]) { l.cuts[r].sort((a, b) => a[0] - b[0]); l.parts[r].sort((a, b) => a.a - b.a); } }
    // the bed changes its outline at the breaks, so there is a point at each
    for (const l of this.lines) if (l !== this.own && l.breaks.length) { const o: TP[] = []; let k = 0; for (let i = 0; i < l.p.length; i++) { const q = l.p[i], a = o[o.length - 1]; for (; a && k < l.breaks.length && l.breaks[k] < q.d; k++) { const v = l.breaks[k]; if (v > a.d + .05 && v < q.d - .05) o.push(between(a, q, (v - a.d) / (q.d - a.d))); } o.push(q); } l.p = o; }
    this.grid.clear(); for (const l of this.lines) this.enter(l); this.raw = [];
  }
  /** Pieces that go straight on into one another become one line; two tracks across the player's become one that crosses it. */
  private chain() {
    const E: End[] = []; for (const l of this.raw) for (const e of [0, 1] as const) { if (l.seal[e]) continue; const P = l.p, n = P.length, a = P[e ? n - 1 : 0]; let k = e ? n - 1 : 0; while ((e ? k > 0 : k < n - 1) && hyp(P[k].x - a.x, P[k].z - a.z) < 5) k += e ? -1 : 1; const h = hyp(P[k].x - a.x, P[k].z - a.z) || 1, dx = (P[k].x - a.x) / h, dz = (P[k].z - a.z) / h, q = this.near({ x: a.x, y: a.y, z: a.z, tx: dx, tz: dz }, 1.3, null, 2)[0]; E.push({ l, e, x: a.x, y: a.y, z: a.z, dx, dz, own: q ? Math.abs(q.sin) : -1, off: q ? Math.abs(q.lat) : 9, mate: null, n: E.length }); }
    const cell = new Map<number, End[]>(), c = (v: number) => Math.floor(v / 32), put = (e: End) => { const k = this.key(c(e.x), c(e.z)), l = cell.get(k); if (l) l.push(e); else cell.set(k, [e]); }; E.forEach(put);
    const pairs: [number, End, End][] = []; for (const a of E) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const b of cell.get(this.key(c(a.x) + i, c(a.z) + j)) ?? []) {
      if (b.l === a.l || b.n <= a.n || (a.l.tag >= 0 && b.l.tag >= 0) /* the fan has joined its own */) continue; const q = a.dx * b.dx + a.dz * b.dz; if (q > -.97 || Math.abs(a.y - b.y) > 1.5 || Math.abs(a.l.g - b.l.g) > .05) continue; const ex = b.x - a.x, ez = b.z - a.z, g = hyp(ex, ez), miss = Math.abs(ex * a.dz - ez * a.dx); if (g >= .4 && a.l.sure && b.l.sure) continue; const back = -(ex * a.dx + ez * a.dz);
      const own = a.own >= 0 && b.own >= 0 && (g >= .4 || Math.min(a.off, b.off) < .25); if (own ? q < -.996 && Math.min(a.own, b.own) > .065 && g < 30 && miss < .45 && back > -.5 : g < .4 ? Math.min(a.off, b.off) >= .25 : /* a few metres missing, or drawn twice */ a.own < 0 && b.own < 0 && g < (back > 0 ? 14 : 32) && miss < (back > 0 ? .5 : .35) && q < -.985) pairs.push([-q - (g < .4 ? 0 : .1 + g / 100), a, b]); }
    for (const [, a, b] of pairs.sort((x, y) => y[0] - x[0])) if (!a.mate && !b.mate) { a.mate = b; b.mate = a; }
    const of = new Map<Line, [End | null, End | null]>(); for (const l of this.raw) of.set(l, [null, null]); for (const e of E) of.get(e.l)![e.e] = e;
    const used = new Set<Line>(), out: Line[] = []; for (let round = 0; round < 2; round++) for (const l of this.raw) { // first from the open ends, then the rings
      if (used.has(l)) continue; const m = of.get(l)!; let e: 0 | 1 = 0; if (m[0]?.mate && m[1]?.mate) { if (!round) continue; } else e = m[0]?.mate ? 1 : 0; const P: TP[] = []; let cur = l, first = true; const s0 = l.seal[e];
      for (;;) { used.add(cur); const q = e ? [...cur.p].reverse() : cur.p; if (first) P.push(...q); else this.weld(P, q); first = false; const nx = of.get(cur)![e ? 0 : 1]?.mate; if (!nx || used.has(nx.l)) break; cur = nx.l; e = nx.e; }
      out.push(this.line(P, l.g, [s0, cur.seal[e ? 0 : 1]], cur === l ? l.tag : -1));
    } this.raw = out;
  }
  /** A scrap of the yard that lies on a track of the route all along. */
  private shadow(l: Line) { const P = l.p; if (P[0].by !== YARD || P.length > 14) return false; return this.raw.some(o => o !== l && o.p.length > P.length && P.every(p => o.p.some(q => Math.abs(q.x - p.x) + Math.abs(q.z - p.z) < 30)) && P.every(p => Math.abs(this.beside(o, p.x, p.z).lat) < .5)); }
  /** Adds q to p with a smooth passage in place of the corner. */
  private weld(p: TP[], q: TP[]) {
    { const a = p[p.length - 1], o = p[Math.max(0, p.length - 4)], h = hyp(a.x - o.x, a.z - o.z) || 1, on = (v: TP) => ((v.x - a.x) * (a.x - o.x) + (v.z - a.z) * (a.z - o.z)) / h; if (on(q[0]) < -.4) { q = [...q]; while (q.length > 2 && on(q[0]) < 2) q.shift(); } } // drawn twice
    const n = p.length, a = p[n - 1], b = q[0], gap = hyp(a.x - b.x, a.z - b.z), way = (P: TP[], i: number, j: number) => { const h = hyp(P[j].x - P[i].x, P[j].z - P[i].z) || 1; return [(P[j].x - P[i].x) / h, (P[j].z - P[i].z) / h]; };
    const cut = (P: TP[], end: boolean, w: number) => { let left = w; for (let i = end ? P.length - 1 : 0; ; i += end ? -1 : 1) { const u = P[i], v = P[end ? i - 1 : i + 1]; if (!v) return { p: u, i, t: way(P, end ? i : Math.max(0, i - 1), end ? Math.min(P.length - 1, i + 1) : i) }; const h = hyp(v.x - u.x, v.z - u.z); if (h >= left && h > 0) return { p: between(u, v, left / h), i, t: end ? way(P, i - 1, i) : way(P, i, i + 1) }; left -= h; } };
    const t0 = way(p, n - 2, n - 1), t1 = way(q, 0, 1); if (gap < .4 && t0[0] * t1[0] + t0[1] * t1[1] > .99999) { p.push(...q.slice(1)); return; }
    const len = (P: TP[]) => { let l = 0; for (let i = 1; i < P.length && l < 24; i++) l += hyp(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z); return l; }, w = gap > .4 ? 1.5 : 9, A = cut(p, true, Math.min(w, len(p) * .45)), B = cut(q, false, Math.min(w, len(q) * .45)); p.length = A.i; p.push(A.p);
    const beside = (x: number, y: number, t: number) => (x !== x ? y : y !== y ? x : lerp(x, y, t)), run = (u: TP, tu: number[], v: TP, tv: number[]) => { const L = hyp(v.x - u.x, v.z - u.z), k = Math.max(1, Math.ceil(L / 2.4)); for (let i = 1; i <= k; i++) { const t = i / k, t2 = t * t, t3 = t2 * t, h0 = 2 * t3 - 3 * t2 + 1, h1 = t3 - 2 * t2 + t, h2 = -2 * t3 + 3 * t2, h3 = t3 - t2; p.push(point(h0 * u.x + h1 * L * tu[0] + h2 * v.x + h3 * L * tv[0], lerp(u.y, v.y, t), h0 * u.z + h1 * L * tu[1] + h2 * v.z + h3 * L * tv[1], beside(u.s, v.s, t), u.tun, u.by)); } };
    if (gap > .4) run(A.p, A.t, B.p, B.t); else { const m = point((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, a.s, b.tun, b.by), tx = A.t[0] + B.t[0], tz = A.t[1] + B.t[1], h = hyp(tx, tz) || 1; run(A.p, A.t, m, [tx / h, tz / h]); run(p[p.length - 1], [tx / h, tz / h], B.p, B.t); }
    p[p.length - 1].tun = B.p.tun; p[p.length - 1].by = B.p.by; for (let i = B.i + 1; i < q.length; i++) if (hyp(q[i].x - B.p.x, q[i].z - B.p.z) > .05) p.push(q[i]);
  }
  /** Which track each loose end belongs to, and the easing on to it. Lines whose own ends are settled go first. */
  private attach() {
    interface J { l: Line; e: 0 | 1; on: Line; d: number; more: { l: Line; d: number }[] }
    const J: J[] = []; for (const l of this.lines) if (l !== this.own) for (const e of [0, 1] as const) {
      if (l.seal[e]) continue; const P = l.p, n = P.length, a = P[e ? n - 1 : 0], L = P[n - 1].d, q = this.at(l, e ? Math.max(0, L - 6) : Math.min(L, 6)), h = hyp(q.x - a.x, q.z - a.z) || 1, dir = { x: a.x, y: a.y, z: a.z, tx: (q.x - a.x) / h, tz: (q.z - a.z) / h };
      { const o = this.own.p, m = o.length - 1; if ([[o[0], o[1]], [o[m], o[m - 1]]].some(([u, v]) => { const g = hyp(v.x - u.x, v.z - u.z) || 1; return hyp(a.x - u.x, a.z - u.z) < .3 && -((q.x - a.x) * (v.x - u.x) + (q.z - a.z) * (v.z - u.z)) / g > 4; })) continue; } // the player's track, carried on beyond the end of the journey
      const c = this.near(dir, 1.9, l, 1.6).concat(this.near({ ...dir, x: a.x + dir.tx * .3, z: a.z + dir.tz * .3 }, 1.9, l, 1.6)).filter(v => Math.abs(v.sin) < .42 && (Math.abs(v.lat) < .12 || (Math.abs(v.lat) < .75 && Math.abs(v.sin) > .04) /* a little beyond it */ || /* running apart */ -v.lat * v.sin < -.012 * Math.abs(v.lat))).sort((u, v) => (u.l === this.own ? -.6 : 0) + Math.abs(u.lat) - (v.l === this.own ? -.6 : 0) - Math.abs(v.lat));
      if (c.length) { J.push({ l, e, on: c[0].l, d: c[0].d, more: c.filter(v => v.l !== c[0].l) }); l.joins[e] = c[0].l; } else l.free[e] = true;
    }
    // two lines may name each other when both end at the same place: one of them goes on to the next track, or is left
    for (const j of J) { const o = J.find(k => k !== j && k.l === j.on && k.on === j.l && (k.e ? k.l.p[k.l.p.length - 1].d - j.d : j.d) < 3); if (!o || !o.l.joins[o.e]) continue; const k = j.more.length || !o.more.length ? j : o, m = k.more.shift(); if (m) { k.on = k.l.joins[k.e] = m.l; k.d = m.d; } else { k.l.joins[k.e] = null; k.l.free[k.e] = true; } }
    let left = J.filter(j => j.l.joins[j.e]); while (left.length) { const ready = left.filter(j => !left.some(k => k.l === j.on && (k.e ? j.on.p[j.on.p.length - 1].d - j.d : j.d) < 60)), now = ready.length ? ready : [left[0]]; for (const j of now) { const o = this.ease(j.l, j.e, j.on) ?? (this.longer(j.on, j.d) ? this.ease(j.l, j.e, j.on) : null); if (o) this.joints.push(o); else { j.l.joins[j.e] = null; j.l.free[j.e] = true; } } left = left.filter(j => !now.includes(j)); }
  }
  /** The survey ends where two tracks have come together: room for the points beyond. */
  private longer(l: Line, d: number) { const P = l.p, n = P.length, e = d < P[n - 1].d / 2 ? 0 : 1; if (l === this.own || !l.free[e] || l.seal[e] || Math.abs((e ? P[n - 1].d : 0) - d) > 16) return false; const a = P[e ? n - 1 : 0], b = this.at(l, e ? Math.max(0, a.d - 4) : Math.min(P[n - 1].d, 4)), h = hyp(a.x - b.x, a.z - b.z) || 1, q = point(a.x + (a.x - b.x) / h * 16, a.y, a.z + (a.z - b.z) / h * 16, a.s, a.tun, a.by); if (e) P.push(q); else P.unshift(q); this.measure(l); return true; }
  /** Lays the end of a line afresh so that it leaves the other track along its tangent, at the largest radius the survey allows. */
  private ease(l: Line, e: 0 | 1, on: Line): Joint | null {
    if (e) { l.p.reverse(); } this.measure(l); const P = l.p, len = P[P.length - 1].d, M = Math.min(46, len * (l.joins[e ? 0 : 1] ? .5 : .9)), q: Spot[] = [], a = P[0]; let hint = this.beside(on, a.x, a.z).i; for (let m = 0; m <= M; m++) { const v = this.at(l, m), b = this.beside(on, v.x, v.z, hint); hint = b.i; q.push(b); }
    const n = q.length, k = Math.min(n - 1, 10), dir = Math.sign(q[k].d - q[0].d) || 1, sg = Math.sign(q[k].lat) || 1, top = on === this.own ? this.route.length : on.p[on.p.length - 1].d, small = this.route.metro ? 90 : 190; let best: [number, number, number, number] | null = null, score = -1; // m, o, slope, length
    for (let m = 0; m < n; m++) { const u = Math.max(0, m - 2), v = Math.min(n - 1, m + 2), o = q[m].lat * sg, t = (q[v].lat - q[u].lat) * sg / ((q[v].d - q[u].d) * dir || 1); if (o < .02 || t < .008) { if (o > .3) break; continue; } let L = 2 * o / t; const from = q[m].d - dir * L; if (L > 110 || from < 0 || from > top) continue; const w = Math.min(1, L / t / small) * Math.min(1, L / 15) - m * .002; if (w > score) { score = w; best = [m, o, t, L]; } if (w > .97 - m * .002) break; if (o > 2.4) break; }
    const back = () => { if (e) { l.p.reverse(); this.measure(l); } }; if (!best) { back(); return null; }
    const [m, o, t, L] = best, d0 = q[m].d - dir * L, steps = Math.max(4, Math.ceil(L / Math.min(2, .017 * L / t))), N: TP[] = []; for (let i = 0; i < steps; i++) { const u = L * i / steps, v = this.at(on, d0 + dir * u), c = sg * t * u * u / (2 * L); N.push(point(v.x - v.tz * c, v.y, v.z + v.tx * c, v.s === v.s ? v.s : P[0].s, P[0].tun, P[0].by)); }
    const j0 = N[0], keep = P.filter(p => p.d > m + .6), at = this.at(l, m); at.y = q[m].y; keep.unshift(at);
    l.p = N.concat(keep); l.eased[e] = L; back(); return { on, line: l, end: e, x: j0.x, z: j0.z, s: j0.s, gap: Math.abs(q[0].lat), angle: Math.atan(t), r: L / t, len: L };
  }

  /** Level with the other track as far as the frog, then gradually at its own height. */
  private level(j: Joint) { const l = j.line, P = j.end ? [...l.p].reverse() : l.p, o = P[0]; let h = this.beside(j.on, o.x, o.z).i, m = 0, far = -1; for (let i = 0; i < P.length; i++) { const p = P[i]; if (i) m += hyp(p.x - P[i - 1].x, p.z - P[i - 1].z); const b = this.beside(j.on, p.x, p.z, h); h = b.i; if (far < 0 && Math.abs(b.lat) > 2.2) far = m; const w = far < 0 ? 1 : 1 - (m - far) / 24; if (w <= 0) break; const y = b.y - b.lat * this.route.lean({ x: p.x + b.tz * b.lat, y: b.y, z: p.z - b.tx * b.lat, s: b.s }, b.tx, b.tz); /* in the plane of its rails where they lie canted */ p.y += (y - p.y) * w; } }

  private rail(l: Line, side: number, a: number, b: number, l0: number, r0: number, l1: number, r1: number, h = 0, bare = 0) { if (a > b) { [a, b] = [b, a]; [l0, l1] = [l1, l0]; [r0, r1] = [r1, r0]; } l.parts[side > 0 ? 1 : 0].push({ a, b, l0: Math.min(l0, r0), r0: Math.max(l0, r0), l1: Math.min(l1, r1), r1: Math.max(l1, r1), h, full: false, bare }); }
  private cut(l: Line, side: number, a: number, b: number) { l.cuts[side > 0 ? 1 : 0].push([Math.min(a, b), Math.max(a, b)]); }
  /** Finds where a rail of one track crosses a rail of another, and makes the frogs. */
  private meet() {
    for (const b of this.lines) if (b !== this.own) for (let i = 0; i + 1 < b.p.length; i++) {
      const u = b.p[i], v = b.p[i + 1], L = v.d - u.d; if (L < .01 || !this.near(between(u, v, .5), 2.7 + L * .3, b).some(q => q.l.id < b.id)) continue; const mates = new Set<Line>(); for (let k = 0, n = Math.max(1, Math.ceil(L / 4)); k <= n; k++) for (const q of this.near(between(u, v, k / n), 2.6, b)) if (q.l.id < b.id) mates.add(q.l); if (!mates.size) continue;
      for (const a of mates) { const mid = between(u, v, .5); let hint = this.beside(a, mid.x, mid.z).i; const n = Math.max(1, Math.ceil(L / 2)), way = Math.sign((v.x - u.x) * a.p[hint].tx + (v.z - u.z) * a.p[hint].tz) || 1;
        for (const ra of [-1, 1]) for (const rb of [-1, 1]) { const f = (t: number) => { const p = between(u, v, t), s = this.beside(a, p.x - p.tz * rb * b.g, p.z + p.tx * rb * b.g, hint); hint = s.i; return { h: s.lat - ra * a.g, d: s.d, s: s.s }; };
          let p = f(0); for (let k = 1; k <= n; k++) { const q = f(k / n); if ((p.h < 0) !== (q.h < 0) && Math.abs(p.h - q.h) < 2) { let t0 = (k - 1) / n, t1 = k / n, h0 = p.h, h1 = q.h, t = t0, r = p; for (let c = 0; c < 4; c++) { t = t0 + (t1 - t0) * h0 / (h0 - h1 || 1); r = f(t); if ((r.h < 0) === (h0 < 0)) { t0 = t; h0 = r.h; } else { t1 = t; h1 = r.h; } } const slope = (q.h - p.h) / (L / n), at = between(u, v, t), D = u.d + L * t;
              // rails that lie together where a track leaves another do not cross
              if (Math.abs(slope) > .022 && !([0, 1] as const).some(e => b.joins[e] === a && ra * rb * way > 0 && (e ? b.p[b.p.length - 1].d - D : D) < b.eased[e] * .8 + 1)) { const acute = ra * rb * way < 0; this.crossings.push({ a, b, x: at.x, z: at.z, s: r.s, angle: Math.asin(Math.min(1, Math.abs(slope))), acute }); if (this.fine) this.frog(a, ra, r.d, b, rb, D, slope, way); if (!acute && ra > 0) { a.breaks.push(r.d); b.breaks.push(D); } } } p = q; } }
      }
    }
  }
  /** Rail ra of a and rail rb of b cross at da, db; `slope`: metres to the right of a per metre of b, `way`: whether both run the same way.
   *  w runs along the rails in the direction in which that of b moves away to +y; both are counted from the crossing, and the inside of a is at -y. */
  private frog(a: Line, ra: number, da: number, b: Line, rb: number, db: number, slope: number, way: number) {
    const T = Math.max(.03, Math.abs(slope)), wb = Math.sign(ra * slope), wa = wb * way, yb = way * ra, A = (r: number, w0: number, w1: number, l0: number, r0: number, l1: number, r1: number, h = 0) => this.rail(a, r, da + w0 * wa, da + w1 * wa, l0 * ra, r0 * ra, l1 * ra, r1 * ra, h), B = (r: number, w0: number, w1: number, l0: number, r0: number, l1: number, r1: number, h = 0, bare = 0) => this.rail(b, r, db + w0 * wb, db + w1 * wb, l0 * yb, r0 * yb, l1 * yb, r1 * yb, h, bare * yb);
    if (ra * rb * way < 0) { // the V, with a wing rail on either side and a check rail at each opposite rail
      const w1 = (-2 * H - F) / T, wn = (-2 * H + .014) / T, we = wn + 1.35, y = (w: number) => w * T; this.cut(a, ra, da + w1 * wa, da); this.cut(b, rb, db + w1 * wb, db + 2 * H / T * wb); B(rb, 0, 2 * H / T, H - LAP, H, -H - LAP, H, OVER, -1); // each rail only as far as it shows beside the other
      A(ra, wn, 0, -H, -H + .014, -H, H); const g = H + F, f = .045; A(ra, w1, we - .4, y(w1) + g, y(w1) + g + 2 * H, y(we - .4) + g, y(we - .4) + g + 2 * H); A(ra, we - .4, we, y(we - .4) + g, y(we - .4) + g + 2 * H, y(we) + g + f, y(we) + g + f + 2 * H);
      const c = (w: number, o = 0): [number, number] => [-g - 2 * H - y(w) - o, -g - y(w) - o]; B(rb, w1, we - .4, ...c(w1), ...c(we - .4)); B(rb, we - .4, we, ...c(we - .4), ...c(we, f));
      const g0 = wn - 1.6, g1 = wn + 1.2, i0: [number, number] = [g, g + CHECK], i1: [number, number] = [g + f, g + f + CHECK], neg = (v: [number, number]): [number, number] => [-v[1], -v[0]];
      A(-ra, g0, g0 + .4, ...i1, ...i0, .016); A(-ra, g0 + .4, g1 - .4, ...i0, ...i0, .016); A(-ra, g1 - .4, g1, ...i0, ...i1, .016); B(-rb, g0, g0 + .4, ...neg(i1), ...neg(i0), .016); B(-rb, g0 + .4, g1 - .4, ...neg(i0), ...neg(i0), .016); B(-rb, g1 - .4, g1, ...neg(i0), ...neg(i1), .016);
    } else { // obtuse: each rail opens for the flanges of the other track, a bent check rail inside
      const e = 2 * H / T, o = F / T; this.cut(a, ra, da, da + (e + o) * wa); this.cut(b, rb, db - (e + o) * wb, db);
      A(ra, o, o + e, -H, -H, -H, H); B(rb, -e - o, -o, -H, H, -H, -H);
      const L = 2, g = H + F; A(ra, -L, 0, -L * T - g - CHECK, -L * T - g, -g - CHECK, -g, .016); A(ra, 0, L, -g - CHECK, -g, -g - CHECK, -g, .016);
    }
  }
  /** Blades: the one of the player's or straight track lies against its stock rail, that of the branch stands open. */
  private points() {
    for (const j of this.joints) {
      const { on, line: b, end: e } = j, n = b.p.length, p = b.p[e ? n - 1 : 0], q = this.at(b, e ? b.p[n - 1].d - 9 : 9), s = this.beside(on, p.x, p.z), v = this.beside(on, q.x, q.z), sg = Math.sign(v.lat) || 1, dir = Math.sign(v.d - s.d) || 1, way = dir * (e ? -1 : 1), sb = sg * way, k = 1 / (2 * j.r), out = (o: number) => Math.sqrt(o / k), tip = out(.01), heel = out(.13), D = (u: number) => (e ? b.p[n - 1].d - u : u), full = out(2 * H); if (heel > j.len + 8 || heel < 1.5) continue;
      // u: metres from the tangent; where two rails lie together, each is drawn only as far as it shows
      const run = (l: Line, side: number, at: (u: number) => number, u0: number, u1: number, y: (u: number) => [number, number], h = 0, bare = 0) => { for (let i = 0; i < 4; i++) { const a = lerp(u0, u1, i / 4), c = lerp(u0, u1, (i + 1) / 4); this.rail(l, side, at(a), at(c), ...y(a), ...y(c), h, bare); } };
      this.cut(on, sg, s.d, s.d + dir * full); run(on, sg, u => s.d + dir * u, 0, full, u => [-H * sg, (k * u * u - H + LAP) * sg], OVER, sg);
      if (!this.fine) { this.cut(b, -sb, D(0), D(full)); run(b, -sb, D, 0, full, u => [(H - k * u * u - LAP) * sb, H * sb], OVER, -sb); continue; }
      this.cut(b, -sb, D(-.1), D(heel)); run(b, -sb, D, tip, heel, u => { const r = H + .11 * (1 - (u - tip) / (heel - tip)) ** 1.5; return [(r - Math.min(2 * H, .014 + k * u * u)) * sb, r * sb]; });
      const at = s.d + dir * tip, m = this.at(on, at), N = this.near(m, 5, on, 2).filter(x => x.l !== b); for (const side of [-sg, sg]) if (!N.some(x => x.lat * side > .5 && x.lat * side < 3.9)) { on.gear.push({ d: at, side }); break; }
    }
  }

  /** What to draw of a rail between two distances along its line: part of that length (0..1) and the edges there. */
  pieces(l: Line, side: number, a: number, b: number): Part[] {
    const r = side > 0 ? 1 : 0, C = l.cuts[r], o: Part[] = [], len = b - a || 1, whole = (x: number, y: number) => { if (y - x > .004) o.push({ a: (x - a) / len, b: (y - a) / len, l0: -H, r0: H, l1: -H, r1: H, h: 0, full: true, bare: 0 }); }; let x = a;
    for (const c of C) { if (c[0] >= b) break; if (c[1] <= x) continue; whole(x, Math.min(b, c[0])); x = Math.max(x, c[1]); if (x >= b) break; } whole(x, b);
    for (const p of l.parts[r]) { if (p.a >= b) break; if (p.b <= a) continue; const u = Math.max(a, p.a), v = Math.min(b, p.b), t0 = (u - p.a) / (p.b - p.a), t1 = (v - p.a) / (p.b - p.a); if (v - u > .002) o.push({ a: (u - a) / len, b: (v - a) / len, l0: lerp(p.l0, p.l1, t0), r0: lerp(p.r0, p.r1, t0), l1: lerp(p.l0, p.l1, t1), r1: lerp(p.r0, p.r1, t1), h: p.h, full: false, bare: p.bare }); } return o;
  }
  /** Distance to the next track on the left and on the right, and how much higher that lies. */
  sides(l: Line, p: TP): [number, number, number, number] { const o: [number, number, number, number] = [99, 99, 0, 0]; for (const q of this.near(p, 6.2, l)) { const i = q.lat < 0 ? 0 : 1, g = Math.abs(q.lat); if (g < o[i]) { o[i] = g; o[i + 2] = q.dy; } } return o; }
  /** Sleeper or bearer at a point: its middle to the right of the track, length and turn; null where another track lays it. */
  bearer(l: Line, p: TP): { c: number; w: number; sin: number; n: number } | null {
    let G = this.near(p, 9, l, .4).map(q => ({ at: q.lat, id: q.l.id, sin: q.sin })); if (!G.length) return { c: 0, w: 2.6, sin: 0, n: 1 }; G.push({ at: 0, id: l.id, sin: 0 }); G.sort((a, b) => a.at - b.at || a.id - b.id);
    const part = (k: number) => { const m = G.findIndex(q => q.id === l.id && q.at === 0); G = m < k ? G.slice(0, k) : G.slice(k); }; for (let k = 1; k < G.length; ) if (G[k].at - G[k - 1].at >= TIE) { part(k); k = 1; } else k++;
    // three tracks at once: no timber is that long, so it is cut in the widest gap
    while (G[G.length - 1].at - G[0].at > 3.7) { let b = 1; for (let k = 2; k < G.length; k++) if (G[k].at - G[k - 1].at > G[b].at - G[b - 1].at) b = k; part(b); }
    let sin = 0; for (const q of G) { if (q.id < l.id) return null; sin += q.sin; } const lo = G[0].at, hi = G[G.length - 1].at; return { c: (lo + hi) / 2, w: hi - lo + 2.6, sin: sin / G.length, n: G.length };
  }
}
/** Tracks closer than this lie on common bearers. */
const TIE = 2.72;
/** Edge of the ballast towards a track `g` metres away and `dy` higher: width of the flat part `w`, outer edge and its height. Tracks side by side meet halfway. */
export function bedEdge(g: number, dy: number, W: number, S: number): [w: number, e: number, h: number] { const m = g / 2; if (m >= W + S) return [W, W + S, -.2 - .75 * Math.min(1, S / 1.1)]; if (m <= W) return [m, m, -.2 + dy / 2]; return [W, m, -.2 - .75 * (m - W) / 1.1 + dy / 2]; }
