import { joinCercedilla } from './cercedilla';
import * as THREE from 'three';
import { fanHas, prepareFan } from './atochafan';
import { prepareThroat, throatPlace } from './chamartinthroat';
import { loadJson } from './load';
import type { Frame, PlatformRect, StationData } from '../types';
export interface RouteJson {
  id: string; line: 'C-9' | 'C-7' | 'C-10' | 'C-8a' | 'C-8b' | 'Regional' | 'Línea 2'; from_: string; to: string; step: number; xyz: number[]; ground: number[];
  flags: [number, number][]; speeds: [number, number][]; stations: StationData[];
  tracks: { s: [number, number]; t: 0 | 1; /** Metre gauge. */ g?: 1; /** Laid after the photographs, points and all (tools/map/c8s/tracks.py). */ laid?: 1; /** Smoothed there. */ even?: 1; /** Ends at a buffer: at its last point (1) or its first (2). */ stop?: 1 | 2; p: number[] }[]; over: [number, number, number][]; /** Foot crossings at rail level: place, from and to across the track, width, 1 of concrete. */ walks?: number[][];
}
const NAMES: Record<string, string> = { 'Atocha-Cercanías': 'Atocha', 'Madrid-Chamartín-Clara Campoamor': 'Chamartín-Clara Campoamor', 'Madrid-Príncipe Pío': 'Príncipe Pío', 'El Barrial-Centro Comercial Pozuelo': 'El Barrial-C.C. Pozuelo', 'Mirasierra - Paco de Lucía': 'Mirasierra-Paco de Lucía', 'Galapagar - La Navata': 'Galapagar-La Navata', 'Villalba de Guadarrama': 'Villalba' };
const UP = new THREE.Vector3(0, 1, 0);
/** Half the distance between the middles of the rails of Iberian gauge, and the places where the cant is worked out. */
export const HALF = .86; const CS = 5;
/** Remove duplicate mapped platforms and keep edges clear of the train. */
function cleanPlatforms(p: PlatformRect[], metro: boolean): PlatformRect[] {
  const near = (a: PlatformRect) => (a[2] <= 0 && a[3] >= 0 ? 0 : Math.min(Math.abs(a[2]), Math.abs(a[3]))), out: PlatformRect[] = [], edge = metro ? 1.32 : 1.62;
  for (const q of [...p].sort((a, b) => Math.abs(near(a) - 1.8) - Math.abs(near(b) - 1.8))) {
    const a = [...q] as PlatformRect, right = a[2] + a[3] > 0;
    if (right) { a[2] = near(a) < 3.2 ? edge : a[2]; if (a[3] - a[2] < 2.4) a[3] = a[2] + 2.4; } else { a[3] = near(a) < 3.2 ? -edge : a[3]; if (a[3] - a[2] < 2.4) a[2] = a[3] - 2.4; }
    if (!out.some(b => Math.min(a[1], b[1]) - Math.max(a[0], b[0]) > 8 && Math.min(a[3], b[3]) - Math.max(a[2], b[2]) > .3)) out.push(a);
  }
  return out;
}
export class Route {
  readonly n: number; readonly length: number; readonly line; readonly metro: boolean; readonly stations: StationData[];
  /** Local coordinates (east, up, -north) in doubles. */
  readonly X: Float64Array; readonly Y: Float64Array; readonly Z: Float64Array;
  readonly d: RouteJson;
  constructor(d: RouteJson) {
    this.d = d;
    const n = (this.n = d.xyz.length / 3); this.length = (n - 1) * d.step; this.line = d.line; this.metro = d.line === 'Línea 2';
    this.X = new Float64Array(n); this.Y = new Float64Array(n); this.Z = new Float64Array(n);
    for (let i = 0; i < n; i++) { this.X[i] = d.xyz[i * 3] / 100; this.Z[i] = -d.xyz[i * 3 + 1] / 100; this.Y[i] = d.xyz[i * 3 + 2] / 100; }
    if (!this.metro) { this.even(this.X); this.even(this.Z); }
    this.d = { ...d, tracks: d.tracks.filter(t => !this.crosses(t)) }; // before anything samples the tracks
    this.stations = d.stations.map(s => ({ ...s, name: NAMES[s.name] ?? s.name, plats: d.line === 'C-9' ? s.plats : cleanPlatforms(s.plats, this.metro) }));
  }
  /** A line on another level that the map gives our own height: it would be drawn straight across the running rails. */
  private crosses({ s, p }: RouteJson['tracks'][number]) {
    const { step } = this.d, i0 = Math.max(0, Math.floor(s[0] / step) - 3), i1 = Math.min(this.n - 1, Math.ceil(s[1] / step) + 3);
    for (let i = 0; i + 5 < p.length; i += 3) {
      const ax = p[i] / 100, az = -p[i + 1] / 100, ux = p[i + 3] / 100 - ax, uz = -p[i + 4] / 100 - az, lu = Math.hypot(ux, uz);
      for (let j = i0; j < i1; j++) {
        const vx = this.X[j + 1] - this.X[j], vz = this.Z[j + 1] - this.Z[j], wx = this.X[j] - ax, wz = this.Z[j] - az, D = ux * vz - uz * vx; if (Math.abs(D) < lu * Math.hypot(vx, vz) * .5) continue; // under 30 degrees: a junction
        const k = (wx * vz - wz * vx) / D, m = (wx * uz - wz * ux) / D; if (k < 0 || k > 1 || m < 0 || m > 1) continue;
        if (Math.abs(p[i + 2] / 100 - this.Y[j]) < 5) return true;
      }
    }
    return false;
  }
  /** Take out the centimetre rounding of the survey, so that the curvature changes gradually. Moves nothing by more than about a centimetre. */
  private even(a: Float64Array) { for (let k = 0; k < 2; k++) { const b = a.slice(); for (let i = 2; i + 2 < this.n; i++) { const e = (-b[i - 2] + 4 * b[i - 1] - 6 * b[i] + 4 * b[i + 1] - b[i + 2]) / 16; a[i] = b[i] + THREE.MathUtils.clamp(e, -.007, .007); } } }
  private cercedilla?: Route;
  stationSite(i: number) {
    const base = this.stations[i].name === 'Cercedilla' && this.cercedilla;
    return base ? { base, index: base.stations.findIndex(st => st.name === 'Cercedilla') } : { base: this, index: i };
  }
  static async load(id: string) {
    const d = await loadJson<RouteJson>(`${id}.json`);
    const base = d.line === 'C-9' ? new Route(await loadJson<RouteJson>('C8BF.json')) : undefined;
    if (base) joinCercedilla(d, base);
    const r = new Route(d);
    r.cercedilla = base;
    await Promise.all([prepareThroat(r), prepareFan(r)]);
    return r;
  }
  /** Catmull-Rom position. */
  at(s: number, out = new THREE.Vector3()) {
    const u = THREE.MathUtils.clamp(s / this.d.step, 0, this.n - 1.0001), i = Math.floor(u), t = u - i, c = (a: Float64Array) => {
      const p1 = a[i], p2 = a[i + 1], p0 = i ? a[i - 1] : 2 * p1 - p2, p3 = i + 2 < this.n ? a[i + 2] : 2 * p2 - p1;
      return p1 + .5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
    }; return out.set(c(this.X), c(this.Y), c(this.Z));
  }
  /** Point u (0..1) of segment i of another track, on the same kind of smooth curve as the player's. Heights are linear. */
  static bend(p: number[], i: number, u: number): [x: number, z: number] {
    const n = p.length / 3, c = (o: number, g: number) => { const p1 = p[i * 3 + o], p2 = p[i * 3 + 3 + o], p0 = i ? p[i * 3 - 3 + o] : 2 * p1 - p2, p3 = i + 2 < n ? p[i * 3 + 6 + o] : 2 * p2 - p1; return g * (p1 + .5 * u * (p2 - p0 + u * (2 * p0 - 5 * p1 + 4 * p2 - p3 + u * (3 * (p1 - p2) + p3 - p0)))) / 100; };
    return [c(0, 1), c(1, -1)];
  }
  /** Signed curvature (1 / radius, positive to the right) averaged over a car length. */
  curve(s: number) { const a = this.at(Math.max(0, s - 12)), m = this.at(s), b = this.at(Math.min(this.length, s + 12)), ux = m.x - a.x, uz = m.z - a.z, vx = b.x - m.x, vz = b.z - m.z; return Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz) / 12; }
  private tilt?: Float32Array;
  /** Superelevation in millimetres, positive when the train leans to the right: what the speed of the line asks for less an allowed deficiency, eased in and out. */
  get halfGauge() { return this.line === 'C-9' ? .535 : HALF; }
  private bank(): Float32Array {
    const n = Math.ceil(this.length / CS) + 1, t = new Float32Array(n); if (this.metro) return t; const cap = new Float32Array(n).fill(this.line === 'C-9' ? 85 : 140), hold = new Float32Array(n), G = 2 * this.halfGauge * 1000 / 9.81;
    for (const st of this.stations) for (const p of st.plats) if (Math.min(Math.abs(p[2]), Math.abs(p[3])) < 3.2) for (let i = Math.max(0, Math.floor(p[0] / CS)); i <= Math.min(n - 1, p[1] / CS); i++) { hold[i] = 1; cap[i] = st.ug ? 60 : 100; }
    for (let i = 0; i < n; i++) { const s = i * CS; if (this.tunnel(s)) cap[i] = Math.min(cap[i], 80); }
    // points beside or in our track: less
    for (const k of this.d.tracks) for (const e of [0, k.p.length - 3]) { const x = k.p[e] / 100, z = -k.p[e + 1] / 100, s0 = Math.min(this.n - 1, Math.max(0, Math.round(k.s[e ? 1 : 0] / this.d.step))); let b = 9, w = -1; for (let j = Math.max(0, s0 - 6); j <= Math.min(this.n - 1, s0 + 6); j++) for (let u = 0; u < 1 && j + 1 < this.n; u += .1) { const q = Math.hypot(this.X[j] + (this.X[j + 1] - this.X[j]) * u - x, this.Z[j] + (this.Z[j + 1] - this.Z[j]) * u - z); if (q < b) { b = q; w = (j + u) * this.d.step; } } if (b < 1.2) for (let i = Math.max(0, Math.floor((w - 35) / CS)); i <= Math.min(n - 1, (w + 35) / CS); i++) cap[i] = Math.min(cap[i], 60); }
    for (let i = 0; i < n; i++) { const s = Math.min(this.length, i * CS), c = this.curve(s), r = 1 / Math.max(1e-6, Math.abs(c)); if (r > 5000) continue; const v = this.limit(s) / 3.6; let e = hold[i] ? 5e4 / r * THREE.MathUtils.clamp((3e3 - r) / 1e3, 0, 1) : .7 * G * v * v / r; /* by a platform trains stop: from the radius alone */ const q = this.at(s); if (fanHas(q.x, q.z) || throatPlace(q) !== null) e = cap[i] = 0; t[i] = Math.sign(c) * Math.min(150, e); }
    for (let k = 0; k < 2; k++) { const b = t.slice(); for (let i = 0; i < n; i++) { let a = 0; for (let j = -4; j <= 4; j++) a += b[Math.max(0, Math.min(n - 1, i + j))]; t[i] = a / 9; } }
    const lim = CS * 2; for (let i = 1; i < n; i++) cap[i] = Math.min(cap[i], cap[i - 1] + lim); for (let i = n - 2; i >= 0; i--) cap[i] = Math.min(cap[i], cap[i + 1] + lim); // at most 2 mm a metre
    for (let i = 0; i < n; i++) { t[i] = Math.sign(t[i]) * Math.min(cap[i], Math.max(0, Math.abs(t[i]) - 5)); }
    const by = (v: number, o: number) => THREE.MathUtils.clamp(v, o > 0 ? 0 : o - lim, o < 0 ? 0 : o + lim); for (let i = 1; i < n; i++) t[i] = by(t[i], t[i - 1]); for (let i = n - 2; i >= 0; i--) t[i] = by(t[i], t[i + 1]);
    return t;
  }
  /** Cant of the player's track as a slope across the rails, positive when it falls to the right. The inner rail keeps the height of the route, the outer one is raised. */
  cant(s: number) { const t = (this.tilt ??= this.bank()), u = Math.max(0, Math.min(t.length - 1.001, s / CS)), i = Math.floor(u); return (t[i] + (t[i + 1] - t[i]) * (u - i)) / (2000 * this.halfGauge); }
  /** The same for a track beside it that runs along (tx, tz), positive when it falls to its own right: level again 9 to 14 m off, or on another level. */
  lean(p: { x: number; y: number; z: number; s: number }, tx: number, tz: number) {
    if (!(p.s >= 0 && p.s <= this.length)) return 0; const c = this.cant(p.s); if (!c) return 0; const f = this.frame(p.s), dx = p.x - f.p.x, dz = p.z - f.p.z, h = Math.hypot(f.t.x, f.t.z), k = (tx * f.t.x + tz * f.t.z) / h;
    if (Math.abs(p.y - f.p.y) > .8) return 0; return c * Math.sign(k) * THREE.MathUtils.clamp((14 - Math.abs(dx * f.r.x + dz * f.r.z)) / 5, 0, 1) * THREE.MathUtils.clamp((Math.abs(k) - .94) / .04, 0, 1);
  }
  frame(s: number, origin?: THREE.Vector3): Frame {
    const p = this.at(s), a = this.at(Math.max(0, s - 1)), t = this.at(Math.min(this.length, s + 1)).sub(a).normalize();
    const r = new THREE.Vector3().crossVectors(t, UP).normalize(); if (origin) p.sub(origin); return { p, t, r };
  }
  private look<T>(a: [number, T][], s: number) { let lo = 0, hi = a.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (a[m][0] <= s) lo = m; else hi = m - 1; } return a[lo][1]; }
  flag(s: number) { return this.look(this.d.flags, s); }
  tunnel(s: number) { return (this.flag(s) & 1) !== 0; }
  /** Under a building or a wide bridge: a roof overhead, but open at the sides and ends. */
  covered(s: number) { return (this.flag(s) & 4) !== 0; }
  bridge(s: number) { return (this.flag(s) & 2) !== 0; }
  limit(s: number) { return this.look(this.d.speeds, s); }
  gradient(s: number) { return (this.at(s + 10).y - this.at(s - 10).y) / 20; }
  ground(s: number) { const i = Math.min(this.d.ground.length - 1, Math.max(0, s / (this.d.step * 5))), j = Math.floor(i), k = Math.min(j + 1, this.d.ground.length - 1); return (this.d.ground[j] * (1 - i + j) + this.d.ground[k] * (i - j)) / 10; }
  tracksAt(s: number): number[] {
    const f = this.frame(s), o = [0];
    for (const t of this.d.tracks) {
      if (s < t.s[0] - 20 || s > t.s[1] + 20) continue;
      for (let i = 0; i + 5 < t.p.length; i += 3) {
        const ax = t.p[i] / 100 - f.p.x, az = -t.p[i + 1] / 100 - f.p.z, bx = t.p[i + 3] / 100 - f.p.x, bz = -t.p[i + 4] / 100 - f.p.z;
        const da = ax * f.t.x + az * f.t.z, db = bx * f.t.x + bz * f.t.z; if (da * db > 0 || da === db) continue;
        let k = da / (da - db), q = Route.bend(t.p, i / 3, k); for (let n = 0; n < 2; n++) { k -= ((q[0] - f.p.x) * f.t.x + (q[1] - f.p.z) * f.t.z) / (db - da); q = Route.bend(t.p, i / 3, THREE.MathUtils.clamp(k, 0, 1)); }
        const l = (q[0] - f.p.x) * f.r.x + (q[1] - f.p.z) * f.r.z;
        if (Math.abs(l) < 60 && !o.some(x => Math.abs(x - l) < 1.4)) o.push(l);
      }
    }
    return o.sort((a, b) => a - b);
  }
}
