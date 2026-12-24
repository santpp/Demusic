// Small mesh builder with baked per-vertex light, shared by the metro train and stations.
import * as THREE from 'three';
export type V3 = [number, number, number];
export type RGB = [number, number, number];
const cache = new Map<number, RGB>();
/** sRGB hex to linear RGB. */
export function col(h: number): RGB { let c = cache.get(h); if (!c) { const k = new THREE.Color(h); cache.set(h, (c = [k.r, k.g, k.b])); } return c; }
export const mul = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];
export const mixC = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const N = new THREE.Vector3(), P = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3();
export type Bake = (p: THREE.Vector3, n: THREE.Vector3) => number;
export class Geo {
  p: number[] = []; n: number[] = []; t: number[] = []; c: number[] = []; i: number[] = [];
  /** When set, stores the local (x, y) of each vertex for strip reflections. */
  lat: number[] | null = null;
  /** Baked light level by position and normal, in local coordinates (before xf). */
  bake: Bake | null = null;
  /** Scales the side count of round parts, for the lighter quality levels. */
  round = 1;
  /** Final placement of a local point and normal, e.g. along a curve. */
  xf: ((p: THREE.Vector3, n: THREE.Vector3) => void) | null = null;
  private stack: { m: THREE.Matrix4; nm: THREE.Matrix3; flip: boolean }[] = [];
  get tris() { return this.i.length / 3; }
  at(m: THREE.Matrix4, fn: () => void) {
    const top = this.stack[this.stack.length - 1], k = top ? top.m.clone().multiply(m) : m.clone();
    this.stack.push({ m: k, nm: new THREE.Matrix3().getNormalMatrix(k), flip: k.determinant() < 0 }); fn(); this.stack.pop(); return this;
  }
  pos(x: number, y: number, z: number, fn: () => void, ry = 0, rx = 0, rz = 0, s = 1) {
    return this.at(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s)), fn);
  }
  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, c: RGB, u = 0, w = 0) {
    P.set(x, y, z); N.set(nx, ny, nz); const m = this.stack[this.stack.length - 1];
    if (m) { P.applyMatrix4(m.m); N.applyMatrix3(m.nm); } N.normalize();
    const k = this.bake ? this.bake(P, N) : 1; if (this.lat) this.lat.push(P.x, P.y); if (this.xf) this.xf(P, N);
    this.p.push(P.x, P.y, P.z); this.n.push(N.x, N.y, N.z); this.t.push(u, w); this.c.push(c[0] * k, c[1] * k, c[2] * k);
    return this.p.length / 3 - 1;
  }
  tri3(a: number, b: number, c: number) { if (this.stack.length && this.stack[this.stack.length - 1].flip) this.i.push(a, c, b); else this.i.push(a, b, c); }
  /** Counter-clockwise from outside; uv corners follow a, b, c, d = (u0,v0) (u1,v0) (u1,v1) (u0,v1). */
  quad(a: V3, b: V3, c: V3, d: V3, k: RGB | [RGB, RGB, RGB, RGB], uv: [number, number, number, number] = [0, 0, 1, 1], ns?: V3[]) {
    let nn: V3[]; if (ns) nn = ns; else { A.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); B.set(d[0] - b[0], d[1] - b[1], d[2] - b[2]); A.cross(B).normalize(); const q: V3 = [A.x, A.y, A.z]; nn = [q, q, q, q]; }
    const cc = (Array.isArray(k[0]) ? k : [k, k, k, k]) as RGB[];
    const i = this.v(...a, ...nn[0], cc[0], uv[0], uv[1]), j = this.v(...b, ...nn[1], cc[1], uv[2], uv[1]), l = this.v(...c, ...nn[2], cc[2], uv[2], uv[3]), m = this.v(...d, ...nn[3], cc[3], uv[0], uv[3]);
    this.tri3(i, j, l); this.tri3(i, l, m); return this;
  }
  tri(a: V3, b: V3, c: V3, k: RGB) { A.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); B.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); A.cross(B).normalize(); const n: V3 = [A.x, A.y, A.z]; this.tri3(this.v(...a, ...n, k), this.v(...b, ...n, k), this.v(...c, ...n, k)); return this; }
  /** Faces: any of x X y Y z Z (lower case = negative side). Default all. */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, k: RGB, f = 'xXyYzZ') {
    if (f.includes('X')) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], k);
    if (f.includes('x')) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], k);
    if (f.includes('Y')) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], k);
    if (f.includes('y')) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], k);
    if (f.includes('Z')) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], k);
    if (f.includes('z')) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], k);
    return this;
  }
  cbox(x: number, y: number, z: number, w: number, h: number, d: number, k: RGB, f?: string) { return this.box(x - w / 2, y - h / 2, z - d / 2, x + w / 2, y + h / 2, z + d / 2, k, f); }
  /** Cylinder or cone from a to b. */
  cyl(a: V3, b: V3, r: number, seg: number, k: RGB, caps = true, r2 = r) { seg = Math.max(4, Math.round(seg * this.round));
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = new THREE.Vector3(Math.abs(d.y) > .9 ? 1 : 0, Math.abs(d.y) > .9 ? 0 : 1, 0).cross(d).normalize(), w = new THREE.Vector3().crossVectors(d, u);
    const pt = (c: V3, q: number, rr: number): [V3, V3] => { const x = Math.cos(q), y = Math.sin(q), nx = u.x * x + w.x * y, ny = u.y * x + w.y * y, nz = u.z * x + w.z * y; return [[c[0] + nx * rr, c[1] + ny * rr, c[2] + nz * rr], [nx, ny, nz]]; };
    for (let i = 0; i < seg; i++) {
      const q0 = i / seg * Math.PI * 2, q1 = (i + 1) / seg * Math.PI * 2, [a0, n0] = pt(a, q0, r), [a1, n1] = pt(a, q1, r), [b0] = pt(b, q0, r2), [b1] = pt(b, q1, r2);
      this.quad(a0, a1, b1, b0, k, [0, 0, 1, 1], [n0, n1, n1, n0]);
      if (caps) { if (r > 0) this.tri(a, a1, a0, k); if (r2 > 0) this.tri(b, b0, b1, k); }
    } return this;
  }
  /** Continuous tube along a polyline. */
  tube(pts: V3[], r: number, seg: number, k: RGB) { seg = Math.max(4, Math.round(seg * this.round));
    const v = pts.map(p => new THREE.Vector3(...p)), rings: [V3, V3][][] = [], u = new THREE.Vector3(), w = new THREE.Vector3(), d = new THREE.Vector3();
    v.forEach((p, i) => {
      d.copy(v[Math.min(v.length - 1, i + 1)]).sub(v[Math.max(0, i - 1)]).normalize(); if (!i) u.set(Math.abs(d.y) > .9 ? 1 : 0, Math.abs(d.y) > .9 ? 0 : 1, 0); u.addScaledVector(d, -u.dot(d)).normalize(); w.crossVectors(d, u);
      rings.push(Array.from({ length: seg + 1 }, (_, j) => { const a = j / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), n: V3 = [u.x * c + w.x * s, u.y * c + w.y * s, u.z * c + w.z * s]; return [[p.x + n[0] * r, p.y + n[1] * r, p.z + n[2] * r], n] as [V3, V3]; }));
    });
    for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < seg; j++) { const [a, na] = rings[i][j], [b, nb] = rings[i][j + 1], [c, nc] = rings[i + 1][j + 1], [e, ne] = rings[i + 1][j]; this.quad(a, b, c, e, k, [0, 0, 1, 1], [na, nb, nc, ne]); }
    for (let j = 0; j < seg; j++) { this.tri(pts[0], rings[0][j + 1][0], rings[0][j][0], k); const q = rings[rings.length - 1]; this.tri(pts[pts.length - 1], q[j][0], q[j + 1][0], k); }
    return this;
  }
  ball(x: number, y: number, z: number, rx: number, ry: number, rz: number, s1: number, s2: number, k: RGB, y0 = -1) {
    const f = (a: number, b: number): [V3, V3] => { const cy = Math.sin(b), r = Math.cos(b), nx = r * Math.cos(a), nz = r * Math.sin(a); return [[x + nx * rx, y + cy * ry, z + nz * rz], [nx / rx, cy / ry, nz / rz]]; }, b0 = Math.asin(y0);
    for (let j = 0; j < s2; j++) for (let i = 0; i < s1; i++) { const a0 = i / s1 * Math.PI * 2, a1 = (i + 1) / s1 * Math.PI * 2, q0 = b0 + (Math.PI / 2 - b0) * j / s2, q1 = b0 + (Math.PI / 2 - b0) * (j + 1) / s2, [p0, n0] = f(a1, q0), [p1, n1] = f(a0, q0), [p2, n2] = f(a0, q1), [p3, n3] = f(a1, q1); this.quad(p0, p1, p2, p3, k, [0, 0, 1, 1], [n0, n1, n2, n3]); }
    return this;
  }
  /** Extrude a 2D polyline (x, y) along z from z0 to z1. Outside is to the right of the direction of travel along the line, seen with +z towards the viewer. */
  extrude(line: [number, number][], z0: number, z1: number, k: RGB | ((i: number) => RGB), smooth = false, uv?: (i: number, z: number) => [number, number]) {
    const nrm: V3[] = []; for (let i = 0; i + 1 < line.length; i++) { const dx = line[i + 1][0] - line[i][0], dy = line[i + 1][1] - line[i][1], l = Math.hypot(dx, dy) || 1; nrm.push([dy / l, -dx / l, 0]); }
    const vn = (i: number): V3 => { const a = nrm[Math.max(0, i - 1)], b = nrm[Math.min(nrm.length - 1, i)]; return [a[0] + b[0], a[1] + b[1], 0]; };
    for (let i = 0; i + 1 < line.length; i++) {
      const [ax, ay] = line[i], [bx, by] = line[i + 1], q = typeof k === 'function' ? k(i) : k, na = smooth ? vn(i) : nrm[i], nb = smooth ? vn(i + 1) : nrm[i];
      const u0 = uv ? uv(i, z0) : [0, 0], u1 = uv ? uv(i + 1, z1) : [1, 1];
      this.quad([ax, ay, z1], [ax, ay, z0], [bx, by, z0], [bx, by, z1], q, [u1[0], u0[1], u0[0], u1[1]], [na, na, nb, nb]);
    } return this;
  }
  build() {
    const g = new THREE.BufferGeometry(), n = this.p.length / 3;
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(this.n, v => Math.round(v * 127)), 3, true));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.t, 2)); g.setAttribute('color', new THREE.BufferAttribute(Uint16Array.from(this.c, v => Math.min(65535, Math.max(0, v * 32767))), 3, true));
    if (this.lat) g.setAttribute('aLat', new THREE.Float32BufferAttribute(this.lat, 2));
    g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1)); g.computeBoundingSphere(); g.computeBoundingBox();
    return g;
  }
}
/** Material whose vertex colour is albedo x baked light (stored at half scale). `bake` is self-lit share, `real` share for engine lights. */
export interface BakedOpts { map?: THREE.Texture | null; rough?: number; metal?: number; level?: number; real?: number; low?: boolean; side?: THREE.Side; transparent?: boolean; opacity?: number; env?: number; depthWrite?: boolean; polygonOffset?: boolean; bump?: THREE.Texture | null; bumpScale?: number; gloss?: Gloss | null; /** Shade the self-lit share like a hall with overhead strips. */ hall?: boolean }
/** Reflections of the light strips that run along a station: lateral positions (up to 4), their height, and the lateral axis. */
export interface Gloss { x: THREE.Vector4; h: number; r: THREE.Vector3; k: number; spread: number }
export type BakedMat = (THREE.MeshStandardMaterial | THREE.MeshLambertMaterial) & { userData: { level: { value: number } } };
export function baked(o: BakedOpts = {}): BakedMat {
  const base = { vertexColors: true, map: o.map ?? null, side: o.side ?? THREE.FrontSide, transparent: o.transparent ?? false, opacity: o.opacity ?? 1, depthWrite: o.depthWrite ?? true, polygonOffset: o.polygonOffset ?? false, polygonOffsetFactor: -1, polygonOffsetUnits: -1 };
  const m = (o.low ? new THREE.MeshLambertMaterial(base) : new THREE.MeshStandardMaterial({ ...base, bumpMap: o.bump ?? null, bumpScale: o.bumpScale ?? 1, roughness: o.rough ?? .6, metalness: o.metal ?? 0, envMapIntensity: o.env ?? 1 })) as BakedMat;
  const level = { value: o.level ?? 1 }, real = (o.real ?? .3).toFixed(3); m.userData.level = level;
  const gl = o.low ? null : o.gloss, bump = !o.low && !!o.bump;
  m.onBeforeCompile = s => {
    s.uniforms.uBake = level;
    let f = s.fragmentShader, light = 'diffuseColor.rgb * uBake';
    if (bump) light += ' * clamp(1. + 1.6 * dot(normal - nonPerturbedNormal, normalize((viewMatrix * vec4(.25, 1., .2, 0.)).xyz)), .35, 1.5)';
    if (o.hall) light += ' * (.4 + .45 * max(0., inverseTransformDirection(normal, viewMatrix).y) + .35 * length(inverseTransformDirection(normal, viewMatrix).xz))';
    let add = `totalEmissiveRadiance += ${light}; diffuseColor.rgb *= ${real};`;
    if (gl) {
      Object.assign(s.uniforms, { uLx: { value: gl.x }, uLr: { value: gl.r } });
      s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec2 aLat;\nvarying vec2 vLat;\nvarying vec3 vWp;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\nvLat = aLat; vWp = (modelMatrix * vec4(transformed, 1.)).xyz;');
      f = f.replace('void main() {', 'varying vec2 vLat;\nvarying vec3 vWp;\nuniform vec4 uLx;\nuniform vec3 uLr;\nvoid main() {');
      add = `{ vec3 wn = inverseTransformDirection(normalize(mix(nonPerturbedNormal, normal, .25)), viewMatrix), vd = normalize(vWp - cameraPosition), rr = reflect(vd, wn); if (rr.y > .02) { float t = (${gl.h.toFixed(2)} - vLat.y) / rr.y, xx = vLat.x + dot(rr, uLr) * t, w = .1 + ${gl.spread.toFixed(3)} * t; vec4 d = (uLx - xx) / w; vec4 e = exp(-d * d); float fr = .12 + .88 * pow(1. - abs(dot(vd, wn)), 4.); totalEmissiveRadiance += vec3(1., .98, .94) * ((e.x + e.y + e.z + e.w) * fr * ${gl.k.toFixed(3)} * min(1., .35 / w) * uBake); } }` + add;
    }
    s.fragmentShader = f.replace('void main() {', 'uniform float uBake;\nvoid main() {').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= 2.0;').replace('#include <emissivemap_fragment>', add);
  };
  m.customProgramCacheKey = () => 'mbaked' + real + bump + !!o.hall + (gl ? gl.h + '_' + gl.spread + '_' + gl.k : ''); return m;
}
/** Plain vertex coloured material for exterior parts lit by the engine (colours stored at half scale). */
export function lit(o: BakedOpts = {}): BakedMat { return baked({ real: 1, level: 0, ...o }); }
export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, opts: { repeat?: boolean; aniso?: number; k?: number } = {}) {
  const c = document.createElement('canvas'), k = opts.k ?? 1; c.width = w * k; c.height = h * k; const g = c.getContext('2d')!; g.scale(k, k); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = opts.aniso ?? 8; if (opts.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
/** Metro de Madrid rhombus: white field, red border, blue band. */
export function rhombus(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, text = 'METRO') {
  const d = (k: number) => { g.beginPath(); g.moveTo(x, y - h / 2 * k); g.lineTo(x + w / 2 * k, y); g.lineTo(x, y + h / 2 * k); g.lineTo(x - w / 2 * k, y); g.closePath(); };
  g.fillStyle = '#fff'; d(1.06); g.fill(); g.fillStyle = '#d5121e'; d(1); g.fill(); g.fillStyle = '#fff'; d(.7); g.fill();
  g.fillStyle = '#113a8c'; g.fillRect(x - w * .5, y - h * .13, w, h * .26);
  if (text) { g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `bold ${h * .2}px Arial,Helvetica,sans-serif`; g.fillText(text, x, y + h * .01, w * .92); }
}
