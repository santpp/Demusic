// The world beyond the detailed tiles, as open-world games do it: whole 2 km squares in a simple form, fetched and built off the main thread well before the train gets there.
import * as THREE from 'three';
import type { Quality } from '../types';
import { bake, type Baked } from './distance.bake';
import { loadJson } from './load';

const TS = 512, PK = 2048;
interface Sq { x: number; y: number; m?: THREE.Mesh; b?: Baked; full?: Uint32Array; hid: string; dead?: boolean }
export class Distance {
  readonly group = new THREE.Group(); private sq = new Map<string, Sq>(); private origin = new THREE.Vector3(); private worker: Worker | null = null; private wait = new Map<number, (b: Baked | null | undefined) => void>(); private id = 0; private busy = 0; private slow: { g: Generator<void, Baked | null>; ok: (b: Baked | null) => void } | null = null; private have = new Set<string>(); private glow = { value: 0 }; private mat: THREE.MeshLambertMaterial;
  readonly R: number; private trees: number; /** Tiles shown here, for the mountains to sink under. */ readonly shown = new Set<string>();
  constructor(q: Quality, tiles: Iterable<string>) {
    this.R = q === 'high' ? 7500 : q === 'medium' ? 5500 : 3200; this.trees = q === 'high' ? 150 : q === 'medium' ? 80 : 26; for (const k of tiles) { const [x, y] = k.split('_').map(Number); this.have.add(`${x >> 2}_${y >> 2}`); } this.group.name = 'distance';
    this.mat = new THREE.MeshLambertMaterial({ vertexColors: true }); this.mat.onBeforeCompile = s => { s.uniforms.uGlow = this.glow; s.vertexShader = `attribute float lit; varying float vLit;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit = lit;'); s.fragmentShader = `uniform float uGlow; varying float vLit;\n${s.fragmentShader}`.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vec3(1., .72, .4) * vLit * uGlow * .16;'); };
    try { const w = new Worker(new URL('./distance.worker.ts', import.meta.url), { type: 'module' }); w.onmessage = (e: MessageEvent<{ id: number; b: Baked | null | undefined }>) => { const f = this.wait.get(e.data.id); this.wait.delete(e.data.id); f?.(e.data.b); }; w.onerror = () => { this.worker = null; w.terminate(); const l = [...this.wait.values()]; this.wait.clear(); for (const f of l) f(undefined); }; this.worker = w; } catch { /* built on the main thread instead */ }
  }
  private get(x: number, y: number): Promise<Baked | null> {
    const path = `packs/${x}_${y}.json`, self = () => loadJson<never>(path).then(d => new Promise<Baked | null>(ok => { this.slow = { g: bake(x, y, d, this.trees), ok }; })); if (!this.worker) return self();
    const id = ++this.id; return new Promise<Baked | null | undefined>(ok => { this.wait.set(id, ok); this.worker!.postMessage({ id, x, y, url: new URL(`${import.meta.env.BASE_URL}data/${path}`, location.href).href, trees: this.trees }); }).then(b => (b === undefined ? self() : b));
  }
  rebase(o: THREE.Vector3) { this.origin.copy(o); for (const s of this.sq.values()) this.at(s); }
  private at(s: Sq) { s.m?.position.set(s.x * PK - this.origin.x, 600 - this.origin.y, -s.y * PK - this.origin.z); }
  /** near: tiles drawn in full; they are left out here. */
  update(x: number, z: number, dx: number, dz: number, near: Map<string, unknown>, night: number) {
    this.glow.value = night; if (this.slow) { const t = performance.now(), j = this.slow; for (;;) { const r = j.g.next(); if (r.done) { this.slow = null; j.ok(r.value); break; } if (performance.now() - t > 2) break; } }
    const R = this.R, cx = x + dx * R * .35, cz = z + dz * R * .35, d = (s: { x: number; y: number }) => Math.hypot((s.x + .5) * PK - cx, (s.y + .5) * PK + cz);
    if (this.busy < 1) { let best: { x: number; y: number } | null = null, bd = 1e9; for (let b = Math.floor((-cz - R) / PK); b <= Math.floor((-cz + R) / PK); b++) for (let a = Math.floor((cx - R) / PK); a <= Math.floor((cx + R) / PK); a++) { const k = `${a}_${b}`; if (!this.have.has(k) || this.sq.has(k)) continue; const e = d({ x: a, y: b }); if (e < R && e < bd) { bd = e; best = { x: a, y: b }; } }
      if (best) { const s: Sq = { ...best, hid: '-' }; this.sq.set(`${s.x}_${s.y}`, s); this.busy++; this.get(s.x, s.y).then(b => { if (b && !s.dead) this.show(s, b); }).catch(() => { this.sq.delete(`${s.x}_${s.y}`); }).finally(() => { this.busy--; }); } }
    for (const [k, s] of this.sq) { if (d(s) > R + 1600) { this.drop(s); this.sq.delete(k); continue; } if (!s.b) continue; let hid = ''; for (const [t] of s.b.parts) hid += near.get(t) ? 1 : 0; if (hid !== s.hid) { s.hid = hid; this.fill(s); } }
  }
  private show(s: Sq, b: Baked) {
    const g = new THREE.BufferGeometry(), lit = new Uint8Array(b.c.length / 4); for (let i = 0; i < lit.length; i++) lit[i] = b.c[i * 4 + 3]; const c = new Uint8Array(lit.length * 3); for (let i = 0; i < lit.length; i++) { c[i * 3] = b.c[i * 4]; c[i * 3 + 1] = b.c[i * 4 + 1]; c[i * 3 + 2] = b.c[i * 4 + 2]; }
    g.setAttribute('position', new THREE.BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(b.n, 4), 3, 0, true)); g.setAttribute('color', new THREE.BufferAttribute(c, 3, true)); g.setAttribute('lit', new THREE.BufferAttribute(lit, 1, true)); g.setIndex(new THREE.BufferAttribute(b.i.slice(), 1)); (g.index as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
    g.boundingBox = new THREE.Box3(new THREE.Vector3(0, b.y0 - 5, -PK), new THREE.Vector3(PK, b.y1 + 5, 0)); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere()); s.b = b; s.full = b.i; s.m = new THREE.Mesh(g, this.mat); s.m.visible = false; this.at(s); this.group.add(s.m);
  }
  private fill(s: Sq) { const ix = s.m!.geometry.index as THREE.BufferAttribute, a = ix.array as Uint32Array; let n = 0; s.b!.parts.forEach(([k, i, c], j) => { if (s.hid[j] === '1') { this.shown.delete(k); return; } this.shown.add(k); a.set(s.full!.subarray(i, i + c), n); n += c; }); s.m!.geometry.setDrawRange(0, n); s.m!.visible = n > 0; ix.needsUpdate = true; }
  private drop(s: Sq) { s.dead = true; if (s.m) { this.group.remove(s.m); s.m.geometry.dispose(); } for (const [k] of s.b?.parts ?? []) this.shown.delete(k); }
  dispose() { for (const s of this.sq.values()) this.drop(s); this.sq.clear(); this.worker?.terminate(); this.mat.dispose(); this.group.removeFromParent(); }
}
