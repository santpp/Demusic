import { fine } from '../../world/texq';
import { paseoLine, paseoWall, PIO_AXIS, PIO_STOREY, pioBare, pioKerb, pioReach, pioRise, pioStreet, pioVia } from '../../world/paseorey';
import * as THREE from 'three';
import { grassTex, foliageTex } from '../../world/textures';
import { perlinSteps } from '../../world/ground';
import { pixels } from '../../world/photo';
import { type Builder, type P3, type RGB, type Tmpl, latheT, rgb, rng } from './geo';
import { building, hall, lightLine } from './arch';
import { C, K as KIT, focus, signBox, stairs } from './kit';
import { U } from './signs';
import { type Uniforms, bake, canvasTex } from './tex';
import type { Env } from './furnish';
import type { Plat } from './platforms';
import { HALL_A, pioHall } from './piohall';
import { pioPlatform, pioScreen, slabTex, wornTex } from './piovia';
import { pioYard, whiteCanopy } from './pioyard';

/*
 * Príncipe Pío, the former Estación del Norte. Outlines follow the open map data; platform sizes follow Renfe; iron
 * nave, canopies, sunken through track, truss bridge over the Metro hall and colours follow photographs of 2005-2023.
 * Heights are scaled from people and trains in them. The upper level is 2.4 m too high, because tracks 6 and 7 run on below it here.
 */
const iron = rgb(0x30465a), zinc = rgb(0x8d9599), trim = rgb(0xefebe2), white = rgb(0xe6e4de), wall = rgb(0xa9a69d), rust = rgb(0x4d2f27), dark = rgb(0x2b2c2e), steel = rgb(0x667a90), concr = rgb(0x8b867c), red = rgb(0xc4161c), tile = rgb(0xa9573b), brick = rgb(0xb0432f);

/**
 * The long roof over vía 1 and its platform. From the air it is 112 m by 16.4 m, cut square at the north and hipped towards the
 * concourse. It stands on the upper level: posts behind platform 7 on one side and on the wall of the cutting on the other.
 */
const ROOF = { a0: -27, a1: 85.1, d0: 3.7, d1: 20, eave: 8.4, ridge: 10.3, hip: 8, post: [5.05, 18.2] as const };
function* longRoof(e: Env, K: ReturnType<typeof kit>) {
  const { b, tf, q } = e, { P, B, bar, two } = K, { a0, a1, d0, d1, eave, ridge, hip, post } = ROOF, c = (d0 + d1) / 2, H = a1 - hip, up = (d: number) => eave + (ridge - eave) * (1 - Math.abs(d - c) / ((d1 - d0) / 2)), Y0 = P(0, 0, 0)[1];
  const grey = rgb(0xb4babc), under = rgb(0x8b9091), A = tf.ra([a0, H]);
  const strip = (m: string, ds: number[], dy: number, col: RGB, top: boolean, lit = 0) => { const v = ds.map(d => [tf.d(d), Y0 + up(d) + dy] as [number, number]).sort((x, y) => x[0] - y[0]); b.sweep(m, top ? v : v.reverse(), A[0], A[1], { col, lit, vs: 1, step: 40 }); };
  strip('corr', [d0, c, d1], .14, rgb(0xa9aca6), true); strip('corr', [d0, c, d1], .06, under, false); yield;
  for (const [l, r] of [[7.6, 11.1], [12.6, 16.1]]) { strip('paint', [l, r], .165, rgb(0xb9beb4), true); strip('paint', [l, r], .035, rgb(0xf1f4f0), false, .12); } // translucent sheets beside the ridge
  strip('paint', [c - .25, c, c + .25], .19, rgb(0xc4c8c8), true);
  { const y = eave + .14, r = ridge + .14; for (const o of [0, -.08]) { two('corr', [d0, y + o, H], [d0, y + o, a1], [c, r + o, H], [c, r + o, H], { col: o ? under : rgb(0xa9aca6) }); two('corr', [d1, y + o, a1], [d1, y + o, H], [c, r + o, H], [c, r + o, H], { col: o ? under : rgb(0xa9aca6) }); two('corr', [d0, y + o, a1], [d1, y + o, a1], [c, r + o, H], [c, r + o, H], { col: o ? under : rgb(0xa9aca6) }); } for (const d of [d0, d1]) bar([d, y + .03, a1], [c, r + .03, H], .16, rgb(0xc4c8c8), .05); }
  for (const d of [d0, d1]) B('paint', d - .05, d + .05, eave - .1, eave + .2, a0, a1, grey); B('paint', d0, d1, eave - .1, eave + .2, a1 - .05, a1 + .05, grey); for (const [l, r] of [[d0, c], [c, d1]]) bar([l, up(l) + .05, a0], [r, up(r) + .05, a0], .06, grey, .3); yield;
  if (q) for (const d of [6.1, 9.4, 14.3, 17.6]) B('paint', d - .035, d + .035, up(d) - .06, up(d) + .05, a0, H, grey); // purlins
  // lattice girders on the posts
  for (const d of post) { for (const y of [eave - .06, eave - 1]) B('paint', d - .06, d + .06, y - .06, y + .06, a0 + .2, a1 - .2, grey); const n = q > 1 ? 56 : q ? 42 : 14, w = (a1 - a0 - .4) / n; for (let i = 0; i < n; i++) { const a = a0 + .2 + i * w; bar([d, eave - 1, a], [d, eave - .06, a + w / 2], .07, grey); bar([d, eave - .06, a + w / 2], [d, eave - 1, a + w], .07, grey); } yield; }
  const N = 14, bay = (a1 - a0 - 2) / N, sub = q > 1 ? 2 : 1;
  for (let i = 0; i <= N * sub; i++) {
    const a = a0 + 1 + i * bay / sub, cut = a > H ? Math.max(0, (a1 - a) / hip) : 1, top = eave + (ridge - eave) * cut, y = (d: number) => Math.min(top, up(d)); // under the hip the trusses are cut off flat
    bar([d0, eave - .06, a], [d1, eave - .06, a], .08, grey, .1); bar([d0, eave, a], [cut < 1 ? d0 + (c - d0) * cut : c, top, a], .08, grey, .1); bar([d1, eave, a], [cut < 1 ? d1 - (d1 - c) * cut : c, top, a], .08, grey, .1); if (cut < 1) bar([d0 + (c - d0) * cut, top, a], [d1 - (d1 - c) * cut, top, a], .08, grey, .1);
    if (q && top - eave > .5) { const D = [d0 + 2, d0 + 4, d0 + 6, c, d1 - 6, d1 - 4, d1 - 2]; D.forEach((d, k) => { bar([d, eave - .06, a], [d, y(d), a], .05, grey); if (k) { const o = D[k - 1]; if (k <= 3) bar([o, y(o), a], [d, eave - .06, a], .045, grey); else bar([d, y(d), a], [o, eave - .06, a], .045, grey); } }); }
    if (i % sub === 0) for (const [k, d] of post.entries()) {
      const y0 = k ? 4.42 : PIO_STOREY + .68; b.add('paint', b.fine ? shaftHi : shaft, tf.d(d), Y0 + y0, tf.a(a), { sc: [1, eave - 1 - y0, 1], col: grey });
      if (q) for (const z of [-1, 1]) if (a + z * 1.3 > a0 && a + z * 1.3 < a1) bar([d, eave - 2.1, a], [d, eave - 1, a + z * 1.3], .06, grey);
      if (!k) for (const p of e.plats) if (tf.s * (p.mid(tf.a(a)) - tf.d(0)) > 1.6 && tf.s * (p.mid(tf.a(a)) - tf.d(0)) < 5.9) p.busy.push({ a0: tf.a(a) - .3, a1: tf.a(a) + .3, d0: tf.d(d) - .3, d1: tf.d(d) + .3 });
    }
    if (i % 4 === 3) yield;
  }
  for (const d of [8.6, 11.4]) { const [x0, x1] = tf.ra([a0 + 1, a1 - 1]); b.addLamp({ d: tf.d(d), y: Y0 + eave - .3, a0: x0, a1: x1, i: 1.5 }); for (let a = a0 + 3; a < a1 - 2; a += q > 1 ? 4 : 8) { B('paint', d - .1, d + .1, eave - .24, eave - .16, a - .75, a + .75, rgb(0xc9cdce)); B('paint', d - .07, d + .07, eave - .28, eave - .23, a - .72, a + .72, [1, 1, .97], { lit: 2.6 }); } }
  const [x0, x1] = tf.ra([a0, a1 - 6]); for (const p of e.plats) { const m = tf.s * (p.mid(tf.a(0)) - tf.d(0)); if (m > 5) e.covers.push({ p, a0: Math.max(p.a0 + 1, x0), a1: Math.min(p.a1 - 1, x1), y: Y0 + eave - .1 }); }
}
const shaft = latheT([[.17, 0], [.17, .02], [.11, .025], [.11, 1]], 8), shaftHi = latheT([[.19, 0], [.19, .008], [.13, .014], [.115, .02], [.115, .955], [.15, .96], [.15, 1]], 20);
const dome = latheT([[1, 0], [1.02, .04], [.98, .22], [.88, .45], [.7, .68], [.45, .86], [.2, .96], [.14, 1], [.14, 1.18], [.2, 1.2], [.17, 1.34], [0, 1.52]], 24);

