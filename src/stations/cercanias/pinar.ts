import * as THREE from 'three';
import { emblem } from '../../world/screens';
import { type Opt, type P3, type Prof, type RGB, type Tmpl, type UV, latheT, rgb, rng } from './geo';
import { K, setFine, stairs } from './kit';
import { LU } from './signs';
import { type Uniforms, bake, canvasTex } from './tex';
import { cutout } from '../../world/textures';
import type { Env } from './furnish';

/*
 * Pinar de Las Rozas, after photographs of the place (2017 to 2019) and the open map: a white two-storey house with granite
 * corners and a porch on the west side, two islands under slim grey canopies, a subway with two flights to every platform,
 * a store and huts north of the house, open fields to the east. Written in the reference frame (C-10 towards Chamartín:
 * a runs south, d to the right is west) and turned for the other direction.
 */
const H = .68, GRAN = rgb(0xcec5b6), WHITE: RGB = [1, 1, .98], CREAM = rgb(0xf6ead0), GREEN = rgb(0x1f4a33), IRON = rgb(0x24282a), POST = rgb(0x56636e), GREY = rgb(0x6d777c), TILE = rgb(0x93654c), WOOD = rgb(0x4a3524), CONC = rgb(0xc9c7be), RED = rgb(0xc4182a);
const AT = 1024, r2 = (x: number, y: number, w: number, h: number): UV => [(x + 1) / AT, (y + 1) / AT, (x + w - 1) / AT, (y + h - 1) / AT];
const V = { red: r2(0, 0, 1024, 150), white: r2(0, 150, 1024, 150), exit: r2(0, 300, 512, 80), wc: r2(512, 300, 128, 128), num: [1, 2, 3].map(i => r2(512 + i * 128, 300, 128, 128)), map: r2(0, 384, 300, 200), renfe: r2(310, 440, 400, 120), notice: r2(720, 440, 90, 130), old: r2(0, 590, 1024, 110), brick: r2(0, 702, 1024, 110), graf: r2(0, 814, 1024, 160), beam: r2(820, 440, 200, 40) };
type G2 = CanvasRenderingContext2D;
const atlas = () => canvasTex(AT, AT, g => {
  const r = rng(41); g.fillStyle = '#8d8d88'; g.fillRect(0, 0, AT, AT); g.textBaseline = 'middle';
  for (const [y, bg, fg] of [[0, '#c8182b', '#ffffff'], [150, '#f0f0ec', '#c8182b']] as const) { g.fillStyle = bg; g.fillRect(0, y, 1024, 150); emblem(g, 82, y + 75, 52, fg, bg); g.fillStyle = fg; g.textAlign = 'left'; g.font = '700 88px Arial, sans-serif'; g.fillText('Pinar de Las Rozas', 168, y + 80, 820); }
  g.fillStyle = '#4a3a2c'; g.fillRect(0, 300, 512, 80); g.fillStyle = '#e8e2d4'; g.textAlign = 'center'; g.font = '700 46px Arial, sans-serif'; g.fillText('Salida', 230, 342); g.fillText('\u2192', 340, 340);
  g.fillStyle = '#c8182b'; g.fillRect(512, 300, 512, 128); g.fillStyle = '#fff'; for (const x of [548, 604]) { g.beginPath(); g.arc(x, 328, 9, 0, 7); g.fill(); g.fillRect(x - 11, 340, 22, 34); g.fillRect(x - 8, 374, 6, 30); g.fillRect(x + 2, 374, 6, 30); } g.beginPath(); g.moveTo(604, 338); g.lineTo(624, 382); g.lineTo(584, 382); g.fill(); g.fillRect(574, 316, 3, 92);
  g.font = '700 74px Arial, sans-serif'; for (let i = 1; i < 4; i++) { g.save(); g.translate(576 + i * 128, 364); g.rotate(Math.PI / 4); g.fillText(String(i), 0, 5); g.restore(); }
  g.fillStyle = '#b8202c'; g.fillRect(0, 384, 300, 200); g.fillStyle = '#eceae2'; g.fillRect(12, 396, 276, 176); ['#4a8cc4', '#d23c3c', '#5a9a4a', '#d8a030', '#7a58a0'].forEach((c, i) => { g.strokeStyle = c; g.lineWidth = 5; g.beginPath(); g.moveTo(24, 410 + i * 32); g.bezierCurveTo(100, 400 + r() * 170, 180, 400 + r() * 170, 276, 408 + r() * 150); g.stroke(); });
  g.fillStyle = '#f2f2ee'; g.fillRect(310, 440, 400, 120); g.fillStyle = '#8a2a62'; g.font = 'italic 700 82px Arial, sans-serif'; g.fillText('renfe', 510, 502); g.fillStyle = '#f2f0ea'; g.fillRect(720, 440, 90, 130); g.fillStyle = '#c8182b'; g.fillRect(720, 440, 90, 34); g.fillStyle = '#777'; for (let y = 486; y < 560; y += 9) g.fillRect(728, y, 50 + r() * 24, 3);
  // platform faces, 9.6 m by 1.03 m: worn white paint, and old brick with patches of render
  for (const [y, k] of [[590, 0], [702, 1]] as const) { g.save(); g.beginPath(); g.rect(0, y, 1024, 110); g.clip(); g.fillStyle = k ? '#a89684' : '#d2cec4'; g.fillRect(0, y, 1024, 110); if (k) for (let j = 0; j < 14; j++) for (let i = 0; i < 40; i++) { const v = .8 + r() * .35; g.fillStyle = `rgb(${156 * v},${104 * v},${82 * v})`; g.fillRect(i * 26 + (j % 2) * 13, y + j * 8, 25, 7); }
    for (let i = 0; i < 26; i++) { const x = r() * 1024, Y = y + r() * 110, w = 20 + r() * 110; g.fillStyle = k ? ['#cfc8ba', '#b9b2a4', '#c6b8a8'][i % 3] : ['rgba(130,122,110,.35)', 'rgba(236,232,224,.6)', 'rgba(96,88,78,.3)'][i % 3]; g.beginPath(); for (let t = 0; t < 9; t++) g.lineTo(x + Math.cos(t * .7) * w * (.6 + r() * .4), Y + Math.sin(t * .7) * w * .2 * (.6 + r() * .4)); g.fill(); }
    for (let i = 0; i < 90; i++) { const x = r() * 1024, L = 14 + r() * 80, q = g.createLinearGradient(0, y, 0, y + L); q.addColorStop(0, `rgba(58,48,38,${.12 + r() * .3})`); q.addColorStop(1, 'rgba(58,48,38,0)'); g.fillStyle = q; g.fillRect(x, y, 2 + r() * 9, L); } g.restore(); }
  // ribbed concrete panels painted over
  g.fillStyle = '#a8a59c'; g.fillRect(0, 814, 1024, 160); for (let x = 0; x < 1024; x += 9) { g.fillStyle = 'rgba(60,58,52,.28)'; g.fillRect(x, 814, 3, 160); } g.lineJoin = 'round'; g.lineCap = 'round'; g.save(); g.beginPath(); g.rect(0, 818, 1024, 152); g.clip(); for (let i = 0; i < 15; i++) { const x = 30 + i * 66 + r() * 20, y = 880 + r() * 40, R = 18 + r() * 22; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) g.bezierCurveTo(x + k * R * .7 + r() * R, y - R * 1.6 * r(), x + k * R * .8 - r() * R, y + R * 1.5 * r(), x + (k + 1) * R * .62, y + (r() - .5) * R * 1.3); const c = ['60,66,80', '90,104,96', '52,52,60'][i % 3]; if (i % 3 === 1) { g.lineWidth = 15; g.strokeStyle = `rgba(${c},.75)`; g.stroke(); g.lineWidth = 9; g.strokeStyle = 'rgba(206,204,194,.95)'; g.stroke(); } else { g.lineWidth = 2.5 + r() * 2; g.strokeStyle = `rgba(${c},.7)`; g.stroke(); } } g.restore();
  g.fillStyle = '#8c9296'; g.fillRect(820, 440, 200, 40);
}, { repeat: false, aniso: 16 });
/** Grey blocks laid in herringbone, 2.4 m square. With `edge`: concrete coping along u = 0 and one row of red blocks. */
const floorTex = (edge: boolean) => canvasTex(1024, 1024, g => {
  const r = rng(edge ? 8 : 7), S = 1024 / 24; g.fillStyle = '#625f59'; g.fillRect(0, 0, 1024, 1024); const at = (x: number, y: number, w: number, h: number, red: boolean) => { const v = .86 + r() * .15, c = red ? [168, 108, 102] : [150 + r() * 6, 149, 145]; g.fillStyle = `rgb(${c[0] * v},${c[1] * v},${c[2] * v})`; for (const X of [x, x - 24, x + 24]) for (const Y of [y, y + 24, y - 24]) { g.beginPath(); g.roundRect(X * S + 1.6, Y * S + 1.6, w * S - 3.2, h * S - 3.2, 3); g.fill(); } };
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) { const k = (((x - y) % 4) + 4) % 4, red = edge && x > 5 && x < 9 && (k === 0 ? x < 8 : k === 2); if (k === 0) at(x, y, 2, 1, red); else if (k === 2) at(x, y - 1, 1, 2, red); }
  if (edge) { g.fillStyle = '#aaa69b'; g.fillRect(0, 0, S * 3.6, 1024); for (let i = 0; i < 26; i++) { const x = r() * S * 3.6, y = r() * 1024, R = 12 + r() * 50, q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, `rgba(${r() < .5 ? '90,84,76' : '205,200,190'},.3)`); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, y - R, S * 3.6, 2 * R); } g.fillStyle = '#5d5a54'; g.fillRect(S * 3.6 - 3, 0, 4, 1024); for (const y of [0, 512]) g.fillRect(0, y, S * 3.6, 4); }
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${r() < .5 ? '40,38,34' : '225,222,214'},.12)`; const z = 1 + r() * 2.5; g.fillRect(r() * 1024, r() * 1024, z, z); }
}, { aniso: 16 });
/** Four cut-out sprays side by side, in light grey to be tinted: leaves, needles, dry grass, broom twigs. */
const leafTex = (S: number) => cutout(S * 4, S, g => {
  const r = rng(12); g.clearRect(0, 0, S * 4, S); const k = S / 256, tone = (v: number) => { const x = Math.min(255, v) | 0; return `rgb(${x},${x},${x * .94 | 0})`; };
  for (let c = 0; c < 4; c++) { g.save(); g.beginPath(); g.rect(c * S, 0, S, S); g.clip(); g.translate(c * S + S / 2, S); g.scale(k, k); g.lineCap = 'round';
    if (c === 0) { for (let i = 0; i < 9; i++) { g.strokeStyle = tone(110); g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo((r() - .5) * 60, -90, (i - 4) * 24, -140 - r() * 80); g.stroke(); } for (let i = 0; i < 190; i++) { const a = r() * 6.28, R = Math.sqrt(r()) * 108; g.save(); g.translate(Math.cos(a) * R, -128 + Math.sin(a) * R * 1.05); g.rotate(r() * 6.28); const z = 7 + r() * 6; g.fillStyle = tone(120 + 130 * i / 190 + r() * 26); g.beginPath(); g.moveTo(0, -z * 1.5); g.quadraticCurveTo(z, -z * .2, 0, z * 1.2); g.quadraticCurveTo(-z, -z * .2, 0, -z * 1.5); g.fill(); g.restore(); } }
    else if (c === 1) for (let i = 0; i < 46; i++) { const x = (r() - .5) * 190, y = -18 - r() * 205 * (1 - Math.abs(x) / 190), v = 95 + 130 * i / 46; for (let j = 0; j < 26; j++) { const a = (r() - .5) * 3.4, L = 17 + r() * 17; g.strokeStyle = tone(v * (.75 + r() * .45)); g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * L, y - Math.cos(a) * L); g.stroke(); } }
    else if (c === 2) for (let i = 0; i < 74; i++) { const x = (r() - .5) * 150, L = 90 + r() * 150, l = x * .5 + (r() - .5) * 60; g.strokeStyle = tone(130 + r() * 120); g.lineWidth = 1.6 + r() * 1.6; g.beginPath(); g.moveTo(x * .6, 0); g.quadraticCurveTo(x * .7, -L * .6, x * .6 + l, -L); g.stroke(); if (i % 3 === 0) { g.lineWidth = 5; g.beginPath(); g.moveTo(x * .6 + l * .85, -L * .92); g.lineTo(x * .6 + l, -L); g.stroke(); } }
    else for (let i = 0; i < 120; i++) { const a = (r() - .5) * 2.1, L = 110 + r() * 120; g.strokeStyle = tone(105 + r() * 140); g.lineWidth = 1.7 + r(); g.beginPath(); g.moveTo((r() - .5) * 34, 0); g.quadraticCurveTo(Math.sin(a) * L * .4, -Math.cos(a) * L * .6, Math.sin(a) * L * .9, -Math.cos(a) * L); g.stroke(); }
    g.restore(); }
}, { cut: .4 });
/** Left half: sandy track with two ruts, 9 m long; right half: white gravel. Both fade out raggedly at the sides. */
const dirtTex = () => canvasTex(1024, 1024, g => {
  const r = rng(31), W = 1024, im = g.createImageData(W, W), D = im.data, wave = (y: number, k: number) => Math.sin(y / W * 6.283 * 3 + k) * .4 + Math.sin(y / W * 6.283 * 7 + k * 2.3) * .3 + Math.sin(y / W * 6.283 * 17 + k * 4.1) * .2 + Math.sin(y / W * 6.283 * 41 + k) * .1;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const h = x < 512 ? 0 : 1, u = (x - h * 512) / 512, i = (y * W + x) * 4, n = r(), bl = Math.sin(x * .021 + wave(y, 1) * 3) * Math.sin(y * 6.283 * 4 / W + Math.sin(x * .013) * 2), e = Math.min(u + wave(y, 3 + h) * (h ? .035 : .06), 1 - u + wave(y, 6 + h) * (h ? .035 : .06)); let c: number[], al = Math.min(1, Math.max(0, (e - (h ? .06 : .1)) * (h ? 14 : 12) + (n - .5) * .8));
    if (h) { const st = n > .8 ? 1.12 : n < .16 ? .74 : 1; c = [206, 198, 184].map(v => v * st * (.95 + bl * .05)); } else { const ru = Math.max(0, 1 - Math.abs(Math.abs(u - .5) - .2 - wave(y, 2) * .008) / .085), mid = Math.max(0, 1 - Math.abs(u - .5) / .07); const k = (.93 + bl * .05 + (n - .5) * .16) * (1 - ru * .13) * (1 + mid * .03); c = [203 * k, 178 * k, 141 * k]; al *= 1 - mid * .12 * n; }
    D[i] = c[0]; D[i + 1] = c[1]; D[i + 2] = c[2]; D[i + 3] = al * 255; } g.putImageData(im, 0, 0);
  for (let i = 0; i < 60; i++) { const x = 130 + r() * 260, y = r() * W, L = 40 + r() * 160; g.strokeStyle = `rgba(118,94,66,${.08 + r() * .14})`; g.lineWidth = 1 + r() * 4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - .5) * 20, y + L / 2, x + (r() - .5) * 14, y + L); g.stroke(); } for (let i = 0; i < 1500; i++) { const h = r() < .25 ? 0 : 1, v = 130 + r() * 85; g.fillStyle = `rgba(${v},${v * .95},${v * .86},.8)`; g.beginPath(); g.ellipse(h * 512 + 90 + r() * 330, r() * W, (h ? 1 : .8) + r() * 1.6, .8 + r() * 1.2, r() * 3, 0, 7); g.fill(); }
}, { aniso: 16 });
const pinarMats = (hi: boolean) => (u: Uniforms): Record<string, THREE.Material> => {
  const S = (map: THREE.Texture, roughness: number, o: THREE.MeshStandardMaterialParameters = {}, x?: (s: THREE.WebGLProgramParametersWithUniforms) => void, key = '') => { const m = bake(new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness, ...o }), u, x, key); m.addEventListener('dispose', () => map.dispose()); return m; };
  return { vdt: S(dirtTex(), .95, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -2 }), vsg: S(atlas(), .6), vfl: S(floorTex(false), .85), gran: S(floorTex(true), .85), leaf: S(leafTex(hi ? 512 : 256), .9, { side: THREE.DoubleSide, alphaTest: .4, envMapIntensity: .5 }, s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;'); }, 'pinleaf') };
};

// ---- plants: cards on the skin of rounded masses, shaded as one body
type Mass = [x: number, y: number, z: number, r: number, flat: number];
function crown(M: Mass[], n: number, size: number, cell: number, seed: number, up = .3, inner = .45): Tmpl {
  const r = rng(seed), t: Tmpl = { p: [], n: [], uv: [], c: [], i: [] }, W = M.reduce((s, m) => s + m[3] * m[3], 0); let lo = 1e9, hi = -1e9; for (const m of M) { lo = Math.min(lo, m[1] - m[3] * m[4]); hi = Math.max(hi, m[1] + m[3] * m[4]); }
  for (let i = 0; i < n; i++) {
    let s = (i + .5) / n * W, k = 0; while (k < M.length - 1 && (s -= M[k][3] ** 2) > 0) k++; const [x, y, z, R, f] = M[k], v = 1 - 2 * r(), a = r() * 6.283, h = Math.sqrt(1 - v * v), D = new THREE.Vector3(Math.cos(a) * h, v, Math.sin(a) * h), q = inner + r() * (1 - inner), c = new THREE.Vector3(x + D.x * R * q, y + v * R * f * q, z + D.z * R * q), Y = D.clone().add(new THREE.Vector3((r() - .5) * .9, up + (r() - .5) * .6, (r() - .5) * .9)).normalize(), X = new THREE.Vector3(r() - .5, (r() - .5) * .5, r() - .5).cross(Y).normalize(), e = size * (.75 + r() * .5), o = t.p.length / 3;
    const N = cell > 1 ? new THREE.Vector3(D.x * .25, 1, D.z * .25).normalize() : new THREE.Vector3(D.x, D.y * .75 + .5, D.z).normalize(), sh = (.5 + .5 * q) * (.72 + .28 * (c.y - lo) / (hi - lo)) * (.88 + r() * .24);
    for (const [u, w] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { t.p.push(c.x + (X.x * u + Y.x * w) * e, c.y + (X.y * u + Y.y * w) * e, c.z + (X.z * u + Y.z * w) * e); t.n.push(N.x, N.y, N.z); t.uv.push((cell + .5 + u * .49) / 4, w * .5 + .5); t.c.push(sh, sh, sh); } t.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  } return t;
}
type Kind = 'poplar' | 'cypress' | 'cedar' | 'pine' | 'broad' | 'bush' | 'broom' | 'oak' | 'grass' | 'rose' | 'flower';
const PLANT: Record<Kind, { n: number; size: number; cell: number; up?: number; trunk?: [r: number, h: number]; mass: (r: () => number) => Mass[] }> = {
  poplar: { n: 420, size: .55, cell: 0, up: 1.3, trunk: [.22, 5], mass: r => Array.from({ length: 13 }, (_, i) => [(r() - .5) * 1.1, 2.6 + i * .98, (r() - .5) * 1.1, 1.45 * Math.sin(.55 + i / 13 * 2.35) * .72 + .2, 1.25]) },
  cypress: { n: 330, size: .42, cell: 1, up: 1.6, trunk: [.18, 1.5], mass: r => Array.from({ length: 10 }, (_, i) => [(r() - .5) * .25, .9 + i * .86, (r() - .5) * .25, .98 * (1 - (i / 11) ** 2.2) + .12, 1.2]) },
  cedar: { n: 900, size: .5, cell: 1, up: -.1, trunk: [.26, 10], mass: r => Array.from({ length: 45 }, (_, i) => { const t = Math.floor(i / 5), k = t / 9, far = i % 5 > 1, R = (4.1 * (1 - k) ** .75 + .3) * (.75 + r() * .4) * (far ? .8 : .36), a = i * 2.51 + t * .9; return [Math.cos(a) * R, 2 + k * 8.4 - (far ? .3 * (1 - k) : 0), Math.sin(a) * R, .55 + (1 - k) * .75, .24]; }) },
  pine: { n: 460, size: .7, cell: 1, trunk: [.3, 8], mass: r => [[0, 9.6, 0, 2.6, .5], ...Array.from({ length: 9 }, (_, i): Mass => { const a = i * .698 + r(), d = 2.4 + r() * 1.4; return [Math.cos(a) * d, 8.2 + r() * 1.3, Math.sin(a) * d, 1.6 + r() * .6, .55]; })] },
  broad: { n: 380, size: .5, cell: 0, trunk: [.19, 4], mass: r => [[0, 5.4, 0, 1.7, .9], ...Array.from({ length: 8 }, (_, i): Mass => { const a = i * .785 + r() * .5, d = 1.5 + r() * .9; return [Math.cos(a) * d, 3.7 + r() * 1.7, Math.sin(a) * d, 1.15 + r() * .5, .85]; })] },
  oak: { n: 170, size: .5, cell: 0, trunk: [.2, 1.8], mass: r => Array.from({ length: 6 }, (_, i): Mass => [Math.cos(i * 1.05) * 1.1, 1.9 + r() * .7, Math.sin(i * 1.05) * 1.1, 1.05, .85]) },
  bush: { n: 90, size: .24, cell: 0, mass: r => Array.from({ length: 5 }, (_, i): Mass => [Math.cos(i * 1.26) * .42, .5 + r() * .25, Math.sin(i * 1.26) * .42, .48, .95]) },
  broom: { n: 60, size: .62, cell: 3, up: .9, mass: () => [[0, .75, 0, .85, .75]] },
  grass: { n: 7, size: .42, cell: 2, up: 9, mass: () => [[0, .36, 0, .4, .08]] },
  rose: { n: 300, size: .17, cell: 0, mass: r => Array.from({ length: 9 }, (_, i): Mass => [(r() - .5) * .8, .35 + i * .2, (r() - .5) * .8, .52 - i * .025, .9]) },
  flower: { n: 15, size: .1, cell: 0, mass: () => [[0, 0, 0, .3, .55]] },
};
const grown = new Map<string, Tmpl>();
const plant = (k: Kind, q: number, v: number) => { const id = `${k}${q}${v}`; let t = grown.get(id); if (!t) { const s = PLANT[k], f = q > 1 ? 1 : q ? .45 : .18; grown.set(id, (t = crown(s.mass(rng(v * 91 + 5)), Math.max(4, Math.round(s.n * f)), s.size * (q > 1 ? 1 : q ? 1.35 : 2), s.cell, v * 7 + 3, s.up, k === 'cypress' || k === 'poplar' ? .7 : .5))); } return t; };

export function* pinar(e: Env): Generator<void, void> {
  const { b, tf, q } = e, s = tf.s, F = q > 1, r = rng(2017); e.own = pinarMats(F); setFine(b, true);
  yield;
  const plat = (d: number) => e.plats.find(x => Math.abs(x.mid(tf.a(0)) - tf.d(d)) < 2.4), P1 = plat(24.3), PA = plat(4.3), PB = plat(-8.4);
  // the same calls in the reference frame: half a turn keeps every face the right way round
  yield;
  const T = (v: P3): P3 => [tf.d(v[0]), v[1], tf.a(v[2])], beam = (m: string, A: P3, B: P3, w: number, k: number, col: RGB, lit?: number) => b.beam(m, T(A), T(B), w, k, { col, lit }), pipe = (P: P3[], R: number, col: RGB, seg?: number) => b.pipe('paint', P.map(T), R, { col, seg });
  yield;
  const box = (m: string, d: number, y: number, a: number, w: number, k: number, l: number, col: RGB, o: { lit?: number; us?: number; skip?: string } = {}) => b.box(m, tf.d(d), y, tf.a(a), w, k, l, { col, ...o }), rbox = (m: string, d: number, y: number, a: number, w: number, k: number, l: number, col: RGB, R?: number, lit?: number) => b.rbox(m, tf.d(d), y, tf.a(a), w, k, l, { col, r: R, lit });
  yield;
  const sw = (m: string, f: (a: number) => Prof, a0: number, a1: number, o: Parameters<typeof b.sweep>[4] = {}) => { const [x, y] = tf.ra([a0, a1]); b.sweep(m, a => { const P = f(s > 0 ? a - tf.a(0) : tf.a(0) - a).map(v => [tf.d(v[0]), v[1], v[2], v[3]] as Prof[number]); return s > 0 ? P : P.reverse(); }, x, y, o); };
  yield;
  type Dr = 'N' | 'S' | 'W' | 'E'; const DIR: Record<Dr, 'L' | 'R' | 'F' | 'B'> = s > 0 ? { W: 'R', E: 'L', S: 'F', N: 'B' } : { W: 'L', E: 'R', S: 'B', N: 'F' }, ry = (k: Dr) => ({ L: Math.PI / 2, R: -Math.PI / 2, F: 0, B: Math.PI })[DIR[k]];
  yield;
  const face = (m: string, d: number, y: number, a: number, w: number, k: number, dir: Dr, o: Opt = {}) => b.panel(m, tf.d(d), y, tf.a(a), w, k, DIR[dir], o), add = (m: string, t: Tmpl, d: number, y: number, a: number, o: Parameters<typeof b.add>[5] = {}) => b.add(m, t, tf.d(d), y, tf.a(a), o);
  yield;
  const gnd = (d: number, a: number) => e.ground(tf.d(d), tf.a(a)), lamp = (d: number, y: number, a0: number, a1: number, i: number) => { const [x, z] = tf.ra([a0, a1]); b.addLamp({ d: tf.d(d), y, a0: x, a1: z, i }); };
  yield;
  type Pl = NonNullable<typeof P1>; const edges = (p: Pl) => ({ L: (a: number) => (s > 0 ? p.L(tf.a(a)) : tf.d(0) - p.R(tf.a(a))), R: (a: number) => (s > 0 ? p.R(tf.a(a)) : tf.d(0) - p.L(tf.a(a))), lim: tf.s > 0 ? [p.a0 - tf.a(0), p.a1 - tf.a(0)] : [tf.a(0) - p.a1, tf.a(0) - p.a0] }), busy = (p: Pl, a0: number, a1: number, d0: number, d1: number) => { const [x, z] = tf.ra([a0, a1]), [u, v] = tf.rd([d0, d1]); p.busy.push({ a0: x, a1: z, d0: u, d1: v }); };
  /** Flat polygon with texture coordinates of its own, turned towards `n`. */
  yield;
  const poly = (m: string, P: P3[], uv: (p: P3) => [number, number], n: P3, col: RGB, lit?: number) => {
    const o = P[0], A = P.map(p => [p[0] - o[0], p[1] - o[1], -(p[2] - o[2])]), t: Tmpl = { p: [], n: [], uv: [], c: [], i: [] }; let N = [0, 0, 0]; for (let i = 1; i + 1 < A.length; i++) { const u = A[i], v = A[i + 1]; N = [N[0] + u[1] * v[2] - u[2] * v[1], N[1] + u[2] * v[0] - u[0] * v[2], N[2] + u[0] * v[1] - u[1] * v[0]]; }
    const flip = N[0] * n[0] + N[1] * n[1] - N[2] * n[2] < 0, l = Math.hypot(N[0], N[1], N[2]) * (flip ? -1 : 1) || 1; P.forEach((p, i) => { t.p.push(A[i][0] * s, A[i][1], A[i][2] * s); t.n.push(N[0] / l * s, N[1] / l, N[2] / l * s); t.uv.push(...uv(p)); t.c.push(1, 1, 1); }); for (let i = 1; i + 1 < P.length; i++) t.i.push(0, flip ? i + 1 : i, flip ? i : i + 1); add(m, t, o[0], o[1], o[2], { col, lit });
  };
  yield;
  const flat = (P: [number, number][], y: number, col: RGB, m = 'vfl') => poly(m, P.map(([a, d]): P3 => [d, y, a]), p => [p[0] / 2.4, p[2] / 2.4], [0, 1, 0], col);
  yield;
  const shade = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];
  /** Place on a wall: u runs along it, `o` metres out of its plane. */
  yield;
  const on = (dir: Dr, pl: number, u: number, o: number): [number, number] => (dir === 'E' ? [pl - o, u] : dir === 'W' ? [pl + o, u] : dir === 'S' ? [u, pl + o] : [u, pl - o]), wb = (dir: Dr, pl: number, m: string, u: number, y: number, w: number, k: number, t: number, col: RGB, o = 0, R?: number) => { const [d, a] = on(dir, pl, u, o + t / 2 - .02), ew = dir === 'E' || dir === 'W', W = t + .04; if (m === 'conc') b.box(m, tf.d(d), y, tf.a(a), ew ? W : w, k, ew ? w : W, { col, us: .5 }); else rbox(m, d, y, a, ew ? W : w, k, ew ? w : W, col, R); }, wf = (dir: Dr, pl: number, m: string, u: number, y: number, w: number, k: number, o: number, op: Opt) => { const [d, a] = on(dir, pl, u, o); face(m, d, y + k / 2, a, w, k, dir, op); };
  yield;
  type Hl = [u0: number, u1: number, y0: number, y1: number];
  yield;
  const wall = (dir: Dr, pl: number, u0: number, u1: number, y0: number, y1: number, holes: Hl[], col: RGB, m = col[0] === 1 ? 'paint' : 'plaster', depth = .22) => {
    const X = [u0, ...holes.flatMap(h => [h[0], h[1]]), u1].sort((x, y) => x - y), Y = [y0, ...holes.flatMap(h => [h[2], h[3]]), y1].sort((x, y) => x - y);
    for (let i = 0; i + 1 < X.length; i++) for (let j = 0; j + 1 < Y.length; j++) { const w = X[i + 1] - X[i], k = Y[j + 1] - Y[j], u = X[i] + w / 2, y = Y[j]; if (w < .01 || k < .01 || holes.some(h => u > h[0] && u < h[1] && y + k / 2 > h[2] && y + k / 2 < h[3])) continue; wf(dir, pl, m, u, y, w, k, 0, { col, uv: [X[i] * .4, -(y + k) * .4, X[i + 1] * .4, -y * .4] }); }
    for (const h of holes) { const ew = dir === 'E' || dir === 'W', c = shade(col, .8); for (const [u, sd] of [[h[0], 1], [h[1], -1]] as const) { const [d, a] = on(dir, pl, u, -depth / 2), D: Dr = ew ? (sd > 0 ? 'S' : 'N') : sd > 0 ? 'W' : 'E'; face(m, d, (h[2] + h[3]) / 2, a, depth, h[3] - h[2], D, { col: c, uv: [0, 0, .1, 1] }); } }
  };
  /** Window or door in a granite surround: leaves, glazing bars, panels. */
  yield;
  const opening = (dir: Dr, pl: number, u: number, y: number, w: number, k: number, kind: 'shut' | 'bars' | 'door' | 'glazed', sur = .24, lit = 0, D = -.2) => {
    const B = (m: string, x: number, Y: number, W: number, K2: number, t: number, col: RGB, o: number) => wb(dir, pl, m, u + x, Y, W, K2, t, col, o), g = () => shade(GRAN, .86 + r() * .26), door = kind === 'door' || kind === 'glazed';
    if (sur) { for (const x of [-1, 1]) for (let i = 0, n = Math.max(2, Math.round(k / .42)); i < n; i++) B('conc', x * (w / 2 + sur / 2 + (i % 2 ? .04 : 0)), y + k * i / n, sur + (i % 2 ? .08 : 0), k / n - .012, .05, g(), 0); for (let i = 0; i < 3; i++) B('conc', (i - 1) * (w + 2 * sur) / 3, y + k, (w + 2 * sur) / 3 - .012, sur, .06, g(), 0); if (!door) B('conc', 0, y - .12, w + 2 * sur, .12, .1, GRAN, 0); }
    const glow = lit ? { lit } : {}; if (kind === 'shut') { for (const x of [-1, 1]) { B('paint', x * w / 4, y, w / 2 - .02, k, .05, GREEN, D); if (q) for (let i = 1; i < (F ? 16 : 6); i++) B('paint', x * w / 4, y + k * i / (F ? 16 : 6), w / 2 - .14, .03, .03, shade(GREEN, .75), D + .05); } return; }
    wf(dir, pl, 'win', u, y, w, k, D + .01, { col: rgb(0x2a3230), ...glow }); const N = kind === 'glazed' ? 4 : 2; for (let i = 0; i <= N; i++) B('paint', -w / 2 + w * i / N, y, i % N ? .07 : .1, k, .07, GREEN, D); for (const Y of [0, k - .08]) B('paint', 0, y + Y, w, .08, .07, GREEN, D);
    if (door) { for (let i = 0; i < N; i++) { const x = -w / 2 + w * (i + .5) / N; B('paint', x, y + .06, w / N - .04, .82, .05, GREEN, D); if (q) for (const Y of [.14, .5]) B('paint', x, y + Y, w / N - .22, .3, .03, shade(GREEN, 1.25), D + .05); } B('paint', 0, y + 2.02, w, .07, .08, GREEN, D); if (F) for (const Y of [1.25, 1.62]) B('paint', 0, y + Y, w, .03, .05, GREEN, D); }
    else { B('paint', 0, y + k * .62, w, .05, .06, GREEN, D); if (q) for (let i = 1; i < 6; i++) B('paint', -w / 2 + w * i / 6, y, .022, k, .022, IRON, D + .12); }
  };
  yield;
  const quoin = (d: number, a: number, dd: number, da: number, y0: number, y1: number, big = 1) => { let i = 0; for (let y = y0; y < y1 - .05; i++) { const k = Math.min(y1 - y, .27 + r() * .1), L = (i % 2 ? .62 : .36) * big + r() * .06, M = (i % 2 ? .36 : .62) * big + r() * .06; b.box('conc', tf.d(d + dd * (L / 2 - .035)), y, tf.a(a + da * (M / 2 - .035)), L, k - .012, M, { col: shade(GRAN, .84 + r() * .28), us: .7 }); y += k; } };
  yield;
  const railing = (A: P3, B: P3, k: number, gap = .13) => { const L = Math.hypot(B[0] - A[0], B[2] - A[2]), n = Math.max(1, Math.round(L / (q > 1 ? gap : q ? gap * 2.2 : 1))), at = (t: number, y: number): P3 => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t + y, A[2] + (B[2] - A[2]) * t]; beam('paint', at(0, k), at(1, k), .045, .025, IRON); beam('paint', at(0, .1), at(1, .1), .03, .02, IRON); for (let i = 0; i <= n; i++) beam('paint', at(i / n, i % 8 ? .1 : 0), at(i / n, k), i % 8 ? .016 : .034, i % 8 ? .016 : .034, IRON); };
  /** Hipped tile roof; `ov` eaves, underside and rafter ends included. `cut` leaves a side out where another roof runs in. */
  yield;
  const tiles = (P: P3[], n: P3, along: 'a' | 'd') => poly('roof', P, p => (along === 'a' ? [p[2] / 1.6, p[0] / 1.5] : [p[0] / 1.6, p[2] / 1.5]), n, TILE);
  yield;
  const eave = (A: P3, B: P3, out: Dr, ends = true) => { // boards, rafter ends and the mouths of the tiles
    const L = Math.hypot(B[0] - A[0], B[2] - A[2]), v = [(B[0] - A[0]) / L, (B[2] - A[2]) / L], o = on(out, 0, 0, 1), O = [o[0], o[1]], at = (t: number, k: number, y: number): P3 => [A[0] + v[0] * t + O[0] * k, A[1] + y, A[2] + v[1] * t + O[1] * k]; beam('paint', at(0, -.03, -.06), at(L, -.03, -.06), .05, .09, WOOD);
    if (!ends || !q) return; for (let t = .3; t < L - .1; t += F ? .55 : 1.3) beam('paint', at(t, -.08, -.13), at(t, -.62, -.1), .1, .1, WOOD); if (F) for (let t = .12; t < L; t += .24) pipe([at(t, .07, .035), at(t, -.3, .13)], .085, shade(TILE, .75 + r() * .4), 7);
  };

  // ---- main house: main body behind, two wings to the front, a terrace over the porch between them
  yield;
  yield* b.sp.rigidly(tf.a(-10), function* () {
    const N = -22, S = 1.8, D0 = 28.4, D1 = 31.3, D2 = 43.1, W1 = -15.5, W2 = -4.2, E = H + 5.95, TF = H + 2.95, base = H - .02;
    yield;
    flat([[-34, 27.7], [46, 27.7], [46, 31.4], [-34, 31.4]], H + .012, [.9, .9, .91]); flat([[1.8, 31.39], [14.9, 31.39], [14.9, 44], [1.8, 44]], H + .012, [.9, .9, .91]); flat([[N - .1, D0 - .1], [S, D0 - .1], [S, D1], [N - .1, D1]], H + .03, [.36, .35, .35]);
    yield;
    for (const [a0, a1, d0, d1] of [[-34, 46, 27.6, 31.4], [1.8, 14.9, 31.4, 44]]) { const [x, z] = tf.ra([a0, a1]), [u, v] = tf.rd([d0, d1]); e.floors.push({ a0: x, a1: z, lo: () => u, hi: () => v }); }
    yield;
    for (const [a, d0, d1] of [[-34, 27.7, 31.4], [46, 27.7, 31.4]]) box('conc', (d0 + d1) / 2, -.4, a, d1 - d0, H + .4, .2, CONC, { us: .4 }); box('conc', 31.4, -.4, -28, .2, H + .4, 12, CONC, { us: .4 }); box('conc', 31.4, -.4, 38, .2, H + .4, 16, CONC, { us: .4 }); box('conc', 44, -.4, 8.4, .2, H + .4, 13.2, CONC, { us: .4 });
    // back and side walls
    yield;
    const win2 = (dir: Dr, pl: number, U0: number[], y: number, w: number, k: number, kind: 'shut' | 'bars' | 'door' | 'glazed') => U0.map(u => { opening(dir, pl, u, y, w, k, kind, .24, kind === 'shut' ? 0 : .5); return [u - w / 2, u + w / 2, y, y + k] as Hl; });
    yield;
    wall('W', D2, N, S, -.6, E, [...win2('W', D2, [-18.7, -14.6, -5.6, -1.5], H + 1, 1, 1.45, 'bars'), ...win2('W', D2, [-18.7, -14.6, -10.1, -5.6, -1.5], H + 3.95, 1, 1.4, 'shut'), ...win2('W', D2, [-10.1], H, 1.9, 2.35, 'glazed')], WHITE);
    yield;
    for (const [dir, pl] of [['N', N], ['S', S]] as [Dr, number][]) { wall(dir, pl, D1, D2, -.6, E, [...win2(dir, pl, [35.2, 39.2], H + 1, .95, 1.4, 'bars'), ...win2(dir, pl, [35.2, 39.2], H + 3.95, .95, 1.4, 'shut')], WHITE); wall(dir, pl, D0, D1, H + 2.35, E, [], WHITE); }
    // granite base course and the band below the eaves
    yield;
    for (const [dir, pl, u, w] of [['W', D2, (N + S) / 2, S - N], ['N', N, (D1 + D2) / 2, D2 - D1], ['S', S, (D1 + D2) / 2, D2 - D1]] as [Dr, number, number, number][]) wb(dir, pl, 'conc', u, -.6, w, H + 1.2, .05, shade(GRAN, .95));
    yield;
    for (const [dir, pl, u, w] of [['W', D2, (N + S) / 2, S - N], ['N', N, (D0 + D2) / 2, D2 - D0], ['S', S, (D0 + D2) / 2, D2 - D0], ['E', D0, (N + W1) / 2, W1 - N], ['E', D0, (W2 + S) / 2, S - W2], ['E', D1, (W1 + W2) / 2, W2 - W1], ['S', W1, (D0 + D1) / 2, D1 - D0], ['N', W2, (D0 + D1) / 2, D1 - D0]] as [Dr, number, number, number][]) wb(dir, pl, 'conc', u, E - .4, w, .4, .04, GRAN);
    yield;
    for (const [d, a, dd, da] of [[D0, N, 1, 1], [D0, W1, 1, -1], [D0, W2, 1, 1], [D0, S, 1, -1]] as const) quoin(d, a, dd, da, H + 2.3, E - .4); for (const [d, a, da] of [[D2, N, 1], [D2, S, -1]] as const) quoin(d, a, -1, da, -.5, E - .4);
    // wall at the back of the porch, seen from the platform: glazed doors, way out, green door, two barred windows
    yield;
    const pw: Hl[] = [...win2('E', D1, [-7.15, -1.2], H, 1.75, 2.35, 'glazed'), ...win2('E', D1, [-11.35], H, 1.05, 2.35, 'door'), ...win2('E', D1, [-15.5, -19.8], H + .95, .66, 1.15, 'bars')]; wall('E', D1, N, S, H, TF, pw, CREAM);
    yield;
    for (const [x0, x1] of [[N, -12.15], [-10.55, -8.3], [-6, -2.35], [-.05, S]]) wb('E', D1, 'conc', (x0 + x1) / 2, H, x1 - x0, .55, .05, shade(GRAN, .9)); wf('E', D1, 'vsg', -9.4, H + 1.98, 1.5, .3, .06, { uv: V.exit, lit: .5 }); wf('E', D1, 'vsg', -17.6, H + .98, 1.55, 1.05, .05, { uv: V.map, lit: .4 }); wf('E', D1, 'vsg', -11.6, H + 1.35, .28, .4, -.05, { uv: V.notice, lit: .3 }); wf('E', D1, 'vsg', -11.1, H + 1.6, .24, .34, -.05, { uv: V.notice, lit: .3 });
    yield;
    for (const a of [-16.4, -19.3]) { add('paint', K.bench, D1 - .75, H + .03, a, { ry: ry('E'), col: [1, .55, .55] }); busy(P1!, a - 1, a + 1, D1 - 1.2, D1); }
    yield;
    lamp((D0 + D1) / 2, H + 2.4, N + 1, S - 1, 1.1); for (const a of [-18.5, -13, -5.2, -1.4]) rbox('paint', (D0 + D1) / 2, H + 2.42, a, .3, .07, .9, [1, .93, .78], .01, 1.6);
    // piers, stones of the lintel, porch ceiling
    yield;
    const pier = (a: number, w: number) => { let i = 0; for (let y = -.3; y < H + 2.36; i++) { const k = Math.min(H + 2.37 - y, .4 + r() * .1), wd = y < H + .55 ? .1 : 0; if (i % 2) b.box('conc', tf.d(D0 + .35), y, tf.a(a), .7 + wd, k - .012, w + wd, { col: shade(GRAN, .86 + r() * .22), us: .6 }); else for (const g of [-1, 1]) b.box('conc', tf.d(D0 + .35), y, tf.a(a + g * w / 4), .7 + wd, k - .012, w / 2 - .008 + wd / 2, { col: shade(GRAN, .86 + r() * .22), us: .6 }); y += k; } busy(P1!, a - w / 2, a + w / 2, D0, D0 + .7); };
    yield;
    for (const [a, w] of [[N + .5, 1], [W1 - .5, 1], [-9.85, .95], [W2 + .5, 1], [S - .5, 1]] as const) pier(a, w);
    yield;
    for (let a = N; a < S - .02;) { const w = Math.min(S - a, .3 + r() * .1), k = .5 + r() * .07; b.box('conc', tf.d(D0 + .3), H + 2.36, tf.a(a + w / 2), .66, k, w - .008, { col: shade(GRAN, .84 + r() * .3), us: .7 }); a += w; } for (const a of [N + .32, S - .32]) box('conc', (D0 + D1) / 2, H + 2.36, a, D1 - D0, .56, .6, GRAN, { us: .6 });
    yield;
    poly('plaster', [[D0 + .3, H + 2.52, N], [D0 + .3, H + 2.52, S], [D1, H + 2.52, S], [D1, H + 2.52, N]], p => [p[0] * .4, p[2] * .4], [0, -1, 0], shade(CREAM, .8));
    // wings, first floor: balcony door towards the tracks
    yield;
    for (const [x0, x1, sg] of [[N, W1, 1], [W2, S, -1]] as const) { const m = (x0 + x1) / 2, h: Hl = [m - .5, m + .5, TF, TF + 2.25]; wall('E', D0, x0, x1, H + 2.9, E, [h], WHITE); opening('E', D0, m, TF, 1, 2.25, 'shut', .22); wall(sg > 0 ? 'S' : 'N', sg > 0 ? W1 : W2, D0, D1, TF, E, [], WHITE);
      rbox('conc', D0 - .4, TF - .17, m, .84, .15, 2.1, WHITE, .03); for (const g of [-.8, .8]) box('conc', D0 - .25, TF - .4, m + g, .5, .24, .16, WHITE); const z = D0 - .76; railing([z, TF - .02, m - 1], [z, TF - .02, m + 1], .95); for (const g of [-1, 1]) railing([D0, TF - .02, m + g], [z, TF - .02, m + g], .95);
      if (q) for (const g of sg > 0 ? [-.8, -.45, .75] : [.6]) { add('paint', latheT([[.07, 0], [.12, .2]], 10), z + .02, TF + .55, m + g, { col: rgb(0x2f6b45) }); add('leaf', plant('bush', q, 1), z, TF + .68, m + g, { sc: .42, col: [.2, .42, .14] }); add('leaf', plant('flower', q, 1), z - .05, TF + .72, m + g, { col: [.8, .06, .3] }); }
      const ld = D0 - .28, la = x0 + .55 + (sg > 0 ? 0 : x1 - x0 - 1.1); pipe([[D0, H + 2.9, la], [ld, H + 2.95, la], [ld, H + 2.75, la]], .015, IRON); add('paint', latheT([[.06, 0], [.12, .06], [.14, .26], [.05, .36], [0, .4]], 10), ld, H + 2.38, la, { col: [1, .85, .55], lit: 2.4 }); lamp(ld, H + 2.5, la, la, 1.4); }
    // terrace: white parapet with a moulded ledge, iron railing, screen, pots and bougainvillea
    yield;
    { const m = (W1 + W2) / 2, L = W2 - W1; poly('tile', [[D0, TF, W1], [D0, TF, W2], [D1, TF, W2], [D1, TF, W1]], p => [p[0], p[2]], [0, 1, 0], rgb(0xa8674a)); box('plaster', D0 + .13, H + 2.88, m, .26, .72, L, WHITE, { us: .3 }); rbox('conc', D0 + .1, H + 3.58, m, .42, .07, L, WHITE, .02); rbox('conc', D0 + .13, H + 3.5, m, .34, .09, L, shade(WHITE, .93), .02); railing([D0 + .1, H + 3.65, W1 + .05], [D0 + .1, H + 3.65, W2 - .05], .72);
      const h2: Hl[] = win2('E', D1, [-6.2, -9, -13.4], TF, .95, 2.15, 'shut'); wall('E', D1, W1, W2, TF, E, h2, WHITE);
      for (const [y, w] of [[0, .5], [.45, .85], [.9, 1.2]] as const) box('paint', D0 + 1.6 + (1.2 - w) / 2, TF + .55 + y, -10.9, w + 1.2, .46, .05, rgb(0x8a5630)); beam('paint', [D0 + .45, TF, -10.9], [D0 + .45, TF + 1.6, -10.9], .06, .06, WOOD);
      const n = F ? 26 : q ? 14 : 5; for (let i = 0; i < n; i++) { const a = W1 + .25 + r() * 4.3, d = D0 - .02 + r() * .24, y = H + 3.65 + r() * .5; add('leaf', plant('bush', q, i % 3), d + .05, y - .22, a, { sc: [.4, .5 + r() * .3, .6], ry: r() * 6, col: [.3, .5, .18] }); for (let j = 0; j < 2; j++) add('leaf', plant('flower', q, j), d - .12, y - .12 + r() * .55, a + (r() - .5) * .6, { sc: .75 + r() * .6, col: [1, .14 + r() * .12, .5 + r() * .15] }); }
      if (q) for (let i = 0; i < 10; i++) { const d = D0 + .35 + r() * 2, y = H + 3.95 + r() * 1.3; add('paint', latheT([[.07, 0], [.11, .18]], 8), d, y, W1 + .13, { col: rgb(0x2e7a4a) }); add('leaf', plant('bush', q, i % 2), d, y + .12, W1 + .16, { sc: .3, col: [.2, .42, .14] }); if (i % 2) add('leaf', plant('flower', q, 1), d, y + .22, W1 + .2, { sc: .8, col: [.85, .1, .3] }); }
      if (q) for (const [a, z] of [[-10.3, .3], [-11.6, .24], [-12.3, .27], [-8, .2]]) { add('paint', latheT([[z * .6, 0], [z, z * 1.5], [z * 1.1, z * 1.6], [z * .9, z * 1.62]], 14), D0 + .62, TF, a, { col: rgb(0xa8603f) }); add('leaf', plant('bush', q, 2), D0 + .62, TF + z * 1.4, a, { sc: .5, col: [.2, .4, .15] }); } }
    // station clock on the middle pier
    yield;
    { const d = D0 - .42, a = -9.85, y = H + 2.62; rbox('paint', D0 - .1, y + .1, a, .3, .1, .1, POST); for (const k of ['N', 'S'] as Dr[]) { const z = k === 'N' ? -1 : 1; add('paint', drum(F ? 32 : 14), d, y + .15, a, { ry: k === 'N' ? ry('N') : ry('S'), col: rgb(0x8b959b) }); disc(b, 'led', tf.d(d), y + .15, tf.a(a + z * .151), .238, z * s > 0, LU.clock, 1.3); } }
    // roofs: a hip over the body, two hips over the wings running into it
    yield;
    { const ov = .6, k = .36, e0 = D1 - ov, e1 = D2 + ov, n0 = N - ov, s0 = S + ov, hf = (e1 - e0) / 2, R = E + hf * k, dm = (e0 + e1) / 2, A: P3 = [dm, R, n0 + hf], B: P3 = [dm, R, s0 - hf]; tiles([[e0, E, n0], [e0, E, s0], B, A], [-k, 1, 0], 'a'); tiles([[e1, E, n0], [e1, E, s0], B, A], [k, 1, 0], 'a'); tiles([[e0, E, n0], [e1, E, n0], A], [0, 1, -k], 'd'); tiles([[e0, E, s0], [e1, E, s0], B], [0, 1, k], 'd');
      const f0 = D0 - ov; for (const [x0, x1] of [[n0, W1 + ov], [W2 - ov, s0]]) { const w = (x1 - x0) / 2, m = (x0 + x1) / 2, y = E + w * k, P: P3 = [f0 + w, y, m], Q: P3 = [e0 + w, y, m]; tiles([[f0, E, x0], [e0, E, x0], Q, P], [0, 1, -k], 'd'); tiles([[f0, E, x1], [e0, E, x1], Q, P], [0, 1, k], 'd'); tiles([[f0, E, x0], [f0, E, x1], P], [-k, 1, 0], 'a'); eave([f0, E, x0], [f0, E, x1], 'E'); if (F) for (const z of [x0, x1]) pipe([[f0, E + .05, z], [P[0], y + .05, m]], .1, shade(TILE, .9), 8); if (q) pipe([[P[0], y + .05, m], [Q[0], y + .05, m]], .1, shade(TILE, .9), 8); }
      eave([f0, E, W1 + ov], [e0, E, W1 + ov], 'S'); eave([f0, E, W2 - ov], [e0, E, W2 - ov], 'N'); eave([f0, E, n0], [e1, E, n0], 'N'); eave([f0, E, s0], [e1, E, s0], 'S', false); eave([e1, E, n0], [e1, E, s0], 'W', false); eave([e0, E, W1 + ov], [e0, E, W2 - ov], 'E'); if (q) { pipe([A, B].map(p => [p[0], p[1] + .05, p[2]] as P3), .11, shade(TILE, .9), 8); for (const [x, y] of [[n0, A], [s0, B]] as [number, P3][]) pipe([[e1, E + .05, x], [y[0], y[1] + .05, y[2]]], .1, shade(TILE, .9), 8); }
      const under = (P: P3[]) => poly('paint', P, () => [0, 0], [0, -1, 0], shade(WOOD, 1.25)); under([[e0, E - .02, n0], [e0, E - .02, s0], [e1, E - .02, s0], [e1, E - .02, n0]]); for (const [x0, x1] of [[n0, W1 + ov], [W2 - ov, s0]]) under([[f0, E - .02, x0], [f0, E - .02, x1], [e0, E - .02, x1], [e0, E - .02, x0]]);
      for (const a of [-17.5, -3]) { box('plaster', D2 - 3, E + 1, a, .7, 2.1, .9, WHITE); rbox('conc', D2 - 3, E + 3.1, a, .86, .09, 1.06, GRAN); } }
    // red sign of the lavatories at the north corner; beds with a climbing rose and red flowers
    yield;
    { const y = H + 2.05; pipe([[D0 - .02, y + .5, N + .2], [D0 - .7, y + .5, N + .2]], .018, IRON); for (const k of ['N', 'S'] as Dr[]) face('vsg', D0 - .38, y + .22, N + .2 + (k === 'N' ? -.022 : .022), .52, .46, k, { uv: V.wc, lit: .7 }); box('paint', D0 - .38, y - .02, N + .2, .54, .48, .036, RED); }
    yield;
    for (const [a, w, d] of [[-9.85, 1.5, .75], [-16, 1.3, .7]]) { for (const [x, z, l, t] of [[D0 - d, a, .12, w], [D0 - d / 2, a - w / 2, d, .12], [D0 - d / 2, a + w / 2, d, .12]]) rbox('conc', x, H - .1, z, l, .26, t, shade(GRAN, 1.15), .02); box('paint', D0 - d / 2, H - .1, a, d - .1, .21, w - .1, rgb(0x4a3a2a)); busy(P1!, a - w / 2, a + w / 2, D0 - d, D0); }
    yield;
    add('leaf', plant('rose', q, 1), D0 - .32, H + .05, -9.7, { sc: [.7, .82, .72], col: [.36, .54, .2] }); if (q) add('leaf', plant('rose', q, 2), D0 - .3, H + .1, -9.4, { sc: [.6, .5, .62], col: [.4, .55, .2] }); for (const g of [-.35, .3]) { add('leaf', plant('bush', q, 1), D0 - .34, H + .1, -16 + g, { sc: .62, col: [.36, .52, .2] }); add('leaf', plant('flower', q, 2), D0 - .5, H + .62, -16 + g, { col: [.8, .07, .08] }); }
  });
  yield;
  { const [x, z] = tf.ra([-34, 46]), [u, v] = tf.rd([28.3, 43.2]); e.solid.push({ a0: x, a1: z, d0: u, d1: v }); }

  // ---- one-storey annex south of the subway, and the small buildings north of the house
  yield;
  const hut = (A: [number, number], D: [number, number], h: number, o: { roof: 'hip' | 'gable' | 'flat'; ov?: number; k?: number; y?: number; q?: boolean; col?: RGB; tile?: RGB }) => {
    const [a0, a1] = A, [d0, d1] = D, y0 = o.y ?? Math.min(gnd(d0, a0), gnd(d0, a1), gnd(d1, a0), gnd(d1, a1)) , Y = Math.max(y0, gnd((d0 + d1) / 2, (a0 + a1) / 2)) + h, ov = o.ov ?? .45, k = o.k ?? .34, c = o.col ?? WHITE;
    wall('E', d0, a0, a1, y0 - .5, Y, [], c); wall('W', d1, a0, a1, y0 - .5, Y, [], c); wall('N', a0, d0, d1, y0 - .5, Y, [], c); wall('S', a1, d0, d1, y0 - .5, Y, [], c); for (const [dir, pl, u, w] of [['E', d0, (a0 + a1) / 2, a1 - a0], ['W', d1, (a0 + a1) / 2, a1 - a0], ['N', a0, (d0 + d1) / 2, d1 - d0], ['S', a1, (d0 + d1) / 2, d1 - d0]] as [Dr, number, number, number][]) wb(dir, pl, 'conc', u, y0 - .5, w, .85, .03, shade(CONC, .9));
    if (o.q) for (const [d, a, x, z] of [[d0, a0, 1, 1], [d0, a1, 1, -1], [d1, a0, -1, 1], [d1, a1, -1, -1]]) quoin(d, a, x, z, y0 - .1, Y - .05, .95);
    const m = (d0 + d1) / 2, w = (d1 - d0) / 2 + ov, x0 = a0 - ov, x1 = a1 + ov, R = Y + w * k, TC = o.tile ?? TILE, t = (P: P3[], n: P3, al: 'a' | 'd') => poly('roof', P, p => (al === 'a' ? [p[2] / 1.6, p[0] / 1.5] : [p[0] / 1.6, p[2] / 1.5]), n, TC);
    if (o.roof === 'flat') { rbox('conc', m, Y, (a0 + a1) / 2, d1 - d0 + .3, .22, a1 - a0 + .3, shade(CONC, 1.12), .03); return Y; }
    const g = o.roof === 'hip' ? Math.min(w, (x1 - x0) / 2) : 0, P: P3 = [m, R, x0 + g], Q: P3 = [m, R, x1 - g]; t([[d0 - ov, Y, x0], [d0 - ov, Y, x1], Q, P], [-k, 1, 0], 'a'); t([[d1 + ov, Y, x0], [d1 + ov, Y, x1], Q, P], [k, 1, 0], 'a'); if (g) { t([[d0 - ov, Y, x0], [d1 + ov, Y, x0], P], [0, 1, -k], 'd'); t([[d0 - ov, Y, x1], [d1 + ov, Y, x1], Q], [0, 1, k], 'd'); } else for (const [a, z] of [[a0, -1], [a1, 1]]) poly('plaster', [[d0, Y, a], [d1, Y, a], [m, Y + (d1 - d0) / 2 * k, a]], p => [p[0] * .4, p[1] * .4], [0, 0, z], c);
    poly('paint', [[d0 - ov, Y - .02, x0], [d0 - ov, Y - .02, x1], [d1 + ov, Y - .02, x1], [d1 + ov, Y - .02, x0]], () => [0, 0], [0, -1, 0], shade(WHITE, .8)); for (const [B1, B2] of [[[d0 - ov, Y, x0], [d0 - ov, Y, x1]], [[d1 + ov, Y, x0], [d1 + ov, Y, x1]], ...(g ? [[[d0 - ov, Y, x0], [d1 + ov, Y, x0]], [[d0 - ov, Y, x1], [d1 + ov, Y, x1]]] : [])] as [P3, P3][]) beam('paint', [B1[0], Y - .06, B1[2]], [B2[0], Y - .06, B2[2]], .06, .14, shade(WHITE, .95)); if (q) pipe([[P[0], R + .04, P[2]], [Q[0], R + .04, Q[2]]], .1, shade(TC, .9), 7); return Y;
  };
  yield;
  b.sp.rigid(tf.a(22), () => { hut([15, 30.1], [29, 40.7], 2.75, { roof: 'hip', y: H, q: true, ov: .7, tile: rgb(0xb0694a) }); opening('E', 29, 19.4, H + 1, .9, 1.1, 'bars', .12, .5, .015); opening('E', 29, 26.4, H + 1, .9, 1.1, 'bars', .12, 0, .015); opening('N', 15, 32.6, H, 1.5, 2.15, 'door', .18, 0, .015); opening('N', 15, 37.4, H + 1, .9, 1.1, 'bars', .12, 0, .015); wf('E', 29, 'vsg', 22.6, H + 1.85, 1.5, .24, .03, { uv: V.red, lit: .6 }); add('paint', latheT([[.07, 0], [.13, .06], [.14, .24], [0, .38]], 10), 31.4, H + 1.95, 14.78, { col: [1, .86, .6], lit: 2.2 }); lamp(31.4, H + 2, 14.5, 14.5, 1); });
  yield;
  b.sp.rigid(tf.a(-54), () => { hut([-60.5, -47.6], [37.8, 43.5], 3.1, { roof: 'gable', q: true, tile: rgb(0x9a8270) }); wf('W', 43.5, 'plaster', -54, gnd(43.5, -54) - .1, 7.4, 2.7, .03, { col: shade(WHITE, 1.05) }); });
  yield;
  b.sp.rigid(tf.a(-40), () => { for (const [A, D, h] of [[[-32.2, -25.4], [36.3, 39.9], 2.7], [[-41.3, -34.6], [35.9, 38.4], 2.4]] as [[number, number], [number, number], number][]) hut(A, D, h, { roof: 'flat', col: rgb(0xdfe0dd) }); });
  yield;
  b.sp.rigid(tf.a(-78), () => { const Y = hut([-80.6, -76.4], [39.8, 45.6], 1.05, { roof: 'flat', col: rgb(0xd5cfc2) }); for (const [d, a, w, l] of [[39.65, -78.5, .14, 4.6], [45.75, -78.5, .14, 4.6], [42.7, -80.75, 6.2, .14], [42.7, -76.25, 6.2, .14]]) box('paint', d, Y + .02, a, w, .24, l, rgb(0x6e4a38)); });

  // ---- platforms: herringbone blocks, coping, red row; old faces towards the tracks
  yield;
  const holeOf = (p: Pl, d: number, w: number, a0: number, a1: number) => { const [x, z] = tf.ra([a0, a1]), [u, v] = tf.rd([d - w / 2, d + w / 2]); p.holes.push({ a0: x, a1: z, d0: u, d1: v }); };
  yield;
  const WELL: { p: Pl; d: number; w: number; f: [number, number][] }[] = []; if (P1) WELL.push({ p: P1, d: 23.75, w: 2.3, f: [[5.6, 11.6], [24.6, 18.6]] }); if (PA) WELL.push({ p: PA, d: 4.35, w: 2, f: [[4.4, 10.4], [25.5, 19.5]] }); if (PB) WELL.push({ p: PB, d: -8.2, w: 1.7, f: [[5.6, 11.6], [25.7, 19.7]] });
  yield;
  for (const { p, d, w, f } of WELL) for (const [x, z] of f) holeOf(p, d, w, Math.min(x, z), Math.max(x, z));
  yield;
  for (const p of [P1, PA, PB]) if (p) {
    const { L, R, lim } = edges(p), one = p === P1, y = H + .012, wl = WELL.find(x => x.p === p)!, cut = [lim[0] + .03, ...wl.f.flat().sort((x, z) => x - z), lim[1] - .03], g = 1 / 2.4;
    for (let i = 0; i + 1 < cut.length; i++) { const hole = i % 2 === 1, x = cut[i], z = cut[i + 1], hl = wl.d - wl.w / 2, hr = wl.d + wl.w / 2, E1 = (a: number) => Math.min(L(a) + 1.05, hole ? hl : 99), E2 = (a: number) => (one ? R(a) + .02 : Math.max(R(a) - 1.05, hole ? hr : -99));
      sw('gran', a => [[L(a) - .02, y, 0], [E1(a), y, (E1(a) - L(a)) * g]], x, z, { vs: g }); if (!one) sw('gran', a => [[E2(a), y, (R(a) - E2(a)) * g], [R(a) + .02, y, 0]], x, z, { vs: g });
      if (!hole) sw('vfl', a => [[E1(a), y, E1(a) * g], [E2(a), y, E2(a) * g]], x, z, { vs: g }); else { if (hl > L(x) + 1.06) sw('vfl', a => [[E1(a), y, E1(a) * g], [hl, y, hl * g]], x, z, { vs: g }); if (one || hr < R(x) - 1.06) sw('vfl', a => [[hr, y, hr * g], [E2(a), y, E2(a) * g]], x, z, { vs: g }); } }
    for (const [ed, dir, uv] of (one ? [[L, 'E', V.old]] : [[L, 'E', p === PB ? V.old : V.brick], [R, 'W', V.brick]]) as [(a: number) => number, Dr, UV][]) for (let a = lim[0]; a < lim[1] - .1;) { const l = Math.min(9.6, lim[1] - a), sg = dir === 'E' ? -1 : 1, P = (x: number, Y: number): P3 => T([ed(x) - sg * .105, Y, x]), n = dir === 'E' ? [a + l, a] : [a, a + l]; b.quad('vsg', P(n[0], -.95), P(n[1], -.95), P(n[1], H - .16), P(n[0], H - .16), { uv: [uv[0], uv[1], uv[0] + (uv[2] - uv[0]) * l / 9.6, uv[3]] }); a += l; }
    if (one) p.openL = p.openR = false;
  }
  // outer edge of platform 1 beyond the paved forecourt: kerb down to the sandy ground
  // ---- subway: two flights to each platform, concrete parapet with stout posts and a grey railing
  yield;
  for (const { p, d, w, f } of WELL) for (const [top, end] of f) {
    const g = Math.sign(end - top) as 1 | -1, y0 = -3.4, foot = top + g * (H - y0) * 1.75, land = foot + g * 1.2, l = d - w / 2, rr = d + w / 2, lo = Math.min(top, land), hi = Math.max(top, land), CW = rgb(0xb4b2aa); stairs(b, tf.d(d), tf.a(foot), (-g * s) as 1 | -1, y0, H, w - .06, { under: false, col: rgb(0x9c9a94) }); lamp(d, -1.3, lo, hi, 1.6);
    for (const [x, dir, k] of [[l, 'W', 1], [rr, 'E', -1]] as [number, Dr, number][]) { face('conc', x + k * .001, (y0 + H) / 2, (lo + hi) / 2, hi - lo, H - y0, dir, { col: CW, uv: [0, 0, (hi - lo) * .25, 1] }); }
    face('conc', d, (y0 - 1) / 2 - .3, land, w, 2.6, g > 0 ? 'N' : 'S', { col: CW, uv: [0, 0, .6, .7] }); face('conc', d, -.12, end, w, 1.6, g > 0 ? 'N' : 'S', { col: shade(CW, .95), uv: [0, 0, .6, .4] }); poly('conc', [[l, -.92, end], [rr, -.92, end], [rr, -.92, land], [l, -.92, land]], q2 => [q2[0] * .25, q2[2] * .25], [0, -1, 0], CW); poly('conc', [[l, y0, foot], [rr, y0, foot], [rr, y0, land], [l, y0, land]], q2 => [q2[0] * .25, q2[2] * .25], [0, 1, 0], rgb(0x8d8b85)); rbox('paint', d, -.38, end - g * .05, .5, .2, .08, [1, .97, .88], .02, 3);
    // parapet on three sides
    const A0 = Math.min(top, end), A1 = Math.max(top, end), kerb = (x: number, a: number, wd: number, ln: number) => { rbox('conc', x, H - .02, a, wd, .5, ln, CONC, .02); }; for (const x of [l - .1, rr + .1]) { kerb(x, (A0 + A1) / 2, .2, A1 - A0); for (let i = 0; i <= 3; i++) rbox('conc', x, H - .02, A0 + (A1 - A0) * i / 3, .26, 1.08, .26, shade(CONC, 1.08), .03); const y = H; for (const Y of [.62, 1]) beam('paint', [x, y + Y, A0], [x, y + Y, A1], .05, .05, GREY); if (q) for (let a = A0 + .25; a < A1 - .1; a += F ? .16 : .4) beam('paint', [x, y + .48, a], [x, y + 1, a], .022, .022, GREY); }
    kerb(d, end + g * .1, w + .4, .2); for (const Y of [.62, 1]) beam('paint', [l - .1, H + Y, end + g * .1], [rr + .1, H + Y, end + g * .1], .05, .05, GREY); if (q) for (let x = l + .1; x < rr; x += F ? .16 : .4) beam('paint', [x, H + .48, end + g * .1], [x, H + 1, end + g * .1], .022, .022, GREY);
    // white board with the name above the far end
    if (p === P1) { for (const x of [l, rr]) pipe([[x, H + 1, end + g * .1], [x, H + 2.42, end + g * .1]], .035, POST); rbox('paint', d, H + 2, end + g * .1, 2.7, .42, .06, rgb(0xf0f0ec), .01); face('vsg', d, H + 2.21, end + g * .1 - g * .032, 2.6, .38, g > 0 ? 'N' : 'S', { uv: V.white, lit: .8 }); face('vsg', d, H + 2.21, end + g * .1 + g * .032, 2.6, .38, g > 0 ? 'S' : 'N', { uv: V.white, lit: .8 }); }
    busy(p, A0 - 1.6, A1 + .4, l - .3, rr + .3);
  }

  // ---- slim canopies of the islands: pairs of grey posts, cross beams, corrugated sheet with a shallow ridge
  yield;
  for (const p of [PA, PB]) if (p) {
    const { L, R } = edges(p), a0 = -41, a1 = p === PA ? 58 : 52, half = (a: number) => (R(a) - L(a)) / 2 - (p === PA ? .32 : .22), M = (a: number) => (L(a) + R(a)) / 2, yE = H + 2.95, yR = H + 3.18, DK = rgb(0x5c666b);
    sw('corr', a => [[M(a) - half(a), yE + .1, 0], [M(a), yR + .1, 1.6], [M(a) + half(a), yE + .1, 3.2]], a0, a1, { col: DK, vs: 1.6, wall: false }); sw('corr', a => [[M(a) + half(a), yE, 0], [M(a), yR, 1.6], [M(a) - half(a), yE, 3.2]], a0, a1, { col: rgb(0x8c9498), vs: 1.6 });
    for (const g of [-1, 1]) { sw('paint', a => { const x = M(a) + g * half(a), P: Prof = [[x + g * .03, yE - .07], [x + g * .03, yE + .17], [x - g * .03, yE + .17], [x - g * .03, yE - .07], [x + g * .03, yE - .07]]; return g > 0 ? P.reverse() : P; }, a0, a1, { col: rgb(0x4d565b) }); for (const t of [.42, .8]) if (q) beam('paint', [M(a0) + g * half(a0) * t, yR - .13 - (yR - yE) * t, a0 + .05], [M(a1) + g * half(a1) * t, yR - .13 - (yR - yE) * t, a1 - .05], .07, .13, GREY); }
    for (const a of [a0, a1]) { const z = a === a0 ? 1 : -1; for (const g of [-1, 1]) beam('paint', [M(a) + g * half(a), yE + .02, a + z * .02], [M(a), yR + .02, a + z * .02], .05, .2, rgb(0x4d565b)); }
    const n = 9, bay = (a1 - a0 - 6) / n, wl = WELL.find(x => x.p === p)!, sp2 = p === PA ? 1.25 : 1.02; for (let i = 0; i <= n; i++) { const a = a0 + 3 + bay * i, m = M(a); beam('paint', [m - half(a) + .1, yE - .12, a], [m + half(a) - .1, yE - .12, a], .1, .18, GREY); for (const g of [-1, 1]) { const x = m + g * sp2; rbox('paint', x, H, a, .14, yE - H - .1, .14, GREY, .015); rbox('paint', x, H, a, .3, .02, .3, GREY); busy(p, a - .12, a + .12, x - .12, x + .12); }
      if (i < n) { const c = a + bay / 2, inW = wl.f.some(([x, z]) => c > Math.min(x, z) - 1.4 && c < Math.max(x, z) + 1.4), yy = yE - .62, hs = [-1, 1].map(g => m + g * .9); for (const x of hs) beam('paint', [x, yy + .1, c], [x, yR - .1, c], .03, .03, POST); if (i % 2 || inW) { rbox('paint', m, yy - .14, c, 2.3, .36, .1, i % 4 === 1 ? RED : rgb(0xf0f0ec), .01); for (const k of ['N', 'S'] as Dr[]) face('vsg', m, yy + .04, c + (k === 'N' ? -.053 : .053), 2.2, .32, k, { uv: i % 4 === 1 ? V.red : V.white, lit: .9 }); } if (F || i % 3 === 0) for (const k of [-1, 1]) rbox('paint', m + k * half(a) * .55, yR - .2 - (yR - yE) * .55, c, .13, .06, 1.25, [1, .97, .9], .01, 1.6); lamp(m, yE - .1, c - 2, c + 2, 1.5); } }
    const [x, z] = tf.ra([a0, a1]); e.covers.push({ p, a0: x, a1: z, y: yE - .1 });
    // name boards on posts beyond the canopy
    for (const a of [-92, -62, 84, 108]) if (a > edges(p).lim[0] + 6 && a < edges(p).lim[1] - 6) { const m = M(a); for (const g of [-1.05, 1.05]) pipe([[m, H, a + g], [m, H + 2.6, a + g]], .035, POST); rbox('paint', m, H + 2.1, a, .07, .44, 2.5, RED, .01); for (const k of ['E', 'W'] as Dr[]) face('vsg', m + (k === 'E' ? -.037 : .037), H + 2.32, a, 2.4, .36, k, { uv: V.red, lit: .8 }); busy(p, a - 1.3, a + 1.3, m - .2, m + .2); }
  }
  // number of the platform on a red diamond, and a little board below it
  yield;
  const diamond = (p: Pl, d: number, a: number, i: number, hang?: number) => { const y = hang ?? H + 2.75, w = .27; if (!hang) pipe([[d, H, a], [d, y + .36, a]], .032, POST); for (const k of [-1, 1]) { const A = a + k * .04, u = V.num[i], P: P3[] = [[d, y - w * 1.42, A], [d + w * 1.42, y, A], [d, y + w * 1.42, A], [d - w * 1.42, y, A]], g = (k > 0 ? -1 : 1), Q = [P[0], P[g > 0 ? 1 : 3], P[2], P[g > 0 ? 3 : 1]].map(T) as [P3, P3, P3, P3]; b.quad('vsg', Q[0], Q[1], Q[2], Q[3], { uv: u, lit: 1 }); } if (!hang) { rbox('paint', d + .45, H + 2.1, a, .85, .2, .05, rgb(0x59655c), .01); busy(p, a - .1, a + .1, d - .1, d + .1); } };
  yield;
  if (P1) for (const a of [-32, 34, -84]) diamond(P1, 22.75, a, 0); if (PA) for (const a of [-52, 70]) diamond(PA, 4.35, a, 1); if (PB) for (const a of [-52, 70]) diamond(PB, -8.3, a, 2);

  // ---- lamps: white cones opening upwards on slim grey posts
  yield;
  const cone = (d: number, a: number, h = 5.2, y = H, p?: Pl) => { pipe([[d, y - .1, a], [d, y + h, a]], .05, GREY); if (F) add('paint', latheT([[.13, 0], [.13, .3], [.06, .42]], 12), d, y, a, { col: GREY }); add('paint', latheT([[.05, 0], [.09, .05], [.23, .42], [.235, .45]], F ? 18 : 8), d, y + h, a, { col: [.96, .9, .76], lit: 2.6 }); add('paint', latheT([[.25, 0], [.25, .035], [0, .11]], F ? 18 : 8), d, y + h + .45, a, { col: rgb(0x9aa0a0) }); lamp(d, y + h + .1, a, a, 3.2); if (p) busy(p, a - .2, a + .2, d - .2, d + .2); };
  yield;
  if (P1) for (const a of [-112, -88, -64, -42, 38, 60, 84, 108]) cone(26.6, a, 5.2, H, P1); if (PA) for (const a of [-112, -90, -68, 70, 92, 114]) cone(4.35, a, 5.2, H, PA); if (PB) for (const a of [-112, -90, -68, -47, 64, 86, 108, 130, 150]) if (a < edges(PB).lim[1] - 3) cone(-8.3, a, 5.2, H, PB); for (const [d, a] of [[45.6, -64], [47, -30], [46, 6]]) cone(d, a, 4.4, gnd(d, a));
  yield;
  if (P1) for (const [a, d, cam] of [[-6.4, 22.35, 0], [-8.9, 22.25, 1], [5, 22.35, 1], [5.6, 25.35, 2]]) { // steel posts, one with cameras on two arms
    const h = cam === 0 ? 6.3 : cam === 1 ? 4.1 : 4.6; pipe([[d, H, a], [d, H + h, a]], .075, POST, 14); rbox('paint', d, H, a, .34, .022, .34, POST); if (cam === 2) for (const g of [-1, 1]) { pipe([[d, H + h - .3, a], [d + g * .5, H + h - .25, a], [d + g * .72, H + h - .45, a]], .03, GREY); add('paint', latheT([[0, 0], [.1, .04], [.13, .13], [.1, .22]], 12), d + g * .72, H + h - .66, a, { col: rgb(0xd8dbd8) }); } if (cam === 1) rbox('paint', d - .16, H + h - .3, a, .26, .2, .24, IRON, .03); busy(P1, a - .2, a + .2, d - .2, d + .2); }
  yield;
  if (P1) busy(P1, -24, 2.5, 25.4, 28.3);

  // ---- open ground west and north of the platforms
  // sandy tracks and white gravel laid over the terrain, with ragged edges
  yield;
  const EAST: [number, number][] = [[-268, -37], [-240, -33.5], [-205, -27], [-172, -24.5], [-140, -28], [-105, -29.5], [-80, -29.5], [-55, -29], [-30, -29.5], [-8, -32.5], [4, -33.5], [12, -32.5], [20, -29.5], [30, -26], [43, -23.5], [60, -21.5], [90, -21], [120, -23.5], [155, -29], [190, -36], [222, -41.7]], track = (a: number) => { for (let i = 0; i + 1 < EAST.length; i++) if (a <= EAST[i + 1][0]) return EAST[i][1] + (EAST[i + 1][1] - EAST[i][1]) * (a - EAST[i][0]) / (EAST[i + 1][0] - EAST[i][0]); return -42; };
  yield;
  const ribbon = (P: [number, number][], w: number, kind: 0 | 1, col: RGB = [1, 1, 1], o = .06) => { // smoothed course, laid over the ground in short pieces
    const at = (i: number, t: number, k: 0 | 1) => { const p = (j: number) => P[Math.max(0, Math.min(P.length - 1, j))][k], [A, B, D, E] = [p(i - 1), p(i), p(i + 1), p(i + 2)]; return .5 * (2 * B + (D - A) * t + (2 * A - 5 * B + 4 * D - E) * t * t + (3 * B - A - 3 * D + E) * t * t * t); }, C: [number, number][] = []; for (let i = 0; i + 1 < P.length; i++) { const L = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]), n = Math.max(1, Math.round(L / (q ? 2.5 : 6))); for (let k = 0; k < n; k++) C.push([at(i, k / n, 0), at(i, k / n, 1)]); } C.push(P[P.length - 1]);
    const X = Math.max(2, Math.round(w / (q ? 2 : 4))), t: Tmpl = { p: [], n: [], uv: [], c: [], i: [] }, O = C[0]; let v = 0; C.forEach(([a, d], i) => { const [a0, d0] = C[Math.max(0, i - 1)], [a1, d1] = C[Math.min(C.length - 1, i + 1)], l = Math.hypot(a1 - a0, d1 - d0) || 1, na = -(d1 - d0) / l, nd = (a1 - a0) / l; if (i) v += Math.hypot(a - a0, d - d0); for (let k = 0; k <= X; k++) { const u = k / X, x = a + na * (u - .5) * w, z = d + nd * (u - .5) * w; t.p.push((z - O[1]) * s, gnd(z, x) + o, -(x - O[0]) * s); t.n.push(0, 1, 0); t.uv.push((kind + .004 + u * .992) / 2, v / 9); t.c.push(1, 1, 1); if (i && k) { const j = i * (X + 1) + k; t.i.push(j - X - 2, j - X - 1, j, j - X - 2, j, j - 1); } } }); add('vdt', t, O[1], 0, O[0], { col });
  };
  yield;
  ribbon(EAST, 4.6, 0); ribbon([[1, -33.4], [9, -37.5], [18, -50], [34, -78], [50.3, -110.3], [62.5, -137.1], [83.7, -160.8]], 3.6, 0); ribbon([[-13, -31.5], [-15, -26], [-20, -22], [-32, -19.6], [-60, -18.6]], 1.3, 0, [.95, .95, .92], .05);
  yield;
  ribbon([[-262, 32], [-235, 33], [-205, 35], [-175, 35.5], [-150, 36.5], [-128, 38], [-112, 41]], 15, 1); ribbon([[-104, 45.5], [-90, 45], [-76, 44], [-66, 40.5], [-60, 34.5]], 13, 1, [1, .95, .85], .05); ribbon([[-300, 29], [-262, 31.5], [-230, 36], [-191, 41.5], [-165, 44], [-140, 46.5], [-112, 50.5], [-90, 53], [-66, 51.5]], 5.4, 0, [1.0, 1, 1], .1);
  yield;
  for (const [i, j] of [[3, 4], [4, 5]]) { const t = (a: number) => { const T1 = [...e.tr(tf.a(a))].map(x => (s > 0 ? x : tf.d(0) - x)).sort((x, y) => x - y); return T1.length > 5 ? [T1[i] + 1.68, T1[j] - 1.68] : [0, 0]; }; for (let a = -185; a < 185; a += 5) { const [x, y] = t(a), [z, w] = t(a + 5); if (y - x > .3 && w - z > .3 && Math.abs(x - z) < 1 && Math.abs(y - w) < 1) poly('vdt', [[x, -.21, a], [x, -.21, a + 5], [w, -.21, a + 5], [y, -.21, a]].map(p => p as P3), p => [.62 + (p[0] - x) / 24, p[2] / 9], [0, 1, 0], [.5, .46, .43]); } }
  yield;
  const G0 = (d: number, a: number) => gnd(d, a) - .06, tree = (k: Kind, d: number, a: number, sc: number, col: RGB, v = 1, wide = 1) => { const t = PLANT[k].trunk, y = G0(d, a); add('leaf', plant(k, Math.abs(d) > 70 ? Math.min(q, 1) : q, v), d, y, a, { sc: [sc * wide, sc, sc * wide], ry: a * 1.7 + d, col }); if (t) { b.add('paint', latheT([[t[0] * 1.5, -.3], [t[0] * 1.1, .25], [t[0], t[1] * .4], [t[0] * .35, t[1]]], F ? 9 : 5), tf.d(d), y, tf.a(a), { sc, col: rgb(0x5a4a3a) }); } };
  yield;
  const DGREEN: RGB = [.24, .36, .19], CEDAR: RGB = [.5, .62, .38], PINE: RGB = [.3, .43, .22], LEAF: RGB = [.56, .68, .26], POP: RGB = [.6, .68, .32];
  yield;
  for (const [d, a, z] of [[30.1, -24.4, 1.16], [31.8, -24.3, 1.26], [30.6, -26.8, 1.1], [33, -26.4, 1.22]]) tree('cypress', d, a, z, DGREEN, Math.round(z * 10) % 3, 1.15);
  yield;
  for (const [d, a, z] of [[46.4, -26.5, 1.3], [45.8, -31.6, 1.42], [46.6, -36.4, 1.34], [47.4, -20.5, 1.2]]) tree('poplar', d, a, z, POP, Math.round(a) & 3, 1.25);
  yield;
  tree('cedar', 38.2, -69, 1.24, CEDAR, 1); tree('cedar', 34.5, 40.5, .8, CEDAR, 2);
  yield;
  for (const [d, a, z] of [[35.5, 35.5, 1.02], [41.5, 34.5, 1.12], [37.6, 43.5, 1.05], [43.6, 45, .95], [37, 53, 1], [42, 60, .9], [44.5, 24.5, 1]]) tree('pine', d, a, z, PINE, Math.round(d) & 3, 1.05);
  yield;
  for (const [d, a, z, w] of [[46.6, -51, .95, 1], [47.4, -58.4, 1, 1.05], [33.2, -37.5, .62, 1], [33, -44.5, .7, 1.2], [33.4, -52, .8, 1], [34.4, -58, .7, 1.1], [46.6, -81.6, .6, 1.05], [57.5, -72, .8, 1], [50.5, -132, .7, 1], [52, -146, .75, 1.1], [51.5, -178, .7, 1.1], [36, -104, .7, 1], [47, 52, .9, 1], [47, 70, .85, 1], [46, 88, .9, 1], [44, 106, .8, 1]]) tree('broad', d, a, z, a < -40 && a > -50 ? [.85, .76, .22] : LEAF, Math.round(a) & 3, w);
  // country to the east: broom beside the track, a yellow tree at the fork, holm oaks beyond
  yield;
  const BR: RGB = [.62, .68, .5], DRY: RGB = [.86, .68, .45]; for (const [d, a, z] of [[-28.4, 9, 1.1], [-27.2, 11.6, 1.3], [-25.6, 15, 1.1], [-24, 19.5, 1.2], [-20.2, -9, .8], [-21.6, -16, .9], [-20.5, -24, .75], [-44, -10, .9], [-46, -3.2, .8], [-24, 31, 1.1], [-20, -61, .7], [-31, 31, 1.2], [-19.6, 46, .9], [-19, 64, 1]]) for (const o of [0, .9]) add('leaf', plant('broom', q, Math.round(z * 10) % 3), d - o, G0(d, a), a + o * .7, { sc: z * (1 - o * .3), ry: a + o, col: BR });
  yield;
  tree('oak', -57, 37, 1.05, [1, .8, .14], 1); tree('broad', -58, 57, .75, [.6, .66, .3], 2); for (const [d, a, z] of [[-49, 60, 1.1], [-52, 66, 1], [-46, 73, .9], [-74, 80, 1.2], [-88, 60, 1.3], [-96, 24, 1.2], [-104, -20, 1.4], [-84, -48, 1.2], [-118, -74, 1.4], [-62, -112, 1.1], [-72, -140, 1.3], [-98, 104, 1.3], [-60, 118, 1.1], [-41, 96, .8]]) tree('oak', d, a, z, [.38, .47, .24], Math.round(a) & 3);
  yield;
  const tuft = F ? 1300 : q ? 260 : 0; for (let i = 0; i < tuft; i++) { const near = i < tuft * .6, a = near ? -28 + r() * 62 : -118 + r() * (i & 1 ? 45 : 200), d = -17.4 - (near ? r() * 32 : r() * 22), tr = track(a); if (Math.abs(d - tr) < 2.3 || a > 5 && a < 24 && d < -34) continue; const z = .5 + r() * .62; add('leaf', plant('grass', 2, i % 4), d, G0(d, a), a, { sc: [z * 1.7, z, z * 1.7], ry: r() * 6, col: shade(i % 5 ? DRY : [.68, .72, .4], .8 + r() * .3) }); }
  yield;
  { const y = gnd(-41.8, 24); rbox('paint', -41.8, y - .2, 24, .07, 1.5, .07, WOOD); rbox('paint', -41.8, y + 1.1, 24, .42, .34, .04, rgb(0x2a4a78), .01); }
  // wall and ribbed panels between the store and the street
  yield;
  { const Pn: [number, number][] = [[-69.5, 49.2], [-68.4, 46.5], [-67.3, 43.8], [-66.2, 41.1]]; Pn.forEach(([a, d], i) => { const y = gnd(d, a) - .3; rbox('conc', d, y, a, .18, 2.15, .2, shade(CONC, .95), .02); const n = Pn[i + 1]; if (!n) return; const z = gnd(n[1], n[0]) - .3, u0 = V.graf[0] + (V.graf[2] - V.graf[0]) * i / 3, u1 = V.graf[0] + (V.graf[2] - V.graf[0]) * (i + 1) / 3; for (const k of [0, 1]) { const o = k ? .04 : -.04, A = T([d + o, y, a]), B = T([n[1] + o, z, n[0]]), Q = (v: P3): P3 => [v[0], v[1] + 2, v[2]]; if (k) b.quad('vsg', A, B, Q(B), Q(A), { uv: [u0, V.graf[1], u1, V.graf[3]] }); else b.quad('vsg', B, A, Q(A), Q(B), { uv: [u0, V.graf[1], u1, V.graf[3]] }); } beam('conc', [d, y + 2, a], [n[1], z + 2, n[0]], .12, .06, CONC); });
    for (let i = 0; i < 4; i++) { const a = -65.8 + i * .45, d = 40.4 - i * 1.08; rbox('stone', d, gnd(d, a) - .4, a, 1.12, 1.15, .3, GRAN, .05); } { const P: [number, number][] = [[-64.2, 37], [-62.6, 40.2], [-61, 43.4]], y = (k: number) => gnd(P[k][1], P[k][0]) + .02; for (const k of [0, 1]) railing([P[k][1], y(k), P[k][0]], [P[k + 1][1], y(k + 1), P[k + 1][0]], 1.1); } }
  yield;
  for (let i = 0, n = F ? 70 : q ? 30 : 12; i < n; i++) { const a = -104 - i * 226 / n - r() * 3, lo = a > -190 ? 48.6 + Math.max(0, a + 165) * .115 : 48.6 - Math.max(0, -250 - a) * .02, tall = i % 3 === 1, d = lo + (tall ? .6 + r() * .8 : r() * 1.8); tree(tall ? 'broad' : 'bush', d, a, tall ? .75 + r() * .35 : 1.4 + r() * .9, [[.4, .5, .25], [.5, .58, .28], [.72, .64, .34], [.34, .44, .24]][i & 3] as RGB, i & 3, 1.25); } // overgrown slope between the street and the shopping centre
  // telecommunications mast behind the store
  yield;
  { const d = 42, a = -45, y = gnd(d, a), TH = 31, wd = (t: number) => .95 - .62 * t, MC = rgb(0x5f7486), n = q ? 30 : 12; for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) beam('paint', [d + x * wd(0), y - .3, a + z * wd(0)], [d + x * wd(1), y + TH, a + z * wd(1)], .1, .1, MC); for (let i = 0; i < n; i++) { const t = i / n, u = (i + 1) / n, w = wd(t), v = wd(u), g = i % 2 ? 1 : -1; for (const k of [-1, 1]) { beam('paint', [d - g * w, y + TH * t, a + k * w], [d + g * v, y + TH * u, a + k * v], .045, .045, MC); beam('paint', [d + k * w, y + TH * t, a - g * w], [d + k * v, y + TH * u, a + g * v], .045, .045, MC); if (q) { beam('paint', [d - w, y + TH * t, a + k * w], [d + w, y + TH * t, a + k * w], .04, .04, MC); beam('paint', [d + k * w, y + TH * t, a - w], [d + k * w, y + TH * t, a + w], .04, .04, MC); } } }
    rbox('conc', d, y - .5, a, 3, .62, 3, CONC, .04); pipe([[d, y + TH, a], [d, y + TH + 4.2, a]], .035, MC); for (const [k, g] of [[.68, -1], [.94, -1], [.96, 1]]) { const w = wd(k), z = a + g * (w + 1); for (const o of [0, .5]) beam('paint', [d, y + TH * k + o, a + g * w], [d, y + TH * k + o, z], .04, .04, MC); pipe([[d, y + TH * k - .3, z], [d, y + TH * k + 3.4, z]], .03, rgb(0xb8c0c4)); } rbox('paint', d, y + TH + 4.2, a, .12, .14, .12, RED, .03, 2.5); }
  // tall white tower of the fire training ground, far behind the house
  yield;
  { const d = 150, a = 30, y = gnd(d, a), C0 = rgb(0xcfcdc4); for (const [x, z] of [[-3, -3], [3, -3], [3, 3], [-3, 3]]) box('conc', d + x, y - 1, a + z, .8, 30, .8, C0); for (let i = 1; i < 8; i++) box('conc', d, y + i * 3.7, a, 6.6, .5, 6.6, shade(C0, .92)); box('conc', d, y + 24, a, 6.8, 5, 6.8, C0); add('conc', latheT([[1.1, 0], [.8, 15], [.5, 21]], 10), d, y + 29, a, { col: rgb(0xe2e0d8) }); }

  // ---- north yard: signals, lattice poles, a double lamp, the sign of the depot
  yield;
  const signal = (d: number, a: number, h: number, dir: Dr, low = true) => { const y = Math.max(gnd(d, a), -1.2), g = dir === 'N' ? -1 : 1; for (let i = 0; i < 5; i++) box('paint', d, y + h * i / 5, a, .11, h / 5, .11, i % 2 ? rgb(0xe6e6e0) : RED); rbox('conc', d, y - .4, a, .5, .55, .5, CONC, .03); const head = (Y: number, n: number, on2: number) => { rbox('paint', d, Y, a + g * .14, .34, n * .27 + .12, .12, rgb(0x15181a), .05); for (let i = 0; i < n; i++) { const Z = Y + .19 + i * .27, C1: RGB[] = [[1, .12, .08], [.15, .95, .4], [1, .7, .1]]; add('paint', latheT([[.1, 0], [.1, .16]], 10), d, Z - .02, a + g * .2, { sc: [1, .01, 1], col: IRON }); face('paint', d, Z, a + g * .203, .13, .13, dir, { col: i === on2 ? C1[i % 3] : [.08, .07, .07], lit: i === on2 ? 3 : 0 }); if (q) box('paint', d, Z + .09, a + g * .28, .2, .02, .18, IRON); } }; head(y + h - .1, 4, 0); if (low) { rbox('paint', d, y + h * .46, a + g * .14, .42, .42, .2, rgb(0x15181a), .05); face('paint', d, y + h * .46 + .21, a + g * .245, .12, .12, dir, { col: [.9, .9, .95], lit: 1.5 }); } };
  yield;
  for (const [d, a, h] of [[23.6, -167, 5.2], [27.6, -183, 4.6], [11.6, -178, 4.2], [-15, -186, 4.4], [21.5, -205, 4.8], [6.2, -212, 4], [23.2, 136, 4.4], [-15, 172, 4.4]]) if (Math.min(...e.tr(tf.a(a)).map(t => Math.abs(t - tf.d(d)))) > 1.95) signal(d, a, h, a < 0 ? 'S' : 'N');
  yield;
  const ladder = (d: number, a: number, h: number, cross = true) => { const y = gnd(d, a) - .3, c = rgb(0x8a8478), w = (t: number) => .36 - .2 * t; for (const g of [-1, 1]) beam('paint', [d + g * w(0), y, a], [d + g * w(1), y + h, a], .09, .16, c); for (let i = 1, n = Math.round(h / .75); i < n; i++) { const t = i / n; beam('paint', [d - w(t), y + h * t, a], [d + w(t), y + h * t, a], .12, .1, c); } if (cross) { beam('paint', [d - 1.7, y + h, a], [d + 1.7, y + h, a], .12, .14, c); for (const g of [-1.55, 0, 1.55]) add('paint', latheT([[.03, 0], [.09, .05], [.05, .12], [.09, .17], [.03, .26]], 8), d + g, y + h + .08, a, { col: rgb(0x4a5a58) }); } };
  yield;
  const LP: [number, number, number][] = [[46.5, -166, 11.5], [43, -212, 11.5], [50.5, -118, 11.5]]; for (const [d, a, h] of LP) ladder(d, a, h); if (q) for (let i = 0; i < 2; i++) { const A = LP[[2, 0][i]], B = LP[[0, 1][i]]; for (const g of [-1.55, 0, 1.55]) { const P: P3[] = Array.from({ length: 9 }, (_, k) => { const t = k / 8, yy = (gnd(A[0], A[1]) + A[2]) * (1 - t) + (gnd(B[0], B[1]) + B[2]) * t; return [A[0] + (B[0] - A[0]) * t + g, yy + .1 - 4 * t * (1 - t) * .9, A[1] + (B[1] - A[1]) * t]; }); for (let k = 0; k < 8; k++) beam('paint', P[k], P[k + 1], .02, .02, IRON); } }
  yield;
  for (const [d, a] of [[24.6, -175.5], [30.5, -236]]) { const y = gnd(d, a), h = 9.2; pipe([[d, y - .2, a], [d, y + h, a]], .08, rgb(0xa2a8aa)); for (const g of [-1, 1]) { pipe([[d, y + h - .3, a], [d + g * 1.5, y + h, a]], .035, rgb(0xa2a8aa)); rbox('paint', d + g * 1.7, y + h - .04, a, .6, .12, .26, rgb(0xd0d2ce), .04); box('paint', d + g * 1.7, y + h - .055, a, .46, .015, .2, [1, .95, .82], { lit: 3 }); } lamp(d, y + h, a, a, 2.4); }
  yield;
  { const d = 50, a = -258, y = gnd(d, a); for (const g of [-2.2, 2.2]) pipe([[d + g, y - .2, a], [d + g, y + 5, a]], .08, POST); rbox('paint', d, y + 3.7, a, 5.4, 1.65, .14, rgb(0xf2f2ee), .02); for (const k of ['N', 'S'] as Dr[]) face('vsg', d, y + 4.52, a + (k === 'N' ? -.075 : .075), 5.2, 1.5, k, { uv: V.renfe, lit: .8 }); }
  yield;
  for (const [d, a] of [[26, -160], [25.5, -163.2], [25.8, -182]]) rbox('paint', d, gnd(d, a) - .1, a, .55, 1.25, .8, rgb(0xb4b8b2), .03);
  yield;
  setFine(b, true);
}
/** Housing of the clock: a short drum with its axis along the platform. */
const drums = new Map<number, Tmpl>();
function drum(n: number): Tmpl { let t = drums.get(n); if (t) return t; const l = latheT([[0, 0], [.25, 0], [.275, .025], [.275, .15]], n), p: number[] = [], N: number[] = []; for (let i = 0; i < l.p.length; i += 3) { p.push(l.p[i], -(l.p[i + 2]), l.p[i + 1] - .15); N.push(l.n[i], -l.n[i + 2], l.n[i + 1]); } drums.set(n, (t = { ...l, p, n: N })); return t; }
/** Round picture facing along the track. */
function disc(b: Env['b'], m: string, d: number, y: number, a: number, R: number, ahead: boolean, uv: UV, lit: number) { const n = 28, t: Tmpl = { p: [0, 0, 0], n: [0, 0, ahead ? -1 : 1], uv: [(uv[0] + uv[2]) / 2, 1 - (uv[1] + uv[3]) / 2], c: [1, 1, 1], i: [] }; for (let i = 0; i <= n; i++) { const A = i / n * 6.28318, c = Math.cos(A), S = Math.sin(A); t.p.push((ahead ? -c : c) * R, S * R, 0); t.n.push(0, 0, ahead ? -1 : 1); t.uv.push((uv[0] + uv[2]) / 2 + c * (uv[2] - uv[0]) * .47, 1 - (uv[1] + uv[3]) / 2 + S * (uv[3] - uv[1]) * .47); t.c.push(1, 1, 1); if (i) t.i.push(0, i, i + 1); } b.add(m, t, d, y, a, { lit }); }
