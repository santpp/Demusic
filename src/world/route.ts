import * as THREE from 'three';
import { prepareFan } from './atochafan';
import { prepareThroat } from './chamartinthroat';
import { loadJson } from './load';
import type { Frame, PlatformRect, StationData } from '../types';
export interface RouteJson {
  id: string; line: 'C-7' | 'C-10' | 'C-8a' | 'C-8b' | 'Regional' | 'Línea 2'; from_: string; to: string; step: number; xyz: number[]; ground: number[];
  flags: [number, number][]; speeds: [number, number][]; stations: StationData[];
  tracks: { s: [number, number]; t: 0 | 1; /** Metre gauge. */ g?: 1; /** Laid after the photographs, points and all (tools/map/c8s/tracks.py). */ laid?: 1; /** Smoothed there. */ even?: 1; /** Ends at a buffer: at its last point (1) or its first (2). */ stop?: 1 | 2; p: number[] }[]; over: [number, number, number][]; /** Foot crossings at rail level: place, from and to across the track, width, 1 of concrete. */ walks?: number[][];
}
const NAMES: Record<string, string> = { 'Atocha-Cercanías': 'Atocha', 'Madrid-Chamartín-Clara Campoamor': 'Chamartín-Clara Campoamor', 'Madrid-Príncipe Pío': 'Príncipe Pío', 'El Barrial-Centro Comercial Pozuelo': 'El Barrial-C.C. Pozuelo', 'Mirasierra - Paco de Lucía': 'Mirasierra-Paco de Lucía', 'Galapagar - La Navata': 'Galapagar-La Navata', 'Villalba de Guadarrama': 'Villalba' };
const UP = new THREE.Vector3(0, 1, 0);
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
    this.stations = d.stations.map(s => ({ ...s, name: NAMES[s.name] ?? s.name, plats: cleanPlatforms(s.plats, this.metro) }));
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
  static async load(id: string) { const r = new Route(await loadJson<RouteJson>(`${id}.json`)); await Promise.all([prepareThroat(r), prepareFan(r)]); return r; }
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
