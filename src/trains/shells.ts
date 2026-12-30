// Trains seen from outside only: body, bogies and roof gear in a few batched meshes, dark panes lit at night, no saloon and no cab.
import * as THREE from 'three';
import type { Quality, TrainModel } from '../types';
import { TRAINS } from './index';
import { type CiviaPack, geometry } from './pack/civia';
import { r450, r450Sheet, R450_LENGTH } from './r450';

type Place = (d: number, o: THREE.Vector3) => THREE.Vector3;
type G = THREE.BufferGeometry;
/** What is up for the car being placed: whoever gives its places tilts it where the track is canted, and sets it back. */
export const lean = new THREE.Vector3(0, 1, 0);
const A = new THREE.Vector3(), B = new THREE.Vector3(), F = new THREE.Vector3(), M = new THREE.Matrix4(), I4 = new THREE.Matrix4();
/** Panes: dark by day; at night a row of lit windows, some with people in them. */
const LIT = 'float zb = vPz * .58, wn = fract(sin(floor(zb) * 12.99 + 4.1) * 437.5), wf = fract(zb); vec3 winLight = vec3(1., .8, .54) * step(1.12, vPx) * (.3 + .5 * wn) * smoothstep(.02, .08, wf) * smoothstep(.98, .92, wf);';
function paneMat(night: { value: number }) {
  const m = new THREE.MeshStandardMaterial({ color: 0x10171b, roughness: .08, metalness: .1, envMapIntensity: 1.2 });
  m.onBeforeCompile = s => { s.uniforms.uNight = night; s.vertexShader = `varying float vPz, vPx;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPz = position.z; vPx = abs(position.x);'); s.fragmentShader = `uniform float uNight; varying float vPz, vPx;\n${s.fragmentShader}`.replace('#include <emissivemap_fragment>', `${LIT} totalEmissiveRadiance += winLight * uNight * .55;`); }; m.customProgramCacheKey = () => 'shell-pane'; return m;
}
/** Copy several meshes into one, with the attributes asked for as plain floats. `drop` leaves triangles out; `cell` joins vertices closer than that. */
function join(add: { g: G; m: THREE.Matrix4; rough?: boolean; whole?: boolean }[], names: [string, number][], drop?: (g: G, i: number) => boolean, cell = 0): G {
  const out: number[][] = names.map(() => []), ix: number[] = [], seen = new Map<string, number>(), tri = new Set<string>(), v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3(); let count = 0;
  for (const { g, m, rough, whole } of add) {
    const lump = whole ? 0 : cell && rough ? Math.max(.2, cell * 1.7) : cell, P = g.attributes.position, N = g.attributes.normal, I = g.index, T = I ? I.count : P.count, id = new Int32Array(P.count).fill(-1), turn = m.determinant() < 0; nm.getNormalMatrix(m);
    const vert = (k: number) => {
      if (id[k] >= 0) return id[k]; v.fromBufferAttribute(P, k).applyMatrix4(m); if (N) n.fromBufferAttribute(N, k).applyMatrix3(nm).normalize(); else n.set(0, 1, 0);
      if (lump) { const a = Math.abs(n.x) > .6 ? 0 : Math.abs(n.y) > .6 ? 1 : 2, key = `${Math.round(v.x / lump)},${Math.round(v.y / lump)},${Math.round(v.z / lump)},${lump},${a}${n.getComponent(a) > 0}`, o = seen.get(key); if (o !== undefined) return (id[k] = o); seen.set(key, count); }
      names.forEach(([q, w], j) => { const o = out[j]; if (q === 'position') o.push(v.x, v.y, v.z); else if (q === 'normal') o.push(n.x, n.y, n.z); else { const a = g.attributes[q]; for (let c = 0; c < w; c++) o.push(a ? a.getComponent(k, c) : q === 'color' ? 1 : 0); } }); return (id[k] = count++);
    };
    for (let t = 0; t + 2 < T; t += 3) { const i0 = I ? I.getX(t) : t, i1 = I ? I.getX(t + 1) : t + 1, i2 = I ? I.getX(t + 2) : t + 2; if (drop?.(g, i0)) continue; const a = vert(i0), b = vert(turn ? i2 : i1), c = vert(turn ? i1 : i2); if (a === b || b === c || a === c) continue; if (cell) { const k = [a, b, c].sort((x, y) => x - y).join(); if (tri.has(k)) continue; tri.add(k); } ix.push(a, b, c); }
  }
  const g = new THREE.BufferGeometry(); names.forEach(([q, w], j) => g.setAttribute(q, new THREE.Float32BufferAttribute(out[j], w))); g.setIndex(ix); return g;
}
/** The same car with its lamps changed: `f` maps the lamp code of each vertex. */
function relamp(g: G, name: string, c: number, f: (v: number) => number) { const o = g.clone(), a = o.attributes[name]; for (let i = 0; i < a.count; i++) a.setComponent(i, c, f(a.getComponent(i, c))); return o; }

/** Lamps: 0 as built for the front car, 1 the red ones, 2 none. A car has one geometry per material, level of detail and lamp state. */
interface Car { length: number; /** Points the car rides on, from its middle. */ piv: [number, number]; geo: (G | null)[][] }
interface Make { cars: Car[]; mats: THREE.Material[]; own: { dispose(): void }[]; end?(night: number): void }
export class Shells {
  readonly group = new THREE.Group(); readonly len: number; readonly eye = new THREE.Vector3(1e6, 0, 0); private lots: { b: THREE.BatchedMesh; ids: number[][]; n: number }[]; private reach: number[]; /** Triangles of a whole unit by level of detail. */ readonly tris: number[];
  constructor(private k: Make, units: number, q: Quality, shade = true) {
    this.len = k.cars.reduce((a, c) => a + c.length, 0); this.reach = q === 'high' ? [45, 130] : q === 'medium' ? [36, 90] : [0, 60]; this.tris = [0, 1, 2].map(l => k.cars.reduce((a, c) => a + c.geo.reduce((s, m) => s + (m[Math.min(l, m.length / 3 - 1)]?.index?.count ?? 0) / 3, 0), 0));
    this.lots = k.mats.map((mat, m) => {
      const all = new Set<G>(); for (const c of k.cars) for (const g of c.geo[m]) if (g) all.add(g); let nv = 0, ni = 0; for (const g of all) { nv += g.attributes.position.count; ni += g.index!.count; }
      const b = new THREE.BatchedMesh(units * k.cars.length, Math.max(1, nv), Math.max(1, ni), mat), gid = new Map<G, number>(); b.sortObjects = false; b.frustumCulled = false; b.castShadow = shade && q !== 'low'; b.receiveShadow = true; for (const g of all) { g.computeBoundingSphere(); g.computeBoundingBox(); gid.set(g, b.addGeometry(g)); }
      const first = gid.values().next().value ?? 0; if (all.size) for (let i = 0; i < units * k.cars.length; i++) b.setVisibleAt(b.addInstance(first), false); b.renderOrder = mat.transparent ? 1 : 0; if (all.size) this.group.add(b);
      return { b, n: 0, ids: k.cars.map(c => c.geo[m].map(g => (g ? gid.get(g)! : -1))) };
    });
    for (const c of k.cars) for (const m of c.geo) for (const g of m) g?.dispose(); // copied into the batches
  }
  begin() { for (const l of this.lots) l.n = 0; }
  /** p(d): point d metres behind the front of the train; the unit starts at s. rev: coupled the other way round. first, last: whether its ends are those of the train. */
  put(p: Place, s: number, rev = false, first = true, last = true) {
    const C = this.k.cars, n = C.length; if (this.lots.some(l => l.n + n > l.b.instanceCount)) return; for (let i = 0; i < n; i++) {
      const c = C[rev ? n - 1 - i : i], [a, b] = c.piv, h = c.length / 2, w = rev ? -1 : 1; p(s + h + a * w, A); p(s + h + b * w, B); M.lookAt(B, A, lean); F.subVectors(B, A).normalize(); A.add(B).multiplyScalar(.5).addScaledVector(F, -(a + b) / 2); M.setPosition(A); s += c.length;
      const e = A.distanceTo(this.eye), lod = e < this.reach[0] ? 0 : e < this.reach[1] ? 1 : 2, k = rev ? n - 1 - i : i, lamp = k === 0 ? (rev ? (last ? 1 : 2) : first ? 0 : 2) : k === n - 1 ? (!rev && last ? 0 : rev && first ? 1 : 2) : 0;
      for (const l of this.lots) { const G = l.ids[k], L = G.length / 3, id = G[lamp * L + Math.min(lod, L - 1)]; if (id < 0 || l.n >= l.b.instanceCount) continue; l.b.setGeometryIdAt(l.n, id); l.b.setMatrixAt(l.n, M); l.b.setVisibleAt(l.n, true); l.n++; }
    }
  }
  end(night: number) { this.k.end?.(night); for (const l of this.lots) { for (let i = l.n; i < l.b.instanceCount; i++) { if (!l.b.getVisibleAt(i)) break; l.b.setVisibleAt(i, false); } l.b.visible = l.n > 0; } }
  dispose() { for (const l of this.lots) l.b.dispose(); for (const o of this.k.own) o.dispose(); this.group.removeFromParent(); }
}
/** Geometry list of a car: lamps x detail. Lamp states that look the same share it. */
const states = (g: (G | null)[], red: (g: G) => G, none: (g: G) => G, end: boolean): (G | null)[] => (end ? [...g, ...g.map(x => x && red(x)), ...g.map(x => x && none(x))] : [...g, ...g, ...g]);

function civiaPack(P: CiviaPack, night: { value: number }): Make {
  P.users++; const N: [string, number][] = [['position', 3], ['normal', 3], ['uv', 2], ['aF', 4]], drop = (g: G, i: number) => { const v = g.attributes.aF.getX(i); return v < 7.5 && Math.floor(v + .5) % 2 === 1; };
  const cars = P.cars.map((c, i): Car => {
    const flag = (g: G, x: number) => { const o = g.clone(); const a = new Float32Array(g.attributes.position.count * 4); for (let k = 0; k < a.length; k += 4) a[k] = x; o.setAttribute('aF', new THREE.BufferAttribute(a, 4)); return o; }, still = (g: G) => { const o = g.clone(), F = g.attributes.aF, a = new Float32Array(F.count * 4); for (let k = 0; k < F.count; k++) { a[k * 4] = F.getX(k); a[k * 4 + 1] = F.getY(k); } o.setAttribute('aF', new THREE.BufferAttribute(a, 4)); return o; };
    const add = [{ g: still(geometry(P, c.main)), m: I4 }, { g: flag(geometry(P, c.glass), 8), m: I4, whole: true }, ...(c.dest ? [{ g: flag(geometry(P, c.dest), 10), m: I4, whole: true }] : []), ...c.bogies.map(b => ({ g: still(geometry(P, b.mesh)), m: new THREE.Matrix4().makeTranslation(0, b.y, b.z), rough: true })), ...c.pantos.map(p => { const up = !/1/.test(p.name); return { g: still(geometry(P, p.mesh)), m: new THREE.Matrix4().compose(new THREE.Vector3().fromArray(up ? p.p1 : p.p0), new THREE.Quaternion().fromArray(up ? p.q1 : p.q0), new THREE.Vector3(1, 1, 1)) }; })];
    const g = [0, .07, .2].map(cell => join(add, N, drop, cell)), end = i === 0 || i === P.cars.length - 1, only = (k: number) => (x: G) => relamp(x, 'aF', 1, v => (Math.round(v) === k ? k : 0)), h = c.length / 2;
    return { length: c.length, piv: [-h * .7, h * .7], geo: [end ? (i === 0 ? [...g.map(only(1)), ...g.map(only(2)), ...g.map(only(0))] : [...g.map(only(2)), ...g.map(only(1)), ...g.map(only(0))]) : [...g, ...g, ...g]] };
  });
  const m = new THREE.MeshStandardMaterial({ map: P.atlas, alphaTest: .45, metalness: .04 });
  m.onBeforeCompile = s => {
    s.uniforms.uNight = night; s.vertexShader = `attribute vec4 aF; varying vec2 vF; varying float vPz, vPx;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvF = aF.xy; vPz = position.z; vPx = abs(position.x);');
    s.fragmentShader = `uniform float uNight; varying vec2 vF; varying float vPz, vPx;\n${s.fragmentShader}`.replace('#include <map_fragment>', '#include <map_fragment>\nbool pane = vF.x > 7. && vF.x < 9., sign = vF.x > 9.; if (vF.x > 1.5) diffuseColor.a = 1.; if (pane) diffuseColor.rgb = vec3(.006, .009, .011); if (sign) diffuseColor.rgb = vec3(.01);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = pane || sign ? .08 : mix(.62, .27, smoothstep(.25, .75, max(diffuseColor.r, diffuseColor.g)));')
      .replace('#include <emissivemap_fragment>', `${LIT} if (pane) totalEmissiveRadiance += winLight * uNight * .55; if (sign) totalEmissiveRadiance += vec3(1., .5, .08) * .25;
      float lit = dot(diffuseColor.rgb, vec3(.33)); if (vF.x < 7. && vF.y > .5 && vF.y < 1.5) totalEmissiveRadiance += vec3(1., .93, .8) * smoothstep(.12, .6, lit) * 5.; else if (vF.x < 7. && vF.y > 1.5) totalEmissiveRadiance += vec3(1., .05, .03) * smoothstep(.04, .3, diffuseColor.r) * 3.;`);
  }; m.customProgramCacheKey = () => 'shell-civia';
  return { cars, mats: [m], own: [m, { dispose() { if (!--P.users) { P.geo.forEach(g => g.dispose()); P.geo.clear(); P.atlas.dispose(); } } }] };
}
/** Any built model without what is inside it. Meshes sharing a material are joined car by car. */
function fromModel(m: TrainModel, night: { value: number }): Make {
  m.setLights({ head: true, tail: true, interior: 0 }); const cab = new Set<THREE.Object3D>(); m.cab.traverse(o => cab.add(o)); const pane = paneMat(night), slot = new Map<THREE.Material, { mats: Map<number, { g: G; m: THREE.Matrix4; rough: boolean }[]>; names: Map<string, number> }>(), inv = new THREE.Matrix4(), I = new THREE.Matrix4();
  // plain gear is drawn with the body's material, which the renfe models share with it
  const shared = new Map<unknown, THREE.Material>(), hide = new Set<THREE.Material>(); for (const c of m.cars) { const b = c.group.children[0]; if (/^car/.test(c.group.name) && b?.type === 'Group' && b.children[2] instanceof THREE.Mesh) hide.add(b.children[2].material as THREE.Material); /* saloon of the metro cars */ }
  m.cars.forEach((c, k) => {
    c.group.updateMatrixWorld(true); inv.copy(c.group.matrixWorld).invert(); c.group.traverse(o => {
      if (!(o instanceof THREE.Mesh) || cab.has(o) || /saloon/.test(o.name) || hide.has(o.material as THREE.Material) || !o.visible) return; let mat = o.material as THREE.MeshStandardMaterial; if (!mat.visible) return; const clear = mat.transparent && mat.opacity < .6 || /^renfe-1/.test(mat.customProgramCacheKey?.() ?? ''); if (clear) mat = pane; else if (mat.map && /pack/.test(mat.customProgramCacheKey?.() ?? '')) { const s = shared.get(mat.map); if (s) mat = s as THREE.MeshStandardMaterial; else shared.set(mat.map, mat); }
      let s = slot.get(mat); if (!s) slot.set(mat, s = { mats: new Map(), names: new Map() }); let l = s.mats.get(k); if (!l) s.mats.set(k, l = []); const rough = o.parent?.name === 'bogie' || /gear/.test(o.name), w = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld); if (o instanceof THREE.InstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, I); l.push({ g: o.geometry, m: new THREE.Matrix4().multiplyMatrices(w, I), rough }); } else l.push({ g: o.geometry, m: w, rough });
      for (const [q, a] of Object.entries(o.geometry.attributes)) if (mat !== pane || q === 'position' || q === 'normal') s.names.set(q, (a as THREE.BufferAttribute).itemSize);
    });
  });
  const mats = [...slot.keys()], inside = (g: G, i: number) => { const f = g.attributes.aF; if (!f) return false; const v = Math.floor(f.getX(i) + .5); return v % 2 === 1 || v > 3; }, last = m.cars.length - 1, code = (f: (v: number) => number) => (g: G) => (g.attributes.aP ? relamp(g, 'aP', 2, v => f(Math.round(v * 255)) / 255) : g);
  const red = code(v => (v === 2 ? 6 : v === 3 ? 7 : v)), white = code(v => (v === 6 ? 2 : v === 7 ? 3 : v)), none = code(v => (v === 2 ? 6 : v === 7 ? 3 : v)), cars = m.cars.map((c, k): Car => ({ length: c.length, piv: [c.pivots[0], c.pivots[1]], geo: mats.map(mat => { const s = slot.get(mat)!, l = s.mats.get(k), N = [...s.names]; if (!N.some(n => n[0] === 'normal')) N.push(['normal', 3]); if (!l) return Array(9).fill(null); const g = [0, .07, .2].map(cell => join(l, N, inside, mat.transparent || mat === pane ? 0 : cell)); return states(g, k ? white : red, none, k === 0 || k === last); }) }));
  return { cars, mats, own: [pane, { dispose: () => m.dispose() }] };
}
/** Class 450, six cars from its painted sheet. */
function duplex(night: { value: number }): Make {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1280; const g = c.getContext('2d')!; r450Sheet(g); g.fillStyle = '#fff'; g.fillRect(1400, 700, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const W: [number, number] = [1432 / 2048, 1 - 732 / 1280], L = R450_LENGTH / 6;
  const build = (fine: boolean) => { const D = Array.from({ length: 6 }, () => ({ p: [] as number[], n: [] as number[], u: [] as number[], c: [] as number[], w: [] as number[] })); type V = [number, number, number];
    const tri = (a: V, b: V, d: V, u: number[][], col: number[], w: number) => { const z = (a[2] + b[2] + d[2]) / 3, i = Math.max(0, Math.min(5, Math.floor((R450_LENGTH / 2 - z) / L))), q = D[i], o = R450_LENGTH / 2 - (i + .5) * L, n = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(new THREE.Vector3(d[0] - a[0], d[1] - a[1], d[2] - a[2])).normalize(); [a, b, d].forEach((v, k) => { q.p.push(v[0], v[1], -(v[2] - o)); /* drawn with z ahead */ q.n.push(-n.x, -n.y, n.z); q.u.push(u[k][0], u[k][1]); q.c.push(...col); q.w.push(w); }); };
    const quad = (a: V, b: V, d: V, e: V, uv: number[][], col: number[], w: number) => { tri(a, b, d, [uv[0], uv[1], uv[2]], col, w); tri(a, d, e, [uv[0], uv[2], uv[3]], col, w); }, flat = [W, W, W, W];
    r450({ quad(m, a, b, d, e, o) { const u = o.uv; quad(a, b, d, e, m === 'r450' && u ? [[u[0], u[1]], [u[2], u[1]], [u[2], u[3]], [u[0], u[3]]] : flat, o.col ?? [1, 1, 1], m === 'r450' ? 1 : 0); },
      box(x, y, z, w, h, l, col) { const X = [x - w / 2, x + w / 2], Y = [y, y + h], Z = [z - l / 2, z + l / 2], P = (i: number, j: number, k: number): V => [X[i], Y[j], Z[k]]; for (const f of [[P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1)], [P(1, 0, 0), P(0, 0, 0), P(0, 1, 0), P(1, 1, 0)], [P(1, 0, 1), P(1, 0, 0), P(1, 1, 0), P(1, 1, 1)], [P(0, 0, 0), P(0, 0, 1), P(0, 1, 1), P(0, 1, 0)], [P(0, 1, 1), P(1, 1, 1), P(1, 1, 0), P(0, 1, 0)]]) quad(f[1], f[0], f[3], f[2], flat, col, 0); }, pipe() { /* too thin to matter here */ } }, fine);
    return D.map(q => { const o = new THREE.BufferGeometry(); for (const [n, a, w] of [['position', q.p, 3], ['normal', q.n, 3], ['uv', q.u, 2], ['color', q.c, 3], ['aW', q.w, 1]] as [string, number[], number][]) o.setAttribute(n, new THREE.Float32BufferAttribute(a, w)); o.setIndex(Array.from({ length: q.p.length / 3 }, (_, i) => i)); return o; }); };
  const near = build(true), m = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: .45, metalness: .05 });
  m.onBeforeCompile = s => { s.uniforms.uNight = night; s.vertexShader = `attribute float aW; varying float vW; varying float vPz, vPx; varying vec3 vPp;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = aW; vPz = position.z; vPx = abs(position.x); vPp = position;'); s.fragmentShader = `uniform float uNight; varying float vW; varying float vPz, vPx; varying vec3 vPp;\n${s.fragmentShader}`.replace('#include <emissivemap_fragment>', `${LIT} if (vW > .5 && abs(vPp.x) > 1.3) { float dk = 1. - smoothstep(.02, .06, dot(diffuseColor.rgb, vec3(.33))); totalEmissiveRadiance += winLight * uNight * .5 * dk * step(1.2, vPp.y); }`); }; m.customProgramCacheKey = () => 'shell-450';
  return { cars: near.map(g => ({ length: L, piv: [-9.2, 9.2], geo: [[g, g, g]] })), mats: [m], own: [m, t] };
}
export type ShellKind = 'civia' | 's446' | 'r450';
/** A fleet that draws up to `units` trainsets. */
export function shells(kind: ShellKind | TrainModel, units: number, q: Quality, night: { value: number }, pack: CiviaPack | null = null, shade = true): Shells {
  if (typeof kind !== 'string') return new Shells(fromModel(kind, night), units, q, shade); if (kind === 'r450') return new Shells(duplex(night), units, q, shade); if (kind === 'civia' && pack) return new Shells(civiaPack(pack, night), units, q, shade);
  return new Shells(fromModel(TRAINS[kind === 'civia' ? 'civia465' : 's446'].build('low'), night), units, q, shade);
}
