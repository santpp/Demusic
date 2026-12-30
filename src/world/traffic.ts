// Other trains: Cercanías, regional and high-speed, drawn from outside only. lanes.ts decides where they run; here they are drawn.
import * as THREE from 'three';
import type { Quality, TrainId } from '../types';
import { aveFleet, aveLength, type Fleet, type LineKind } from '../trains/ave';
import { TRAINS } from '../trains/index';
import { loadCiviaPack } from '../trains/pack/civia';
import { loadM6000Pack, m6000FromPack } from '../trains/pack/m6000';
import { lean, type Shells, shells } from '../trains/shells';
import { R450_LENGTH } from '../trains/r450';
import { fanHeight } from './atochafan';
import { throatFast } from './chamartinthroat';
import { along, type Kind, type Lane, lanes, type Nb, Plan } from './lanes';
import { loadJson } from './load';
import { HALF, type Route } from './route';

type V3 = THREE.Vector3;
export interface TrafficView { s: number; v: number; time: number; night: number; under: number; /** In the scene's space, relative to its origin. */ camera: V3; playerLength: number }
const P = { x: 0, y: 0, z: 0 };
export class Traffic {
  readonly group = new THREE.Group(); /** 0..1: how strongly a train is passing beside the cab. */ passing = 0; /** The train that is meeting or overtaking: `ahead` metres to its near end, `u` metres of it already past, `side` −1 left, 1 right, `rel` the speed between both. */ meeting: { k: number; ahead: number; side: number; rel: number; u: number; car: number } | null = null; private bell = { k: 0, ahead: 0, side: 1, rel: 0, u: 0, car: 20 }; /** For checks. */ readonly plan: Plan;
  private origin = new THREE.Vector3(); private night = { value: 0 }; private bodies = new Map<Kind, Shells>(); private fleets = new Map<Kind, Fleet>(); private tick = 0;
  static async make(route: Route, rail: { nb: Nb[] }, q: Quality, train: TrainId, o: { double: boolean; weekend: boolean }): Promise<Traffic> {
    const low = q === 'low', metro = route.metro, fast = metro || low ? [] : throatFast(), keep: { x: number; y: number; z: number }[][] = [];
    // the high-speed trains of Atocha have their own plan: no lane crosses their tracks
    if (!metro && route.stations.some(s => s.name.startsWith('Atocha'))) { const d = await loadJson<{ c: number[]; tracks: Record<string, number[] | number>[] }>('atocha.json').catch(() => null); if (d) for (const t of d.tracks) for (const k of ['so', 'si', 'bo', 'bi']) { const a = t[k] as number[] | undefined; if (!a) continue; const l = []; for (let i = 0; i < a.length; i += 3) l.push({ x: a[i] / 50 + d.c[0], y: NaN, z: -(a[i + 1] / 50 + d.c[1]) }); keep.push(l); } }
    // rails at Atocha lie a little off the route's own height
    const nb = metro ? rail.nb : rail.nb.filter(t => !t.narrow).map(t => ({ tunnel: t.tunnel, pts: t.tunnel ? t.pts : t.pts.map(p => { const h = fanHeight(p.x, p.z); return h === h && Math.abs(h - p.y) < 3 ? { ...p, y: h } : p; }) })), L = lanes(route, nb, keep, fast), t = new Traffic(route, L, q, o, fast.length > 0);
    await t.load(q, train, !low && !metro); return t;
  }
  private size = new Map<Kind, number>([['civia', 98.16], ['s446', 76], ['r450', R450_LENGTH], ['metro', 72]]);
  private constructor(route: Route, L: { run: Lane[]; side: Lane[] }, private q: Quality, o: { double: boolean; weekend: boolean }, hs: boolean) {
    this.group.name = 'traffic'; const pick = <T>(a: T[], n: number) => { const b = [...a], r: T[] = []; while (r.length < n && b.length) r.push(b.splice(Math.floor(Math.random() * b.length), 1)[0]); return r; }, high = q === 'high';
    for (const k of ['md', 's130', 'ic', 'avant', 's103', 's102', 's112', 'avlo', 'ouigo', 'iryo'] as (LineKind & Kind)[]) this.size.set(k, aveLength(k));
    this.fast = hs ? pick<Kind>(['s103', 's112', 'avlo', 'ouigo', 'iryo', 'avant'], high ? 2 : 1) : []; this.slow = route.metro || q === 'low' ? [] : high ? ['md', 's130'] : ['md'];
    this.plan = new Plan(route, L.run, L.side, { double: o.double, weekend: o.weekend, low: q === 'low', lengths: k => this.size.get(k) ?? 100, fast: this.fast, slow: this.slow, r450: high && /^C-(7|10)$/.test(route.line) });
  }
  private fast: Kind[]; private slow: Kind[];
  private async load(q: Quality, train: TrainId, all: boolean) {
    const add = (k: Kind, s: Shells) => { this.bodies.set(k, s); this.size.set(k, s.len); this.group.add(s.group); }, rest = () => new Promise(r => setTimeout(r, 0));
    if (this.plan.metro) { const swap = Math.random() < .4, six = (train === 'm6000') !== swap, p = six ? await loadM6000Pack('low') : null; add('metro', shells(p ? m6000FromPack(p, true) : TRAINS.m3400.build('low'), 1, q, this.night, null, false)); return; }
    const n = !all ? 4 : q === 'high' ? 11 : 8, pack = await loadCiviaPack(q); add('civia', shells('civia', n, q, this.night, pack)); await rest(); add('s446', shells('s446', n, q, this.night)); await rest(); if (this.plan.o.r450) { add('r450', shells('r450', 1, q, this.night)); await rest(); }
    for (const k of [...this.slow, ...this.fast]) { const f = aveFleet(k as LineKind, k === 'md' ? 3 : 2, () => { /* open air */ }, this.night, null); this.fleets.set(k, f); this.group.add(f.group); await rest(); }
  }
  /** Everything is placed round the scene's own origin, afresh in every frame. */
  rebase(o: V3) { this.origin.copy(o); }
  private head = new THREE.Vector3(); private at = 0;
  update(dt: number, w: TrafficView) {
    this.at = w.s; const r = this.plan.route, o = this.origin, h = r.at(Math.max(0, Math.min(r.length, w.s)), this.head); this.night.value = Math.max(w.night, w.under > .5 ? .8 : 0); this.plan.update(dt, { s: w.s, v: w.v, time: w.time, x: h.x, y: h.y, z: h.z });
    for (const s of this.bodies.values()) { s.eye.copy(w.camera); s.begin(); } for (const f of this.fleets.values()) f.begin(); const cx = w.camera.x + o.x, cz = w.camera.z + o.z, near = new Set<Kind>(); let pass = 0; const tr = r.frame(Math.max(0, Math.min(r.length, w.s))).r, B = this.bell; B.k = 0; B.ahead = 999;
    const show = (l: Lane, kind: Kind, units: number, len: number, d: number, dir: 1 | -1, hint: { hint: number }) => {
      const e0 = Math.hypot(l.x[hint.hint] - cx, l.z[hint.hint] - cz); if (e0 > 1700 + len) return false; along(l, d, P, hint); const e = Math.hypot(P.x - cx, P.z - cz); if (e < 160 + len) near.add(kind);
      const at = { hint: hint.hint }, p = (b: number, v: V3) => { const u = d - dir * b; const g = along(l, u, P, at), K = l.k ? l.k[g] + (l.k[g + 1] - l.k[g]) * Math.max(0, Math.min(1, (u - l.d[g]) / (l.d[g + 1] - l.d[g] || 1))) : 0, tx = l.x[g + 1] - l.x[g], tz = l.z[g + 1] - l.z[g], q = K / (Math.hypot(tx, tz) || 1); lean.set(-tz * q, 1, tx * q); P.y += Math.abs(K) * HALF; /* still inside the tunnel it comes out of */ return v.set(P.x - o.x, P.y - o.y - (l.hs && u < 0 ? 80 : 0), P.z - o.z); }, s = this.bodies.get(kind);
      if (s) for (let i = 0; i < units; i++) s.put(p, i * s.len, i > 0, i === 0, i === units - 1); else this.fleets.get(kind)?.put(p, 0, -1); lean.set(0, 1, 0); return true;
    };
    for (const t of this.plan.runs) { show(t.lane, t.kind, t.units, t.len, t.d, t.dir, t); const k = this.beside(t.lane, t.d, t.d - t.dir * t.len, h, t.v, w.v, t.dir), S = this.spot; if (S.near && (k > B.k || (k === B.k && S.out < B.ahead))) { B.k = k; B.ahead = S.out; B.rel = S.rel; B.u = S.u; B.side = S.x * tr.x + S.z * tr.z > 0 ? 1 : -1; B.car = t.len / Math.max(1, Math.round(t.len / 19)); } pass = Math.max(pass, k); } this.meeting = B.k > 0 || B.ahead < 90 ? B : null;
    for (const t of this.plan.parked) show(t.lane, t.kind, t.units, t.len, t.d, t.dir, t); this.passing += (pass - this.passing) * Math.min(1, dt * 7);
    for (const s of this.bodies.values()) s.end(this.night.value); for (const [k, f] of this.fleets) { f.end(); f.group.visible = this.plan.runs.some(t => t.kind === k) || this.plan.parked.some(t => t.kind === k); if (this.tick % 20 === 0) f.group.traverse(m => { m.castShadow = this.q === 'high' && near.has(k); }); } this.tick++;
  }
  private spot = { near: false, out: 0, rel: 0, u: 0, x: 0, z: 0 };
  /** Is this train alongside the player's cab, and how close? Leaves the details in `spot`. */
  private beside(l: Lane, a: number, b: number, h: V3, v: number, own: number, dir: number) {
    const lo = Math.min(a, b), hi = Math.max(a, b), S = this.spot; S.near = false; let i = 0, m = 1e18, j = 0; { let x = 0, y = l.n - 1; while (y - x > 1) { const k = (x + y) >> 1; if (l.d[k] < lo - 120) x = k; else y = k; } j = x; } for (; j < l.n && l.d[j] < hi + 120; j++) { const e = (l.x[j] - h.x) ** 2 + (l.z[j] - h.z) ** 2; if (e < m) { m = e; i = j; } } if (m > 900 || Math.abs(l.y[i] - h.y) > 4) return 0;
    const n = Math.min(l.n - 1, i + 1), p = Math.max(0, i - 1), tx = l.x[n] - l.x[p], tz = l.z[n] - l.z[p], q = Math.hypot(tx, tz) || 1, ox = h.x - l.x[i], oz = h.z - l.z[i], d = l.d[i] + (ox * tx + oz * tz) / q, side = Math.abs(ox * tz - oz * tx) / q, out = Math.max(lo - d, d - hi, 0), fr = this.plan.route.frame(Math.max(0, this.at)).t, run = v * dir - own * Math.sign(tx * fr.x + tz * fr.z || 1) /* its speed as seen from the cab, along the lane */; if (Math.abs(run) < 1.5) return 0;
    S.near = side < 9 && (out === 0 || (d < lo ? run < 0 : run > 0)); S.out = out; S.rel = Math.abs(run); S.u = run > 0 ? hi - d : d - lo; S.x = -ox; S.z = -oz; return THREE.MathUtils.smoothstep(12 - out, 0, 12) * (1 - .8 * THREE.MathUtils.smoothstep(side, 4.5, 11)) * Math.min(1, .35 + Math.abs(run) / 45);
  }
  dispose() { for (const s of this.bodies.values()) s.dispose(); for (const f of this.fleets.values()) f.dispose(); this.group.removeFromParent(); }
}
