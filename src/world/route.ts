import * as THREE from 'three';
import type { Frame, PlatformRect, StationData } from '../types';
export interface RouteJson {
  id: string; line: 'C-7' | 'C-10' | 'Línea 2'; from_: string; to: string; step: number; xyz: number[]; ground: number[];
  flags: [number, number][]; speeds: [number, number][]; stations: StationData[];
  tracks: { s: [number, number]; t: 0 | 1; p: number[] }[]; over: [number, number, number][];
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
  constructor(readonly d: RouteJson) {
    const n = (this.n = d.xyz.length / 3); this.length = (n - 1) * d.step; this.line = d.line; this.metro = d.line === 'Línea 2';
    this.X = new Float64Array(n); this.Y = new Float64Array(n); this.Z = new Float64Array(n);
    for (let i = 0; i < n; i++) { this.X[i] = d.xyz[i * 3] / 100; this.Z[i] = -d.xyz[i * 3 + 1] / 100; this.Y[i] = d.xyz[i * 3 + 2] / 100; }
    this.stations = d.stations.map(s => ({ ...s, name: NAMES[s.name] ?? s.name, plats: cleanPlatforms(s.plats, this.metro) }));
  }
  static async load(id: string, base = import.meta.env.BASE_URL) { const r = await fetch(`${base}data/${id}.json`); if (!r.ok) throw new Error(`Route ${id}: ${r.status}`); return new Route(await r.json()); }
  /** Catmull-Rom position. */
  at(s: number, out = new THREE.Vector3()) {
    const u = THREE.MathUtils.clamp(s / this.d.step, 0, this.n - 1.0001), i = Math.floor(u), t = u - i, c = (a: Float64Array) => {
      const p1 = a[i], p2 = a[i + 1], p0 = i ? a[i - 1] : 2 * p1 - p2, p3 = i + 2 < this.n ? a[i + 2] : 2 * p2 - p1;
      return p1 + .5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)));
    }; return out.set(c(this.X), c(this.Y), c(this.Z));
  }
  frame(s: number, origin?: THREE.Vector3): Frame {
    const p = this.at(s), a = this.at(Math.max(0, s - 1)), t = this.at(Math.min(this.length, s + 1)).sub(a).normalize();
    const r = new THREE.Vector3().crossVectors(t, UP).normalize(); if (origin) p.sub(origin); return { p, t, r };
  }
  private look<T>(a: [number, T][], s: number) { let lo = 0, hi = a.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (a[m][0] <= s) lo = m; else hi = m - 1; } return a[lo][1]; }
  flag(s: number) { return this.look(this.d.flags, s); }
  tunnel(s: number) { return (this.flag(s) & 1) !== 0; }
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
        const k = da / (da - db), l = (ax + (bx - ax) * k) * f.r.x + (az + (bz - az) * k) * f.r.z;
        if (Math.abs(l) < 60 && !o.some(x => Math.abs(x - l) < 1.4)) o.push(l);
      }
    }
    return o.sort((a, b) => a - b);
  }
}
