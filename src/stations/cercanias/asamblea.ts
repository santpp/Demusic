import * as THREE from 'three';
import { type Opt, type P3, type Prof, type RGB, latheT, rgb, rng } from './geo';
import { hall, lightLine } from './arch';
import { C, ad, lift, stairs } from './kit';
import { U } from './signs';
import { type Uniforms, bake, canvasTex } from './tex';
import { face } from '../../world/screens';
import type { Env } from './furnish';
import { escalator } from './nuevosministerios';
import { rodT, west } from './west';

/* Asamblea de Madrid-Entrevías: two side platforms in a covered box, open at mid length up to a lattice shell roof that stands over the square.
 * After photographs: shell, hall, pavilion, fountain, ribbed ceiling, light lines, white walls with a red band, well with ring gallery and stairs.
 * The oval footprint of the hall and the streets come from the map; the length of the well, the escalators and the lifts are estimates. */
const WHITE = rgb(0xe9e9e4), RED = rgb(0xc41e2a), SOOT = rgb(0x5d5a54), RAW = rgb(0xc3beb3), INK = rgb(0x2a2d30), CREAM = rgb(0xd9ceb4), GREY = rgb(0x85878c), GREEN = rgb(0xa9c9bd), STEEL = rgb(0xb9bfc1), BRICK = rgb(0xffffff);
const L0 = -11.72, R0 = 5.72, MID = -3, END = 112, P0 = .68, TOP = 6.9, FL = 7.56, STREET = 7.5;
/** Half length and sides of the open well; the recess behind it is wider than the platforms. */
const W = 17, WL = -11.9, WR = 5.9, REC = 20.5, XL = -15.4, XR = 9.4, WALL = 14;

/** Bar of rectangular section that follows the curve of the track. */
export function bar(w: ReturnType<typeof west>, m: string, [x0, x1]: [number, number], [y0, y1]: [number, number], a: [number, number], col: RGB, vs = 1) { w.sw(m, () => [[x0, y0], [x0, y1], [x1, y1], [x1, y0], [x0, y0]], a[0], a[1], { col, vs }); }

