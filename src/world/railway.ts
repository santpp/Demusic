import * as THREE from 'three';
import { Fan, fanBed, fanHas, fanIn, fanLines, fanOwn, fanSettle } from './atochafan';
import { Throat, throatBed, throatBox, throatLines, throatPlace, throatPortals } from './chamartinthroat';
import { pioAt, pioKerb, pioReach, pioStreet, pioTrack, PIO_STOREY } from './paseorey';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mountain } from './mountain';
import type { Quality, RouteId, StationModel } from '../types';
import { stationInSteps } from '../stations';
import type { Stage } from './stage';
import type { Sim } from '../sim/sim';
import { Route } from './route';
import type { Terrain } from './terrain';
import { ballastTex, canvas, concreteTex, normalFrom, rng, slabTex } from './textures';
import { ML2_AT, roofMast, stationGround } from './pozuelo';
import { Ml2 } from './ml2';
import { bedEdge, between, type Line, RAILWAY, type TP, Turnouts } from './turnouts';
import { cercaniasClear } from '../stations/cercanias';
import { against } from '../stations/cercanias/config';

const CH = 100, V3 = THREE.Vector3; /** Half the distance between rail middles on the metre gauge of the C-9. */ const METRE = .535;
type Strip = { p: number[]; n: number[]; u: number[]; i: number[] };
/** Overhead wires thin out with distance: a line one pixel wide would look like a cable from 200 m on. */
const thin = () => { const m = new THREE.LineBasicMaterial({ color: 0x35332f, transparent: true, depthWrite: false }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('void main() {', 'varying float vFar;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\nvFar = - mvPosition.z;'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vFar;\nvoid main() {').replace('#include <opaque_fragment>', 'diffuseColor.a *= clamp( 47. / max( vFar, 1. ), 0., 1. ) * ( 1. - smoothstep( 170., 330., vFar ) );\n#include <opaque_fragment>'); }; return m; };
const strip = (): Strip => ({ p: [], n: [], u: [], i: [] });
interface Pt { x: number; y: number; z: number; tx: number; tz: number; s: number }
/** A neighbouring track as surveyed, piece by piece: other trains run on these. */
interface Nb { pts: Pt[]; tunnel: boolean; narrow?: boolean; sure?: boolean }
interface Chunk { k: number; group: THREE.Group; origin: THREE.Vector3; own: { dispose(): void }[] }
interface Portal { s: number; into: 1 | -1 }
/** Stations with lattice portals over all tracks: along-track reach and mast lines in the reference frame, metres. `at`: surveyed places of the portals, `rev`: origin of the reverse route, `mid`: masts between the outer ones, `low`: feet of the two outer masts, `plain`: ordinary track bed instead of a viaduct, `full`: ballast with its shoulders between the platforms, `arms`: white lattice masts on both sides, each with a bent arm over its own track, everywhere but at the portals listed in `truss`. */
interface Gantry { a: [number, number]; d: [number, number]; foot: number; at?: number[]; rev?: [number, number]; mid?: number[]; low?: [number, number]; plain?: boolean; full?: boolean; arms?: [number, number]; truss?: number[] }
const GANTRY: Record<string, Gantry> = { Pitis: { a: [-176, 128], d: [-13.15, 22.9], foot: .68, rev: [-62.9, -4.06], low: [-1, -.6], plain: true }, 'Ramón y Cajal': { a: [-128, 176], d: [-8, 7.2], foot: .68, rev: [79.4, -3.62], low: [-1.4, -.9], plain: true }, Aravaca: { a: [-60, 190], d: [-8.9, 7.3], foot: .68, at: [-50, -4, 60.5, 112, 162], rev: [.5, -3.51], plain: true }, 'Pinar de Las Rozas': { a: [-175, 172], d: [-15.4, 29.4], foot: .55, at: [-167, -115, -69, -29, 62, 110, 160], rev: [16.6, -3.66], mid: [4.35], low: [-1.4, .3], plain: true },  Vallecas: { a: [-140, 140], d: [-21.7, 8.1], foot: .55 }, 'El Escorial': { a: [-112, 112], d: [-30.6, 6], foot: .68, at: [-105, -66, -26, 33, 72, 108], rev: [-48.25, -5.8], low: [-1, .68], plain: true, full: true }, 'Las Zorreras-Navalquejigo': { a: [-126, 126], d: [-8.25, 4.8], foot: .68, at: [-119, -76, -23.5, 21, 71, 119], rev: [-.15, -3.45], low: [.68, .68], plain: true, full: true, arms: [-6.7, 3.2], truss: [-23.5] }, 'San Yago': { a: [-128, 128], d: [-6.4, 3.2], foot: .68, at: [-124, -78, -31, 15.4, 63.4, 112], rev: [-1.1, -3.17], plain: true, full: true, arms: [-6.4, 3.2] } };

/** Everything that follows the track: rails, wires, tunnels, bridges, signals and stations. */
export class Railway {
  readonly group = new THREE.Group(); private chunks = new Map<number, Chunk>(); private stations = new Map<number, { m: StationModel; o: THREE.Vector3; pave?: { t: THREE.Texture; w: number } }>(); private origin = new V3();
  readonly nb: Nb[] = []; /** The tracks as they are laid. */ readonly web: Turnouts; private sup: number[]; private ext: Float32Array; private portals: Portal[] = []; private lamps: { i: number; m: THREE.Mesh[]; k: number }[] = [];
  private pave = { value: null as THREE.Texture | null }; private paveAt = { value: new THREE.Vector4(1e9, 1e9, 0, -1e9) }; private gauge: number; readonly wire: number; private top: number; private side: number; private mats; private boxG = new THREE.BoxGeometry(1, 1, 1); private fine: { k: number; im: THREE.Object3D; d: number }[] = []; private tuft = (() => { const l = [0, 1, 2].map(i => { const g = new THREE.PlaneGeometry(.74, .56).translate(0, .28, 0), u = g.attributes.uv, p = g.attributes.position; for (let k = 0; k < 4; k++) { u.setX(k, (i + u.getX(k)) / 4); if (p.getY(k) > .3) p.setZ(k, .1); } return g.translate(0, 0, .05).rotateY(i * 2.1); }), g = mergeGeometries(l)!, n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); return g; })(); private numTex = new Map<string, THREE.Material>();
  constructor(readonly route: Route, private terrain: Terrain | null, private q: Quality, private sim: Sim) {
    const m = route.metro; this.sup = this.supports(); this.gauge = route.line === 'C-9' ? METRE : m ? .7575 : .87; this.wire = m ? 4.05 : 5.3; this.top = m ? 4.7 : 6.7; this.side = m ? 1.95 : 2.75;
    const conc = concreteTex(), bal = ballastTex(), pool = canvas(256, 256, c => { // light pools from wall lamps, repeating every 25 m
      c.fillStyle = m ? '#2a241d' : '#171816'; c.fillRect(0, 0, 256, 256); for (const y of m ? [78, 178] : [48, 208]) for (const x of [0, 256]) { const g = c.createRadialGradient(x, y, 2, x, y, m ? 125 : 74); g.addColorStop(0, m ? 'rgba(255,228,186,.95)' : 'rgba(232,240,232,.8)'); g.addColorStop(.18, m ? 'rgba(214,170,118,.45)' : 'rgba(168,176,166,.4)'); g.addColorStop(.55, m ? 'rgba(120,88,58,.2)' : 'rgba(84,88,82,.16)'); g.addColorStop(1, 'rgba(80,56,34,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); }
    });
    const S = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
    this.mats = {
      ballast: S({ color: 0xb3a596, map: bal, normalMap: normalFrom(bal, 3), roughness: 1 }), slab: S({ map: slabTex(), roughness: .95 }), sleeper: S({ color: 0x968f84, roughness: .9 }), clip: S({ color: 0x4a3a2e, metalness: .4, roughness: .7 }), head: S({ color: 0xc9ccd0, metalness: 1, roughness: .22 }), web: S({ color: 0x4e3d32, metalness: .1, roughness: .85 }),
      steel: S({ color: 0x9aa0a3, metalness: .7, roughness: .5 }), conc: S({ map: conc, normalMap: normalFrom(conc, 1.5), roughness: .95, side: THREE.DoubleSide }), tunnel: S({ map: conc, color: m ? 0xb8b2a8 : 0xa39d94, roughness: .95, emissive: 0xffffff, emissiveMap: pool, emissiveIntensity: 1, side: THREE.DoubleSide }),
      lamp: new THREE.MeshBasicMaterial({ color: m ? 0xfff0d2 : 0xf2f7ee, toneMapped: false }), cable: S({ color: 0x1d1c1b, roughness: .9 }), line: thin(), dark: S({ color: 0x111214, roughness: .7 }), white: S({ color: 0xf2f2ee, roughness: .7 }), asphalt: S({ color: 0x4e4d4c, roughness: 1 }), insul: S({ color: 0x6e3b28, roughness: .4 }), red: S({ color: 0xb3261e, roughness: .6 }), mast: S({ color: 0x5b656c, metalness: .35, roughness: .6 }),
    };
    // Ground is not drawn where a station has its own paving: a plan of the paved areas of the nearest station, with the height it applies up to.
    if (terrain) {
      const M = terrain.mat, make = M.ground.bind(M), cut = <T extends THREE.Material>(g: T) => { if (g.userData.paved) return g; g.userData.paved = true; const f = g.onBeforeCompile, key = g.customProgramCacheKey; g.onBeforeCompile = (x, y) => { f.call(g, x, y); x.uniforms.uPave = this.pave; x.uniforms.uPaveAt = this.paveAt; x.fragmentShader = `uniform sampler2D uPave;uniform vec4 uPaveAt;\n${x.fragmentShader}`.replace('#include <clipping_planes_fragment>', '{vec2 q=(vW.xz-uPaveAt.xy)*uPaveAt.z+.5;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&vW.y<uPaveAt.w&&texture2D(uPave,q).r>.5)discard;}\n#include <clipping_planes_fragment>'); }; g.customProgramCacheKey = () => `${key.call(g)}+pave`; g.needsUpdate = true; return g; };
      M.ground = (...a) => cut(make(...a)); terrain.group.traverse(o => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m?.customProgramCacheKey?.().startsWith('ground')) cut(m); });
    }
    for (const t of route.d.tracks) {
      const pts: Pt[] = [], lo = Math.max(0, Math.floor(t.s[0] / route.d.step) - 3), hi = Math.min(route.n - 2, Math.ceil(t.s[1] / route.d.step) + 3), P = t.p, m0 = P.length / 3;
      const put = (x: number, y: number, z: number) => { let b = 1e18, s = 0; for (let j = lo; j <= hi; j++) { const ux = route.X[j + 1] - route.X[j], uz = route.Z[j + 1] - route.Z[j], k = Math.max(0, Math.min(1, ((x - route.X[j]) * ux + (z - route.Z[j]) * uz) / (ux * ux + uz * uz))), d = (route.X[j] + ux * k - x) ** 2 + (route.Z[j] + uz * k - z) ** 2; if (d < b) { b = d; s = (j + k) * route.d.step; } } pts.push({ x, y, z, s, tx: 0, tz: 0 }); };
      for (let i = 0; i < m0; i++) {
        const y = P[i * 3 + 2] / 100; put(P[i * 3] / 100, y, -P[i * 3 + 1] / 100); if (i + 1 >= m0) break;
        const [ax, az] = Route.bend(P, i, .02), [bx, bz] = Route.bend(P, i, 0), [cx, cz] = Route.bend(P, i, .98), [ex, ez] = Route.bend(P, i, 1), L = Math.hypot(ex - bx, ez - bz), turn = Math.abs(Math.atan2((ax - bx) * (ez - cz) - (az - bz) * (ex - cx), (ax - bx) * (ex - cx) + (az - bz) * (ez - cz))), n = Math.max(1, Math.min(8, Math.ceil(L / Railway.chord(L / Math.max(1e-6, turn), 12, q))));
        for (let k = 1; k < n; k++) { const [x, z] = Route.bend(P, i, k / n); put(x, y + (P[i * 3 + 5] / 100 - y) * k / n, z); }
      }
      const n = pts.length;
      pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; p.tx = (b.x - a.x) / l; p.tz = (b.z - a.z) / l; });
      // Follow the player's track height wherever the tracks run side by side.
      if (route.line !== 'C-9' && !t.g /* the metre gauge climbs away on its own */) for (const p of pts) { const h = route.at(p.s).y; if (p.s > .5 && p.s < route.length - .5 && Math.abs(h - p.y) < 3) p.y = h; } // but not past its end
      { const st = route.stations.find(x => x.name === 'Príncipe Pío'); if (st) { const y0 = route.at(st.s).y; for (const p of pts) p.y = pioTrack(route.d.id, p.x, -p.z, p.y, y0, route.at(p.s).y); } } // two levels of tracks
      this.nb.push({ pts, tunnel: !!t.t, narrow: !!t.g, sure: !!t.laid });
    }
    this.stops = route.d.tracks.filter(t => t.stop).map(t => { const i = t.stop === 1 ? t.p.length - 3 : 0; return [t.p[i] / 100, -t.p[i + 1] / 100]; });
    this.web = new Turnouts(route, this.gauge, q !== 'low'); const inFan = (p: Pt) => !m && fanHas(p.x, p.z); /* laid by the fan at Atocha */
    for (const t of this.nb) { const P = t.pts, F = P.map(p => !t.tunnel && inFan(p)); for (let i = 0, a = -1; i < P.length; i++) { const on = i + 1 < P.length && !(F[i] && F[i + 1]); if (on && a < 0) a = i; if (!on && a >= 0) { this.web.add(P.slice(a, i + 1), t.narrow ? METRE : route.line === 'C-9' ? .87 : this.gauge, t.tunnel, RAILWAY, [a > 0, i + 1 < P.length], -1, t.sure); a = -1; } } }
    if (!m) { throatLines(this.web); fanLines(this.web); } this.web.solve(); if (!m) fanSettle(this.web);
    if (!m) { this.throat = Throat.make(q, this.web); if (this.throat) this.group.add(this.throat.group); this.fan = Fan.make(q, this.mats, this.sup, this.web); if (this.fan) this.group.add(this.fan.group); }
    // Tunnel extents (left, right) every 20 m, widened then smoothed so the bore always clears each track.
    const N = Math.ceil(route.length / 20) + 1, L = new Float32Array(N), R = new Float32Array(N); this.ext = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) { const s = i * 20; if (!route.tunnel(Math.min(s, route.length))) continue; const c = this.cluster(s, 6.2); L[i] = c[0]; R[i] = c[c.length - 1]; }
    for (let i = 0; i < N; i++) { let l = 0, r = 0, n = 0; for (let j = -2; j <= 2; j++) { let a = 0, b = 0; for (let k = -3; k <= 3; k++) { const q = Math.max(0, Math.min(N - 1, i + j + k)); a = Math.min(a, L[q]); b = Math.max(b, R[q]); } l += a; r += b; n++; } this.ext[i * 2] = Math.max(l / n, -26) - this.side; this.ext[i * 2 + 1] = Math.min(r / n, 26) + this.side; }
    route.d.flags.forEach((f, i, a) => { if (i && (f[1] & 1) !== (a[i - 1][1] & 1)) this.portals.push({ s: f[0], into: f[1] & 1 ? 1 : -1 }); });
  }
  /** Where s lies in the approaches to Chamartín, or NaN. */
  private chm(s: number) { const a = this.route.metro ? null : throatPlace(this.route.at(s)); return a ?? NaN; }
  /** Longest straight piece for a curve of radius r: 2 m below 650 m, `max` on straight track. */
  static chord(r: number, max: number, q: Quality) { r = Math.abs(r); return q === 'low' ? Math.min(max, 6) : Math.min(max, (r < 130 ? 1 : r < 650 ? 2 : r < 1500 ? 10 / 3 : max) * (q === 'high' ? 1 : 1.5)); }
  /** Piece length for part of a chunk, dividing it evenly. */
  private piece(s0: number, len: number, max: number) { let c = 0; for (let s = s0; s <= s0 + len; s += 5) c = Math.max(c, Math.abs(this.route.curve(s))); return len / Math.max(1, Math.ceil(len / Railway.chord(1 / Math.max(1e-6, c), max, this.q) - .01)); }
  /** Lateral offsets of the group of tracks around the player's, split where the gap exceeds `gap`. */
  private cluster(s: number, gap: number) { const t = this.route.tracksAt(s); let i = t.indexOf(0), a = i, b = i; while (a > 0 && t[a] - t[a - 1] < gap) a--; while (b < t.length - 1 && t[b + 1] - t[b] < gap) b++; return t.slice(a, b + 1); }
  extent(s: number) { const u = Math.max(0, Math.min(this.ext.length / 2 - 1.001, s / 20)), i = u | 0, t = u - i; return [this.ext[i * 2] * (1 - t) + this.ext[i * 2 + 2] * t, this.ext[i * 2 + 1] * (1 - t) + this.ext[i * 2 + 3] * t] as const; }
  private stationRange(i: number) { const st = this.route.stations[i]; let a = st.s - 40, b = st.s + 40; for (const p of st.plats) { a = Math.min(a, p[0]); b = Math.max(b, p[1]); } return [a - 12, b + 12] as const; }
  /** Places where a siding ends at a buffer. */ private stops: number[][] = [];
  private throat: Throat | null = null; private fan: Fan | null = null; /** Trams of ML2 beside Aravaca. */ private ml2?: Ml2;
  rebase(o: THREE.Vector3) { this.origin.copy(o); this.throat?.rebase(o); this.fan?.rebase(o); this.ml2?.rebase(o); for (const c of this.chunks.values()) c.group.position.subVectors(c.origin, o); for (const s of this.stations.values()) s.m.group.position.subVectors(s.o, o); }

  /** Keep the line loaded around `s`. Builds one piece per call unless `all`. Returns true when nothing is pending. */
  update(s: number, all = false) {
    const under = this.route.tunnel(s), ahead = under ? this.q === 'low' ? 1100 : 1500 : this.q === 'high' ? 2600 : this.q === 'medium' ? 2000 : 1100, a = Math.max(0, Math.floor((s - 420) / CH)), b = Math.min(Math.floor(this.route.length / CH), Math.floor((s + ahead) / CH)); let pending = false;
    // While the train stands with its doors open, every station that will be needed before the next stop is built: that work would be felt at speed.
    const nx = Math.min(this.route.stations.length - 1, this.sim.next + 1), rest = !all && this.sim.v < .05 && Math.max(...this.sim.doors) > .98, upto = this.route.stations[nx].s + ahead + 250;
    let wait = 1e9; /* pieces of line within a station wait for it */
    this.route.stations.forEach((_, i) => {
      const [r0, r1] = this.stationRange(i), near = (r1 > s - 450 && r0 < s + ahead + 150) || (rest && i >= nx && r0 < upto), keep = i >= this.sim.next && r0 < upto + 300, have = this.stations.get(i);
      if (near && !have) { if (all) { if (this.rising?.i === i) this.rising = null; for (const g = this.addStation(i, true); !g.next().done;); } else { wait = Math.min(wait, Math.floor((r0 - 40) / CH) - 1); if (!this.rising) this.rising = { i, g: this.addStation(i, false) }; } pending = true; } else if (have && (r1 < s - 900 || (r0 > s + ahead + 900 && !keep))) { this.stage?.leave(have.m.group); this.group.remove(have.m.group); have.m.dispose(); if (this.ml2 && this.route.stations[i].name === 'Aravaca') this.ml2.group.visible = false; have.pave?.t.dispose(); this.stations.delete(i); }
    });
    for (const [k, c] of this.chunks) if (k < a - 1 || k > b + 2) { this.group.remove(c.group); c.own.forEach(o => o.dispose()); this.chunks.delete(k); this.lamps = this.lamps.filter(l => l.k !== k); this.fine = this.fine.filter(l => l.k !== k); }
    if (this.rising && this.rising.g.next().done) this.rising = null;
    for (let k = a, n = all ? 999 : 1; k <= Math.min(b, all ? b : wait); k++) if (!this.chunks.has(k)) { if (n-- <= 0) { pending = true; break; } this.build(k); }
    return !pending;
  }
  /** Whether the tunnel around `s` is laid, as far as one sees in it: until then the landscape would show through. True in the open. */
  bored(s: number) { const R = this.route; for (let x = s - 20; x < s + 500; x += CH / 2) { const y = Math.max(0, Math.min(R.length, x)); if (!R.tunnel(y)) { if (x >= s) break; continue; } if (!this.chunks.has(Math.min(Math.floor(R.length / CH), Math.floor(y / CH)))) return false; } return true; }
  /** The station being built, a few milliseconds per frame. */
  private rising: { i: number; g: Generator<void, void> } | null = null; /** Set by the game. */ stage?: Stage;
  /** The light rail at Aravaca: made while the journey loads, shown when its station is. */
  prepare() { this.trams(false); }
  private trams(on: boolean) { const st = this.route.stations.find(x => x.name === 'Aravaca'); if (!st || !this.terrain) return; const o = this.route.at(st.s); if (!this.ml2) { const t = this.terrain; this.ml2 = new Ml2(this.q, o.y - ML2_AT.rail, (x, z) => { const h = t.height(x, z); return h === null ? null : h; }); this.ml2.rebase(this.origin); this.group.add(this.ml2.group); } this.ml2.group.visible = on; }
  private *addStation(i: number, all: boolean): Generator<void, void> {
    const { base, index } = this.route.stationSite(i);
    const st = base.stations[index], o = base.at(st.s), shared = base !== this.route;
    if (st.name === 'Aravaca') this.trams(true);
    const steps = stationInSteps({ station: st, line: base.line, route: base.d.id as RouteId, index, count: base.stations.length, stationNames: base.stations.map(x => x.name), quality: this.q, due: shared ? undefined : j => this.sim.stops[j].due, train: this.sim.train.id, coaches: this.sim.coaches, rush: this.sim.rush, stop: shared ? undefined : this.sim.stops[i].stop, frame: s => base.frame(s, o), tunnel: s => !!base.tunnel(Math.max(0, Math.min(base.length, s))), tracksAt: s => base.tracksAt(s), groundAt: (s, d) => { const f = base.frame(s), h = this.terrain?.height(f.p.x + f.r.x * d, f.p.z + f.r.z * d); return h == null ? -.9 : h - f.p.y; } }); let r = steps.next(), t = performance.now(); while (!r.done) { if (!all && performance.now() - t > 2.5) { yield; t = performance.now(); } r = steps.next(); } const m = r.value;
    if (shared) {
      // The C-8b passengers must not board through the doors of the 442.
      const update = m.update;
      m.update = (dt, state) => update(dt, { ...state, open: 0, doors: [], trainS: st.s + state.trainS - this.route.stations[i].s });
    }
    if (!all) yield;
    m.group.position.subVectors(o, this.origin); this.group.add(m.group); if (!all) this.stage?.enter(m.group); this.stations.set(i, { m, o, pave: this.plan(m) });
  }
  /** Plan of a station's paved areas, white on black, w metres across. */
  private plan(m: StationModel) {
    const P = m.group.userData.floors as [number, number][][] | undefined; if (!P?.length || !this.terrain) return; let w = 0; for (const p of P) for (const [x, z] of p) w = Math.max(w, Math.abs(x) * 2 + 4, Math.abs(z) * 2 + 4); const n = this.q === 'low' ? 512 : 1024, k = n / w, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d')!; g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.fillStyle = '#fff';
    for (const p of P) { g.beginPath(); p.forEach(([x, z], i) => (i ? g.lineTo(x * k + n / 2, z * k + n / 2) : g.moveTo(x * k + n / 2, z * k + n / 2))); g.fill(); } const t = new THREE.CanvasTexture(c); t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return { t, w };
  }
  /** The station the train is in or about to reach, for its light. */
  lightAt(s: number) { let g: THREE.Group | null = null, d = 600; for (const [i, x] of this.stations) { const z = Math.abs(this.route.stations[i].s - s - 150); if (z < d) { d = z; g = x.m.group; } } return g; }
  tick(dt: number, o: { clock: string; night: number; open: number; s: number }) {
    if (this.ml2?.group.visible) this.ml2.tick(this.sim.time, o.night, this.route.at(o.s));
    if (this.throat) { const a = this.chm(o.s); this.throat.tick(o.night, a === a ? a : null); } if (this.fan) { const p = this.route.at(o.s); this.fan.tick(p.x, p.z); }
    for (const [i, x] of this.stations) { const stop = this.sim.stops[i], mins = Math.max(0, Math.round((stop.due - 25 - this.sim.time) / 60)); x.m.update(dt, { clock: o.clock, eta: stop.state === 'served' ? '--' : mins <= 0 || (i === this.sim.next && this.sim.distance < 300) ? 'Entra' : `${mins} min`, open: i === this.sim.next ? o.open : 0, night: o.night, trainS: o.s, doors: i === this.sim.next ? this.sim.doorAt.map(d => this.sim.s - d) : [] }); }
    { let near: { m: StationModel; o: THREE.Vector3; pave?: { t: THREE.Texture; w: number } } | undefined, d = 1e9, up = 4.5; for (const [i, x] of this.stations) { const z = Math.abs(this.route.stations[i].s - o.s - 60); if (x.pave && z < d) { d = z; near = x; up = this.route.stations[i].name === 'Príncipe Pío' ? 21 : this.route.stations[i].name === 'Delicias' ? 14 : 4.5; /* its street stands on a wall beside the tracks */ } } const A = this.paveAt.value; this.pave.value = near?.pave?.t ?? null; if (near) A.set(near.o.x - this.origin.x, near.o.z - this.origin.z, 1 / near.pave!.w, near.o.y - this.origin.y + up); else A.w = -1e9; }
    for (const f of this.fine) { const a = f.k * CH - o.s; f.im.visible = a < f.d && a > -CH - 260; }
    for (const l of this.lamps) { const a = this.sim.signals[l.i].aspect; l.m.forEach((x, j) => ((x.material as THREE.MeshBasicMaterial).color.setHex(['green', 'red', 'yellow'][j] === a ? [0x38ff8c, 0xff2a1c, 0xffb52a][j] : 0x15120f))); }
    if (this.terrain) { const c = this.terrain.mat, near = [...this.portals].sort((a, b) => Math.abs(a.s - o.s) - Math.abs(b.s - o.s)); for (let i = 0; i < 4; i++) { const p = near[i]; if (!p) continue; const f = this.route.frame(p.s, this.origin), [l, r] = this.extent(p.s); c.cuts.value[i].set(f.p.x, f.p.y, f.p.z, (this.yard(p.s) ? 6.3 : this.top + .1) * (this.inShell(p.s) || this.overMetro(p.s) ? -1 : 1) + (this.chm(p.s) === this.chm(p.s) && !this.inShell(p.s) ? 100 : 0) /* under the motorway: only what lies below it */); const h = Math.hypot(f.t.x, f.t.z), x = f.t.x / h * p.into, z = f.t.z / h * p.into; c.cutDir.value[i].set(x, z, p.into > 0 ? l - .2 : -r - .2, p.into > 0 ? r + .2 : -l + .2); } }
  }
  /** Lattice portals across a whole fan of tracks: masts in the wider gaps, a droplight and arm over every track. */
  private portal(s: number, A: Pt, box: (m: THREE.Material, p: Pt, d: number, h: number, w: number, hh: number, l: number, roll?: number, yaw?: number) => void, n0: number) {
    const M = this.mats, T = [s - 2, s, s + 2].map(x => this.route.tracksAt(x)), t = T[1], ok = (d: number) => T.every(q => q.every(x => Math.abs(x - d) > 2.35)), P: number[] = [], low = this.q === 'low';
    let i0 = t.indexOf(0), i1 = i0; while (i0 > 0 && t[i0] - t[i0 - 1] < 26) i0--; while (i1 + 1 < t.length && t[i1 + 1] - t[i1] < 26) i1++; const l = t[i0] - 3.1, r = t[i1] + 3.1; P.push(l);
    for (let i = i0; i < i1; i++) { const d = (t[i] + t[i + 1]) / 2; if (t[i + 1] - t[i] >= 4.9 && ok(d) && d - P[P.length - 1] > 11 && r - d > 9) P.push(d); } P.push(r);
    for (const d of P) { for (const x of [-.16, .16]) box(M.mast, A, d + x, 3.6, .07, 9.4, .24); if (!low) for (let y = .2; y < 8; y += .8) box(M.mast, A, d, y, .3, .05, .22); box(M.conc, A, d, -.75, .8, .6, .8); }
    for (let k = 0; k + 1 < P.length; k++) { const w = P[k + 1] - P[k], c = (P[k] + P[k + 1]) / 2, n = Math.max(2, Math.round(w / (low ? 2.6 : 1.3))); for (const y of [7.3, 8.05]) box(M.mast, A, c, y, w, .09, .22); for (let i = 0; i < n; i++) box(M.mast, A, P[k] + (i + .5) * w / n, 7.675, Math.hypot(w / n, .75), .045, .05, (i % 2 ? 1 : -1) * Math.atan2(.75, w / n)); }
    for (let i = i0; i <= i1; i++) { const d = t[i], o = i % 2 ? 1 : -1, z = d ? 0 : this.pull(n0); box(M.mast, A, d + o * 1.1, 6.5, .07, 1.7, .07); if (low) continue; box(M.insul, A, d + o * .95, 6.62, .3, .12, .12); box(M.steel, A, (d + o * .85 + d + z) / 2, 6.62, .8, .04, .04); box(M.insul, A, d + o * .95, 5.74, .3, .11, .11); box(M.steel, A, d + z + o * .42, 5.52, .9, .035, .035, o * .28); }
  }
  /** Overhead line at Príncipe Pío: one portal over the whole fan of upper tracks, vía 1 on brackets of its own beside the cutting. */
  private pioLine(s: number, a: number, d0: number, A: Pt, n0: number, st: { s: number }, box: (m: THREE.Material, p: Pt, d: number, h: number, w: number, hh: number, l: number, roll?: number, yaw?: number) => void) {
    const M = this.mats, R = this.route, f = R.d.id.endsWith('R') ? -1 : 1, low = R.d.id === 'C10F' || R.d.id === 'C7R', y0 = R.at(st.s).y, r = pioReach(a), step = low ? (y0 + PIO_STOREY - A.y) * r : (A.y - y0 + PIO_STOREY) * r, q = this.q !== 'low', D = (d: number) => f * (d - d0) /* reference axis to the player's */, T = R.tracksAt(s).map(d => [d, d0 + f * d]).filter(t => Math.abs(t[1]) < 40);
    const lattice = (d: number, y: number, h: number) => { for (const x of [-.16, .16]) box(M.mast, A, d + x, y + h / 2, .07, h, .24); if (q) for (let z = .35; z < h - .2; z += .8) box(M.mast, A, d, y + z, .3, .05, .22); box(M.conc, A, d, y, .8, .6, .8); };
    const hang = (d: number, y: number, top: number, o: number) => { const z = d ? 0 : this.pull(n0); box(M.mast, A, d + o * 1.1, y + (top + 5.6) / 2, .07, top - 5.6, .07); if (!q) return; box(M.insul, A, d + o * .95, y + 6.62, .3, .12, .12); box(M.steel, A, d + (o * .85 + z) / 2, y + 6.62, .8, .04, .04); box(M.insul, A, d + o * .95, y + 5.74, .3, .11, .11); box(M.steel, A, d + z + o * .42, y + 5.52, .9, .035, .035, o * .28); };
    // vía 1: a post on the street wall reaching over the track, or a mast beside it where the wall is still low
    const via = T.filter(t => t[1] > 8 && (a > -492 || T.length < 2 || T.every(u => u === t || Math.abs(u[0] - t[0]) > 6.5))), fan = T.filter(t => !via.includes(t)), yl = low ? 0 : -step;
    for (const [d, c] of via) { const w = a > -212 ? 18.35 : pioKerb(a) + .16, wall = a > -470 && pioStreet(a) > 1, p = D(wall ? w : c + 2.85), b = yl + (wall ? (a > -212 ? 4.4 : pioStreet(a) + 1.3) : -.7), n = Math.sign(d - p), L = Math.abs(d - p); box(M.steel, A, p, (b + yl + 7.5) / 2, .18, yl + 7.5 - b, .18); box(M.conc, A, p, b, .5, .3, .5); box(M.steel, A, (d + p) / 2, yl + 6.95, L, .06, .06, -n * .06); box(M.steel, A, (d + p) / 2, yl + 5.95, L, .05, .05, n * .2); box(M.insul, A, p + n * .4, yl + 6.92, .36, .13, .13); box(M.insul, A, p + n * .4, yl + 5.72, .36, .13, .13); }
    if (!fan.length) return; const yu = low ? step : 0, C = fan.map(t => t[1]).sort((x, y) => x - y), hall = a > -236, right = hall ? 5.55 : Math.min(C[C.length - 1] + 3, a > -350 ? 7.9 : 99), left = hall ? -31.9 : C[0] - 3, top = 8.05, P = [left];
    for (let i = 0; i + 1 < C.length; i++) { const m = (C[i] + C[i + 1]) / 2; if (!hall && C[i + 1] - C[i] >= 5.6 && m - P[P.length - 1] > 11 && right - m > 9) P.push(m); } P.push(right);
    for (const c of P) { const on = a > -127 && c === right; lattice(D(c), yu + (on ? .68 : -.9), on ? 7.9 : 9.45); }
    for (let k = 0; k + 1 < P.length; k++) { const l = D(P[k]), e = D(P[k + 1]), w = Math.abs(e - l), n = Math.max(2, Math.round(w / (q ? 1.3 : 2.6))), h = hall ? .95 : .75; for (const y of [top - h, top]) box(M.mast, A, (l + e) / 2, yu + y, w, .09, .22); for (let i = 0; i < n; i++) box(M.mast, A, Math.min(l, e) + (i + .5) * w / n, yu + top - h / 2, Math.hypot(w / n, h), .045, .05, (i % 2 ? 1 : -1) * Math.atan2(h, w / n)); }
    fan.forEach(([d], i) => hang(d, yu, 7.2, i % 2 ? 1 : -1));
  }
  private inShell(s: number) { for (const x of this.stations.values()) if (x.m.shell && s > x.m.shell[0] + .01 && s < x.m.shell[1] - .01) return true; return false; }
  private shells() { return [...this.stations.values()].map(x => x.m.shell).filter((x): x is [number, number] => !!x); }


  private build(k: number) {
    const R = this.route, s0 = k * CH, s1 = Math.min(R.length, s0 + CH), org = R.at((s0 + s1) / 2), c: Chunk = { k, group: new THREE.Group(), origin: org, own: [] }, M = this.mats;
    this.chunks.set(k, c); c.group.position.subVectors(org, this.origin); this.group.add(c.group);
    if (R.line === 'C-9') mountain(R, s0, s1, org, c.group, c.own);
    const bed = strip(), slab = strip(), head = strip(), web = strip(), lines: number[] = [];
    const quad = (st: Strip, a: THREE.Vector3, b: THREE.Vector3, d: THREE.Vector3, e: THREE.Vector3, n: THREE.Vector3, u: [number, number, number, number]) => { const i = st.p.length / 3; for (const [v, x, y] of [[a, u[0], u[2]], [b, u[1], u[2]], [d, u[1], u[3]], [e, u[0], u[3]]] as [THREE.Vector3, number, number][]) { st.p.push(v.x, v.y, v.z); st.n.push(n.x, n.y, n.z); st.u.push(x, y); } st.i.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    const at = (p: Pt, d: number, h: number) => new V3(p.x - org.x - p.tz * d, p.y - org.y + h, p.z - org.z + p.tx * d); // right = (-tz, tx)
    const up = new V3(0, 1, 0);
    const W = this.web;
    /** A piece of track: ballast that meets that of the tracks beside it halfway, and the rails with what the points and crossings make of them. */
    const tilt = (l: Line, p: TP) => (l === W.own ? R.cant(p.d) : l.g === METRE ? 0 : R.lean(p, p.tx, p.tz)), rise = (k: number, d: number) => Math.abs(k) * R.halfGauge - k * d; // the inner rail stays, the outer one is raised
    const lay = (l: Line, a: TP, b: TP, tun: boolean, len0: number) => {
      const ka = tilt(l, a), kb = tilt(l, b), up_ = (p: TP, d: number, h: number) => at(p, d, h + rise(ka + (kb - ka) * (p.d - a.d) / (b.d - a.d), d));
      const len = b.d - a.d, gt = this.gantry(a.s), deck = !!gt && !gt.full && Math.abs(gt.a) < 100 /* on a deck between platforms the ballast has no shoulders */, st = tun ? slab : bed, w = tun ? 2.3 : deck ? 1.6 : 1.75, v0 = len0 / 4.8, v1 = (len0 + len) / 4.8, nr = new V3(-a.tz, 0, a.tx);
      if (!(l === W.own && this.fan && fanOwn(a.x, a.z) && fanOwn(b.x, b.z))) { const S = tun || deck ? 0 : 1.1, sa = W.sides(l, between(a, b, .01)), sb = W.sides(l, between(a, b, .99)), E = [0, 1].map(i => [bedEdge(sa[i], sa[i + 2], w, S), bedEdge(sb[i], sb[i + 2], w, S)]), top = (e: number[]) => (e[1] <= e[0] && e[0] < w ? e[2] : -.2), [[la, lb], [ra, rb]] = E, U = (d: number) => .5 + d / 4.8;
        const flat = (da: number, ha: number, db: number, hb: number, ea: number, ja: number, eb: number, jb: number) => { const i = st.p.length / 3; quad(st, at(a, da, ha), at(a, ea, ja), at(b, eb, jb), at(b, db, hb), up, [0, 0, v0, v1]); [da, ea, eb, db].forEach((d, k) => { st.u[(i + k) * 2] = U(d); }); };
        if (ka || kb) { const c = 1.38, h = (k: number, d: number) => -.2 + rise(k, d); flat(-c, h(ka, -c), -c, h(kb, -c), c, h(ka, c), c, h(kb, c)); flat(-la[0], top(la), -lb[0], top(lb), -c, h(ka, -c), -c, h(kb, -c)); flat(c, h(ka, c), c, h(kb, c), ra[0], top(ra), rb[0], top(rb)); } else flat(-la[0], top(la), -lb[0], top(lb), ra[0], top(ra), rb[0], top(rb));
        if (S) for (const sd of [-1, 1]) { const [p, q] = E[sd > 0 ? 1 : 0]; if (p[1] - p[0] < .01 && q[1] - q[0] < .01) continue; const n = nr.clone().multiplyScalar(sd * .5).add(up).normalize(), e = [at(a, sd * p[0], top(p)), at(a, sd * p[1], p[1] > p[0] ? p[2] : top(p)), at(b, sd * q[1], q[1] > q[0] ? q[2] : top(q)), at(b, sd * q[0], top(q))] as const, f = .02 + .28 * Math.max(p[1] - p[0], q[1] - q[0]) / S; sd > 0 ? quad(st, e[0], e[1], e[2], e[3], n, [.02, f, v0, v1]) : quad(st, e[1], e[0], e[3], e[2], n, [f, .02, v0, v1]); } }
      for (const side of [-1, 1]) for (const r of W.pieces(l, side, a.d, b.d)) { const g = side * l.g, whole = r.a < 1e-6 && r.b > 1 - 1e-6, p = whole ? a : between(a, b, r.a), q = whole ? b : between(a, b, r.b);
        quad(head, up_(p, g + r.l0, r.h), up_(p, g + r.r0, r.h), up_(q, g + r.r1, r.h), up_(q, g + r.l1, r.h), up, [0, 1, 0, 1]);
        for (const sd of [-1, 1]) { if (r.bare === sd) continue; const n = nr.clone().multiplyScalar(sd), m0 = (sd > 0 ? r.r0 : r.l0) * sd, m1 = (sd > 0 ? r.r1 : r.l1) * sd, face = (x0: number, y0: number, x1: number, y1: number, m: THREE.Vector3) => { const e = [up_(p, g + sd * (m0 + x0), y0), up_(q, g + sd * (m1 + x0), y0), up_(q, g + sd * (m1 + x1), y1), up_(p, g + sd * (m0 + x1), y1)]; sd > 0 ? quad(web, e[0], e[1], e[2], e[3], m, [0, 1, 0, 1]) : quad(web, e[1], e[0], e[3], e[2], m, [0, 1, 0, 1]); }; if (!r.full) { face(0, -.15, 0, r.h, n); continue; } face(0, -.04, 0, 0, n); face(-.024, -.13, -.024, -.04, n); face(.034, -.16, -.024, -.13, n.clone().multiplyScalar(.4).add(up).normalize()); }
      }
    };
    const pt = (s: number): Pt => { const f = R.frame(s), h = Math.hypot(f.t.x, f.t.z); return { x: f.p.x, y: f.p.y, z: f.p.z, tx: f.t.x / h, tz: f.t.z / h, s }; }, own = (s: number): TP => ({ ...pt(s), d: s, tun: R.tunnel(s), by: RAILWAY });
    /** Tracks that draw together change the outline of the bed between them: shorter pieces there. */
    const parts = (l: Line, a: TP, b: TP): TP[] => { const L = b.d - a.d; if (L < 4.5) return [a, b]; const p = W.sides(l, a), q = W.sides(l, b), near = (i: number) => Math.min(p[i], q[i]) < 5.7 && Math.abs(Math.min(6, p[i]) - Math.min(6, q[i])) > .4; if (!near(0) && !near(1)) return [a, b]; const n = Math.ceil(L / 4), o = [a]; for (let i = 1; i < n; i++) o.push(between(a, b, i / n)); o.push(b); return o; };
    const machines: [Line, TP][] = [], gear = (l: Line, a: TP, b: TP) => { for (const g of l.gear) if (g.d >= a.d && g.d < b.d) machines.push([{ ...l, gear: [g] }, between(a, b, (g.d - a.d) / (b.d - a.d))]); };
    { const E: number[] = []; for (let u = s0; u < s1 - .01; u += 20) { const st = this.piece(u, 20, 5); for (let s = u; s < Math.min(s1, u + 20) - .01; s += st) E.push(s); } E.push(s1); for (const d of W.own.breaks) if (d > s0 && d < s1) { let i = 0; while (E[i] < d) i++; if (d - E[i - 1] > .3 && E[i] - d > .3) E.splice(i, 0, d); }
      for (let i = 0; i + 1 < E.length; i++) { const m = E[i] + (E[i + 1] - E[i]) * .4, a = own(E[i]), b = own(E[i + 1]); lay(W.own, a, b, (R.tunnel(m) && !this.pioHall(m)) || R.metro, a.d); gear(W.own, a, b); } }
    const ends: [Line, TP, number][] = [], nbs: [TP, TP, Line][] = [], tr0 = [...new Set([...R.tracksAt(s0), ...R.tracksAt((s0 + s1) / 2), ...R.tracksAt(s1)])];
    for (const l of W.lines) if (l !== W.own) for (let i = 0; i + 1 < l.p.length; i++) { const a = l.p[i], b = l.p[i + 1], m = (a.s + b.s) / 2; if (a.by !== RAILWAY || !(m >= s0 && m < s0 + CH)) continue; const P = parts(l, a, b); const deep = R.metro || (a.tun && (R.tunnel(m) || Math.abs(R.at(m).y - a.y) > 3)); /* the map marks whole pieces: in the open they lie on ballast */ for (let k = 0; k + 1 < P.length; k++) { lay(l, P[k], P[k + 1], deep, P[k].d); nbs.push([P[k], P[k + 1], l]); } gear(l, a, b);
      if (!a.tun && !R.metro) for (const e of [0, 1] as const) if (l.free[e] && i === (e ? l.p.length - 2 : 0)) { const p = e ? b : a, f = (d: number, u: number, h: number) => at({ ...p, x: p.x + p.tx * u * (e ? 1 : -1), z: p.z + p.tz * u * (e ? 1 : -1) }, e ? d : -d, h); quad(bed, f(1.75, 0, -.2), f(-1.75, 0, -.2), f(-2.4, 1.1, -.95), f(2.4, 1.1, -.95), up, [.02, .9, 0, .25]); } /* ballast runs out where a track ends */
      if (!a.tun) for (const e of [0, 1] as const) if (l.free[e] && i === (e ? l.p.length - 2 : 0) && this.stops.some(q => Math.hypot(q[0] - (e ? b : a).x, q[1] - (e ? b : a).z) < 1)) ends.push([l, e ? b : a, e ? 1 : -1]); }
    const mesh = (st: Strip, mat: THREE.Material, shadow = true) => { if (!st.p.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(st.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(st.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(st.u, 2)); g.setIndex(st.i); const x = new THREE.Mesh(g, mat); x.receiveShadow = shadow; c.group.add(x); c.own.push(g); return x; };
    mesh(bed, M.ballast); mesh(slab, M.slab); mesh(head, M.head); { const w = mesh(web, M.web, false); if (w && this.q !== 'high') this.fine.push({ k, im: w, d: 300 }); } // the sides of the rails are lost in the distance

    // Boxes are gathered per material and drawn as instances.
    const boxes = new Map<THREE.Material, THREE.Matrix4[]>(); const box = (mat: THREE.Material, p: Pt, d: number, h: number, w: number, hh: number, l: number, roll = 0, yaw = 0) => { const q = new THREE.Quaternion().setFromAxisAngle(up, Math.atan2(-p.tx, -p.tz) + yaw).multiply(new THREE.Quaternion().setFromAxisAngle(new V3(1, 0, 0), l > .9 && p.s ? Math.atan((pt(p.s + 1).y - pt(p.s - 1).y) / 2) : 0)).multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 0, 1), roll)); let l_ = boxes.get(mat); if (!l_) boxes.set(mat, (l_ = [])); l_.push(new THREE.Matrix4().compose(at(p, d, h), q, new V3(w, hh, l))); };
    const seg = (a: THREE.Vector3, b: THREE.Vector3) => lines.push(a.x, a.y, a.z, b.x, b.y, b.z);
    const clearOf = (s: number, d: number) => this.clearOf(s, d);
    // Overhead line
    /** Contact or carrying wire at s: straight from one support to the next, which pull it to either side in turn or to the outside of a curve. */
    const wire = (s: number, h: number, k0 = -1, u0 = 0) => { const [k, u] = k0 < 0 ? this.phase(s) : [k0, u0], S = this.sup, a = S[k], b = Math.min(R.length, S[k + 1] ?? a + 50), A = at(pt(a), this.pull(k) + R.cant(a) * this.wire, 0), B = at(pt(b), this.pull(k + 1) + R.cant(b) * this.wire, 0); A.lerp(B, u); A.y = R.at(s).y - org.y + h + Math.abs(R.cant(s)) * R.halfGauge; return A; }; // over the middle of a train that leans
    const pio = R.metro ? undefined : R.stations.find(x => x.name === 'Príncipe Pío');
    if (R.metro) { const sw = this.piece(s0, CH, 10); for (let s = s0; s < s1 - .01; s += sw) box(M.steel, pt(s + sw / 2), 0, this.wire + .06, .07, .12, sw + .03); for (let s = s0; s < s1; s += 10) { const p = pt(s + 5); if (!this.inShell(s + 5)) box(M.dark, p, 0, this.wire + .36, .05, .5, .06); } for (const [a, b] of nbs) box(M.steel, { ...a, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2, tx: (b.x - a.x), tz: (b.z - a.z) }, 0, this.wire + .06, .07, .12, Math.hypot(b.x - a.x, b.z - a.z)); }
    else {
      // Share suspension heights across chunk boundaries, including the ramps into tunnels.
      const enclosed = (k: number) => {
        if (k < 0 || k >= this.sup.length) return false;
        const a = this.sup[k], b = Math.min(R.length, this.sup[k+1] ?? a+50);
        return R.tunnel((a+b)/2) || R.tunnel(a) || R.tunnel(b) || R.covered(a) || R.covered(b);
      };
      for (let z0 = this.sup.findIndex(x => x >= s0 - .01); z0 >= 0 && this.sup[z0] < s1 - .01; z0++) {
        const s = this.sup[z0], SP = (this.sup[z0 + 1] ?? s + 50) - s, tun = enclosed(z0), A = pt(s);
        const hi = tun || enclosed(z0-1) ? 5.72 : 6.6, end = tun || enclosed(z0+1) ? 5.72 : 6.6;
        const sag = Math.min(hi, end) < 6 ? .12 : .85 * Math.min(1, (SP / 50) ** 2);
        let prev: THREE.Vector3[] | null = null;
        const nw = Math.max(4, Math.ceil(SP / 6.5));
        for (let i = 0; i <= nw; i++) {
          const u = i / nw, w = Math.min(R.length, s + SP*u), c0 = wire(w, this.wire, z0, u);
          const m0 = wire(w, hi + (end-hi)*u - sag*4*u*(1-u), z0, u);
          if (prev) { seg(prev[0], c0); seg(prev[1], m0); }
          if (i && i < nw && !tun) {
            seg(c0, m0);
            if (R.line === 'C-9' && this.q !== 'low') {
              const grip = c0.clone(); grip.y += .045;
              seg(grip,c0.clone().lerp(prev![0],.035));
            }
          }
          prev = [c0, m0];
        }
        if (tun) { if (!this.inShell(s) && (R.tunnel(s) || (R.covered(s) && this.chm(s) > 0 /* not under the motorway */))) box(M.dark, A, 0, 6.1, .08, .9, .08); continue; }
        const near = R.stations.some(x => x.ug && x.plats.some(p => s > p[0] - 10 && s < p[1] + 10)); if (near || this.overMetro(s)) continue;
        const gt = this.gantry(s), hmast = (d: number, f: number) => { const H = 11.9 - f; for (const x of [-.2, .2]) box(M.mast, A, d + x, f + H / 2, .035, H, .4); box(M.mast, A, d, f + H / 2, .4, H, .03); box(M.mast, A, d, 11.92, .56, .06, .52); box(M.mast, A, d, 8.08, .56, .1, .5); if (this.q !== 'low') for (let y = f + 1; y < 11.7; y += 1) box(M.mast, A, d, y, .4, .03, .36); box(M.conc, A, d, f, .8, .24, .8); }; if (gt?.arms) { const T = R.tracksAt(s); // white lattice masts, brown bent arms
          for (const d of gt.arms) { const f = gt.foot, top = 9.9, t = T.reduce((m, x) => (Math.abs(x - d) < Math.abs(m - d) ? x : m), 1e9), n = Math.sign(t - d), X = Math.abs(t - d), zz = t ? 0 : this.pull(z0) + R.cant(s) * this.wire; if (X > 9) continue; box(M.conc, A, d, f, .55, .12, .5);
            for (const x of [-.15, .15]) for (const z of [-.1, .1]) box(M.white, pt(s + z), d + x, (f + top) / 2, .045, top - f, .045); const lo = this.q === 'low'; for (let y = f + .3, k = 0; y < top - .2; y += lo ? .84 : .42, k++) { for (const z of lo ? [0] : [-.12, .12]) box(M.white, pt(s + z), d, y, lo ? .86 : .5, .04, .012, (k % 2 ? 1 : -1) * (lo ? 1.25 : .95)); if (!lo && k % 2) for (const x of [-.17, .17]) box(M.white, A, d + x, y, .012, .04, .22); }
            const bar = (m: THREE.Material, x0: number, y0: number, x1: number, y1: number, w: number) => box(m, A, d + n * (x0 + x1) / 2, (y0 + y1) / 2, Math.hypot(x1 - x0, y1 - y0), w, w, n * Math.atan2(y1 - y0, x1 - x0)); bar(M.insul, .15, 6.25, X * .62, 7.25, .1); bar(M.insul, X * .62, 7.25, X + .55, 7.3, .1); bar(M.insul, X + .55, 7.3, X + .72, 7.1, .09); bar(M.insul, X + .72, 7.1, X + .72, 6.55, .07); bar(M.steel, .15, 7.42, X * .62, 7.3, .025);
            box(M.steel, A, t, 6.95, .04, .62, .04); box(M.dark, A, t, 6.78, .13, .2, .13); bar(M.insul, X - .75, 5.98, X + .72, 6.02, .05); box(M.steel, A, d + n * (X + .72), 6.28, .04, .56, .04); box(M.dark, A, d + n * (X - .55), 5.98, .26, .11, .11); box(M.steel, A, t + zz - n * .32, 5.79, .75, .03, .03, n * -.12); box(M.steel, A, d + n * (X - .72), 5.92, .03, .2, .03); }
          continue; }
        if (gt) { // battened masts and a box truss across every track
          const [L, Rr] = gt.d, tall = gt.mid.length > 0, y0 = tall ? 8.2 : 7.15, y1 = tall ? 8.95 : 7.8, top = tall ? 11.9 : 8.9; [L, Rr].forEach((d, j) => { const f = gt.low ? gt.low[j] : Math.abs(gt.a) < 112 ? gt.foot : -1.2, H = top - f; if (gt.mid.length && Math.abs(d) > 1 && (gt.low![j] < -1)) { hmast(d, f); return; } for (const x of [-.17, .17]) box(M.steel, A, d + x, f + H / 2, .07, H, .22); if (this.q !== 'low') for (let y = f + .35; y < top - .1; y += .62) for (const z of [-.1, .1]) box(M.steel, pt(s + z), d, y, .3, .16, .012); box(M.conc, A, d, f, .7, .3, .7); for (const x of [-.2, .2]) box(M.insul, A, d + x, top + .1, .1, .24, .1); });
          for (const d of gt.mid) hmast(d, gt.foot); if (gt.mid.length) for (const d of [L, ...gt.mid, Rr]) for (const o of [-13, -8.5, -4, 4, 8.5, 13]) if (d + o > L && d + o < Rr) seg(at(A, d, top - .15), at(A, d + o, y1)); // stays from the mast heads
          const w = Rr - L, n = Math.round(w / 1.15), zs = this.q === 'low' ? [0] : [-.2, .2]; for (const z of zs) { const P = pt(s + z); for (const y of [y0, y1]) box(M.steel, P, (L + Rr) / 2, y, w, .07, .07); for (let i = 0; i < n; i++) { const g = w / n; box(M.steel, P, L + (i + .5) * g, (y0 + y1) / 2, Math.hypot(g, y1 - y0), .04, .035, (i % 2 ? 1 : -1) * Math.atan2(y1 - y0, g)); } }
          if (zs.length > 1) for (let i = 0; i <= n; i += 2) for (const y of [y0, y1]) box(M.steel, A, L + i * w / n, y, .04, .04, .42);
          for (const d of R.tracksAt(s).filter(x => x > L && x < Rr)) { const o = d > (L + Rr) / 2 ? 1 : -1, zz = d ? 0 : this.pull(z0) + R.cant(s) * this.wire; if (tall) for (const x of [1, 1.3]) box(M.steel, A, d + o * x, 7.3, .05, 1.9, .05); else box(M.steel, A, d + o * 1.15, 6.72, .07, .9, .07); box(M.insul, A, d + o * 1.15, 6.4, .13, .3, .13); box(M.steel, A, d + o * .62, 6.05, 1.2, .05, .05, o * .42); box(M.insul, A, d + o * .95, 6.2, .3, .12, .12, o * .42); box(M.steel, A, d + zz + o * .35, 5.44, .75, .03, .03, o * .1); box(M.steel, A, d + o * .7, 5.66, .03, .5, .03); }
          continue;
        }
        if (throatPortals(this.chm(s))) { this.portal(s, A, box, z0); continue; }
        { const [a, d0] = pioAt(R.at(s).x, R.at(s).z); if (pio && Math.abs(d0) < 40 && a > -700 && a < 84) { this.pioLine(s, a, d0, A, z0, pio, box); continue; } }
        const lx = R.cant(s) * this.wire, cl = this.cluster(s, 8.2).filter(d => Math.abs(d) < 26), l = clearOf(s, cl[0] - 2.75), r = clearOf(s, cl[cl.length - 1] + 2.75);
        const org = this.origin, wall = (d: number) => { const w = at(A, d, 0); return !!this.terrain?.built(w.x + org.x, w.z + org.z); }, noL = wall(l), noR = wall(r);
        const mast = (d: number) => { if (d === l ? noL : noR) return; { const w = at(A, d, 0), y = roofMast(w.x + org.x, -(w.z + org.z)); if (y) { box(M.steel, A, d, (y[0] + y[1]) / 2, .16, y[1] - y[0], .16); return; } } if (R.line === 'C-9') {
            // Concrete poles with open rectangular cells as at Cotos.
            for (const x of [-.122,.122]) box(M.conc,A,d+x,3.54,.071,7.94,.19);
            for (let j=0;j<=10;j++) box(M.conc,A,d,.26+j*.715,.19,.104,.18);
            box(M.conc,A,d,.15,.43,1.04,.42);
            box(M.steel,A,d,5.52,.35,.102,.216);
            box(M.steel,A,d,7.18,.35,.102,.216);
          } else if (this.q === 'low') box(M.steel, A, d, 3.3, .2, 8.4, .2);
          else {
            for (const x of [-.13,.13]) box(M.steel, A, d+x, 3.3, .055, 8.4, .21);
            for (let j = 0; j < 11; j++) seg(at(A,d+(j%2 ? .13 : -.13),-.2+j*.69),at(A,d+(j%2 ? -.13 : .13),.49+j*.69));
            box(M.steel, A, d, 7.47, .32, .06, .22);
          } box(M.conc, A, d, -.75, .7, .7, .7); };
        // A triangular cantilever: terminate at the actual staggered contact point.
        const arm = (d: number, to: number) => {
          const n = Math.sign(to - d), x = to + (to === lx ? this.pull(z0) : 0);
          const lift = Math.abs(R.cant(s)) * R.halfGauge, y = this.wire + lift, tip = x - n * .62;
          const bar = (x0: number, y0: number, x1: number, y1: number, w: number) =>
            box(M.steel, A, (x0+x1)/2, (y0+y1)/2, Math.hypot(x1-x0,y1-y0), w, w, Math.atan2(y1-y0,x1-x0));
          bar(d, 7.18, x, hi+lift, .054);
          bar(d, 5.52, x, hi+lift, .062);
          bar(tip, y+.22, x, y, .032);
          bar(tip, y+.22, tip, hi+lift - .62*(hi+lift-5.52)/Math.abs(x-d), .034);
          for (const base of [7.18,5.52]) {
            const slope = (hi+lift-base)/(x-d), k = n*.42;
            box(M.insul, A, d+k, base+k*slope, .38, .11, .11, Math.atan(slope));
            if (this.q === 'high') for (const u of [-.13,0,.13]) box(M.insul, A, d+k+u, base+(k+u)*slope, .036, .17, .17, Math.atan(slope));
          }
        };
        if (cl.length <= 2) { if (cl.length === 1) { const d = noL ? r : noR || Math.abs(l) <= Math.abs(r) ? l : r; mast(d); arm(d, cl[0] + lx); } else { mast(l); mast(r); arm(noL && !noR ? r : l, cl[0] + lx); arm(noR && !noL ? l : r, cl[1] + lx); } }
        else { mast(l); mast(r); for (const h of [7.3, 7.9]) box(M.steel, A, (l + r) / 2, h, r - l, .09, .09); for (let d = l + 1; d < r; d += 1.6) box(M.steel, A, d, 7.6, .05, .72, .05, (Math.round((d - l) / 1.6) % 2 ? 1 : -1) * .7); for (const d of cl) { box(M.steel, A, d + .5, 6.6, .06, 1.4, .06); box(M.steel, A, d + .15, 5.75, .7, .04, .04); box(M.insul, A, d + .5, 6.9, .14, .3, .14); } }
      }
      for (const [a, b, l] of nbs) if (!R.tunnel(a.s)) { const f = (p: Pt) => R.covered(p.s) ? 5.6 : 5.75 + .85 * 4 * (this.phase(p.s)[1] - .5) ** 2, n = this.q === 'low' ? 1 : Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 2.5)); // short pieces: some renderers drop a line that runs behind the camera
        const xa = tilt(l, a) * this.wire, xb = tilt(l, b) * this.wire; for (const [A, B] of [[at(a, xa, this.wire), at(b, xb, this.wire)], [at(a, xa, f(a)), at(b, xb, f(b))]]) for (let i = 0; i < n; i++) seg(A.clone().lerp(B, i / n), A.clone().lerp(B, (i + 1) / n)); }
      // The player's own contact wire gets real thickness.
            const sw = this.piece(s0, CH, 5); for (let s = s0; s < s1 - .01; s += sw) { const a = wire(s, this.wire), b = wire(Math.min(R.length, s + sw), this.wire), d = b.clone().sub(a), l = d.length(); if (l < .1) continue; let L = boxes.get(M.dark); if (!L) boxes.set(M.dark, (L = [])); L.push(new THREE.Matrix4().compose(a.add(b).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new V3(0, 0, 1), d.divideScalar(l)), new V3(.016, .016, l))); }
    }
    { // Monobloc sleepers with rail pads and clips. Neighbouring tracks get sleepers only.
      const near: THREE.Matrix4[] = [], clips: THREE.Matrix4[] = [], q = new THREE.Quaternion(), rq = new THREE.Quaternion(), fwd = new V3(0, 0, 1), wood = new Set<THREE.Matrix4>() /* old timber under the terminal tracks and vía 1 of Príncipe Pío */, timber = (p: Pt) => { if (!pio) return false; const [a, d] = pioAt(p.x, p.z); return (a > -230 && a < 90 && d < -9 && d > -34) || (a > -130 && a < 98 && d > 13 && d < 18.4); }; let kt = 0 /* cant of the sleeper being laid */; const put = (l: THREE.Matrix4[], p: Pt, d: number, h: number, w: number, hh: number, z: number) => { q.setFromAxisAngle(up, Math.atan2(-p.tx, -p.tz)); if (kt) q.multiply(rq.setFromAxisAngle(fwd, -Math.atan(kt))); l.push(new THREE.Matrix4().compose(at(p, d, h + rise(kt, d)), q, new V3(w, hh, z))); }, len = 2.6;
      /** Sleeper, or the long bearer under tracks that part, turned halfway between them. */ const tie = (l: Line, p: TP, plain: boolean) => { kt = tilt(l, p); const c = plain ? null : W.bearer(l, p); if (!plain && !c) return; if (c && c.n > 1) { const h = Math.hypot(1, c.sin); put(near, { ...p, tx: (p.tx - p.tz * c.sin) / h, tz: (p.tz + p.tx * c.sin) / h, x: p.x - p.tz * c.c, y: p.y - kt * c.c, z: p.z + p.tx * c.c }, 0, -.215, c.w, .11, .25); } else if (this.viaduct(p.s)) for (const g of [-1, 1]) put(near, p, g * .92, -.2, .8, .14, .27); else { put(near, p, 0, -.215, l.g === METRE ? 1.9 : len, .11, .25); if (timber(p)) wood.add(near[near.length - 1]); } };
      if (!R.metro) { for (let s = s0 + .3; s < s1; s += .6) { if (R.tunnel(s) && !this.pioHall(s)) continue; const p = own(s); tie(W.own, p, false); if (this.viaduct(s)) put(clips, p, 0, -.2, 1.2, .05, .07); else if (this.q !== 'low') for (const g of [-this.gauge, this.gauge]) { put(near, p, g, -.165, .34, .03, .2); for (const e of [-.1, .1]) put(clips, p, g + e, -.135, .07, .05, .12); } }
        for (const [a, b, l] of nbs) { if (R.tunnel(a.s)) continue; const A = W.sides(l, a), B = W.sides(l, b), far = Math.min(A[0], A[1], B[0], B[1]) > 4.2; for (let w = Math.ceil(a.d / .6) * .6; w < b.d; w += .6) tie(l, between(a, b, (w - a.d) / (b.d - a.d)), far); } }
      for (const [l, m] of [[near, M.sleeper], [clips, M.clip]] as const) if (l.length) { const im = new THREE.InstancedMesh(this.boxG, m, l.length); l.forEach((x, i) => im.setMatrixAt(i, x)); if (l === near && wood.size) { const k = new THREE.Color(); l.forEach((x, i) => { const v = .5 + ((i * 7919) % 97) / 97 * .28; im.setColorAt(i, wood.has(x) ? k.setRGB(v, v * .84, v * .7) : k.setRGB(1, 1, 1)); }); } im.receiveShadow = true; c.group.add(im); c.own.push(im); this.fine.push({ k, im, d: l === clips ? 90 : 420 }); }
      if (this.terrain && this.q !== 'low') { // dry grass on the cess and cutting slopes
        const g: THREE.Matrix4[] = [], r = rng(k * 7 + 3), own = R.stations.filter(x => Math.abs(x.s - s0) < CH + 700).flatMap(x => cercaniasClear(x.name, R.d.id, x.s)); /* paved by the station itself */ for (let i = 0; i < (this.q === 'high' ? 2100 : 500); i++) { const s = s0 + r() * CH; if (R.tunnel(s) || R.bridge(s)) continue; const sd = r() > .5 ? 1 : -1, d = sd * (3.6 + Math.pow(r(), 1.6) * 15); if (own.some(o => s > o[0] && s < o[1] && d > o[2] && d < o[3])) continue; const T = tr0; if (T.some(t => Math.abs(t - d) < 3.1) || R.stations.some(x => (x.name.startsWith('Atocha') && Math.abs(s - x.s) < 190) || x.plats.some(p => s > p[0] - 3 && s < p[1] + 3 && d > p[2] - 2 && d < p[3] + 3))) continue; const p = pt(s), w = at(p, d, 0), h = this.terrain.height(w.x + org.x, w.z + org.z); if (h == null || this.terrain.paved(w.x + org.x, w.z + org.z) || throatBed(w.x + org.x, w.z + org.z) || fanBed(w.x + org.x, w.z + org.z) || stationGround(w.x + org.x, -(w.z + org.z))) continue; for (let e = 1 + ((r() * 2.6) | 0); e > 0; e--) { const z = .45 + Math.pow(r(), 1.6) * .85, a = r() * 6.28, o = e > 1 ? .2 + r() * .3 : 0; q.setFromAxisAngle(up, r() * 6.28); g.push(new THREE.Matrix4().compose(new V3(w.x + Math.cos(a) * o, h - org.y - .05, w.z + Math.sin(a) * o), q, new V3(z, z * (.6 + r() * .7), z))); } }
        if (g.length) { const im = new THREE.InstancedMesh(this.tuft, this.terrain.mat.grass, g.length); g.forEach((x, i) => im.setMatrixAt(i, x)); im.receiveShadow = true; c.group.add(im); c.own.push(im); this.fine.push({ k, im, d: 170 }); }
      }
    }
    // foot crossings between platforms: panels flush with the rails, inside and beside them
    for (const [s, d0, d1, w, pale] of R.d.walks ?? []) if (s >= s0 && s < s1) {
      const p = pt(s), m = pale ? M.conc : M.dark, T = R.tracksAt(s).filter(d => d > d0 && d < d1), g = this.gauge, k = R.cant(s), slab = (a: number, b: number, ha: number, hb: number) => { if (b - a > .1) box(m, p, (a + b) / 2, -.09 + (ha + hb) / 2, b - a, .17, w, Math.atan2(hb - ha, b - a)); }; let x = d0, h = 0; // from rail to rail, also where they lie canted
      for (const d of T) { const l = rise(k, -g), r = rise(k, g); slab(x, d - g - .045, h, l); slab(d - g + .1, d + g - .1, l, r); x = d + g + .045; h = r; } slab(x, d1, h, 0);
    }
    // buffers: posts of old rail on both rails, with stays, and a painted beam across
    for (const [l, p, e] of ends) {
      const P = (u: number) => ({ ...p, x: p.x + p.tx * u * e, z: p.z + p.tz * u * e }), g = l.g, k = g > .7 ? 1 : .8, stay = (d: number) => { for (let i = 0; i < 6; i++) { const t = (i + .5) / 6; box(M.web, P(-2.1 + 1.75 * t), d, .02 + 1.02 * k * t, .08, .22, .32); } };
      for (const d of [-g, g]) { box(M.web, P(-.3), d, .55 * k, .14, 1.15 * k, .14); stay(d); }
      box(M.sleeper, P(-.46), 0, .98 * k, g * 2 + .8, .34, .16); for (const y of [.42, .1]) box(M.web, P(-.3), 0, y, g * 2, .09, .08);
      for (let i = 0, n = 6, w = (g * 2 + .8) / n; i < n; i++) box(i % 2 ? M.red : M.white, P(-.55), (i + .5) * w - g - .4, .98 * k, w, .32, .03);
      box(M.conc, P(.35), 0, .1, g * 2 + .9, .75, .55);
    }
    // point machines with their rods between two bearers
    for (const [l, p] of machines) { const d = l.gear[0].side * (R.metro ? 1.6 : 1.95); box(M.dark, p, d, -.03, .5, .3, .95); box(M.steel, p, d, .14, .54, .04, 1); for (const e of [-.14, .42]) box(M.dark, { ...p, x: p.x + p.tx * e, z: p.z + p.tz * e }, d * .22, -.11, 2.6, .05, .06); }
    this.tunnel(s0, s1, pt, at, mesh, box); this.structures(s0, s1, pt, at, c, box, nbs);
    this.signs(k, s0, s1, pt, c, box, at);
    for (const [mat, l] of boxes) { const im = new THREE.InstancedMesh(this.boxG, mat, l.length); l.forEach((m, i) => im.setMatrixAt(i, m)); c.group.add(im); c.own.push(im); if (this.q !== 'high') { const d = new Map<THREE.Material, number>([[M.insul, 380], [M.dark, 380], [M.conc, 650]]).get(mat); if (d) this.fine.push({ k, im, d }); } }
    if (lines.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3)); c.group.add(new THREE.LineSegments(g, M.line)); c.own.push(g); }
    for (const o of c.group.children) { o.updateMatrix(); o.matrixAutoUpdate = false; }
  }
  /** Bore outline from bottom left, over the crown, to bottom right. */
  private profile(l: number, r: number, box = false, low = 0) { if (box) return ([[l, -.5], [l, 1], [l, 2.4], [l, 3.8], [l, 5], [l, 5.9], [l + .6, 6.4], [(l + r) / 2 - .5, 6.4], [(l + r) / 2 + .5, 6.4], [r - .6, 6.4], [r, 5.9], [r, 5], [r, 3.8], [r, 1], [r, -.5]] as [number, number][]).map(([x, y]) => [x, y > 5.8 ? y - low : y] as [number, number]); const o: [number, number][] = [[l, -.5], [l, 1.2]], c = (l + r) / 2, w = (r - l) / 2, h = Math.min(this.top - 1, Math.max(2.2, this.top - 1 - w * .42)), flat = w > 6.5; o.push([l, h]); for (let i = 1; i < 10; i++) { const a = Math.PI * (1 - i / 10); o.push([c + Math.cos(a) * w, h + Math.pow(Math.sin(a), flat ? .45 : .8) * (this.top - h)]); } o.push([r, h], [r, 1.2], [r, -.5]); return o; }
  private tunnel(s0: number, s1: number, pt: (s: number) => Pt, at: (p: Pt, d: number, h: number) => THREE.Vector3, mesh: (s: Strip, m: THREE.Material, sh?: boolean) => unknown, box: (m: THREE.Material, p: Pt, d: number, h: number, w: number, hh: number, l: number, roll?: number, yaw?: number) => void) {
    const R = this.route, cuts = new Set<number>([s0, s1]); for (let s = s0 + 5; s < s1; s += 5) cuts.add(s); for (const [a, b] of this.shells()) for (const x of [a, b]) if (x > s0 && x < s1) cuts.add(x);
    const S = [...cuts].sort((a, b) => a - b), st = strip(), fl = strip();
    for (let i = 0; i + 1 < S.length; i++) {
      const a = S[i], b = S[i + 1], m = (a + b) / 2; if (!R.tunnel(m) || this.inShell(m)) continue;
      const pa = pt(a), pb = pt(b), [la, ra] = this.extent(a), [lb, rb] = this.extent(b), yd = this.yard(m), bx = throatBox(this.chm(m)) || yd, A = this.profile(la, ra, bx, yd ? .2 : 0), B = this.profile(lb, rb, bx, yd ? .2 : 0), o = st.p.length / 3, n = A.length; let v = 0;
      for (let j = 0; j < n; j++) { if (j) v += Math.hypot(A[j][0] - A[j - 1][0], A[j][1] - A[j - 1][1]); const j0 = A[Math.max(0, j - 1)], j1 = A[Math.min(n - 1, j + 1)], nx = j1[1] - j0[1], ny = -(j1[0] - j0[0]), q = Math.hypot(nx, ny); for (const [p, P, s] of [[pa, A, a], [pb, B, b]] as [Pt, [number, number][], number][]) { const w = at(p, P[j][0], P[j][1]); st.p.push(w.x, w.y, w.z); st.n.push(-p.tz * nx / q, ny / q, p.tx * nx / q); st.u.push(s / 25, j / (n - 1)); } }
      for (let j = 0; j + 1 < n; j++) { const q = o + j * 2; st.i.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
      const f = fl.p.length / 3; for (const [p, l, r, s] of [[pa, la, ra, a], [pb, lb, rb, b]] as [Pt, number, number, number][]) for (const d of [l, r]) { const w = at(p, d, -.27); fl.p.push(w.x, w.y, w.z); fl.n.push(0, 1, 0); fl.u.push(d / 6, s / 6); } fl.i.push(f, f + 1, f + 3, f, f + 3, f + 2);
      for (const [d, sg] of [[la, 1], [ra, -1]] as const) { const pm = pt(m), dm = (sg > 0 ? la + lb : ra + rb) / 2, yw = -Math.atan2(sg > 0 ? lb - la : rb - ra, b - a); for (const h of [1.9, 2.05, 2.2]) box(this.mats.cable, pm, dm + sg * .06, h, .06, .06, b - a + .12, 0, yw); box(this.mats.conc, pm, dm + sg * .35, -.05, .7, .5, b - a + .08, 0, yw); if (Math.abs((a % 25)) < .01) box(this.mats.lamp, pa, d + sg * .1, 3, .07, .1, 1.1); }
    }
    mesh(st, this.mats.tunnel, false); mesh(fl, this.mats.conc, false);
  }
  /** Under the tracks of Atocha's high-speed yard: a flat slab right below their ballast. */
  yard(s: number) { if (!this.fan) return false; const p = this.route.at(s); return fanIn(p.x, p.z) && !this.route.stations.some(x => x.name.startsWith('Atocha') && Math.abs(x.s - s) < 300); }
  /** Portal lines of a station, in the player's frame. */
  private gantry(s: number) { for (const st of this.route.stations) { const g = GANTRY[st.name]; if (!g) continue; const rv = against(st.name, this.route.d.id), f = rv ? -1 : 1, [o, e] = rv && g.rev ? g.rev : [0, 0], a = (s - st.s) * f + o, F = (d: number) => f * (d - e), w = (x: [number, number]) => (rv ? [x[1], x[0]] : x) as [number, number], z = w(g.d); if (a > g.a[0] && a < g.a[1]) return { a, foot: g.foot, d: [F(z[0]), F(z[1])] as [number, number], mid: (g.mid ?? []).map(F), low: g.low && w(g.low), plain: !!g.plain, full: !!g.full, arms: g.arms && !g.truss?.some(x => Math.abs(x - a) < 3) ? w(g.arms).map(F) : null }; } return null; }
  /** Príncipe Pío: the ballast goes on under the footbridge to the tunnel mouth in the end wall. */
  private pioHall(s: number) { const k = this.route.d.id, S = k === 'C7F' || k === 'C10R' ? this.route.stations.find(t => t.name === 'Príncipe Pío')?.s ?? 0 : 0; return S > 0 && (k === 'C7F' ? s > S && s < S + 98 : s < S && s > S - 169.8); }
  /** The lattice bridge of vía 1 over the Metro there: a roofed hall without masts or cutting walls. */
  private overMetro(s: number) { const k = this.route.d.id, f = k === 'C10F' ? 1 : k === 'C7R' ? -1 : 0, a = f && f * (s - this.route.stations.find(t => t.name.endsWith('Príncipe Pío'))!.s) - 20.5; return !!f && a > 84 && a < 165; }
  private viaduct(s: number) { const g = this.gantry(s); return !!g && !g.plain; }
  /** Where the overhead line hangs: every 50 m, except beside portals whose places are known. */
  private supports() { const R = this.route, own: number[] = [], span: [number, number][] = []; for (const st of R.stations) { const g = GANTRY[st.name]; if (!g?.at) continue; const n0 = own.length; const rv = against(st.name, R.d.id), o = rv && g.rev ? g.rev[0] : 0; for (const a of g.at) own.push(st.s + (a - o) * (rv ? -1 : 1)); const q = own.slice(n0); if (q.length) span.push([Math.min(...q) - 22, Math.max(...q) + 22]); } own.sort((x, y) => x - y); const out: number[] = []; for (let s = 0, S = 50; s <= R.length; s += S) { let c = 0; if (!R.metro) for (let x = s; x <= s + 50; x += 10) c = Math.max(c, Math.abs(R.curve(Math.min(R.length, x)))); /* closer together in curves, so that the wire stays over the pantograph */ S = c < 1 / 1100 ? 50 : c < 1 / 620 ? 40 : c < 1 / 330 ? 30 : 20; if (R.line === 'C-9') S = Math.min(35,S,Math.sqrt(2.4/Math.max(c,.0001))); if (!span.some(q => s >= q[0] && s <= q[1])) out.push(s); } return out.concat(own.filter(s => s > 0 && s < R.length)).sort((x, y) => x - y); }
  /** Sideways pull of support k on the wire, metres right of the track. */
  private pull(k: number) { const s = this.sup[k]; if (s === undefined) return 0; const c = this.route.curve(s); return Math.abs(c) > 1 / 1400 ? -Math.sign(c) * .2 : (k % 2 ? 1 : -1) * .2; }
  /** Number of the span at s and how far along it, 0..1. */
  private phase(s: number): [number, number] { const S = this.sup; let l = 0, h = S.length - 1; while (l < h) { const m = (l + h + 1) >> 1; if (S[m] <= s) l = m; else h = m - 1; } return [l, Math.max(0, Math.min(1, (s - S[l]) / ((S[l + 1] ?? S[l] + 50) - S[l])))]; }
  /** Moves a post outwards until it clears any platform. */
  private clearOf(s: number, d: number) { for (const st of this.route.stations) for (const p of st.plats) if (s > p[0] - 4 && s < p[1] + 4 && d > p[2] - .5 && d < p[3] + .5) d = d > 0 ? p[3] + .8 : p[2] - .8; return d; }
  private structures(s0: number, s1: number, pt: (s: number) => Pt, at: (p: Pt, d: number, h: number) => THREE.Vector3, c: Chunk, box: (m: THREE.Material, p: Pt, d: number, h: number, w: number, hh: number, l: number, roll?: number, yaw?: number) => void, _n: unknown) {
    const R = this.route, M = this.mats;
    for (let s = s0; s < s1; s += 10) if (R.bridge(s + 5) && !this.viaduct(s + 5) && !R.stations.some(x => x.name === 'Aravaca' && Math.abs(x.s - s) < 130) /* that bridge is in the station's file */) { const p = pt(s + 5), cl = this.cluster(s + 5, 5.5), l = cl[0] - 3, r = cl[cl.length - 1] + 3; box(M.conc, p, (l + r) / 2, -1.45, r - l, 1.1, 10.1); for (const d of [l + .15, r - .15]) { box(M.conc, p, d, -.45, .3, 1, 10.1); box(M.steel, p, d, .75, .05, .05, 10.1); box(M.steel, pt(s), d, .4, .05, .8, .05); } if (Math.round(s / 10) % 3 === 0) { const f = R.frame(s), g = (this.terrain?.height(f.p.x, f.p.z) ?? R.ground(s)) - f.p.y - 1; if (g < -4) box(M.conc, p, (l + r) / 2, (g - 2) / 2, (r - l) * .6, Math.abs(g) - 1.8, 1.4); } }
    for (const p of this.portals) if (p.s >= s0 && p.s < s1 && !this.inShell(p.s)) { const ca = this.chm(p.s), [l, r] = this.extent(p.s), yd = this.yard(p.s), P = this.profile(l, r, throatBox(ca) || yd, yd ? .2 : 0), H = yd ? 7.25 : this.top + 2, sh = new THREE.Shape([[l - 3.5, -1.5], [r + 3.5, -1.5], [r + 3.5, H], [l - 3.5, H]].map(([x, y]) => new THREE.Vector2(x, y))); sh.holes.push(new THREE.Path([...P].reverse().map(([x, y]) => new THREE.Vector2(x, y)))); const g = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false }); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 6, u.getY(i) / 6); const x = new THREE.Mesh(g, ca === ca && this.throat ? this.throat.wall : M.conc), q = pt(p.s); x.position.copy(at(q, 0, 0)); x.rotation.y = Math.atan2(-q.tx, -q.tz); x.castShadow = x.receiveShadow = true; c.group.add(x); c.own.push(g); if (ca === ca || this.overMetro(p.s)) continue; /* its walls are in the throat's file */ for (let i = 1; i <= 5; i++) { const b = pt(p.s - p.into * i * 5 + p.into * 2.5), h = this.top + 1.5 - i * 1.35; for (const d of [l - .9, r + .9]) box(M.conc, b, d, h / 2 - .8, .5, h + 1.6, 5.05); } }
  }
  private label(t: string, bg: string, fg: string) { const k = t + bg; let m = this.numTex.get(k); if (!m) { m = new THREE.MeshStandardMaterial({ map: canvas(128, 128, c => { c.fillStyle = bg; c.fillRect(0, 0, 128, 128); c.strokeStyle = fg; c.lineWidth = 5; c.strokeRect(6, 6, 116, 116); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${t.length > 2 ? 56 : 76}px Arial, sans-serif`; c.fillText(t, 64, 69); }, { repeat: false }), roughness: .5, emissive: 0xffffff, emissiveIntensity: .06 }); this.numTex.set(k, m); } return m; }
  private signs(k: number, s0: number, s1: number, pt: (s: number) => Pt, c: Chunk, box: (m: THREE.Material, p: Pt, d: number, h: number, w: number, hh: number, l: number) => void, at: (p: Pt, d: number, h: number) => THREE.Vector3) {
    const R = this.route, M = this.mats, side = this.route.metro ? 1.72 : 2.45, free = (s: number, d: number) => !R.tracksAt(s).some(t => t !== 0 && Math.abs(t - d) < side - .15) && !R.stations.some(x => x.plats.some(p => s > p[0] - 1 && s < p[1] + 1 && d > p[2] - .3 && d < p[3] + .3)), place = (s: number) => (free(s, side) ? side : free(s, -side) ? -side : 0);
    const board = (s: number, h: number, w: number, mat: THREE.Material) => { let d = place(s), wall = false; if (!R.metro && R.tunnel(s) && !this.inShell(s)) { const [l, r] = this.extent(s), o = [r - w / 2 - .08, l + w / 2 + .08].filter(x => Math.abs(x) < 5 && !R.stations.some(t => t.plats.some(q => s > q[0] - 1 && s < q[1] + 1 && x > q[2] - .3 && x < q[3] + .3))).sort((x, y) => Math.abs(x) - Math.abs(y)); if (o.length) { d = o[0]; wall = true; h = Math.max(h, 2.1); } } /* on the tunnel wall, at the height of the driver's eyes */ if (!d) return; const p = pt(s), g = new THREE.PlaneGeometry(w, w), x = new THREE.Mesh(g, mat); x.position.copy(at(p, d, h)); x.rotation.y = Math.atan2(-p.tx, -p.tz); c.group.add(x); c.own.push(g); if (wall) box(M.steel, pt(s + .06), d + Math.sign(d) * (w / 2 - .1), h, .4, .05, .05); else if (!R.metro || !R.tunnel(s)) box(M.steel, pt(s + .06), d, (h - .8) / 2, .06, h + .8, .06); };
    for (const [s, v] of R.d.speeds) if (s >= s0 && s < s1 && s > 5) board(s, 2.1, .62, this.label(String(v), '#f7f5ee', '#111'));
    for (const w of this.sim.works) if (!w.order) for (const [s, t, bg] of [[w.a - 700, String(w.v), '#ffcf1a'], [w.a, String(w.v), '#ffcf1a'], [w.b, 'FIN', '#f7f5ee']] as const) if (s >= s0 && s < s1) board(s, 2.2, .8, this.label(t, bg, '#111')); // temporary limit
    if (!R.metro) for (let s = Math.ceil(s0 / 1000) * 1000; s < s1; s += 1000) if (s) { let x = s + 4; /* in an underground station: on the tunnel wall if that starts within a few metres, else on a tall post */ const hall = R.tunnel(x) && this.inShell(x); if (hall) for (let k = 1; k < 8; k++) if (!this.inShell(x + k * 2) && R.tunnel(x + k * 2)) { x += k * 2; break; } board(x, hall ? 2 : .75, .42, this.label(String(s / 1000), '#ffffff', '#222')); }
    this.sim.signals.forEach((g, i) => {
      if (g.s < s0 || g.s >= s1) return; let d = this.overMetro(g.s) ? 1.92 /* S1/1 of Príncipe Pío, between vía 1 and the wall */ : place(g.s); const hang = !d; if (hang) d = R.metro ? 1.45 : 1.75; const p = pt(g.s), h = hang ? (R.metro ? 3.75 : 5.6) : R.metro ? 2.5 : 4.1, z = R.metro ? .62 : 1; if (!hang) { box(M.steel, p, d, (h - .9) / 2, .12, h + .9, .12); box(M.dark, p, d, h, .5 * z, 1.25 * z, .16); } else {
        box(M.dark, p, d, h, .5 * z, 1.25 * z, .16); const open = !R.metro && !R.tunnel(g.s) && !this.inShell(g.s);
        if (open) { const cl = this.cluster(g.s, 8.2).filter(x => Math.abs(x) < 26), l = this.clearOf(g.s, cl[0] - 2.75), e = this.clearOf(g.s, cl[cl.length - 1] + 2.75); for (const x of [l, e]) { box(M.steel, p, x, 3.7, .22, 9.2, .22); box(M.conc, p, x, -.7, .8, .7, .8); } for (const y of [7.7, 8.3]) box(M.steel, p, (l + e) / 2, y, e - l, .1, .1); for (let x = l + .8; x < e; x += 1.4) box(M.steel, p, x, 8, .05, .6, .05); box(M.steel, p, d, 6.95, .09, 1.5, .09); }
        else box(M.steel, p, d, h + (R.metro ? .75 : .95), .08, R.metro ? .8 : 1, .08);
      }
      const ms = [0, 1, 2].map(j => { const geo = new THREE.CircleGeometry(.12 * z, 16), x = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ toneMapped: false })), q = pt(g.s - .1); x.position.copy(at(q, d, h + (1 - j) * .36 * z)); x.rotation.y = Math.atan2(-q.tx, -q.tz); c.group.add(x); c.own.push(geo, x.material as THREE.Material); return x; }); this.lamps.push({ i, m: ms, k });
    });
  }
  dispose() { this.throat?.dispose(); this.fan?.dispose(); this.ml2?.dispose(); for (const c of this.chunks.values()) c.own.forEach(o => o.dispose()); for (const s of this.stations.values()) s.m.dispose(); this.chunks.clear(); this.stations.clear(); this.group.removeFromParent(); }
}
