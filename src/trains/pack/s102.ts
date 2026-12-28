// Optional detailed S-102 for the high-speed traffic: the player's own converted copy of a train pack, read from data that is never committed.
// Without that data ave.ts draws a built-in body.
import { fine } from '../../world/texq';
import * as THREE from 'three';
import type { Quality } from '../../types';

interface MeshJ { n: number; p: number; nm: number; uv: number; f: number; i: number; ni: number }
interface CarJ { name: 'loco' | 'c1' | 'mid' | 'bar' | 'c12'; length: number; near: MeshJ; far: MeshJ }
export interface S102Pack { cars: CarJ[]; data: ArrayBuffer; at: number; atlas: THREE.Texture; q: Quality }

async function image(url: string) { const r = await fetch(url); if (!r.ok || !(r.headers.get('content-type') ?? 'image').startsWith('image')) throw new Error(url); return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); }
export async function loadS102Pack(q: Quality): Promise<S102Pack | null> {
  const base = `${import.meta.env.BASE_URL}private/s102/`;
  try {
    const r = await fetch(`${base}s102.bin`); if (!r.ok) return null; const data = await r.arrayBuffer(); const n = new DataView(data).getUint32(0, true); if (n > data.byteLength || n < 100) return null;
    const { cars } = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, n))) as { cars: CarJ[] }, [rgb, a] = await Promise.all([image(`${base}s102-rgb.webp`), image(`${base}s102-a.webp`)]);
    // colour and mask are stored apart: a canvas would lose the colour of see-through texels
    const k = fine(1, .5, .5), w = rgb.width * k, h = rgb.height * k, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true })!;
    g.drawImage(a, 0, 0, w, h); const m = g.getImageData(0, 0, w, h).data; g.drawImage(rgb, 0, 0, w, h); const o = g.getImageData(0, 0, w, h).data; for (let i = 3; i < o.length; i += 4) o[i] = m[i - 1]; rgb.close(); a.close(); c.width = c.height = 1;
    const atlas = new THREE.DataTexture(new Uint8Array(o.buffer), w, h); atlas.colorSpace = THREE.SRGBColorSpace; atlas.generateMipmaps = true; atlas.minFilter = THREE.LinearMipmapLinearFilter; atlas.magFilter = THREE.LinearFilter; atlas.anisotropy = q === 'high' ? 8 : 4; atlas.needsUpdate = true;
    return { cars, data, at: 4 + n, atlas, q };
  } catch { return null; }
}
function geometry(P: S102Pack, m: MeshJ, sets: THREE.InstancedBufferAttribute) {
  const g = new THREE.BufferGeometry(), o = P.at, pos = new Int16Array(P.data, o + m.p, m.n * 4), p = new Float32Array(m.n * 3); for (let i = 0; i < m.n; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = pos[i * 4 + k] / 2048;
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(P.data, o + m.nm, m.n * 4), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(P.data, o + m.uv, m.n * 2), 2, true)); g.setAttribute('aF', new THREE.BufferAttribute(new Uint8Array(P.data, o + m.f, m.n * 4), 4)); g.setAttribute('iS', sets); g.setIndex(new THREE.BufferAttribute(new Uint16Array(P.data, o + m.i, m.ni), 1)); return g;
}
/** aF.x: 1 window (its picture is the saloon), 2 head lamp, 3 tail lamp, 4 destination panel, 5 cab glass; aF.y: pantograph pose. Unlit lamps and the other pose are folded away. iS: lamps 1 white / -1 red, pose shown. */
function patch(mat: THREE.MeshStandardMaterial, night: { value: number }) {
  const before = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, r) => {
    before.call(mat, s, r); s.uniforms.uNight = night;
    s.vertexShader = `attribute vec4 aF; attribute vec2 iS; varying float vF;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvF = aF.x; if (aF.y > .5 && abs(aF.y - iS.y) > .5 || aF.x > 1.5 && aF.x < 2.5 && iS.x < .5 || aF.x > 2.5 && aF.x < 3.5 && iS.x > -.5) transformed = vec3(0., 2., 0.);');
    s.fragmentShader = `uniform float uNight; varying float vF;\n${s.fragmentShader}`.replace('#include <map_fragment>', `#include <map_fragment>
      vec3 pic = diffuseColor.rgb; bool pane = vF > .5 && vF < 1.5, glass = pane || vF > 4.5; if (glass) { diffuseColor = vec4(pane ? vec3(.009, .012, .014) + pic * .035 : vec3(.008, .012, .016), 1.); }
      bool head = vF > 1.5 && vF < 2.5, tail = vF > 2.5 && vF < 3.5;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = glass ? .045 : mix(.75, .27, smoothstep(.1, .5, max(pic.r, max(pic.g, pic.b))));')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if (pane) totalEmissiveRadiance += mix(pic, vec3(dot(pic, vec3(.33))), .3) * vec3(1., .9, .74) * (.05 + uNight * 1.5); if (head) totalEmissiveRadiance += pic * vec3(1., .96, .86) * 5.; if (tail) totalEmissiveRadiance += vec3(1., .04, .02) * pic.r * 3.5; if (vF > 3.5 && vF < 4.5) totalEmissiveRadiance += pic * vec3(1.6, 1.2, .3) * smoothstep(.12, .3, pic.r - pic.b);`);
  };
  mat.customProgramCacheKey = () => 's102-pack';
}
const ROW: CarJ['name'][] = ['loco', 'c1', 'mid', 'mid', 'mid', 'mid', 'bar', 'mid', 'mid', 'mid', 'mid', 'mid', 'c12', 'loco'];
/** Bogies of a power car, metres behind its nose, and how far its middle lies ahead of the point between them. */
const BO = [5.86, 16.89], AHEAD = (BO[0] + BO[1]) / 2 - 20.49 / 2;
interface Lot { near: THREE.InstancedMesh; far: THREE.InstancedMesh; a: THREE.InstancedBufferAttribute; b: THREE.InstancedBufferAttribute; i: number; j: number; len: number }
/** Same use as AveFleet: every S-102 in the scene shares two instanced meshes per kind of car, detailed close by. */
export class S102Fleet {
  readonly group = new THREE.Group(); readonly len: number; private lots = new Map<CarJ['name'], Lot>(); private mat: THREE.MeshStandardMaterial; private eye = new THREE.Vector3(1e6, 0, 0); private reach: number;
  constructor(private P: S102Pack, sets: number, dress: (m: THREE.MeshStandardMaterial) => void, night: { value: number }) {
    const m = this.mat = new THREE.MeshStandardMaterial({ map: P.atlas, alphaTest: .45, metalness: .05, envMapIntensity: 1.2 }); dress(m); patch(m, night); this.reach = P.q === 'high' ? 60 : P.q === 'low' ? 18 : 34;
    for (const c of P.cars) { const n = sets * ROW.filter(r => r === c.name).length, mk = (j: MeshJ) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2), i = new THREE.InstancedMesh(geometry(P, j, a), m, n); i.count = 0; i.frustumCulled = false; i.castShadow = i.receiveShadow = true; this.group.add(i); return [i, a] as const; }, [near, a] = mk(c.near), [far, b] = mk(c.far); this.lots.set(c.name, { near, far, a, b, i: 0, j: 0, len: c.length }); }
    this.len = ROW.reduce((s, r) => s + this.lots.get(r)!.len, 0); this.lots.get('loco')!.far.onBeforeRender = this.lots.get('loco')!.near.onBeforeRender = (_r, _s, cam) => { this.group.worldToLocal(this.eye.setFromMatrixPosition(cam.matrixWorld)); };
  }
  begin() { for (const l of this.lots.values()) l.i = l.j = 0; }
  /** p(d): point on the track d metres from the buffer stops; s: where the end nearest the buffers stands; lead: 1 when the far end leads, -1 when the near one does. */
  put(p: (d: number, o: THREE.Vector3) => THREE.Vector3, s: number, lead = 1) {
    let d = s; for (let k = 0; k < ROW.length; k++) {
      const l = this.lots.get(ROW[k])!, L = l.len, out = k > 1, loco = ROW[k] === 'loco'; if (l.i + l.j >= l.near.instanceMatrix.count) return;
      // the first power car and coach face the buffers, the others the open line
      const [u, v] = loco ? out ? [L - BO[1], L - BO[0]] : BO : [0, L], a = p(d + u, A), b = p(d + v, B); M.lookAt(out ? a : b, out ? b : a, UP); MID.addVectors(a, b).multiplyScalar(.5); if (loco) MID.addScaledVector(A.subVectors(b, a).normalize(), out ? AHEAD : -AHEAD); M.setPosition(MID);
      const w = loco ? out === lead > 0 ? 1 : -1 : 0, near = MID.distanceToSquared(this.eye) < this.reach ** 2, i = near ? l.i++ : l.j++; (near ? l.near : l.far).setMatrixAt(i, M); (near ? l.a : l.b).setXY(i, w, loco ? w > 0 ? 1 : 2 : 0); d += L;
    }
  }
  end() { for (const l of this.lots.values()) { l.near.count = l.i; l.far.count = l.j; l.near.instanceMatrix.needsUpdate = l.far.instanceMatrix.needsUpdate = l.a.needsUpdate = l.b.needsUpdate = true; } }
  dispose() { for (const l of this.lots.values()) for (const m of [l.near, l.far]) { m.geometry.dispose(); m.dispose(); } this.mat.dispose(); this.P.atlas.dispose(); }
}
const A = new THREE.Vector3(), B = new THREE.Vector3(), MID = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4();