type G = CanvasRenderingContext2D;
const grain = (g: G, w: number, h: number, n: number, seed: number, a: number) => { const r = rng(seed); for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${r() < .5 ? '20,20,18' : '250,248,240'},${a * r()})`; const k = 1 + r() * 2; g.fillRect(r() * w, r() * h, k, k); } };
/** Polished pale slabs of 1.2 m, 2.4 m square. */
const floorTex = () => canvasTex(512, 512, g => { const r = rng(4); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const v = 222 + r() * 14 | 0; g.fillStyle = `rgb(${v},${v - 1},${v - 7})`; g.fillRect(i * 256, j * 256, 256, 256); g.fillStyle = 'rgba(80,76,68,.4)'; g.fillRect(i * 256, j * 256, 256, 2); g.fillRect(i * 256, j * 256, 2, 256); } grain(g, 512, 512, 14000, 5, .1); });
/** Platform edge, 1.25 m across from the track and 2.4 m along: coping, tactile strip, dark strip, yellow line. */
const edgeTex = () => canvasTex(512, 1024, g => { const X = (m: number) => m / 1.25 * 512; g.fillStyle = '#a9a59b'; g.fillRect(0, 0, 512, 1024); g.fillStyle = '#8d8b85'; g.fillRect(X(.3), 0, X(.4), 1024); for (let y = 0; y < 48; y++) for (let x = 0; x < 8; x++) { g.fillStyle = '#b6b3aa'; g.beginPath(); g.arc(X(.33) + x * X(.05), 10 + y * 21.33, 6.5, 0, 7); g.fill(); g.fillStyle = 'rgba(40,38,34,.35)'; g.fillRect(X(.33) + x * X(.05) - 5, 16 + y * 21.33, 10, 2); } g.fillStyle = '#34363a'; g.fillRect(X(.72), 0, X(.42), 1024); g.fillStyle = '#c9b13f'; g.fillRect(X(1.15), 0, X(.1), 1024); g.fillStyle = 'rgba(40,38,34,.5)'; for (let k = 0; k < 2; k++) g.fillRect(0, k * 512, X(.7), 3); grain(g, 512, 1024, 16000, 6, .16); });
/** Glossy white panels, 1.2 m wide and 2.4 m high. */
const glossTex = () => canvasTex(256, 512, g => { const q = g.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, '#fbfbf8'); q.addColorStop(1, '#eeeeea'); g.fillStyle = q; g.fillRect(0, 0, 256, 512); g.fillStyle = 'rgba(70,72,74,.55)'; g.fillRect(0, 0, 2, 512); g.fillRect(0, 0, 256, 2); g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(2, 0, 2, 512); });
/** Broken stone, 2 m square. */
const ballast = () => canvasTex(512, 512, g => { const r = rng(31); g.fillStyle = '#2d2823'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 3800; i++) { const x = r() * 512, y = r() * 512, q = 5 + r() * 7, v = 70 + r() * 90 | 0, t = r() * 6; g.fillStyle = `rgb(${v},${v * .9 | 0},${v * .78 | 0})`; for (const X of [x, x - 512]) for (const Y of [y, y - 512]) { g.beginPath(); for (let k = 0; k < 5; k++) g.lineTo(X + Math.cos(t + k * 1.26) * q * (.7 + (k * 3 % 4) * .12), Y + Math.sin(t + k * 1.26) * q * .75); g.fill(); } } });
/** Shell roof seen from either side: translucent sheets between cream purlins in both diagonals; one repeat is one bay. */
const sheetTex = () => canvasTex(512, 512, g => { const r = rng(8); g.fillStyle = '#f0f1ec'; g.fillRect(0, 0, 512, 512); g.save(); g.translate(256, 256); g.rotate(Math.PI / 4); const s = 512 / Math.SQRT2 / 2; for (let i = -3; i < 3; i++) for (let j = -3; j < 3; j++) { g.fillStyle = `rgba(150,156,160,${.04 + r() * .04})`; g.fillRect(i * s, j * s, s, s); } g.restore(); g.lineCap = 'butt'; for (const [c, l] of [['rgba(92,88,78,.8)', 15], ['#d8ceb6', 10]] as [string, number][]) { g.strokeStyle = c; g.lineWidth = l; for (let k = -512; k <= 1024; k += 256) { g.beginPath(); g.moveTo(k - 40, -40); g.lineTo(k + 552, 552); g.moveTo(k + 40, -40); g.lineTo(k - 552, 552); g.stroke(); } } });
/** Setts in courses with a paved band, 4 m square. */
const settTex = () => canvasTex(1024, 1024, g => { const r = rng(12); g.fillStyle = '#8b8372'; g.fillRect(0, 0, 1024, 1024); for (let j = 0; j < 40; j++) for (let i = -1; i < 40; i++) { const v = 172 + r() * 46 | 0; g.fillStyle = `rgb(${v},${v - 6},${v - 20})`; g.beginPath(); g.roundRect(i * 25.6 + (j % 2) * 12.8 + 1.5, j * 25.6 + 1.5, 22, 22, 5); g.fill(); } grain(g, 1024, 1024, 30000, 3, .18); }, { aniso: 16 });
/** Large pale paving, 4 m square. */
const slabTex = () => canvasTex(1024, 1024, g => { const r = rng(13); for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) { const v = 206 + r() * 22 | 0; g.fillStyle = `rgb(${v},${v - 5},${v - 15})`; g.fillRect(i * 256, j * 128, 256, 128); g.strokeStyle = 'rgba(90,82,66,.5)'; g.lineWidth = 3; g.strokeRect(i * 256, j * 128, 256, 128); } for (let i = 0; i < 30; i++) { const x = r() * 1024, y = r() * 1024, R = 40 + r() * 160, q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, 'rgba(96,86,68,.13)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - R, y - R, 2 * R, 2 * R); } grain(g, 1024, 1024, 20000, 3, .14); }, { aniso: 16 });
/** Orange brick flats: four bays of 3 m by four floors of 3 m; the second picture holds the lit windows. */
const flats = (glow: boolean) => canvasTex(1024, 1024, g => { const r = rng(21); g.fillStyle = glow ? '#000' : '#a86c4c'; g.fillRect(0, 0, 1024, 1024); if (!glow) { for (let j = 0; j < 160; j++) { g.fillStyle = `rgba(${r() < .5 ? '70,30,14' : '226,150,104'},${.05 + r() * .1})`; g.fillRect(0, j * 6.4, 1024, 6.4); g.fillStyle = 'rgba(226,196,168,.18)'; g.fillRect(0, j * 6.4, 1024, 1); } for (let j = 0; j < 4; j++) { g.fillStyle = 'rgba(96,44,22,.55)'; g.fillRect(0, j * 256, 1024, 8); } }
  const r2 = rng(5); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const wide = i % 2 === 0, w = wide ? 128 : 74, h = wide ? 116 : 96, x = i * 256 + 128 - w / 2, y = j * 256 + 60, a = r2(), b = r2(); if (glow) { if (a < .42) { g.fillStyle = `rgb(255,${190 + b * 40 | 0},${110 + b * 60 | 0})`; g.fillRect(x + 6, y + 6 + h * b * .4, w - 12, h - 12 - h * b * .4); } continue; } g.fillStyle = '#e8e4da'; g.fillRect(x - 6, y - 6, w + 12, h + 16); g.fillStyle = '#2c3a44'; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(190,210,224,.35)'; g.fillRect(x, y + h * .45, w, h * .2); g.fillStyle = '#d9d8d0'; g.fillRect(x, y, w, h * b * .7); g.fillStyle = '#eceae4'; g.fillRect(x + w / 2 - 3, y, 6, h); if (a > .72) { g.fillStyle = '#d6d8d6'; g.fillRect(x + w + 14, y + h - 40, 34, 26); g.fillStyle = 'rgba(60,64,66,.6)'; g.fillRect(x + w + 18, y + h - 36, 20, 18); } } }, { aniso: 8 });
/** Way-out plates: arrow to the left, arrow to the right; green emergency plate. */
const plates = () => canvasTex(1024, 256, g => { g.fillStyle = '#54585c'; g.fillRect(0, 0, 1024, 128); g.textBaseline = 'middle'; g.fillStyle = g.strokeStyle = '#fff'; g.lineWidth = 8; const arrow = (x: number, k: number) => { g.save(); g.translate(x, 64); g.rotate(k * Math.PI / 4); g.beginPath(); g.moveTo(0, 26); g.lineTo(0, -24); g.moveTo(-18, -6); g.lineTo(0, -26); g.lineTo(18, -6); g.stroke(); g.restore(); }; for (const x of [0, 512]) { g.font = `600 58px ${face()}`; g.textAlign = 'center'; g.fillText('Salida', x + 206, 66); g.lineWidth = 5; g.beginPath(); g.arc(x + 350, 64, 25, 0, 7); g.stroke(); g.beginPath(); g.arc(x + 350, 53, 6, 0, 7); g.fill(); g.fillRect(x + 340, 62, 20, 16); g.lineWidth = 8; } arrow(452, -1); arrow(572, 1);
  g.fillStyle = '#0b8a47'; g.fillRect(0, 128, 256, 128); g.fillStyle = '#fff'; g.fillRect(24, 180, 90, 22); g.beginPath(); g.moveTo(100, 154); g.lineTo(150, 191); g.lineTo(100, 228); g.fill(); g.fillRect(170, 152, 58, 80); g.fillStyle = '#0b8a47'; g.fillRect(180, 162, 38, 70); }, { repeat: false });
const P1: [number, number, number, number] = [0, 0, .5, .5], P2: [number, number, number, number] = [.5, 0, 1, .5], EM: [number, number, number, number] = [0, .5, .25, 1];

const materials = (day: number) => (u: Uniforms): Record<string, THREE.Material> => {
  const mk = (map: THREE.Texture, o: THREE.MeshStandardMaterialParameters = {}, x?: (s: THREE.WebGLProgramParametersWithUniforms) => void, key = '') => { const m = bake(new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: .8, ...o }), u, x, key); m.addEventListener('dispose', () => map.dispose()); return m; };
  /** Mirror of the lights on polished surfaces: grows at flat angles, broken by the lamps' rhythm. */
  const sheen = (k: number) => (s: THREE.WebGLProgramParametersWithUniforms) => { s.uniforms.uK = { value: k }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uK;').replace('#include <opaque_fragment>', '{float f=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);outgoingLight+=vec3(.96,.97,.95)*f*uK*(.35+.65*min(1.,abs(vLit)));}\n#include <opaque_fragment>'); };
  const glow = flats(true); const brick = mk(flats(false), {}, s => { s.uniforms.uGlow = { value: glow }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uGlow;').replace('#include <opaque_fragment>', 'outgoingLight+=texture2D(uGlow,vMapUv).rgb*uNight*.55;\n#include <opaque_fragment>'); }, 'asbrick'); brick.addEventListener('dispose', () => glow.dispose());
  const water = bake(new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, roughness: .3 }), u, s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vJ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvJ=uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vJ;uniform float uTime;float jh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}float jn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(jh(i),jh(i+vec2(1,0)),f.x),mix(jh(i+vec2(0,1)),jh(i+vec2(1,1)),f.x),f.y);}').replace('#include <opaque_fragment>', '{float x=abs(fract(vJ.x)-.5)*2.,y=vJ.y,n=jn(vec2(vJ.x*9.,y*7.-uTime*3.2))*.6+jn(vec2(vJ.x*23.,y*19.+uTime*4.6))*.4;y+=(n-.5)*.35;float w=mix(.22,.9,smoothstep(.0,.8,y))*sqrt(max(0.,1.-pow(max(y,0.),5.)));diffuseColor.a=smoothstep(.32,.62,n+.25*(1.-x))*smoothstep(w,w*.35,x)*.9;outgoingLight=mix(outgoingLight,vec3(.86,.92,.96)*(1.-.85*uNight),.6);}\n#include <opaque_fragment>'); }, 'asjet');
  return { gran: mk(floorTex(), { roughness: .22 }, sheen(.55), 'assheen'), edge: mk(edgeTex(), { roughness: .6 }), asg: mk(glossTex(), { roughness: .15 }, sheen(.4), 'assheen'), asb: mk(ballast(), { roughness: 1 }), asp: mk(sheetTex(), { side: THREE.DoubleSide, roughness: .6 }), asq: mk(settTex(), { roughness: .95 }), asl: mk(slabTex(), { roughness: .9 }), asv: brick, ass: mk(plates(), { roughness: .5 }), asw: water };
};
const domeT = latheT([[0, 0], [.3, .01], [.33, .05], [.26, .16], [.1, .24], [0, .25]], 18), poleT = latheT([[1.7, 0], [1.6, .04], [1, .05], [.75, 1]], 12), jetT = (() => { const t = { p: [] as number[], n: [] as number[], uv: [] as number[], c: [] as number[], i: [] as number[] }; for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3, x = Math.cos(a), z = Math.sin(a), o = t.p.length / 3; for (const [s, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { t.p.push(x * s, y, z * s); t.n.push(0, 1, 0); t.uv.push(k * 3 + (s + 1) / 2, y); t.c.push(1, 1, 1); } t.i.push(o, o + 1, o + 2, o, o + 2, o + 3); } return t; })();

export function* asamblea(e: Env): Generator<void, void> {
  const { b, q, tf } = e, w = west(e), low = q < 1, s = tf.s; b.ambient = .17; e.shell = tf.ra([-END, END]); const [A0, A1] = e.shell;
  yield;
  const hour = ((e.c.due?.(e.c.index) ?? 43200) / 3600) % 24, day = Math.min(1, Math.max(0, (hour - 6.6) / 1.2)) * Math.min(1, Math.max(0, (20.9 - hour) / 1.2)); // daylight in the well when the train calls
  yield;
  e.own = materials(day); const inside = (_a: number, y: number) => y < STREET - .02; b.indoor = false; b.inside = () => true;
  /** Quad turned so that it faces n (d, y, a). */
  yield;
  const F = (m: string, A: P3, B: P3, D: P3, E: P3, n: P3, o: Opt = {}) => { const u = [B[0] - A[0], B[1] - A[1], A[2] - B[2]], v = [E[0] - A[0], E[1] - A[1], A[2] - E[2]], N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (N[0] * n[0] + N[1] * n[1] - N[2] * n[2] >= 0) w.quad(m, A, B, D, E, o); else { const z = o.uv; w.quad(m, B, A, E, D, z ? { ...o, uv: [z[2], z[1], z[0], z[3]] } : o); } };
  yield;
  const flat = (m: string, d: [number, number], a: [number, number], y: number, col: RGB, k: number, up = 1, o: Opt = {}) => { const n = low ? 1 : Math.max(1, Math.round((a[1] - a[0]) / 5)), c = low ? 1 : Math.max(1, Math.round((d[1] - d[0]) / 4)); for (let i = 0; i < n; i++) for (let j = 0; j < c; j++) { const x0 = d[0] + (d[1] - d[0]) * j / c, x1 = d[0] + (d[1] - d[0]) * (j + 1) / c, z0 = a[0] + (a[1] - a[0]) * i / n, z1 = a[0] + (a[1] - a[0]) * (i + 1) / n; F(m, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, up, 0], { col, uv: [x0 * k, -z1 * k, x1 * k, -z0 * k], ...o }); } };
  yield;
  const block = (a: [number, number], d: [number, number]) => { const [a0, a1] = tf.ra(a), [d0, d1] = tf.rd(d); for (const p of e.plats) if (p.L(0) < d1 && p.R(0) > d0) p.busy.push({ a0, a1, d0, d1 }); };

  // ---- light: unbroken lines above both edges, daylight in the well
  yield;
  const LINES = [2.35, -8.3]; for (const d of LINES) { lightLine(b, () => tf.d(d), 4.32, A0, A1, .16, 2, null); bar(w, 'paint', [d - .1, d + .1], [4.325, 4.42], [-END, END], rgb(0xd8dad8)); for (let a = -110; a <= 110; a += low ? 12 : 4) if (Math.abs(a) > W + .5) w.box('paint', d, 4.42, a, .025, 1.9, .025, INK); }
  yield;
  { const [x, z] = tf.ra([-W, W]); b.addLamp({ d: tf.d(MID), y: 15, a0: x, a1: z, i: 1.2 + 9 * day }); for (const d of [7.7, -13.7]) b.addLamp({ d: tf.d(d), y: 5.9, a0: x, a1: z, i: 1.1 }); for (const d of [7.7, -13.7]) b.addLamp({ d: tf.d(d), y: 13.2, a0: x, a1: z, i: 1 }); }
  yield;
  const [l, r] = tf.rd([L0, R0]); hall(b, { a0: A0, a1: A1, wl: () => l, wr: () => r, bands: [], ceil: [[0, TOP], [1, TOP]], portal: [true, true], portalCol: rgb(0x6d6a64), ceilMat: '', ceilCol: SOOT, tracks: e.tr, openLeft: true, openRight: true });

  // ---- walls: glossy white panels, red band, dark concrete above; a wider recess on both sides of the well
  yield;
  for (const [d, n, x] of [[L0, 1, XL], [R0, -1, XR]] as [number, number, number][]) {
    const band = (m: string, D: number, y0: number, y1: number, col: RGB, a0: number, a1: number, k = .4) => { const N = Math.max(1, Math.round((y1 - y0) / 1.2)), P: Prof = Array.from({ length: N + 1 }, (_, i) => { const y = y1 + (y0 - y1) * i / N; return [D, y, (y - P0) * k]; }); w.sw(m, () => (n > 0 ? P : [...P].reverse()), a0, a1, { wall: true, col, vs: k * 2 }); };
    for (const [D, a0, a1] of [[d, -END, -REC], [x, -REC, REC], [d, REC, END]] as [number, number, number][]) { band('conc', D, -.5, P0, C.grey, a0, a1); band('paint', D, P0, .86, INK, a0, a1); band('asg', D, .86, 2.95, WHITE, a0, a1); band('paint', D, 2.95, 3.3, RED, a0, a1); band('conc', D, 3.3, TOP, rgb(0x86827a), a0, a1, .25); }
    for (const z of [-1, 1]) { const N: P3 = [0, 0, -z], Q = (m: string, y0: number, y1: number, col: RGB) => F(m, [d, y0, z * REC], [x, y0, z * REC], [x, y1, z * REC], [d, y1, z * REC], N, { col, uv: [0, 1 - y1 * .4, 3, 1 - y0 * .4] }); Q('asg', P0, 2.95, WHITE); Q('paint', 2.95, 3.3, RED); Q('conc', 3.3, TOP, rgb(0x86827a)); }
    const [f0, f1] = n > 0 ? [x, d + .05] : [d - .05, x]; flat('gran', [f0, f1], [-REC, REC], P0 + .004, rgb(0xb9b6ad), 1 / 2.4);
    // slots of borrowed light high in the wall
    for (let a = -108; a <= 108; a += 4.5) if (Math.abs(a) > REC + 1 && n > 0) w.face('paint', 'S', d + .03, 6.15, a, 3, .34, { col: rgb(0xe8d9a8), lit: .25 + .5 * day });
    // name boards, posters and panels
    const p = e.plats.find(p => Math.abs(p.mid(0) - tf.d(d + n * 2)) < 3), S = n > 0 ? 'S' : 'N'; let k = 0; for (let a = -98; a <= 98; a += 9.8, k++) { if (Math.abs(a) < REC + 3) continue; if (k % 2) { w.box('paint', d + n * .05, 1.2, a, .1, 1.5, 2.3, rgb(0x9aa1a6)); for (const o of [-.56, .56]) w.face(o < 0 ? 'ads' : 'sign', S, d + n * .105, 1.95, a + o, 1.02, 1.4, { uv: o < 0 ? ad(k) : k % 4 === 1 ? U.poster : U.zone, lit: .9 }); if (p) e.wall.push({ p, a: tf.a(a), w: 2.6 }); } else { b.names.push([tf.d(d), tf.a(a), 2]); w.box('paint', d + n * .04, 2.1, a, .09, .62, 4.1, rgb(0xd7dadb)); w.face('sign', S, d + n * .09, 2.41, a, 3.9, .571, { uv: U.name, lit: .85 }); } }
    if (p) for (const r of [[-105, -W - 4], [W + 4, 105]]) { const [a0, a1] = tf.ra(r as [number, number]); e.covers.push({ p, a0: Math.max(p.a0, a0), a1: Math.min(p.a1, a1), y: TOP }); }
  }

  // ---- dark ribbed ceiling, closed on both sides of the well
  yield;
  const roof = (d0: number, d1: number, a0: number, a1: number) => { const n = Math.max(1, Math.round((d1 - d0) / 3)); w.sw('conc', () => Array.from({ length: n + 1 }, (_, i) => [d1 - (d1 - d0) * i / n, TOP]), a0, a1, { col: SOOT, vs: .25 }); };
  yield;
  for (const z of [-1, 1]) { roof(L0, R0, Math.min(z * REC, z * END), Math.max(z * REC, z * END)); roof(XL, XR, Math.min(z * W, z * REC), Math.max(z * W, z * REC)); } roof(XL, WL, -W, W); roof(WR, XR, -W, W);
  yield;
  const step = low ? 6 : q > 1 ? 1.6 : 2.4; for (let a = W + 1; a < END; a += step) for (const z of [-1, 1]) { const wide = a < REC - .2; w.span('conc', wide ? [XL, XR] : [L0, R0], [Math.round(a / step) % 5 ? 6.4 : 6.15, TOP], [z * a - .16, z * a + .16], SOOT, { us: .25, skip: 'u' }); }

  // ---- end walls, closed up to the mouth of the tunnel (same section as the bore of the railway)
  yield;
  for (const z of [-1, 1]) { const T = e.tr(tf.a(z * END)).map(t => tf.d(t)).filter(t => t > -8 && t < 3), l = Math.min(-5.8, ...T) - 2.66, r = Math.max(0, ...T) + 2.66, c = (l + r) / 2, h = (r - l) / 2, y0 = Math.max(2.2, 5.7 - h * .42), Z = z * (END - .06), n = low ? 10 : 20, H = (d: number) => y0 + Math.pow(Math.max(0, 1 - ((d - c) / h) ** 2), .4) * (6.68 - y0), Q = (x0: number, x1: number, a0: number, a1: number) => F('conc', [x0, a0, Z], [x1, a1, Z], [x1, TOP, Z], [x0, TOP, Z], [0, 0, -z], { col: rgb(0x7a766e), uv: [x0 * .25, -TOP * .25, x1 * .25, -a0 * .25] }); Q(L0, l, -.5, -.5); Q(r, R0, -.5, -.5); for (let i = 0; i < n; i++) { const x0 = c - h * Math.cos(i / n * Math.PI), x1 = c - h * Math.cos((i + 1) / n * Math.PI); Q(x0, x1, H(x0), H(x1)); } }

  // ---- ballast and sleepers
  yield;
  w.sw('asb', () => [[-7.45, -.3], [-6.9, -.17], [-4.7, -.17], [MID, -.2], [-1.3, -.17], [1, -.17], [1.6, -.3]], -END, END, { vs: .5 });
  yield;
  if (q) for (let a = -END + .3; a < END; a += .6) for (const o of [0, 1]) { const T = e.tr(tf.a(a)).map(t => tf.d(t)).filter(t => t > -8 && t < 3), t = T[o]; if (t == null || (q < 2 && Math.abs(a) > 60)) continue; w.face('conc', 'U', t, -.142, a, 2.5, .27, { col: rgb(0x9b958a), uv: [0, a, .6, a + .07] }); }

  // ---- round columns with white casing and red band, along the well
  yield;
  const colm = (d: number, a: number, y1: number) => { w.add('paint', rodT, d, P0, a, { sc: [.42, 1.95, .42], col: WHITE }); w.add('paint', rodT, d, P0 + 1.95, a, { sc: [.424, .3, .424], col: RED }); w.add('conc', rodT, d, P0 + 2.25, a, { sc: [.33, y1 - P0 - 2.25, .33], col: rgb(0x8f9294) }); block([a - .6, a + .6], [d - .6, d + .6]); };
  yield;
  for (const d of [WR + .75, WL - .75]) for (const a of [-14.5, -5, 5, 14.5]) colm(d, a, TOP);

  yield;
  yield* b.sp.rigidly(tf.a(0), function* () {
    // ---- ring gallery: rounded concrete edge, railing, glass
    const ring: [number, number][] = []; { const R = 3, n = low ? 3 : 7; for (const [cd, ca, t0] of [[WR - R, W - R, 0], [WL + R, W - R, 1], [WL + R, -W + R, 2], [WR - R, -W + R, 3]]) for (let i = 0; i <= n; i++) { const t = (t0 + i / n) * Math.PI / 2; ring.push([cd + R * Math.cos(t), ca + R * Math.sin(t)]); } }
    yield;
    const N = ring.length, out = (i: number, o: number): [number, number] => { const [d, a] = ring[(i + N) % N], [x, z] = ring[(i + 1) % N], [u, v] = ring[(i + N - 1) % N], nx = z - v, nz = u - x, l = Math.hypot(nx, nz) || 1; return [d + nx / l * o, a + nz / l * o]; };
    yield;
    const STAIR = (d: number, a: number) => (d > 3.3 || d < -9.3) && Math.abs(a) > W - 3.4;
    yield;
    for (let i = 0; i < N; i++) { const [d, a] = ring[i], [x, z] = ring[(i + 1) % N], L = Math.hypot(x - d, z - a), m = Math.max(1, Math.round(L / 3)), c: P3 = [MID - d, 0, -a]; for (let k = 0; k < m; k++) { const p = (t: number): [number, number] => [d + (x - d) * t, a + (z - a) * t], [d0, a0] = p(k / m), [d1, a1] = p((k + 1) / m); F('conc', [d0, 6.15, a0], [d1, 6.15, a1], [d1, FL + .06, a1], [d0, FL + .06, a0], c, { col: RAW, uv: [k * .7, 0, k * .7 + .7, .35] }); }
      const [u, v] = out(i, .7), [f, g] = out(i + 1, .7); F('conc', [d, 6.15, a], [x, 6.15, z], [f, 6.15, g], [u, 6.15, v], [0, -1, 0], { col: RAW, uv: [0, 0, L * .25, .17] }); F('conc', [u, 6.15, v], [f, 6.15, g], [f, TOP, g], [u, TOP, v], [d - MID, 0, a], { col: SOOT }); F('conc', [d, FL + .06, a], [x, FL + .06, z], [f, FL + .06, g], [u, FL + .06, v], [0, 1, 0], { col: RAW, uv: [0, 0, L * .25, .17] });
      if (STAIR((d + x) / 2, (a + z) / 2)) continue; w.rail([[d, FL, a], [x, FL, z]], 1.08, low ? [1.08, .5] : [.2, .4, .6, .8, 1.08], 1.5, STEEL, .022); }
    // stairs up along the walls of the well, escalators at the other end
    yield;
    for (const [d, S] of [[4.7, 1], [-10.7, -1]] as [number, number][]) for (const n of [1, -1]) {
      const run = (FL - P0) * 1.75, foot = n * (W - 3 - run), top = n * (W - 3), lo = Math.min(top, n * W), hi = Math.max(top, n * W); if (n > 0) stairs(b, tf.d(d), tf.a(foot), s as 1 | -1, P0, FL, 2.3, { col: rgb(0x8f897e), under: true }); else for (const o of [-.58, .58]) escalator(b, tf.d(d + o), tf.a(foot), -s, P0, FL, 1.08);
      w.span('conc', [d - 1.2, d + 1.2], [FL - .4, FL + .02], [lo, hi], RAW, { us: .25 }); w.rail([[d - S * 1.2, FL, lo], [d - S * 1.2, FL, hi]], 1.08, [.3, .6, 1.08], 1.5, STEEL); block([Math.min(foot, top) - (n > 0 ? 1.2 : .2), Math.max(foot, top) + (n > 0 ? .2 : 1.2)], [d - 1.3, d + 1.3]);
      // white casing with its red band under the flight, sheet steel towards the foot
      const at = (y: number) => foot + n * (y - P0) * 1.75, g = at(P0 + .5), t = at(P0 + 2.95); for (const k of [-1, 1]) { const X = d + k * 1.17; F('asg', [X, P0, g], [X, P0, t], [X, P0 + 2.25, t], [X, P0 + .1, g], [k, 0, 0], { col: WHITE, uv: [0, 0, 3, 1] }); } F('asg', [d - 1.17, P0, t], [d + 1.17, P0, t], [d + 1.17, P0 + 2.25, t], [d - 1.17, P0 + 2.25, t], [0, 0, n], { col: WHITE, uv: [0, 0, 2, 1] }); F('paint', [d - 1.17, P0 + 2.25, t], [d + 1.17, P0 + 2.25, t], [d + 1.17, P0 + 2.55, t], [d - 1.17, P0 + 2.55, t], [0, 0, n], { col: RED });
      if (n > 0) { w.face('paint', 'U', d, P0 + .008, foot - .55, 2.5, 1, { col: rgb(0xd9b81f) }); if (!low) for (const k of [-1, 1]) for (let i = 0; i < 4; i++) { const y = P0 + .5 + i * 1.6; F('glass', [d + k * 1.17, y - .3, at(y)], [d + k * 1.17, y + 1.2, at(y + 1.5)], [d + k * 1.17, y + 2.05, at(y + 1.5)], [d + k * 1.17, y + .55, at(y)], [k, 0, 0], { col: C.glass }); } } w.face('ass', n > 0 ? 'E' : 'W', d, P0 + 1.75, t + n * .02, .62, .62, { uv: EM, lit: .9 });
      // way out, hung over the foot
      if (n < 0) continue; const z = foot - n * 1.6; w.box('paint', d - S * .3, 4.0, z, 2.35, .56, .1, rgb(0x54585c)); for (const k of [1, -1]) w.face('ass', k > 0 ? 'E' : 'W', d - S * .3, 4.28, z + k * .056, 2.3, .54, { uv: (k > 0) === (S > 0) ? P2 : P1, lit: .85 }); for (const o of [-.9, .9]) w.pipe([[d - S * .3 + o, 4.56, z], [d - S * .3 + o + S * .1, FL, z + n * .01]], .012, INK, 6);
    }
    yield;
    for (const [d, dir] of [[7.9, -1], [-13.9, 1]]) { const k = dir * s; lift(b, tf.d(d), tf.a(11), P0, FL + 2.9, k > 0 ? 'R' : 'L', GREEN, 1.9, 2.1); block([9.6, 12.4], [d - 1.2, d + 1.2]); }
    // ---- floor and walls of the hall over the platforms, up to the shell
    yield;
    const T: RGB = rgb(0xdcd9d0); flat('gran', [XL, WL], [-21, 21], FL, T, 1 / 2.4); flat('gran', [WR, XR], [-21, 21], FL, T, 1 / 2.4); for (const z of [-1, 1]) flat('gran', [WL, WR], [Math.min(z * W, z * 21), Math.max(z * W, z * 21)], FL, T, 1 / 2.4);
    yield;
    if (!low) for (const [cd, ca] of [[WR, W], [WL, W], [WL, -W], [WR, -W]]) { const I = ring.map((p, i) => [Math.hypot(p[0] - cd, p[1] - ca), i]).sort((x, y) => x[0] - y[0]).slice(0, 8).map(x => x[1]).sort((x, y) => x - y); for (let i = 0; i + 1 < I.length; i++) { if (I[i + 1] - I[i] !== 1) continue; const p = ring[I[i]], o = ring[I[i + 1]]; F('gran', [cd, FL - .002, ca], [p[0], FL - .002, p[1]], [o[0], FL - .002, o[1]], [cd, FL - .002, ca], [0, 1, 0], { col: T }); } }
    yield;
    const lit = (n: number) => (.16 + .84 * day) * n, P = (A: [number, number], B: [number, number], y0: number, y1: number, c: P3, m = 'panel', col: RGB = GREY, li?: number) => { const n = Math.max(1, Math.round(Math.hypot(A[0] - B[0], A[1] - B[1]) / 6)), p = (t: number): [number, number] => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]; for (let i = 0; i < n; i++) { const x = p(i / n), z = p((i + 1) / n); F(m, [x[0], y0, x[1]], [z[0], y0, z[1]], [z[0], y1, z[1]], [x[0], y1, x[1]], c, { col, lit: li, uv: [i * 2.4, -y1 * .4, i * 2.4 + 2.4, -y0 * .4] }); } };
    yield;
    const Y1 = WALL, G0 = STREET - 1.2; for (const [A, B, n] of [[[XL, -21], [XL, 21], [1, 0, 0]], [[XR, -21], [XR, 21], [-1, 0, 0]], [[XL, -21], [-7.2, -21], [0, 0, 1]], [[1.2, -21], [XR, -21], [0, 0, 1]]] as [[number, number], [number, number], P3][]) { P(A, B, FL, Y1, n, 'panel', rgb(0xb4b6b9)); const o = .25, m = (p: [number, number]): [number, number] => [p[0] - n[0] * o, p[1] - n[2] * o]; P(m(A), m(B), G0, Y1, [-n[0], 0, -n[2]], 'panel', GREY, lit(n[2] > 0 ? .95 : .75)); }
    // glazed band between the walls and the shell, light grey roofs over the galleries, glass gable at the far end
    yield;
    const sky: RGB = rgb(0xd7e6f0), under = (d: number, a: number) => { const v = Math.max(0, (a + 22) / 50), u = Math.max(-1, Math.min(1, (d - MID) / (9 + 9.8 * v))); return 16.4 + .8 * v + (2.8 + 4.8 * v) * (1 - u * u) + .1; };
    yield;
    const pane = (A: [number, number], B: [number, number], y0: number, c: P3, k = 1) => { const f = (m: string, n: P3, col: RGB, li: number) => F(m, [A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], under(...B), B[1]], [A[0], under(...A), A[1]], n, { col, lit: li }); f('paint', c, [sky[0] * k, sky[1] * k, sky[2] * k], .06 + 1.15 * day); f('win', [-c[0], 0, -c[2]], rgb(0x7f99a6), lit(.8)); };
    yield;
    for (const [d, n] of [[XL, 1], [XR, -1]]) { flat('paint', n > 0 ? [XL, WL + 1] : [WR - 1, XR], [-21, 21], Y1 - .02, rgb(0xc9cbc9), 1, -1); flat('paint', n > 0 ? [XL - .3, WL + 1] : [WR - 1, XR + .3], [-21.3, 21.3], Y1 + .12, rgb(0x9a9c9e), 1, 1, { lit: lit(1) }); void d; const x = n > 0 ? WL + 1 : WR - 1; for (let a = -21; a < 21; a += 3) { pane([x, a], [x, a + 3], Y1 - .3, [n, 0, 0], .93 + ((a * 7) % 5) * .015); w.span('paint', [x - .06, x + .06], [Y1 - .3, under(x, a)], [a - .05, a + .05], INK); } }
    yield;
    { const E = 21, n = 10, x0 = XL, x1 = XR; for (let i = 0; i < n; i++) { const d = x0 + (x1 - x0) * i / n, g = x0 + (x1 - x0) * (i + 1) / n; pane([d, E - .1], [g, E - .1], FL + .1, [0, 0, -1], .9 + (i * 3 % 4) * .025); w.span('paint', [d - .07, d + .07], [FL, under(d, E)], [E - .24, E - .08], rgb(0x9aa0a3)); } P([x0 - .3, E + .1], [x1 + .3, E + .1], G0, Y1, [0, 0, 1], 'panel', GREY, lit(.62)); for (const y of [FL + .05, 10.6, 13.9]) w.span('paint', [x0, x1], [y, y + (y > 13 ? .5 : .16)], [E - .26, E - .08], rgb(0x9aa0a3)); }
    yield;
    for (let i = 0; i < 8; i++) { const x0 = WL + 1, k = (WR - WL - 2) / 8; pane([x0 + i * k, -20.95], [x0 + i * k + k, -20.95], Y1 - .1, [0, 0, 1], .9 + (i * 3 % 4) * .025); w.span('paint', [x0 + i * k - .05, x0 + i * k + .05], [Y1 - .1, under(x0 + i * k, -21)], [-20.95, -20.85], INK); }
    yield;
    F('paint', [MID - 4.3, FL, -23.3], [MID + 4.3, FL, -23.3], [MID + 4.3, 16.3, -23.3], [MID - 4.3, 16.3, -23.3], [0, 0, 1], { col: rgb(0xc4d8e2), lit: .06 + .9 * day }); // daylight behind the glass, seen from inside only
    // glass box at the front, two storeys high
    yield;
    { const f = -23.5, k = 4.4, y1 = 16.4; for (let i = 0; i <= 4; i++) { const d = MID - k + i * k / 2, t = i % 2 ? .05 : .13; w.span('paint', [d - t, d + t], [STREET, y1], [f - .1, f + .1], rgb(0x55585c)); } for (const y of [STREET, 11.7, y1 - .1]) { w.span('paint', [MID - k - .13, MID + k + .13], [y, y + .32], [f - .12, f + .12], rgb(0x55585c)); for (const n of [-1, 1]) w.span('paint', [MID + n * k - .12, MID + n * k + .12], [y, y + .32], [f, -W - 1], rgb(0x55585c)); } w.span('paint', [MID - k - .2, MID + k + .2], [y1 + .2, y1 + .42], [f - .2, -W], rgb(0x6a6d70));
      F('glass', [MID - k, STREET, f], [MID + k, STREET, f], [MID + k, y1, f], [MID - k, y1, f], [0, 0, -1], { col: rgb(0x9fc6cc) }); for (const n of [-1, 1]) F('glass', [MID + n * k, STREET, f], [MID + n * k, STREET, -W - 1], [MID + n * k, y1, -W - 1], [MID + n * k, y1, f], [n, 0, 0], { col: rgb(0x9fc6cc) }); for (let d = MID - 3; d < MID + 3.4; d += 2) w.box('paint', d, y1 - .5, -20.3, 1.5, .06, 1.2, rgb(0xf6f6ee), { lit: 1.4 });
      flat('gran', [MID - k, MID + k], [f, -21], FL - .01, T, 1 / 2.4); for (const x of [-7.2, 1.2]) P([x, -21], [MID + Math.sign(x - MID) * k, -21], FL, Y1, [0, 0, 1], 'panel', rgb(0xb4b6b9)); }

    // ---- shell: two flaring vaults back to back, meeting over the front of the hall
    yield;
    const front = (u: number, v: number, o = 0): P3 => [MID + u * (9 + 10.8 * v), 16.4 + 1.6 * v + (2.8 + 5 * v) * (1 - u * u) + o, -22 - 15 * v], back = (u: number, v: number, o = 0): P3 => [MID + u * (9 + 9.8 * v), 16.4 + .8 * v + (2.8 + 4.8 * v) * (1 - u * u) + o, -22 + 50 * v], amb = .14 + .1 * (1 - day);
    yield;
    for (const [f, nv, tv] of [[front, low ? 3 : 6, 6], [back, low ? 6 : 14, 15]] as [typeof front, number, number][]) {
      const nu = low ? 8 : 20, tone = (u: number, v: number) => (amb + day * (.5 + .22 * (1 - Math.abs(u)) + .08 * v)); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const u0 = i / nu * 2 - 1, u1 = (i + 1) / nu * 2 - 1, v0 = j / nv, v1 = (j + 1) / nv; F('asp', f(u0, v0, .5), f(u1, v0, .5), f(u1, v1, .5), f(u0, v1, .5), [0, -1, 0], { lit: tone((u0 + u1) / 2, v0), col: rgb(0xf4f3ec), uv: [i / nu * 8, -v1 * tv * .55, (i + 1) / nu * 8, -v0 * tv * .55] }); }
      // lattice of beams in both diagonals
      const K = f === front ? .75 : 2.1, bm = (A: P3, B: P3, W: number, H: number, k: number, col = CREAM) => w.beam('paint', A, B, W, H, col, (amb + day * .62) * k); for (const g of [-1, 1]) for (let c = -1 - K; c < 1 + K; c += .29) { const v0 = 0, pts: P3[] = [], n = f === front ? (low ? 3 : 6) : low ? 6 : 16; for (let i = 0; i <= n; i++) { const v = v0 + i / n, u = c + g * K * (v - .5) ; if (u > -1.001 && u < 1.001) pts.push(f(u, v)); } for (let i = 0; i + 1 < pts.length; i++) bm(pts[i], pts[i + 1], .3, .5, g > 0 ? .78 : .66); }
      const M = low ? 8 : 24; for (const v of f === front ? [.02, .42] : [.2, .5, .97]) for (let i = 0; i < M; i++) bm(f(i / M * 2 - 1, v, -.2), f((i + 1) / M * 2 - 1, v, -.2), v === .97 ? .5 : 1, .22, .7); for (const u of [-1, 1]) for (let i = 0; i < 4; i++) bm(f(u, i / 4, -.15), f(u, (i + 1) / 4, -.15), .5, .85, .8);
      if (f === front) for (let i = 0; i < M; i++) w.beam('paint', f(i / M * 2 - 1, 1.01, .12), f((i + 1) / M * 2 - 1, 1.01, .12), .5, .95, rgb(0xfafaf6), amb + 1.05 * day); }
    yield;
    const post = (d: number, a: number, y1: number, y0 = STREET - 1) => { w.add('paint', rodT, d, y0, a, { sc: [.4, y1 - y0, .4], col: rgb(0x4c5056), lit: lit(.7) }); w.add('paint', rodT, d, y1 - 2.6, a, { sc: [.46, .3, .46], col: rgb(0x3b3f44), lit: lit(.6) }); }; for (const u of [-1, 1]) { const A = front(u, 0), B = back(u, .72); post(A[0], A[2] - .1, A[1] - .1); post(B[0], B[2], B[1] - .2); w.beam('paint', [A[0], A[1] - .3, -22], [MID, 19, -8], .4, .5, CREAM, (amb + day * .6)); }
  });

  // ---- street level, in the sun: pavilion, square, fountain, streets
  yield;
  b.inside = null; b.ambient = .22;
  yield;
  yield* b.sp.rigidly(tf.a(0), function* () {
    const wall = (m: string, A: [number, number], B: [number, number], y0: number, y1: number, n: P3, col: RGB, k = .4) => { const L = Math.hypot(A[0] - B[0], A[1] - B[1]); F(m, [A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], y1, B[1]], [A[0], y1, A[1]], n, { col, uv: [0, -y1 * k, L * k, -y0 * k] }); };
    yield;
    const p0 = -18.5, p1 = 14, f = -32, y1 = STREET + 3.15; flat('asl', [p0, p1], [f, -21], STREET + .03, rgb(0xe2ded2), .25); w.span('paint', [p0 - .6, p1 + .6], [y1, y1 + .28], [f - 1.6, -21.2], rgb(0xc8cac8)); w.span('paint', [p1 - 10, p1 + .8], [y1 + .28, y1 + .75], [f - 1.8, -23], rgb(0xd7d8d4)); w.pipe([[p0 - .5, y1 - .16, f - 1.5], [p1 + .5, y1 - .16, f - 1.5]], .1, rgb(0xeef0ec), 10);
    yield;
    F('glass', [p0, STREET, f], [p1, STREET, f], [p1, y1, f], [p0, y1, f], [0, 0, -1], { col: rgb(0x7fa9a6) }); for (const d of [p0, p1]) F('glass', [d, STREET, f], [d, STREET, -21], [d, y1, -21], [d, y1, f], [d, 0, 0], { col: rgb(0x7fa9a6) }); for (let d = p0; d <= p1 + .1; d += 2.5) w.span('paint', [d - .035, d + .035], [STREET, y1], [f - .04, f + .04], rgb(0x6f7f7c)); for (let d = p0; d <= p1 + .1; d += 6.5) { w.box('paint', d, STREET - .1, f - 1.5, .16, 3.1, .16, GREEN); for (const o of [-1, 1]) w.beam('paint', [d, y1 - .75, f - 1.5], [d + o * .8, y1 - .05, f - 1.5], .08, .08, GREEN); }
    yield;
    w.rail([[p0, STREET, f - 1.7], [MID - 2.5, STREET, f - 1.7]], 1.05, [.2, .45, .7, 1.05], 1.6, GREEN, .024); w.rail([[MID + 3.5, STREET, f - 1.7], [p1, STREET, f - 1.7]], 1.05, [.2, .45, .7, 1.05], 1.6, GREEN, .024); for (const d of [-14, -8, 2, 8]) w.box('paint', d, y1 - .14, f + 3, 1.6, .05, .3, rgb(0xfdfbf0), { lit: 1.6 }); w.box('paint', MID, STREET + .1, -27, 6, 1.1, .5, rgb(0xd8dad8)); for (let i = 0; i < 6; i++) w.box('paint', 4 + i * 1.1, STREET + .03, -26, .28, 1, 1.5, rgb(0xb9c0c3)); w.face('sign', 'W', p1 - 4.5, y1 + .6, f - 1.83, 4, 1.06, { uv: U.facade, lit: .9 });
    // square: pale paving, a band of setts that bends towards the entrance, dark inlaid lines
    yield;
    const A0 = -96, d0 = -24, d1 = 18, Y = STREET + .02; w.land('asl', A0, f, d0, d1, () => Y, rgb(0xf3eee0), .25, low ? 12 : 4); const mid = (a: number) => MID + 1 + 9 * ((f - a) / 50) ** 2, n = low ? 8 : 26, along = (o: number, h: number, m: string, col: RGB, y: number, k: number) => { for (let i = 0; i < n; i++) { const a = A0 + (f - 2 - A0) * i / n, z = A0 + (f - 2 - A0) * (i + 1) / n; F(m, [mid(a) + o - h, y, a], [mid(a) + o + h, y, a], [mid(z) + o + h, y, z], [mid(z) + o - h, y, z], [0, 1, 0], { col, uv: [(o - h) * k, -z * k, (o + h) * k, -a * k] }); } };
    yield;
    along(0, 4.6, 'asq', rgb(0xe6e0d0), Y + .012, .25); for (const o of [-3.4, -1.2, 1, 3.2]) along(o, .1, 'paint', rgb(0x7a7468), Y + .022, 1); if (q) for (let a = -90; a < f - 4; a += 6.5) for (const o of [-4, 4]) w.face('paint', 'U', mid(a) + o, Y + .024, a, .8, .5, { col: rgb(0x6d6a62) });
    yield;
    wall('conc', [d0, A0], [d1, A0], Y - 1.5, Y, [0, 0, -1], C.grey); for (const d of [d0, d1]) wall('conc', [d, A0], [d, f], Y - 1.5, Y, [d, 0, 0], C.grey);
    yield;
    { const c = [-13, -64], R = 4.3, m = low ? 16 : 40; w.add('conc', latheT([[R - .06, 0], [R, .84]], m), c[0], Y, c[1], { col: rgb(0xd2cbba) }); w.add('paint', latheT([[R, .82], [R + .13, .84], [R + .13, 1], [R - .4, 1.02], [R - .4, .62]], m), c[0], Y, c[1], { col: rgb(0xc9b184) }); w.add('metal', latheT([[R - .38, .7], [0, .7]], m), c[0], Y, c[1], { col: rgb(0x5d6b50) }); const jets: [number, number, number, number][] = [[0, 0, 3.1, .5], ...Array.from({ length: 6 }, (_, i): [number, number, number, number] => [Math.cos(i * 1.047) * 1.05, Math.sin(i * 1.047) * 1.05, 2.1 + (i % 2) * .5, .4]), ...Array.from({ length: 10 }, (_, i): [number, number, number, number] => [Math.cos(i * .628 + .2) * 2.9, Math.sin(i * .628 + .2) * 2.9, .8 + (i * 7 % 4) * .22, .24])]; for (const [x, z, h, k] of jets) { w.add('asw', jetT, c[0] + x, Y + .7, c[1] + z, { sc: [k, h, k], col: rgb(0xf2f7fa) }); w.add('paint', rodT, c[0] + x, Y + .6, c[1] + z, { sc: [.03, .25, .03], col: INK }); } }
    // benches, lamps, bins, railing of the ramp
    yield;
    const bench = (d: number, a: number, ry: number) => { const c = Math.cos(ry), z = Math.sin(ry), B = (x: number, y: number, o: number, W: number, H: number, D: number, col: RGB) => w.box('paint', d + x * c + o * z, Y + y, a + x * z - o * c, Math.abs(c) > .5 ? W : D, H, Math.abs(c) > .5 ? D : W, col); for (const o of [-.22, -.07, .08]) B(0, .43, o, 2.4, .045, .12, rgb(0xc4a77c)); for (const y of [.58, .72, .86]) B(0, y, .24, 2.4, .1, .04, rgb(0xc4a77c)); for (const x of [-1, 0, 1]) { B(x, 0, 0, .07, .43, .42, INK); B(x, .43, .27, .05, .55, .04, INK); } };
    yield;
    for (const d of [-13, -5.5, 7]) bench(d, f - 3.6, 0); for (const a of [-48, -57, -72, -80]) bench(15.2, a, Math.PI / 2);
    yield;
    for (const [d, a, o] of [[16.4, -45, -1], [16.4, -60, -1], [16.4, -75, -1], [-21, -45, 1], [-21, -60, 1], [-21, -78, 1]]) { w.add('paint', poleT, d, Y, a, { sc: [.085, 5.4, .085], col: STEEL }); w.beam('paint', [d, Y + 5.35, a], [d + o * .7, Y + 5.42, a], .06, .06, STEEL); w.add('paint', domeT, d + o * .95, Y + 5.3, a, { sc: [1.25, 1.1, 1.25], col: rgb(0xd9dcdc), lit: 1.2 }); b.addLamp({ d: tf.d(d), y: Y + 5, a0: tf.a(a) - .5, a1: tf.a(a) + .5, i: 2.2 }); w.box('paint', d + .1, Y, a - .8, .42, .95, .42, rgb(0x4b4d4c)); }
    yield;
    w.rail(Array.from({ length: 7 }, (_, i): P3 => [p1 + .4 + 2 * Math.sin(i / 6 * Math.PI / 2), Y, f - 1.7 - i * 4.2]), 1.1, [.15, .4, .65, 1.1], 1.7, STEEL, .026);
    yield;
    if (q) for (const [d, a, h, t] of [[1, -41, 0, [2, -80]], [-6, -52, Math.PI, [-3, -90]], [7, -36.2, 2, 0], [-5, -36.4, 0, 0], [12, -66, 1, [13, -40]], [-18, -50, 4, 0]] as [number, number, number, number | [number, number]][]) w.folk(d, Y, a, h, Array.isArray(t) ? t : undefined);
    // radio mast behind the hall
    yield;
    { const d = -21, a = 27, H = 27, g = Math.min(STREET, w.G(d, a)), n = low ? 5 : 11, p = (k: number, i: number): P3 => { const h = 1.05 - .55 * i / n; return [d + (k === 0 || k === 3 ? -h : h), g + H * i / n, a + (k < 2 ? -h : h)]; }; for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { w.beam('paint', p(k, i), p(k, i + 1), .12, .12, rgb(0xeceeec)); w.beam('paint', p(k, i), p((k + 1) % 4, i + 1), .06, .06, rgb(0xeceeec)); } }
    // flats: brick towers beyond the park, four floors with balconies and green awnings along the street
    yield;
    const slab = (a: [number, number], d: [number, number], h: number, k = 1 / 12) => { let g = 99; for (const x of a) for (const z of d) g = Math.min(g, w.G(z, x)); g -= .6; const o = (x: number) => x * k, S = (A: [number, number], B: [number, number], n: P3) => { const L = Math.hypot(A[0] - B[0], A[1] - B[1]), m = Math.max(1, Math.round(L / 3)) * 3; F('asv', [A[0], g, A[1]], [B[0], g, B[1]], [B[0], g + h, B[1]], [A[0], g + h, A[1]], n, { col: BRICK, uv: [0, 1 - o(h), o(m), 1] }); }; S([d[0], a[0]], [d[1], a[0]], [0, 0, -1]); S([d[0], a[1]], [d[1], a[1]], [0, 0, 1]); S([d[0], a[0]], [d[0], a[1]], [-1, 0, 0]); S([d[1], a[0]], [d[1], a[1]], [1, 0, 0]); w.span('paint', [d[0] - .4, d[1] + .4], [g + h, g + h + .45], [a[0] - .4, a[1] + .4], rgb(0xa9a49a)); w.span('asv', [(d[0] + d[1]) / 2 - 2, (d[0] + d[1]) / 2 + 2], [g + h, g + h + 2.6], [(a[0] + a[1]) / 2 - 2.5, (a[0] + a[1]) / 2 + 2.5], rgb(0xc58a68)); return g; };
    yield;
    for (const [a, d, h] of [[[38, 53], [-139, -124], 30], [[44, 57], [-156, -141], 30], [[52, 57], [-168, -157], 30], [[66, 84], [-183, -163], 30], [[96, 111], [-186, -170], 30]] as [[number, number], [number, number], number][]) slab(a, d, h);
    yield;
    const rr = rng(77); for (const a of [[-82, -34], [-17, 4], [7, 31], [54, 96]] as [number, number][]) { const d: [number, number] = [38, 48], h = 12.6, g = slab(a, d, h); for (let x = a[0] + 1.6; x + 2.8 < a[1]; x += 6) for (let i = 1; i < 4; i++) { const y = g + .6 + i * 3 - .15; w.span('paint', [d[0] - 1.1, d[0]], [y, y + .14], [x, x + 3.4], rgb(0xd8d3c8)); w.span('paint', [d[0] - 1.1, d[0] - 1.05], [y + .14, y + 1.05], [x, x + 3.4], rr() < .6 ? rgb(0xcfd6d2) : rgb(0xb77a55)); if (rr() < .62) F('paint', [d[0] - .05, y + 2.55, x - .1], [d[0] - .05, y + 2.55, x + 3.5], [d[0] - 1.25, y + 1.75, x + 3.5], [d[0] - 1.25, y + 1.75, x - .1], [-1, 1, 0], { col: rr() < .85 ? rgb(0x2f7a55) : rgb(0x3f8f66) }); } for (let x = a[0] + 2; x + 3 < a[1]; x += 6) if (rr() < .6) w.span('paint', [d[0] - .06, d[0]], [g + .6, g + 3.1], [x, x + 3], rr() < .5 ? rgb(0x8f9698) : rgb(0x4e5a60)); }
  });
  // people at the railing of the gallery
  yield;
  b.indoor = false; b.inside = inside; b.ambient = .17; if (q) for (let i = 0; i < (q > 1 ? 10 : 5); i++) { const z = i % 2 ? -1 : 1, a = -13 + i * 2.8; w.folk(z > 0 ? WR + .8 : WL - .8, FL, a, z * -Math.PI / 2, i % 3 ? undefined : [z > 0 ? WR + 1 : WL - 1, a > 0 ? -14 : 14]); e.folk![e.folk!.length - 1].lit = .35 + .6 * day; }
}
