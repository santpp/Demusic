import * as THREE from 'three';
import { rng } from './geo';
import { brandImage } from '../../world/screens';
import { overlay, pair, type Surface } from '../../world/photo';
import { cells, noiseTex, perlin } from '../../world/ground';

type Ctx = CanvasRenderingContext2D;
const cache = new Map<string, THREE.CanvasTexture>(); let RES = 1, cur = 1;
/** Texture resolution multiplier: 2 for high quality. */
export const setRes = (k: number) => { RES = k; };
let later = false;
/** Pictures made inside `f` are painted when first needed, so that a station's many do not come at once. */
export const lazily = <R,>(f: () => R): R => { const was = later; later = true; try { return f(); } finally { later = was; } };
export function canvasTex(w: number, h: number, draw: (g: Ctx, w: number, h: number) => void, o: { srgb?: boolean; repeat?: boolean; aniso?: number; mips?: boolean } = {}) {
  const c = document.createElement('canvas'), k = cur, paint = () => { c.width = w * k; c.height = h * k; const g = c.getContext('2d')!, was = cur; cur = k; g.scale(k, k); draw(g, w, h); cur = was; }; if (!later) paint();
  const t = new THREE.CanvasTexture(c); if (later) { let done = false; Object.defineProperty(t.source, 'data', { get: () => { if (!done) { done = true; paint(); } return c; }, set: () => { /* fixed */ } }); } t.colorSpace = o.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace; if (o.repeat !== false) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = o.aniso ?? 8;
  if (o.mips === false) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } return t;
}
const shared = (n: string, f: () => THREE.CanvasTexture) => { const k = n + RES; let t = cache.get(k); if (!t) { cur = RES; cache.set(k, (t = f())); cur = 1; } return t; };
const g3 = (v: number) => `rgb(${v},${v},${v})`;
function speck(g: Ctx, w: number, h: number, n: number, r: () => number, dark = .08, light = .08, s = 1.6) {
  n = Math.round(n * (cur > 1 ? 1.6 : 1)); if (cur > 1) s *= .75;
  for (let i = 0; i < n; i++) { g.fillStyle = r() < .5 ? `rgba(0,0,0,${dark * r()})` : `rgba(255,255,255,${light * r()})`; const z = (.5 + r() * s) * .6; g.beginPath(); g.ellipse(r() * w, r() * h, z, z * (.55 + r() * .45), r() * 3, 0, 7); g.fill(); }
}
function blot(g: Ctx, w: number, h: number, n: number, r: () => number, a: number, rad = 60) {
  for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, q = rad * (.3 + r()), d = g.createRadialGradient(x, y, 0, x, y, q), c = r() < .6 ? '0,0,0' : '255,255,255'; d.addColorStop(0, `rgba(${c},${a * r()})`); d.addColorStop(1, `rgba(${c},0)`); g.fillStyle = d; g.fillRect(x - q, y - q, 2 * q, 2 * q); }
}
/** Multiplies the drawing by seamless noise: `a` broad mottling, `b` fine grain, `c` stone chips. */
function grain(g: Ctx, w: number, h: number, seed: number, a: number, b: number, c = 0, chip = 90) {
  const W = w * cur, H = h * cur, N = Math.max(W, H) > 512 ? 512 : 256, m = perlin(N, 4, seed, 5), f = perlin(N, 96, seed + 9, 2), q = c ? cells(N, chip, seed + 5) : null, im = g.getImageData(0, 0, W, H), d = im.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y % N) * N + x % N, k = 1 + (m[i] - .5) * a + (f[i] - .5) * b + (q ? (q.v[i] - .5) * c * (q.d1[i] < .42 ? 1 : .2) : 0), o = (y * W + x) * 4; d[o] *= k; d[o + 1] *= k; d[o + 2] *= k; } g.putImageData(im, 0, 0);
}
/** Relief for a drawn surface, from its brightness, at half its size. */
const nmap = new Map<THREE.Texture, THREE.Texture>();
function relief(t: THREE.Texture, k: number) {
  let r = nmap.get(t); if (r) return r; const s = t.image as HTMLCanvasElement, w = Math.max(128, s.width >> 1), h = Math.max(128, s.height >> 1), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingQuality = 'high'; g.drawImage(s, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data, L = new Float32Array(w * h), o = new Uint8Array(w * h * 4); for (let i = 0; i < w * h; i++) L[i] = (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 765;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const Y = h - 1 - y, dx = (L[Y * w + (x + 1) % w] - L[Y * w + (x + w - 1) % w]) * k, dy = (L[((Y + h - 1) % h) * w + x] - L[((Y + 1) % h) * w + x]) * k, n = 1 / Math.hypot(dx, dy, 1), i = (y * w + x) * 4; o[i] = (-dx * n * .5 + .5) * 255; o[i + 1] = (-dy * n * .5 + .5) * 255; o[i + 2] = (n * .5 + .5) * 255; o[i + 3] = 255; }
  r = new THREE.DataTexture(o, w, h); r.wrapS = r.wrapT = THREE.RepeatWrapping; r.magFilter = THREE.LinearFilter; r.minFilter = THREE.LinearMipmapLinearFilter; r.generateMipmaps = true; r.anisotropy = 8; r.needsUpdate = true; nmap.set(t, r); return r;
}
/** A scan if it was loaded, else the drawing. `rep` is how often it repeats in the space the drawing would fill. */
const scan = (n: Surface, rep: number, draw: () => THREE.CanvasTexture) => shared(n + '-scan', () => { const p = pair(n, RES > 1 ? 1024 : 512, rep); if (!p) return draw(); nmap.set(p[0], p[1]); return p[0]; });
/** Neutral surface textures, tinted by vertex colour. `m` is the size in metres of one repeat. */
export const T = {
  pave: () => shared('pave', () => canvasTex(512, 512, (g, w, h) => { const r = rng(3), n = 6, s = w / n; g.fillStyle = g3(128); g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = 203 + r() * 13; g.fillStyle = g3(v - 26); g.beginPath(); g.roundRect(i * s + .7, j * s + .7, s - 1.4, s - 1.4, 1.6); g.fill(); g.fillStyle = g3(v); g.beginPath(); g.roundRect(i * s + 1.6, j * s + 1.6, s - 3.2, s - 3.2, 1.6); g.fill(); overlay(g, 'concrete', i * s + 1.6, j * s + 1.6, s - 3.2, s - 3.2, w * .5, r, .75); } grain(g, w, h, 33, .12, .08, .12, 120); blot(g, w, h, 14, r, .06, 70); for (let i = 0; i < 16; i++) { g.fillStyle = `rgba(40,40,40,${.08 + r() * .14})`; g.beginPath(); g.ellipse(r() * w, r() * h, 1.2 + r() * 2.4, 1 + r() * 2, r() * 3, 0, 7); g.fill(); } })),
  /** Platform edge: x = 0 at the edge, one repeat of 1.25 m across and 2.4 m along. */
  edge: () => shared('edge', () => canvasTex(256, 512, (g, w, h) => {
    const r = rng(9), X = (m: number) => m / 1.25 * w; g.fillStyle = g3(205); g.fillRect(0, 0, w, h); g.fillStyle = 'rgb(214,211,202)'; g.fillRect(0, 0, X(.42), h);     g.fillStyle = 'rgba(60,58,52,.35)'; for (let k = 0; k < 5; k++) g.fillRect(X(.05 + k * .045), 0, 2, h); // non-slip grooves
    g.fillStyle = 'rgba(40,40,36,.6)'; for (let k = 0; k < 2; k++) g.fillRect(0, k * h / 2, X(.42), 3); g.fillRect(X(.42), 0, 2, h);
    g.fillStyle = 'rgb(236,190,34)'; g.fillRect(X(.5), 0, X(.1), h); // yellow line
    g.fillStyle = 'rgb(196,158,60)'; g.fillRect(X(.66), 0, X(.4), h); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(70,55,20,.5)'; g.fillRect(X(.66), k * h / 6, X(.4), 2); }
    for (let i = 0; i < 8; i++) for (let j = 0; j < 48; j++) { const x = X(.685 + i * .05), y = (j + .5) * h / 48; g.fillStyle = 'rgba(80,60,15,.55)'; g.beginPath(); g.arc(x + 1, y + 1.4, 3.1, 0, 7); g.fill(); g.fillStyle = 'rgb(226,188,92)'; g.beginPath(); g.arc(x, y, 2.7, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(60,60,60,.4)'; g.fillRect(X(1.06), 0, 2, h); for (let k = 0; k < 6; k++) g.fillRect(X(1.06), k * h / 6, w, 2); overlay(g, 'concrete', 0, 0, X(.42), h, h, r, .7); overlay(g, 'concrete', X(1.06), 0, w - X(1.06), h, h, r, .7); overlay(g, 'concrete', X(.5), 0, X(.56), h, h, r, .3); blot(g, w, h, 16, r, .12, 50);
  })),
  conc: () => shared('conc', () => canvasTex(512, 512, (g, w, h) => { const r = rng(5); g.fillStyle = g3(204); g.fillRect(0, 0, w, h); for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) { g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,255,255'},${r() * .07})`; g.fillRect(i * w / 2, j * h / 4, w / 2, h / 4); overlay(g, 'concrete', i * w / 2, j * h / 4, w / 2, h / 4, w, r, .85); } blot(g, w, h, 40, r, .07, 90); grain(g, w, h, 51, .14, .06, .03, 60); g.fillStyle = 'rgba(40,40,40,.28)'; for (let i = 0; i < 2; i++) g.fillRect(i * w / 2, 0, 2, h); for (let j = 0; j < 4; j++) g.fillRect(0, j * h / 4, w, 1.5); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.arc((i + .5) * w / 4, (j + .5) * h / 4, 3, 0, 7); g.fill(); } for (let i = 0; i < 26; i++) { const x = r() * w, l = 60 + r() * 200, d = g.createLinearGradient(0, 0, 0, l); d.addColorStop(0, 'rgba(45,42,36,.13)'); d.addColorStop(1, 'rgba(45,42,36,0)'); g.fillStyle = d; g.fillRect(x, 0, 2 + r() * 9, l); } })),
  brick: () => scan('brick', 2, () => canvasTex(512, 512, (g, w, h) => { const r = rng(7), rows = 28, bh = h / rows, bw = w / 8; g.fillStyle = 'rgb(196,186,172)'; g.fillRect(0, 0, w, h); for (let j = 0; j < rows; j++) for (let i = -1; i < 9; i++) { const k = r(), a = 138 + k * 42; g.fillStyle = `rgb(${a | 0},${(a * (.66 + r() * .06)) | 0},${(a * (.56 + r() * .06)) | 0})`; g.fillRect(i * bw + (j % 2 ? bw / 2 : 0) + 1.2, j * bh + 1.2, bw - 2.4, bh - 2.4); } grain(g, w, h, 71, .12, .3, .12, 100); blot(g, w, h, 16, r, .08, 90); })),
  tile: () => shared('tile', () => canvasTex(512, 512, (g, w, h) => { const r = rng(11), nx = 5, ny = 10; g.fillStyle = g3(150); g.fillRect(0, 0, w, h); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = i * w / nx, y = j * h / ny, v = 224 + r() * 16, d = g.createLinearGradient(x, y, x, y + h / ny); d.addColorStop(0, g3(v + 12)); d.addColorStop(1, g3(v - 8)); g.fillStyle = d; g.fillRect(x + 1, y + 1, w / nx - 2, h / ny - 2); } blot(g, w, h, 14, r, .05, 80); })),
  /** Large vitrified / enamelled panels, 1.2 x 2.4 m. */
  panel: () => shared('panel', () => canvasTex(512, 512, (g, w, h) => { const r = rng(12); g.fillStyle = g3(70); g.fillRect(0, 0, w, h); for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) { const v = 218 + r() * 14; g.fillStyle = g3(v); g.fillRect(i * w / 2 + 2, j * h / 4 + 2, w / 2 - 4, h / 4 - 4); } speck(g, w, h, 3000, r, .05, .05); blot(g, w, h, 18, r, .05, 90); })),
  stone: () => scan('stone', 1, () => canvasTex(512, 512, (g, w, h) => { const r = rng(17), rows = 14, bh = h / rows; g.fillStyle = g3(150); g.fillRect(0, 0, w, h); for (let j = 0; j < rows; j++) { let x = -r() * 40; while (x < w) { const l = 38 + r() * 48, v = 180 + r() * 40; g.fillStyle = `rgb(${v},${v * .975 | 0},${v * .92 | 0})`; g.fillRect(x + 2, j * bh + 2, l - 4, bh - 4); if (x + l > w) g.fillRect(x + 2 - w, j * bh + 2, l - 4, bh - 4); x += l; } } grain(g, w, h, 17, .3, .42, .2, 70); blot(g, w, h, 20, r, .1, 60); })),
  plaster: () => scan('plaster', 1, () => canvasTex(512, 512, (g, w, h) => { const r = rng(19); g.fillStyle = g3(224); g.fillRect(0, 0, w, h); grain(g, w, h, 19, .1, .16); blot(g, w, h, 14, r, .04, 120); })),
  corr: () => shared('corr', () => canvasTex(256, 256, (g, w, h) => { const n = 4, r = rng(29), s = w / n; for (let x = 0; x < w * cur; x++) { const u = (x / cur % s) / s, p = u < .1 ? u / .1 : u < .42 ? 1 : u < .52 ? 1 - (u - .42) / .1 : 0, e = Math.abs(p - .5) < .5 ? .5 - Math.abs(p - .5) : 0; g.fillStyle = g3(204 + p * 26 - e * 62 + Math.sin(u * 40) * 1.5); g.fillRect(x / cur, 0, 1 / cur + .01, h); } for (let i = 0; i < n; i++) { g.fillStyle = 'rgba(60,60,60,.35)'; g.beginPath(); g.arc((i + .75) * s, 6, 1.3, 0, 7); g.fill(); } void r; grain(g, w, h, 29, .07, .05); })),
  roof: () => scan('tiles', 1 / 3, () => canvasTex(512, 512, (g, w, h) => { const r = rng(23), n = 8, m = 6, s = w / n, H = h / m; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const x = i * s, y = j * H, v = 168 + r() * 56, d = g.createLinearGradient(x, 0, x + s, 0); d.addColorStop(0, g3(v * .32)); d.addColorStop(.14, g3(v * .62)); d.addColorStop(.42, g3(v * 1.02)); d.addColorStop(.7, g3(v * .9)); d.addColorStop(.92, g3(v * .5)); d.addColorStop(1, g3(v * .3)); g.fillStyle = d; g.fillRect(x, y, s + .5, H + .5); const e = g.createLinearGradient(0, y, 0, y + H * .3); e.addColorStop(0, 'rgba(0,0,0,.62)'); e.addColorStop(.25, 'rgba(0,0,0,.25)'); e.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = e; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s, y); g.lineTo(x + s, y + H * .12); g.quadraticCurveTo(x + s / 2, y + H * .42, x, y + H * .12); g.fill(); } grain(g, w, h, 23, .3, .25); blot(g, w, h, 14, r, .12, 60); })),
  /** Louvred aluminium ceiling. */
  slat: () => shared('slat', () => canvasTex(128, 128, (g, w, h) => { const n = 8; for (let i = 0; i < n; i++) { const x = i * w / n, s = w / n; g.fillStyle = g3(60); g.fillRect(x, 0, s, h); g.fillStyle = g3(226); g.fillRect(x, 0, s * .84, h); g.fillStyle = g3(245); g.fillRect(x + 1, 0, 2, h); } })),
  mesh: () => shared('mesh', () => canvasTex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; for (let i = 0; i < 8; i++) g.fillRect(i * w / 8, 0, 2.6, h); for (let j = 0; j < 4; j++) g.fillRect(0, j * h / 4, w, 3); })),
  /** Soft contact shadow. */
  blob: () => shared('blob', () => canvasTex(64, 64, (g, w) => { g.clearRect(0, 0, w, w); const d = g.createRadialGradient(32, 32, 2, 32, 32, 31); d.addColorStop(0, 'rgba(0,0,0,.62)'); d.addColorStop(.55, 'rgba(0,0,0,.34)'); d.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = d; g.fillRect(0, 0, w, w); }, { repeat: false })),
  ads: () => shared('ads', () => canvasTex(1024, 1024, drawAds, { repeat: false })),
};
/** Eight invented posters (4 x 2, portrait 256 x 512). */
function drawAds(g: Ctx) {
  const real = brandImage('ads'); if (real) { g.drawImage(real, 0, 0, 1024, 1024); return; }
  const A: [string, string, string, string, string][] = [['#0f4c81', '#ffd166', 'Sierra', 'EN TREN', 'Senderos a una hora de casa'], ['#f4f1ea', '#c1121f', 'Teatro', 'LA CORRALA', 'Temporada de invierno'], ['#1b4332', '#d8f3dc', 'Huerta', 'DE LA VEGA', 'Verdura fresca cada día'], ['#ffb703', '#023047', 'Idiomas', 'APRENDE YA', 'Clases de mañana y tarde'], ['#3d1e6d', '#ff9ebb', 'Noche', 'DE MUSEOS', 'Entrada libre'], ['#e9ecef', '#2b2d42', 'Relojes', 'MERIDIANO', 'A la hora en punto'], ['#7f1d1d', '#fde68a', 'Café', 'DEL ANDÉN', 'Recién tostado'], ['#0a9396', '#ffffff', 'Piscina', 'MUNICIPAL', 'Abonos de temporada']];
  A.forEach(([bg, fg, t, s, l], i) => {
    const x = (i % 4) * 256, y = (i >> 2) * 512, r = rng(40 + i); g.save(); g.beginPath(); g.rect(x, y, 256, 512); g.clip(); const d = g.createLinearGradient(x, y, x + 60, y + 512); d.addColorStop(0, bg); d.addColorStop(1, new THREE.Color(bg).lerp(new THREE.Color(0x000000), .35).getStyle()); g.fillStyle = d; g.fillRect(x, y, 256, 512);
    g.globalAlpha = .85; g.fillStyle = fg; if (i === 0) { for (let k = 0; k < 4; k++) { g.globalAlpha = .25 + k * .2; g.beginPath(); g.moveTo(x, y + 400); for (let q = 0; q <= 8; q++) g.lineTo(x + q * 32, y + 210 + k * 45 + r() * 60 - (q % 2) * 40); g.lineTo(x + 256, y + 512); g.lineTo(x, y + 512); g.fill(); } } else if (i === 5) { g.lineWidth = 10; g.strokeStyle = fg; g.beginPath(); g.arc(x + 128, y + 300, 78, 0, 7); g.stroke(); g.fillRect(x + 124, y + 240, 8, 64); g.fillRect(x + 128, y + 296, 48, 8); } else if (i === 6) { g.beginPath(); g.ellipse(x + 128, y + 270, 74, 20, 0, 0, 7); g.fill(); g.fillRect(x + 62, y + 270, 132, 60); g.beginPath(); g.arc(x + 128, y + 330, 66, 0, Math.PI); g.fill(); g.lineWidth = 12; g.strokeStyle = fg; g.beginPath(); g.arc(x + 200, y + 312, 24, -1.6, 1.6); g.stroke(); } else if (i === 7) { g.lineWidth = 9; g.strokeStyle = fg; for (let k = 0; k < 6; k++) { g.beginPath(); for (let q = 0; q <= 256; q += 8) g.lineTo(x + q, y + 230 + k * 32 + Math.sin(q / 20 + k) * 9); g.stroke(); } } else for (let k = 0; k < 9; k++) { g.globalAlpha = .2 + r() * .7; g.beginPath(); const R = 18 + r() * 58; if (i % 2) g.rect(x + r() * 220, y + 190 + r() * 170, R, R * 1.6); else g.arc(x + 30 + r() * 200, y + 210 + r() * 160, R, 0, 7); g.fill(); }
    g.globalAlpha = 1; g.fillStyle = fg; g.textAlign = 'center'; g.font = '700 52px Georgia,serif'; g.fillText(t, x + 128, y + 84, 230); g.font = '700 26px Arial,sans-serif'; g.fillText(s, x + 128, y + 124, 230); g.font = '19px Arial,sans-serif'; g.fillText(l, x + 128, y + 478, 236); g.restore();
  });
}

