import { loadJson } from './load';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Quality } from '../types';
import { canvas, facadeTex, foliageTex, grassTex, rng } from './textures';

interface TileJson { h: string; b: number[][]; r: number[][]; a: number[][]; t: number[] }
export interface WorldJson { tiles: [number, number][]; ts: number; far: { x0: number; y0: number; nx: number; ny: number; step: number; h: string }; sky: number[][] }
const TS = 512, NV = 65, CELL = 8;
const u16 = (s: string) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new Uint16Array(a.buffer); };
// Land cover colours for a dry Madrid summer-autumn, indexed as in the exporter.
const LAND = ['#6f7449', '#9a9560', '#7f8c50', '#a59c8b', '#a19b92', '#857c70', '#b9a36c', '#959256', '#6f9a56', '#8a8455', '#4d6468', '#b39f83', '#6b6a68', '#9b9284', '#57aebb'];
const ROADW = [15, 12, 11, 9, 8, 6.5, 6, 5.5, 5, 4, 3, 2, 2.4, 1.6, 2];
const WALLS = ['#9c6a55', '#92604f', '#a87b66', '#bda48c', '#cdc2ae', '#dbd5ca', '#ab907b', '#86594c', '#c3b094', '#c2beb5', '#98705f'].map(c => new THREE.Color(c));
const ROOFS = ['#94664f', '#a07159', '#8b8984', '#9c9890', '#875b49', '#aeaaa1'].map(c => new THREE.Color(c));

