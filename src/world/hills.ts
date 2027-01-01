// The mountains round Madrid at their true height, with their woods. Meshes from tools/map/c8/sierra9.py (IGN MDT25 and MDT200, CC BY 4.0 scne.es); woods where ESA WorldCover has them.
import * as THREE from 'three';
import type { Quality } from '../types';
import { loadJson } from './load';
import { HAZE } from './air';
import { coverAt, eastCover, sierraColor, sierraMaterial } from './sierra';

const TS = 512, u16 = (s: string) => new Uint16Array(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer);
interface Part { x0: number; y0: number; step: number; n: number; v: string; t: string; /** Land cover, in the eastern part. */ cover?: { nx: number; c: string }; /** How far each corner goes down under tiles, in quarters of a metre. */ d: string }

/** One mesh. It goes just under the detailed tiles while they are there. */
class Hills {
  readonly group = new THREE.Group(); private geo: THREE.BufferGeometry[] = []; private pos: THREE.BufferAttribute; private y: Float32Array; private sink: Uint8Array; private on: Uint8Array; private at = new Map<string, number[]>(); private down = new Set<string>(); /** Height at every point of the net. */ readonly net: Float32Array;
  constructor(readonly d: Part, tiles: Set<string>, mat: THREE.Material) {
    const v = u16(d.v), ix = u16(d.t), n = v.length / 3, p = new Float32Array(n * 3), c = new Float32Array(n * 3), g = new THREE.BufferGeometry(), C = new THREE.Color(), S1 = d.n + 1; this.y = new Float32Array(n); this.on = new Uint8Array(n); this.sink = Uint8Array.from(atob(d.d), q => q.charCodeAt(0)); this.net = new Float32Array(S1 * S1);
    for (let i = 0; i < n; i++) { p[i * 3] = d.x0 + v[i * 3] * d.step; p[i * 3 + 1] = this.y[i] = v[i * 3 + 2] / 10; p[i * 3 + 2] = -(d.y0 + v[i * 3 + 1] * d.step); }
    for (let i = 0; i < ix.length; i += 3) { // heights between the corners
      const a = ix[i] * 3, b = ix[i + 1] * 3, e = ix[i + 2] * 3, ax = v[a], ay = v[a + 1], bx = v[b], by = v[b + 1], ex = v[e], ey = v[e + 1], D = (by - ey) * (ax - ex) + (ex - bx) * (ay - ey); if (!D) continue;
      for (let y = Math.min(ay, by, ey); y <= Math.max(ay, by, ey); y++) for (let x = Math.min(ax, bx, ex); x <= Math.max(ax, bx, ex); x++) { const s = ((by - ey) * (x - ex) + (ex - bx) * (y - ey)) / D, t = ((ey - ay) * (x - ex) + (ax - ex) * (y - ey)) / D; if (s > -1e-6 && t > -1e-6 && s + t < 1.000001) this.net[y * S1 + x] = (s * v[a + 2] + t * v[b + 2] + (1 - s - t) * v[e + 2]) / 10; }
    }
    g.setAttribute('position', (this.pos = new THREE.BufferAttribute(p, 3))); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeVertexNormals(); const N = g.attributes.normal;
    for (let i = 0; i < n; i++) { sierraColor(p[i * 3], -p[i * 3 + 2], this.y[i], 1 - N.getY(i), C); c[i * 3] = C.r; c[i * 3 + 1] = C.g; c[i * 3 + 2] = C.b; }
    for (let i = 0; i < ix.length; i += 3) { const q = [ix[i], ix[i + 1], ix[i + 2]]; if (!q.some(j => this.sink[j])) continue; const X = q.map(j => p[j * 3]), Y = q.map(j => -p[j * 3 + 2]); for (let a = Math.floor(Math.min(...X) / TS); a * TS < Math.max(...X); a++) for (let b = Math.floor(Math.min(...Y) / TS); b * TS < Math.max(...Y); b++) { const k = `${a}_${b}`; if (!tiles.has(k)) continue; let l = this.at.get(k); if (!l) this.at.set(k, (l = [])); l.push(...q); } }
    for (const [k, l] of this.at) this.at.set(k, [...new Set(l)]);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); this.group.name = 'sierra';
    // in squares, so that what lies behind the camera is not drawn
    const S: number[][] = [], W = 8, L = d.n * d.step / W; for (let i = 0; i < ix.length; i += 3) { const u = Math.min(W - 1, Math.floor(((p[ix[i] * 3] + p[ix[i + 1] * 3] + p[ix[i + 2] * 3]) / 3 - d.x0) / L)), w = Math.min(W - 1, Math.floor((-(p[ix[i] * 3 + 2] + p[ix[i + 1] * 3 + 2] + p[ix[i + 2] * 3 + 2]) / 3 - d.y0) / L)); (S[w * W + u] ??= []).push(ix[i], ix[i + 1], ix[i + 2]); }
    for (const l of S) { if (!l) continue; const f = new THREE.BufferGeometry(), B = new THREE.Box3(), V = new THREE.Vector3(); for (const n of ['position', 'normal', 'color']) f.setAttribute(n, g.attributes[n]); f.setIndex(new THREE.BufferAttribute(Uint16Array.from(l), 1)); for (const i of l) B.expandByPoint(V.fromArray(p, i * 3)); B.min.y -= 700; f.boundingBox = B; f.boundingSphere = B.getBoundingSphere(new THREE.Sphere()); this.geo.push(f); const m = new THREE.Mesh(f, mat); m.matrixAutoUpdate = true; this.group.add(m); }
  }
  /** Ground height, or NaN outside. */
  height(x: number, north: number) { const { d, net } = this, S = d.n + 1, u = (x - d.x0) / d.step, v = (north - d.y0) / d.step, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= d.n || j >= d.n) return NaN; const a = u - i, b = v - j, k = j * S + i; return (net[k] * (1 - a) + net[k + 1] * a) * (1 - b) + (net[k + S] * (1 - a) + net[k + S + 1] * a) * b; }
  /** Follows the tiles that are shown now. */
  update(shown: Map<string, unknown>) {
    let ch = false; const go = (k: string, s: 1 | -1) => { for (const i of this.at.get(k) ?? []) { this.on[i] += s; this.pos.setY(i, this.y[i] - (this.on[i] ? this.sink[i] / 4 : 0)); ch = true; } };
    for (const [k, t] of shown) if (t && !this.down.has(k)) { this.down.add(k); go(k, 1); } for (const k of this.down) if (!shown.get(k)) { this.down.delete(k); go(k, -1); } if (ch) this.pos.needsUpdate = true;
  }
  dispose() { for (const g of this.geo) g.dispose(); }
}