export interface Uniforms { uNight: { value: number }; uTime: { value: number } }
const LIT_V = 'attribute float lit; varying float vLit; varying float vOwn;', LIT_F = 'varying float vLit; varying float vOwn; uniform float uNight;';
/** Baked light: attribute lit > 0 glows at night, lit < 0 is an indoor surface lit all day and shielded from the sun. */
export function bake<M extends THREE.Material>(m: M, u: Uniforms, extra?: (s: THREE.WebGLProgramParametersWithUniforms) => void, key = ''): M {
  m.onBeforeCompile = s => {
    s.uniforms.uNight = u.uNight; s.uniforms.uTime = u.uTime;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${LIT_V}`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit=lit;vOwn=step(8.,abs(lit));vLit-=sign(vLit)*8.*vOwn;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${LIT_F}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*(vLit<0.?-vLit:vLit*uNight);')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nif(vLit<0.){reflectedLight.directDiffuse*=0.;reflectedLight.directSpecular*=.0;reflectedLight.indirectDiffuse*=mix(.25,1.-vOwn*.75,giW);reflectedLight.indirectSpecular*=mix(.45,1.,giW);}\ntotalEmissiveRadiance=max(totalEmissiveRadiance-diffuseColor.rgb*(vLit<0.?-vLit:vLit*uNight)*giW*(vLit<0.?.75:1.)*(1.-vOwn),0.);');
    extra?.(s);
  };
  m.customProgramCacheKey = () => 'cerc-bake' + key; return m;
}
/** Uneven wear, damp and trodden paths, in the surface's own metres so that nothing repeats. */
const WORN = `float wh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
float wn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x),f.y);}`;
let NZ: THREE.Texture | null = null;
const worn = (k: number) => (s: THREE.WebGLProgramParametersWithUniforms) => {
  s.uniforms.uNz = { value: (NZ ??= noiseTex()) };
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uNz;').replace('#include <map_fragment>', `#include <map_fragment>
  {vec4 a=texture2D(uNz,vMapUv*.137),b=texture2D(uNz,vMapUv.yx*.61+.3);float m=a.r*.6+b.g*.4,d=smoothstep(.54,.7,a.g*.6+b.b*.4);
  diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.76,.74,.71),vec3(1.16,1.14,1.1),m)*(1.-.2*d)*(.94+.12*b.a),${k.toFixed(2)});}`);
};
/** Station glass with a furnished room behind it, traced per pixel: uv is metres along the wall and above the floor, colour carries the room's height and a seed. */
const ROOM = `varying vec3 vRW;varying vec3 vRN;varying vec2 vRU;${WORN}
float bx(vec2 p,vec2 c,vec2 h){vec2 d=abs(p-c)-h;return step(max(d.x,d.y),0.);}
vec3 room(vec3 V,vec2 q,float H,out float g){vec3 n=normalize(vRN),T=normalize(vec3(n.z,0.,-n.x));float dx=dot(V,T),dy=V.y,dz=max(.02,-dot(V,n)),D=5.2,W=11.2;float c0=floor(q.x/W),px=q.x-c0*W;
 float tx=dx>0.?(W-px)/dx:-px/min(dx,-1e-4),ty=dy>0.?(H-q.y)/max(dy,1e-4):-q.y/min(dy,-1e-4),tz=D/dz,t=min(tx,min(ty,tz));vec3 h=vec3(px+dx*t,q.y+dy*t,dz*t);float s=wh(vec2(c0,3.7));vec3 c;g=0.;
 float fall=.55+.45*exp(-h.z*.18);
 if(t==ty&&dy>0.){float l=step(abs(fract(h.z/1.7)-.5),.07)*step(abs(fract(h.x/2.8)-.5),.36);c=mix(vec3(.5,.5,.48),vec3(2.6,2.55,2.4),l);g=l;}
 else if(t==ty){vec2 f=fract(h.xz/.6);c=vec3(.33,.31,.28)*(.9+.1*step(.03,min(f.x,f.y)))*(.8+.3*wh(floor(h.xz/.6)));float r=abs(fract(h.x/2.8)-.5);c+=vec3(.16)*smoothstep(.4,.1,r)*fall;}
 else if(t==tz){c=vec3(.6,.59,.56);c=mix(c,vec3(.62,.04,.1),step(abs(h.y-2.62),.09));vec2 p=vec2(h.x,h.y);float k=floor(p.x/2.8),r=wh(vec2(k+c0*4.,9.1));vec2 u=vec2(p.x-k*2.8,p.y);
  if(r<.34){float m=bx(u,vec2(1.4,.95),vec2(.95,.95));c=mix(c,vec3(.45,.02,.07),m);float sc=bx(vec2(abs(u.x-1.4),u.y),vec2(.45,1.35),vec2(.27,.19));c=mix(c,vec3(.5,.85,1.3),sc);c=mix(c,vec3(.06),bx(vec2(abs(u.x-1.4),u.y),vec2(.45,.72),vec2(.2,.1)));}
  else if(r<.55){c=mix(c,vec3(.05,.07,.09),bx(u,vec2(1.4,1.1),vec2(.9,1.1)));c=mix(c,vec3(.75,.68,.5),bx(vec2(abs(u.x-1.4),u.y),vec2(.44,1.1),vec2(.38,1.02))*.55);}
  else if(r<.8){c=mix(c,mix(vec3(.1,.3,.75),vec3(.95,.5,.1),wh(vec2(k,c0))),bx(u,vec2(1.4,1.5),vec2(.55,.8))*.85);}
  else {c=mix(c,vec3(.04,.1,.24),bx(u,vec2(1.4,1.75),vec2(.95,.42)));for(int i=0;i<4;i++)c=mix(c,vec3(.8),bx(u,vec2(1.25+.1*wh(vec2(i,k)),2.02-.17*float(i)),vec2(.7,.028)));}
  c*=fall;}
 else{c=vec3(.52,.51,.49)*(.75+.25*exp(-h.z*.3));c=mix(c,vec3(.45,.04,.09),step(abs(h.y-2.62),.09));}
 {float z=2.9,u=z/dz;if(u<t){vec2 p=vec2(px+dx*u,q.y+dy*u);if(s>.35){float f=fract(p.x/.93),m=step(p.y,1.02)*step(f,.27);c=mix(c,vec3(.36,.38,.4),m);c=mix(c,vec3(.15,.75,.3),step(length((vec2(f*.93-.125,p.y-.86))),.045));c=mix(c,vec3(.42,.5,.54),step(p.y,.95)*step(.12,p.y)*step(.27,f)*.45);}}}
 for(int i=0;i<4;i++){float r=wh(vec2(c0*7.+float(i),1.3)),z=1.+3.4*wh(vec2(float(i),c0+4.)),u=z/dz;if(u>t||r<.3)continue;vec2 p=vec2(px+dx*u-(1.+9.*wh(vec2(c0,float(i)+.5))),q.y+dy*u);float hh=1.58+.24*r;
  float body=step(abs(p.x),.2-.05*smoothstep(1.,1.4,p.y)+.02*sin(p.y*9.))*step(p.y,hh-.27)*step(.72,p.y)+step(abs(abs(p.x)-.09),.075)*step(p.y,.74)*step(0.,p.y),hd=step(length(vec2(p.x*1.25,p.y-hh+.13)),.13);
  c=mix(c,mix(vec3(.08,.1,.16),vec3(.42,.2,.14),wh(vec2(r,2.)))*(p.y<.74?.45:1.),min(1.,body));c=mix(c,vec3(.36,.23,.17),hd);}
 return c;}`;
const roomy = (s: THREE.WebGLProgramParametersWithUniforms) => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRW;varying vec3 vRN;varying vec2 vRU;').replace('#include <project_vertex>', '#include <project_vertex>\nvRW=(modelMatrix*vec4(transformed,1.)).xyz;vRN=normal;vRU=uv;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${ROOM}`).replace('#include <color_fragment>', 'diffuseColor.rgb=vec3(.012,.016,.018);')
    .replace('totalEmissiveRadiance+=diffuseColor.rgb*(vLit<0.?-vLit:vLit*uNight);', 'float rg;vec3 rc=room(normalize(vRW-cameraPosition),vec2(vRU.x,1.-vRU.y),vColor.g*10.,rg);vec3 rv=normalize(vRW-cameraPosition),rf=reflect(rv,normalize(vRN));float fr=.05+.95*pow(1.-abs(dot(rv,normalize(vRN))),5.);rc=rc*rc*.55+rc*.35;vec3 sk=mix(vec3(.2,.2,.18),mix(vec3(.62,.72,.84),vec3(.2,.36,.68),clamp(rf.y*1.6,0.,1.)),smoothstep(-.02,.05,rf.y));totalEmissiveRadiance+=rc*mix(vec3(.27,.28,.29),vec3(.95,.88,.74),uNight)*(rg>.5?1.:mix(1.,.8,uNight))*(1.-fr)+sk*fr*(1.-uNight)*.8;');
};
export function makeMaterials(u: Uniforms, atlas: THREE.Texture, led: THREE.Texture, hi: boolean) {
  const S = (map: THREE.Texture | null, rough: number, metal = 0, o: THREE.MeshStandardMaterialParameters = {}, bump = 0) => bake(new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: rough, metalness: metal, ...(hi && bump && map ? { normalMap: relief(map, 3), normalScale: new THREE.Vector2(bump * .45, bump * .45) } : {}), ...o }), u);
  const W = (map: THREE.Texture, rough: number, k: number, bump: number) => bake(new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: rough, ...(hi ? { normalMap: relief(map, 3), normalScale: new THREE.Vector2(bump * .5, bump * .5) } : {}) }), u, worn(k), 'worn' + k);
  const F: Record<string, () => THREE.Material> = {
    paint: () => S(null, .55, .05), metal: () => S(null, .34, .75), win: () => bake(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .16, metalness: .55, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -3 }), u, s => { s.fragmentShader = s.fragmentShader.replace('(vLit<0.?-vLit:vLit*uNight)', '(vLit<0.?vec3(-vLit):vLit*uNight*vec3(8.,2.5,.55))'); }, 'win'), conc: () => S(T.conc(), .88, 0, {}, .8), pave: () => W(T.pave(), .74, 1, 1.2), gran: () => W(T.pave(), .32, .4, .35), edge: () => W(T.edge(), .72, .8, 2), room: () => bake(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .07, metalness: 0, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -3 }), u, roomy, 'room'), brick: () => S(T.brick(), .9, 0, {}, 2), tile: () => S(T.tile(), .28, 0, {}, .8), panel: () => S(T.panel(), .36, 0, {}, .5),
    stone: () => S(T.stone(), .92, 0, {}, 2.5), plaster: () => S(T.plaster(), .9), corr: () => S(T.corr(), .5, .25, {}, 2), roof: () => S(T.roof(), .85, 0, {}, 3), slat: () => S(T.slat(), .45, .2, {}, 1),
    mesh: () => S(T.mesh(), .6, .3, { transparent: true, alphaTest: .03, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }), glass: () => S(null, .08, .1, { transparent: true, opacity: .34, side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false }), ads: () => S(T.ads(), .3), sign: () => S(atlas, .4), led: () => S(led, .35),
    ao: () => { const m = new THREE.MeshBasicMaterial({ map: T.blob(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); return m; },
  };
  const made = new Map<string, THREE.Material>();
  return { get: (k: string) => { let m = made.get(k); if (!m && F[k]) { made.set(k, (m = F[k]())); m.name = k; } return m ?? null; }, dispose: () => made.forEach(m => m.dispose()) };
}