export class Tile {
  readonly group = new THREE.Group(); readonly H: Uint16Array; readonly origin: THREE.Vector3; private own: { dispose(): void }[] = []; private lod: { m: THREE.InstancedMesh; n: number; near?: THREE.BufferGeometry; far?: THREE.BufferGeometry }[] = [];
  constructor(readonly tx: number, readonly ty: number, d: TileJson, m: TerrainMaterials, q: Quality) {
    this.H = u16(d.h); this.origin = new THREE.Vector3(tx * TS, 600, -ty * TS);
    const pos = new Float32Array(NV * NV * 3), uv = new Float32Array(NV * NV * 2), idx: number[] = [];
    for (let j = 0; j < NV; j++) for (let i = 0; i < NV; i++) { const k = j * NV + i; pos.set([i * CELL, this.H[k] / 20 - 100, -j * CELL], k * 3); uv.set([i / (NV - 1), j / (NV - 1)], k * 2); }
    for (let j = 0; j < NV - 1; j++) for (let i = 0; i < NV - 1; i++) { const a = j * NV + i, b = a + 1, c = a + NV, e = c + 1; (i + j) % 2 ? idx.push(a, b, e, a, e, c) : idx.push(a, b, c, b, e, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const tex = this.paint(d, q === 'high' ? 1024 : 512), mat = m.ground(tex), mesh = new THREE.Mesh(g, mat); mesh.receiveShadow = true; this.group.add(mesh); this.own.push(g, tex, mat);
    this.buildings(d, m); this.trees(d, m, q); this.lamps(d, m);
  }
  /** Height at tile-local east/north. */
  local(x: number, y: number) { const u = THREE.MathUtils.clamp(x / CELL, 0, NV - 1.001), v = THREE.MathUtils.clamp(y / CELL, 0, NV - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, H = this.H, k = j * NV + i; return ((H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + NV] * (1 - a) + H[k + NV + 1] * a) * b) / 20 + 500; }
  private paint(d: TileJson, N: number) {
    const r = rng(this.tx * 7919 + this.ty * 104729), S = N / TS;
    const t = canvas(N, N, c => {
      c.fillStyle = '#a79a78'; c.fillRect(0, 0, N, N); const path = (p: number[]) => { c.beginPath(); for (let i = 1; i < p.length; i += 2) c.lineTo(p[i] / 10 * S, N - p[i + 1] / 10 * S); };
      for (const a of d.a) { path(a); c.closePath(); c.fillStyle = LAND[a[0]] ?? LAND[1]; c.fill(); }
      for (let i = 0; i < 2600; i++) { const s = (2 + r() * 16) * S; c.fillStyle = r() > .5 ? 'rgba(60,54,30,.07)' : 'rgba(230,216,170,.07)'; c.beginPath(); c.ellipse(r() * N, r() * N, s, s * .6, r() * 3, 0, 7); c.fill(); }
      c.lineCap = c.lineJoin = 'round'; const rd = [...d.r].sort((a, b) => b[0] - a[0]);
      for (const q of rd) if (q[0] < 9) { path(q); c.strokeStyle = '#aca79d'; c.lineWidth = (ROADW[q[0]] + 3.4) * S; c.stroke(); }
      for (const q of rd) { path(q); c.strokeStyle = q[0] < 9 ? '#5c5b5a' : q[0] === 10 ? '#b8a680' : '#b5ada0'; c.lineWidth = ROADW[q[0]] * S; c.stroke(); }
      c.setLineDash([4 * S, 6 * S]); for (const q of rd) if (q[0] < 5) { path(q); c.strokeStyle = 'rgba(240,238,230,.8)'; c.lineWidth = Math.max(.8, .22 * S); c.stroke(); }
    }, { repeat: false, aniso: 8 }); return t;
  }
  private buildings(d: TileJson, m: TerrainMaterials) {
    const W: { p: number[]; n: number[]; u: number[]; c: number[] }[] = [0, 1, 2, 3].map(() => ({ p: [], n: [], u: [], c: [] })), R = { p: [] as number[], n: [] as number[], c: [] as number[] };
    d.b.forEach((b, bi) => {
      const r = rng(bi * 31 + this.tx * 977 + this.ty * 131), kind = b[1], n = (b.length - 2) / 2, P: THREE.Vector2[] = []; let lo = 1e9, hi = -1e9;
      for (let i = 0; i < n; i++) { const x = b[2 + i * 2] / 10, y = b[3 + i * 2] / 10; P.push(new THREE.Vector2(x, y)); const h = this.local(x, y) - 600; lo = Math.min(lo, h); hi = Math.max(hi, h); }
      const ox = this.tx * TS, oy = this.ty * TS; if (Tile.foul && P.some((p, i) => { const e = P[(i + 1) % n]; return Tile.foul!(p.x + ox, -(p.y + oy), e.x + ox, -(e.y + oy)); })) return; this.polys.push(P);
      const hut = kind !== 1 && (() => { const A = Math.abs(THREE.ShapeUtils.area(P)), per = P.reduce((l, p, i) => l + p.distanceTo(P[(i + 1) % n]), 0); return A < 80 || (A < 260 && A / per < 1.9); })(), y0 = lo - .5, h = hut ? Math.min(3.6, b[0] / 10) : b[0] / 10, y1 = Math.max(hi, lo + 1) + h, style = kind === 1 ? 3 : h > 32 ? (r() > .5 ? 2 : 1) : r() > .5 ? 0 : 1, w = W[style], col = WALLS[kind === 1 ? 9 : (r() * WALLS.length) | 0].clone().multiplyScalar(.85 + r() * .25);
      let u = 0;
      for (let i = 0; i < n; i++) {
        const a = P[i], e = P[(i + 1) % n], L = a.distanceTo(e); if (L < .05) continue; const bays = Math.max(1, Math.round(L / 3)) / 4, nx = (e.y - a.y) / L, nz = (e.x - a.x) / L, v1 = Math.max(.25, Math.round((y1 - y0) / 3) / 4), u1 = u + bays;
        if (hut) { R.p.push(a.x, y0, -a.y, e.x, y0, -e.y, e.x, y1, -e.y, a.x, y0, -a.y, e.x, y1, -e.y, a.x, y1, -a.y); for (let k = 0; k < 6; k++) { R.n.push(nx, 0, nz); const s = k === 0 || k === 1 || k === 3 ? .5 : .72; R.c.push(s, s * .95, s * .84); } continue; } // sheds and lineside huts: plain render
        w.p.push(a.x, y0, -a.y, e.x, y0, -e.y, e.x, y1, -e.y, a.x, y0, -a.y, e.x, y1, -e.y, a.x, y1, -a.y); w.u.push(u, 0, u1, 0, u1, v1, u, 0, u1, v1, u, v1);
        for (let k = 0; k < 6; k++) { w.n.push(nx, 0, nz); const s = k === 0 || k === 1 || k === 3 ? .62 : 1; w.c.push(col.r * s, col.g * s, col.b * s); } u = u1;
      }
      const rc = ROOFS[kind === 2 ? ((r() * 2) | 0) : 2 + ((r() * 4) | 0)], tri = THREE.ShapeUtils.triangulateShape(P, []);
      if (kind === 2 && n <= 8) { // hipped tile roof
        const c = P.reduce((s, p) => s.add(p), new THREE.Vector2()).divideScalar(n), top = y1 + Math.min(2.6, Math.sqrt(Math.abs(THREE.ShapeUtils.area(P))) * .22);
        for (let i = 0; i < n; i++) { const a = P[i], e = P[(i + 1) % n], v = new THREE.Vector3(e.x - a.x, 0, -(e.y - a.y)).cross(new THREE.Vector3(c.x - a.x, top - y1, -(c.y - a.y))).normalize(); R.p.push(a.x, y1, -a.y, e.x, y1, -e.y, c.x, top, -c.y); for (let k = 0; k < 3; k++) { R.n.push(v.x, v.y, v.z); R.c.push(rc.r, rc.g, rc.b); } }
      } else for (const t of tri) for (const i of t) { R.p.push(P[i].x, y1, -P[i].y); R.n.push(0, 1, 0); R.c.push(rc.r, rc.g, rc.b); }
      if (h > 12 && kind === 0 && tri.length) { const c = P.reduce((s, p) => s.add(p), new THREE.Vector2()).divideScalar(n), bx = new THREE.BoxGeometry(4, 2.8, 4).toNonIndexed(); const a = bx.attributes; for (let i = 0; i < a.position.count; i++) { R.p.push(c.x + a.position.getX(i), y1 + 1.3 + a.position.getY(i), -c.y + a.position.getZ(i)); R.n.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)); R.c.push(col.r * .9, col.g * .9, col.b * .9); } }
    });
    const add = (p: number[], n: number[], c: number[], u: number[] | null, mat: THREE.Material) => { if (!p.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); if (u) g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); const x = new THREE.Mesh(g, mat); x.castShadow = x.receiveShadow = true; this.group.add(x); this.own.push(g); };
    W.forEach((w, i) => add(w.p, w.n, w.c, w.u, m.walls[i])); add(R.p, R.n, R.c, null, m.roof);
  }
  private trees(d: TileJson, m: TerrainMaterials, q: Quality) {
    const r = rng(this.tx * 13 + this.ty * 17 + 5), pts: [number, number, number][] = []; const max = q === 'high' ? 900 : q === 'medium' ? 450 : 180;
    for (let i = 0; i < d.t.length; i += 2) pts.push([d.t[i] / 10, d.t[i + 1] / 10, 0]);
    if (pts.length > max * .6) { for (let i = pts.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [pts[i], pts[j]] = [pts[j], pts[i]]; } pts.length = (max * .6) | 0; }
    for (const a of d.a) { // scatter in woodland, scrub, parks and orchards
      const dens = ({ 0: 1 / 110, 2: 1 / 420, 7: 1 / 160, 9: 1 / 260 } as Record<number, number>)[a[0]]; if (!dens) continue; const P: THREE.Vector2[] = []; for (let i = 1; i < a.length; i += 2) P.push(new THREE.Vector2(a[i] / 10, a[i + 1] / 10));
      const bb = new THREE.Box2().setFromPoints(P), n = Math.min(600, (bb.max.x - bb.min.x) * (bb.max.y - bb.min.y) * dens);
      for (let i = 0; i < n && pts.length < max; i++) { const x = bb.min.x + r() * (bb.max.x - bb.min.x), y = bb.min.y + r() * (bb.max.y - bb.min.y); let c = false; for (let j = 0, k = P.length - 1; j < P.length; k = j++) if (P[j].y > y !== P[k].y > y && x < ((P[k].x - P[j].x) * (y - P[j].y)) / (P[k].y - P[j].y) + P[j].x) c = !c; if (c && this.clear?.(this.tx * TS + x, -(this.ty * TS + y))) pts.push([x, y, a[0] === 9 ? 2 : 1]); }
    }
    for (const k of [0, 1, 2]) {
      const l = pts.filter(p => p[2] === k && p[0] > 0 && p[0] < TS && p[1] > 0 && p[1] < TS); if (!l.length) continue; for (let i = l.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [l[i], l[j]] = [l[j], l[i]]; } const [near, far, wood, leaf] = m.trees[k], im = new THREE.InstancedMesh(near, m.leaf[leaf], l.length), tr = wood && new THREE.InstancedMesh(wood, m.bark, l.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), c = new THREE.Color();
      l.forEach(([x, y], i) => { const s = .75 + r() * .6; Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28); M.compose(new THREE.Vector3(x, this.local(x, y) - 600 - .1, -y), Q, new THREE.Vector3(s, s * (.9 + r() * .25), s)); im.setMatrixAt(i, M); tr?.setMatrixAt(i, M); im.setColorAt(i, c.setHSL(.17 + r() * .1, .1 + r() * .25, .7 + r() * .22)); });
      im.castShadow = q !== 'low'; this.group.add(im); this.own.push(im); this.lod.push({ m: im, n: l.length, near, far }); if (tr) { this.group.add(tr); this.own.push(tr); tr.castShadow = im.castShadow; this.lod.push({ m: tr, n: l.length }); }
    }
  }
  /** Street lights along main roads: posts plus night glow. */
  private lamps(d: TileJson, m: TerrainMaterials) {
    const P: number[] = []; for (const q of d.r) { if (q[0] > 6) continue; for (let i = 1; i + 3 < q.length; i += 2) { const ax = q[i] / 10, ay = q[i + 1] / 10, bx = q[i + 2] / 10, by = q[i + 3] / 10, L = Math.hypot(bx - ax, by - ay), w = ROADW[q[0]] / 2 + 1; for (let s = 12; s < L; s += 32) { const x = ax + (bx - ax) * s / L + (by - ay) / L * w, y = ay + (by - ay) * s / L - (bx - ax) / L * w; if (x > 0 && x < TS && y > 0 && y < TS && P.length < 360 && (this.clear?.(this.tx * TS + x, -(this.ty * TS + y)) ?? true)) P.push(x, y); } } }
    if (!P.length) return; const im = new THREE.InstancedMesh(m.lampGeo, m.lampMat, P.length / 2), M = new THREE.Matrix4(); for (let i = 0; i < P.length; i += 2) im.setMatrixAt(i / 2, M.makeTranslation(P[i], this.local(P[i], P[i + 1]) - 600, -P[i + 1])); this.group.add(im); this.own.push(im);
  }
  /** Set by TerrainManager: true when a world position is clear of the railway. */
  get clear() { return Tile.clearFn; } static clearFn?: (x: number, z: number) => boolean; /** True when a wall from a to b (world x, z) would foul a running line. */ static foul?: (ax: number, az: number, bx: number, bz: number) => boolean; private polys: THREE.Vector2[][] = [];
  /** Is this tile-local point inside a building? */
  built(x: number, y: number) { return this.polys.some(P => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (a.y > y !== b.y > y && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) c = !c; } return c; }); }
  /** Thin out trees and street lights with distance (metres to tile centre). */
  setDistance(d: number) { const k = d < 620 ? 1 : d < 1000 ? .7 : .4; for (const l of this.lod) { l.m.count = Math.ceil(l.n * k); if (l.near && l.far) l.m.geometry = d < 470 ? l.near : l.far; else l.m.visible = d < 700; } }
  dispose() { for (const o of this.own) o.dispose(); }
}

