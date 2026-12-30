// Sun shadows in three rings (cascaded shadow maps): crisp beside the train, softer over the station, and one more for the streets around.
// Built on the sun light that comes with three.js, which has two rings of fixed proportions.
import * as THREE from 'three';
import { SunLight } from 'three/examples/jsm/lights/SunLight.js';
import { SunLightShadow } from 'three/examples/jsm/lights/SunLightShadow.js';

const N = 3;
{ // three rings instead of two, and more room between a surface and its own shadow where the pixels are coarse
  const c = THREE.ShaderChunk, a = '#define SUN_LIGHT_CASCADES 2', b = 'sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition', S = c.shadowmap_pars_fragment; if (!S.includes(a) || !S.includes(b)) throw new Error('three.js sun shadows changed');
  c.shadowmap_pars_fragment = S.replace(a, `#define SUN_LIGHT_CASCADES ${N}`).replace(b, 'sunShadowMatrix[ cascadeOffset + i ] * vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias * ( i == 0 ? 1. : i == 1 ? 3.5 : 12. ), 1. )');
}
interface Inner { _cameras: THREE.OrthographicCamera[]; _matrices: THREE.Matrix4[]; _frustums: THREE.Frustum[]; _cascadeData: THREE.Vector4[]; _viewportCount: number; _viewports: THREE.Vector4[]; _frameExtents: THREE.Vector2; _updateMatrix(c: THREE.Camera, m: THREE.Matrix4, f: THREE.Frustum, v: THREE.Vector4): void }
const D = new THREE.Vector3(), U = new THREE.Vector3(), O = new THREE.Vector3(), C = new THREE.Vector3(), R = new THREE.Matrix4(), RI = new THREE.Matrix4();
/** Place of each ring in the picture: the first in the middle, so that it and any one other lie side by side. */
const SLOT = [1, 0, 2], GROW = [1, 1.07, 1.09];
/** Only the first ring is drawn every frame. The others are drawn a little larger than needed and kept for a few frames: the land does not move. */
export class Rings extends SunLightShadow {
  /** Something close by moves outside the first ring, as in the views from outside. */ wide = false; /** Draw the outer rings less often. */ slow = false; private due = [0, 1, 2]; private n = 0; private cam?: THREE.PerspectiveCamera; private sun?: THREE.Light; private at = [0, 1, 2].map(() => ({ c: new THREE.Vector3(1e9, 0, 0), d: new THREE.Vector3(), r: 0 }));
  /** `ends`: view distance at which each ring stops. `lift`: how far towards the sun something can stand and still cast. */
  constructor(private ends: number[], size: number, private lift = 260) {
    super(); const s = this as unknown as Inner; this.mapSize.set(size, size); s._viewportCount = N; s._frameExtents.set(N, 1); while (s._cameras.length < N) { s._cameras.push(new THREE.OrthographicCamera()); s._matrices.push(new THREE.Matrix4()); s._frustums.push(new THREE.Frustum()); s._cascadeData.push(new THREE.Vector4()); } while (s._viewports.length < N) s._viewports.push(new THREE.Vector4());
  }
  /** Smallest ball round ring `i` of the view, so its size never changes as the camera turns; the centre goes to C. */
  private ball(i: number, cam: THREE.PerspectiveCamera) {
    const ty = Math.tan(cam.fov * Math.PI / 360) / cam.zoom, tx = ty * cam.aspect, k = tx * tx + ty * ty, to = this.ends[i], begin = i ? this.ends[i - 1] - .12 * (this.ends[i - 1] - (i > 1 ? this.ends[i - 2] : cam.near)) : cam.near, mid = Math.min(to, (begin + to) / 2 * (1 + k));
    C.set(0, 0, -mid).applyMatrix4(cam.matrixWorld); return Math.max(Math.hypot(to - mid, to * Math.sqrt(k)), Math.hypot(mid - begin, begin * Math.sqrt(k)));
  }
  /** Tells drawing the shadows apart from other questions of the renderer. */ private drawing = false;
  attach(r: THREE.WebGLRenderer) { const m = r.shadowMap as unknown as { render(...a: unknown[]): void }, f = m.render; m.render = (...a) => { this.drawing = true; try { f.apply(m, a); } finally { this.drawing = false; } }; }
  /** Asked first when the shadows are drawn: settles which rings are due. */
  override getViewportCount() {
    if (!this.drawing) return N;
    const f = this.n++, cam = this.cam; this.due = [0]; if (this.sun) D.setFromMatrixPosition(this.sun.matrixWorld).negate().normalize();
    for (const i of [1, 2]) { const o = this.at[i]; if (!cam || !this.map || (i === 1 ? this.wide || f % (this.slow ? 5 : 3) === 0 : f % (this.slow ? 15 : 9) === 4) || D.dot(o.d) < .99999 || this.ball(i, cam) + C.distanceTo(o.c) > o.r) this.due.push(i); }
    return this.due.length;
  }
  override getCamera(f = 0) { return (this as unknown as Inner)._cameras[this.due[f]]; }
  override getFrustum(f = 0) { return (this as unknown as Inner)._frustums[this.due[f]]; }
  override getViewport(f: number) { return (this as unknown as Inner)._viewports[this.due[f]]; }
  override updateMatrices(light: THREE.Light, view?: THREE.Camera) {
    const cam = view as THREE.PerspectiveCamera | undefined; if (!cam?.isPerspectiveCamera) return; this.cam = cam; this.sun = light; const s = this as unknown as Inner, n = this.mapSize.x, inset = (Math.ceil(this.radius) + 1) / n, res = n * (1 - 2 * inset), E = this.ends;
    D.setFromMatrixPosition(light.matrixWorld).negate().normalize(); U.set(0, 1, 0); if (Math.abs(D.y) > .99) U.set(0, 0, 1); R.lookAt(O, D, U); RI.copy(R).transpose();
    for (let i = 0; i < N; i++) { const from = i ? E[i - 1] : cam.near; s._cascadeData[i].set(i ? s._cascadeData[i - 1].z : -1e10, E[i], E[i] - .12 * (E[i] - from), 0); }
    for (const i of this.due) {
      const r = this.ball(i, cam) * GROW[i], rad = r / (1 - 1 / res), px = 2 * rad / res, o = this.at[i]; o.c.copy(C); o.d.copy(D); o.r = r;
      C.applyMatrix4(RI); C.x = Math.round(C.x / px) * px; C.y = Math.round(C.y / px) * px; C.z += rad + this.lift; C.applyMatrix4(R);
      const c = s._cameras[i]; c.position.copy(C); c.quaternion.setFromRotationMatrix(R); c.left = c.bottom = -rad; c.right = c.top = rad; c.near = .5; c.far = 2 * rad + this.lift + 40; c.updateProjectionMatrix(); c.updateMatrixWorld(); s._viewports[i].set(SLOT[i] + inset, inset, 1 - 2 * inset, 1 - 2 * inset); s._updateMatrix(c, s._matrices[i], s._frustums[i], s._viewports[i]);
    }
    if (this.map) { const l = this.due.map(i => SLOT[i]), a = Math.min(...l), b = Math.max(...l) + 1; this.map.scissorTest = true; this.map.scissor.set(a * n, 0, (b - a) * n, n); } // wipe only what is drawn again
  }
}
export function sunlight(q: string) {
  const l = new SunLight(0xffffff, 3); if (q === 'low') return l; const sh = new Rings(q === 'high' ? [26, 120, 520] : [20, 80, 240], q === 'high' ? 2048 : 1024); l.shadow = sh; l.castShadow = true; sh.bias = -.00012; sh.normalBias = q === 'high' ? .045 : .07; sh.radius = 1.4; return l;
}
