// Trains that stand in a big station: outer bodies only, batched, detailed close to the camera.
import * as THREE from 'three';
import type { Quality } from '../types';
import { type AveKind, aveFleet, type Fleet } from './ave';
import { loadCiviaPack } from './pack/civia';
import { loadS102Pack } from './pack/s102';
import { type Shells, shells } from './shells';

export type StandKind = AveKind | 'civia' | 's446';
/** d: metres right of the player's track, a: middle of the train, dir: which way it faces along the track. */
export interface Stand { kind: StandKind; d: number; a: number; dir: number }
/** Anything that turns track coordinates into positions: out receives x, y, z, rx, rz. */
interface Track { at(d: number, y: number, a: number, out: number[]): void }
type Place = (z: number, o: THREE.Vector3) => THREE.Vector3;

export class Standing {
  readonly group = new THREE.Group(); private eye = new THREE.Vector3(1e6, 0, 0); private last = new THREE.Vector3(-1e6, 0, 0); private lit = -1; private gone = false; private fleets = new Map<string, Fleet>(); private bodies = new Map<StandKind, Shells>(); private spy: THREE.Mesh;
  constructor(private S: Stand[], private t: Track, q: Quality, private night: { value: number }) {
    if (q === 'low') this.S = S.slice(0, 4); this.group.name = 'standing';
    // an empty mesh tells where the camera is
    this.spy = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3)), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); this.spy.frustumCulled = false; this.spy.onBeforeRender = (_r, _s, cam) => { this.group.worldToLocal(this.eye.setFromMatrixPosition(cam.matrixWorld)); }; this.group.add(this.spy); void this.load(q);
  }
  private path(s: Stand): Place { const o = [0, 0, 0, 0, 0]; return (z, v) => { this.t.at(s.d, 0, s.a + z, o); return v.set(o[0], o[1], o[2]); }; }
  private async load(q: Quality) {
    const has = (k: StandKind) => this.S.some(s => s.kind === k), [cp, sp] = await Promise.all([has('civia') ? loadCiviaPack(q) : null, has('s102') ? loadS102Pack(q) : null]); if (this.gone) { sp?.atlas.dispose(); return; }
    const rest = () => new Promise(r => setTimeout(r, 30)), n = new Map<StandKind, number>(); for (const s of this.S) n.set(s.kind, (n.get(s.kind) ?? 0) + 1);
    for (const [k, c] of n) { if (k === 'civia' || k === 's446') { const f = shells(k, c, q, this.night, cp); this.bodies.set(k, f); this.group.add(f.group); await rest(); if (this.gone) return; continue; } const f = aveFleet(k, c, () => { /* no cut-out here */ }, this.night, sp); f.group.traverse(o => { o.castShadow = false; }); /* under canopies: their shadow would not show */ this.fleets.set(k, f); this.group.add(f.group); await rest(); if (this.gone) return; }
    this.last.x = -1e6;
  }
  /** Sort the cars into near and far again once the camera has moved. */
  update() {
    if (this.last.distanceToSquared(this.eye) < 16 && Math.abs(this.lit - this.night.value) < .02) return; this.last.copy(this.eye); this.lit = this.night.value; for (const f of this.bodies.values()) { f.eye.copy(this.eye); f.begin(); } for (const f of this.fleets.values()) f.begin();
    for (const s of this.S) { const c = this.bodies.get(s.kind); if (c) { const p = this.path(s); c.put((d, o) => p((c.len / 2 - d) * s.dir, o), 0); continue; } const f = this.fleets.get(s.kind); if (f) { const p = this.path(s); f.put((d, o) => p((d - f.len / 2) * s.dir, o), 0); } }
    for (const f of this.bodies.values()) f.end(this.night.value); for (const f of this.fleets.values()) f.end();
  }
  dispose() { this.gone = true; for (const f of this.bodies.values()) f.dispose(); for (const f of this.fleets.values()) f.dispose(); this.spy.geometry.dispose(); (this.spy.material as THREE.Material).dispose(); this.group.removeFromParent(); }
}