export class TerrainMaterials {
  walls: THREE.MeshStandardMaterial[]; roof = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92 }); readonly clearR = { value: 0 }; readonly wind = { value: 0 }; leaf: THREE.MeshStandardMaterial[]; bark: THREE.MeshStandardMaterial; grass: THREE.MeshStandardMaterial; trees: [THREE.BufferGeometry, THREE.BufferGeometry, THREE.BufferGeometry | null, number][]; lampGeo: THREE.BufferGeometry; lampMat: THREE.MeshStandardMaterial;
  /** Portal boxes cut out of the ground so tunnel mouths stay open: camera-relative centre + heading. */
  cuts = { value: [0, 1, 2, 3].map(() => new THREE.Vector4(1e6, 0, 1e6, 0)) }; cutDir = { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)) };
  constructor() {
    this.walls = [0, 1, 2, 3].map(k => { const t = facadeTex(k); return new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normal, roughnessMap: t.orm, metalnessMap: t.orm, metalness: 1, emissiveMap: t.glow, emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true, roughness: 1 }); });
    this.leaf = [false, true].map(p => new THREE.MeshStandardMaterial({ map: foliageTex(p), vertexColors: true, roughness: .95, alphaTest: .42, side: THREE.DoubleSide }));
    this.bark = new THREE.MeshStandardMaterial({ color: 0x6b5746, roughness: 1 }); this.grass = new THREE.MeshStandardMaterial({ map: grassTex(), roughness: 1, alphaTest: .4, side: THREE.DoubleSide });
    // Keep the painted normal on both faces, and let some light through the leaves.
    for (const m of [...this.leaf, this.grass]) { m.onBeforeCompile = s => { s.uniforms.clearR = this.clearR; s.uniforms.uWind = this.wind; s.vertexShader = 'uniform float uWind;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef USE_INSTANCING\n{ float ph = instanceMatrix[3].x * .21 + instanceMatrix[3].z * .17, w = sin(uWind * 1.3 + ph) + .45 * sin(uWind * 3.7 + ph * 2.3 + position.y); transformed.xz += vec2(.022, .015) * w * max(0., position.y); }\n#endif`); s.fragmentShader = 'uniform float clearR;\n' + s.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\nif(length(vViewPosition)<clearR*(.75+.5*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))))discard;').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ndiffuseColor.rgb*=1.12;'); }; m.customProgramCacheKey = () => 'leaf'; m.envMapIntensity = .5; }
    this.bark.onBeforeCompile = s => { s.uniforms.clearR = this.clearR; s.fragmentShader = 'uniform float clearR;\n' + s.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\nif(length(vViewPosition)<clearR)discard;'); };
    // Crowns are leaf cards scattered over an ellipsoid shell; normals point outwards so they shade like one mass.
    const crown = (n: number, rx: number, ry: number, y: number, size: number, seed: number, flat = 0) => {
      const r = rng(seed), P: number[] = [], N: number[] = [], U: number[] = [], C: number[] = [], I: number[] = [];
      for (let i = 0; i < n; i++) {
        const v = 1 - 2 * (i + .5) / n, a = i * 2.39996, q = Math.sqrt(1 - v * v), k = i % 4 === 0 ? .3 : .66 + r() * .22, c = new THREE.Vector3(Math.cos(a) * q * rx * k, y + v * ry * k * (v < 0 && flat ? .35 : 1), Math.sin(a) * q * rx * k), s = size * (.8 + r() * .5), e = new THREE.Euler((r() - .5) * 1.5, r() * 6.28, (r() - .5) * 1.2), X = new THREE.Vector3(1, 0, 0).applyEuler(e), Y = new THREE.Vector3(0, 1, 0).applyEuler(e), o = P.length / 3;
        for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = c.clone().addScaledVector(X, x * s).addScaledVector(Y, z * s * .85), m = p.clone().sub(new THREE.Vector3(0, y - ry * .4, 0)).normalize(), h = THREE.MathUtils.clamp((p.y - y) / ry * .5 + .5, 0, 1), sh = .5 + .55 * h; P.push(p.x, p.y, p.z); N.push(m.x, m.y, m.z); U.push(x * .5 + .5, z * .5 + .5); C.push(sh, sh, sh * .95); } I.push(o, o + 1, o + 2, o, o + 2, o + 3);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
    };
    const wood = (h: number, w: number, br: [number, number, number][]) => { const l: THREE.BufferGeometry[] = [new THREE.CylinderGeometry(w * .55, w, h, 7, 1, true).translate(0, h / 2, 0)]; for (const [a, t, len] of br) l.push(new THREE.CylinderGeometry(w * .2, w * .42, len, 5, 1, true).translate(0, len / 2, 0).rotateZ(t).rotateY(a).translate(0, h * .86, 0)); const o = mergeGeometries(l)!; l.forEach(g => g.dispose()); return o; };
    this.trees = [ // plane tree, round-headed pine or holm oak, shrub. [near crown, far crown, wood, leaf material]
      [crown(38, 2.6, 3, 5.8, 1.25, 1), crown(9, 2.2, 2.6, 5.8, 2.1, 1), wood(4, .19, [[0, .6, 2.6], [2.1, .7, 2.4], [4.2, .55, 2.7]]), 0], [crown(36, 3.1, 1.75, 5.4, 1.2, 2, 1), crown(8, 2.6, 1.5, 5.4, 2, 2, 1), wood(4.3, .22, [[.4, .9, 2.2], [2.6, .8, 2.3], [4.6, .95, 2.1]]), 1], [crown(9, 1.1, .7, .7, .75, 3, 1), crown(4, 1, .6, .7, 1, 3, 1), null, 0]];
    const post = new THREE.CylinderGeometry(.06, .1, 8, 5, 1, true).toNonIndexed().translate(0, 4, 0), arm = new THREE.BoxGeometry(1.5, .08, .08).toNonIndexed().translate(-.7, 8, 0), head = new THREE.BoxGeometry(.7, .1, .28).toNonIndexed().translate(-1.5, 7.95, 0);
    const vc = (g: THREE.BufferGeometry, a: number, e: number) => { g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => [a, a, a]).flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => [e, .5]).flat(), 2)); return g; };
    this.lampGeo = mergeGeometries([vc(post, .4, .1), vc(arm, .4, .1), vc(head, .9, .9)])!;
    this.lampMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: .3, emissive: 0xffffff, emissiveIntensity: 0, emissiveMap: canvas(8, 1, c => { c.fillStyle = '#000'; c.fillRect(0, 0, 4, 1); c.fillStyle = '#ffcf90'; c.fillRect(4, 0, 4, 1); }) });
  }
  ground(map: THREE.Texture) {
    const m = new THREE.MeshStandardMaterial({ map, roughness: 1, color: 0xb8b4aa });
    m.onBeforeCompile = s => {
      s.uniforms.uCut = this.cuts; s.uniforms.uDir = this.cutDir; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;varying vec2 vG;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;vG=position.xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;varying vec2 vG;float gH(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float gN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gH(i),gH(i+vec2(1,0)),f.x),mix(gH(i+vec2(0,1)),gH(i+vec2(1,1)),f.x),f.y);}uniform vec4 uCut[4];uniform vec4 uDir[4];').replace('#include <clipping_planes_fragment>', 'for(int i=0;i<4;i++){vec3 d=vW-uCut[i].xyz;float a=dot(d.xz,uDir[i].xy),l=dot(d.xz,vec2(-uDir[i].y,uDir[i].x));if(a>-1.&&a<45.&&l>uDir[i].z&&l<uDir[i].w&&d.y<uCut[i].w)discard;}\n#include <clipping_planes_fragment>')
        .replace('#include <map_fragment>', '#include <map_fragment>\n{float n=gN(vG*2.3)*.5+gN(vG*7.1)*.3+gN(vG*.31)*.2;float f=1.-smoothstep(25.,140.,length(vViewPosition));diffuseColor.rgb*=1.+(n-.5)*.75*f;}');
    }; m.customProgramCacheKey = () => 'ground'; return m;
  }
  night(n: number) { for (const w of this.walls) w.emissiveIntensity = n * .4; this.lampMat.emissiveIntensity = n * 7; }
}

