// Passengers: smooth lofted bodies, one instanced mesh per pose, clothes and walking resolved in the shader.
import * as THREE from 'three';
import { rnd } from './tex';
type P4 = [number, number, number, number]; // x, y, z, radius
const enum Part { Skin, Top, Bottom, Hair, Shoe, Bag }
class Body {
  p: number[] = []; i: number[] = []; part: number[] = []; sw: number[] = [];
  constructor(readonly seg: number) {}
  private grid(rings: THREE.Vector3[][], part: number, sw: [number, number], cap: boolean) {
    const o = this.p.length / 3, n = rings[0].length; for (const r of rings) for (const v of r) { this.p.push(v.x, v.y, v.z); this.part.push(part); this.sw.push(...sw); }
    for (let a = 0; a + 1 < rings.length; a++) for (let b = 0; b < n; b++) { const q = o + a * n + b, w = o + a * n + (b + 1) % n; this.i.push(q, q + n, w, w, q + n, w + n); }
    if (cap) for (const [k, f] of [[0, 0], [rings.length - 1, 1]]) { const c = new THREE.Vector3(); rings[k].forEach(v => c.add(v)); c.multiplyScalar(1 / n); const m = this.p.length / 3; this.p.push(c.x, c.y, c.z); this.part.push(part); this.sw.push(...sw); for (let b = 0; b < n; b++) { const q = o + k * n + b, w = o + k * n + (b + 1) % n; f ? this.i.push(m, w, q) : this.i.push(m, q, w); } }
  }
  /** Elliptical rings stacked in y: [y, cx, cz, rx, rz]. */
  stack(r: [number, number, number, number, number][], part: number, sw: [number, number] = [0, 0], seg = this.seg) { this.grid(r.map(([y, cx, cz, rx, rz]) => Array.from({ length: seg }, (_, k) => { const a = k / seg * Math.PI * 2; return new THREE.Vector3(cx + Math.cos(a) * rx, y, cz + Math.sin(a) * rz); })), part, sw, true); return this; }
  tube(path: P4[], part: number, sw: [number, number] = [0, 0], seg = Math.max(5, this.seg - 3)) {
    const v = path.map(p => new THREE.Vector3(p[0], p[1], p[2])), d = new THREE.Vector3(), u = new THREE.Vector3(1, 0, 0), w = new THREE.Vector3();
    this.grid(v.map((p, k) => { d.copy(v[Math.min(v.length - 1, k + 1)]).sub(v[Math.max(0, k - 1)]).normalize(); u.addScaledVector(d, -u.dot(d)).normalize(); w.crossVectors(d, u); return Array.from({ length: seg }, (_, q) => { const a = -q / seg * Math.PI * 2; return p.clone().addScaledVector(u, Math.cos(a) * path[k][3]).addScaledVector(w, Math.sin(a) * path[k][3]); }); }), part, sw, true); return this;
  }
  ell(x: number, y: number, z: number, rx: number, ry: number, rz: number, part: number, sw: [number, number] = [0, 0], from = -.98, n = 6, seg = this.seg, shape?: (t: number) => [number, number]) {
    const r: [number, number, number, number, number][] = []; for (let k = 0; k <= n; k++) { const a = Math.asin(from) + (1.45 - Math.asin(from)) * k / n, s = shape ? shape(Math.sin(a)) : [1, 0]; r.push([y + Math.sin(a) * ry, x, z + s[1], Math.cos(a) * rx * s[0], Math.cos(a) * rz * s[0]]); } return this.stack(r, part, sw, seg);
  }
  build() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setIndex(this.i); g.computeVertexNormals();
    g.setAttribute('aPart', new THREE.Float32BufferAttribute(this.part, 1)); g.setAttribute('aSwing', new THREE.Float32BufferAttribute(this.sw, 2)); return g;
  }
}
function head(b: Body, y: number, z: number, hair: 'short' | 'long' | 'bun' | 'cap') {
  b.stack([[y - .21, 0, z + .012, .058, .056], [y - .1, 0, z + .008, .05, .052]], Part.Skin);
  b.ell(0, y, z, .076, .122, .094, Part.Skin, [0, 0], -.98, 8, b.seg + 2, t => [t < -.3 ? 1 - (-.3 - t) * .3 : 1, t < 0 ? t * .014 : 0]);
  b.tube([[0, y + .012, z - .088, .008], [0, y - .012, z - .104, .013], [0, y - .026, z - .096, .011]], Part.Skin, [0, 0], 5); for (const s of [-1, 1]) b.ell(s * .077, y - .005, z + .008, .01, .03, .018, Part.Skin, [0, 0], -.9, 3, 5);
  if (b.seg > 6) { for (const s of [-1, 1]) { b.ell(s * .031, y + .012, z - .0815, .0105, .0065, .006, Part.Shoe, [0, 0], -.9, 2, 6); b.tube([[s * .018, y + .033, z - .092, .0028], [s * .034, y + .038, z - .087, .0035], [s * .05, y + .032, z - .076, .002]], Part.Hair, [0, 0], 5); } b.tube([[-.022, y - .056, z - .0795, .002], [0, y - .058, z - .0855, .0042], [.022, y - .056, z - .0795, .002]], Part.Bag, [0, 0], 5); }
  b.ell(0, y + .026, z + .021, .085, .118, .093, hair === 'cap' ? Part.Top : Part.Hair, [0, 0], hair === 'cap' ? .1 : -.42, 6, b.seg + 2, t => [t < .4 ? .94 : 1, t < .5 ? .034 * Math.min(1, (.5 - t) * 2.2) : 0]);
  if (hair === 'cap') b.stack([[y + .045, 0, z - .1, .062, .055], [y + .055, 0, z - .09, .06, .05]], Part.Top);
  if (hair === 'long') b.stack([[y - .24, 0, z + .07, .07, .025], [y - .16, 0, z + .062, .088, .042], [y - .04, 0, z + .045, .09, .062], [y + .05, 0, z + .035, .083, .07]], Part.Hair); if (hair === 'bun') b.ell(0, y + .06, z + .115, .042, .042, .036, Part.Hair, [0, 0], -.95, 4, 8);
}
function torso(b: Body, y: number, slim: number, coat = 0) { // y: hip height
  const r: [number, number, number, number, number][] = [[y - .04 - coat, 0, 0, .165 + coat * .12, .112 + coat * .1], [y + .06, 0, 0, .165, .112], [y + .17, 0, -.004, .148 * slim, .1], [y + .3, 0, -.008, .163 * slim, .112], [y + .42, 0, 0, .182 * slim, .112], [y + .5, 0, .006, .178 * slim, .1], [y + .555, 0, .01, .13 * slim, .082], [y + .59, 0, .012, .07, .064]]; b.stack(r, Part.Top);
}
function stand(b: Body, o: { slim: number; hair: 'short' | 'long' | 'bun' | 'cap'; phone?: boolean; bag?: 'tote' | 'pack' | 'case'; skirt?: boolean; coat?: number; wide?: number }) {
  const w = o.wide ?? .092;
  for (const s of [-1, 1]) { const sw: [number, number] = [s, .9]; b.ell(s * w, .045, -.045, .043, .05, .118, Part.Shoe, sw, -.85, 4, b.seg);
    if (o.skirt) b.tube([[s * .075, .06, .005, .032], [s * .075, .28, .012, .048], [s * .075, .5, 0, .05]], Part.Skin, sw); else b.tube([[s * w, .055, .004, .052], [s * w, .28, .01, .058], [s * w * .98, .5, -.006, .062], [s * .088, .72, 0, .08], [s * .082, .9, .004, .092]], Part.Bottom, sw); }
  if (o.skirt) b.stack([[.46, 0, 0, .19, .15], [.7, 0, 0, .18, .135], [.92, 0, 0, .158, .108]], Part.Bottom); else b.stack([[.8, 0, .004, .16, .11], [.93, 0, 0, .162, .11]], Part.Bottom);
  torso(b, .92, o.slim, o.coat);
  const k = o.slim; for (const s of [-1, 1]) { const sw: [number, number] = [-s * .8, 1.4], x = .185 * k; if (o.phone && s > 0) { b.tube([[x - .075, 1.475, .01, .02], [x - .02, 1.45, .01, .046], [x + .025, 1.36, .012, .052], [x + .05, 1.15, .0, .042], [x - .01, 1.17, -.13, .037], [.085, 1.24, -.24, .031]], Part.Top); b.ell(.07, 1.255, -.262, .03, .035, .035, Part.Skin, [0, 0], -.95, 4, 7); b.stack([[1.25, .06, -.29, .035, .006], [1.37, .06, -.275, .035, .006]], Part.Shoe, [0, 0], 6); } else { b.tube([[s * (x - .075), 1.475, .01, .02], [s * (x - .02), 1.45, .01, .046], [s * (x + .025), 1.36, .012, .053], [s * (x + .045), 1.15, .012, .043], [s * (x + .04), .93, -.03, .034]], Part.Top, sw); b.ell(s * (x + .038), .875, -.045, .025, .055, .036, Part.Skin, sw, -.95, 4, 7); } }
  if (o.bag === 'tote') { b.stack([[.72, -.27, 0, .055, .16], [.98, -.265, 0, .045, .15]], Part.Bag, [0, 0], 8); b.tube([[-.265, .97, -.1, .009], [-.2, 1.44, -.02, .009], [-.265, .97, .1, .009]], Part.Bag, [0, 0], 5); } else if (o.bag === 'pack') { b.stack([[.98, 0, .17, .13, .07], [1.05, 0, .185, .15, .09], [1.3, 0, .18, .145, .085], [1.42, 0, .15, .11, .06]], Part.Bag); for (const s of [-1, 1]) b.tube([[s * .11, 1.45, .06, .016], [s * .11, 1.42, -.09, .016], [s * .125, 1.2, -.115, .016]], Part.Bag, [0, 0], 5); } else if (o.bag === 'case') { b.stack([[.06, .42, .05, .19, .1], [.6, .42, .05, .19, .1]], Part.Bag, [0, 0], 8); b.tube([[.36, .6, .05, .008], [.36, .95, .05, .008], [.48, .95, .05, .008], [.48, .6, .05, .008]], Part.Shoe, [0, 0], 5); }
  head(b, 1.655, -.012, o.hair);
}
function sit(b: Body, phone: boolean, hair: 'short' | 'long') { // seat at 0.45, back towards +z
  for (const s of [-1, 1]) { b.ell(s * .1, .045, -.5, .043, .05, .118, Part.Shoe, [0, 0], -.85, 4, b.seg); b.tube([[s * .1, .055, -.44, .05], [s * .1, .3, -.45, .056], [s * .1, .5, -.43, .068], [s * .098, .54, -.36, .076], [s * .092, .54, -.1, .088], [s * .085, .54, .02, .09]], Part.Bottom); }
  b.stack([[.46, 0, .01, .17, .13], [.56, 0, 0, .165, .12]], Part.Bottom); torso(b, .55, 1); for (const s of [-1, 1]) { const x = phone ? .06 : .1; b.tube([[s * .11, 1.105, .01, .02], [s * .165, 1.08, .01, .046], [s * .21, .99, .01, .052], [s * .225, .79, -.03, .042], [s * (phone ? .15 : .16), .7, -.16, .037], [s * x, phone ? .78 : .66, -.27, .031]], Part.Top); b.ell(s * x, phone ? .8 : .655, -.29, .028, .032, .04, Part.Skin, [0, 0], -.95, 4, 7); } if (phone) b.stack([[.79, 0, -.325, .035, .006], [.91, 0, -.3, .035, .006]], Part.Shoe, [0, 0], 6); head(b, 1.285, -.02, hair);
}
export interface Spot { s: number; x: number; y: number; ry: number; seated: boolean; side: number }
const TOPS = [0x23303f, 0x6e2630, 0x8a8f94, 0x2f5d50, 0xc9b79c, 0x1b1d22, 0x35588a, 0xb9452f, 0xd9d6ce, 0x5a4a6e, 0x7a6a3c, 0x20466b, 0xe0a93b, 0x4c5158], BOTS = [0x1f2a3c, 0x2b2b2e, 0x4a5a78, 0x6b5a45, 0x15171b, 0x3f4650, 0x8b8274], SKIN = [0xe8b996, 0xd9a27c, 0xc68c63, 0xf0c8a8, 0x9a6540, 0x6f452c], HAIR = [0x1a1410, 0x3a2416, 0x5c3a1e, 0x8f6a3c, 0x77736e, 0xb9b4ab, 0x120f0e];
export class Crowd {
  readonly group = new THREE.Group(); readonly count: number;
  private geos: THREE.BufferGeometry[] = []; private mat: THREE.MeshStandardMaterial | THREE.MeshLambertMaterial; private time = { value: 0 };
  private all: { m: THREE.InstancedMesh; k: number; spot: Spot; s: number; x: number; ry: number; h: number; board: number; hide: boolean; walk: number }[] = [];
  private moving = false; private armed = true;
  constructor(spots: Spot[], seed: number, q: 'low' | 'medium' | 'high', private place: (s: number, x: number, y: number) => { p: THREE.Vector3; yaw: number }, private light: number) {
    const r = rnd(seed), seg = q === 'high' ? 12 : q === 'medium' ? 8 : 6, defs: ((b: Body) => void)[] = [b => stand(b, { slim: 1.06, hair: 'short', wide: .11 }), b => stand(b, { slim: .92, hair: 'long', bag: 'tote', coat: .12 }), b => stand(b, { slim: 1, hair: 'short', phone: true, bag: 'pack' }), b => stand(b, { slim: .9, hair: 'bun', skirt: true, phone: true }), b => stand(b, { slim: 1.04, hair: 'cap', bag: 'case', wide: .12 }), b => sit(b, true, 'short'), b => sit(b, false, 'long')];
    const lists: Spot[][] = defs.map(() => []), use = q === 'low' ? [0, 1, 5] : [0, 1, 2, 3, 4, 5, 6]; for (const s of spots) { const c = use.filter(k => (k > 4) === s.seated); lists[c[(r() * r() * .4 + r() * .6) * c.length | 0]].push(s); }
    const o = { vertexColors: true }; this.mat = q === 'low' ? new THREE.MeshLambertMaterial(o) : new THREE.MeshStandardMaterial({ ...o, roughness: .8, envMapIntensity: .6 });
    this.mat.onBeforeCompile = s => { s.uniforms.uT = this.time; s.uniforms.uL = { value: this.light };
      s.vertexShader = s.vertexShader.replace('void main() {', 'attribute float aPart; attribute vec2 aSwing; attribute vec3 iTop; attribute vec3 iBot; attribute vec3 iSkin; attribute vec3 iHair; attribute vec2 iAnim; uniform float uT;\nvarying vec3 vWn; varying float vH;\nvoid main() {')
        .replace('#include <color_vertex>', 'vColor = vec4(aPart < .5 ? iSkin : aPart < 1.5 ? iTop : aPart < 2.5 ? iBot : aPart < 3.5 ? iHair : aPart < 4.5 ? vec3(.02, .02, .025) : mix(iBot, vec3(.12, .06, .03), .6), 1.);')
        .replace('#include <begin_vertex>', `vec3 transformed = position; { float w = sin(uT * 7.5 + iAnim.x) * iAnim.y * aSwing.x * .55; float dy = min(0., position.y - aSwing.y); transformed.z += dy * w; transformed.y += abs(dy * w) * .22 + iAnim.y * .02 * abs(cos(uT * 7.5 + iAnim.x)); float up = smoothstep(.5, 1.6, position.y); transformed.x += up * sin(uT * .7 + iAnim.x) * .012; transformed.z += up * sin(uT * .9 + iAnim.x * 2.) * .008; vH = position.y; }`)
        .replace('#include <project_vertex>', '#include <project_vertex>\nvWn = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal);');
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uL; varying vec3 vWn; varying float vH;\nvoid main() {').replace('#include <emissivemap_fragment>', 'vec3 wn = normalize(vWn); totalEmissiveRadiance += diffuseColor.rgb * uL * (.42 + .5 * max(0., wn.y) + .16 * wn.y) * mix(.6, 1., smoothstep(0., .9, vH)); diffuseColor.rgb *= .35;'); };
    this.mat.customProgramCacheKey = () => 'mcrowd'; const pick = (a: number[]) => new THREE.Color(a[r() * a.length | 0]);
    lists.forEach((L, k) => { if (!L.length) return; const b = new Body(seg); defs[k](b); const g = b.build(); this.geos.push(g); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(g.getAttribute('position').count * 3).fill(255), 3, true)); const n = L.length, at: Record<string, Float32Array> = { iTop: new Float32Array(n * 3), iBot: new Float32Array(n * 3), iSkin: new Float32Array(n * 3), iHair: new Float32Array(n * 3), iAnim: new Float32Array(n * 2) };
      const m = new THREE.InstancedMesh(g, this.mat, n); m.frustumCulled = false; L.forEach((spot, i) => { pick(TOPS).toArray(at.iTop, i * 3); pick(BOTS).toArray(at.iBot, i * 3); pick(SKIN).toArray(at.iSkin, i * 3); pick(HAIR).toArray(at.iHair, i * 3); at.iAnim[i * 2] = r() * 6.28; this.all.push({ m, k: i, spot, s: spot.s, x: spot.x, ry: spot.ry, h: .93 + r() * .13, board: r(), hide: false, walk: 0 }); });
      for (const [a, v] of Object.entries(at)) g.setAttribute(a, new THREE.InstancedBufferAttribute(v, a === 'iAnim' ? 2 : 3)); this.group.add(m); });
    this.count = this.all.length; for (const p of this.all) this.put(p);
  }
  private m4 = new THREE.Matrix4(); private q = new THREE.Quaternion(); private sc = new THREE.Vector3(); private Y = new THREE.Vector3(0, 1, 0);
  private put(p: (typeof this.all)[0]) { const f = this.place(p.s, p.x, p.spot.y); this.m4.compose(f.p, this.q.setFromAxisAngle(this.Y, f.yaw + p.ry), this.sc.setScalar(p.hide ? 0 : p.h)); p.m.setMatrixAt(p.k, this.m4); p.m.instanceMatrix.needsUpdate = true; const a = p.m.geometry.getAttribute('iAnim') as THREE.InstancedBufferAttribute; if (a.getY(p.k) !== p.walk) { a.setY(p.k, p.walk); a.needsUpdate = true; } }
  /** doors: positions along the track; side and edge describe the player's platform. */
  update(dt: number, open: number, doors: number[], side: number, edge: number, away: boolean) {
    this.time.value += dt; if (away && !this.armed) { this.armed = true; for (const p of this.all) { p.hide = false; p.walk = 0; p.s = p.spot.s; p.x = p.spot.x; p.ry = p.spot.ry; this.put(p); } }
    if (open > .3) { this.armed = false; this.moving = true; } if (!this.moving) return; let any = false;
    for (const p of this.all) { if (p.hide || p.spot.seated || p.spot.side !== side || p.board > .72) continue; let d = 1e9; for (const s of doors) if (Math.abs(s - p.spot.s) < Math.abs(d - p.spot.s)) d = s; if (Math.abs(d - p.spot.s) > 11) continue;
      const out = (p.x - edge) * side, ds = d + (p.board - .36) * .9 - p.s, crossing = out < .55 && Math.abs(ds) < .3; if (open < .35 && !crossing) { if (p.walk) { p.walk = 0; this.put(p); } continue; }
      const tx = Math.abs(ds) > .25 ? Math.max(0, out - .75) : out + 1.2, l = Math.hypot(ds, tx) || 1, v = 1.25 * dt; p.s += ds / l * Math.min(v, l); p.x -= side * tx / l * Math.min(v, l); p.walk = 1; const w = Math.atan2(-(-side * tx), ds), dr = Math.atan2(Math.sin(w - p.ry), Math.cos(w - p.ry)); p.ry += dr * Math.min(1, dt * 7); if (out < -.75) p.hide = true; any = true; this.put(p); }
    if (!any && open <= .3) this.moving = false;
  }
  dispose() { this.geos.forEach(g => g.dispose()); this.mat.dispose(); for (const c of this.group.children) (c as THREE.InstancedMesh).dispose(); }
}