/** Platforms mapped as two strips side by side are one island in reality: join them for canopies and stairs. */
function islands(e: Env): { p: Plat; of: Plat[] }[] {
  const P = e.plats.filter(p => p.a1 - p.a0 > 60), out: { p: Plat; of: Plat[] }[] = [], used = new Set<Plat>();
  for (const p of P) { if (used.has(p)) continue; const o = P.find(z => { if (z === p || used.has(z)) return false; const m = (Math.max(p.a0, z.a0) + Math.min(p.a1, z.a1)) / 2; return Math.abs(p.R(m) - z.L(m)) < .4 || Math.abs(z.R(m) - p.L(m)) < .4; }), m = o ? (Math.max(p.a0, o.a0) + Math.min(p.a1, o.a1)) / 2 : 0;
    if (!o || o.w + p.w > 8.5) { used.add(p); out.push({ p, of: [p] }); continue; } used.add(p); used.add(o); const [l, r] = p.L(m) < o.L(m) ? [p, o] : [o, p], a0 = Math.max(l.a0, r.a0), a1 = Math.min(l.a1, r.a1);
    out.push({ of: [l, r], p: { ...l, a0, a1, R: r.R, snapR: r.snapR, island: l.snapL && r.snapR, w: r.R(m) - l.L(m), mid: a => (l.L(a) + r.R(a)) / 2, line: a => (l.L(a) + r.R(a)) / 2, holes: [], busy: [] } }); }
  return out;
}
/** Points, boxes and iron bars in the station's own frame: metres right of track 7 and metres towards Atocha; `up` is the level of the rails they belong to. */
function kit(e: Env, up = 0) {
  const { b, tf } = e, P = (d: number, y: number, a: number): P3 => [tf.d(d), y + up, tf.a(a)], box = (d: [number, number], a: [number, number]) => ({ a: tf.ra(a), d: tf.rd(d) });
  const B = (m: string, d0: number, d1: number, y0: number, y1: number, a0: number, a1: number, col: RGB, o: { lit?: number; us?: number } = {}) => b.box(m, tf.d((d0 + d1) / 2), y0 + up, tf.a((a0 + a1) / 2), d1 - d0, y1 - y0, a1 - a0, { col, ...o });
  const bar = (A: P3, Z: P3, w: number, col: RGB, h = w) => b.beam('paint', P(...A), P(...Z), w, h, { col });
  const two = (m: string, A: P3, C: P3, D: P3, E: P3, o: { col?: RGB; lit?: number; uv?: [number, number, number, number] }) => { b.quad(m, P(...A), P(...C), P(...D), P(...E), o); b.quad(m, P(...C), P(...A), P(...E), P(...D), o); };
  /** Steel handrail with mesh infill, its foot following the line from A to Z. */
  const rail = (A: P3, Z: P3, col = rgb(0x70757a), h = 1.1) => { const L = Math.hypot(Z[0] - A[0], Z[1] - A[1], Z[2] - A[2]), n = Math.max(1, Math.round(L / (b.q < 1 ? 5 : 1.8))), at = (t: number, y: number): P3 => [A[0] + (Z[0] - A[0]) * t, A[1] + (Z[1] - A[1]) * t + y, A[2] + (Z[2] - A[2]) * t]; for (let i = 0; i <= n; i++) bar(at(i / n, 0), at(i / n, h), .06, col); bar(at(0, h), at(1, h), .08, col, .06); if (b.q) { bar(at(0, h * .62), at(1, h * .62), .04, col); two('mesh', at(0, .1), at(1, .1), at(1, h * .6), at(0, h * .6), { col: rgb(0x55595d), uv: [0, 0, L * 2, 1.2] }); } };
  return { P, box, B, bar, two, rail };
}
/** Iron arcade screen: lattice girder below, tall round-headed lights above. f maps metres along it to its plan. */
function arcade(e: Env, k: ReturnType<typeof kit>, f: (u: number) => [number, number], len: number, y0: number, y1: number, bay: number, glass: boolean) {
  const at = (u: number, y: number): P3 => { const [d, a] = f(u); return [d, y, a]; }, { q } = e, n = Math.round(len / bay), w = len / n, { bar } = k, g = y0 + .9;
  for (const [y, t] of [[y0, .2], [g, .24], [y1, .3]]) bar(at(0, y), at(len, y), t, rust);
  if (glass) k.two('paint', at(0, g), at(len, g), at(len, y1), at(0, y1), { col: rgb(0xecebe4), lit: .06 });
  for (let i = 0; i <= n; i++) { const u = i * w; bar(at(u, y0 - .1), at(u, y1), .16, rust); if (i === n) break; if (q) for (let j = 0; j < 4; j++) { const l = u + w * j / 4, r = l + w / 4; bar(at(l, y0), at(r, g), .045, rust); bar(at(l, g), at(r, y0), .045, rust); }
    for (const z of [0, w / 2]) { const l = u + z, r = w / 4, s = q < 1 ? 2 : 6, p = (j: number) => at(l + r - Math.cos(j * Math.PI / s) * r, y1 - .35 - r + Math.sin(j * Math.PI / s) * r); if (z) bar(at(l, g), at(l, y1), .09, rust); for (let j = 0; j < s; j++) bar(p(j), p(j + 1), .08, rust); if (q > 1) for (const h of [.33, .66]) bar(at(l, g + (y1 - g) * h), at(l + w / 2, g + (y1 - g) * h), .03, rust); } }
}
/** Lettering as fine horizontal strips, so that it needs no texture of its own. x runs to the right, y up, in cap heights. */
const inked = new Map<string, { w: number; r: number[] }>();
function letters(s: string, rows: number) {
  const k = s + rows; let o = inked.get(k); if (o) return o; const S = 3, H = rows * S, c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })!, f = () => { g.font = `600 ${Math.round(H * 1.38)}px Arial, sans-serif`; g.textBaseline = 'alphabetic'; };
  f(); const w = c.width = Math.ceil(g.measureText(s).width) + 4, h = c.height = Math.ceil(H * 1.75), D = (f(), g.fillText(s, 2, H * 1.3), g.getImageData(0, 0, w, h).data), r: number[] = [];
  for (let y = S >> 1; y < h; y += S) for (let x = 0, a = -1; x <= w; x++) { const on = x < w && D[(y * w + x) * 4 + 3] > 120; if (on && a < 0) a = x; else if (!on && a >= 0) { r.push(a / H, x / H, 1.3 - (y + S / 2) / H, 1.3 - (y - S / 2) / H); a = -1; } }
  inked.set(k, (o = { w: w / H, r })); return o;
}
/** Old rubble masonry, 4 m square: small irregular stones in rough courses, pale mortar, the grain of a scanned surface. Colour and normals. */
function* rubbleMaps(N: number): Generator<void, [THREE.DataTexture, THREE.DataTexture]> {
  const X = 15, Y = 21, r = rng(77), px: number[] = [], py: number[] = [], tone: number[][] = [], bulge: number[] = [], scan = pixels(4, N)?.c, A = yield* perlinSteps(N, 26, 61, 4), B = yield* perlinSteps(N, 9, 67, 4), hgt = new Float32Array(N * N), col = new Uint8Array(N * N * 4), nor = new Uint8Array(N * N * 4); let mean = 0;
  for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) { px.push((i + (j % 2) * .5 + .5 + (r() - .5) * .78) / X * 4); py.push((j + .5 + (r() - .5) * .62) / Y * 4); const k = .88 + r() * .2, m = r(); tone.push((m < .22 ? [141, 141, 139] : m < .36 ? [150, 139, 122] : [146, 142, 133]).map(v => v * k)); bulge.push(.55 + r() * .45); }
  if (scan) { for (let i = 0; i < scan.length; i += 64) mean += scan[i]; mean /= scan.length / 64; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (!x && y % 6 === 5) yield;
    const o = y * N + x, u = x / N * 4 + (A[o] - .5) * .07, v = y / N * 4 + (A[(o + N * 91 + 37) % (N * N)] - .5) * .06, ci = Math.floor(u / 4 * X), cj = Math.floor(v / 4 * Y); let a = 9, b = 9, id = 0;
    for (let q = -1; q <= 1; q++) for (let p = -2; p <= 1; p++) { const jj = (cj + q + Y) % Y, ii = (ci + p + X * 2) % X, k = jj * X + ii; let dx = Math.abs(px[k] - u), dy = Math.abs(py[k] - v); dx = Math.min(dx, 4 - dx) * .78; dy = Math.min(dy, Math.abs(4 - dy)); const d = Math.cbrt(dx * dx * dx + dy * dy * dy); if (d < a) { b = a; a = d; id = k; } else if (d < b) b = d; }
    const e = Math.max(0, Math.min(1, (b - a - .012) / .034)), m = e * e * (3 - 2 * e), g = scan ? scan[o * 4] / mean : 1, w = (.84 + .32 * B[o]) * (.55 + .45 * g) * (.88 + .24 * A[o]), t = tone[id]; hgt[o] = m * (bulge[id] * .7 + Math.min(1, (b - a) * 6) * .3) + A[o] * .5 + g * .22;
    for (let c = 0; c < 3; c++) col[o * 4 + c] = Math.min(255, (t[c] * m + [158, 154, 146][c] * (1 - m)) * w * (1 - .16 * m * (1 - m) * 4)); col[o * 4 + 3] = 255;
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (!x && y % 24 === 23) yield; const o = y * N + x, k = N / 1024 * 2.6, dx = (hgt[y * N + (x + 1) % N] - hgt[y * N + (x + N - 1) % N]) * k, dy = (hgt[((y + 1) % N) * N + x] - hgt[((y + N - 1) % N) * N + x]) * k, l = 127 / Math.hypot(dx, dy, 1); nor.set([128 - dx * l, 128 - dy * l, 128 + l, 255], o * 4); }
  return [col, nor].map((d, i) => { const t = new THREE.DataTexture(d, N, N); if (!i) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 12; t.needsUpdate = true; return t; }) as [THREE.DataTexture, THREE.DataTexture];
}
/** Weather on the wall in its own metres, so that nothing repeats: broad mottling, dark damp streaks from the top, a damp foot. */
const NOISE = `float ph(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
float pn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ph(i),ph(i+vec2(1,0)),f.x),mix(ph(i+vec2(0,1)),ph(i+vec2(1,1)),f.x),f.y);}`;
const WEATHER = `#include <map_fragment>
{vec2 p=vMapUv*4.;float a=pn(p*.31)*.6+pn(p*.83+7.)*.4,s=pn(vec2(p.x*1.15+a*1.4,p.y*.13))*.65+pn(vec2(p.x*3.7,p.y*.3+4.))*.35,f=1.-smoothstep(.4,2.6,p.y+a*1.6);
diffuseColor.rgb*=mix(.84,1.12,a)*(1.-.45*smoothstep(.52,.82,s)*smoothstep(1.,5.,p.y))*mix(vec3(1.),vec3(1.05,.99,.88),pn(p*.55+31.))*mix(vec3(1.),vec3(.74,.75,.68),f);}`;
/** Loose ballast of the ground between the tracks, 1.6 m square, without the rusty middle that the tracks have. */
const bedTex = () => canvasTex(512, 512, g => { const r = rng(5), N = 512; g.fillStyle = '#5b544c'; g.fillRect(0, 0, N, N); for (let i = 0; i < 3400; i++) { const x = r() * N, y = r() * N, s = 7 + r() * 8, k = 118 + r() * 92, a = r() * 6.3; g.fillStyle = `rgb(${k | 0},${k * .965 | 0},${k * .92 | 0})`; for (const X of [x, x - N]) for (const Y of [y, y - N]) { g.beginPath(); for (let j = 0; j < 5; j++) g.lineTo(X + Math.cos(a + j * 1.257) * s * (.72 + ((j * 7 + i) % 5) * .09), Y + Math.sin(a + j * 1.257) * s * .8); g.fill(); } } });
const pioMats = (q: number, [map, normalMap]: [THREE.DataTexture, THREE.DataTexture], leaf: THREE.Texture, blades: THREE.Texture) => (u: Uniforms): Record<string, THREE.Material> => {
  const rubble = bake(new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: .96, ...(q ? { normalMap, normalScale: new THREE.Vector2(.9, .9) } : {}) }), u, s => { s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${NOISE}`).replace('#include <map_fragment>', WEATHER); }, 'piorubble');
  rubble.addEventListener('dispose', () => { map.dispose(); normalMap.dispose(); });
  const plant = (t: THREE.Texture) => { const m = bake(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: .9, side: THREE.DoubleSide, alphaTest: .42, envMapIntensity: .5 }), u, s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); }, 'pioleaf'); m.addEventListener('dispose', () => t.dispose()); return m; };
  const bt = bedTex(), bal = bake(new THREE.MeshStandardMaterial({ map: bt, vertexColors: true, roughness: 1, envMapIntensity: .6 }), u); bal.addEventListener('dispose', () => bt.dispose());
  const st = slabTex(), wt = wornTex(), losa = bake(new THREE.MeshStandardMaterial({ map: st, vertexColors: true, roughness: .42, envMapIntensity: .7 }), u), worn = bake(new THREE.MeshStandardMaterial({ map: wt, vertexColors: true, roughness: .7, alphaTest: .4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), u); losa.addEventListener('dispose', () => st.dispose()); worn.addEventListener('dispose', () => wt.dispose());
  return { rubble, bal, losa, worn, pleaf: plant(leaf), pgrass: plant(blades) };
};
/** Crowns of leafy sprays growing out of rounded masses [x, y, z, radius, flatness], shaded as one body: tree, bush, and a bush that hangs over an edge towards +x. */
type Mass = [number, number, number, number, number];
const CROWN: Record<'tree' | 'bush' | 'spill', { n: number; size: number; mass: Mass[] }> = {
  tree: { n: 330, size: .62, mass: [[.2, 1.9, -.1, 1.3, 1], [0, .2, 0, 1.5, 1], [1.5, .9, .3, 1.3, .95], [-.4, 1, 1.5, 1.3, .95], [-1.5, .7, -.3, 1.25, .95], [.4, 1.1, -1.5, 1.3, .95], [1.7, -.6, 1.1, 1.15, .85], [-.9, -.8, 1.8, 1.2, .85], [-1.8, -.5, -1, 1.15, .85], [.9, -.7, -1.8, 1.2, .85]] },
  bush: { n: 105, size: .34, mass: [[0, .6, 0, .7, .9], [.55, .4, .3, .55, .85], [-.45, .4, .4, .55, .85], [-.05, .35, -.6, .55, .85]] },
  spill: { n: 140, size: .33, mass: [[-.35, .5, 0, .75, .9], [.2, .35, .75, .6, .85], [.15, .3, -.7, .6, .85], [.5, -.15, .15, .5, .95], [.55, -.8, -.25, .4, 1.2], [.5, -1.35, .1, .28, 1.5]] },
};
const grown = new Map<string, Tmpl>();
function crown(k: keyof typeof CROWN, q: number, v: number): Tmpl {
  const id = k + q + v, old = grown.get(id); if (old) return old; const { n: N, size, mass: M } = CROWN[k], r = rng(v * 17 + N), n = Math.round(N * (q > 1 ? 1 : q ? .4 : .16)), sz = size * (q > 1 ? 1 : q ? 1.4 : 2), t: Tmpl = { p: [], n: [], uv: [], c: [], i: [] }, W = M.reduce((s, m) => s + m[3] * m[3], 0), lo = Math.min(...M.map(m => m[1] - m[3])), hi = Math.max(...M.map(m => m[1] + m[3])), V = THREE.Vector3;
  for (let i = 0; i < n; i++) {
    let w = (i + .5) / n * W, j = 0; while (j < M.length - 1 && (w -= M[j][3] ** 2) > 0) j++; const [x, y, z, R, f] = M[j], h = 1 - 2 * r(), a = r() * 6.283, c = Math.sqrt(1 - h * h), D = new V(Math.cos(a) * c, h, Math.sin(a) * c), o = .45 + r() * .5, C = new V(x + D.x * R * o, y + h * R * f * o, z + D.z * R * o), Y = D.clone().add(new V((r() - .5) * 1.1, (k === 'spill' && y < 0 ? -.5 : .3) + (r() - .5) * .8, (r() - .5) * 1.1)).normalize(), X = new V(r() - .5, (r() - .5) * .6, r() - .5).cross(Y).normalize(), e = sz * (.8 + r() * .45), cell = (r() * 4) | 0, b = t.p.length / 3, sh = (.5 + .5 * o) * (.7 + .34 * (C.y - lo) / (hi - lo)) * (.88 + r() * .24), nn = new V(D.x, D.y * .75 + .45, D.z).normalize();
    for (const [g, l] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { t.p.push(C.x + (X.x * g + Y.x * l) * e, C.y + (X.y * g + Y.y * l) * e, C.z + (X.z * g + Y.z * l) * e); t.n.push(nn.x, nn.y, nn.z); t.uv.push(((cell & 1) + g * .5 + .5) / 2, ((cell >> 1) + l * .5 + .5) / 2); t.c.push(sh, sh, sh * .96); } t.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
  } grown.set(id, t); return t;
}
/** Tuft of dry grass: three crossed cards. */
const tuft = (v: number): Tmpl => { const t: Tmpl = { p: [], n: [], uv: [], c: [], i: [] }; for (let i = 0; i < 3; i++) { const a = i * 1.047 + v, x = Math.cos(a) * .42, z = Math.sin(a) * .42, c = ((v + i) % 4) / 4; t.p.push(-x, 0, -z, x, 0, z, x, .5, z, -x, .5, -z); for (let k = 0; k < 4; k++) { t.n.push(0, 1, 0); const s = k > 1 ? 1 : .7; t.c.push(s, s, s); } t.uv.push(c + .004, 0, c + .246, 0, c + .246, 1, c + .004, 1); t.i.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); } return t; };
/** Platforms further right than this from track 7 lie between tracks 4 and 6. */
const MID = -14;
/** High canopy over the platform of tracks 2 and 3, white sheets on dark iron: triple posts on square bases, a long tube on collars, close glazing bars. */
function glassCanopy(e: Env, p: Plat, x0: number, x1: number, clear: (a: number) => boolean) {
  const { b, q } = e, a0 = Math.max(p.a0 + 1, x0), a1 = Math.min(p.a1 - .3, x1); if (a1 - a0 < 8) return; focus(b, p); const F = b.fine, blue = rgb(0x5d666c), grey = rgb(0x4b5259), h = p.h;
  const lo = (a: number) => p.L(a) + .1, hi = (a: number) => p.R(a) - .1, D = (t: number, a: number) => lo(a) + (hi(a) - lo(a)) * t, yE = 5.04 + p.h, yR = yE + .78, y = (t: number) => yE + (yR - yE) * (1 - Math.abs(2 * t - 1));
  for (const [u, v] of [[.05, .44], [.56, .95]]) { b.sweep('paint', a => [[D(v, a), y(v)], [D(u, a), y(u)]], a0, a1, { col: rgb(0x9a9a97) }); b.sweep('paint', a => [[D(u, a), y(u) + .03], [D(v, a), y(v) + .03]], a0, a1, { col: rgb(0xb9c3c6) }); }
  const long = (t: number, w: number, z0: number, z1: number, col: RGB) => b.sweep('paint', a => { const d = D(t, a), z = y(t); return [[d - w, z + z0], [d - w, z + z1], [d + w, z + z1], [d + w, z + z0], [d - w, z + z0]]; }, a0, a1, { col });
  for (const t of [.035, .965]) long(t, .11, -.2, .1, grey); for (const t of [.455, .545]) long(t, .1, -.14, .07, grey); if (q) for (const t of [.18, .31, .69, .82]) long(t, .025, -.09, 0, grey); b.sweep('corr', a => [[D(.43, a), y(.43) + .06], [D(.5, a), yR + .16], [D(.57, a), y(.57) + .06]], a0, a1, { col: zinc, vs: 1 });
  b.tube('paint', a => D(.5, a), yE - .16, a0, a1, .13, { col: grey, seg: 12 });
  const n = Math.round((a1 - a0) / (q > 1 ? .72 : q ? 1.8 : 6)); for (let i = 0; i <= n; i++) { const a = a0 + .05 + (a1 - a0 - .1) * i / n; for (const [u, v] of [[.05, .45], [.55, .95]]) b.beam('paint', [D(u, a), y(u) - .035, a], [D(v, a), y(v) - .035, a], .045, .07, { col: grey }); }
  const N = Math.max(1, Math.round((a1 - a0 - 3) / 9.8)); for (let i = 0; i <= N; i++) {
    const a = a0 + 1.5 + (a1 - a0 - 3) * i / N, d = D(.5, a), T = yE - .3, P = (t: number, z: number): P3 => [D(t, a), z, a]; for (const t of [.05, .95]) { b.beam('paint', P(.5, yE - .22), P(t, yE - .12), .1, .12, { col: grey }); if (q) for (const k of [.28, .62]) { const u = .5 + (t - .5) * k, v = .5 + (t - .5) * (k + .3); b.beam('paint', P(u, yE - .2), P(v, y(v) - .08), .06, .06, { col: grey }); } if (q && i < N) for (const z of [1, 2]) { const A = a + (a1 - a0 - 3) / N * (z - 1) / 2, Z = A + (a1 - a0 - 3) / N / 2, m = z === 1 ? .5 : t, o = z === 1 ? t : .5; b.beam('paint', [D(m, A), yE - .16, A], [D(o, Z), yE - .16, Z], .05, .05, { col: grey }); } }
    if (!clear(a)) continue; b.rbox('paint', d, h, a, .62, .34, .56, { col: blue, r: .03 }); const G = F ? 16 : 7, tube = (x: number, z: number, R: number, col: RGB) => b.pipe('paint', [[d + x, h + .3, a + z], [d + x, T, a + z]], R, { col, seg: G }); tube(-.15, .08, .09, blue); tube(.15, .08, .09, blue); tube(0, -.12, .09, blue); if (q) tube(0, .17, .05, rgb(0x8c9094));
    if (F) for (const x of [-1, 1]) b.pipe('paint', [0, 1, 2, 3, 4, 5, 6].map(k => [d + x * (.2 + Math.sin(k * Math.PI / 6) * .3), T - .3 + k * .1, a] as P3), .05, { col: rgb(0x8f8d86), seg: 8 });
    if (q && i % 2 === 0) { const w = .8, X = d + .36 + w / 2, Y = h + 3.3; for (const [x, s] of [[X, 1], [d - .36 - w / 2, -1]]) { b.rbox('paint', x, Y - .28, a, w, .56, .1, { col: rgb(0x7d8286) }); b.rbox('paint', x - s * (w / 2 - .06), Y - .29, a, .13, .58, .12, { col: red });
      for (const f of [1, -1] as const) { const z = a + f * .056, x1 = x + s * .06, R = .24, k = (u: number, g: number): P3 => [x1 + u * f, Y + g, z]; b.quad('paint', ...([k(0, -R), k(-R, 0), k(0, R), k(R, 0)] as [P3, P3, P3, P3]), { col: red, lit: .3 }); if (F) { const L = letters(num(e, p, a, s), 14), c = .2; for (let j = 0; j < L.r.length; j += 4) { const u = (i: number) => (L.r[i] - L.w / 2) * c, g = (i: number) => (L.r[i] - .5) * c, o = (U: number, V: number): P3 => [x1 - U * f, Y + V, z + f * .004]; b.quad('paint', o(u(j), g(j + 2)), o(u(j + 1), g(j + 2)), o(u(j + 1), g(j + 3)), o(u(j), g(j + 3)), { col: white, lit: .3 }); } } } } }
    if (q) { b.add('paint', bellT, d + .75, yE - .75, a + 1.1, { col: rgb(0xb9b4a6) }); b.rbox('paint', d + .75, yE - .8, a + 1.1, .16, .02, .16, { col: [1, .96, .86], lit: 2.4 }); b.rbox('paint', d + .75, yE - .4, a + 1.1, .03, .3, .03, { col: grey }); } p.busy.push({ a0: a - .55, a1: a + .55, d0: d - .55, d1: d + .55 });
  }
  e.covers.push({ p, a0, a1, y: yE - .3 });
}
/** Number of the track on one side of a platform, counted from the hill side as the station does. */
const num = (e: Env, p: Plat, a: number, s: number) => { const x = e.tf.s * ((s < 0 ? p.L(a) : p.R(a)) + s * 1.65 - e.tf.d(0)); return String(pioVia(x)); };
const bellT = latheT([[.26, 0], [.24, .1], [.08, .22], [.05, .34], [0, .341]], 16);
/** Slim black post with a lantern like an upturned cone; every other one carries a pair of loudspeakers. */
function coneLamp(b: Builder, d: number, y: number, a: number, arms: boolean, F: boolean) {
  const n = F ? 14 : 6, k = rgb(0x23221f); b.rbox('paint', d, y, a, .32, .05, .32, { col: k }); b.add('paint', latheT([[.075, 0], [.06, .5], [.045, 1]], n), d, y, a, { sc: [1, 6.35, 1], col: k }); b.add('paint', latheT([[.075, 0], [.1, .03], [.33, .62]], n), d, y + 6.3, a, { col: rgb(0xa99b7c), lit: 1.1 }); b.add('paint', latheT([[.35, 0], [.35, .05], [.12, .1], [0, .101]], n), d, y + 6.92, a, { col: k }); b.addLamp({ d, y: y + 6.2, a0: a, a1: a, i: 3.2 });
  if (arms) for (const s of [-1, 1]) { b.beam('paint', [d, y + 3.75, a], [d + s * .62, y + 3.75, a], .035, .035, { col: rgb(0xb7b6b0) }); b.beam('paint', [d + s * .62, y + 3.77, a], [d + s * .62, y + 3.52, a], .035, .035, { col: rgb(0xb7b6b0) }); b.add('paint', bellT, d + s * .62, y + 3.28, a, { sc: .7, col: rgb(0xc9c8c1) }); }
}
/** Old carriages on the siding below the wall: a green steel one and the brown timber ones of the tourist train. */
function coach(e: Env, K: ReturnType<typeof kit>, d: number, a: number, green: boolean) {
  const { b, q } = e, { B, bar, two, P } = K, L = 19, h = L / 2, body = green ? rgb(0x2f4b3b) : rgb(0x503629), in0 = green ? h : h - 1.15, W = 1.42, low = rgb(0x1f1e1c), lid = green ? rgb(0x9a9d9b) : rgb(0x77787a), S = 3.42;
  B('paint', d - 1.3, d + 1.3, .82, 1.08, a - h, a + h, low); B(green ? 'paint' : 'slat', d - W, d + W, 1.08, S, a - in0, a + in0, body, { us: green ? 0 : 2 });
  const z = tfSweep(e, a - h - .1, a + h + .1), roof = (o: number): [number, number][] => Array.from({ length: 9 }, (_, i) => { const t = i / 4 - 1; return [z.d(d) + t * (W + .1 + o), P(0, 0, 0)[1] + S - .05 + o + .62 * Math.sqrt(Math.max(0, 1 - t * t * .97))]; }); b.sweep('paint', roof(0), z.a0, z.a1, { col: lid, smooth: true, step: 40 }); for (const g of [-1, 1]) two('paint', [d - W - .1, S - .06, a + g * (h + .1)], [d + W + .1, S - .06, a + g * (h + .1)], [d + .75, S + .46, a + g * (h + .1)], [d - .75, S + .46, a + g * (h + .1)], { col: lid });
  if (q) for (let i = 0; i < 6; i++) B('paint', d - .16, d + .16, S + .5, S + .82, a - h + 2 + i * 3, a - h + 2.32 + i * 3, rgb(0x5e6061));
  const n = green ? 8 : 14, w = in0 * 2 / n; for (const s of [-1, 1]) { const x = d + s * (W + .012); for (let i = 0; i < n; i++) { const c = a - in0 + w * (i + .5), g = green ? .56 : .38; if (green && (i === 0 || i === n - 1)) { B('paint', x - .02, x + .02, 1.1, 3.2, c - .42, c + .42, rgb(0x27402f)); B('win', x - .03, x + .03, 2.1, 2.95, c - .26, c + .26, rgb(0x232b2c), { lit: .05 }); continue; }
      B('paint', x - .02, x + .02, 1.98, 3.02, c - g - .07, c + g + .07, green ? rgb(0x47604f) : rgb(0x6a4a37)); B('win', x - .03, x + .03, 2.06, 2.94, c - g, c + g, rgb(0x2a3334), { lit: .05 }); if (q && !green) B('paint', x - .035, x + .035, 2.66, 2.7, c - g, c + g, body); }
    B('paint', x - .02, x + .03, 1.84, 1.9, a - in0, a + in0, green ? rgb(0xa79b62) : rgb(0x3b271d)); if (q) { bar([d + s * 1.15, .78, a - 5.2], [d + s * 1.15, .42, a - 2], .05, low); bar([d + s * 1.15, .42, a - 2], [d + s * 1.15, .42, a + 2], .05, low); bar([d + s * 1.15, .42, a + 2], [d + s * 1.15, .78, a + 5.2], .05, low); } }
  for (const g of [-1, 1]) { const c = a + g * (h - 3.1); for (const s of [-1, 1]) { B('paint', d + s * 1.02 - .06, d + s * 1.02 + .06, .4, .78, c - 1.5, c + 1.5, low); for (const v of [-1, 1]) b.pipe('paint', [P(d + s * .7, .46, c + v * 1.1), P(d + s * .88, .46, c + v * 1.1)], .46, { col: rgb(0x33302d), seg: q > 1 ? 18 : 8 }), b.box('paint', e.tf.d(d + s * .8), P(0, .1, 0)[1], e.tf.a(c + v * 1.1), .1, .72, .72, { col: rgb(0x2a2725) }); bar([d + s * .87, .98, a + g * h], [d + s * .87, .98, a + g * (h + .55)], .16, low); B('paint', d + s * .87 - .2, d + s * .87 + .2, .78, 1.18, a + g * (h + .57) - .03, a + g * (h + .57) + .03, rgb(0x4a4744)); }
    if (green) { B('paint', d - .5, d + .5, 1.1, 3.1, a + g * (h + .02) - .03, a + g * (h + .02) + .03, rgb(0x1e2a24)); for (const s of [-1, 1]) B('paint', d + s * 1.05 - .1, d + s * 1.05 + .1, 1.15, 1.36, a + g * (h + .06) - .05, a + g * (h + .06) + .05, red, { lit: .1 }); } else { for (const s of [-1, 1]) { bar([d + s * 1.34, 1.08, a + g * (h - .06)], [d + s * 1.34, S, a + g * (h - .06)], .07, low); K.rail([d + s * 1.34, 1.08, a + g * (h - .06)], [d + s * .45, 1.08, a + g * (h - .06)], low, .95); } B('paint', d - .36, d + .36, 1.1, 3, a + g * (in0 + .01) - .02, a + g * (in0 + .01) + .02, rgb(0x2c1c14)); } }
}
const tfSweep = (e: Env, a0: number, a1: number) => { const [x, y] = e.tf.ra([a0, a1]); return { a0: x, a1: y, d: e.tf.d }; };
export function* principepio(e: Env): Generator<void, void> {
  const { b, tf, q } = e, s = tf.s, K = kit(e), { P, box, B, bar, two, rail } = K, through = e.c.route === 'C10F' || e.c.route === 'C7R', gnd = through ? -4.6 : -8.5, UP = 7.02, E = 14.5, R = 8.2, cut = 157; const stone = yield* rubbleMaps(fine(1024, 512, 512)); yield; const leafT = foliageTex(false, fine(1024, 512, 512)); yield; e.own = pioMats(q, stone, leafT, grassTex()); yield;
  // Two levels one storey apart: vía 1 with its platform below, tracks 2 to 7 above. Both are given from the rails of the player's own track.
  yield;
  const Zl = through ? 0 : -PIO_STOREY, Zu = through ? PIO_STOREY : 0, V = kit(e, Zl), H = kit(e, Zu), S0 = e.c.station.s, y00 = e.c.frame(S0).p.y, own = (a: number) => e.c.frame(S0 + tf.a(a)).p.y - y00, bed = (a: number, z: number) => own(a) + (z - own(a)) * pioReach(a), O = [0, 0, 0, 0, 0];
  /** How far the player's track has strayed from the straight reference axis, in its own metres to the right: what belongs to the building must not follow it. */
  yield;
  const stray = (a: number) => { b.sp.at(0, 0, a, O); return O[0] * s * PIO_AXIS[0] + O[2] * s * PIO_AXIS[1]; }; for (const x of e.plats) { const { L, R } = x; if (!x.snapL) x.L = a => L(a) - stray(a); if (!x.snapR) x.R = a => R(a) - stray(a); }
  yield;
  e.num = (p, k, a) => Number(num(e, p, a, k)); const G = islands(e); for (const { p, of } of G) for (const x of [p, ...of]) x.h = .68 + (tf.s * (x.mid(tf.a(0)) - tf.d(0)) > 5 ? Zl : Zu);
  // tubes of the canopies and of the wall, lit before anything they shine on is built
  for (const { p } of G) { const m = tf.s * (p.mid(tf.a(0)) - tf.d(0)), [x0, x1] = tf.ra([-97, 81]); if (m > 0) continue; b.addLamp({ d: p.mid(0), y: p.h + (m > MID ? 3.1 : 4.7), a0: Math.max(p.a0, x0), a1: Math.min(p.a1, x1), i: m > MID ? 2.6 : 1.7 }); } { const [x0, x1] = tf.ra([-60, 84]); b.addLamp({ d: tf.d(-28), y: 5 + Zu, a0: x0, a1: x1, i: 2 }); }
  yield;
  for (const x of e.plats) if (Math.abs(tf.s * (x.mid(tf.a(0)) - tf.d(0)) - 3.7) < 1.5) { if (s > 0) { const R = x.R; x.R = a => R(a) - .35; } else { const L = x.L; x.L = a => L(a) + .35; } } // the wall below keeps clear of the slab of platform 7
  /** Ground under the upper tracks, `g` below their rails. In the ramp the player's own track may lie lower than the platforms' level: there it runs in a shallow dip. */
  yield;
  const dip = new Map<number, number>(); if (!through) for (let a = -292; a <= 92; a += 4) dip.set(a, s * (stray(tf.a(a)) - tf.d(0)));
  yield;
  const upper = (a: number, z: number, g: number, l: number, r: number) => {
    const y = (x: number) => bed(x, Zu) - g, w = (x: number) => Math.min(y(x), own(x) - .55), D = dip.get(a), E = dip.get(a + 8) ?? D, N = D !== undefined && y(a) - w(a) + y(z) - w(z) > .01, f = (d: number, h: number, x: number): P3 => [tf.d(d), h, tf.a(x)];
    const c: [number, number, number, number][] = [[l, l, y(a), y(z)]]; if (N) c.push([D! - 2.5, E! - 2.5, y(a), y(z)], [D! - 1.8, E! - 1.8, w(a), w(z)], [D! + 1.8, E! + 1.8, w(a), w(z)], [D! + 2.5, E! + 2.5, y(a), y(z)]); c.push([r, r, y(a), y(z)]);
    for (let i = 0; i + 1 < c.length; i++) { const [A, B] = [c[i], c[i + 1]], u: [number, number, number, number] = [A[0] * .62, a * .62, B[0] * .62, z * .62]; if (s > 0) b.quad('bal', f(A[0], A[2], a), f(B[0], B[2], a), f(B[1], B[3], z), f(A[1], A[3], z), { col: rgb(0x877c6b), uv: u }); else b.quad('bal', f(B[1], B[3], z), f(A[1], A[3], z), f(A[0], A[2], a), f(B[0], B[2], a), { col: rgb(0x877c6b), uv: [u[2], u[3], u[0], u[1]] }); }
  };
  yield;
  yield* b.sp.rigidly(0, function* () {
    b.sp['lock'] = [0, 0, 0, s * PIO_AXIS[0], s * PIO_AXIS[1], 0, 0]; // the same axes for all four routes, whose tracks leave the station at slightly different angles
    // both train sheds: double pitch, zinc outside, dark boards with translucent sheets inside
    yield;
    const roof = (S: ReturnType<typeof box>, ends: [number, number]) => { const [a0, a1] = S.a, [d0, d1] = S.d, m = (d0 + d1) / 2, hw = (d1 - d0) / 2; for (const k of [-1, 1]) { const A = m + k * (hw + .8), x0 = a0 - (s > 0 ? ends[0] : ends[1]), x1 = a1 + (s > 0 ? ends[1] : ends[0]), y0 = E - .3, T = E + R, y = (d: number) => y0 + (T - y0) * (1 - Math.abs(d - m) / (hw + .8)), pr: [number, number][] = k < 0 ? [[A, y0], [m, T]] : [[m, T], [A, y0]]; b.sweep('corr', pr, x0, x1, { col: zinc, vs: 1, step: 40 }); b.sweep('corr', [...pr].reverse().map(([d, z]) => [d, z - .16]), x0, x1, { col: rgb(0x6b5d56), vs: 1, step: 40 });
        for (const [u, v] of [[.3, .5], [.57, .9]]) { const D0 = m + k * hw * (1 - v), D1 = m + k * hw * (1 - u), [l, r] = D0 < D1 ? [D0, D1] : [D1, D0]; for (let a = a0 + 2; a < a1 - 5; a += 8) { b.quad('win', [l, y(l) + .05, a], [r, y(r) + .05, a], [r, y(r) + .05, a + 7], [l, y(l) + .05, a + 7], { col: rgb(0x9fb2b6), lit: .04 }); b.quad('paint', [r, y(r) - .2, a], [l, y(l) - .2, a], [l, y(l) - .2, a + 7], [r, y(r) - .2, a + 7], { col: rgb(0x8b8c8a), lit: .02 }); } }
        b.box('paint', A, y0 - .22, (x0 + x1) / 2, .3, .26, x1 - x0, { col: rust }); } const L = 3.2, T = E + R; b.sweep('corr', [[m - L, T - .5], [m, T + 1.1], [m + L, T - .5]], a0 + 2, a1 - 2, { col: rgb(0x7f878a), vs: 1, step: 40 }); };
    yield;
    const gable = (d0: number, d1: number, a: number, glass: boolean, o: number) => { const m = (d0 + d1) / 2, hw = (d1 - d0) / 2, y = (d: number) => E + (R - .3) * (1 - Math.abs(d - m) / hw), n = q < 1 ? 10 : 20; for (let i = 1; i < n; i++) { const d = d0 + hw * 2 * i / n; bar([d, E, a], [d, y(d), a], i % 2 ? .07 : .14, rust); } for (let k = 1; k < 5; k++) { const h = R * k / 5, x = hw * (1 - k / 5); bar([m - x, E + h, a], [m + x, E + h, a], .06, rust); } for (const k of [-1, 1]) { bar([m + k * (hw + .7), E - .1, a], [m, E + R - .1, a], .3, rust, .55); bar([m + k * hw, E, a], [m, E + R * .62, a], .12, rust); }
      if (glass) for (let i = 0; i < 12; i++) { const x = d0 + hw * i / 6, z = d0 + hw * (i + 1) / 6; two('win', [x, UP, a + o], [z, UP, a + o], [z, y(z), a + o], [x, y(x), a + o], { col: rgb(0x33444a), lit: .14 }); } };
    // long shed, now the shopping centre: dark glazing between iron posts towards the tracks
    yield;
    roof(box([27.5, 61], [-37, 163]), [.6, 0]); gable(27.5, 61, -37, true, .1); arcade(e, K, u => [27.5 + u, -37.1], 33.5, 10.4, E, 4.2, false); B('conc', 27.5, 61, gnd, UP, -37.2, -36.8, concr, { us: .25 }); B('conc', 27.3, 27.8, -7.5, 4.4, -37, 95.4, wall, { us: .25 });
    yield;
    two('win', [27.6, 4.4, -37], [27.6, 4.4, 95.2], [27.6, E, 95.2], [27.6, E, -37], { col: rgb(0x2c3a40), lit: .14 }); const n = 16; for (let i = 0; i <= n; i++) { const a = -37 + 8.2 * i; B('paint', 27.05, 27.6, 4.4, E, a - .22, a + .22, rust); if (i === n) break; for (let j = 1; j < (q < 1 ? 2 : 5); j++) { const z = a + 8.2 * j / (q < 1 ? 2 : 5); bar([27.45, 4.4, z], [27.45, E, z], .08, rust); } for (const y of [6.2, 8.4, 10.6, 12.6]) bar([27.45, y, a], [27.45, y, a + 8.2], .07, rust); }
    yield;
    { const c = tf.a(-37.35), f = s > 0 ? 'B' : 'F'; b.panel('paint', tf.d(44.2), 17.6, c, 2.6, 2.6, f, { col: white }); b.panel('paint', tf.d(44.2), 17.9, c - s * .02, .1, .9, f, { col: dark }); b.panel('paint', tf.d(43.8), 17.55, c - s * .02, .8, .1, f, { col: dark }); } // clock
    yield;
    building(b, { ...box([27.5, 60], [-194, -37.6]), y0: gnd, h: 14.6 + Zl, floors: 2, wall: 'panel', tint: rgb(0xcfc6b2), win: 'none', trim: rgb(0xb7ae9c), roof: 'flat' }); { const { B, rail } = V; for (let a = -188; a < -40; a += 12) B('paint', 27.42, 27.5, 5.6, 14.4, a, a + .06, rgb(0x8f8b80)); B('panel', 27.38, 27.49, 4.4, 6, -194, -37.6, rgb(0x5f6b7d)); for (const [a, l, h] of [[-176, 9, 3], [-150, 14, 2.2], [-118, 7, 4.2], [-96, 12, 2.4], [-70, 8, 4]]) { B('slat', 27.6, 31, 14.6, 14.6 + h, a, a + l, rgb(0x3b3e40), { us: 1 }); B('paint', 27.7, 29.4, 14.6 + h, 15 + h, a + 1, a + 3, rgb(0x9ba0a2)); } rail([27.8, 15.1, -193], [27.8, 15.1, -38], rgb(0x6f7376)); }
    // transverse nave over the concourse, open to the platforms below its lattice girder
    yield;
    roof(box([-12.5, 27.5], [85.3, 163]), [.7, 0]); yield* pioScreen(e, K, -12.5, 27.5, 85.3, 9.4, E, R); arcade(e, K, u => [-12.5, 85.3 + u], 77.7, 10.5, E, 4.32, true);
    yield;
    for (let i = 0; i <= 6; i++) { const a = 85.3 + 77.4 * i / 6; for (const [d, y0] of [[-12.5, UP], [27, i ? 4.4 : UP]] as [number, number][]) { B('paint', d - .3, d + .3, y0 + 2.8, E, a - .3, a + .3, rust); B('paint', d - .5, d + .5, y0, y0 + 2.8, a - .5, a + .5, dark); B('paint', d - .6, d + .6, y0 + 2.55, y0 + 2.8, a - .6, a + .6, dark); if (q) for (const z of [-1, 1]) { const c = (k: number): P3 => [d, 10.5 - 3 + Math.sin(k * Math.PI / 8) * 3, a + z * (.3 + (1 - Math.cos(k * Math.PI / 8)) * 3)]; if (a + z * 3 > 85 && a + z * 3 < 164) for (let k = 0; k < 4; k++) bar(c(k), c(k + 1), .14, rust); } }
      if (!i) continue; for (const k of [-1, 1]) { const x = 7.5 + k * 19.7, t: P3 = [7.5, E + R - .7, a], f: P3 = [x, E - .3, a], h: P3 = [7.5 + k * 9.85, E + R / 2 - .5, a], l: P3 = [7.5 + k * 7.6, E + 1.7, a]; bar(f, t, .22, rust, .4); bar(f, l, .1, rust); bar(l, t, .1, rust); bar(l, h, .14, rust); bar(l, [7.5, E + 1.7, a], .09, rust); } } // Polonceau trusses
    // lean-to on the hill side with its rubble wall
    yield;
    { const S = box([-32.7, -12.5], [85.3, 163]); for (const u of [0, 1]) { const g = (d: number) => 9.1 + (d + 32.7) / 20.2 * 1.6 - u * .1, p: [number, number][] = [[tf.d(-32.7), g(-32.7)], [tf.d(-12.5), g(-12.5)]]; p.sort((x, y) => x[0] - y[0]); if (u) p.reverse(); b.sweep('corr', p, S.a[0], S.a[1], { col: u ? rgb(0x4a4f50) : zinc, vs: 1, step: 40 }); } for (let a = 86; a < 160; a += 5) two('paint', [-30, 9.19, a], [-15, 10.4, a], [-15, 10.4, a + 2.6], [-30, 9.19, a + 2.6], { col: rgb(0xeef0ec), lit: .05 }); B('stone', -33.3, -32.7, -.5, 9.1, 85.3, 163, rgb(0x9b9081), { us: .3 }); for (let a = 86; a <= 163; a += 9.6) { bar([-22, UP, a], [-22, 9.9, a], .2, iron); bar([-32.6, 9, a], [-12.5, 10.5, a], .1, iron, .2); } bar([-32.7, 9, 85.3], [-12.5, 10.6, 85.3], .14, iron, .3); }
    // passenger building of 1882 along Paseo de la Florida: red render, white dressings, tiled roofs
    yield;
    const old = (d: [number, number], a: [number, number], h: number, rise: number, bay: number) => { const m = gnd + (h - gnd) * .52; building(b, { ...box(d, a), y0: gnd, h: m, floors: 1, wall: 'plaster', tint: brick, trim, base: rgb(0x9a968e), win: 'arch', quoin: true, bay }); building(b, { ...box(d, a), y0: m, h, floors: 1, wall: 'plaster', tint: brick, trim, win: 'grid', quoin: true, roof: 'hip', roofCol: tile, rise, bay }); };
    yield;
    old([61.6, 84], [-14, 141], 9.4, 2.6, 4.4); for (const x of [[-15.7, -1.8], [43.3, 82], [127.4, 141.7]] as [number, number][]) old([61.3, 89], x, 11.4, x[0] > 40 && x[0] < 50 ? 4.4 : 3, 4);
    // head building of 1928 on Cuesta de San Vicente, white, between two domed towers
    yield;
    const head = { y0: gnd, wall: 'plaster', tint: white, trim, base: rgb(0xb9b5aa), quoin: true }; const face = (d: [number, number], y0: number, h: number, floors: number, win: 'arch' | 'grid') => building(b, { ...head, ...box(d, [163, 187.5]), y0, h, floors, win, roof: 'flat', bay: 4.6 }); face([27.5, 73], gnd, UP, 3, 'arch'); for (const d of [[-14, 27.5], [27.5, 73]] as [number, number][]) { face(d, UP, UP + 4.4, 1, 'arch'); face(d, UP + 4.4, 20.5, 2, 'grid'); }
    yield;
    for (const d of [[-17.4, -3.4], [69.4, 85.5]] as [number, number][]) { const T = box(d, [177, 192]), x = (T.d[0] + T.d[1]) / 2, z = (T.a[0] + T.a[1]) / 2, r = (T.d[1] - T.d[0]) * .36; building(b, { ...head, ...T, ...(d[0] < 0 ? { y0: UP } : {}), h: 24.5, floors: d[0] < 0 ? 4 : 5, win: 'arch', roof: 'flat', bay: 3.6 }); b.add('plaster', latheT([[1, 0], [1, .92], [1.09, .93], [1.09, 1]], 24), x, 24.5, z, { sc: [r, 4.2, r], col: white }); for (let i = 0; i < 8; i++) { const t = (i + .5) * Math.PI / 4; b.box('win', x + Math.cos(t) * (r - .1), 25.3, z + Math.sin(t) * (r - .1), 1.3, 2.4, 1.3, { col: rgb(0x34454c), ry: t, lit: .5 }); } b.add('paint', dome, x, 28.7, z, { sc: [r, r * .95, r], col: rgb(0x9fa8ab) }); }
    // sunken through track: ribbed concrete wall with cable runs, railing and plant on the paved strip above
    yield;
    { const { P, B, bar, rail } = V, W = 18.1, N0 = -212, H0 = 4.4, U0 = N0, bank = rgb(0x857b6d), up = (a: number, z = Zl) => bed(a, z) - Zl; for (let a = N0; a < 98; a += 8) { const z = Math.min(a + 8, 98), y = H0 + up(a), Y = H0 + up(z), y0 = up(a) - .7, Y0 = up(z) - .7; b.quad('conc', P(W, Y0, z), P(W, y0, a), P(W, y, a), P(W, Y, z), { col: wall, uv: [0, 0, 2, 1.2] }); b.quad('conc', P(W + .45, y0, a), P(W + .45, Y0, z), P(W + .45, Y, z), P(W + .45, y, a), { col: wall, uv: [0, 0, 2, 1.2] }); b.quad('pave', P(W, y, a), P(27.4, y, a), P(27.4, Y, z), P(W, Y, z), { col: rgb(0x8f8b83), uv: [0, 0, 4, 3.4] });
      b.quad('conc', P(W, .9, a), P(27.4, .9, a), P(27.4, .9, z), P(W, .9, z), { col: wall, uv: [0, 0, 4, 3.4] }); b.quad('conc', P(27.4, y - .14, a), P(W, y - .14, a), P(W, Y - .14, z), P(27.4, Y - .14, z), { col: wall, uv: [0, 0, 4, 3.4] }); }
    // floor of the cutting: ballast from wall to wall
    yield;
    for (let a = -470; a < 98; a += 8) { const z = Math.min(a + 8, 98), y = up(a) - .93, Y = up(z) - .93, deep = (z: number) => up(z, Zu) - up(z) > .9, L = a < -126 ? (deep(a) ? 10.4 : pioBare(z) - .3) : through ? 13 : 5.9, l = a < -126 ? (deep(a) ? 10.4 : pioBare(a) - .3) : L; b.quad('bal', P(l, y, a), P(W + .1, y, a), P(W + .1, Y, z), P(L, Y, z), { col: bank, uv: [0, a * .62, (W - l) * .62, z * .62] }); if (a < -210 && deep(a)) b.quad('bal', P(3.2, up(a, Zu) - .88, a), P(10.5, up(a, Zu) - .88, a), P(10.5, up(z, Zu) - .88, z), P(3.2, up(z, Zu) - .88, z), { col: rgb(0x8a8069), uv: [0, a * .62, 4.5, z * .62] }); }
    yield;
    if (q) { const r = rng(77); for (let i = 0; i < (q > 1 ? 150 : 60); i++) { const a = -462 + 232 * r(), w = .7 + r() * .35, k = .5 + r() * .7, d = pioBare(a) + .5 + r() * Math.max(.5, (up(a, Zu) - up(a) > .9 ? 9.2 : 10.2) - pioBare(a)); b.add('pgrass', tuft(i % 4), tf.d(d), up(a, Zu) - .92 + Zl, tf.a(a), { sc: [k, k * (.7 + r() * .6), k], ry: r() * 6.283, col: [w * .9, w, w * .74] }); } }
    // north of the station: retaining wall and parapet between vía 1 and the street, the street coming down to the rails, then the plain boundary wall
    yield;
    { const top = (a: number) => up(a) + pioStreet(a), cap = rgb(0xb4b1a8), F = (a: number, z: number, y0: (a: number) => number, y1: (a: number) => number, o: number, face: 1 | -1, m: string, col: RGB) => { const k = pioKerb(a) + o, K2 = pioKerb(z) + o, A = P(k, y0(a), a), Z = P(K2, y0(z), z), ZT = P(K2, y1(z), z), AT = P(k, y1(a), a); if (face < 0) b.quad(m, Z, A, AT, ZT, { col, uv: [z * .125, 0, a * .125, .6] }); else b.quad(m, A, Z, ZT, AT, { col, uv: [a * .125, 0, z * .125, .6] }); };
      const foot = (a: number) => up(a) - 1.3, st = q < 1 ? 8.8 : through && q > 1 ? 2.2 : 4.4, n = Math.round(396 / st); for (let i = 0; i < n; i++) { const a = -212 - (i + 1) * st, z = a + st, k = pioKerb((a + z) / 2), road = a > -492, h = road ? 1.25 : 1.75, y = Math.min(top(a), top(z)), c = i % 7 < 2 ? rgb(0x8b7355) : i % 5 === 1 ? rgb(0xaaa391) : rgb(0x9c9482);
        F(a, z, foot, top, 0, -1, 'conc', wall); F(a, z, top, u => top(u) + h, .06, -1, 'conc', road ? c : wall); F(a, z, u => top(u) - .8, u => top(u) + h, .26, 1, 'conc', road ? c : wall); for (const [o, f] of [[0, -1], [.32, 1]] as const) F(a, z, u => top(u) + h, u => top(u) + h + .12, o, f, 'conc', cap); b.quad('conc', P(pioKerb(a), top(a) + h + .12, a), P(pioKerb(a) + .32, top(a) + h + .12, a), P(pioKerb(z) + .32, top(z) + h + .12, z), P(pioKerb(z), top(z) + h + .12, z), { col: cap });
        if (q) B('conc', k - .06, k + .38, y - .3, y + h, a - .07, a + .07, rgb(0x7f7768)); if (!road) continue; if (q || i % 2 === 0) bar([k + .16, y + h, a], [k + .16, y + h + .8, a], .05, rgb(0x70757a)); const j = q ? 1 : 2; if (i % j === 0) for (const o of q ? [.42, .78] : [.78]) bar([pioKerb(z - st * j) + .16, top(z - st * j) + h + o, z - st * j], [pioKerb(z) + .16, top(z) + h + o, z], o > .5 ? .06 : .035, rgb(0x70757a)); }
      // where the street turns away from the line, the wall turns with it
      { const t = top(-212); B('conc', 16.7, 27.6, t - .8, t + 1.25, -212.3, -212, rgb(0x9c9482), { us: .4 }); B('conc', 16.7, 27.6, t + 1.25, t + 1.37, -212.36, -211.94, cap); B('conc', 16.7, W + .45, -1.3, H0 + 1.3, -212, -211.7, wall, { us: .3 }); rail([16.8, t + 1.3, -212.1], [27.4, t + 1.3, -212.1], rgb(0x70757a), .8); } }
    yield;
    for (let a = N0; a < -34; a += 2.2) { const k = Math.round((a - N0) / 2.2), c = k % 7 < 2 ? rgb(0x8b7355) : k % 5 === 1 ? rgb(0xaaa391) : rgb(0x9c9482); B('conc', W + .08, W + .18, H0 + .06, H0 + 1.2, a + .05, a + 2.15, c, { us: .4 }); B('paint', W - .02, W + .28, H0, H0 + 1.38, a - .06, a + .06, rgb(0x7f7768)); if (q && k % 4 === 0) bar([W - .02, H0 + .8, a], [W - .02, H0 + 2.1, a], .05, rgb(0x6d675c)); } B('paint', W, W + .26, H0 + 1.2, H0 + 1.32, N0, -34, rgb(0x8c8473)); // concrete parapet panels, some stained with rust
    yield;
    B('conc', W - .06, W + .3, 4.28, 4.42, U0, 98, rgb(0xb4b1a8)); if (q) for (let a = U0 + 1; a < -60; a += q > 1 ? 2.2 : 4.4) B('paint', W - .07, W + .02, 2.5, 4.2, a, a + .16, rgb(0x4d4b48)); B('conc', W - .75, W - .02, -.5, -.12, N0, 97.9, rgb(0x908c83));
    yield;
    for (const [a, l, c] of [[74, 9, dark], [58, 5, rgb(0xb09a72)], [44, 8, dark], [12, 9, dark]] as [number, number, RGB][]) { B('slat', 21.4, 25.4, 4.4, 6.5, a - l / 2, a + l / 2, c, { us: 1 }); B('paint', 21.2, 25.6, 6.5, 6.7, a - l / 2 - .2, a + l / 2 + .2, rgb(0x6f6e6b)); } }
    // edge between track 7 on the upper level and platform 1 below it
    yield;
    const f7 = (x: number) => PIO_STOREY + .68 + (through ? Math.max(0, (x - 72) / 13.3) * (UP - PIO_STOREY - .68) : 0), word = (s: string, at: (u: number, v: number) => P3, c: number, rows: number, col: RGB, lit = .25) => { const L = letters(s, rows); for (let j = 0; j < L.r.length; j += 4) { const [l, m, v, w] = [0, 1, 2, 3].map(i => L.r[j + i] * c); b.quad('paint', at(l - L.w * c / 2, v), at(m - L.w * c / 2, v), at(m - L.w * c / 2, w), at(l - L.w * c / 2, w), { col, lit }); } };
    yield;
    { const { P, B, bar, two, rail } = V, X = 6.1, N1 = -126.6, face = rgb(0xdcdad2), mesh = rgb(0x8b9095); for (let a = N1; a < 85; ) { const z = Math.min(a < 0 ? Math.min(a + 6.4, 0) : a + 6.4, 85.3), y = f7(a), Y = f7(z); two('paint', [X, .66, a], [X, .66, z], [X, Y - .64, z], [X, y - .64, a], { col: face }); if (q) { const g = rgb(0x8d8b84), m = (y + .02) / 2, M = (Y + .02) / 2, k = (a + z) / 2; bar([X, m, a], [X, M, z], .035, g); bar([X, .66, a + .02], [X, y - .64, a + .02], .035, g); bar([X, .66, k], [X, (y + Y) / 2 - .64, k], .035, g); } two('paint', [X + .03, y - .64, a], [X + .03, Y - .64, z], [X + .03, Y, z], [X + .03, y, a], { col: red }); b.quad('paint', P(X - .7, y, a), P(X + .08, y, a), P(X + .08, Y, z), P(X - .7, Y, z), { col: rgb(0x9b9a94) }); rail([X, y, a], [X, Y, z], mesh, 1.25); a = z >= 85.3 ? 99 : z; }
      for (let a = N1; a < 85; a += 5.3) { const z = Math.min(85.3, a + 5.3); b.quad('losa', P(X, .67, a), P(8.8, .67, a), P(8.8, .67, z), P(X, .67, z), { col: rgb(0xc9c5bb), uv: [X / 2.4, a / 2.4, 8.8 / 2.4, z / 2.4] }); } B('conc', X + .02, X + .3, .66, .8, N1, 85, rgb(0x8c8779)); if (q) { for (let a = N1 + 2; a < 80; a += a < -100 ? 3.2 : 6.4) B('paint', X + .04, X + .2, f7(a) - .9, f7(a) - .7, a, a + 1.55, rgb(0xc9c1a4), { lit: 1.6 }); for (let a = -115; a < 50; a += 18) word('Príncipe Pío', (u, v) => P(X + .05, f7(a) - .47 + v, a + u), .27, q > 1 ? 14 : 8, white); for (let a = -104; a < 40; a += 12) b.rbox('paint', tf.d(X + .2), f7(a) - .12 + Zl, tf.a(a), .26, .2, .34, { col: rgb(0xd9d8d0) }); }
      B('paint', X, 12.3, .66, 3.96, N1 - .2, N1, rgb(0xe9e8e2)); if (q) { bar([X, 2.3, N1], [12.4, 2.3, N1], .035, rgb(0x8d8b84)); for (const d of [7.6, 9.3, 11]) bar([d, .66, N1], [d, 3.96, N1], .035, rgb(0x8d8b84)); } B('paint', X, 12.32, 3.96, 4.6, N1 - .21, N1 + .02, red); rail([X, 4.6, N1 - .1], [12.35, 4.6, N1 - .1], rgb(0xb4b8bb), 1.25); // closing wall at the north end
      for (let a = -374; a < N1; a += 8) { const z = Math.min(a + 8, N1), y = bed(a, Zu) - Zl - .1, Y = bed(z, Zu) - Zl - .1, l = bed(a, Zl) - Zl - .8, L = bed(z, Zl) - Zl - .8; if (y - l < 1 || Y - L < 1.05) continue; b.quad('conc', P(10.5, l, a), P(10.5, L, z), P(10.5, Y, z), P(10.5, y, a), { col: wall, uv: [0, 0, 2, 1.2] }); b.quad('conc', P(8.4, y - .16, a), P(10.62, y, a), P(10.62, Y, z), P(8.4, Y - .16, z), { col: rgb(0x9a968c), uv: [0, 0, 1, 2] }); rail([10.4, y, a], [10.4, Y, z], mesh, 1.1); } // the same edge north of the platform, plain concrete
    } H.rail([1.95, .68, -126.9], [5.9, .68, -126.9], rgb(0xa9b0b6), 1.25);
    // brick boundary wall that joins the old one along the street to the masonry
    yield;
    { const top = (a: number) => 7 + (a + 292) / 64 * 4 - pioRise(e.c.route) - Zl, red = rgb(0xd9917c), { P, B } = V, n = 13; for (let i = 0; i < n; i++) { const a = -292 + 66 * i / n, z = -292 + 66 * (i + 1) / n, d = paseoLine(a) + .1, D = paseoLine(z) + .1, y = top(a), Y = top(z), f = bed(a, Zu) - Zl - 1.3, F = bed(z, Zu) - Zl - 1.3, uv: [number, number, number, number] = [a / 2.4, 0, z / 2.4, (y - f) / 2.4]; b.quad('brick', P(d, f, a), P(D, F, z), P(D, Y, z), P(d, y, a), { col: red, uv }); b.quad('brick', P(D - .3, F, z), P(d - .3, f, a), P(d - .3, y, a), P(D - .3, Y, z), { col: red, uv }); b.quad('conc', P(d - .36, y + .08, a), P(d + .06, y + .08, a), P(D + .06, Y + .08, z), P(D - .36, Y + .08, z), { col: rgb(0xaaa59a) }); b.quad('conc', P(d + .06, y - .04, a), P(D + .06, Y - .04, z), P(D + .06, Y + .08, z), P(d + .06, y + .08, a), { col: rgb(0xaaa59a) }); B('brick', d - .34, d + .1, f, y + .02, a - .2, a + .2, red, { us: .4 }); }
      for (let a = -292; a < -224; a += 8) { const z = a + 8, y = bed(a, Zu) - Zl - .86, Y = bed(z, Zu) - Zl - .86; upper(a, z, .86, paseoLine(a), -13.6); } }
    // bed of the upper tracks
    yield;
    for (let a = -224; a < 85; a += 8) upper(a, Math.min(a + 8, 86.2), .62, Math.max(-39.5, paseoLine(a) - .4), a < -127 ? 10.5 : 5.9);
    yield;
    if (q) { const { B, bar } = H; B('paint', -2.1, -1.94, .3, .5, -196, -64, rgb(0xcfcdc3)); bar([-2.02, .4, -196], [-2.02, -.3, -199.5], .15, rgb(0xcfcdc3), .19); bar([-2.02, .4, -64], [-2.02, -.3, -60.5], .15, rgb(0xcfcdc3), .19); for (let a = -195; a < -64; a += 2.5) { B('paint', -2.07, -1.97, -.2, .3, a - .05, a + .05, rgb(0x55534c)); B('conc', -2.35, -1.95, -.4, -.12, a - .25, a + .25, rgb(0xb9b4a6)); } } // white guard between tracks 7 and 6
    // masonry wall below Paseo del Rey with bushes in its joints, siding with buffer stop and old carriages at its foot
    yield;
    { const { P, B, bar } = H, r = rng(2016), bow = 0, rise = pioRise(e.c.route) /* the routes put the rails at different heights, the street has one */, hw = (a: number) => Math.max(.9, paseoWall(a) + 2.05 - rise - Zu), Z0 = -248, face = (a: number, y: number) => paseoLine(a) + .74 - y * .016; const YL = 2.75; /* ledge */ let a = Z0; while (a < 85) { const z = Math.min(a + 6.5, 85), y = hw(a), Y = hw(z), low = Y > YL + .8 && y > YL + .8, rows = low ? [-1, YL, (YL + Math.min(y, Y)) / 2, 99] : [-1, 99]; for (let i = 1; i < rows.length; i++) { const o = low && i === 1 ? .16 : 0, y0 = rows[i - 1], y1 = Math.min(rows[i], y), Y1 = Math.min(rows[i], Y); b.quad('rubble', P(face(a, y0) + o, y0, a), P(face(z, y0) + o, y0, z), P(face(z, Y1) + o, Y1, z), P(face(a, y1) + o, y1, a), { uv: [a / 4, (y0 + 1) / 4, z / 4, ((y1 + Y1) / 2 + 1) / 4] }); }
        if (low) { const F = (x: number, o: number, h: number): P3 => P(face(x, YL) + o, YL + h, x), gc = rgb(0x9b9484); b.quad('conc', F(a, .27, -.08), F(z, .27, -.08), F(z, .27, .05), F(a, .27, .05), { col: gc, uv: [a / 2, 0, z / 2, .06] }); b.quad('conc', F(a, .27, .05), F(z, .27, .05), F(z, -.02, .12), F(a, -.02, .12), { col: gc, uv: [a / 2, .1, z / 2, .25] }); b.quad('conc', F(z, .27, -.08), F(a, .27, -.08), F(a, .1, -.08), F(z, .1, -.08), { col: gc }); }
        const G = rgb(0x9a958a); b.quad('conc', P(paseoLine(a) - .3, y, a), P(face(a, y) + .12, y, a), P(face(z, Y) + .12, Y, z), P(paseoLine(z) - .3, Y, z), { col: G, uv: [0, a / 2, .5, z / 2] }); b.quad('conc', P(face(a, y - .25) + .12, y - .25, a), P(face(z, Y - .25) + .12, Y - .25, z), P(face(z, Y) + .12, Y, z), P(face(a, y) + .12, y, a), { col: G, uv: [a / 2, 0, z / 2, .12] }); b.quad('conc', P(face(z, Y - .25) + .12, Y - .25, z), P(face(a, y - .25) + .12, y - .25, a), P(face(a, y) - .05, y - .25, a), P(face(z, Y) - .05, Y - .25, z), { col: G }); a = z; }
      b.quad('rubble', P(-38.2, -1, 85), P(-32.7, -1, 85), P(-32.7, 9.2, 85), P(-38.2, hw(85), 85), { uv: [0, 0, 1.4, 2.6] });
      const turn = s > 0 ? 0 : Math.PI, green = (): RGB => { const k = .82 + r() * .3, w = r() * .22; return [k * (1 + w), k * (1.02 + w * .4), k * .9]; }, grow = (k: 'tree' | 'bush' | 'spill', d: number, y: number, a: number, sc: number, ry: number) => b.add('pleaf', crown(k, q, (r() * 3) | 0), tf.d(d), y + Zu, tf.a(a), { sc, ry, col: green() });
      const n = q > 1 ? 46 : q ? 26 : 12; for (let i = 0; i < n; i++) { const a = -232 + 312 * (i + r() * .8) / n, y = hw(a), k = i % 4; if (k === 3 && y > 6) { const h = r() < .4 ? YL + .1 : 3.6 + r() * (y - 5); grow('spill', face(a, h) + .02, h, a, .45 + r() * .5, turn + (r() - .5) * .8); } else if (k) grow('spill', face(a, y) - .15, y, a, .9 + r() * 1.1, turn + (r() - .5) * .7); else grow('bush', paseoLine(a) - .5, y - .1, a, 1.2 + r() * 1.2, r() * 6.283); }
      const T = q > 1 ? 16 : q ? 9 : 5; for (let i = 0; i < T; i++) { const a = -228 + 175 * (i + r() * .6) / T, d = paseoLine(a) - 1.5, y = hw(a), k = .85 + r() * .55, H = 2.4 + r() * 1.8, br = rgb(0x6a6152), x = d + r() * .6 - .1, z = a + r() - .5; bar([d, y - .4, a], [x, y + H, z], .28 * k, br); bar([x, y + H - .05, z], [x + .15, y + H + 2.4 * k, z + .2], .17 * k, br); if (q) for (let j = 0; j < 4; j++) { const t = j * 1.57 + r(); bar([x, y + H * (.8 + j * .06), z], [x + Math.cos(t) * 1.7 * k, y + H + (.5 + r()) * k, z + Math.sin(t) * 1.7 * k], .1 * k, br); } grow('tree', x, y + H + 1.1 * k, z, k, r() * 6.283); }
      if (q) for (let i = 0; i < (q > 1 ? 90 : 40); i++) { const a = -215 + 298 * r(), y = hw(a), m = i % 5, h = m < 2 ? YL + .08 : m < 4 ? y - .02 : 3.2 + r() * Math.max(.1, y - 4), k = .5 + r() * .8, w = .75 + r() * .35; if (y > YL + .8) b.add('pgrass', tuft(i % 4), tf.d(face(a, h) + (m < 2 ? .13 : 0)), h + Zu, tf.a(a), { sc: [k, k * (.7 + r() * .6), k], ry: r() * 6.283, col: [w * .86, w, w * .72] }); }
      const X = bow - 33.9, E0 = -78, S0 = -213; B('bal', X - 1.6, X + 1.6, -.5, -.2, S0, E0 + 2, rgb(0x82786a), { us: .62 }); for (const g of [-.835, .835]) { B('paint', X + g - .035, X + g + .035, -.13, 0, S0, E0, rgb(0x6e5a49)); B('paint', X + g - .065, X + g + .065, -.17, -.12, S0, E0, rgb(0x57463a)); } if (q) for (let a = S0; a < E0; a += q > 1 ? .62 : 1.24) B('conc', X - 1.25, X + 1.25, -.25, -.14, a, a + .24, rgb(0x6b5f50));
      B('conc', X - 1.45, X + 1.45, -.4, 1.45, E0, E0 + 1.5, rgb(0x8d8575), { us: .5 }); B('paint', X - 1.6, X + 1.6, .85, 1.25, E0 - .22, E0, rgb(0x54432f)); for (const g of [-.87, .87]) B('paint', X + g - .16, X + g + .16, .88, 1.2, E0 - .4, E0 - .2, rgb(0x3a3733)); coach(e, H, X, E0 - 17, true); for (let i = 0; i < (q ? 4 : 2); i++) coach(e, H, X, E0 - 37.4 - i * 20.4, false); yield* pioYard(e, H, word, face); }
    // upper level: paving on the slab, fascia, railings
    yield;
    const slab = (d0: number, d1: number, a0: number, a1: number) => { b.quad('gran', P(d0, UP, a0), P(d1, UP, a0), P(d1, UP, a1), P(d0, UP, a1), { col: rgb(0xb9b7b0), uv: [0, 0, (d1 - d0) / 2.4, (a1 - a0) / 2.4] }); b.quad('conc', P(d1, UP - .7, a0), P(d0, UP - .7, a0), P(d0, UP - .7, a1), P(d1, UP - .7, a1), { col: concr }); };
    yield;
    slab(-32.7, 5.9, 85.3, 163); slab(5.9, 18.5, cut, 163); if (!through) { const y = 4.4 + Zl; stairs(b, tf.d(23), tf.a(98 - (UP - y) * 1.75), s as 1 | -1, y, UP, 3, { glass: true }); } B('conc', -32.7, 5.95, 5.95, UP + .06, 84.9, 85.35, concr, { us: .3 }); B('panel', 5.86, 5.98, Zl - .6, 5.9, 85.3, 98, rgb(0xd6d5cf));  B('paint', 5.84, 6.02, 5.9, 6.9, 85.3, 100, red); B('conc', 5.9, 18.5, 5.9, UP + .06, cut - .4, cut + .1, concr, { us: .3 });
    yield;
    rail([-32.5, UP, 85.2], [5.8, UP, 85.2]); rail([5.9, UP, 88], [5.9, UP, cut]); rail([6, UP, cut - .2], [18.3, UP, cut - .2]); for (const d of [-26, -17, -8, 2]) b.addLamp({ d: tf.d(d), y: 10, a0: Math.min(tf.a(86), tf.a(160)), a1: Math.max(tf.a(86), tf.a(160)), i: 1.2 });
    yield;
    for (let i = 0; i < 11; i++) { B('paint', 1.6 - i * 1.25, 1.85 - i * 1.25, UP, UP + 1.05, 101, 102.9, rgb(0xa8a9a6)); } for (let i = 0; i < 3; i++) { B('paint', 4, 5, UP, UP + 1.75, 96 + i * 1.6, 97.3 + i * 1.6, white); B('paint', 3.95, 3.99, UP + .8, UP + 1.6, 96.1 + i * 1.6, 97.2 + i * 1.6, red); } for (let i = 0; i < 4; i++) B('paint', 4.1, 5.2, UP, UP + 2, 104 + i * 1.7, 105.6 + i * 1.7, rgb(0x43122f)); // gates, ticket machines, purple cabinets
    yield;
    B('plaster', -9, -4, UP, UP + 6.2, 159.5, 163, white); B('win', -7.4, -5.6, UP, UP + 2.4, 159.44, 159.5, dark, { lit: .5 }); // lift tower by the head building
    // platform 1 goes on under the nave, with the escalator up to the concourse and its round landing
    yield;
    yield* pioPlatform(e, V, { dip: a => (through ? own(a) : 0), through, word });
    yield;
    if (!through) { stairs(b, tf.d(7.3), tf.a(98.6), -s as 1 | -1, .68 + Zl, through ? UP : UP + Zl, 1.5, { glass: true, col: rgb(0x55575a) }); V.two('panel', [8.1, .68, 98.4], [8.1, .68, 87.6], [8.1, UP - .3, 87.6], [8.1, .7, 98.4], { col: rgb(0xa9aaa7) }); b.add('conc', latheT([[0, 0], [2.3, 0], [2.3, .35], [0, .351]], 28), tf.d(8.4), UP - .35, tf.a(84.6), { col: concr }); B('conc', 5.9, 8.6, UP - .35, UP, 84.6, 87.7, concr); for (const [d, a] of [[10.2, 84], [9, 82.8]]) bar([d, .68 + Zl, a], [d, UP - .3, a], .16, steel); b.add('paint', latheT([[1.05, 0], [1.05, 1], [1.15, 1.001], [1.15, 1.03], [0, 1.031]], 20), tf.d(8), .68 + Zl, tf.a(84.3), { sc: [1, 9.2 - Zl, 1], col: rgb(0x777b7e) }); { const r = 2.25, f = (t: number): P3 => [8.4 + Math.cos(t) * r, UP, 84.6 - Math.sin(t) * r], k = 8; for (let i = 0; i < k; i++) rail(f(i * Math.PI / k), f((i + 1) * Math.PI / k)); rail([8.6, UP, 87.7], [10.65, UP, 84.6]); } }
    // the hall of the Metro, crossed on a dark lattice bridge
    yield;
    yield* pioHall(e, K, V, Zl, UP, E, R, gnd, word); if (!through) two('paint', [11.7, Zl - 1.7, 163.2], [19.1, Zl - 1.7, 163.2], [19.1, 6, 163.2], [11.7, 6, 163.2], { col: [.01, .01, .012], lit: 0 });
  });
  yield;
  const dig = (d: [number, number], a: [number, number], lo?: (a: number) => number) => { const D = tf.rd(d), A = tf.ra(a), l = (x: number) => (lo ? tf.d(lo(tf.s * (x - tf.a(0)))) : 0); e.floors.push({ a0: A[0], a1: A[1], lo: x => (lo && s > 0 ? l(x) : D[0]) - stray(x), hi: x => (lo && s < 0 ? l(x) : D[1]) - stray(x) }); };
  yield;
  dig([-33, 27.3], [85, 163]); dig([27, 61.2], [HALL_A[0], HALL_A[1]]); dig([-41, -14], [-292, 85], a => paseoLine(a) - .2); dig([16, 27.3], [-212, 86]); if (!through) dig([5.9, 18.4], [-212, 128]);
  // canopies on every platform, hipped towards the concourse
  yield;
  for (const { p, of } of G) { const m = tf.s * (p.mid(tf.a(0)) - tf.d(0)), side = m > 0; if (!side) { const [x0, x1] = tf.ra([-97, 81]); (m > MID ? whiteCanopy : glassCanopy)(e, p, x0, x1, a => tf.s * (a - tf.a(0)) < 70); } else continue; if (of.length > 1) { const c = e.covers.pop()!; for (const z of of) { z.busy.push(...p.busy); e.covers.push({ ...c, p: z, a0: Math.max(c.a0, z.a0), a1: Math.min(c.a1, z.a1) }); } } }
  yield* longRoof(e, V);
  // cone lanterns and red name boards where there is no roof; plain slabs up to the edge
  yield;
  for (const { p, of } of G) { focus(b, p); const m = tf.s * (p.mid(tf.a(0)) - tf.d(0)), bare = m > 0, flag = m > 5 ? 'losa' : 'pave', warm = m > 5 ? rgb(0xc9c5bb) : bare ? rgb(0xb8ae99) : m > MID ? rgb(0xc7ae9c) : rgb(0xa9a7a2); let k = 0; for (let a = p.a0 + 9; a < p.a1 - 3; a += 18, k++) { const R = tf.s * (a - tf.a(0)), d = p.mid(a) + (p.w > 6.5 ? tf.s * .5 : 0); if (e.covers.some(c => of.includes(c.p) && a > c.a0 - 1 && a < c.a1 + 1) || R > 78) continue; if (m < 0 || m > 5 || R < ROOF.a0 - 2) { coneLamp(b, d, p.h, a, k % 2 === 0, b.fine); for (const z of of) z.busy.push({ a0: a - .35, a1: a + .35, d0: d - .35, d1: d + .35 }); }
      const A = a + 7; if (k % 2 || A > p.a1 - 5 || e.covers.some(c => of.includes(c.p) && A > c.a0 - 2 && A < c.a1 + 2) || m > 5) continue; const w = Math.min(2.5, p.w - 2.4); for (const g of [-1, 1]) { b.add('paint', latheT([[.14, 0], [.14, .02], [.055, .03], [.055, 1]], b.fine ? 14 : 6), d + g * w / 2, p.h, A, { sc: [1, 2.35, 1], col: rgb(0x8e9294) }); b.box('paint', d + g * w / 2, p.h + .45, A, .035, 1.9, .125, { col: red }); } b.rbox('paint', d, p.h + 1.72, A, w - .16, .56, .07, { col: red });
      if (q) for (const f of [1, -1]) { const L = letters('Príncipe Pío', b.fine ? 14 : 8), c = Math.min(.24, (w - .5) / L.w); for (let j = 0; j < L.r.length; j += 4) { const o = (i: number, v: number): P3 => [d - f * (L.r[j + i] - L.w / 2) * c, p.h + 1.89 + L.r[j + v] * c, A + f * .038]; b.quad('paint', o(0, 2), o(1, 2), o(1, 3), o(0, 3), { col: white, lit: .3 }); } } for (const z of of) z.busy.push({ a0: A - .3, a1: A + .3, d0: d - w / 2 - .2, d1: d + w / 2 + .2 }); }
    for (const z of of) { const c = { vs: 1 / 2.4, col: warm }, ud = (d: number, a: number) => (d - z.L(a)) / 2.4, W = Math.min(1.3, z.w * .42), y = z.h + .013; for (const R of [false, true]) if (R ? z.snapR : z.snapL) { const x = (a: number, o: number) => R ? z.R(a) + .035 - o : z.L(a) - .035 + o; b.sweep(flag, a => { const v: [number, number, number][] = [[x(a, 0), y, 0], [x(a, W), y, W / 2.4]]; return R ? v.reverse() : v; }, z.a0 + .02, z.a1 - .02, c); b.sweep('paint', a => { const v: [number, number][] = [[x(a, .6), y + .004], [x(a, .615), y + .004]]; return R ? v.reverse() : v; }, z.a0 + .02, z.a1 - .02, { col: rgb(0x5d5c58) }); if (m > 5 || m < MID) { b.sweep(m > 5 ? 'worn' : 'paint', a => { const v: [number, number, number][] = [[x(a, .9), y + .004, 0], [x(a, m > 5 ? 1.06 : 1.03), y + .004, 1]]; return R ? v.reverse() : v; }, z.a0 + 2, z.a1 - .02, { vs: .25, col: m > 5 ? rgb(0xe2ab12) : rgb(0xe39a14) }); if (q && m < MID) for (let a = z.a0 + 12; a < z.a1 - 6; a += 8.6) { b.panel('paint', x(a, .92), y + .008, a, .78, .78, 'U', { col: rgb(0x5a5754) }); b.panel('paint', x(a, .92), y + .01, a, .7, .7, 'U', { col: rgb(0x46433f) }); } } }
      if (bare || m > MID) b.sweep(flag, a => { const l = z.L(a) + (z.snapL ? W : 0), r = z.R(a) - (z.snapR ? W : 0); return [[l, z.h + .006, ud(l, a)], [(l + r) / 2, z.h + .006, ud((l + r) / 2, a)], [r, z.h + .006, ud(r, a)]]; }, z.a0 + .02, z.a1 - .02, c); } }
  yield;
  for (const p of e.plats) { const m = tf.a(82), d = tf.rd([5.5, 11.2]); if (p.mid(m) > d[0] && p.mid(m) < d[1]) p.busy.push({ a0: tf.ra([80, 87])[0], a1: tf.ra([80, 87])[1], d0: d[0], d1: d[1] }); }
  // seen from the upper tracks, platform 1 lies in the cutting: its sides are built here, below anything the shared slab knows
  yield;
  if (!through) for (let i = e.plats.length; i--; ) { const p = e.plats[i]; if (p.h > 0) continue;
    { const F = s > 0 ? -1 : 1, at = (t: number, a: number) => (s > 0 ? p.R(a) - t : p.L(a) + t), folk = (e.folk ??= []), put = (t: number, a: number, ry: number, seat = false) => folk.push({ d: at(t, tf.a(a)), y: p.h, a: tf.a(a), ry, seat, lit: Math.min(1.1, b.light(at(t, tf.a(a)), p.h + 1.2, tf.a(a), 0, 1) * .85) }), f = F * Math.PI / 2; // people waiting down on platform 1
      for (const [i, a] of [-62, -34, 14, 50, 66].entries()) { b.add('paint', KIT[q > 1 ? 'bench' : 'benchLow'], at(4.6, tf.a(a)), p.h, tf.a(a), { ry: f }); for (const o of i % 2 ? [0] : [-.62, .62]) if (q || i % 2) put(4.6, a + o, f, true); }
      for (const [t, a, x] of [[2.4, -70, .3], [3.1, -58, -.7], [2.6, -46, 1.1], [2.5, -45.2, -1.6], [3.4, -26, .2], [2.2, -8, -.3], [2.9, 4, 2.6], [3.3, 4.8, -.5], [2.4, 22, .4], [2.8, 38, -.4], [2.3, 47, 1.2], [2.6, 56, 0], [3.2, 57, 2.9], [2.5, 71, -.6]].slice(0, q > 1 ? 14 : q ? 9 : 5)) put(t, a, f + x); }
    b.sweep('conc', a => [[p.L(a), Zl - .9], [p.L(a), p.h + .01]], p.a0, p.a1, { col: wall, step: 10 }); b.sweep('conc', a => [[p.R(a), p.h + .01], [p.R(a), Zl - .9]], p.a0, p.a1, { col: wall, step: 10 }); for (const a of [p.a0, p.a1]) { const l = p.L(a), R = p.R(a), c: P3[] = [[l, Zl - .9, a], [R, Zl - .9, a], [R, p.h, a], [l, p.h, a]]; if (a === p.a0) b.quad('conc', c[0], c[1], c[2], c[3], { col: wall }); else b.quad('conc', c[1], c[0], c[3], c[2], { col: wall }); } e.plats.splice(i, 1); }
  // under the concourse: concrete box with the buffer ends, darkness further in
  yield;
  const [c0, c1] = tf.ra([85.3, 98]), [w0, w1] = tf.rd([-32.7, 5.8]); b.ambient = .22; b.inside = (a, y) => a > c0 && a < c1 && y < 7.05 && y > -2; for (const p of e.plats) if (p.w > 3 && p.mid(tf.a(85)) > w0 && p.mid(tf.a(85)) < w1) lightLine(b, () => p.mid(tf.a(85)), 5.6, c0, c1, .2, 2.2, [1.8, 1.2]);
  yield;
  hall(b, { a0: c0, a1: c1, wl: () => w0, wr: () => w1, bands: [{ y0: -.5, y1: 6.3, m: 'conc', col: wall }], ceil: [[0, 6.3], [1, 6.3]], ceilMat: 'conc', ceilCol: rgb(0xaaa79e), portal: s > 0 ? [false, true] : [true, false], tracks: e.tr }); e.shell = tf.ra([77.5, through ? HALL_A[1] : 98]);
  yield;
  { two('paint', [-5.4, -.3, 98.1], [5.8, -.3, 98.1], [5.8, 6.3, 98.1], [-5.4, 6.3, 98.1], { col: [.012, .012, .013], lit: 0 }); const [v0, v1] = tf.rd([-32.7, -5.3]); /* the ticket hall lies beside it */ const x0 = s > 0 ? c1 : c0 - 30, x1 = x0 + 30, z = s > 0 ? x1 : x0, o = { col: [.012, .012, .013] as RGB, lit: 0 }; for (const [l, r] of (through || s > 0 ? [[v0, v1]] : [[v0, -5], [5, v1]])) if (r - l > .5) b.panel('paint', (l + r) / 2, 3, z, r - l, 6.6, s > 0 ? 'B' : 'F', o); b.panel('paint', v0 + .05, 3, (x0 + x1) / 2, 30, 6.6, 'R', o); b.panel('paint', v1 - .05, 3, (x0 + x1) / 2, 30, 6.6, 'L', o); }
  yield;
  signBox(b, tf.d(7.5), 10.95, tf.a(85.3) - s * .35, 6.2, .91, s > 0 ? 'B' : 'F', U.name, { lit: 1 });
  yield;
  const f = tf.a(85.3); for (const { p, of } of G) { if (tf.s * (p.mid(tf.a(0)) - tf.d(0)) > 5) continue; const run = (UP - p.h) * 1.75, z = f - s * run, d = p.mid(z); if (z < p.a0 || z > p.a1) continue; stairs(b, d, z, s as 1 | -1, p.h, UP, 2, { glass: true }); for (const k of of) k.busy.push({ a0: Math.min(z, f) - .6, a1: Math.max(z, f) + .6, d0: d - 1.3, d1: d + 1.3 }); }
}
