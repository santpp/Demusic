// The Monastery of San Lorenzo de El Escorial, on the footprint and orientation in Overture Maps (208 x 163 m, turned 12.15 degrees).
// Heights: IGN 5 m terrain model for the ground; 95 m from church floor to the top of the dome's cross; 55 m corner towers.
import { fine } from './texq';
import * as THREE from 'three';
import type { Quality } from '../types';
import { canvas, rng } from './textures';

type V = [number, number, number]; type R4 = [number, number, number, number];
/** World metres (east, north) of the middle of the building, and its turn. */
const CX = -37928.77, CY = 16588.63, TURN = -12.1479 * Math.PI / 180, BASE = 1024;
const local = (x: number, n: number) => { const c = Math.cos(TURN), s = Math.sin(TURN), dx = x - CX, dy = n - CY; return [dx * c + dy * s, -dx * s + dy * c]; };
/** World metres east and north: true where this model stands, so that the city leaves its own buildings out. */
export const isMonasterio = (x: number, north: number) => { const [a, b] = local(x, north); return a > -163 && a < 112 && b > -135 && b < 106; };

/* One texture, 14.4 m wide and 80 m high, in bands, so that a whole landmark is one draw call. */
export const ATLAS = { w: 14.4, h: 80, face: 0, tower: 24, plain: 36, arc: 48, slate: 64, flat: 78.5 };
let atlas: THREE.Texture | undefined;
const atlasTex = (q: Quality) => atlas ??= canvas(fine(1024, 512, 512), fine(2048, 1024, 1024), c => {
  const W = c.canvas.width, H = c.canvas.height, r = rng(1584), px = W / ATLAS.w, py = H / ATLAS.h, box = (x: number, y: number, w: number, h: number, s: string) => { c.fillStyle = s; c.fillRect(x * px, H - (y + h) * py, w * px, h * py); };
  box(0, 0, ATLAS.w, ATLAS.h, '#d9ccb2');
  for (let y = 0, j = 0; y < 64; y += .5, j++) for (let x = -(j % 2) * .6; x < ATLAS.w; x += 1.2) { const k = 205 + r() * 26, w = r() < .2 ? -12 : 0; box(x + .015, y + .015, 1.17, .47, `rgb(${k + 8 + w | 0},${k - 5 + w | 0},${k - 32 + w | 0})`); }
  const win = (x: number, y: number, w: number, h: number, big = false) => { box(x - w / 2 - .24, y - .22, w + .48, h + .46, '#dfd3ba'); box(x - w / 2 - .24, y - .3, w + .48, .1, '#8d8371'); box(x - w / 2, y, w, h, '#2b3134'); box(x - w / 2, y + h - .28, w, .28, '#191c1d'); if (big) { box(x - .03, y, .07, h, '#7f8078'); for (let k = 1; k < 4; k++) box(x - w / 2, y + h * k / 4, w, .05, '#6d6f69'); } };
  const band = (y: number, h = .42) => { box(0, y, ATLAS.w, h, '#e3d8bf'); box(0, y - .13, ATLAS.w, .13, '#8f8470'); };
  // Facade, measured down from the eaves at 24 m: attic lights, three rows of windows and the basement, as on the south front.
  for (let i = 0; i < 4; i++) { const x = 1.8 + i * 3.6; win(x, 21.7, 1, 1); win(x, 16.7, 1.15, 2.1, true); win(x, 13.2, 1.15, 1.8, true); win(x, 8.6, 1.3, 2.5, true); win(x, 6.3, .9, .8); }
  band(23.3, .7); band(15.6, .32); band(5.5, .4);
  // Corner towers above the main eaves: three rows of small windows, four bays across.
  for (let i = 0; i < 4; i++) for (const y of [1.3, 5, 8.6]) win(1.8 + i * 3.6, 24 + y, 1.05, 1.6, true); band(24 + 7.2, .3); band(24 + 11.3, .7);
  // Cloister: two storeys of arches.
  for (let i = 0; i < 3; i++) for (const y of [48.2, 55.2]) { const x = 2.4 + i * 4.8; c.fillStyle = '#4a463d'; c.beginPath(); c.ellipse(x * px, H - (y + 3.6) * py, 1.55 * px, 1.55 * py, 0, 0, 7); c.fill(); box(x - 1.55, y, 3.1, 3.6, '#4a463d'); box(x - 1.55, y, 3.1, 1, '#b5aa94'); box(x + 2.05, y - .2, .7, 6, '#e4d9c1'); } band(54.3); band(61.4, .6); box(0, 62, ATLAS.w, 2, '#d9ccb2');
  // Slates in courses.
  box(0, 64, ATLAS.w, 14.4, '#5a6068'); for (let y = 64, j = 0; y < 78.3; y += .28, j++) for (let x = -(j % 2) * .2; x < ATLAS.w; x += .4) { const k = r() * 34; box(x + .01, y + .02, .38, .25, `rgb(${104 + k | 0},${111 + k | 0},${121 + k | 0})`); }
  box(0, 78.3, ATLAS.w, 1.7, '#ffffff');
}, { repeat: true, aniso: 8 });

