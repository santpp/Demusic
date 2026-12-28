// Brings something big into the world without a hitch: one picture sent to the graphics card per frame, then its shaders built in the background, then its parts shown one by one.
import * as THREE from 'three';
interface Act { group: THREE.Object3D; tex: THREE.Texture[]; kids: THREE.Object3D[]; seen: boolean[]; at: number; shown: number; ready: boolean[]; dead: boolean; done?: () => void }
const MAPS = ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'alphaMap', 'bumpMap', 'aoMap'] as const;
export class Stage {
  private acts: Act[] = []; private sent = new WeakSet<THREE.Texture>(); private drawn = new WeakSet<THREE.Texture>();
  /** `target`: where the world is drawn to; shaders differ between a picture and the screen. */
  constructor(private r: THREE.WebGLRenderer, private scene: THREE.Scene, private camera: THREE.Camera, private target: () => THREE.WebGLRenderTarget | null) {}
  /** Shaders for everything in `o` as it would be drawn in this scene. */
  compile(o: THREE.Object3D) { const r = this.r, t = r.getRenderTarget(); r.setRenderTarget(this.target()); const p = r.compileAsync(o, this.camera, this.scene).catch(() => o); r.setRenderTarget(t); return p; }
  /** The group must be in the scene already; its children stay hidden until they are ready. */
  enter(group: THREE.Object3D, done?: () => void) {
    const tex = new Set<THREE.Texture>(); group.traverse(x => { const m = (x as THREE.Mesh).material; if (m) for (const k of Array.isArray(m) ? m : [m]) for (const n of MAPS) { const t = (k as THREE.MeshStandardMaterial)[n]; if (t?.source && !this.sent.has(t)) tex.add(t); } });
    const kids = [...group.children], a: Act = { group, tex: [...tex], kids, seen: kids.map(k => k.visible), at: 0, shown: 0, ready: kids.map(() => false), dead: false, done }; for (const k of kids) k.visible = false; this.acts.push(a);
  }
  leave(group: THREE.Object3D) { const i = this.acts.findIndex(a => a.group === group); if (i >= 0) this.acts.splice(i, 1)[0].dead = true; }
  /** One small job. */
  tick() {
    const a = this.acts[0]; if (!a) return; const t = a.tex.pop(); if (t) { if (!this.sent.has(t)) { if (!this.drawn.has(t)) { this.drawn.add(t); void t.source.data; /* painted now, sent in the next frame */ a.tex.push(t); return; } this.sent.add(t); t.addEventListener('dispose', () => this.sent.delete(t)); this.r.initTexture(t); } return; }
    if (a.at < a.kids.length) { const i = a.at++; void this.compile(a.kids[i]).then(() => (a.ready[i] = true)); }
    if (a.ready[a.shown]) { a.kids[a.shown].visible = a.seen[a.shown]; if (++a.shown === a.kids.length) { this.acts.shift(); a.done?.(); } } else if (!a.kids.length) this.acts.shift();
  }
  get busy() { return this.acts.length > 0; }
  /** Everything at once, when nobody is looking. */
  finish() { for (const a of this.acts) a.kids.forEach((k, i) => { if (i >= a.shown) k.visible = a.seen[i]; }); this.acts = []; }
}