/** Eight crowns side by side: pines above, holm oaks below. Tiles sideways. */
function crowns() {
  const W = 1024, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H * 2; const g = c.getContext('2d', { willReadFrequently: true })!; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const blob = (x: number, y: number, a: number, b: number, l: number, y0: number, warm: number) => { g.fillStyle = `rgb(${(l * (.8 + warm)) | 0},${l | 0},${(l * .56) | 0})`; for (const o of [0, -W, W]) { g.save(); g.beginPath(); g.rect(0, y0, W, H); g.clip(); g.beginPath(); g.ellipse(x + o, y, a, b, 0, 0, 7); g.fill(); g.restore(); } };
  for (let i = 0; i < 8; i++) { // pines: trunk, then boughs from the dark foot to the lit top
    const x = i * 128 + 64 + (r() - .5) * 26, h = 88 + r() * 32, w = 46 + r() * 16, y0 = 0, flat = r() < .4; g.fillStyle = '#5b4635'; g.fillRect(x - 3, H - h * .6, 6, h * .6);
    for (let k = 0; k < 110; k++) { const t = k / 110, u = .22 + .78 * t, ww = w * (flat ? Math.sqrt(Math.max(.05, 1 - ((u - .72) / .5) ** 2)) : Math.pow(1.06 - u, .62)), a = r() * 6.28, e = Math.sqrt(r()), dx = Math.cos(a) * e * ww; blob(x + dx, y0 + H - h * u + (r() - .5) * 8, 5 + r() * 9, 4 + r() * 5, 46 + 62 * u * (.6 + .4 * r()) + dx * .22, y0, .03); }
    for (let k = 0; k < 16; k++) blob(i * 128 + r() * 128, y0 + H - r() * 34, 9 + r() * 12, 7 + r() * 9, 38 + r() * 24, y0, 0);
  }
  for (let i = 0; i < 8; i++) { // holm oaks: a broad dome on a short trunk
    const x = i * 128 + 64 + (r() - .5) * 22, h = 84 + r() * 34, w = 44 + r() * 14, y0 = H; g.fillStyle = '#4c4034'; g.fillRect(x - 5, y0 + H - h * .4, 10, h * .4);
    for (let k = 0; k < 100; k++) { const a = r() * 6.28, e = Math.sqrt(r()), dx = Math.cos(a) * e * w, up = .6 + Math.sin(a) * e * .36; blob(x + dx, y0 + H - h * up, 6 + r() * 9, 5 + r() * 7, 44 + 62 * up * (.6 + .4 * r()) + dx * .2, y0, .1); }
  }
  const I = g.getImageData(0, 0, W, H * 2), D = I.data; for (let i = 0; i < D.length; i += 4) if (D[i + 3] < 8) { D[i] = 58; D[i + 1] = 66; D[i + 2] = 38; D[i + 3] = 0; }
  const t = new THREE.DataTexture(new Uint8Array(D.buffer.slice(0)), W, H * 2, THREE.RGBAFormat); t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}

