// Optional Metro 6000: the player's own converted copy of a train pack, read from data that is never committed.
// The pack's modelled cab is the driver's view; its photographed desk gets live displays, lamps and touch areas on top.
import { crisp, near } from '../../world/crisp';
import * as THREE from 'three';
import type { CabAction, CabState, CarModel, Quality, Side, TrainDef, TrainModel, TrainSystems } from '../../types';
import { m3400 } from '../metro/m3400';

interface MeshJ { n: number; p: number; nm: number; uv: number; f: number; i: number; ni: number }
interface ArmJ { name: string; mesh: MeshJ; p: number[][]; q: number[][] }
interface CarJ { name: string; length: number; main: MeshJ; glass: MeshJ; dest?: MeshJ; bogies: { mesh: MeshJ; y: number; z: number; axles: [number, number]; wy: number }[]; pantos: ArmJ[]; levers: { L?: MeshJ; R?: MeshJ }; at?: Record<string, number[]> }
export interface M6000Pack { cars: CarJ[]; data: ArrayBuffer; at: number; atlas: THREE.Texture; users: number; geo: Map<MeshJ, THREE.BufferGeometry> }

/** Mass, power and top speed are the sums and values of the pack's .eng files; see the notes beside each number. */
export const m6000: TrainDef = {
  id: 'm6000', name: 'Metro de Madrid serie 6000',
  // 38.67 + 29.8 + 39 t; 600 + 1200 kW; 110 km/h. Starting force 180 kN would give 1.67 m/s2: held to 1.1 for the passengers. Friction brakes 3 x 60 kN = 1.67 m/s2 in emergency.
  perf: { massKg: 107470, powerW: 1.8e6, maxSpeedKmh: 110, accel: 1.1, serviceBrake: 1.1, emergencyBrake: 1.67, jerk: .8 },
  build: q => m3400.build(q), // stand-in where the pack is absent
};

