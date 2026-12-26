// Door mirrors: folded against the cab side while running, swung out on the platform side while the doors are open.
import * as THREE from 'three';
import type { Quality, TrainId, TrainModel } from '../types';

/** Hinge on the cab side (metres from the middle of the first car), size of the head, and how far the arm holds it off the body. */
const AT: Partial<Record<TrainId, { x: number; y: number; z: number; w: number; h: number; arm: number }>> = {
  civia465: { x: 1.4, y: 2.62, z: -8.42, w: .24, h: .46, arm: .2 }, s446: { x: 1.4, y: 2.62, z: -11.42, w: .22, h: .44, arm: .2 },
};
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Mirrors {
  /** 0 folded .. 1 out, left and right. */ readonly open = [0, 0]; private arms: THREE.Group[] = []; private hold = [0, 0]; private rt: THREE.WebGLRenderTarget; private cam: THREE.PerspectiveCamera; private own: { dispose(): void }[] = []; private n = 0; private glass: THREE.MeshBasicMaterial[] = []; private shown = -1;
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); private flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private scene = new THREE.Scene(); private mat: THREE.ShaderMaterial; private every: number;
  static make(model: TrainModel, id: TrainId, q: Quality) { return AT[id] ? new Mirrors(model, AT[id]!, q) : null; }
  private constructor(private model: TrainModel, private a: { x: number; y: number; z: number; w: number; h: number; arm: number }, q: Quality) {
    const s = q === 'low' ? 1 : q === 'medium' ? 1.5 : 2; this.every = q === 'low' ? 9 : 5; this.rt = new THREE.WebGLRenderTarget(192 * s, 256 * s, { type: THREE.HalfFloatType, samples: q === 'low' ? 0 : 4 }); this.cam = new THREE.PerspectiveCamera(30, .75, .3, 900);
    const shell = new THREE.MeshStandardMaterial({ color: 0x17191c, roughness: .45 }), rod = new THREE.MeshStandardMaterial({ color: 0x2c2f33, roughness: .5, metalness: .4 }); this.own.push(shell, rod, this.rt);
    const head = rounded(a.w + .05, a.h + .05, .05, .075, .03), face = new THREE.PlaneGeometry(a.w, a.h), bar = new THREE.CylinderGeometry(.013, .013, a.arm + .04, 10).rotateZ(Math.PI / 2), hinge = new THREE.CylinderGeometry(.024, .024, a.h * .86, 12); { const u = face.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, 1 - u.getX(i)); } this.own.push(head, face, bar, hinge);
    for (const d of [-1, 1]) {
      const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0x5f6b74 }); this.glass.push(m); this.own.push(m); g.position.set(d * a.x, a.y, a.z); const add = (o: THREE.BufferGeometry, k: THREE.Material, x: number, y: number, z: number) => { const e = new THREE.Mesh(o, k); e.position.set(d * x, y, z); g.add(e); return e; };
      add(hinge, rod, .03, 0, 0); for (const y of [-.15, .15]) add(bar, rod, a.arm / 2 + .02, y, 0); const c = a.arm + a.w / 2; add(head, shell, c, 0, 0); add(face, m, c, 0, .041); g.traverse(o => { o.castShadow = true; }); this.arms.push(g); model.cars[0].group.add(g);
    }
    this.mat = new THREE.ShaderMaterial({ vertexShader: VS, transparent: true, depthTest: false, depthWrite: false, uniforms: { t: { value: this.rt.texture }, k: { value: 1 }, px: { value: new THREE.Vector2(120, 160) } }, fragmentShader: `varying vec2 v;uniform sampler2D t;uniform float k;uniform vec2 px;
      void main(){vec2 p=v*px,h=px*.5,q=abs(p-h)-h+14.;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-14.;float a=clamp(.5-d,0.,1.),in_=clamp(-3.5-d,0.,1.);
      gl_FragColor=vec4(mix(vec3(.004),min(texture2D(t,vec2(1.-v.x,v.y)).rgb,vec3(8.)),in_),a*k);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }); this.quad.material = this.mat; this.quad.frustumCulled = false; this.scene.add(this.quad); this.own.push(this.mat, this.quad.geometry); this.pose();
  }
  private pose() { this.arms.forEach((g, i) => { const d = i ? 1 : -1, k = this.open[i], e = k * k * (3 - 2 * k); /* folded it lies back along the body, glass inwards */ g.rotation.y = -d * (1 - e) * 1.5 - d * e * .3; g.position.x = d * (this.a.x + .03 * (1 - e)); }); }
  /** doors: opening of the left and right leaves; v: speed. The mirror stays out until the train pulls away. */
  update(dt: number, doors: readonly number[], v: number) { let ch = false; for (const i of [0, 1]) { if (doors[i] > 0) this.hold[i] = 1; else if (v > 1.6) this.hold[i] = 0; const n = THREE.MathUtils.clamp(this.open[i] + (this.hold[i] ? 1 : -1) * dt / 1.3, 0, 1); if (n !== this.open[i]) { this.open[i] = n; ch = true; } } if (ch) this.pose(); }
  get side() { return this.open[1] > .5 ? 1 : this.open[0] > .5 ? 0 : -1; }
  /** Refresh the picture in the glass every few frames. */
  reflect(r: THREE.WebGLRenderer, scene: THREE.Scene) {
    const i = this.side; if (i < 0) { if (this.shown >= 0) { this.shown = -1; for (const m of this.glass) { m.map = null; m.color.setHex(0x5f6b74); m.needsUpdate = true; } } return; }
    if (this.shown === i && this.n++ % this.every) return; const d = i ? 1 : -1, g = this.model.cars[0].group, a = this.a; g.updateWorldMatrix(true, false); const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(g.matrixWorld);
    this.cam.position.copy(at(d * (a.x + a.arm + .22), a.y + .1, a.z + .35)); this.cam.up.set(0, 1, 0); this.cam.lookAt(at(d * (a.x + .62), a.y - 1.25, a.z + 22)); this.cam.updateMatrixWorld();
    const cab = this.model.cab.visible, sh = r.shadowMap.autoUpdate, to = r.getRenderTarget(); this.model.cab.visible = false; this.model.setView?.(false); for (const x of this.arms) x.visible = false; r.shadowMap.autoUpdate = false;
    r.setRenderTarget(this.rt); r.clear(); r.render(scene, this.cam); r.setRenderTarget(to); r.shadowMap.autoUpdate = sh; for (const x of this.arms) x.visible = true; this.model.cab.visible = cab; this.model.setView?.(cab);
    if (this.shown !== i) { this.shown = i; this.glass.forEach((m, j) => { m.map = j === i ? this.rt.texture : null; m.color.setHex(j === i ? 0xffffff : 0x5f6b74); m.needsUpdate = true; }); }
  }
  /** The same picture as a small glass at the edge of the driver's view; css pixels. `room`: outer edge, top and bottom of the free space on that side. */
  overlay(r: THREE.WebGLRenderer, w: number, h: number, room: (right: boolean) => [number, number, number] | null) {
    const i = this.shown, f = i < 0 ? null : room(i === 1); if (!f) return; const H = Math.min(150, f[2] - f[1] - 16), W = H * .75, k = THREE.MathUtils.smoothstep(this.open[i], .5, 1), x = i ? f[0] - W + (1 - k) * 20 : f[0] - (1 - k) * 20, top = f[1] + 8, auto = r.autoClear, dpr = r.getPixelRatio(); (this.mat.uniforms.px.value as THREE.Vector2).set(W * dpr, H * dpr); this.mat.uniforms.k.value = k;
    const I = r.info.render, c = I.calls, n = I.triangles; r.autoClear = false; r.setViewport(x, h - top - H, W, H); r.render(this.scene, this.flat); r.setViewport(0, 0, w, h); r.autoClear = auto; I.calls = c; I.triangles = n;
  }
  dispose() { for (const o of this.own) o.dispose(); for (const g of this.arms) g.removeFromParent(); }
}
/** Box with rounded upright outline and a small bevel, centred. */
function rounded(w: number, h: number, r: number, d: number, b: number) {
  const x = w / 2 - b, y = h / 2 - b, s = new THREE.Shape(); s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
  return new THREE.ExtrudeGeometry(s, { depth: d - b, bevelThickness: b / 2, bevelSize: b, bevelSegments: 3, curveSegments: 6 }).translate(0, 0, -(d - b) / 2);
}
