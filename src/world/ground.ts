// Ground surface: soft land colours from the map, layered with detailed surfaces, and street edges kept as distances so they stay sharp at any range.
import * as THREE from 'three';
import { pixels } from './photo';
import { rng } from './textures';

/** Tileable gradient noise in 0..1, `f` cells across `n` pixels. */
export function perlin(n: number, f: number, seed: number, oct = 1, fy = f) { const g = perlinSteps(n, f, seed, oct, fy); for (;;) { const r = g.next(); if (r.done) return r.value; } }
/** The same, a few rows at a time. */
export function* perlinSteps(n: number, f: number, seed: number, oct = 1, fy = f): Generator<void, Float32Array> {
  const o = new Float32Array(n * n); let amp = 1, sum = 0;
  for (let k = 0; k < oct; k++, f *= 2, fy *= 2, amp *= .5) {
    const r = rng(seed + k * 101), gx = new Float32Array(f * fy), gy = new Float32Array(f * fy); for (let i = 0; i < f * fy; i++) { const a = r() * 6.2832; gx[i] = Math.cos(a); gy[i] = Math.sin(a); } sum += amp;
    for (let y = 0; y < n; y++) { if (y % 96 === 95) yield; const v = y * fy / n, j = v | 0, b = v - j, sb = b * b * b * (b * (b * 6 - 15) + 10), j1 = (j + 1) % fy; for (let x = 0; x < n; x++) { const u = x * f / n, i = u | 0, a = u - i, sa = a * a * a * (a * (a * 6 - 15) + 10), i1 = (i + 1) % f, p = j * f + i, q = j * f + i1, s = j1 * f + i, t = j1 * f + i1, A = gx[p] * a + gy[p] * b, B = gx[q] * (a - 1) + gy[q] * b, C = gx[s] * a + gy[s] * (b - 1), D = gx[t] * (a - 1) + gy[t] * (b - 1), top = A + (B - A) * sa, bot = C + (D - C) * sa; o[y * n + x] += amp * (top + (bot - top) * sb); } }
  }
  for (let i = 0; i < o.length; i++) o[i] = Math.min(1, Math.max(0, .5 + o[i] / sum * 1.05)); return o;
}
/** Tileable cells: distance to the nearest point, gap to the second nearest, and a value per cell. */
export function cells(n: number, f: number, seed: number) {
  const r = rng(seed), px = new Float32Array(f * f), py = new Float32Array(f * f), id = new Float32Array(f * f), d1 = new Float32Array(n * n), d2 = new Float32Array(n * n), v = new Float32Array(n * n); for (let i = 0; i < f * f; i++) { px[i] = r(); py[i] = r(); id[i] = r(); }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x * f / n, w = y * f / n, i = u | 0, j = w | 0; let a = 9, b = 9, k = 0; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const c = ((j + q + f) % f) * f + (i + p + f) % f, dx = i + p + px[c] - u, dy = j + q + py[c] - w, d = dx * dx + dy * dy; if (d < a) { b = a; a = d; k = id[c]; } else if (d < b) b = d; } const o = y * n + x; d1[o] = Math.sqrt(a); d2[o] = Math.sqrt(b) - d1[o]; v[o] = k; }
  return { d1, d2, v };
}
const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Turf seen from above, 2 m square: height of the topmost blade at each point and a value per blade. Clumps lie one over another; the ground shows between them. */
function blades(n: number) {
  const gr = new Float32Array(n * n), gt = new Float32Array(n * n), q = n / 512, r = rng(77), put = (x: number, y: number, a: number, L: number, t: number, lift: number) => { const bend = (r() - .5) * .16, steps = Math.ceil(L); for (let s = 0; s < steps; s++) { const wd = (1.05 * (1 - s / steps) + .3) * q, z = lift * (.3 + .7 * s / steps), m = Math.ceil(wd); for (let o = -m; o <= m; o++) { if (Math.abs(o) > wd) continue; const X = ((Math.round(x - Math.sin(a) * o) % n) + n) % n, Y = ((Math.round(y + Math.cos(a) * o) % n) + n) % n, i = Y * n + X; if (z > gr[i]) { gr[i] = z; gt[i] = t; } } x += Math.cos(a); y += Math.sin(a); a += bend / q; } };
  for (let k = 0; k < 9000; k++) put(r() * n, r() * n, r() * 6.28, (8 + r() * 14) * q, r(), .2 + r() * .4);
  for (let k = 0; k < 420; k++) { const x = r() * n, y = r() * n, t = r() * .6, m = 12 + r() * 18, h = .6 + r() * .4; for (let i = 0; i < m; i++) { const a = r() * 6.28, e = r() * 5 * q; put(x + Math.cos(a) * e, y + Math.sin(a) * e, a + (r() - .5) * .8, (11 + r() * 17) * q, t + r() * .4, h * (.75 + r() * .25)); } }
  return { gr, gt };
}
/** For the lowest level: brightness of turf and of bare earth, broad patches and small ones, all in one picture. */
export function turfTex(n: number) {
  const { gr } = blades(n), A = perlin(n, 4, 41, 5), D = perlin(n, 22, 71, 3), agg = cells(n, 90, 3), d = new Uint8Array(n * n * 4); let m = 0; for (const v of gr) m += v; m /= n * n;
  for (let i = 0; i < n * n; i++) { d[i * 4] = Math.min(255, (.3 + .7 * gr[i] / m) * 110); d[i * 4 + 1] = Math.min(255, (.74 + .5 * D[i] * agg.v[i] + (1 - sm(.1, .6, agg.d1[i])) * (agg.v[i] - .3) * .7) * 110); d[i * 4 + 2] = A[i] * 255; d[i * 4 + 3] = D[i] * 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
type Surf = { rgb: Float32Array; h: Float32Array };
/** Surfaces, brightness about 1 on average: 0 asphalt, 1 paving, 2 grass, 3 dry earth and gravel. */
function surfaces(n: number): Surf[] {
  const mk = (f: (i: number, x: number, y: number) => [number, number, number, number]): Surf => { const rgb = new Float32Array(n * n * 3), h = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, c = f(i, x, y); rgb[i * 3] = c[0]; rgb[i * 3 + 1] = c[1]; rgb[i * 3 + 2] = c[2]; h[i] = c[3]; } return { rgb, h }; };
  const q = n / 512, soft = perlin(n, 4, 5, 5), fine = perlin(n, 64, 9, 2), agg = cells(n, 110, 3), peb = cells(n, 46, 13), big = perlin(n, 6, 21, 3), crack = cells(n, 4, 31);
  const asphalt = mk(i => { const s = 1 - sm(.15, .62, agg.d1[i]), k = agg.v[i], c = .62 + s * (.22 + k * .5) + (soft[i] - .5) * .35, cr = sm(.0, .022, crack.d2[i] + (fine[i] - .5) * .05 + (big[i] > .56 ? 1 : 0)), v = c * (.55 + .45 * cr); return [v * 1.0, v * .99, v * .965, s * (.5 + k * .5) * cr]; });
  // hydraulic paving, 20 cm tiles with four studs each, as on Madrid's streets
  const paving = mk((i, x, y) => { const T = n / 8, u = x % T / T, w = y % T / T, a = (x / T) | 0, b = (y / T) | 0, tone = .92 + .16 * ((Math.sin(a * 12.99 + b * 78.2) * 43758.5) % 1 + 1) % 1 * .9, j = sm(.0, .035, Math.min(u, 1 - u, w, 1 - w)), su = Math.abs((u * 3) % 1 - .5), sw = Math.abs((w * 3) % 1 - .5), stud = sm(.44, .36, Math.max(su, sw)), v = tone * (.55 + .45 * j) * (.93 + .07 * stud) * (.9 + .2 * soft[i]) * (.94 + .12 * fine[i]); return [v * 1.01, v, v * .97, j * .6 + stud * .25 + fine[i] * .06]; });
  const { gr, gt } = blades(n);
  const grass = mk(i => { const z = gr[i], t = gt[i], v = .2 + z * 1.12 + (soft[i] - .5) * .3, dry = t > .82 ? 1 : 0; return [v * (dry ? 1.4 : .86 + t * .2), v * (dry ? 1.16 : 1.04), v * (dry ? .9 : .78), z]; });
  const earth = mk(i => { const g = 1 - sm(.1, .6, agg.d1[i]), k = agg.v[i], on = peb.v[i] > .86 ? sm(.36, .12, peb.d1[i] + (fine[i] - .5) * .35) : 0, v = .82 + (soft[i] - .5) * .8 + (fine[i] - .5) * .55 + g * (k - .35) * .5 + on * .3; return [v * 1.03, v, v * .94, on * .3 + g * k * .22 + soft[i] * .7 + fine[i] * .3]; });
  return [asphalt, paving, grass, earth];
}
const BUMP = [2.2, 2.5, 3.2, 2.6];
/** Photographic replacements for the drawn surfaces. */
export type Photo = (i: number) => { c: Uint8ClampedArray; n: Uint8ClampedArray } | null;
export function layers(n: number, photo: Photo = i => (i === 2 ? null : pixels(i, n)) /* the scan of grass is grey litter: turf is drawn */) {
  const S = surfaces(n), col = new Uint8Array(n * n * 4 * S.length), nor = new Uint8Array(n * n * 4 * S.length);
  S.forEach(({ rgb, h }, k) => {
    const P = photo?.(k), o = n * n * 4 * k; if (P) { let m = 0; const lin = (v: number) => (v / 255) ** 2.2; for (let i = 0; i < n * n; i++) m += lin(P.c[i * 4 + 1]); m /= n * n; for (let i = 0; i < n * n; i++) { for (let c = 0; c < 3; c++) col[o + i * 4 + c] = Math.min(255, lin(P.c[i * 4 + c]) / m * 100); col[o + i * 4 + 3] = 255; nor[o + i * 4] = P.n[i * 4]; nor[o + i * 4 + 1] = 255 - P.n[i * 4 + 1]; nor[o + i * 4 + 2] = P.n[i * 4 + 2]; nor[o + i * 4 + 3] = 255; } return; }
    let m = 0; for (let i = 0; i < n * n; i++) m += rgb[i * 3 + 1]; m /= n * n; const B = BUMP[k] * n / 512;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, a = o + i * 4; for (let c = 0; c < 3; c++) col[a + c] = Math.min(255, Math.max(0, rgb[i * 3 + c] / m * 100)); col[a + 3] = 255; const dx = (h[y * n + (x + 1) % n] - h[y * n + (x + n - 1) % n]) * B, dy = (h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x]) * B, l = 1 / Math.hypot(dx, dy, 1); nor[a] = (-dx * l * .5 + .5) * 255; nor[a + 1] = (-dy * l * .5 + .5) * 255; nor[a + 2] = (l * .5 + .5) * 255; nor[a + 3] = 255; }
  });
  return [col, nor].map(d => { const t = new THREE.DataArrayTexture(d, n, n, S.length); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; });
}
/** Four independent smooth noises, sampled with filtering instead of being worked out per pixel. */
export function noiseTex(n = 256) {
  const A = perlin(n, 4, 41, 5), B = perlin(n, 4, 57, 5), C = perlin(n, 8, 63, 4), D = perlin(n, 32, 71, 2), d = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { d[i * 4] = A[i] * 255; d[i * 4 + 1] = B[i] * 255; d[i * 4 + 2] = C[i] * 255; d[i * 4 + 3] = D[i] * 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

/** Metres either side of an edge that the field can hold. */
const SPAN = 4;
let tmp = new Float32Array(0);
/** Distances to the edges of roads, pavements and paths, and the place across the road, for one tile. `half` gives [road, pavement] half widths by class and number, a path's as [0, w], paving without a carriageway as [-1, w]. */
export function* streetField(roads: number[][], TS: number, N: number, half: (c: number, i: number) => [number, number]): Generator<void, THREE.DataTexture> {
  let px = 0; const S = N / TS, L = N * N; if (tmp.length !== L * 4) tmp = new Float32Array(L * 4); tmp.fill(9);
  for (let ri = 0; ri < roads.length; ri++) {
    const a = roads[ri], [w, p] = half(a[0], ri), path = w === 0, plaza = w < 0, reach = p + SPAN + .5;
    for (let i = 1; i + 3 < a.length; i += 2) {
      const X0 = a[i] / 10, Y0 = a[i + 1] / 10, X1 = a[i + 2] / 10, Y1 = a[i + 3] / 10, parts = Math.max(1, Math.ceil(Math.hypot(X1 - X0, Y1 - Y0) / 14));
      for (let k = 0; k < parts; k++) {
        const ax = X0 + (X1 - X0) * k / parts, ay = Y0 + (Y1 - Y0) * k / parts, dx = (X1 - X0) / parts, dy = (Y1 - Y0) / parts, l2 = dx * dx + dy * dy || 1e-6;
        const i0 = Math.max(0, Math.floor((Math.min(ax, ax + dx) - reach) * S)), i1 = Math.min(N - 1, Math.ceil((Math.max(ax, ax + dx) + reach) * S)), j0 = Math.max(0, Math.floor((Math.min(ay, ay + dy) - reach) * S)), j1 = Math.min(N - 1, Math.ceil((Math.max(ay, ay + dy) + reach) * S));
        px += Math.max(0, j1 - j0) * Math.max(0, i1 - i0); if (px > 160000) { px = 0; yield; }
        for (let j = j0; j <= j1; j++) for (let q = i0; q <= i1; q++) { const x = (q + .5) / S - ax, y = (j + .5) / S - ay, t = Math.max(0, Math.min(1, (x * dx + y * dy) / l2)), d = Math.hypot(x - dx * t, y - dy * t), o = (j * N + q) * 4; if (path) { if (d - p < tmp[o + 2]) tmp[o + 2] = d - p; } else { if (!plaza && d - w < tmp[o]) { tmp[o] = d - w; tmp[o + 3] = d / w * 2; } if (d - p < tmp[o + 1]) tmp[o + 1] = d - p; } }
      }
    }
  }
  const out = new Uint8Array(L * 4); for (let i = 0; i < L * 4; i += 4) { if (i % (L >> 1) === 0) yield; for (let c = 0; c < 3; c++) out[i + c] = Math.max(0, Math.min(255, (tmp[i + c] / SPAN / 2 + .5) * 255 + .5)); out[i + 3] = Math.min(255, tmp[i + 3] * 100); }
  const t = new THREE.DataTexture(out, N, N); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
/** What a road carries, from its half width and the exporter's flags (1 one way, 2 slip road, 4 roundabout): unbroken and broken lines, metres left of its direction, and the middles of its lanes, metres right of the way driven. */
export function marks(c: number, h: number, f: number): { solid: number[]; dash: number[]; run: number[] } {
  if (f & 1 && f & 2) return { solid: [.45 - h, h - .35].map(v => (c < 2 && v < 0 ? v + .6 : v)), dash: [], run: [c < 2 ? -.2 : 0] };
  if (f & 1) { const fast = c < 2, r = fast ? (h > 6.4 ? 2.4 : 1.6) : 0, l = fast ? .7 : 0, n = Math.max(1, Math.round((2 * h - r - l) / (fast ? 3.5 : 3.4))), w = (2 * h - r - l) / n, solid = fast ? [r - h, h - l] : [], dash: number[] = [], run: number[] = []; for (let i = 0; i < n; i++) { run.push(h - r - (i + .5) * w); if (i) dash.push(r - h + i * w); } return { solid, dash: f & 4 ? [] : dash, run }; }
  if (c === 1) return { solid: [.9 - h, h - .9], dash: [0], run: [(h - .9) / 2] };
  if (h > 4.9) return { solid: [-.12, .12], dash: [-h / 2, h / 2], run: [h * .25, h * .75] };
  return { solid: [], dash: c < 5 && h > 2.8 ? [0] : [], run: [h > 2.6 ? h / 2 : h * .45] };
}
/** Nothing near: used for distant tiles, whose streets are in the land map itself. */
export const noField = () => { const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.needsUpdate = true; return t; };

/** The aerial photo was taken in summer. Dry grass turns to the green it has in spring; roads, roofs and bare rock keep their colour. */
export const SPRING = 'vec3 spring(vec3 c,float n){float l=dot(c,vec3(.3,.59,.11)),s=(c.r-c.b)/max(c.r,.001),k=smoothstep(.1,.3,s)*(1.-smoothstep(.62,.78,s))*(1.-smoothstep(.42,.62,l))*step(c.b,c.g*1.05);return mix(c,l*mix(vec3(.86,1.1,.46),vec3(.68,1.12,.4),n),k*(.55+.4*n));}';
/** The photo has one point per metre, with the shadows and colour smears of the day it was taken. Near the eye it only says how light and how green the ground is; the grain comes from the surfaces.
 *  `n` broad patches 0..1, `k` 1 near and 0 far, `g` receives how much turf there is. */
export const SOIL = SPRING + `
vec3 soil(vec3 c,float n,float m,float k,out float g){c=spring(c,smoothstep(.3,.7,n*.6+m*.4));float l=max(dot(c,vec3(.3,.59,.11)),.004),v=(c.g-max(c.r,c.b*1.12))/l;g=smoothstep(-.16,.1,v+(n-.5)*.5+(m-.5)*.34-smoothstep(.2,.5,l)*.3);
float t=mix(.2,.115,g);vec3 e=c*pow(t/l,.55),a=mix(vec3(.235,.225,.085),vec3(.105,.165,.04),smoothstep(.3,.7,n*.5+m*.5-v*.1))*pow(l/t,.4)*1.15;e.b=min(e.b,e.g*.86);e.r=max(e.r,e.g*1.02);return mix(c,mix(e,a,g*.8),k);}`;
export const GROUND_HEAD = SOIL + `uniform float uPh;uniform sampler2D uField,uNz;uniform highp sampler2DArray uLay,uLan;vec3 gNor;float gRough;
vec3 lay(vec2 p,float i){return texture(uLay,vec3(p,i)).rgb*2.55;}vec2 lan(vec2 p,float i){return texture(uLan,vec3(p,i)).rg*2.-1.;}`;
// Every scale divides the tile evenly, so neighbouring tiles meet without a seam. Turf and earth come in two sizes, 2 m close by and 8 m further off, with patches of noise beyond.
export const GROUND_MAP = `{vec2 P=vG/512.;vec4 za=texture2D(uNz,P*7.),zb=texture2D(uNz,P*61.);float dist=length(vViewPosition),near=1.-smoothstep(45.,190.,dist);
vec3 base=texture2D(map,vMapUv+((za.rg-.5)*mix(3.2,1.3,uPh)+(zb.rg-.5)*mix(1.4,1.7,uPh))/512.).rgb;float gr;if(uPh>.5)base=soil(base,za.g,zb.r,1.-smoothstep(90.,420.,dist),gr);else gr=smoothstep(-.065,-.005,base.g-base.r+(zb.b-.5)*.09+(za.b-.5)*.07);
vec4 F=texture2D(uField,vMapUv);float e=(F.r-.5)*8.,sw=(F.g-.5)*8.,pa=(F.b-.5)*8.+(zb.r-.5)*.7,cx=F.a*2.55*.5;
float ae=max(fwidth(e),.012),as=max(fwidth(sw),.02),lv=smoothstep(4.,24.,dist);
vec3 g1=mix(lay(P*256.,2.),lay(P.yx*61.,2.),.25+.6*lv),s1=mix(lay(P*203.,3.),lay(P.yx*53.,3.),.25+.6*lv);
gr=mix(gr,smoothstep(.3,.7,gr+(g1.g-1.)*.3),near);
vec3 c=base*mix(s1*vec3(1.02,.99,.93),g1,gr)*(.72+.56*mix(za.g,za.a,uPh*.6))*(.84+.32*zb.r);vec2 nn=mix(lan(P*203.,3.),lan(P*256.,2.)*1.25,gr);
float draw=1.-uPh*smoothstep(150.,420.,dist),ip=(1.-smoothstep(-.12,.12,pa))*(1.-uPh);c=mix(c,vec3(.43,.375,.285)*mix(vec3(1.),s1,.75)*(.85+.3*za.r),ip);
float iw=(1.-smoothstep(-as,as,sw))*draw;vec2 G=dFdx(P),K=dFdy(P);if(iw>0.){
vec3 pv=textureGrad(uLay,vec3(P*320.,1.),G*320.,K*320.).rgb*2.55;c=mix(c,vec3(.375,.352,.315)*pv*(.8+.4*zb.r)*(.9+.2*za.b),iw);nn=mix(nn,textureGrad(uLan,vec3(P*320.,1.),G*320.,K*320.).rg*2.-1.,iw);
float kb=(1.-smoothstep(.15,.15+ae,e))*draw;c=mix(c,vec3(.47,.455,.43)*(.86+.28*zb.a),kb);nn*=1.-kb;
float ir=(1.-smoothstep(-ae,ae,e))*draw;vec3 as1=mix(textureGrad(uLay,vec3(P*256.,0.),G*256.,K*256.).rgb,textureGrad(uLay,vec3(P.yx*151.,0.),G.yx*151.,K.yx*151.).rgb,step(.5,za.b)*.5)*2.55;
vec3 rd=vec3(.115,.113,.112)*as1*(.78+.44*za.r)*(1.-.13*smoothstep(.16,.0,abs(abs(cx-.42)-.16)))*(1.-.2*smoothstep(.52,.6,zb.b));
rd=mix(rd,vec3(.27,.262,.25)*(.85+.3*zb.a),smoothstep(-.34-ae,-.34+ae,e)*.85);rd*=1.-.45*smoothstep(-.09,0.,e);
c=mix(c,rd,ir);nn=mix(nn,(textureGrad(uLan,vec3(P*256.,0.),G*256.,K*256.).rg*2.-1.)*.8,ir);gRough=mix(1.,.86,ir);}else gRough=1.;
gNor=vec3(nn.x,0.,nn.y)*near;diffuseColor.rgb*=c;}`;
/** Ground of the lowest level: the same colours, with grain from one picture at two sizes; streets drawn over the photograph. */
export const PLAIN_HEAD = SOIL + 'uniform sampler2D uTurf,uField;uniform float uPh;';
export const PLAIN_MAP = `{vec2 P=vG/512.;vec4 a=texture2D(uTurf,P*211.),b=texture2D(uTurf,P.yx*31.);float dist=length(vViewPosition),k=1.-smoothstep(120.,420.,dist),gr;
vec3 base=texture2D(map,vMapUv+((b.ba-.5)*2.4+(a.ba-.5)*.7)*uPh/512.).rgb;if(uPh>.5)base=soil(base,b.b,b.a,k,gr);else gr=smoothstep(-.05,.02,base.g-base.r+(b.a-.5)*.08);
float d=mix(mix(a.g,a.r,gr),mix(b.g,b.r,gr),.2+.5*smoothstep(4.,30.,dist))*2.318;vec3 c=base*mix(1.,d*(.72+.56*b.b)*(.84+.32*b.a),k);
if(uPh>.5){vec4 F=texture2D(uField,vMapUv);float e=(F.r-.5)*8.,sw=(F.g-.5)*8.,ae=.03+dist*.004,w=1.-smoothstep(150.,420.,dist),gn=.8+.4*mix(a.a,a.b,.3);
c=mix(c,vec3(.37,.35,.315)*gn*(.85+.3*b.b),(1.-smoothstep(-ae,ae,sw))*w);c=mix(c,vec3(.46,.445,.42)*gn,(1.-smoothstep(.15,.15+ae,e))*w);c=mix(c,vec3(.118,.116,.115)*gn*(.75+.5*b.b),(1.-smoothstep(-ae,ae,e))*w);}
diffuseColor.rgb*=c;}`;

/** Painted lines as flat strips lying on the ground, so they stay crisp from the platform. */
export class Paint {
  private p: number[] = []; private c: number[] = [];
  constructor(private h: (x: number, y: number) => number) {}
  /** A strip from a to b, `w` wide, following the ground. */
  line(ax: number, ay: number, bx: number, by: number, w: number, k = .72) {
    const L = Math.hypot(bx - ax, by - ay); if (L < .05) return; const n = Math.ceil(L / 2.5), ux = (bx - ax) / L, uy = (by - ay) / L, ox = -uy * w / 2, oy = ux * w / 2;
    for (let i = 0; i < n; i++) { const a = L * i / n, b = L * (i + 1) / n, q = [[ax + ux * a - ox, ay + uy * a - oy], [ax + ux * b - ox, ay + uy * b - oy], [ax + ux * b + ox, ay + uy * b + oy], [ax + ux * a + ox, ay + uy * a + oy]].map(([x, y]) => [x, this.h(x, y) + .02, -y]); for (const j of [0, 1, 2, 0, 2, 3]) { this.p.push(...q[j]); this.c.push(k, k * .985, k * .95); } }
  }
  build() { if (!this.p.length) return null; const g = new THREE.BufferGeometry(), n = new Float32Array(this.p.length); for (let i = 1; i < n.length; i += 3) n[i] = 1; g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); return g; }
}
export const paintMat = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 });
