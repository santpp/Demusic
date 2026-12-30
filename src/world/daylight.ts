// Daylight in and around tunnel mouths. Every lit surface looks up how much of it gets that far in, so a tunnel is dark seen from outside,
// the way out is bright seen from inside, and the train itself grows dark metre by metre as it goes in, at any speed.
import * as THREE from 'three';
import './gi'; // its light replaces ours in the stations, so it has to come later in the shader
import './air';
import type { Route } from './route';

const N = 320, CELL = 3, HALF = N * CELL / 2, DEPTH = 20, FAR = 300;
/** Side of the picture, metres. */
export const SPAN = N * CELL;
/** What its second channel spans, metres. */
export const TALL = 42;
const px = new Uint8Array(N * N * 2), map = new THREE.DataTexture(px, N, N, THREE.RGFormat, THREE.UnsignedByteType); map.minFilter = map.magFilter = THREE.LinearFilter; map.needsUpdate = true;
/** x, z: corner of the picture; y: height its second channel counts from; w: in use. */ const at = new THREE.Vector4(0, 0, 0, 0);
/** What is left of the light when the whole scene is already darkened: ambient, reflections. */ const left = new THREE.Vector4(.15, 0, 0, 0);
for (const x of [map, at, left]) (x as unknown as { clone(): unknown }).clone = () => x;
for (const k of ['standard', 'physical', 'lambert', 'phong'] as const) Object.assign(THREE.ShaderLib[k].uniforms, { uDl: { value: map }, uDlAt: { value: at }, uDlLeft: { value: left } });
{
  const c = THREE.ShaderChunk; c.lights_pars_begin = `uniform sampler2D uDl;uniform vec4 uDlAt,uDlLeft;float dlF=1.;\n${c.lights_pars_begin}`;
  const dir = 'getDirectionalLightInfo( directionalLight, directLight );', sun = 'getSunLightInfo( sunLight, directLight );'; if (!c.lights_fragment_begin.includes(dir) || !c.fog_fragment.includes('float airF = smoothstep( fogNear, fogFar, vFogDepth );')) throw new Error('shader chunks changed');
  c.lights_fragment_begin = `if(uDlAt.w>0.){vec3 dlP=transpose(mat3(viewMatrix))*(-vViewPosition-viewMatrix[3].xyz);vec2 dlU=(dlP.xz-uDlAt.xy)/${(N * CELL).toFixed(1)};if(all(greaterThan(dlU,vec2(0.)))&&all(lessThan(dlU,vec2(1.)))){vec2 dlT=texture2D(uDl,dlU).rg;dlF=mix(dlT.r,1.,smoothstep(-.15,.15,dlP.y-uDlAt.z-dlT.g*${TALL.toFixed(1)}));}}\n${c.lights_fragment_begin.replace(dir, `${dir} directLight.color *= dlF * dlF * dlF;`).replace(sun, `${sun} directLight.color *= dlF * dlF * dlF;`)}`;
  c.lights_fragment_end = `#if defined(RE_IndirectDiffuse)
if(dlF<1.)irradiance=mix(vec3(.2,.165,.12)*(.75+.25*inverseTransformDirection(geometryNormal,viewMatrix).y),irradiance,dlF);
#endif
#if defined(USE_ENVMAP)&&defined(RE_IndirectSpecular)
radiance*=mix(uDlLeft.x,1.,dlF);
#endif
${c.lights_fragment_end}`;
  c.fog_fragment = c.fog_fragment.replace('float airF = smoothstep( fogNear, fogFar, vFogDepth );', 'float airF = smoothstep( fogNear, fogFar, vFogDepth );').replace(/gl_FragColor\.rgb = mix\( gl_FragColor\.rgb, airC, airF \);/, m => `\n#if ( defined( STANDARD ) || defined( LAMBERT ) )\nairF *= dlF;\n#endif\n${m}`); if (!c.fog_fragment.includes('airF *= dlF')) throw new Error('air shader changed');
}
const S = THREE.MathUtils.smoothstep;
export class Daylight {
  /** Tunnels, and long stretches under buildings: from, to, how dark they get. */ private runs: [number, number, number][] = []; private world = new THREE.Vector4(0, 0, 0, 0); private last = -1e9;
  /** 1 far inside a tunnel, when nothing outside can be seen. */ deep = 0;
  constructor(private r: Route, private shape: { yard(s: number): boolean; extent(s: number): readonly [number, number] }) {
    const f = r.d.flags; for (const [bit, k] of [[1, 1], [4, .5]] as const) { let a = -1; f.forEach(([s, v], i) => { const on = (v & bit) !== 0 && !(bit === 4 && v & 1); if (on && a < 0) a = s; if (a >= 0 && (!on || i === f.length - 1)) { const b = on ? r.length : s; if (k === 1 || b - a > 90) this.runs.push([a <= 0 ? -1e4 : a, on ? 1e5 : b, k]); a = -1; } }); }
    this.deep = this.inside(0) ? 1 : 0; at.w = 0; left.x = .15;
  }
  private inside(s: number) { return this.runs.some(([a, b, k]) => k === 1 && s > a + FAR && s < b - FAR); }
  /** 0 in the open .. 1 where no daylight comes. */
  dark(s: number) { for (const [a, b, k] of this.runs) if (s > a && s < b) { const d = Math.min(s - a, b - s); return k === 1 ? 1 - Math.exp(-d / DEPTH) * (1 - S(d, 60, 110)) : k * S(d, 0, 45); } return 0; }
  /** `s`: the train; `origin`: that of the scene; `show`: something in the open stands close by even deep inside. */
  update(s: number, origin: THREE.Vector3, dt: number, show: boolean) {
    this.deep += ((this.inside(s) && !show ? 1 : 0) - this.deep) * Math.min(1, dt * 3); left.x = .15 + .85 * this.deep;
    if (this.r.metro) return; if (Math.abs(s - this.last) > 90) { this.last = s; this.draw(s); }
    at.set(this.world.x - origin.x, this.world.y - origin.z, this.world.z - origin.y, this.world.w);
  }
  private draw(s0: number) {
    const R = this.r, c = R.at(s0), X = Math.round(c.x / CELL) * CELL - HALF, Z = Math.round(c.z / CELL) * CELL - HALF, Y = c.y - TALL * .42; let any = false;
    for (let i = 0; i < px.length; i += 2) { px[i] = 255; px[i + 1] = 0; }
    for (const [a, b] of this.runs) for (let s = Math.max(0, a, s0 - HALF * 1.4); s <= Math.min(R.length, b, s0 + HALF * 1.4); s += 1.5) {
      const f = R.frame(s); if (Math.abs(f.p.x - c.x) > HALF + 30 || Math.abs(f.p.z - c.z) > HALF + 30) continue; let [l, r] = this.shape.extent(s); l = Math.min(l, -2.75) - 2.5; r = Math.max(r, 2.75) + 2.5;
      for (const x of R.stations) for (const p of x.plats) if (s > p[0] - 4 && s < p[1] + 4) { l = Math.min(l, p[2] - 5); r = Math.max(r, p[3] + 5); }
      const v = Math.round(255 * (1 - this.dark(s))), h = Math.max(0, Math.min(255, Math.round((f.p.y + (this.shape.yard(s) ? 6.5 : 7.6) - Y) / TALL * 255))); for (let d = l; d <= r + 1; d += 1.5) { const i = Math.floor((f.p.x + f.r.x * d - X) / CELL), j = Math.floor((f.p.z + f.r.z * d - Z) / CELL); if (i < 0 || j < 0 || i >= N || j >= N) continue; const q = (j * N + i) * 2; if (px[q + 1] === 0 || v < px[q]) { px[q] = v; px[q + 1] = h; any = true; } }
    }
    this.world.set(X, Z, Y, any ? 1 : 0); map.needsUpdate = true;
  }
  dispose() { at.w = 0; left.x = .15; }
}