/** The woods: strips of trees that turn to the eye. Every 150 m square has up to 64 of them; the farther, the fewer and the wider, without jumps. Where each one stands is made up; where there is wood is not. */
class Woods {
  readonly group = new THREE.Group(); private quad = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0); private tex = crowns(); private mask: THREE.DataTexture; private mx: number; private my: number; private mw: number; private mh: number; private shown = new Set<string>(); private at = new Map<string, { m: THREE.Mesh | null; n: number; g?: THREE.InstancedBufferGeometry; per: number[] }>(); private org = { value: new THREE.Vector3() }; private mat: THREE.MeshLambertMaterial; private full: number; private reach: number; private least: number; private tick = 0;
  static readonly L = 2100;
  constructor(private parts: Hills[], tiles: [number, number][], private q: Quality) {
    const X = tiles.map(t => t[0]), Y = tiles.map(t => t[1]); this.mx = Math.min(...X); this.my = Math.min(...Y); this.mw = Math.max(...X) - this.mx + 1; this.mh = Math.max(...Y) - this.my + 1; this.mask = new THREE.DataTexture(new Uint8Array(this.mw * this.mh), this.mw, this.mh, THREE.RedFormat); this.mask.unpackAlignment = 1; this.mask.needsUpdate = true;
    this.full = q === 'high' ? 2900 : q === 'medium' ? 2350 : 1000; this.reach = q === 'high' ? 22000 : q === 'medium' ? 18000 : 12000; this.least = q === 'low' ? .8 : 1.3; this.group.name = 'woods';
    this.mat = new THREE.MeshLambertMaterial({ map: this.tex, alphaTest: .42 }); this.mat.onBeforeCompile = s => {
      s.uniforms.uMask = { value: this.mask }; s.uniforms.uOrg = this.org;
      s.vertexShader = 'attribute vec3 aAt; attribute vec4 aK; uniform sampler2D uMask; uniform vec3 uOrg; varying vec3 vTint; varying vec2 vS;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', `vec3 wA = ( modelMatrix * vec4( aAt, 1. ) ).xyz; vec2 wT = wA.xz - cameraPosition.xz; float wD = max( length( wT ), 1. );
        vec3 objectNormal = normalize( vec3( - wT.x / wD * .55, 1., - wT.y / wD * .55 ) );`).replace('#include <begin_vertex>', `float want = clamp( 64. * pow( ${this.full}. / wD, 2.2 ), ${this.least}, 64. ), rank = aK.x * 255., on = smoothstep( 0., 1., ( want - rank ) / ( .15 * want + .4 ) ) * ( 1. - smoothstep( ${(this.reach * .86).toFixed(1)}, ${this.reach}., wD ) );
        float lift = 1.2; vec2 tl = ( vec2( wA.x - uOrg.x, uOrg.z - wA.z ) / ${TS}. - vec2( ${this.mx}., ${this.my}. ) ) / vec2( ${this.mw}., ${this.mh}. ); if ( tl.x > 0. && tl.y > 0. && tl.x < 1. && tl.y < 1. && texture2D( uMask, tl ).r > .5 ) { on *= smoothstep( 700., 1000., wD ) * step( .5, aK.w * 255. ); lift = 1.5; }
        float away = smoothstep( 2500., 8000., wD ), pine = step( aK.y, .5 ), wide = clamp( 165. / sqrt( want ), 20., 105. ), one = pine > .5 ? 7.5 : 9., n = max( 1., floor( wide / one * ( .8 + .4 * aK.z ) + .5 ) ), tall = ( pine > .5 ? 16. : 9. ) * ( .75 + .5 * fract( aK.z * 7.3 ) ) * on * ( 1. + .4 * away );
        vec3 transformed = aAt + vec3( - wT.y / wD, 0., wT.x / wD ) * ( position.x * n * one * step( .02, on ) ) + vec3( 0., position.y * tall - lift - dot( wT, wT ) / 1.47e7, 0. );
        vMapUv = vec2( ( floor( aK.w * 8. ) + ( position.x + .5 ) * n ) / 8., pine > .5 ? mix( .496, .004, position.y ) : mix( .996, .504, position.y ) ); vS = vec2( abs( position.x ) * 2., position.y ); float hue = fract( aK.z * 13.7 ); vTint = mix( pine > .5 ? vec3( .68, .74, .8 ) : vec3( .95, .9, .85 ), pine > .5 ? vec3( .98, .9, .74 ) : vec3( 1.25, 1.12, .95 ), hue ) * mix( 1.1, 2.1, smoothstep( 1500., 7000., wD ) );`);
      s.fragmentShader = 'varying vec3 vTint; varying vec2 vS;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        { vec2 t = vMapUv * vec2( 1024., 256. ); float mip = max( 0., .5 * log2( max( dot( dFdx( t ), dFdx( t ) ), dot( dFdy( t ), dFdy( t ) ) ) ) ); diffuseColor.a *= ( 1. + mip * .2 ) * step( vS.y, 1. - .55 * vS.x * vS.x * vS.x ); diffuseColor.rgb *= vTint; }`).replace('#include <fog_fragment>', HAZE);
    };
  }
  /** Strips of one square, best first, `n` for each 150 m. */
  private fill(cx: number, cy: number, n: number) {
    const L = Woods.L, S = 150, N = L / S, x0 = cx * L, y0 = cy * L, p: number[] = [], k: number[] = [], per: number[] = [], part = this.parts.filter(h => h.d.step === 100), H = (x: number, y: number) => { for (const h of part) { const z = h.height(x, y); if (z === z) return z; } return NaN; }; let lo = 1e9, hi = -1e9;
    const hash = (a: number, b: number, c: number) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 2147483629 | 1); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    for (let e = 0; e < n; e++) { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const I = cx * N + i, J = cy * N + j, f = (hash(I, J, 999) * 4) | 0; let u = 0, v = 0; for (let b = 0; b < 3; b++) { const q = ((e >> (2 * b)) & 3) ^ f; u += (q & 1) / (2 << b); v += (q >> 1) / (2 << b); }
      const x = x0 + (i + u + hash(I, J, e * 5 + 1) / 8) * S, y = y0 + (j + v + hash(I, J, e * 5 + 2) / 8) * S, c = coverAt(x + (hash(I, J, e * 5 + 3) - .5) * 130, y + (hash(I, J, e * 5 + 4) - .5) * 130); if (c < 0) continue;
      const r = hash(I, J, e * 5 + 5); if (r > (c === 1 ? 1 : c === 2 ? .34 : c === 5 ? .3 : c === 4 ? .02 : .07)) continue; const z = H(x, y); if (!(z > 0)) continue;
      const g = hash(J, I, e * 3 + 1), top = (z - 1720) / 230; if (g < top || (c === 2 && z > 1150 && r > .08)) continue; const pine = c === 1 && z + (hash(I >> 2, J >> 2, 5) - .5) * 180 + (g - .5) * 120 > 960;
      p.push(x - x0, z, -(y - y0)); k.push(e, pine ? 0 : 255, (hash(J, I, e * 3 + 2) * 255) | 0, c === 5 ? 0 : 1 + ((g * 254) | 0)); lo = Math.min(lo, z); hi = Math.max(hi, z);
    } per.push(p.length / 3); }
    if (!p.length) return null; const G = new THREE.InstancedBufferGeometry(); G.index = this.quad.index; for (const a of ['position', 'normal', 'uv']) G.setAttribute(a, this.quad.attributes[a]); G.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(p), 3)); G.setAttribute('aK', new THREE.InstancedBufferAttribute(new Uint8Array(k), 4, true));
    G.boundingBox = new THREE.Box3(new THREE.Vector3(0, lo - 50, -L), new THREE.Vector3(L, hi + 25, 0)); G.boundingSphere = G.boundingBox.getBoundingSphere(new THREE.Sphere()); return { G, per };
  }
  rebase(o: THREE.Vector3) { this.group.position.set(-o.x, -o.y, -o.z); this.org.value.copy(this.group.position); }
  /** Makes at most one square for each call, or all of them. */
  update(shown: Map<string, unknown>, x: number, z: number, all = false) { this.step(shown, x, z, all); if (all) for (let i = 0; i < 400 && this.step(shown, x, z, true); i++); }
  private step(shown: Map<string, unknown>, x: number, z: number, all: boolean) {
    const d = this.mask.image.data as Uint8Array, put = (k: string, v: number) => { const [a, b] = k.split('_'); d[(+b - this.my) * this.mw + +a - this.mx] = v; this.mask.needsUpdate = true; };
    for (const [k, t] of shown) if (t && !this.shown.has(k)) { this.shown.add(k); put(k, 255); } for (const k of this.shown) if (!shown.get(k)) { this.shown.delete(k); put(k, 0); }
    const L = Woods.L, R = this.reach, y = -z, C = Math.floor(x / L), D = Math.floor(y / L), k = Math.ceil(R / L), want = (e: number) => 64 * Math.pow(this.full / Math.max(e, 1), 2.2); let best = 1e9, job: [number, number, number] | null = null;
    if (!all && this.tick++ % 3) return false;
    for (let j = D - k; j <= D + k; j++) for (let i = C - k; i <= C + k; i++) {
      const e = Math.hypot(Math.max(i * L - x, 0, x - (i + 1) * L), Math.max(j * L - y, 0, y - (j + 1) * L)), id = `${i}_${j}`, a = this.at.get(id); if (e > R) { if (a && e > R + L) { this.drop(a); this.at.delete(id); } continue; }
      const w = want(e), n = w > 15 ? 64 : w > 3.6 ? 16 : 4; if ((!a || a.n < n) && e < best) { best = e; job = [i, j, n]; }
      if (a?.g) { const s = Math.min(a.n, Math.ceil(Math.max(this.least, w)) + 1); a.g.instanceCount = a.per[s - 1]; if (a.n === 64 && w < 12) { this.drop(a); this.at.delete(id); } }
    }
    for (const [id, a] of this.at) { const [i, j] = id.split('_').map(Number); if (Math.max(Math.abs(i - C), Math.abs(j - D)) > k + 1) { this.drop(a); this.at.delete(id); } }
    if (!job) return false; const [i, j, n] = job, id = `${i}_${j}`, old = this.at.get(id); if (old) this.drop(old); const f = this.fill(i, j, n); let m: THREE.Mesh | null = null; if (f) { m = new THREE.Mesh(f.G, this.mat); m.position.set(i * L, 0, -j * L); m.updateMatrixWorld(); this.group.add(m); f.G.instanceCount = f.per[n - 1]; } this.at.set(id, { m, n, g: f?.G, per: f?.per ?? [] }); return true;
  }
  private drop(a: { m: THREE.Mesh | null; g?: THREE.InstancedBufferGeometry }) { if (a.m) this.group.remove(a.m); if (a.g) { a.g.index = null; for (const n of ['position', 'normal', 'uv']) a.g.deleteAttribute(n); a.g.dispose(); } }
  dispose() { for (const a of this.at.values()) this.drop(a); this.at.clear(); this.quad.dispose(); this.tex.dispose(); this.mask.dispose(); this.mat.dispose(); }
}