async function image(url: string) { const r = await fetch(url); if (!r.ok || !(r.headers.get('content-type') ?? 'image').startsWith('image')) throw new Error(url); return createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); }
export async function loadM6000Pack(q: Quality): Promise<M6000Pack | null> {
  const base = `${import.meta.env.BASE_URL}private/m6000/`;
  try {
    const r = await fetch(`${base}m6000.bin`); if (!r.ok) return null; const data = await r.arrayBuffer(), n = new DataView(data).getUint32(0, true); if (n > data.byteLength || n < 100) return null;
    const { cars } = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, n))) as { cars: CarJ[] }, [rgb, a] = await Promise.all([image(`${base}m6000-rgb.webp`), image(`${base}m6000-a.webp`)]);
    // always full size: the desk's labels are in this atlas
    const k = 1, w = rgb.width * k, h = rgb.height * k, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true })!;
    g.drawImage(a, 0, 0, w, h); const m = g.getImageData(0, 0, w, h).data; g.clearRect(0, 0, w, h); g.drawImage(rgb, 0, 0, w, h); const o = g.getImageData(0, 0, w, h).data; for (let i = 3; i < o.length; i += 4) o[i] = m[i - 1]; rgb.close(); a.close(); c.width = c.height = 1;
    const atlas = new THREE.DataTexture(new Uint8Array(o.buffer), w, h); atlas.colorSpace = THREE.SRGBColorSpace; atlas.generateMipmaps = true; atlas.minFilter = THREE.LinearMipmapLinearFilter; atlas.magFilter = THREE.LinearFilter; atlas.anisotropy = 8; atlas.needsUpdate = true;
    return { cars, data, at: 4 + n, atlas, users: 0, geo: new Map() };
  } catch { return null; }
}
function geometry(P: M6000Pack, m: MeshJ) {
  let g = P.geo.get(m); if (g) return g; g = new THREE.BufferGeometry(); const o = P.at, pos = new Int16Array(P.data, o + m.p, m.n * 4), p = new Float32Array(m.n * 3); for (let i = 0; i < m.n; i++) for (let k = 0; k < 3; k++) p[i * 3 + k] = pos[i * 4 + k] / 2048;
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(P.data, o + m.nm, m.n * 4), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(P.data, o + m.uv, m.n * 2), 2, true)); g.setAttribute('aF', new THREE.BufferAttribute(new Uint8Array(P.data, o + m.f, m.n * 4), 4)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(P.data, o + m.i, m.ni), 1));
  g.computeBoundingSphere(); g.boundingSphere!.radius += 1; P.geo.set(m, g); return g;
}
/** Per-vertex flags (light class, -, door, axle) move leaves and wheels and light lamps, so a car stays at a few draw calls. */
function patch(mat: THREE.MeshStandardMaterial, u: Record<string, THREE.IUniform>) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = `attribute vec4 aF; uniform vec2 uDoor; uniform float uWheel, uAx0, uAx1, uWy; varying float vL, vD, vS; varying vec3 vP;\n${s.vertexShader}`.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      vL = aF.x; vP = position; vS = .62 + .38 * normal.y; vD = abs(aF.z - 5.) < .1 ? uDoor.y : abs(aF.z - 6.) < .1 ? uDoor.x : 0.; float cw = cos(uWheel), sw = sin(uWheel); if (aF.w > .5) objectNormal.yz = mat2(cw, sw, -sw, cw) * objectNormal.yz;`).replace('#include <begin_vertex>', `#include <begin_vertex>
      if (aF.w > .5) { vec2 c = vec2(uWy, aF.w > 1.5 ? uAx1 : uAx0); transformed.yz = mat2(cw, sw, -sw, cw) * (transformed.yz - c) + c; }
      if (aF.z > .5 && aF.z < 4.5) { float sd = aF.z < 2.5 ? 1. : -1., o = sd > 0. ? uDoor.y : uDoor.x; transformed.x += sd * .017 * smoothstep(0., .12, o); transformed.z += (mod(aF.z, 2.) < .5 ? .864 : -.864) * smoothstep(.08, 1., o); }`);
    s.fragmentShader = `uniform float uSaloon, uHead, uTail, uCab, uCabGlass, uHall; varying float vL, vD, vS; varying vec3 vP;\n${s.fragmentShader}`.replace('#include <map_fragment>', `#include <map_fragment>
      float fl = floor(vL + .5); bool cabin = fl > 3.5, solid = mod(floor(fl * .5), 2.) > .5, inside = mod(fl, 2.) > .5; if (solid) diffuseColor.a = 1.;
      if (uCabGlass >= 0. && vP.z < -7.) diffuseColor.a *= uCabGlass;`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = inside || cabin ? .68 : mix(.62, .3, smoothstep(.25, .75, max(diffuseColor.r, diffuseColor.b)));')
      .replace('#include <emissivemap_fragment>', `if (cabin) totalEmissiveRadiance += diffuseColor.rgb * uCab; else if (inside) totalEmissiveRadiance += diffuseColor.rgb * uSaloon; else if (uCabGlass < 0.) totalEmissiveRadiance += diffuseColor.rgb * uHall * vS * mix(.3, 1., smoothstep(.45, 1.1, vP.y));
      if (abs(vP.z) > 8.55) { vec2 q = vec2(abs(vP.x) / (.745 - (abs(vP.z) - 8.2) * .0588), vP.y); // the converter's narrowing at the ends
        float w = 1. - smoothstep(.045, .075, length(q - vec2(.95, 1.24))), r = 1. - smoothstep(.045, .075, length(q - vec2(1.118, 1.24)));
        totalEmissiveRadiance += (vP.z < 0. ? vec3(1., .95, .84) * w * uHead : vec3(1., .04, .02) * r * uTail) * (.35 + diffuseColor.r); }
      totalEmissiveRadiance += vec3(1., .42, .05) * diffuseColor.rgb * vD * 3.;`);
  };
  mat.customProgramCacheKey = () => 'm6000-pack';
}

type Lit = (s: CabState, y: TrainSystems) => number;
const RED = 0xff2a1c, GREEN = 0x2dff7a, BLUE = 0x4a8cff, WHITE = 0xfff2d0, AMBER = 0xffb822;
interface Btn { at: string; act?: CabAction; w: number; h: number; c?: number; r?: number; on?: Lit; du?: number; dv?: number }
const blink = () => (performance.now() % 420 < 240 ? 1 : .08), open = (i: 0 | 1): Lit => s => (s.doors[i] > .02 ? 1 : 0), shut = (i: 0 | 1): Lit => s => (s.doors[i] > .02 ? 0 : .5);
/** Touch areas and lamps, by the place in the desk (px of the texture) where the real button is printed. */
const BUTTONS: Btn[] = [
  { at: 'selL', act: 'doorsL', w: 48, h: 72, c: RED, on: open(0) }, { at: 'closeL', act: 'doorsClose', w: 48, h: 72, c: GREEN, on: shut(0) }, { at: 'openL', act: 'doorsL', w: 48, h: 72, c: GREEN, on: open(0) },
  { at: 'horn', act: 'horn', w: 110, h: 72, c: RED, on: s => +s.horn },
  { at: 'selR', act: 'doorsR', w: 48, h: 72, c: RED, on: open(1) }, { at: 'closeR', act: 'doorsClose', w: 48, h: 72, c: GREEN, on: shut(1) }, { at: 'openR', act: 'doorsR', w: 48, h: 72, c: GREEN, on: open(1) },
  { at: 'wipers', act: 'wipers', w: 48, h: 74, c: WHITE, on: (_, y) => y.wipers / 2 }, { at: 'demist', act: 'climate', w: 48, h: 74, c: BLUE, on: (_, y) => +y.climate }, { at: 'lights', act: 'lights', w: 48, h: 74, c: BLUE, on: (_, y) => y.head / 2 }, { at: 'push', act: 'deskLight', w: 48, h: 74, c: BLUE, on: (_, y) => +y.deskLight },
  { at: 'swA', act: 'announceDoors', w: 48, h: 74 }, { at: 'swB', act: 'announce', w: 42, h: 74 }, { at: 'pa', act: 'announce', w: 48, h: 74, c: RED, on: () => 0 }, { at: 'annul', act: 'rearm', w: 48, h: 74, c: RED, on: (s, y) => (y.tripped || s.emergency ? blink() : 0) },
  { at: 'lampA', act: 'saloon', w: 90, h: 76, c: BLUE, on: (_, y) => y.saloon / 2 }, { at: 'mode', act: 'asfa', w: 100, h: 84 }, { at: 'cabLight', act: 'cabLight', w: 90, h: 76, c: AMBER, on: (_, y) => +y.cabLight },
  { at: 'ato1', act: 'cruise', w: 49, h: 72, c: GREEN, on: (_, y) => +(y.cruise !== null) }, { at: 'ato2', act: 'cruise', w: 49, h: 72, c: GREEN, on: (_, y) => +(y.cruise !== null) }, { at: 'byBrake', act: 'dynamic', w: 49, h: 72, c: RED, on: (_, y) => (y.dynamic ? 0 : 1) }, { at: 'byPower', act: 'breaker', w: 49, h: 72, c: GREEN, on: (_, y) => +y.breaker },
  { at: 'g10', act: 'asfaAck', w: 60, h: 66, du: 15, dv: -16 }, { at: 'g12', act: 'vigilance', w: 60, h: 66, du: 15, dv: -16 }, { at: 'g14', act: 'asfa', w: 60, h: 66, du: 15, dv: -16 }, { at: 'g16', act: 'rearm', w: 34, h: 66, dv: -16 },
  { at: 'g10', w: 0, h: 0, r: 12, c: WHITE, on: (_, y) => (y.asfaAlert ? blink() : 0) }, { at: 'g00', w: 0, h: 0, r: 12, c: RED, on: s => +(s.aspect === 'red') }, { at: 'g12', w: 0, h: 0, r: 12, c: AMBER, on: (_, y) => (y.vigilanceAlert ? blink() : y.vigilance ? .6 : 0) }, { at: 'g03', w: 0, h: 0, r: 12, c: GREEN, on: s => +(s.aspect === 'green') }, { at: 'g13', w: 0, h: 0, r: 12, c: GREEN, on: s => +s.doorsLocked }, { at: 'g14', w: 0, h: 0, r: 12, c: BLUE, on: (_, y) => +y.slipping }, { at: 'g15', w: 0, h: 0, r: 12, c: GREEN, on: (_, y) => +y.asfa }, { at: 'g16', w: 0, h: 0, r: 12, c: RED, on: (_, y) => (y.tripped ? blink() : 0) }, { at: 'g06', w: 0, h: 0, r: 12, c: RED, on: s => +s.emergency },
  { at: 'sR', act: 'emergency', w: 46, h: 46, c: RED, on: s => +s.emergency }, { at: 'sG', act: 'asfaAck', w: 48, h: 46, c: GREEN, on: (_, y) => (y.asfaAlert ? blink() : 0) }, { at: 'sand', act: 'sand', w: 46, h: 48, c: BLUE, on: (_, y) => +(y.sand || y.slipping) }, { at: 'sG2', act: 'dynamic', w: 48, h: 48, c: GREEN, on: (_, y) => +y.dynamic }, { at: 'sK', act: 'hornLow', w: 46, h: 60 }, { at: 'sG3', act: 'parking', w: 48, h: 60, c: GREEN, on: (_, y) => +y.parking },
  { at: 'keypad', act: 'announceDoors', w: 180, h: 90 }, { at: 'phone', act: 'announce', w: 70, h: 180 },
  { at: 'cbattery', act: 'battery', w: 36, h: 80, dv: 16, r: 11, c: GREEN, on: (_, y) => +y.battery }, { at: 'dbattery', w: 0, h: 0, r: 11, c: RED, on: (_, y) => +!y.battery },
  { at: 'cpanto', act: 'panto', w: 36, h: 80, dv: 16, r: 11, c: GREEN, on: (_, y) => (y.pantoUp > .98 ? 1 : y.panto ? blink() : 0) }, { at: 'dpanto', w: 0, h: 0, r: 11, c: RED, on: (_, y) => +(y.pantoUp < .02) },
  { at: 'ccomp', act: 'compressor', w: 36, h: 80, dv: 16, r: 11, c: GREEN, on: (_, y) => +y.compressor }, { at: 'dcomp', w: 0, h: 0, r: 11, c: RED, on: (_, y) => +!y.compressor },
  { at: 'cconv', act: 'breaker', w: 36, h: 80, dv: 16, r: 11, c: GREEN, on: (_, y) => +y.breaker }, { at: 'dconv', w: 0, h: 0, r: 11, c: RED, on: (_, y) => +!y.breaker },
  { at: 'ccomp2', act: 'compressor', w: 36, h: 80, dv: 16, r: 11, c: GREEN, on: (_, y) => +y.compressorRunning }, { at: 'dcomp2', w: 0, h: 0, r: 11, c: RED, on: (_, y) => +(y.mainRes < 5) },
  { at: 'csaloon', act: 'saloon', w: 36, h: 80, dv: 16, r: 11, c: GREEN, on: (_, y) => y.saloon / 2 }, { at: 'dsaloon', w: 0, h: 0, r: 11, c: RED, on: (_, y) => +!y.saloon },
  { at: 'cclimate', act: 'climate', w: 36, h: 80, dv: 16, r: 11, c: GREEN, on: (_, y) => +y.climate }, { at: 'dclimate', w: 0, h: 0, r: 11, c: RED, on: (_, y) => +!y.climate },
  { at: 'cmega', act: 'announce', w: 36, h: 80, dv: 16 }, { at: 'cpark', act: 'parking', w: 36, h: 80, dv: 16, r: 11, c: GREEN, on: (_, y) => +!y.parking }, { at: 'dpark', w: 0, h: 0, r: 11, c: RED, on: (_, y) => +y.parking },
  { at: 'tr1', act: 'tail', w: 80, h: 68 }, { at: 'tr2', act: 'deskLight', w: 80, h: 68 }, { at: 'tr3', act: 'asfa', w: 80, h: 68 }, { at: 'tr4', act: 'vigilance', w: 80, h: 68 },
  { at: 'tauto1', act: 'cruise', w: 48, h: 50, r: 11, c: GREEN, on: (_, y) => +(y.cruise !== null) }, { at: 'tmanual', act: 'vigilance', w: 40, h: 50 }, { at: 'tstop', act: 'emergency', w: 50, h: 50 }, { at: 'trun', w: 0, h: 0, r: 11, c: 0xff5ad0, on: (_, y) => +y.breaker }, { at: 'tsicas', act: 'emergency', w: 34, h: 46, r: 11, c: RED, on: s => +s.emergency }, { at: 'tcondena', act: 'rearm', w: 34, h: 50, r: 11, c: GREEN, on: (_, y) => +!y.tripped }, { at: 'ttimbre', act: 'pedal', w: 34, h: 60 },
];

/** Live parts of the desk. All positions come from the converter: a point on the panel and the step of one texture pixel. */
function buildCab(P: M6000Pack, J: CarJ, body: THREE.Material) {
  const group = new THREE.Group(), trash: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(x: T) => (trash.push(x), x), A = J.at!, mute = (o: THREE.Object3D) => { o.raycast = () => {}; return o; };
  const v = (a: number[], i: number) => new THREE.Vector3(a[i], a[i + 1], a[i + 2]);
  /** Frame on the panel: x to the right, y up the panel, z out of it. */
  const frame = (at: string, du = 0, dv = 0, lift = .002) => { const a = A[at], U = v(a, 3), W = v(a, 6), p = v(a, 0).addScaledVector(U, du).addScaledVector(W, dv), kx = U.length(), ky = W.length(), x = U.normalize(), y = W.normalize().negate(), z = x.clone().cross(y).normalize(); y.crossVectors(z, x); return { m: new THREE.Matrix4().makeBasis(x, y, z).setPosition(p.addScaledVector(z, lift)), kx, ky }; };
  const put = <T extends THREE.Object3D>(o: T, m: THREE.Matrix4) => { m.decompose(o.position, o.quaternion, o.scale); group.add(o); return o; };
  // --- touch areas
  const hm = keep(new THREE.MeshBasicMaterial()), hit = (a: CabAction, w: number, h: number, d: number, m: THREE.Matrix4) => { const b = new THREE.Mesh(keep(new THREE.BoxGeometry(w, h, d)), hm); b.visible = false; b.name = a; b.userData.action = a; return put(b, m); };
  for (const b of BUTTONS) if (b.act && A[b.at]) { const f = frame(b.at, b.du ?? 0, (b.dv ?? 0) + (b.w > 45 && b.h > 70 && b.h < 80 && b.at[0] !== 'c' ? 10 : 0), .006); hit(b.act, b.w * f.kx, b.h * f.ky, .012, f.m); }
  hit('pedal', .5, .2, .3, new THREE.Matrix4().setPosition(-.37, 1.32, -7.95)); // foot well, below the desk
  // --- lamps: one instanced, additive disc for every button that can light up
  const dot = document.createElement('canvas'); dot.width = dot.height = 64; { const c = dot.getContext('2d')!, g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.42, '#ddd'); g.addColorStop(.58, '#666'); g.addColorStop(.75, '#1c1c1c'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); } const dt = keep(new THREE.CanvasTexture(dot)); dt.colorSpace = THREE.SRGBColorSpace;
  const lamps = BUTTONS.filter(b => b.on && A[b.at]).map(b => ({ b, c: new THREE.Color(b.c), was: -1 })), lm = keep(new THREE.InstancedMesh(keep(new THREE.PlaneGeometry(1, 1)), keep(new THREE.MeshBasicMaterial({ map: dt, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })), lamps.length)); { const s = new THREE.Vector3(); lamps.forEach(({ b }, i) => { const f = frame(b.at, 0, 0, .003), r = (b.r ?? 21) * 2.7; lm.setMatrixAt(i, f.m.scale(s.set(r * f.kx, r * f.ky, 1))); lm.setColorAt(i, new THREE.Color(0)); }); } lm.frustumCulled = false; lm.renderOrder = 6; group.add(mute(lm));
  // --- displays: dial, screen, manometer and the train terminal on one canvas
  const W = 1024, H = 1048, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d', { willReadFrequently: true })!, tx = keep(new THREE.CanvasTexture(cv)); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const dm = keep(new THREE.MeshBasicMaterial({ map: tx, transparent: true, toneMapped: false }));
  const show = (at: string, w: number, h: number, r: [number, number, number, number], du = 0, dv = 0) => { const f = frame(at, du, dv, .0025), g = keep(new THREE.PlaneGeometry(w * f.kx, h * f.ky)), t = g.attributes.uv; for (let i = 0; i < 4; i++) t.setXY(i, (r[0] + t.getX(i) * (r[2] - r[0])) / W, 1 - (r[1] + (1 - t.getY(i)) * (r[3] - r[1])) / H); const m = near(new THREE.Mesh(g, dm)); m.renderOrder = 5; put(mute(m), f.m); };
  show('dial', 156, 156, [0, 0, 512, 512]); show('screen', 208, 164, [512, 0, 1024, 404]); show('mano', 76, 76, [512, 410, 740, 638]); if (A.term) show('term', 122, 95, [0, 644, 512, 1044]);
  // --- ceiling needles: volts, amperes and pull or brake
  const nm = keep(new THREE.MeshBasicMaterial({ color: 0x16161a })), needle = (at: string, l: number, du = 0, dv = 0) => { const f = frame(at, du, dv, .004), g = keep(new THREE.PlaneGeometry(1.3 * f.kx, l * f.ky)); g.translate(0, l * f.ky * .5, 0); const m = near(new THREE.Mesh(g, nm)), h = new THREE.Group(); h.add(mute(m)); put(h, f.m); return m; }, nV = needle('tgV', 40, 16, 18), nA = needle('tgA', 27), nF = needle('tgF', 27);
  // --- levers slide in their printed slots
  const lever = (m: MeshJ | undefined, a: string, act: CabAction) => { const o = new THREE.Group(), g = m && geometry(P, m); let set = (_: number) => {}; if (g) { g.computeBoundingBox(); const c = g.boundingBox!.getCenter(new THREE.Vector3()), y = A[a + 0][1], z0 = A[a + 2][2], z1 = A[a + 1][2], k = new THREE.Mesh(g, body); k.position.set(-c.x, -y, -c.z); o.add(mute(k)); set = t => { o.position.set(A[a + 0][0], y, z0 + (z1 - z0) * t); o.rotation.x = .22 - .44 * t; }; } group.add(o); const f = frame(a + 0, 0, 0, .06); hit(act, .13, .26, .12, f.m); return set; };
  const power = lever(J.levers.R, 'slotR', 'lever'), way = lever(J.levers.L, 'slotL', 'reverser');

  let lev = 0, wy = 1, tick = 1, bc = 0, mr = 8, last = ''; const T = Math.PI * 2, F = (w: string, px: number) => `${w} ${px}px Arial, sans-serif`, txt = (t: string, X: number, Y: number, f: string, c: string, a: CanvasTextAlign = 'left', mw?: number) => { x.font = f; x.fillStyle = c; x.textAlign = a; x.fillText(t, X, Y, mw); };
  const dial = (s: CabState, y: TrainSystems) => {
    const on = y.battery, C = 256, a = (k: number) => Math.PI * (.5 + .0889) + Math.min(1, Math.max(0, k / 120)) * Math.PI * 2 * .9111, ring = (r: number, w: number, c: string, p: number, q: number) => { if (q <= p) return; x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.arc(C, C, r, a(p), a(q)); x.stroke(); };
    x.clearRect(0, 0, 512, 512); x.fillStyle = '#17191a'; x.beginPath(); x.arc(C, C, 253, 0, T); x.fill(); x.fillStyle = '#4b4d51'; x.beginPath(); x.arc(C, C, 186, 0, T); x.fill();
    ring(230, 38, '#5e5712', 0, 120); ring(198, 26, '#14341f', 0, 120); if (on) { ring(230, 38, '#ffe21a', 0, s.speed); ring(198, 26, '#2ee06a', 0, Math.min(s.target, s.limit)); ring(198, 26, '#e02a20', s.limit, 120); }
    x.strokeStyle = '#f4f4f0'; for (let k = 0; k <= 120; k += 5) { const q = a(k), r = k % 10 ? 208 : 188; x.lineWidth = k % 10 ? 4 : 6; x.beginPath(); x.moveTo(C + Math.cos(q) * 247, C + Math.sin(q) * 247); x.lineTo(C + Math.cos(q) * r, C + Math.sin(q) * r); x.stroke(); }
    for (let k = 0; k <= 120; k += 10) { const q = a(k), r = k % 120 ? 158 : 152; txt(String(k), C + Math.cos(q) * r + (k === 0 ? -6 : k === 120 ? 10 : 0), C + Math.sin(q) * r, F('bold', 31), '#eceef0', 'center'); }
    x.fillStyle = '#000'; x.fillRect(C - 114, 172, 228, 134); if (on) txt(String(Math.round(s.speed)), C, 243, F('bold', 142), s.speed > s.limit + 4 ? '#ff4030' : '#f4ff2a', 'center', 220);
    txt('MODO', C, 338, F('bold', 30), '#f0f0f0', 'center'); if (on) txt(!y.asfa ? 'SIN ATP' : y.cruise !== null ? 'ATO' : 'ATP', C, 372, F('bold', 32), !y.asfa ? '#ff6a5a' : '#ff8ad8', 'center');
    if (on) { const q = a(s.speed); x.strokeStyle = '#ffffff'; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.moveTo(C + Math.cos(q) * 134, C + Math.sin(q) * 134); x.lineTo(C + Math.cos(q) * 228, C + Math.sin(q) * 228); x.stroke(); x.lineCap = 'butt'; }
  };
  const screen = (s: CabState, y: TrainSystems) => {
    const X = 512; x.fillStyle = y.battery ? '#0b1016' : '#040506'; x.fillRect(X, 0, 512, 404); if (!y.battery) return; const box = (a: number, b: number, w: number, h: number, c: string, f?: string) => { if (f) { x.fillStyle = f; x.fillRect(X + a, b, w, h); } x.strokeStyle = c; x.lineWidth = 2; x.strokeRect(X + a, b, w, h); };
    box(2, 2, 508, 400, '#aab4bc'); txt(s.nextStation, X + 12, 27, F('bold', 30), '#fff', 'left', 380); txt(s.clock, X + 500, 27, F('bold', 30), '#fff', 'right'); box(2, 2, 508, 48, '#aab4bc');
    const chip = (i: number, t: string, on: boolean, c: string) => { box(8 + i * 84, 56, 78, 34, '#7b868e', on ? c : '#161c22'); txt(t, X + 47 + i * 84, 74, F('bold', 20), on ? '#fff' : '#707a82', 'center', 72); }; chip(0, 'PANT', y.pantoUp > .98, '#17683a'); chip(1, 'CONV', y.breaker, '#17683a'); chip(2, 'COMP', y.compressorRunning, '#17683a'); chip(3, 'CLIMA', y.climate, '#17538a'); chip(4, 'P', y.parking, '#b3261c'); chip(5, 'HM', y.vigilance, '#8a6a12');
    // three cars, two leaves a side, seen from above with the front on the left
    const D = [s.doors[0], s.doors[1]]; for (let i = 0; i < 3; i++) { const cx = 28 + i * 154; x.strokeStyle = '#e8ecee'; x.lineWidth = 3; x.beginPath(); if (i === 0) { x.moveTo(X + cx + 150, 142); x.lineTo(X + cx + 26, 142); x.quadraticCurveTo(X + cx - 14, 176, X + cx + 26, 210); x.lineTo(X + cx + 150, 210); } else if (i === 2) { x.moveTo(X + cx, 142); x.lineTo(X + cx + 124, 142); x.quadraticCurveTo(X + cx + 164, 176, X + cx + 124, 210); x.lineTo(X + cx, 210); } else { x.moveTo(X + cx, 142); x.lineTo(X + cx + 150, 142); x.moveTo(X + cx, 210); x.lineTo(X + cx + 150, 210); } x.moveTo(X + cx + 150, 142); if (i < 2) x.lineTo(X + cx + 150, 210); x.stroke();
      for (let d = 0; d < 4; d++) for (const [k, yy] of [[1, 128], [0, 202]] as const) { x.fillStyle = D[k] > .02 ? '#ff3b2c' : '#2fc866'; x.fillRect(X + cx + 24 + d * 29, yy, 20, 22); } txt(['M', 'R', 'M'][i], X + cx + 75, 177, F('bold', 24), '#dfe5e8', 'center'); }
    txt('DCHA', X + 12, 112, F('bold', 18), '#9aa6ae'); txt('IZQ', X + 12, 238, F('bold', 18), '#9aa6ae');
    const [t, c] = y.tripped ? ['REARMAR FRENO', '#b3261c'] : s.emergency ? ['FRENO DE EMERGENCIA', '#b3261c'] : y.vigilanceAlert ? ['HOMBRE MUERTO', '#a86a00'] : y.asfaAlert ? ['RECONOCER ATP', '#a86a00'] : !s.doorsLocked ? ['PUERTAS ABIERTAS', '#b3261c'] : y.parking ? ['FRENO ESTACION. APLICADO', '#b3261c'] : y.slipping ? ['PATINAJE', '#a86a00'] : s.effort < -.03 ? ['FRENO APLICADO', '#17683a'] : ['PUERTAS CERRADAS', '#17683a']; box(90, 224, 412, 40, '#aab4bc', c); txt(t, X + 296, 245, F('bold', 25), '#fff', 'center', 400);
    txt('LÍMITE', X + 14, 288, F('bold', 19), '#9aa6ae'); txt(String(Math.round(s.limit)), X + 14, 326, F('bold', 46), '#fff'); txt('ATP', X + 120, 288, F('bold', 19), '#9aa6ae'); txt(y.asfa ? String(Math.round(s.target)) : '--', X + 120, 326, F('bold', 46), '#ffd34d'); txt('PARADA', X + 226, 288, F('bold', 19), '#9aa6ae'); txt(s.distance > 999 ? `${(s.distance / 1000).toFixed(1)} km` : `${Math.max(0, Math.round(s.distance))} m`, X + 226, 326, F('bold', 42), '#fff', 'left', 150);
    txt(s.effort < 0 ? 'FRENO' : 'TRACCIÓN', X + 384, 288, F('bold', 19), '#9aa6ae'); x.fillStyle = '#1c252c'; x.fillRect(X + 384, 308, 116, 34); x.fillStyle = s.effort < 0 ? '#ff9a2a' : '#2fc866'; x.fillRect(X + 384, 308, 116 * Math.min(1, Math.abs(s.effort)), 34);
    box(2, 354, 508, 48, '#aab4bc'); txt(`${s.line}  ${s.destination}`, X + 12, 379, F('bold', 25), '#cfd8dd', 'left', 370); txt(`${Math.round(s.lineVolts)} V`, X + 500, 379, F('bold', 25), '#cfd8dd', 'right');
  };
  const term = (s: CabState, y: TrainSystems) => {
    const Y = 644; x.fillStyle = y.battery ? '#c9d2ee' : '#050608'; x.fillRect(0, Y, 512, 400); if (!y.battery) return; x.fillStyle = '#1b2f6e'; x.fillRect(0, Y, 512, 62); txt('METRO DE MADRID', 14, Y + 18, F('bold', 22), '#fff'); txt(s.clock, 498, Y + 18, F('bold', 24), '#fff', 'right'); txt(`${s.line}   Dest. ${s.destination}`, 14, Y + 46, F('bold', 22), '#dfe6ff', 'left', 484);
    for (let i = 0; i < 3; i++) { x.fillStyle = '#8f9ab8'; x.fillRect(20 + i * 160, Y + 72, 150, 44); txt(['M-6036', 'R-6435', 'M-6035'][i], 95 + i * 160, Y + 95, F('bold', 24), '#101830', 'center'); for (const k of [0, 1] as const) if (s.doors[k] > .02) { x.fillStyle = '#e8261c'; x.fillRect(22 + i * 160, k ? Y + 72 : Y + 104, 146, 12); } }
    const rows: [string, string, boolean][] = [['Puertas', s.doorsLocked ? 'cerradas' : 'abiertas', !s.doorsLocked], ['Presión de freno', `${bc.toFixed(1)} bar`, false], ['Depósito principal', `${mr.toFixed(1)} bar`, y.mainRes < 5], ['Freno estacionamiento', y.parking ? 'aplicado' : 'libre', y.parking], ['Faros', ['apagados', 'cortos', 'largos'][y.head], y.head === 0], ['Alumbrado', ['apagado', 'medio', 'completo'][y.saloon], y.saloon === 0]];
    x.fillStyle = '#9fd3f0'; x.fillRect(8, Y + 124, 496, 212); rows.forEach(([a, b, hot], i) => { x.fillStyle = hot ? '#f3a83a' : i % 2 ? '#dfe5f7' : '#eef1fb'; x.fillRect(38, Y + 128 + i * 34, 462, 32); txt(a, 48, Y + 145 + i * 34, F('bold', 23), '#14204a'); txt(b, 490, Y + 145 + i * 34, F('bold', 23), '#14204a', 'right'); });
    x.fillStyle = '#f0cfae'; x.fillRect(8, Y + 342, 496, 50); txt(`Próxima: ${s.nextStation}`, 256, Y + 368, F('bold', 26), '#2a1a08', 'center', 480);
  };
  const mano = () => { const X = 626, Y = 524, a = (b: number) => Math.PI * (.75 + 1.5 * Math.min(1, Math.max(0, b / 12))); x.clearRect(512, 410, 228, 228); x.fillStyle = '#77796c'; x.beginPath(); x.arc(X, Y, 113, 0, T); x.fill(); x.fillStyle = '#0b0c0d'; x.beginPath(); x.arc(X, Y, 100, 0, T); x.fill(); x.strokeStyle = '#e8e8e2'; for (let i = 0; i <= 24; i++) { const q = a(i / 2), r = i % 2 ? 88 : 80; x.lineWidth = i % 2 ? 2 : 3.5; x.beginPath(); x.moveTo(X + Math.cos(q) * 96, Y + Math.sin(q) * 96); x.lineTo(X + Math.cos(q) * r, Y + Math.sin(q) * r); x.stroke(); if (i % 4 === 0) txt(String(i / 2), X + Math.cos(q) * 62, Y + Math.sin(q) * 62, F('bold', 24), '#f2f2ee', 'center'); } txt('Kg/cm2', X, Y + 72, F('bold', 17), '#c9c9c4', 'center'); for (const [b, c, w] of [[mr, '#e0261c', 6], [bc, '#ffffff', 6]] as const) { const q = a(b); x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(X - Math.cos(q) * 20, Y - Math.sin(q) * 20); x.lineTo(X + Math.cos(q) * 84, Y + Math.sin(q) * 84); x.stroke(); } x.fillStyle = '#cfcfca'; x.beginPath(); x.arc(X, Y, 10, 0, T); x.fill(); };
  const col = new THREE.Color(); x.textBaseline = 'middle';
  return {
    group,
    update(dt: number, s: CabState) {
      const y = s.sys, k = Math.min(1, dt * 8); bc += (s.brakeCyl - bc) * k; mr += (y.mainRes - mr) * k; lev += ((s.emergency ? -1 : s.lever) - lev) * Math.min(1, dt * 12); power(.5 + lev * .5); wy += (y.reverser - wy) * Math.min(1, dt * 10); way(.5 + wy * .5); if (!group.visible) return;
      nV.rotation.z = Math.PI / 2 * (1 - (y.battery ? 110 : 0) / 150); nA.rotation.z = -Math.max(-1, Math.min(1, s.effort * .55)) * 2.1; nF.rotation.z = -Math.max(-1, Math.min(1, s.effort * .8)) * 2.1;
      if ((tick += dt) < .1) return; tick = 0; let ch = false; lamps.forEach((l, i) => { const e = y.battery ? l.b.on!(s, y) : 0; if (e === l.was) return; l.was = e; lm.setColorAt(i, col.copy(l.c).multiplyScalar(e * .95)); ch = true; }); if (ch) lm.instanceColor!.needsUpdate = true;
      const key = [y.battery, s.speed.toFixed(1), s.limit, Math.round(s.target), Math.round(s.distance), s.clock, s.doors.map(d => d > .02), s.effort.toFixed(2), bc.toFixed(1), mr.toFixed(1), Math.round(s.lineVolts / 5), y.pantoUp > .98, y.breaker, y.compressorRunning, y.climate, y.parking, y.vigilance, y.asfa, y.cruise, y.tripped, s.emergency, y.vigilanceAlert, y.asfaAlert, y.slipping, y.head, y.saloon, s.nextStation, s.destination].join(); if (key === last) return; last = key; dial(s, y); screen(s, y); mano(); term(s, y); tx.needsUpdate = true;
    },
    dispose() { trash.forEach(t => t.dispose()); },
  };
}

export function m6000FromPack(P: M6000Pack, traffic = false): TrainModel {
  P.users++; const u = { uDoor: { value: new THREE.Vector2() }, uWheel: { value: 0 }, uSaloon: { value: .4 }, uHead: { value: 6 }, uTail: { value: 4 }, uAx0: { value: 0 }, uAx1: { value: 0 }, uWy: { value: 0 }, uCab: { value: .5 }, uCabGlass: { value: -1 }, uHall: { value: .05 } }, mats: THREE.Material[] = [], keep = <T extends THREE.Material>(m: T) => (mats.push(m), m);
  const make = (own?: object) => { const m = keep(new THREE.MeshStandardMaterial({ map: P.atlas, alphaTest: .45, metalness: .04 })); patch(m, { ...u, ...own }); return m; }, body = make(), glassOf = (own?: object) => { const g = keep(new THREE.MeshStandardMaterial({ color: 0x0c1418, transparent: true, opacity: .4, roughness: .05, metalness: .1, envMapIntensity: 1.5, depthWrite: false })); patch(g, { ...u, ...own }); return g; }, view = { value: -1 }, glass = glassOf(), front = glassOf({ uCabGlass: view });
  const board = document.createElement('canvas'); board.width = 640; board.height = 80; const bt = new THREE.CanvasTexture(board); bt.colorSpace = THREE.SRGBColorSpace; bt.flipY = false; const bm = keep(new THREE.MeshBasicMaterial({ map: bt }));
  const arms: { m: THREE.Mesh; j: ArmJ }[] = [], wipe: { m: THREE.Mesh; j: ArmJ }[] = [], cars: CarModel[] = P.cars.map((j, i) => {
    const group = new THREE.Group(); group.name = `car${i}`; const add = (m: MeshJ, mat: THREE.Material, order = 0, to: THREE.Object3D = group) => { const x = new THREE.Mesh(geometry(P, m), mat); x.renderOrder = order; x.receiveShadow = !order; x.castShadow = m === j.main; to.add(x); return x; };
    add(j.main, body); add(j.glass, i ? glass : front, 3); if (j.dest) crisp(add(j.dest, bm)); if (!traffic && i === 0) { /* levers belong to the live cab */ } else for (const l of [j.levers.L, j.levers.R]) if (l) add(l, body);
    const bogies = j.bogies.map(b => { const w = new THREE.Group(); w.position.set(0, b.y, b.z); add(b.mesh, make({ uAx0: { value: b.axles.find(a => a > 0) }, uAx1: { value: b.axles.find(a => a < 0) }, uWy: { value: b.wy } }), 0, w); group.add(w); return { group: w, z: b.z }; });
    // The pack's pantograph is for a higher wire: flattened so that it touches this one, 4.05 m up.
    const lift = new THREE.Group(), pane = new THREE.Group(); lift.scale.y = .4; lift.position.y = 3.75 * .6; pane.scale.x = .72; group.add(lift, pane); for (const p of j.pantos) { const w = p.name.startsWith('Wiper'), m = add(p.mesh, body, 0, w ? pane : lift); m.position.fromArray(p.p[0]); (w ? wipe : arms).push({ m, j: p }); }
    const z = j.bogies.map(b => b.z).sort((a, b) => a - b); return { group, length: j.length, pivots: [z[0], z[1]], bogies };
  });
  const A = new THREE.Quaternion(), B = new THREE.Quaternion(), E = new THREE.Vector3(), pan = (k: number) => { for (const { m, j } of arms) { const n = j.p.length - 1, q = j.q.length - 1; m.position.fromArray(j.p[0]).lerp(E.fromArray(j.p[n]), k); m.quaternion.copy(A.fromArray(j.q[0])).slerp(B.fromArray(j.q[q]), k); } }; pan(1);
  const sweep = (t: number) => { const { m, j } = wipe[0], n = (j.q.length - 1) / 2, f = t * n, i = Math.min(n - 1, Math.floor(f)); m.quaternion.copy(A.fromArray(j.q[i])).slerp(B.fromArray(j.q[i + 1]), f - i); };
  const cab = traffic ? null : buildCab(P, P.cars[0], body), none = new THREE.Group(); cars[0].group.add(cab?.group ?? none); let shown = '', interior = 1, wt = 0, hall = .3, out = 999;
  const D = P.cars[0].at?.dial ?? [-.24, 2.28, -8.2];
  return {
    cars, length: cars.reduce((a, c) => a + c.length, 0), eye: new THREE.Vector3(D[0] - .08, 2.58, -7.05), passengerView: { car: 1, pos: new THREE.Vector3(.3, 2.62, 5.3) }, cab: cab?.group ?? none,
    setView(c) { view.value = c ? .12 : -1; },
    setDoors(side: Side, o: number) { if (side < 0) u.uDoor.value.x = o; else u.uDoor.value.y = o; },
    setLights(o) { u.uHead.value = o.head ? 6 : 0; u.uTail.value = o.tail ? 4 : 0; interior = o.interior; u.uSaloon.value = interior * .42; bm.color.setScalar(o.interior || o.head ? 1.5 : .05); },
    setDestination(line, text) { const k = `${line}|${text}`; if (k === shown) return; shown = k; const c = board.getContext('2d')!; c.fillStyle = '#0a0908'; c.fillRect(0, 0, 640, 80); c.font = 'bold 58px "Arial Narrow", Arial, sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillStyle = '#ffe81a'; c.fillText(line.replace(/\D/g, '') || line, 70, 43, 80); c.fillStyle = '#ff3a1c'; c.fillText(text.toUpperCase(), 205, 43, 420); /* clear of the windscreen post */ c.fillStyle = '#0a0908'; for (let x = 0; x < 640; x += 5) c.fillRect(x, 0, 1.2, 80); for (let y = 0; y < 80; y += 5) c.fillRect(0, y, 640, 1.2); bt.needsUpdate = true; },
    setPantograph: pan,
    update(dt: number, s: CabState) {
      const y = s.sys, on = y?.battery ?? true; u.uWheel.value = (u.uWheel.value - s.speed / 3.6 / .43 * dt * ((y?.reverser ?? 1) < 0 ? -1 : 1)) % (Math.PI * 2); u.uSaloon.value = on ? interior * (.34 + .14 * s.night) : 0; u.uCab.value = traffic ? .08 : s.cabLight ? 1.3 : .66 - .42 * s.night + (on && y?.deskLight ? .2 : 0);
      // light of the station hall on the body, coming and going with the platforms
      if (s.speed < .5 && s.distance < 6) out = 0; else out += s.speed / 3.6 * dt; hall += ((s.night > .5 && (s.distance < 62 || out < 56) ? .5 : .04) - hall) * Math.min(1, dt * Math.max(.6, s.speed / 14)); u.uHall.value = hall;
      if (!traffic && wipe[0]) { wt = s.wipers ? wt + dt * (y.wipers > 1 ? 4.4 : 2.6) : wt % (Math.PI * 2) > .15 ? wt + dt * 2.6 : 0; sweep(.5 - .5 * Math.cos(wt)); } cab?.update(dt, s);
    },
    dispose() { cab?.dispose(); mats.forEach(m => m.dispose()); bt.dispose(); for (const c of cars) c.group.removeFromParent(); if (!--P.users) { P.geo.forEach(g => g.dispose()); P.geo.clear(); P.atlas.dispose(); } },
  };
}