/** Fog that thins the way clear mountain air does: far slopes stay blue and visible instead of fading into the sky. */
/** How far the ground at a point sinks below the level of the eye: the round Earth less ordinary refraction. Same rule in the mesh's shader, sierra.ts. */
export const earthDrop = (p: THREE.Vector3, eye: THREE.Vector3) => ((p.x - eye.x) ** 2 + (p.z - eye.z) ** 2) / 1.47e7;
export const HAZE = '#ifdef USE_FOG\nfloat hzF = 1.0 - exp( - max( 0., vFogDepth - fogNear ) / ( fogFar * 1.15 ) ); hzF = min( hzF, mix( 1., .7, smoothstep( 5000., 15000., fogFar ) ) ); /* on a clear day even the farthest range stays a blue outline */ gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor * mix( vec3( .74, .87, 1.0 ), vec3( 1. ), hzF * hzF * mix( 1., .5, smoothstep( 5000., 15000., fogFar ) ) ), hzF );\n#endif';
/** Granite and slate; `glow` in each vertex is how much floodlight falls there. */
export const nightLight = { value: 0 };
export function stoneMaterial(q: Quality) {
  const m = new THREE.MeshStandardMaterial({ map: atlasTex(q), color: new THREE.Color(.72, .66, .575), vertexColors: true, roughness: .86 });
  m.onBeforeCompile = s => {
    s.uniforms.uLit = nightLight; s.vertexShader = 'attribute float glow; varying float vGlow; varying vec3 vAt;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow; vAt = position;');
    s.fragmentShader = `uniform float uLit; varying float vGlow; varying vec3 vAt;
      float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
      float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
      ` + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= .86 + .28 * mix( n3( vAt * .07 ), n3( vAt * vec3( .9, .12, .9 ) ), .45 );')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3( 1., .66, .34 ) * vGlow * uLit;').replace('#include <fog_fragment>', HAZE);
  };
  return m;
}
const ORDERS = 8;
/** Collects walls, roofs and turned pieces into one mesh. Coordinates: x along, n across (north side positive), h up. */
export class Cantera {
  private p: number[] = []; private n: number[] = []; private u: number[] = []; private c: number[] = []; private g: number[] = []; tint: V = [1, 1, 1]; glow = 0;
  /** Slate: greys set by hand over the slate band. */ static SLATE: V = [.95, .95, 1.02];
  get tris() { return this.p.length / 9; }
  private v(a: V, b: V, c: V, ua: number[], nn: THREE.Vector3[] | V, col = this.tint) {
    const A = new THREE.Vector3(...a), e = new THREE.Vector3(...b).sub(A), f = new THREE.Vector3(...c).sub(A), k = e.cross(f), flat = !(nn[0] instanceof THREE.Vector3), want = flat ? new THREE.Vector3(...(nn as V)) : (nn as THREE.Vector3[])[0].clone().add((nn as THREE.Vector3[])[1]).add((nn as THREE.Vector3[])[2]); if (k.lengthSq() < 1e-8) return;
    const o = k.dot(want) < 0 ? [0, 2, 1] : [0, 1, 2], P = [a, b, c]; k.normalize(); if (k.dot(want) < 0) k.negate();
    for (const i of o) { const w = flat ? k : (nn as THREE.Vector3[])[i]; this.p.push(...P[i]); this.n.push(w.x, w.y, w.z); this.u.push(ua[i * 2] / ATLAS.w, ua[i * 2 + 1] / ATLAS.h); this.c.push(...col); this.g.push(this.glow); }
  }
  /** Quad a-b-c-d with texture metres at each corner, facing `n`. */
  quad(a: V, b: V, c: V, d: V, uv: number[], n: V, col?: V) { this.v(a, b, c, uv.slice(0, 6), n, col); this.v(a, c, d, [uv[0], uv[1], ...uv.slice(4)], n, col); }
  tri(a: V, b: V, c: V, uv: number[], n: V, col?: V) { this.v(a, b, c, uv, n, col); }
  /** Wall from (x0,n0) to (x1,n1), facing right of that direction. `top` is the texture height at the top edge. */
  wall(x0: number, n0: number, x1: number, n1: number, h0: number, h1: number, top: number, low: number, col?: V, bay = 3.6) {
    const L = Math.hypot(x1 - x0, n1 - n0), N: V = [(n1 - n0) / L, 0, (x1 - x0) / L], U = Math.max(1, Math.round(L / bay)) * bay; let t = h1, k = 0;
    while (t > h0 + .01 && k++ < 12) { const b = Math.max(h0, t - (top - low)), v0 = top - (t - b); this.quad([x0, b, -n0], [x1, b, -n1], [x1, t, -n1], [x0, t, -n0], [0, v0, U, v0, U, top, 0, top], N, col); t = b; }
  }
  plain(x0: number, n0: number, x1: number, n1: number, h0: number, h1: number, col?: V) { this.wall(x0, n0, x1, n1, h0, h1, 47.9, 36.1, col, 1.2); }
  /** Four walls. */
  box([x0, n0, x1, n1]: R4, h0: number, h1: number, kind: 'face' | 'tower' | 'plain' | 'arc' = 'plain', col?: V) {
    const [t, l, b] = { face: [23.95, 2, 3.6], tower: [35.95, 24.05, 3.6], plain: [47.9, 36.1, 1.2], arc: [61.95, 48.05, 4.8] }[kind];
    this.wall(x0, n0, x1, n0, h0, h1, t, l, col, b); this.wall(x1, n0, x1, n1, h0, h1, t, l, col, b); this.wall(x1, n1, x0, n1, h0, h1, t, l, col, b); this.wall(x0, n1, x0, n0, h0, h1, t, l, col, b);
  }
  /** Walls of a courtyard, facing in. */
  court([x0, n0, x1, n1]: R4, h0: number, h1: number, kind: 'arc' | 'face') { const t = kind === 'arc' ? 61.95 : 23.95, l = kind === 'arc' ? 48.05 : 2, b = kind === 'arc' ? 4.8 : 3.6, dim = this.tint.map(c => c * .82) as V; this.wall(x1, n0, x0, n0, h0, h1, t, l, dim, b); this.wall(x1, n1, x1, n0, h0, h1, t, l, dim, b); this.wall(x0, n1, x1, n1, h0, h1, t, l, dim, b); this.wall(x0, n0, x0, n1, h0, h1, t, l, dim, b); }
  /** Flat top; plain stone unless slate. */
  top([x0, n0, x1, n1]: R4, h: number, slate = false, col?: V) { const v = slate ? 64.2 : 36.2, k = slate ? 13.5 : 11; for (let a = n0; a < n1 - .01; a += k) { const b = Math.min(n1, a + k); this.quad([x0, h, -a], [x1, h, -a], [x1, h, -b], [x0, h, -b], [0, v, x1 - x0, v, x1 - x0, v + b - a, 0, v + b - a], [0, 1, 0], col ?? (slate ? Cantera.SLATE : undefined)); } }
  /** Slate slope: eaves edge e0-e1, ridge edge r0-r1. */
  slope(e0: V, e1: V, r1: V, r0: V, up: V) { const L = Math.hypot(e1[0] - e0[0], e1[2] - e0[2]), d = new THREE.Vector3(e1[0] - e0[0], 0, e1[2] - e0[2]).divideScalar(L || 1), a = (p: V) => (p[0] - e0[0]) * d.x + (p[2] - e0[2]) * d.z, s = (p: V) => { const k = a(p); return 64.2 + Math.min(13.9, Math.hypot(p[0] - e0[0] - d.x * k, p[1] - e0[1], p[2] - e0[2] - d.z * k)); }; this.quad(e0, e1, r1, r0, [e0, e1, r1, r0].flatMap(p => [a(p), s(p)]), up, Cantera.SLATE); }
  /** Pitched roof. `along` x or n; ridge where given across; ends hipped by that many metres (0: gable walls). */
  roof([x0, n0, x1, n1]: R4, h: number, ridge: number, along: 'x' | 'n', o: { at?: number; h0?: number; h1?: number; over?: number } = {}) {
    const g = o.over ?? .45, S = (l: number, w: number, y: number): V => along === 'x' ? [l, y, -w] : [w, y, -l], [l0, l1, w0, w1] = along === 'x' ? [x0, x1, n0, n1] : [n0, n1, x0, x1], c = o.at ?? (w0 + w1) / 2, a = o.h0 ?? 0, b = o.h1 ?? 0, D = (l: number, w: number): V => along === 'x' ? [l, .4, -w] : [w, .4, -l];
    const L0 = l0 - (a ? g : 0), L1 = l1 + (b ? g : 0), dr = h - g * .6, r0 = S(l0 + a, c, ridge), r1 = S(l1 - b, c, ridge); this.slope(S(L0, w0 - g, dr), S(L1, w0 - g, dr), r1, r0, D(0, -1)); this.slope(S(L0, w1 + g, dr), S(L1, w1 + g, dr), r1, r0, D(0, 1));
    for (const [l, k, r, L] of [[l0, a, r0, L0], [l1, b, r1, L1]] as [number, number, V, number][]) { const s = l === l0 ? -1 : 1; if (k) this.slope(S(L, w0 - g, dr), S(L, w1 + g, dr), r, r, D(s, 0)); else this.tri(S(l, w0, h), S(l, w1, h), S(l, c, ridge), [0, 37, w1 - w0, 37, c - w0, 37 + Math.min(10, ridge - h)], D(s, 0)); }
  }
  /** Projecting stone course round a rectangle. */
  cornice([x0, n0, x1, n1]: R4, h: number, t = .7, o = .55) { const r: R4 = [x0 - o, n0 - o, x1 + o, n1 + o]; this.box(r, h - t, h); this.ring(r, [x0, n0, x1, n1], h, 1); this.ring(r, [x0, n0, x1, n1], h - t, -1); }
  private ring(a: R4, b: R4, h: number, up: number) { const P: [number, number][] = [[a[0], a[1]], [a[2], a[1]], [a[2], a[3]], [a[0], a[3]]], Q: [number, number][] = [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad([P[i][0], h, -P[i][1]], [P[j][0], h, -P[j][1]], [Q[j][0], h, -Q[j][1]], [Q[i][0], h, -Q[i][1]], [0, 37, 9, 37, 9, 37.5, 0, 37.5], [0, up, 0]); } }
  /** Turned piece: [radius, height] from the bottom up. `shade` may darken a patch (openings between columns). seg 4 with flat faces makes square spires. */
  lathe(x: number, n: number, pr: [number, number][], seg: number, o: { shade?: (i: number, h: number) => V | undefined; smooth?: boolean; band?: number; phase?: number; /** Broken outline, for rock. */ rough?: number } = {}) {
    const v0 = o.band ?? 37, ph = o.phase ?? 0; for (let k = 0; k + 1 < pr.length; k++) { const [r0, h0] = pr[k], [r1, h1] = pr[k + 1], sl = new THREE.Vector2(h1 - h0, r0 - r1).normalize(), len = Math.min(v0 > 78 ? .8 : 9.5, Math.hypot(h1 - h0, r1 - r0)); for (let i = 0; i < seg; i++) {
      const a = (i + ph) / seg * Math.PI * 2, b = (i + 1 + ph) / seg * Math.PI * 2, P = (t: number, r: number, h: number): V => { if (o.rough) { const j = Math.round(t * seg / 6.2832) % seg, w = Math.sin(j * 91.7 + h * 3.1) * 43.7, q = Math.sin(j * 17.3 + h * 7.7) * 21.3; r *= 1 + (w - Math.floor(w) - .5) * o.rough; h += (q - Math.floor(q) - .5) * r * o.rough * .35; } return [x + Math.cos(t) * r, h, -n - Math.sin(t) * r]; }, N = (t: number) => new THREE.Vector3(Math.cos(t) * sl.x, sl.y, -Math.sin(t) * sl.x), m = (a + b) / 2, na = o.smooth === false ? N(m) : N(a), nb = o.smooth === false ? N(m) : N(b), col = o.shade?.(i, (h0 + h1) / 2) ?? this.tint, U = 1.2 * i, U1 = U + 1.2;
      this.v(P(a, r0, h0), P(b, r0, h0), P(b, r1, h1), [U, v0, U1, v0, U1, v0 + len], [na, nb, nb], col); this.v(P(a, r0, h0), P(b, r1, h1), P(a, r1, h1), [U, v0, U1, v0 + len, U, v0 + len], [na, nb, na], col);
    } }
  }
  /** The mesh, with its triangles ordered from far to near for eight directions of view: at several kilometres the depth buffer can't tell a wall from the one behind it, and then the last one drawn wins. */
  build(mat: THREE.Material) {
    const g = new THREE.BufferGeometry(), N = this.p.length / 9, A = (a: number[], k: number) => new THREE.Float32BufferAttribute(a, k); g.setAttribute('position', A(this.p, 3)); g.setAttribute('normal', A(this.n, 3)); g.setAttribute('uv', A(this.u, 2)); g.setAttribute('color', A(this.c, 3)); g.setAttribute('glow', A(this.g, 1)); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat), P = this.p, sets: (THREE.BufferAttribute | undefined)[] = []; let cur = -1;
    m.userData.face = (dx: number, dz: number) => { const k = ((Math.round(Math.atan2(dz, dx) / (Math.PI * 2) * ORDERS) % ORDERS) + ORDERS) % ORDERS; if (k === cur) return; cur = k; if (!sets[k]) { const a = k / ORDERS * Math.PI * 2, ex = Math.cos(a), ez = Math.sin(a), d = new Float32Array(N), id = Array.from({ length: N }, (_, i) => i); for (let i = 0; i < N; i++) { const o = i * 9; d[i] = (P[o] + P[o + 3] + P[o + 6]) * ex + (P[o + 2] + P[o + 5] + P[o + 8]) * ez + (P[o + 1] + P[o + 4] + P[o + 7]) * .04; } id.sort((a, b) => d[a] - d[b]); const ix = N * 3 > 65535 ? new Uint32Array(N * 3) : new Uint16Array(N * 3); id.forEach((t, i) => { ix[i * 3] = t * 3; ix[i * 3 + 1] = t * 3 + 1; ix[i * 3 + 2] = t * 3 + 2; }); sets[k] = new THREE.BufferAttribute(ix, 1); } g.setIndex(sets[k]!); };
    return m;
  }
}

