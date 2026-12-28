// Bounced light in and around the station the train is at: calculated away from the main thread, kept in a 3D picture, and read by every surface there, the train included.
import * as THREE from 'three';
import { Baker, NU, NV, NW, type Light, type Lit, type Site, type Soup } from './gi.bake';

const tex = () => { const t = new THREE.Data3DTexture(new Uint16Array(NU * NV * NW * 4), NU, NW, NV); t.type = THREE.HalfFloatType; t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
const A = tex(), B = tex(), M = new THREE.Matrix4(), P = new THREE.Vector4(0, 1, 1, 1);
{ // Every lit material gets the same four objects: three.js copies a shader's defaults with clone(), and these answer with themselves.
  for (const x of [A, B, M, P]) (x as unknown as { clone(): unknown }).clone = () => x;
  for (const k of ['standard', 'physical', 'lambert', 'phong'] as const) Object.assign(THREE.ShaderLib[k].uniforms, { uGiA: { value: A }, uGiB: { value: B }, uGiM: { value: M }, uGi: { value: P } });
  const c = THREE.ShaderChunk; c.lights_pars_begin = `uniform highp sampler3D uGiA,uGiB;uniform mat4 uGiM;uniform vec4 uGi;\n${c.lights_pars_begin}`;
  c.lights_fragment_end = `float giW=0.;
#if defined(RE_IndirectDiffuse)
if(uGi.x>0.){vec3 giP=transpose(mat3(viewMatrix))*(-vViewPosition-viewMatrix[3].xyz),giN=inverseTransformDirection(geometryNormal,viewMatrix);vec3 giG=mat3(uGiM)*giN,giU=(uGiM*vec4(giP,1.)).xyz;
vec3 giE=min(giU,uGi.yzw-giU);giW=uGi.x*smoothstep(0.,8.,giE.x)*smoothstep(-.5,2.,giE.z)*smoothstep(.1,.7,giU.y)*smoothstep(-.5,1.5,uGi.z-giU.y);
if(giW>0.){vec3 giT=(giU+giG*.55)/uGi.yzw;giT=(clamp(giT,0.,1.)*vec3(${NU - 1}.,${NV - 1}.,${NW - 1}.)+.5)/vec3(${NU}.,${NV}.,${NW}.);vec3 giA=texture(uGiA,giT.xzy).rgb,giI;vec4 giB=texture(uGiB,giT.xzy);giI=giA*max(.06,1.+dot(giB.xyz,giG));
float giOld=dot(irradiance,vec3(.3,.59,.11));giI*=pow(clamp(dot(giI,vec3(.3,.59,.11))/max(giOld,.02),.08,1.),-.38); // shade by day a little lighter than it is, as the eye would have it
giI/=1.+.3*max(0.,dot(giI,vec3(.3,.59,.11))-1.5); // and no glare next to the lamps
#if defined(USE_ENVMAP)&&defined(RE_IndirectSpecular)
radiance=mix(radiance,mix(giA*.32,radiance*clamp(dot(giI,vec3(.3,.59,.11))/max(giOld,.02),0.,1.3),smoothstep(.05,.8,giB.w)),giW); // indoors things mirror the hall, not the sky
#endif
irradiance=mix(irradiance,giI,giW);}}
#endif
${c.lights_fragment_end}`;
}
/** What a station hands over about its shape; see `Site`. In metres from the station's own origin. */
export interface GiSite { o: [number, number, number]; ax: [number, number]; size: [number, number, number]; rail: number[]; lamps: number[]; solid: number[]; open: boolean; ends: [number, number] | null }
type Got = Lit | null;
export class Gi {
  private worker: Worker | null = null; private wait: ((r: Got) => void) | null = null; private id = 0; private slow: { b: Baker; g: Generator<void, Lit | void>; l: Light | null } | null = null; private own: Baker | null = null;
  private now: THREE.Group | null = null; private site: GiSite | null = null; private ready = false; private last: Light | null = null; info: unknown = null; ms = 0; private failed = false; private copy: Generator<void, Soup[]> | null = null;
  constructor(private rays: number) { this.start(); P.x = 0; }
  private start() {
    try { const w = new Worker(new URL('./gi.worker.ts', import.meta.url), { type: 'module' }); w.onmessage = (e: MessageEvent<{ id: number; r?: Lit; info?: unknown; error?: string }>) => { if (e.data.id !== this.id) return; this.info = e.data.error ?? e.data.info; const f = this.wait; this.wait = null; f?.(e.data.r ?? null); }; w.onerror = () => { this.worker = null; w.terminate(); this.wait = null; this.now = null; }; this.worker = w; } catch { /* worked out bit by bit on the main thread */ }
  }
  /** Copies the shape of the station, a little per frame so that it is not felt. */
  private *soup(g: THREE.Group): Generator<void, Soup[]> {
    const out: Soup[] = []; for (const m of [...g.children]) { if (!(m instanceof THREE.Mesh) || m instanceof THREE.InstancedMesh) continue; const t = m.material as THREE.MeshStandardMaterial; if (Array.isArray(t) || t.transparent || !t.isMeshStandardMaterial) continue; const a = m.geometry.attributes, p = a.position?.array, c = a.color, l = a.lit; if (!(p instanceof Float32Array)) continue; m.updateMatrix(); const id = m.matrix.elements, still = m.position.lengthSq() + (m.quaternion.w - 1) ** 2 + (m.scale.x - 1) ** 2 < 1e-9;
      out.push({ p: p.slice(), i: m.geometry.index ? (m.geometry.index.array as Uint32Array).slice() : null, c: c?.array instanceof Uint8Array && c.itemSize === 3 ? c.array.slice() : null, l: l?.array instanceof Float32Array ? l.array.slice() : null, k: t.map ? .72 : 1, m: still ? null : [...id] }); yield; } return out;
  }
  private ask(light: Light, site?: Site) {
    const t0 = performance.now(), id = ++this.id, done = (r: Got) => { this.ms = performance.now() - t0; if (id !== this.id) return; if (!r) { this.failed = true; return; } (A.image as { data: Uint16Array }).data = r.a; (B.image as { data: Uint16Array }).data = r.b; A.needsUpdate = B.needsUpdate = true; this.ready = true; };
    this.wait = done; this.last = light;
    if (this.worker) { this.worker.postMessage({ id, site, light }, site ? site.soup.flatMap(s => [s.p.buffer, ...(s.i ? [s.i.buffer] : []), ...(s.c ? [s.c.buffer] : []), ...(s.l ? [s.l.buffer] : [])]) : []); return; }
    if (site) this.own = new Baker(site); this.slow = site ? { b: this.own!, g: this.own!.prepare(), l: light } : { b: this.own!, g: this.own!.light(light), l: null };
  }
  /** `g`: the station nearest to the train, if it has given its shape. */
  update(g: THREE.Group | null, light: () => Light, dt: number) {
    if (this.slow) { const t = performance.now(); while (performance.now() - t < 3) { const w: { b: Baker; g: Generator<void, Lit | void>; l: Light | null } = this.slow, s = w.g.next(); if (!s.done) continue; if (w.l) this.slow = { b: w.b, g: w.b.light(w.l), l: null }; else { this.slow = null; const f = this.wait; this.wait = null; f?.(s.value as Lit); break; } } }
    if (g !== this.now) { P.x = Math.max(0, P.x - dt * 2); if (P.x > 0 && this.ready) return; this.now = g; this.ready = this.failed = false; this.id++; this.wait = null; this.slow = null; this.site = (g?.userData.gi as GiSite) ?? null; P.x = 0; this.copy = g && this.site ? this.soup(g) : null; return; }
    if (this.copy && this.site) { const t = performance.now(); while (performance.now() - t < 1.5) { const r = this.copy.next(); if (!r.done) continue; this.copy = null; this.ask(light(), { ...this.site, lamps: new Float32Array(this.site.lamps), solid: new Float32Array(this.site.solid), soup: r.value, rays: this.rays }); break; } return; }
    const s = this.site; if (!g || !s || !this.ready || this.failed) return; P.set(Math.min(1, P.x + dt * .7), s.size[0], s.size[1], s.size[2]);
    const x = g.position.x + s.o[0], y = g.position.y + s.o[1], z = g.position.z + s.o[2], [a, b] = s.ax; M.set(a, 0, b, -(a * x + b * z), 0, 1, 0, -y, -b, 0, a, b * x - a * z, 0, 0, 0, 1);
    if (!this.wait && this.last) { const l = light(), o = this.last, turn = Math.hypot(l.dir[0] - o.dir[0], l.dir[1] - o.dir[1], l.dir[2] - o.dir[2]), d = Math.abs(l.night - o.night) * 2 + Math.abs(l.sun[1] - o.sun[1]) * .4 + Math.abs(l.top[1] + l.hor[1] - o.top[1] - o.hor[1]) * 2; if (turn > .03 || d > .06) this.ask(l); }
  }
  dispose() { P.x = 0; this.id++; this.worker?.terminate(); this.worker = null; this.slow = null; this.now = null; }
}