/** Distant silhouettes only. WorldCover identifies urban areas, not individual houses.
 * Never overlap the surveyed tiles. Batch 12 x 12 land-cover cells per draw. */
class Towns {
  readonly group = new THREE.Group();
  private geo = new THREE.BoxGeometry(1, 1, 1);
  private mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  private blocks = new Map<number, THREE.InstancedMesh | null>();
  private last = NaN;
  constructor(private parts: Hills[], private tiles: Set<string>, private radius: number) {
    const n = this.geo.attributes.normal, colors = [];
    for (let i = 0; i < n.count; i++) colors.push(...(n.getY(i) > 0 ? [.68,.61,.58] : [1,1,1]));
    this.geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  }
  private build(a: number, b: number) {
    const dummy = new THREE.Object3D(), tint = new THREE.Color();
    const matrices: THREE.Matrix4[] = [], colors: THREE.Color[] = [];
    let seed = (a * 7919 + b * 104729) | 0;
    const random = () => ((seed = Math.imul(1664525, seed) + 1013904223 | 0) >>> 0) / 4294967296;
    for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) {
      const x = a*1800 + i*150 + 75, y = b*1800 + j*150 + 75;
      if (coverAt(x, y) !== 5) continue;
      const theta = random() * 1.57, c = Math.cos(theta), s = Math.sin(theta);
      for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) {
        const X = x + (u*c - v*s)*37, Y = y + (u*s + v*c)*37;
        const tx = Math.floor(X/512), ty = Math.floor(Y/512);
        if (this.tiles.has(tx+'_'+ty) || Math.abs(X-tx*512-256)>236 || Math.abs(Y-ty*512-256)>236) continue;
        let h = NaN;
        for (const p of this.parts) { h = p.height(X,Y); if (Number.isFinite(h)) break; }
        if (!Number.isFinite(h) || h > 1170) continue;
        const urban = h < 800 && Math.abs(X) < 18000, height = 6 + 3 * Math.floor(random()*(urban ? 7 : 2));
        dummy.scale.set(12 + random()*13, height+6, 10 + random()*10);
        dummy.position.set(X-a*1800, h + (height-6)/2, b*1800-Y);
        dummy.rotation.y = theta; dummy.updateMatrix();
        matrices.push(dummy.matrix.clone());
        colors.push(tint.set(random()<.5 ? 0xb3927e : 0xc3b7a5).multiplyScalar(.68 + random()*.29).clone());
      }
    }
    if (!matrices.length) return null;
    const m = new THREE.InstancedMesh(this.geo, this.mat, matrices.length);
    matrices.forEach((v,i)=>{m.setMatrixAt(i,v); m.setColorAt(i,colors[i]);});
    m.position.set(a*1800,0,-b*1800); this.group.add(m); return m;
  }
  update(x: number, z: number) {
    const cx = Math.floor(x/1800), cy = Math.floor(-z/1800), key = cx*65536+cy;
    if (key === this.last) return;
    let next = Infinity, job: number[] = [];
    for (const [k,m] of this.blocks) {
      const a = Math.round(k/65536), b = k-a*65536;
      if (Math.hypot(a-cx,b-cy) > this.radius+1) { m?.removeFromParent(); m?.dispose(); this.blocks.delete(k); }
    }
    for (let a = cx-4; a <= cx+4; a++) for (let b = cy-4; b <= cy+4; b++) {
      const d = Math.hypot(a-cx,b-cy);
      if (d <= this.radius && d < next && !this.blocks.has(a*65536+b)) { next=d; job=[a,b]; }
    }
    if (job.length) this.blocks.set(job[0]*65536+job[1],this.build(job[0],job[1]));
    else this.last = key;
  }
  dispose() { for (const m of this.blocks.values()) m?.dispose(); this.geo.dispose(); this.mat.dispose(); }
}

