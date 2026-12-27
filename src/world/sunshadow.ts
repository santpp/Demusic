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
class Rings extends SunLightShadow {
  /** `ends`: view distance at which each ring stops. `lift`: how far towards the sun something can stand and still cast. */
  constructor(private ends: number[], size: number, private lift = 260) {
    super(); const s = this as unknown as Inner; this.mapSize.set(size, size); s._viewportCount = N; s._frameExtents.set(N, 1); while (s._cameras.length < N) { s._cameras.push(new THREE.OrthographicCamera()); s._matrices.push(new THREE.Matrix4()); s._frustums.push(new THREE.Frustum()); s._cascadeData.push(new THREE.Vector4()); } while (s._viewports.length < N) s._viewports.push(new THREE.Vector4());
  }
  override updateMatrices(light: THREE.Light, view?: THREE.Camera) {
    const cam = view as THREE.PerspectiveCamera | undefined; if (!cam?.isPerspectiveCamera) return; const s = this as unknown as Inner, n = this.mapSize.x, inset = (Math.ceil(this.radius) + 1) / n, res = n * (1 - 2 * inset), ty = Math.tan(cam.fov * Math.PI / 360) / cam.zoom, tx = ty * cam.aspect;
    D.setFromMatrixPosition(light.matrixWorld).negate().normalize(); U.set(0, 1, 0); if (Math.abs(D.y) > .99) U.set(0, 0, 1); R.lookAt(O, D, U); RI.copy(R).transpose();
    let from = cam.near; for (let i = 0; i < N; i++) {
      const to = this.ends[i], begin = i ? s._cascadeData[i - 1].z : from; s._cascadeData[i].set(i ? begin : -1e10, to, to - .12 * (to - from), 0); from = to;
      // smallest ball round this slice of the view, so its size never changes as the camera turns
      const k = tx * tx + ty * ty, mid = Math.min(to, (begin + to) / 2 * (1 + k)), rad = Math.max(Math.hypot(to - mid, to * Math.sqrt(k)), Math.hypot(mid - begin, begin * Math.sqrt(k))) / (1 - 1 / res), px = 2 * rad / res;
      C.set(0, 0, -mid).applyMatrix4(cam.matrixWorld).applyMatrix4(RI); C.x = Math.round(C.x / px) * px; C.y = Math.round(C.y / px) * px; C.z += rad + this.lift; C.applyMatrix4(R);
      const c = s._cameras[i]; c.position.copy(C); c.quaternion.setFromRotationMatrix(R); c.left = c.bottom = -rad; c.right = c.top = rad; c.near = .5; c.far = 2 * rad + this.lift + 40; c.updateProjectionMatrix(); c.updateMatrixWorld(); s._viewports[i].set(i + inset, inset, 1 - 2 * inset, 1 - 2 * inset); s._updateMatrix(c, s._matrices[i], s._frustums[i], s._viewports[i]);
    }
  }
}
export function sunlight(q: string) {
  const l = new SunLight(0xffffff, 3); if (q === 'low') return l; const sh = new Rings(q === 'high' ? [26, 120, 520] : [20, 80, 240], q === 'high' ? 2048 : 1024); l.shadow = sh; l.castShadow = true; sh.bias = -.00012; sh.normalBias = q === 'high' ? .045 : .07; sh.radius = 1.4; return l;
}