export class Terrain {
  readonly group = new THREE.Group(); readonly mat = new TerrainMaterials(); private tiles = new Map<string, Tile | null>(); private avail = new Set<string>(); private ready: { k: string; tx: number; ty: number; d: TileJson }[] = []; far!: THREE.Mesh; private skyline!: THREE.Mesh; private origin = new THREE.Vector3(); private gen = 0;
  constructor(private q: Quality, readonly w: WorldJson) {
    for (const [x, y] of w.tiles) this.avail.add(`${x}_${y}`);
    const f = w.far, h = u16(f.h), p: number[] = [], c: number[] = [], ix: number[] = [], C = new THREE.Color(), near = new Set(this.avail);
    for (let j = 0; j < f.ny; j++) for (let i = 0; i < f.nx; i++) { const x = f.x0 + i * f.step, y = f.y0 + j * f.step, z = h[j * f.nx + i], t = near.has(`${Math.floor(x / TS)}_${Math.floor(y / TS)}`); p.push(x, z - (t ? 26 : 9), -y); const n = Math.sin(i * 12.9 + j * 78.2) * .5 + .5; C.set(z > 1700 ? '#8b8a83' : z > 1050 ? '#56603f' : z > 800 ? '#7c7b50' : n > .6 ? '#a5976d' : '#989066').multiplyScalar(.85 + n * .2); c.push(C.r, C.g, C.b); }
    for (let j = 0; j < f.ny - 1; j++) for (let i = 0; i < f.nx - 1; i++) { const a = j * f.nx + i; ix.push(a, a + 1, a + f.nx, a + 1, a + f.nx + 1, a + f.nx); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); this.far = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); this.far.frustumCulled = false; this.group.add(this.far);
    const sp: number[] = [], su: number[] = [], sc: number[] = [], sn: number[] = []; // tall skyline buildings (Cuatro Torres and friends)
    for (const b of w.sky) { const n = (b.length - 2) / 2, y0 = b[1] - 3, y1 = b[1] + b[0], c = b[0] > 150 ? [.62, .72, .8] : [.8, .74, .68]; let u = 0; for (let i = 0; i < n; i++) { const ax = b[2 + i * 2], ay = b[3 + i * 2], k = (i + 1) % n, bx = b[2 + k * 2], by = b[3 + k * 2], L = Math.hypot(bx - ax, by - ay) || 1, u1 = u + Math.max(1, Math.round(L / 3)) / 4, v = Math.round((y1 - y0) / 3) / 4, nx = (by - ay) / L, nz = (bx - ax) / L; sp.push(ax, y0, -ay, bx, y0, -by, bx, y1, -by, ax, y0, -ay, bx, y1, -by, ax, y1, -ay); su.push(u, 0, u1, 0, u1, v, u, 0, u1, v, u, v); for (let j = 0; j < 6; j++) { sn.push(nx, 0, nz); sc.push(...c); } u = u1; } }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(su, 2)); sg.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3)); sg.setAttribute('normal', new THREE.Float32BufferAttribute(sn, 3)); this.skyline = new THREE.Mesh(sg, this.mat.walls[2]); this.skyline.frustumCulled = false; this.group.add(this.skyline);
  }
  static async load(q: Quality) { return new Terrain(q, await loadJson('world.json')); }
  built(x: number, z: number) { const tx = Math.floor(x / TS), ty = Math.floor(-z / TS); return this.tiles.get(`${tx}_${ty}`)?.built(x - tx * TS, -z - ty * TS) ?? false; }
  height(x: number, z: number): number | null { const tx = Math.floor(x / TS), ty = Math.floor(-z / TS), t = this.tiles.get(`${tx}_${ty}`); return t ? t.local(x - tx * TS, -z - ty * TS) : null; }
  rebase(o: THREE.Vector3) { this.origin.copy(o); this.far.position.set(-o.x, -o.y, -o.z); this.skyline.position.copy(this.far.position); for (const t of this.tiles.values()) t?.group.position.subVectors(t.origin, o); }
  /** Load around a world position, biased towards travel; builds at most one tile per call unless `all`. */
  update(x: number, z: number, dx: number, dz: number, all = false): Promise<unknown> {
    const R = this.q === 'high' ? 1150 : this.q === 'medium' ? 850 : 600, cx = x + dx * R * .35, cz = z + dz * R * .35, want: [number, string, number, number][] = [], jobs: Promise<unknown>[] = [];
    for (let ty = Math.floor((-cz - R) / TS); ty <= Math.floor((-cz + R) / TS); ty++) for (let tx = Math.floor((cx - R) / TS); tx <= Math.floor((cx + R) / TS); tx++) { const k = `${tx}_${ty}`, d = Math.hypot((tx + .5) * TS - cx, (ty + .5) * TS + cz); if (this.avail.has(k) && !this.tiles.has(k) && d < R + 200) want.push([d, k, tx, ty]); }
    want.sort((a, b) => a[0] - b[0]);
    for (const [, k, tx, ty] of want.slice(0, all ? 99 : 2)) { this.tiles.set(k, null); const g = this.gen; jobs.push(this.pack(tx >> 2, ty >> 2).then(p => p[k]).then(d => { if (g === this.gen) this.ready.push({ k, tx, ty, d }); }).catch(() => { this.tiles.delete(k); })); }
    for (const t of this.tiles.values()) t?.setDistance(Math.hypot((t.tx + .5) * TS - x, (t.ty + .5) * TS + z));
    for (const [k, t] of this.tiles) if (t && Math.hypot((t.tx + .5) * TS - cx, (t.ty + .5) * TS + cz) > R + 800) { this.group.remove(t.group); t.dispose(); this.tiles.delete(k); }
    if (!all) this.build(1); return all ? Promise.all(jobs).then(() => this.build(99)) : Promise.resolve();
  }
  private packs = new Map<string, Promise<Record<string, TileJson>>>();
  private pack(x: number, y: number) {
    const k = `${x}_${y}`; let p = this.packs.get(k);
    if (!p) { p = loadJson(`packs/${k}.json`); p.catch(() => this.packs.delete(k)); this.packs.set(k, p); if (this.packs.size > 10) this.packs.delete(this.packs.keys().next().value!); }
    return p;
  }
  private build(n: number) { while (n-- > 0 && this.ready.length) { const { k, tx, ty, d } = this.ready.shift()!; if (!this.tiles.has(k)) continue; const t = new Tile(tx, ty, d, this.mat, this.q); t.group.position.subVectors(t.origin, this.origin); this.tiles.set(k, t); this.group.add(t.group); } }
  dispose() { this.gen++; for (const t of this.tiles.values()) t?.dispose(); this.tiles.clear(); this.group.removeFromParent(); }
}
