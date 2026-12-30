// The picture and what must be read in it are drawn apart: the scene in as many pixels as the graphics settings allow, the screens, dials, buttons and signs over it in those of the display.
import * as THREE from 'three';

/** Marks what has to stay readable at every resolution. */
export const crisp = <T extends THREE.Object3D>(o: T): T => { o.userData.crisp = true; return o; };
/** The same for the cab, whatever the distance and the weather. */
export const near = <T extends THREE.Object3D>(o: T): T => { o.userData.near = true; return crisp(o); };
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';

export class Crisp {
  /** Holds the picture of the scene, already in display colours. */
  readonly target: THREE.WebGLRenderTarget; /** The marked parts, drawn from a scene of their own that shares them and the lights with the real one. */ private top = new THREE.Scene(); private marked: THREE.Object3D[] = []; private lights: THREE.Object3D[] = []; /** What can stand before a part of the cab: the rest of the cab. */ private solid = new Set<THREE.Object3D>(); private mask = new THREE.MeshBasicMaterial({ colorWrite: false }); private age = 1e9;
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); private flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private copy: THREE.ShaderMaterial; private depth: THREE.ShaderMaterial; private size = new THREE.Vector2(); private box = new THREE.Box3(); private p = new THREE.Vector3();
  constructor(private r: THREE.WebGLRenderer, samples: number, /** The scene's picture is tone mapped as a whole, screens too. */ private graded: boolean) {
    const t = (this.target = new THREE.WebGLRenderTarget(4, 4, { samples })); t.texture.colorSpace = THREE.SRGBColorSpace; t.texture.internalFormat = 'RGBA8'; (t as unknown as { isXRRenderTarget: boolean }).isXRRenderTarget = true; /* three then writes tone-mapped display colours, as on the canvas */ t.depthTexture = new THREE.DepthTexture(4, 4);
    this.copy = new THREE.ShaderMaterial({ vertexShader: VS, depthTest: false, depthWrite: false, uniforms: { t: { value: t.texture }, px: { value: new THREE.Vector2() }, k: { value: 0 } },
      fragmentShader: `varying vec2 v;uniform sampler2D t;uniform vec2 px;uniform float k;void main(){vec3 c=texture2D(t,v).rgb;if(k>0.){vec3 a=texture2D(t,v+vec2(px.x,0.)).rgb,b=texture2D(t,v-vec2(px.x,0.)).rgb,d=texture2D(t,v+vec2(0.,px.y)).rgb,e=texture2D(t,v-vec2(0.,px.y)).rgb;c=clamp(c+(c*4.-a-b-d-e)*k,min(c,min(min(a,b),min(d,e))),max(c,max(max(a,b),max(d,e))));}gl_FragColor=vec4(c,1.);}` });
    // the farthest of the depths round about, a little farther still: a slanted screen must not be hidden by its own coarse picture
    this.depth = new THREE.ShaderMaterial({ vertexShader: VS, colorWrite: false, depthFunc: THREE.AlwaysDepth, uniforms: { t: { value: t.depthTexture }, px: { value: new THREE.Vector2() } },
      fragmentShader: 'varying vec2 v;uniform highp sampler2D t;uniform vec2 px;void main(){float d=0.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)d=max(d,texture2D(t,v+vec2(i,j)*px).x);gl_FragDepth=min(1.,d+(1.-d)*.004);}' });
    this.quad.frustumCulled = false; this.top.matrixWorldAutoUpdate = false;
  }
  setSize(w: number, h: number) { if (this.target.width !== w || this.target.height !== h) this.target.setSize(w, h); }
  /** Samples per pixel at edges. */
  set samples(n: number) { if (this.target.samples !== n) { this.target.samples = n; this.target.dispose(); /* made again with the next picture */ } }
  private find(scene: THREE.Scene) {
    this.age = 0; this.marked.length = this.lights.length = 0; this.solid.clear(); const go = (o: THREE.Object3D, on: boolean) => { on ||= !!o.userData.crisp; if ((o as THREE.Light).isLight) this.lights.push(o); else if (on && (o as THREE.Mesh).isMesh) { this.marked.push(o); if (o.userData.near) o.parent?.traverse(x => { const m = x as THREE.Mesh, t = m.material as THREE.Material; if (m.isMesh && !x.userData.near && !Array.isArray(t) && t.visible && !t.transparent && t.colorWrite) this.solid.add(x); }); const m = (o as THREE.Mesh).material as THREE.Material; if (this.graded && !Array.isArray(m) && !m.toneMapped) { m.toneMapped = true; m.needsUpdate = true; } } for (const c of o.children) go(c, on); }; go(scene, false);
  }
  /** Visible, and still part of the scene: a station left behind takes its signs along at once. */
  private shown(o: THREE.Object3D, scene: THREE.Scene) { let p = o; for (; ; p = p.parent) { if (!p.visible) return false; if (!p.parent) return p === scene; } }
  /** Look for new parts at once. */
  fresh() { this.age = 1e9; }
  /** Puts the finished picture on the canvas. `depth`: where that of the scene is, when another pass made the picture. */
  present() { const r = this.r, u = this.copy.uniforms, s = r.getDrawingBufferSize(this.size), t = this.target; (u.px.value as THREE.Vector2).set(1 / t.width, 1 / t.height); u.k.value = t.width < s.x * .97 ? .2 : 0; this.quad.material = this.copy; r.setRenderTarget(null); r.render(this.quad, this.flat); }
  /** `reach`: how far from the eye signs are redrawn, in metres; those of the cab always are. */
  draw(scene: THREE.Scene, camera: THREE.PerspectiveCamera, from: THREE.WebGLRenderTarget, reach: number) {
    const r = this.r, full = r.getDrawingBufferSize(this.size); if (from.width >= full.x * .97) return; if (++this.age > 40) this.find(scene);
    const eye = this.p.setFromMatrixPosition(camera.matrixWorld).clone(), kids = this.top.children, cab: THREE.Object3D[] = [], lo = new THREE.Vector2(1, 1), hi = new THREE.Vector2(-1, -1); kids.length = 0;
    for (const o of this.marked) {
      if (!this.shown(o, scene)) continue; const m = o as THREE.Mesh, g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox!; if (b.isEmpty()) continue; this.box.copy(b).applyMatrix4(m.matrixWorld); if (!o.userData.near && this.box.distanceToPoint(eye) > reach) continue; let cut = false, x0 = 9, y0 = 9, x1 = -9, y1 = -9;
      for (let i = 0; i < 8; i++) { this.p.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(m.matrixWorld).applyMatrix4(camera.matrixWorldInverse); if (this.p.z > -.1) { cut = true; break; } this.p.applyMatrix4(camera.projectionMatrix); x0 = Math.min(x0, this.p.x); x1 = Math.max(x1, this.p.x); y0 = Math.min(y0, this.p.y); y1 = Math.max(y1, this.p.y); }
      if (cut || (m as THREE.InstancedMesh).isInstancedMesh) { x0 = y0 = -1; x1 = y1 = 1; } if (x0 > 1 || x1 < -1 || y0 > 1 || y1 < -1) continue; lo.set(Math.min(lo.x, x0), Math.min(lo.y, y0)); hi.set(Math.max(hi.x, x1), Math.max(hi.y, y1)); (o.userData.near ? cab : kids).push(o);
    }
    const signs = kids.length; if (!signs && !cab.length) return; for (const l of this.lights) kids.push(l);
    const T = this.top, auto = r.autoClear, sh = r.shadowMap.autoUpdate, own = scene.matrixWorldAutoUpdate, I = r.info.render, c = I.calls, n = I.triangles, w = innerWidth, h = innerHeight, x = Math.max(0, (lo.x * .5 + .5) * w - 2), y = Math.max(0, (lo.y * .5 + .5) * h - 2); r.autoClear = false; r.shadowMap.autoUpdate = false; T.environment = scene.environment; T.environmentIntensity = scene.environmentIntensity; T.environmentRotation = scene.environmentRotation; T.fog = scene.fog; void own;
    r.setRenderTarget(null); r.setScissorTest(true); r.setScissor(x, y, Math.min(w, (hi.x * .5 + .5) * w + 2) - x, Math.min(h, (hi.y * .5 + .5) * h + 2) - y); if (signs) { const u = this.depth.uniforms; u.t.value = from.depthTexture; (u.px.value as THREE.Vector2).set(1 / from.width, 1 / from.height); this.quad.material = this.depth; r.clearDepth(); r.render(this.quad, this.flat); r.render(T, camera); }
    // the cab has a depth of its own, in full resolution: its dials and screens must not hang on the coarse one
    if (cab.length) { r.clearDepth(); kids.length = 0; for (const o of this.solid) if (this.shown(o, scene)) kids.push(o); T.overrideMaterial = this.mask; r.render(T, camera); T.overrideMaterial = null; kids.length = 0; kids.push(...cab, ...this.lights); r.render(T, camera); }
    r.setScissorTest(false); kids.length = 0; r.autoClear = auto; r.shadowMap.autoUpdate = sh; I.calls = c; I.triangles = n;
  }
  dispose() { this.target.depthTexture?.dispose(); this.target.dispose(); this.copy.dispose(); this.depth.dispose(); this.mask.dispose(); this.quad.geometry.dispose(); }
}