/** All of it. Terrain makes one, tells it which tiles are shown, and leaves its own coarse mesh out wherever `covers` says so. */
export class Sierra {
  readonly group = new THREE.Group(); private hills: Hills[]; private mat: THREE.Material; private woods: Woods; private towns?: Towns;
  constructor(parts: Part[], tiles: [number, number][], q: Quality) { for (const p of parts) if (p.cover) eastCover(p.cover); this.mat = sierraMaterial(q); const T = new Set(tiles.map(([x, y]) => `${x}_${y}`)); this.hills = parts.map(p => new Hills(p, T, this.mat)); if (q !== 'low') { this.towns = new Towns(this.hills, T, q === 'high' ? 3.6 : 2.8); this.group.add(this.towns.group); } this.woods = new Woods(this.hills, tiles, q); this.group.add(...this.hills.map(h => h.group), this.woods.group); }
  static async load(q: Quality) { const l = q === 'low' ? '_low' : ''; return (await Promise.all([`sierra${l}`, `sierra_e${l}`, 'sierra_n', 'sierra_s'].map(n => loadJson<Part>(n + '.json').catch(() => null)))).filter(p => p !== null); }
  /** Whether a square, by its west, south, east and north sides in world metres, lies on these meshes. */
  static covers(parts: Part[], w: number, s: number, e: number, n: number) { return parts.some(p => w >= p.x0 && e <= p.x0 + p.n * p.step && s >= p.y0 && n <= p.y0 + p.n * p.step); }
  rebase(o: THREE.Vector3) { for (const h of this.hills) h.group.position.set(-o.x, -o.y, -o.z); this.woods.rebase(o); this.towns?.group.position.copy(o).negate(); }
  /** x and z of the train in world metres; `shown` has the tiles by "x_y", with something false while they load. */
  update(shown: Map<string, unknown>, x: number, z: number, all = false) { for (const h of this.hills) h.update(shown); this.woods.update(shown, x, z, all); this.towns?.update(x,z); }
  dispose() { for (const h of this.hills) h.dispose(); this.woods.dispose(); this.towns?.dispose(); this.mat.dispose(); this.group.removeFromParent(); }
}
export type SierraParts = Part[];
