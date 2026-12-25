// Trains that stand in a big station: the same models as the running ones, instanced, detailed close to the camera only.
import * as THREE from 'three';
import type { Quality, TrainModel } from '../types';
import { type AveKind, aveFleet, type Fleet } from './ave';
import { TRAINS } from './index';
import { type CiviaPack, geometry, loadCiviaPack, patch } from './pack/civia';
import { loadS102Pack } from './pack/s102';

export type StandKind = AveKind | 'civia' | 's446';
/** d: metres right of the player's track, a: middle of the train, dir: which way it faces along the track. */
export interface Stand { kind: StandKind; d: number; a: number; dir: number }
/** Anything that turns track coordinates into positions: out receives x, y, z, rx, rz. */
interface Track { at(d: number, y: number, a: number, out: number[]): void }
type Place = (z: number, o: THREE.Vector3) => THREE.Vector3;
const A = new THREE.Vector3(), B = new THREE.Vector3(), M = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);

/** One car with its bogies and pantographs in a single mesh; `far` leaves out the saloon and joins vertices closer than 13 cm. */
function carGeometry(P: CiviaPack, i: number, far: boolean) {
  const c = P.cars[i], add: [THREE.BufferGeometry, THREE.Matrix4][] = [[geometry(P, c.main), new THREE.Matrix4()], ...c.bogies.map(b => [geometry(P, b.mesh), new THREE.Matrix4().makeTranslation(0, b.y, b.z)] as [THREE.BufferGeometry, THREE.Matrix4]), ...c.pantos.map(p => { const up = !/1/.test(p.name); return [geometry(P, p.mesh), new THREE.Matrix4().compose(new THREE.Vector3().fromArray(up ? p.p1 : p.p0), new THREE.Quaternion().fromArray(up ? p.q1 : p.q0), new THREE.Vector3(1, 1, 1))] as [THREE.BufferGeometry, THREE.Matrix4]; })];
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], fl: number[] = [], ix: number[] = [], seen = new Map<string, number>(), tri = new Set<string>(), v = new THREE.Vector3(), n = new THREE.Vector3();
  for (const [g, m] of add) {
    const p = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, F = g.attributes.aF, I = g.index!, id = new Int32Array(p.count).fill(-1);
    const vert = (k: number) => { if (id[k] >= 0) return id[k]; v.fromBufferAttribute(p, k).applyMatrix4(m); n.fromBufferAttribute(N, k).transformDirection(m); let key = ''; if (far) { const a = Math.abs(n.x) > .6 ? 0 : Math.abs(n.y) > .6 ? 1 : 2; key = `${Math.round(v.x / .13)},${Math.round(v.y / .13)},${Math.round(v.z / .13)},${a}${n.getComponent(a) > 0}`; const o = seen.get(key); if (o !== undefined) return (id[k] = o); } id[k] = pos.length / 3; if (far) seen.set(key, id[k]); pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); uv.push(U.getX(k), U.getY(k)); fl.push(F.getX(k), F.getY(k), 0, 0); return id[k]; };
    for (let t = 0; t < I.count; t += 3) { const a0 = I.getX(t); if (far && Math.floor(F.getX(a0) + .5) % 2 === 1) continue; const a = vert(a0), b = vert(I.getX(t + 1)), e = vert(I.getX(t + 2)); if (a === b || b === e || a === e) continue; if (far) { const k = [a, b, e].sort((x, y) => x - y).join(); if (tri.has(k)) continue; tri.add(k); } ix.push(a, b, e); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aF', new THREE.Float32BufferAttribute(fl, 4)); g.setIndex(ix); return g;
}
/** Civias from the pack: near and far mesh per kind of car, plus glazing. */
class CiviaFleet {
  readonly group = new THREE.Group(); readonly eye = new THREE.Vector3(1e6, 0, 0); readonly len: number; private lots: { near: THREE.InstancedMesh[]; far: THREE.InstancedMesh[]; i: number; j: number }[] = []; private own: { dispose(): void }[] = []; private u; private reach: number; private dark: THREE.MeshStandardMaterial;
  constructor(private P: CiviaPack, sets: number, q: Quality, private night: { value: number }) {
    P.users++; this.reach = q === 'high' ? 42 : q === 'medium' ? 30 : 0; this.len = P.cars.reduce((s, c) => s + c.length, 0);
    const u = this.u = { uDoor: { value: new THREE.Vector2() }, uWheel: { value: 0 }, uAx0: { value: 0 }, uAx1: { value: 0 }, uWy: { value: 0 }, uSaloon: { value: .3 }, uHead: { value: 5 }, uTail: { value: 3 } }, body = [0, 1].map(f => { const m = new THREE.MeshStandardMaterial({ map: P.atlas, alphaTest: .45, metalness: .04 }); patch(m, u, { value: f }); this.own.push(m); return m; });
    const glass = new THREE.MeshStandardMaterial({ color: 0x0c1418, transparent: true, opacity: .42, roughness: .05, metalness: .1, envMapIntensity: 1.5, depthWrite: false }), dark = this.dark = new THREE.MeshStandardMaterial({ color: 0x10171b, roughness: .08, metalness: .1, envMapIntensity: 1.2, emissive: 0xffe2b4, emissiveIntensity: 0 }); this.own.push(glass, dark);
    P.cars.forEach((c, i) => { const mk = (g: THREE.BufferGeometry, m: THREE.Material, order = 0, shade = false) => { const x = new THREE.InstancedMesh(g, m, sets); x.count = 0; x.frustumCulled = false; x.renderOrder = order; x.castShadow = shade; x.receiveShadow = !order; this.group.add(x); return x; }, a = carGeometry(P, i, false), b = carGeometry(P, i, true), k = body[i ? 0 : 1], pane = geometry(P, c.glass); this.own.push(a, b); this.lots.push({ near: [mk(a, k, 0, true), mk(pane, glass, 3)], far: [mk(b, k), mk(pane, dark)], i: 0, j: 0 }); });
  }
  begin() { for (const l of this.lots) l.i = l.j = 0; }
  put(p: Place, dir: number) {
    let z = this.len / 2; this.P.cars.forEach((c, k) => { const h = c.length / 2, m = z - h, l = this.lots[k]; z -= c.length; p((m + h * .7) * dir, A); p((m - h * .7) * dir, B); M.lookAt(B, A, UP); A.add(B).multiplyScalar(.5); M.setPosition(A); const near = A.distanceToSquared(this.eye) < this.reach ** 2, i = near ? l.i++ : l.j++; for (const x of near ? l.near : l.far) x.setMatrixAt(i, M); });
  }
  end() { this.u.uSaloon.value = .13 + .17 * this.night.value; this.dark.emissiveIntensity = this.night.value * .5; for (const l of this.lots) for (const [s, n] of [[l.near, l.i], [l.far, l.j]] as const) for (const x of s) { x.count = n; x.instanceMatrix.needsUpdate = true; } }
  dispose() { for (const o of this.own) o.dispose(); for (const x of this.group.children) (x as THREE.InstancedMesh).dispose(); if (!--this.P.users) { this.P.geo.forEach(g => g.dispose()); this.P.geo.clear(); this.P.atlas.dispose(); } }
}
/** Built-in model, plain detail, for classes without a pack. */
function drawn(kind: 'civia' | 's446', p: Place, dir: number): TrainModel {
  const m = TRAINS[kind === 'civia' ? 'civia465' : 's446'].build('low'); m.cab.visible = false; m.setLights({ head: true, tail: true, interior: 1 }); let z = m.length / 2;
  for (const c of m.cars) { const mid = z - c.length / 2; z -= c.length; p((mid - c.pivots[0]) * dir, A); p((mid - c.pivots[1]) * dir, B); M.lookAt(B, A, UP); c.group.quaternion.setFromRotationMatrix(M); const f = B.clone().sub(A).normalize(); c.group.position.copy(A).addScaledVector(f, -c.pivots[0]); }
  return m;
}
export class Standing {
  readonly group = new THREE.Group(); private eye = new THREE.Vector3(1e6, 0, 0); private last = new THREE.Vector3(-1e6, 0, 0); private lit = -1; private gone = false; private fleets = new Map<string, Fleet>(); private civia?: CiviaFleet; private models: TrainModel[] = []; private spy: THREE.Mesh;
  constructor(private S: Stand[], private t: Track, q: Quality, private night: { value: number }) {
    if (q === 'low') this.S = S.slice(0, 4); this.group.name = 'standing';
    // an empty mesh tells where the camera is
    this.spy = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3)), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); this.spy.frustumCulled = false; this.spy.onBeforeRender = (_r, _s, cam) => { this.group.worldToLocal(this.eye.setFromMatrixPosition(cam.matrixWorld)); }; this.group.add(this.spy); void this.load(q);
  }
  private path(s: Stand): Place { const o = [0, 0, 0, 0, 0]; return (z, v) => { this.t.at(s.d, 0, s.a + z, o); return v.set(o[0], o[1], o[2]); }; }
  private async load(q: Quality) {
    const has = (k: StandKind) => this.S.some(s => s.kind === k), [cp, sp] = await Promise.all([has('civia') ? loadCiviaPack(q) : null, has('s102') ? loadS102Pack(q) : null]); if (this.gone) { sp?.atlas.dispose(); return; }
    const rest = () => new Promise(r => setTimeout(r, 30)), n = new Map<StandKind, number>(); for (const s of this.S) n.set(s.kind, (n.get(s.kind) ?? 0) + 1);
    if (cp) { this.civia = new CiviaFleet(cp, n.get('civia')!, q, this.night); this.group.add(this.civia.group); await rest(); if (this.gone) return; }
    for (const [k, c] of n) { if (k === 'civia' || k === 's446') continue; const f = aveFleet(k, c, () => { /* no cut-out here */ }, this.night, sp); f.group.traverse(o => { o.castShadow = false; }); /* under canopies: their shadow would not show */ this.fleets.set(k, f); this.group.add(f.group); await rest(); if (this.gone) return; }
    for (const s of this.S) if (s.kind === 's446' || (s.kind === 'civia' && !cp)) { const m = drawn(s.kind, this.path(s), s.dir); this.models.push(m); for (const c of m.cars) this.group.add(c.group); await rest(); if (this.gone) return; }
    this.last.x = -1e6;
  }
  /** Sort the cars into near and far again once the camera has moved. */
  update() {
    if (this.last.distanceToSquared(this.eye) < 16 && Math.abs(this.lit - this.night.value) < .02) return; this.last.copy(this.eye); this.lit = this.night.value; this.civia?.eye.copy(this.eye); this.civia?.begin(); for (const f of this.fleets.values()) f.begin();
    for (const s of this.S) { if (s.kind === 'civia') { this.civia?.put(this.path(s), s.dir); continue; } const f = this.fleets.get(s.kind); if (f) { const p = this.path(s); f.put((d, o) => p((d - f.len / 2) * s.dir, o), 0); } }
    this.civia?.end(); for (const f of this.fleets.values()) f.end();
  }
  dispose() { this.gone = true; this.civia?.dispose(); for (const f of this.fleets.values()) f.dispose(); for (const m of this.models) m.dispose(); this.spy.geometry.dispose(); (this.spy.material as THREE.Material).dispose(); this.group.removeFromParent(); }
}
