import * as THREE from 'three';
import { rng } from './geo';
import { brandImage } from '../../world/screens';

type Ctx = CanvasRenderingContext2D;
const cache = new Map<string, THREE.CanvasTexture>(); let RES = 1, cur = 1;
/** Texture resolution multiplier: 2 for high quality. */
export const setRes = (k: number) => { RES = k; };
export function canvasTex(w: number, h: number, draw: (g: Ctx, w: number, h: number) => void, o: { srgb?: boolean; repeat?: boolean; aniso?: number; mips?: boolean } = {}) {
  const c = document.createElement('canvas'); c.width = w * cur; c.height = h * cur; const g = c.getContext('2d')!; g.scale(cur, cur); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = o.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace; if (o.repeat !== false) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = o.aniso ?? 8;
  if (o.mips === false) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } return t;
}
const shared = (n: string, f: () => THREE.CanvasTexture) => { const k = n + RES; let t = cache.get(k); if (!t) { cur = RES; cache.set(k, (t = f())); cur = 1; } return t; };
const g3 = (v: number) => `rgb(${v},${v},${v})`;
function speck(g: Ctx, w: number, h: number, n: number, r: () => number, dark = .08, light = .08, s = 1.6) {
  if (cur > 1) { n *= 2; s *= .7; }
  for (let i = 0; i < n; i++) { g.fillStyle = r() < .5 ? `rgba(0,0,0,${dark * r()})` : `rgba(255,255,255,${light * r()})`; const z = .5 + r() * s; g.fillRect(r() * w, r() * h, z, z); }
}
function blot(g: Ctx, w: number, h: number, n: number, r: () => number, a: number, rad = 60) {
  for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, q = rad * (.3 + r()), d = g.createRadialGradient(x, y, 0, x, y, q), c = r() < .6 ? '0,0,0' : '255,255,255'; d.addColorStop(0, `rgba(${c},${a * r()})`); d.addColorStop(1, `rgba(${c},0)`); g.fillStyle = d; g.fillRect(x - q, y - q, 2 * q, 2 * q); }
}
/** Neutral surface textures, tinted by vertex colour. `m` is the size in metres of one repeat. */
export const T = {
  pave: () => shared('pave', () => canvasTex(512, 512, (g, w, h) => { const r = rng(3), n = 6, s = w / n; g.fillStyle = g3(150); g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = g3(196 + r() * 26); g.fillRect(i * s + 1, j * s + 1, s - 2, s - 2); } speck(g, w, h, 9000, r, .22, .16); blot(g, w, h, 12, r, .1); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(40,40,40,${.1 + r() * .22})`; g.beginPath(); g.ellipse(r() * w, r() * h, 1.5 + r() * 3, 1.5 + r() * 3, 0, 0, 7); g.fill(); } })),
  /** Platform edge: x = 0 at the edge, one repeat of 1.25 m across and 2.4 m along. */
  edge: () => shared('edge', () => canvasTex(256, 512, (g, w, h) => {
    const r = rng(9), X = (m: number) => m / 1.25 * w; g.fillStyle = g3(205); g.fillRect(0, 0, w, h); g.fillStyle = 'rgb(214,211,202)'; g.fillRect(0, 0, X(.42), h); speck(g, w, h, 5000, r, .18, .16);
    g.fillStyle = 'rgba(60,58,52,.35)'; for (let k = 0; k < 5; k++) g.fillRect(X(.05 + k * .045), 0, 2, h); // non-slip grooves
    g.fillStyle = 'rgba(40,40,36,.6)'; for (let k = 0; k < 2; k++) g.fillRect(0, k * h / 2, X(.42), 3); g.fillRect(X(.42), 0, 2, h);
    g.fillStyle = 'rgb(236,190,34)'; g.fillRect(X(.5), 0, X(.1), h); // yellow line
    g.fillStyle = 'rgb(196,158,60)'; g.fillRect(X(.66), 0, X(.4), h); for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(70,55,20,.5)'; g.fillRect(X(.66), k * h / 6, X(.4), 2); }
    for (let i = 0; i < 8; i++) for (let j = 0; j < 48; j++) { const x = X(.685 + i * .05), y = (j + .5) * h / 48; g.fillStyle = 'rgba(80,60,15,.55)'; g.beginPath(); g.arc(x + 1, y + 1.4, 3.1, 0, 7); g.fill(); g.fillStyle = 'rgb(226,188,92)'; g.beginPath(); g.arc(x, y, 2.7, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(60,60,60,.4)'; g.fillRect(X(1.06), 0, 2, h); for (let k = 0; k < 6; k++) g.fillRect(X(1.06), k * h / 6, w, 2); blot(g, w, h, 16, r, .16, 50);
  })),
  conc: () => shared('conc', () => canvasTex(512, 512, (g, w, h) => { const r = rng(5); g.fillStyle = g3(204); g.fillRect(0, 0, w, h); for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) { g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,255,255'},${r() * .07})`; g.fillRect(i * w / 2, j * h / 4, w / 2, h / 4); } blot(g, w, h, 60, r, .09, 70); speck(g, w, h, 5000, r, .12, .1); g.fillStyle = 'rgba(40,40,40,.28)'; for (let i = 0; i < 2; i++) g.fillRect(i * w / 2, 0, 2, h); for (let j = 0; j < 4; j++) g.fillRect(0, j * h / 4, w, 1.5); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.arc((i + .5) * w / 4, (j + .5) * h / 4, 3, 0, 7); g.fill(); } for (let i = 0; i < 26; i++) { const x = r() * w, l = 60 + r() * 200, d = g.createLinearGradient(0, 0, 0, l); d.addColorStop(0, 'rgba(45,42,36,.13)'); d.addColorStop(1, 'rgba(45,42,36,0)'); g.fillStyle = d; g.fillRect(x, 0, 2 + r() * 9, l); } })),
  brick: () => shared('brick', () => canvasTex(512, 512, (g, w, h) => { const r = rng(7), rows = 28, bh = h / rows, bw = w / 8; g.fillStyle = 'rgb(196,186,172)'; g.fillRect(0, 0, w, h); for (let j = 0; j < rows; j++) for (let i = -1; i < 9; i++) { const k = r(), a = 138 + k * 42; g.fillStyle = `rgb(${a | 0},${(a * (.66 + r() * .06)) | 0},${(a * (.56 + r() * .06)) | 0})`; g.fillRect(i * bw + (j % 2 ? bw / 2 : 0) + 1.2, j * bh + 1.2, bw - 2.4, bh - 2.4); } blot(g, w, h, 20, r, .12, 90); speck(g, w, h, 3000, r); })),
  tile: () => shared('tile', () => canvasTex(512, 512, (g, w, h) => { const r = rng(11), nx = 5, ny = 10; g.fillStyle = g3(150); g.fillRect(0, 0, w, h); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = i * w / nx, y = j * h / ny, v = 224 + r() * 16, d = g.createLinearGradient(x, y, x, y + h / ny); d.addColorStop(0, g3(v + 12)); d.addColorStop(1, g3(v - 8)); g.fillStyle = d; g.fillRect(x + 1, y + 1, w / nx - 2, h / ny - 2); } blot(g, w, h, 14, r, .05, 80); })),
  /** Large vitrified / enamelled panels, 1.2 x 2.4 m. */
  panel: () => shared('panel', () => canvasTex(512, 512, (g, w, h) => { const r = rng(12); g.fillStyle = g3(70); g.fillRect(0, 0, w, h); for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) { const v = 218 + r() * 14; g.fillStyle = g3(v); g.fillRect(i * w / 2 + 2, j * h / 4 + 2, w / 2 - 4, h / 4 - 4); } speck(g, w, h, 3000, r, .05, .05); blot(g, w, h, 18, r, .05, 90); })),
  stone: () => shared('stone', () => canvasTex(512, 512, (g, w, h) => { const r = rng(17), rows = 14, bh = h / rows; g.fillStyle = g3(150); g.fillRect(0, 0, w, h); for (let j = 0; j < rows; j++) { let x = -r() * 40; while (x < w) { const l = 38 + r() * 48, v = 180 + r() * 40; g.fillStyle = `rgb(${v},${v * .975 | 0},${v * .92 | 0})`; g.fillRect(x + 2, j * bh + 2, l - 4, bh - 4); if (x + l > w) g.fillRect(x + 2 - w, j * bh + 2, l - 4, bh - 4); x += l; } } speck(g, w, h, 14000, r, .3, .2); blot(g, w, h, 20, r, .12, 60); })),
  plaster: () => shared('plaster', () => canvasTex(256, 256, (g, w, h) => { const r = rng(19); g.fillStyle = g3(226); g.fillRect(0, 0, w, h); speck(g, w, h, 5000, r, .07, .08); blot(g, w, h, 18, r, .06, 60); })),
  corr: () => shared('corr', () => canvasTex(128, 128, (g, w, h) => { const n = 4; for (let i = 0; i < n; i++) { const x = i * w / n, s = w / n, d = g.createLinearGradient(x, 0, x + s, 0); d.addColorStop(0, g3(120)); d.addColorStop(.14, g3(238)); d.addColorStop(.5, g3(216)); d.addColorStop(.86, g3(228)); d.addColorStop(1, g3(110)); g.fillStyle = d; g.fillRect(x, 0, s, h); } void h; })),
  roof: () => shared('roof', () => canvasTex(256, 256, (g, w, h) => { const r = rng(23), n = 8, m = 6; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const x = i * w / n, y = j * h / m, s = w / n, v = 170 + r() * 60, d = g.createLinearGradient(x, 0, x + s, 0); d.addColorStop(0, g3(v * .5)); d.addColorStop(.5, g3(v)); d.addColorStop(1, g3(v * .55)); g.fillStyle = d; g.fillRect(x, y, s, h / m); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, y, s, 3); } })),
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
const LIT_V = 'attribute float lit; varying float vLit;', LIT_F = 'varying float vLit; uniform float uNight;';
/** Baked light: attribute lit > 0 glows at night, lit < 0 is an indoor surface lit all day and shielded from the sun. */
export function bake<M extends THREE.Material>(m: M, u: Uniforms, extra?: (s: THREE.WebGLProgramParametersWithUniforms) => void, key = ''): M {
  m.onBeforeCompile = s => {
    s.uniforms.uNight = u.uNight; s.uniforms.uTime = u.uTime;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${LIT_V}`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit=lit;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${LIT_F}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*(vLit<0.?-vLit:vLit*uNight);')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nif(vLit<0.){reflectedLight.directDiffuse*=0.;reflectedLight.directSpecular*=.0;reflectedLight.indirectDiffuse*=.25;reflectedLight.indirectSpecular*=.45;}');
    extra?.(s);
  };
  m.customProgramCacheKey = () => 'cerc-bake' + key; return m;
}
export function makeMaterials(u: Uniforms, atlas: THREE.Texture, led: THREE.Texture, hi: boolean) {
  const S = (map: THREE.Texture | null, rough: number, metal = 0, o: THREE.MeshStandardMaterialParameters = {}, bump = 0) => bake(new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: rough, metalness: metal, ...(hi && bump && map ? { bumpMap: map, bumpScale: bump } : {}), ...o }), u);
  const F: Record<string, () => THREE.Material> = {
    paint: () => S(null, .55, .05), metal: () => S(null, .34, .75), win: () => bake(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .16, metalness: .55, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -3 }), u, s => { s.fragmentShader = s.fragmentShader.replace('(vLit<0.?-vLit:vLit*uNight)', '(vLit<0.?vec3(-vLit):vLit*uNight*vec3(8.,2.5,.55))'); }, 'win'), conc: () => S(T.conc(), .88, 0, {}, .8), pave: () => S(T.pave(), .62, 0, {}, 1.2), gran: () => S(T.pave(), .3, 0, {}, .35), edge: () => S(T.edge(), .7, 0, {}, 2), brick: () => S(T.brick(), .9, 0, {}, 2), tile: () => S(T.tile(), .28, 0, {}, .8), panel: () => S(T.panel(), .36, 0, {}, .5),
    stone: () => S(T.stone(), .92, 0, {}, 2.5), plaster: () => S(T.plaster(), .9), corr: () => S(T.corr(), .5, .25, {}, 2), roof: () => S(T.roof(), .85, 0, {}, 3), slat: () => S(T.slat(), .45, .2, {}, 1),
    mesh: () => S(T.mesh(), .6, .3, { transparent: true, alphaTest: .03, depthWrite: false, side: THREE.DoubleSide }), glass: () => S(null, .08, .1, { transparent: true, opacity: .34, side: THREE.DoubleSide, depthWrite: false }), ads: () => S(T.ads(), .3), sign: () => S(atlas, .4), led: () => S(led, .35),
    ao: () => { const m = new THREE.MeshBasicMaterial({ map: T.blob(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); return m; },
  };
  const made = new Map<string, THREE.Material>();
  return { get: (k: string) => { let m = made.get(k); if (!m && F[k]) { made.set(k, (m = F[k]())); m.name = k; } return m ?? null; }, dispose: () => made.forEach(m => m.dispose()) };
}