const DARK: V = [.17, .17, .17], LEAD: V = [.36, .39, .45], GOLD: V = [.5, .42, .22];
function escorial(k: Cantera, near: boolean) {
  const Z = (alt: number) => alt - BASE, E = Z(1043.6), Rg = Z(1049), LOW = Z(1019), CT = Z(1027.4), WK = Z(1040.6), seg = near ? 48 : 20;
  const wing = (r: R4, along: 'x' | 'n', at?: number, e = E, rg = Rg, h0 = 0, h1 = 0) => { k.box(r, LOW, e, 'face'); k.roof(r, e, rg, along, { at, h0, h1 }); if (near) k.cornice(r, e, .55, .4); };
  const ball = (x: number, n: number, h: number, r: number, col?: V) => k.lathe(x, n, [[0, h - r], [r * .8, h - r * .6], [r, h], [r * .8, h + r * .6], [0, h + r]], near ? 10 : 5, { band: col ? 78.6 : 37, shade: col ? () => col : undefined });
  const cross = (x: number, n: number, h: number, t: number) => { const w = near ? .09 : .16, a = (t - h) * .26, y = h + (t - h) * .62, C = GOLD; k.box([x - w, n - w, x + w, n + w], h, t, 'plain', C); k.box([x - w, n - a, x + w, n + a], y - w, y + w, 'plain', C); };
  k.glow = .5;
  // Outer ranges and the two crossed ranges of the cloisters.
  wing([-90.8, -104.1, 44, -94.8], 'x'); wing([-90.7, 94.6, 44.1, 104.1], 'x'); wing([44, -90.1, 58, 90.2], 'n', 53.2); wing([-104.8, -90.2, -95.4, -32], 'n'); wing([-104.7, 32.8, -95.3, 90], 'n');
  wing([-104.8, -32, -90.8, 32.8], 'n', -99.6, Z(1045.4), Z(1053), 5, 5); k.glow = .3;
  wing([-68.4, -94.8, -54.9, -22.7], 'n'); wing([-95.4, -67.8, -32.4, -54.3], 'x'); wing([-68.4, 23.4, -54.8, 94.6], 'n'); wing([-95.3, 55.3, -23, 68.3], 'x');
  wing([-28, -94.8, -13.6, -72.2], 'n', -23.1); wing([-27.9, -49.9, -13.6, -32], 'n', -23.1); wing([-27.9, 32.8, -18.2, 94.6], 'n'); wing([-90.8, -27.4, -27.9, -18], 'x'); wing([-90.8, 17.9, -27.9, 28.3], 'x');
  wing([-32.4, -72.2, -13.6, -49.9], 'n', undefined, Z(1049.3), Z(1055.2), 9, 9); wing([44, -36.6, 62.3, -13.3], 'x', undefined, E, Z(1049.6), 0, 8); wing([44, 13.2, 62.3, 36.3], 'x', undefined, E, Z(1049.6), 0, 8);
  // Cloister walks: lower roofs round every court.
  const courts: R4[] = [[-50.5, -90.2, -32.4, -72.2], [-90.8, -90.2, -72.9, -72.2], [-50.5, -49.9, -32.4, -32], [-90.8, -49.9, -72.8, -32], [-50.5, 32.8, -32.3, 50.8], [-90.8, 32.8, -72.8, 50.8], [-90.7, 72.7, -72.8, 90.1]];
  const walk = ([a, b, c, d]: R4, w: number, h: number, base: number, kind: 'arc' | 'face' = 'arc') => { k.top([a - w, b - w, c + w, b], h, true); k.top([a - w, d, c + w, d + w], h, true); k.top([a - w, b, a, d], h, true); k.top([c, b, c + w, d], h, true); k.court([a, b, c, d], base, h, kind); };
  for (const c of courts) { walk(c, 4.6, WK, CT); k.top(c, CT, false, [.8, .78, .72]); }
  k.top([-54.8, 68.3, -27.9, 94.6], CT + .5, false, [.8, .78, .72]);
  walk([-7.7, -84, 37.8, -38.4], 6.2, WK, CT); k.top([-7.7, -84, 37.8, -38.4], CT, false, [.42, .5, .3]); // Patio de los Evangelistas
  walk([-15.9, 39.9, 36.8, 85.9], 8, WK, CT, 'face'); k.top([-15.9, 39.9, 36.8, 85.9], CT, false, [.8, .78, .72]); wing([4.2, 39.9, 10.7, 85.9], 'n', undefined, Z(1036.4), Z(1038)); wing([-15.9, 59.5, 4.2, 66.5], 'x', undefined, Z(1036.4), Z(1038));
  k.top([-90.8, -18, -27.9, 17.9], CT + .1, false, [.86, .84, .78]); // Patio de los Reyes
  { const [x, n] = [14.2, -61.2]; k.lathe(x, n, [[4.6, CT], [4.6, CT + 6], [3.4, CT + 6.2], [3.3, CT + 8.4], [1.9, CT + 10.4], [0, CT + 11.4]], near ? 16 : 8, { shade: (i, h) => h < CT + 6 && i % 2 ? [.5, .48, .43] : undefined }); }
  // Lantern towers where the small cloisters cross.
  for (const [a, b] of [[-61.65, -61.1], [-61.6, 61.8]]) { k.box([a - 6.75, b - 6.75, a + 6.75, b + 6.75], E - 2, Z(1049.6)); k.lathe(a, b, [[9.6, Z(1049.5)], [7.2, Z(1052)], [5.2, Z(1053)], [5, Z(1056)], [1.5, Z(1062.5)], [.8, Z(1064)], [0, Z(1066)]], 8, { band: 64.3, smooth: false, phase: .5, shade: () => Cantera.SLATE }); }
  // Royal apartments round the head of the church.
  k.glow = .45; { const e = Z(1034), r = Z(1038.3); for (const [q, a] of [[[96, -18, 106.7, 17.9], 'n'], [[62.3, 8.6, 96, 17.9], 'x'], [[62.3, -18, 96, -8.6], 'x']] as [R4, 'x' | 'n'][]) wing(q, a, undefined, e, r, a === 'n' ? 4.7 : 0, a === 'n' ? 4.7 : 0); k.top([72.3, -8.6, 96, 8.6], Z(1030.5), true); }
  // Church: nave, transept and presbytery with gables, on the cross plan.
  k.glow = .55; { const e = Z(1052), r = Z(1057.2), arm = (q: R4, a: 'x' | 'n', at?: number) => { k.box(q, CT, e); k.roof(q, e, r, a, { at }); if (near) k.cornice(q, e, .8, .5); }; k.box([-13.6, -32, 15.5, 32.9], CT, WK); k.top([-13.6, -32, 15.5, 32.9], WK, true); k.box([-4.4, -26.2, 15.6, 27.1], WK, E); k.top([-4.4, -26.2, 15.6, 27.1], E, true);
    arm([-27.9, -13.4, 16.5, 13.3], 'x'); arm([15.5, -31.9, 44, 32.9], 'n'); arm([43, -13.3, 72.3, 13.2], 'x');
    // Front to the Patio de los Reyes: five openings and the windows above.
    for (const n of [-8.6, -4.3, 0, 4.3, 8.6]) { k.quad([-28.02, CT + .6, -n + 1.3], [-28.02, CT + .6, -n - 1.3], [-28.02, CT + 7, -n - 1.3], [-28.02, CT + 7, -n + 1.3], [0, 78.6, 1, 78.6, 1, 79, 0, 79], [-1, 0, 0], DARK); if (near) for (const s of [-1.9, 1.9]) k.lathe(-28.3, n + s, [[.75, CT], [.7, CT + 9]], 10); if (near) { k.box([-28.9, n - .7, -28, n + .7], CT + 10.4, CT + 14.6); ball(-28.4, n, CT + 15.1, .5); } } k.box([-28.9, -13.4, -27.9, 13.3], CT + 9, CT + 10.4); k.top([-28.9, -13.4, -27.9, 13.3], CT + 10.4);
    k.quad([-28.02, CT + 13, 3], [-28.02, CT + 13, -3], [-28.02, CT + 19, -3], [-28.02, CT + 19, 3], [0, 78.6, 1, 78.6, 1, 79, 0, 79], [-1, 0, 0], DARK); }
  // Dome: square base, drum with paired columns between eight windows, stone shell with ribs, lantern, needle, ball and cross.
  { const x = 29.8, n = -.1; k.glow = .7; k.box([x - 14.2, n - 13.3, x + 14.2, n + 13.3], E, Z(1060.6)); k.top([x - 14.2, n - 13.3, x + 14.2, n + 13.3], Z(1060.6)); k.cornice([x - 14.2, n - 13.3, x + 14.2, n + 13.3], Z(1060.6), .9, .5);
    const s8 = seg % 8 ? 24 : seg, per = s8 / 8, open = (i: number) => { const m = i % per; return per === 6 ? m === 2 || m === 3 : m === 1; }; k.lathe(x, n, [[12.4, Z(1060.6)], [12.4, Z(1063)], [10.4, Z(1063.2)], [10.4, Z(1066)], [10.4, Z(1078.5)], [10.4, Z(1083)], [12.3, Z(1083.6)], [12.5, Z(1086)], [11.3, Z(1086.3)], [11.2, Z(1091)]], s8, { shade: (i, h) => open(i) && h > Z(1066) && h < Z(1078.5) ? DARK : undefined });
    if (near) for (let i = 0; i < 8; i++) for (const d of [-.155, .155]) { const a = (i + .02) / 8 * Math.PI * 2 + d, rr = 11.6; k.lathe(x + Math.cos(a) * rr, n + Math.sin(a) * rr, [[.85, Z(1063)], [.75, Z(1083)]], 10); }
    const shell: [number, number][] = [[11.2, Z(1091)]]; for (let i = 1; i <= (near ? 9 : 5); i++) { const a = i / (near ? 9 : 5) * 1.33; shell.push([11 * Math.cos(a), Z(1091) + 13.4 * Math.sin(a)]); } k.lathe(x, n, shell, s8, { shade: i => (near ? i % 3 === 0 : i % 3 === 0) ? [1.08, 1.06, 1.02] : [.93, .92, .9] });
    k.lathe(x, n, [[2.9, Z(1103.6)], [2.9, Z(1105)], [2.3, Z(1105.1)], [2.3, Z(1111)], [3, Z(1111.3)], [2.9, Z(1112)], [2.2, Z(1113.6)], [1, Z(1115)], [.75, Z(1115.6)], [.25, Z(1119)]], 16, { shade: (i, h) => i % 2 && h > Z(1105.1) && h < Z(1111) ? DARK : undefined }); ball(x, n, Z(1119.6), .85, [.62, .5, .24]); cross(x, n, Z(1120.3), Z(1123)); }
  // Bell towers.
  for (const [a, b] of [[-20.75, -25], [-20.7, 25.4]]) { k.glow = .65; const s = 7.1, t = 6.3, x = a, n = b; k.box([x - s, n - s, x + s, n + s], CT, Z(1062)); k.cornice([x - s, n - s, x + s, n + s], Z(1062), .9, .5); k.top([x - s, n - s, x + s, n + s], Z(1062)); k.box([x - t, n - t, x + t, n + t], Z(1062), Z(1081.8)); k.cornice([x - t, n - t, x + t, n + t], Z(1072), .5, .35); k.cornice([x - t, n - t, x + t, n + t], Z(1081.8), 1, .7); k.top([x - t, n - t, x + t, n + t], Z(1081.8));
    const D = .1, hole = (c: number, w: number, h0: number, h1: number) => { for (let f = 0; f < 4; f++) { const P = (l: number, h: number): V => { const e = t + D; return f === 0 ? [x + e, h, -n - l] : f === 1 ? [x - e, h, -n + l] : f === 2 ? [x + l, h, -n - e] : [x - l, h, -n + e]; }, N: V = f === 0 ? [1, 0, 0] : f === 1 ? [-1, 0, 0] : f === 2 ? [0, 0, -1] : [0, 0, 1], u = [0, 78.6, 1, 78.6, 1, 79, 0, 79]; k.quad(P(c - w, h0), P(c + w, h0), P(c + w, h1), P(c - w, h1), u, N, DARK); const S = near ? 8 : 4; for (let i = 0; i < S; i++) { const a = i / S * Math.PI, b = (i + 1) / S * Math.PI; k.tri(P(c, h1), P(c + w * Math.cos(a), h1 + w * Math.sin(a)), P(c + w * Math.cos(b), h1 + w * Math.sin(b)), [0, 78.6, 1, 78.6, 1, 79], N, DARK); } } }; hole(0, 1.75, Z(1073), Z(1078)); hole(0, 1.2, Z(1064), Z(1068)); if (near) for (const c of [-4.1, 4.1]) { hole(c, .6, Z(1073.6), Z(1076.5)); }
    if (near) for (const u of [-1, 1]) for (const v of [-1, 1]) { k.lathe(x + u * t, n + v * t, [[.55, Z(1081.8)], [.4, Z(1083)]], 6); ball(x + u * t, n + v * t, Z(1083.6), .6); }
    const S = near ? 24 : 12; k.lathe(x, n, [[5.6, Z(1081.8)], [5.6, Z(1083.2)], [5.3, Z(1083.4)], [5, Z(1085)], [3.9, Z(1087.3)], [2.2, Z(1088.7)], [1.75, Z(1089)], [1.75, Z(1089.6)], [1.4, Z(1089.7)], [1.4, Z(1093)], [1.85, Z(1093.2)], [1.4, Z(1094.2)], [.5, Z(1095)], [.2, Z(1096.8)]], S, { shade: (i, h) => i % 3 === 1 && h > Z(1089.7) && h < Z(1093) ? DARK : undefined }); ball(x, n, Z(1097.2), .6, [.62, .5, .24]); cross(x, n, Z(1097.7), Z(1100)); }
  // Corner towers, each with its slate spire.
  for (const [x0, n0, x1, n1] of [[-104.8, -104.1, -90.8, -90.1], [44, -104.1, 58, -90.1], [44.1, 90.1, 58.1, 104.1], [-104.8, 90, -90.8, 104]] as R4[]) { k.glow = .6; const x = (x0 + x1) / 2, n = (n0 + n1) / 2, C = Z(1055.4), q: R4 = [x0 - .25, n0 - .25, x1 + .25, n1 + .25]; k.box(q, LOW, E, 'face'); k.box(q, E, C, 'tower'); if (near) k.cornice(q, E, .5, .3); k.cornice(q, C, .9, .75); k.top(q, C); k.glow = .35;
    const r2 = Math.SQRT2; k.lathe(x, n, [[7.1 * r2, C], [5.2 * r2, Z(1058.6)], [3.4 * r2, Z(1062)], [2.35 * r2, Z(1064.3)]], 4, { band: 64.3, smooth: false, phase: .5, shade: () => Cantera.SLATE }); k.lathe(x, n, [[2.1 * r2, Z(1064.2)], [2.1 * r2, Z(1068.2)], [2.45 * r2, Z(1068.4)], [2.4 * r2, Z(1068.9)], [1.3 * r2, Z(1070)], [.75 * r2, Z(1071)], [.18, Z(1075)]], 4, { band: 64.3, smooth: false, phase: .5, shade: () => Cantera.SLATE }); ball(x, n, Z(1075.7), .8, [.62, .5, .24]); cross(x, n, Z(1076.4), Z(1079));
    if (near) { for (const u of [x0, x1]) for (const v of [n0, n1]) { k.box([u - .5, v - .5, u + .5, v + .5], C, C + 1.3); ball(u, v, C + 1.9, .65); }
      for (let f = 0; f < 4; f++) for (const [c, h, d] of [[-3, 1057, 6.1], [0, 1057, 6.1], [3, 1057, 6.1], [0, 1061.4, 3.7]]) dormer(k, x + (f < 2 ? (f ? -d : d) : c), n + (f < 2 ? c : f === 2 ? d : -d), Z(h), f < 2 ? (f ? [-1, 0] : [1, 0]) : f === 2 ? [0, 1] : [0, -1]); } }
  // West front: the main portal with its two orders and pediment, and the two side doors.
  k.glow = .6; { const g = Z(1026), m = Z(1040), t = Z(1052.6); k.box([-106.8, -18, -104.6, 17.9], g - 3, m); k.top([-106.8, -18, -104.6, 17.9], m); k.box([-106.7, -10.7, -99, 10.8], m, t); k.roof([-106.7, -10.7, -99.5, 10.8], t, Z(1057.6), 'x'); if (near) { k.cornice([-106.8, -18, -104, 17.9], m, .9, .5); k.cornice([-106.7, -10.7, -99, 10.8], t, .9, .5); }
    const hole = (x: number, n: number, w: number, a: number, b: number) => k.quad([x, a, -n + w], [x, a, -n - w], [x, b, -n - w], [x, b, -n + w], [0, 78.6, 1, 78.6, 1, 79, 0, 79], [-1, 0, 0], DARK); hole(-106.95, 0, 1.9, g, g + 6.6); hole(-106.85, 0, 1.6, m + 1.5, m + 5); for (const n of [-14.6, -11, 11, 14.6]) hole(-106.95, n, .9, g + 3, g + 5.6);
    if (near) { for (const n of [-16.4, -12.8, -9.2, -5.2, 5.2, 9.2, 12.8, 16.4]) k.lathe(-106.9, n, [[1, g], [1, g + .8], [.8, g + 1], [.72, m - .9]], 12); for (const n of [-8.6, -4.6, 4.6, 8.6]) k.lathe(-106.8, n, [[.8, m], [.65, t - .9]], 12); }
    for (const n of [-61.05, 61.8]) { k.box([-106, n - 6.7, -100, n + 6.8], g - 3, Z(1047)); k.roof([-106, n - 6.7, -98, n + 6.8], Z(1047), Z(1050.4), 'x'); hole(-106.15, n, 1.5, g, g + 5.5); hole(-106.15, n, 1.3, g + 10, g + 13); if (near) k.cornice([-106, n - 6.7, -100, n + 6.8], Z(1047), .7, .4); } }
  // Terraces, garden wall with its arches, pond and infirmary gallery on the south side.
  k.glow = .25; const T = Z(1023.7), P = Z(1017.7), lawn: V = [.36, .45, .24], earth: V = [.72, .68, .56]; k.top([-160.5, -133, 85, -104], T, false, earth); k.top([58, -104, 85, 104], T - .4, false, earth); k.top([85, -46, 134, 46], T - .4, false, earth);
  k.wall(-160.5, -133, 85, -133, Z(1012), T, 47.9, 36.1); for (const [a, b, c, d] of [[85, -133, 85, -46], [85, -46, 134, -46], [134, -46, 134, 46], [134, 46, 85, 46], [85, 46, 85, 104]]) k.plain(a, b, c, d, Z(1009), T + .4);
  for (let x = -154, i = 0; x < 82; x += 8.3, i++) { const S = near ? 8 : 3, z = 133.1, h = P + 3.2, u = [0, 78.6, 1, 78.6, 1, 79, 0, 79]; k.quad([x - 1.6, P, z], [x + 1.6, P, z], [x + 1.6, h, z], [x - 1.6, h, z], u, [0, 0, 1], [.26, .24, .2]); for (let j = 0; j < S; j++) { const a = j / S * Math.PI, b = (j + 1) / S * Math.PI; k.tri([x, h, z], [x + 1.6 * Math.cos(a), h + 1.6 * Math.sin(a), z], [x + 1.6 * Math.cos(b), h + 1.6 * Math.sin(b), z], [0, 78.6, 1, 78.6, 1, 79], [0, 0, 1], [.26, .24, .2]); } }
  k.box([-160.5, -133.3, 85.3, -132.7], T, T + 1); k.top([-160.5, -133.3, 85.3, -132.7], T + 1);
  k.top([-155, -203, -106, -133], P, false, earth); k.top([-150.2, -199.7, -109.1, -143.6], P + .15, false, [.2, .29, .16]); for (const r of [[-151, -200.5, -108.3, -199.7], [-151, -143.6, -108.3, -142.8], [-151, -199.7, -150.2, -143.6], [-109.1, -199.7, -108.3, -143.6]] as R4[]) { k.box(r, P - 4, P + .9); k.top(r, P + .9); } k.plain(-106, -203, -106, -133, P - 12, P + .9); k.plain(-155, -203, -106, -203, P - 8, P); k.plain(-155, -133, -155, -203, P - 6, P);
  { const e = Z(1034.2), rf = Z(1038.4), s = (r: R4, a: 'x' | 'n') => { k.wall(r[0], r[1], r[2], r[1], T, e, 15.45, 5.05); k.wall(r[2], r[1], r[2], r[3], T, e, 15.45, 5.05); k.wall(r[2], r[3], r[0], r[3], T, e, 15.45, 5.05); k.wall(r[0], r[3], r[0], r[1], T, e, 15.45, 5.05); k.roof(r, e, rf, a, { h0: 3.7, h1: 3.7 }); if (near) k.cornice(r, e, .5, .35); }; s([-160.5, -132.5, -129.7, -125], 'x'); s([-137.1, -132.5, -129.6, -101.9], 'n'); s([-160.5, -132.5, -153, -102], 'n'); s([-160.4, -109.4, -129.7, -101.8], 'x'); const g: R4 = [-129.7, -109.4, -104.6, -101.8]; k.box(g, T, Z(1032.2), 'arc'); if (near) { for (let x = -150; x < -134; x += 7) dormer(k, x, -130.6, Z(1035.4), [0, -1]); for (const x of [-122, -112]) dormer(k, x, -108.2, Z(1033), [0, -1]); } k.roof(g, Z(1032.2), Z(1035.4), 'x', { h1: 3.6 }); }
  if (near) {
    // Clipped box hedges of the friars' garden and the king's garden.
    k.glow = .1; for (let i = 0; i < 16; i++) for (const n of [-128.5, -117.2]) { const x = -96 + i * 11.2; if (x > 82) break; const r: R4 = [x, n, x + 9.4, n + 8.8]; k.box(r, T, T + .8, 'plain', lawn); k.top(r, T + .8, false, lawn); } for (let i = 0; i < 8; i++) for (const m of [90, 101, 112, 122]) { const n = -44 + i * 11.2; const r: R4 = [m, n, m + 8.6, n + 8.6]; k.box(r, T - .4, T + .3, 'plain', lawn); k.top(r, T + .3, false, lawn); }
    // Dormers and chimneys.
    k.glow = .2; const D = (x: number, n: number, d: [number, number]) => dormer(k, x, n, Z(1044.9), d); for (let x = -84; x < 40; x += 7.2) { D(x, -102.7, [0, -1]); D(x, 102.7, [0, 1]); D(x, -96.2, [0, 1]); D(x, 96, [0, -1]); } for (let n = -84; n < 88; n += 7.2) { D(56.6, n, [1, 0]); D(46.6, n, [-1, 0]); if (Math.abs(n) > 38) D(-103.4, n, [-1, 0]); } for (const s of [-1, 1]) for (let x = -86; x < -32; x += 7.2) D(x, s * 19.5, [0, -s]);
    k.glow = .3; for (const [x, n, a] of [[-78, -99.4, 0], [-42, -99.4, 0], [-4, -99.4, 0], [28, -99.4, 0], [-78, 99.4, 0], [-42, 99.4, 0], [-4, 99.4, 0], [28, 99.4, 0], [53.2, -70, 1], [53.2, -40, 1], [53.2, 40, 1], [53.2, 70, 1], [-100, -80, 1], [-100, -45, 1], [-100, 45, 1], [-100, 80, 1], [-61.6, -84, 1], [-61.6, -38, 1], [-61.6, 40, 1], [-61.6, 82, 1], [-23, 50, 1], [-23, 80, 1], [-42, -61, 0], [-82, -61, 0], [-42, 61.8, 0], [-82, 61.8, 0]]) for (const d of [-1.1, 1.1]) { const u = x + (a ? 0 : d), v = n + (a ? d : 0); k.box([u - .6, v - .6, u + .6, v + .6], Rg - 1.5, Rg + 3); k.cornice([u - .6, v - .6, u + .6, v + .6], Rg + 3, .35, .2); k.top([u - .4, v - .4, u + .4, v + .4], Rg + 3, false, DARK); }
  }
}
/** Slate dormer facing d, its sill at h. */
function dormer(k: Cantera, x: number, n: number, h: number, d: [number, number]) {
  const w = .75, L = 2.2, [a, b] = d, P = (o: number, s: number, y: number): V => [x + a * o + b * s, h + y, -(n + b * o - a * s)], F: V = [a, 0, -b], S: V = [b, 0, a], u = [0, 78.6, 1, 78.6, 1, 79, 0, 79];
  k.quad(P(.3, -w, 0), P(.3, w, 0), P(.3, w, 1.4), P(.3, -w, 1.4), u, F, LEAD); k.quad(P(.34, -w * .6, .15), P(.34, w * .6, .15), P(.34, w * .6, 1.2), P(.34, -w * .6, 1.2), u, F, DARK); k.tri(P(.3, -w, 1.4), P(.3, w, 1.4), P(.3, 0, 2.1), u.slice(0, 6), F, LEAD);
  for (const s of [-1, 1]) { k.quad(P(.3, s * w, 0), P(-L, s * w, 0), P(-L, s * w, 1.4), P(.3, s * w, 1.4), u, [S[0] * s, 0, S[2] * s], LEAD); k.quad(P(.4, s * w * 1.15, 1.35), P(-L, s * w * 1.15, 1.35), P(-L, 0, 2.15), P(.4, 0, 2.15), u, [S[0] * s, 1, S[2] * s], LEAD); }
}
/** Seen from this near, in metres, the detailed model is drawn. */
const NEAR = { low: 0, medium: 1500, high: 2400 };
export class Monasterio {
  readonly group = new THREE.Group(); private far: THREE.Mesh; private near?: THREE.Mesh; private mat: THREE.MeshStandardMaterial; readonly at = new THREE.Vector3(CX, BASE, -CY);
  constructor(private q: Quality) { this.mat = stoneMaterial(q); const f = new Cantera(); escorial(f, false); this.far = f.build(this.mat); this.group.add(this.far); this.group.rotation.y = TURN; }
  rebase(o: THREE.Vector3) { this.group.position.subVectors(this.at, o); this.y0 = this.group.position.y; } private y0 = 0;
  /** eye: camera in scene coordinates. The near model is built the first time it is wanted. */
  update(night: number, eye: THREE.Vector3) {
    this.group.position.y = this.y0 - earthDrop(this.group.position, eye);
    nightLight.value = night * .5; const x = eye.x - this.group.position.x, z = eye.z - this.group.position.z, d = Math.hypot(x, z), n = d < NEAR[this.q]; if (n && !this.near) { const c = new Cantera(); escorial(c, true); this.near = c.build(this.mat); this.group.add(this.near); }
    this.far.visible = !n; if (this.near) this.near.visible = n; const c = Math.cos(TURN), s = Math.sin(TURN); (n ? this.near! : this.far).userData.face(x * c - z * s, x * s + z * c);
  }
  dispose() { this.far.geometry.dispose(); this.near?.geometry.dispose(); this.mat.dispose(); }
}
