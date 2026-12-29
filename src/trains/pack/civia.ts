// Optional detailed Civia: the player's own converted copy of a train pack, read from data that is never committed.
// Without that data the built-in model is used.
import { crisp } from '../../world/crisp';
import { fine } from '../../world/texq';
import * as THREE from 'three';
import type { CabState, Quality, Side, TrainModel } from '../../types';

interface MeshJ { n: number; p: number; nm: number; uv: number; f: number; i: number; ni: number }
interface CarJ { name: string; length: number; main: MeshJ; glass: MeshJ; dest: MeshJ; bogies: { mesh: MeshJ; y: number; z: number; axles: [number, number]; wy: number }[]; pantos: { name: string; mesh: MeshJ; p0: number[]; p1: number[]; q0: number[]; q1: number[] }[] }
export interface CiviaPack { cars: CarJ[]; data: ArrayBuffer; at: number; atlas: THREE.Texture; users: number; q: Quality; geo: Map<MeshJ, THREE.BufferGeometry> }

async function image(url: string) { const r = await fetch(url); if (!r.ok || !(r.headers.get('content-type') ?? 'image').startsWith('image')) throw new Error(url); return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); }
let live: CiviaPack | null = null;
/** A pack still in use is shared, so its atlas is on the graphics card once. */
export async function loadCiviaPack(q: Quality): Promise<CiviaPack | null> { return live?.users && live.q === q ? live : (live = await read(q)); }
async function read(q: Quality): Promise<CiviaPack | null> {
  const base = `${import.meta.env.BASE_URL}private/civia/`;
  try {
    const r = await fetch(`${base}civia.bin`); if (!r.ok) return null; const data = await r.arrayBuffer(); const n = new DataView(data).getUint32(0, true); if (n > data.byteLength || n < 100) return null;
    const { cars } = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, n))) as { cars: CarJ[] }, [rgb, a] = await Promise.all([image(`${base}civia-rgb.webp`), image(`${base}civia-a.webp`)]);
    // colour and mask are stored apart: a canvas would lose the colour of see-through texels
    const k = fine(1, .5, .5), w = rgb.width * k, h = rgb.height * k, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true })!;
    g.drawImage(a, 0, 0, w, h); const m = g.getImageData(0, 0, w, h).data; g.drawImage(rgb, 0, 0, w, h); const o = g.getImageData(0, 0, w, h).data; for (let i = 3; i < o.length; i += 4) o[i] = m[i - 1]; rgb.close(); a.close(); c.width = c.height = 1;
    const atlas = new THREE.DataTexture(new Uint8Array(o.buffer), w, h); atlas.colorSpace = THREE.SRGBColorSpace; atlas.generateMipmaps = true; atlas.minFilter = THREE.LinearMipmapLinearFilter; atlas.magFilter = THREE.LinearFilter; atlas.anisotropy = 8; atlas.needsUpdate = true;
    return { cars, data, at: 4 + n, atlas, users: 0, q, geo: new Map() };
  } catch { return null; }
}
export function geometry(P: CiviaPack, m: MeshJ) {
  let g = P.geo.get(m); if (g) return g; g = new THREE.BufferGeometry(); const o = P.at, pos = new Int16Array(P.data, o + m.p, m.n * 4), p = new Float32Array(m.n * 3); for (let i = 0; i < m.n; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = pos[i * 4 + k] / 2048;
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(P.data, o + m.nm, m.n * 4), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(P.data, o + m.uv, m.n * 2), 2, true)); g.setAttribute('aF', new THREE.BufferAttribute(new Uint8Array(P.data, o + m.f, m.n * 4), 4)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(P.data, o + m.i, m.ni), 1));
  g.computeBoundingSphere(); g.boundingSphere!.radius += 1; P.geo.set(m, g); return g;
}
/** Sliding leaves, folding steps, turning wheels and lamps are all driven by per-vertex flags, so a car stays at three draw calls. */
export function patch(mat: THREE.MeshStandardMaterial, u: Record<string, THREE.IUniform>, front: { value: number }) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, u, { uFront: front });
    s.vertexShader = `attribute vec4 aF; uniform vec2 uDoor; uniform float uWheel, uAx0, uAx1, uWy; varying vec2 vF;\n${s.vertexShader}`.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      vF = aF.xy; float ax = aF.w > 1.5 ? uAx1 : uAx0, cw = cos(uWheel), sw = sin(uWheel); if (aF.w > .5) objectNormal.yz = mat2(cw, sw, -sw, cw) * objectNormal.yz;`).replace('#include <begin_vertex>', `#include <begin_vertex>
      if (aF.w > .5) { vec2 c = vec2(uWy, ax); transformed.yz = mat2(cw, sw, -sw, cw) * (transformed.yz - c) + c; }
      if (aF.z > .5) { float sd = aF.z < 2.5 || abs(aF.z - 5.) < .1 || abs(aF.z - 7.) < .1 ? 1. : -1., o = sd > 0. ? uDoor.y : uDoor.x;
        if (aF.z < 4.5) { transformed.x += sd * .03 * smoothstep(0., .14, o); transformed.z += (mod(aF.z, 2.) < .5 ? .706 : -.706) * smoothstep(.1, 1., o); }
        else if (aF.z < 6.5) transformed.x += sd * .277 * smoothstep(0., .5, o);
        else { float t = -sd * 1.5 * smoothstep(0., .5, o); vec2 c = vec2(sd * 1.48, .93), d = transformed.xy - c; transformed.xy = c + vec2(d.x * cos(t) - d.y * sin(t), d.x * sin(t) + d.y * cos(t)); } }`);
    s.fragmentShader = `uniform float uSaloon, uHead, uTail, uFront; varying vec2 vF;\n${s.fragmentShader}`.replace('#include <map_fragment>', `#include <map_fragment>
      bool solid = vF.x > 1.5, inside = mod(floor(vF.x + .5), 2.) > .5; if (solid) diffuseColor.a = 1.;`).replace('#include <roughnessmap_fragment>', `float roughnessFactor = inside ? .62 : mix(.62, .27, smoothstep(.25, .75, max(diffuseColor.r, diffuseColor.g)));`)
      .replace('#include <emissivemap_fragment>', `if (inside) totalEmissiveRadiance += diffuseColor.rgb * uSaloon;
      float lit = dot(diffuseColor.rgb, vec3(.33)); if (vF.y > .5 && vF.y < 1.5) totalEmissiveRadiance += vec3(1., .93, .8) * smoothstep(.12, .6, lit) * uHead * uFront; else if (vF.y > 1.5) totalEmissiveRadiance += vec3(1., .05, .03) * smoothstep(.04, .3, diffuseColor.r) * uTail * (1. - uFront);`);
  };
  mat.customProgramCacheKey = () => 'civia-pack';
}
/** Replace the built-in body with the pack's, keeping the working cab for the driver's view. */
export function civiaFromPack(P: CiviaPack, base: TrainModel, traffic = false): TrainModel {
  P.users++; const u = { uDoor: { value: new THREE.Vector2() }, uWheel: { value: 0 }, uAx0: { value: 0 }, uAx1: { value: 0 }, uWy: { value: 0 }, uSaloon: { value: .4 }, uHead: { value: 5 }, uTail: { value: 3 } }, mats: THREE.Material[] = [], body = new Map<number, THREE.MeshStandardMaterial>(), ends: { at: number; u: { value: number } }[] = [];
  const matFor = (front: number, ax?: { axles: [number, number]; wy: number }) => { if (!ax && body.has(front)) return body.get(front)!; const m = new THREE.MeshStandardMaterial({ map: P.atlas, alphaTest: .45, metalness: .04 }), end = { value: front }; ends.push({ at: front, u: end }); patch(m, ax ? { ...u, uAx0: { value: ax.axles.find(a => a < 0) }, uAx1: { value: ax.axles.find(a => a > 0) }, uWy: { value: ax.wy } } : u, end); mats.push(m); if (!ax) body.set(front, m); return m; };
  const glass = new THREE.MeshStandardMaterial({ color: 0x0c1418, transparent: true, opacity: .42, roughness: .05, metalness: .1, envMapIntensity: 1.5, depthWrite: false }); patch(glass, u, { value: 0 }); mats.push(glass); glass.customProgramCacheKey = () => 'civia-pack-glass';
  const board = document.createElement('canvas'); board.width = 512; board.height = 80; const bt = new THREE.CanvasTexture(board); bt.colorSpace = THREE.SRGBColorSpace; bt.flipY = false; const bm = new THREE.MeshBasicMaterial({ map: bt }); mats.push(bm);
  const own = new THREE.Group(), packs: THREE.Group[] = [], arms: { m: THREE.Mesh; j: CarJ['pantos'][number] }[] = [];
  base.cars.forEach((c, i) => {
    const j = P.cars[i], old = [...c.group.children], g = new THREE.Group(); if (i === 0 && !traffic) { own.add(...old); own.visible = false; } else for (const o of old) { o.traverse(x => { if (x instanceof THREE.Mesh) x.geometry.dispose(); }); o.removeFromParent(); }
    const add = (m: MeshJ, mat: THREE.Material, order = 0) => { const x = new THREE.Mesh(geometry(P, m), mat); x.renderOrder = order; x.receiveShadow = !order; x.castShadow = m === j.main; g.add(x); return x; };
    add(j.main, matFor(i === 0 ? 1 : 0)); crisp(add(j.dest, bm)); add(j.glass, glass, 3); c.group.add(g); if (i === 0 && !traffic) c.group.add(own); packs.push(g); c.length = j.length; c.bogies = [];
    for (const b of j.bogies) { const w = new THREE.Group(); w.position.set(0, b.y, b.z); w.add(new THREE.Mesh(geometry(P, b.mesh), matFor(0, b))); g.add(w); c.bogies.push({ group: w, z: b.z }); }
    for (const p of j.pantos) { const m = new THREE.Mesh(geometry(P, p.mesh), matFor(0)); g.add(m); arms.push({ m, j: p }); }
    const h = j.length / 2; c.pivots = i === 0 ? [-5.85, h] : i === 4 ? [-h, 5.85] : [-h, h];
  });
  const A = new THREE.Quaternion(), B = new THREE.Quaternion(), pan = (k: number) => { for (const { m, j } of arms) { const t = /1/.test(j.name) ? 0 : k; m.position.fromArray(j.p0).lerp(new THREE.Vector3().fromArray(j.p1), t); m.quaternion.copy(A.fromArray(j.q0)).slerp(B.fromArray(j.q1), t); } }; pan(1);
  let shown = '', interior = 1, battery = true;
  return {
    ...base, length: base.cars.reduce((a, c) => a + c.length, 0), passengerView: { car: 1, pos: new THREE.Vector3(.55, 2.45, 1.22) },
    setView(cab) { if (traffic) return; own.visible = cab; packs[0].visible = !cab; },
    setDoors(side: Side, open: number) { base.setDoors(side, open); side < 0 ? u.uDoor.value.x = open : u.uDoor.value.y = open; },
    setRear(o) { base.setRear?.(o); for (const e of ends) e.u.value = 1 - e.at; u.uHead.value = 0; u.uTail.value = o.tail ? 3 : 0; interior = o.interior; u.uSaloon.value = interior * .4; bm.color.setScalar(interior ? 1.5 : .05); },
    setLights(o) { base.setLights(o); for (const e of ends) e.u.value = e.at; u.uHead.value = o.head ? 5 : 0; u.uTail.value = o.tail ? 3 : 0; interior = o.interior; u.uSaloon.value = interior * .4; bm.color.setScalar(interior ? 1.5 : .05); },
    setDestination(line, text) { base.setDestination(line, text); const k = `${line} ${text}`.toUpperCase(); if (k === shown) return; shown = k; const c = board.getContext('2d')!; c.fillStyle = '#08090a'; c.fillRect(0, 0, 512, 80); c.fillStyle = '#ff9a1f'; c.font = 'bold 46px "DejaVu Sans Mono", Menlo, monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(k, 256, 42, 470); c.fillStyle = '#08090a'; for (let x = 0; x < 512; x += 5) c.fillRect(x, 0, 1.2, 80); for (let y = 0; y < 80; y += 5) c.fillRect(0, y, 512, 1.2); bt.needsUpdate = true; },
    setPantograph(k) { base.setPantograph?.(k); pan(k); },
    update(dt: number, s: CabState) { base.update(dt, s); battery = s.sys?.battery ?? true; u.uWheel.value = (u.uWheel.value - s.speed / 3.6 / .48 * dt * ((s.sys?.reverser ?? 1) < 0 ? -1 : 1)) % (Math.PI * 2); u.uSaloon.value = battery ? interior * (.34 + .16 * s.night) : 0; },
    dispose() { base.dispose(); mats.forEach(m => m.dispose()); bt.dispose(); for (const g of packs) g.removeFromParent(); if (!--P.users) { P.geo.forEach(g => g.dispose()); P.geo.clear(); P.atlas.dispose(); } },
  };
}
