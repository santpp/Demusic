import * as THREE from 'three';
import { emblem } from '../../world/screens';
import { type Opt, type P3, type Prof, type RGB, type UV, latheT, rgb, rng } from './geo';
import { column } from './arch';
import { C, setFine, stairs } from './kit';
import { U } from './signs';
import { type Uniforms, bake, canvasTex } from './tex';
import type { Env } from './furnish';
import { r450, r450Sheet } from '../../trains/r450';

/*
 * Vallecas (1999), after photographs of the place: an island platform on a viaduct over the street, two unused low side
 * platforms with white railings, white steel canopies along both sides of a glazed stair hall, a red panelled tower with
 * the Cercanías ring at the east end, and below the tracks the curved glass front shared with the metro (Sierra de
 * Guadalupe). Everything is written in the reference frame (C-7 towards Atocha, d to the right is north) and turned for
 * the other direction. Plan from the open map, heights from the photographs (doors 2.25 m, gauge 1.668 m).
 */
const RED = rgb(0xdf1b34), CLAD = rgb(0xad2a22), DEEP = rgb(0x96281f), JOINT = rgb(0x2a1216), WHITE = rgb(0xeceeec), IVORY = rgb(0xdedcd2), CONC = rgb(0xb9b5aa), WALL = rgb(0xaeb0ad), SOFF = rgb(0x55585a), STEEL = rgb(0xa8adb0);
/** Street level below the viaduct; terrain.ts brings the ground here (see world/vallecas.ts). */
const G = -5.2, HALL = -57, R0 = 18.5, HW = 9.8;
const N_EDGE = 8.85, S_EDGE = -22.55, MID = -6.7, TOWER = -81.2, ENC: [number, number] = [-79.4, -36];
const AT = 2048, r2 = (x: number, y: number, w: number, h: number): UV => [(x + 1.5) / AT, (y + 1.5) / AT, (x + w - 1.5) / AT, (y + h - 1.5) / AT];
const V = {
  blue: r2(0, 0, 2048, 303), white: r2(0, 304, 2048, 303), graf: [0, 1, 2, 3].map(i => r2(0, 608 + i * 128, 2048, 128)), exit: r2(0, 1120, 640, 190), salida: r2(640, 1120, 330, 190), downL: r2(970, 1120, 190, 190), downR: r2(1160, 1120, 190, 190), via: [r2(1350, 1120, 349, 190), r2(1699, 1120, 349, 190)],
  name: r2(0, 1310, 1500, 200), pict: r2(1500, 1310, 548, 200), warn: r2(0, 1510, 420, 90), stain: [0, 1].map(i => r2(420 + i * 814, 1510, 814, 130)), post: [0, 1, 2, 3].map(i => r2(i * 256, 1660, 256, 388)), lattice: r2(1024, 1660, 512, 128),
};
type G2 = CanvasRenderingContext2D;
/** Metro de Madrid: red lozenge edged in white, crossed by a blue bar with the name. */
export function metroMark(g: G2, x: number, y: number, w: number) {
  const h = w * .62, dia = (k: number, c: string) => { g.fillStyle = c; g.beginPath(); g.moveTo(x - w / 2 * k, y); g.lineTo(x, y - h / 2 * k); g.lineTo(x + w / 2 * k, y); g.lineTo(x, y + h / 2 * k); g.closePath(); g.fill(); };
  dia(1.09, '#ffffff'); dia(1, '#e1251b'); dia(.74, '#ffffff'); dia(.66, '#e1251b'); const bw = w * .82, bh = h * .31; g.fillStyle = '#ffffff'; g.fillRect(x - bw / 2 - w * .015, y - bh / 2 - w * .015, bw + w * .03, bh + w * .03); g.fillStyle = '#1f4e9e'; g.fillRect(x - bw / 2, y - bh / 2, bw, bh); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${bh * .92}px Arial, sans-serif`; g.fillText('Metro', x, y + bh * .06, bw * .9);
}
/** Front of a train on its track, white on a red disc. */
function trainDisc(g: G2, x: number, y: number, r: number) {
  g.fillStyle = '#c8202f'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x - r * .4, y - r * .62, r * .8, r * .95, r * .16); g.fill(); g.fillRect(x - r * .16, y - r * .74, r * .32, r * .1); g.fillStyle = '#c8202f'; g.fillRect(x - r * .29, y - r * .42, r * .58, r * .32); for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * r * .22, y + r * .12, r * .08, 0, 7); g.fill(); } g.strokeStyle = '#fff'; g.lineWidth = r * .09; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * r * .22, y + r * .38); g.lineTo(x + s * r * .46, y + r * .74); g.stroke(); } g.beginPath(); g.moveTo(x - r * .34, y + r * .53); g.lineTo(x + r * .34, y + r * .53); g.stroke();
}
function atlas() {
  return canvasTex(AT, AT, g => {
    const r = rng(77); g.fillStyle = '#8d8d88'; g.fillRect(0, 0, AT, AT); g.textBaseline = 'middle'; const arrow = (x: number, y: number, s: number, dir: number, c = '#fff') => { g.save(); g.translate(x, y); g.rotate(dir); g.strokeStyle = c; g.lineWidth = s * .17; g.beginPath(); g.moveTo(0, -s * .45); g.lineTo(0, s * .36); g.moveTo(-s * .36, s * .02); g.lineTo(0, s * .4); g.lineTo(s * .36, s * .02); g.stroke(); g.restore(); };
    // the long sign over the doors: 9.8 m by 1.45 m each half
    g.fillStyle = '#7fb4ad'; g.fillRect(0, 0, 700, 303); g.fillStyle = '#20509f'; g.fillRect(0, 62, 2048, 241); g.fillStyle = '#20509f'; g.fillRect(660, 0, 1388, 303); g.fillStyle = '#fff'; g.textAlign = 'right'; g.font = '700 150px Arial, sans-serif'; g.fillText('Sierra de Guadalupe', 1590, 162); metroMark(g, 1824, 152, 300);
    g.fillStyle = '#f1f0ec'; g.fillRect(0, 304, 2048, 303); trainDisc(g, 230, 456, 122); g.fillStyle = '#d3322f'; g.textAlign = 'left'; g.font = '600 262px Arial, sans-serif'; g.fillText('Vallecas', 430, 466); emblem(g, 1610, 456, 84, '#c8202f', '#ffffff'); trainDisc(g, 1830, 456, 84); g.fillStyle = 'rgba(60,60,55,.14)'; for (let i = 1; i < 6; i++) { g.fillRect(i * 341, 304, 3, 303); g.fillRect(i * 341, 0, 3, 303); }
    // railing panels: dusty translucent sheet, painted over in places
    // panels of the parapet: spray clouds, swollen overlapping letter shapes with outline and drips, quick hand-drawn tags on top; nothing legible
    for (let k = 0; k < 4; k++) { const y = 608 + k * 128; g.save(); g.beginPath(); g.rect(0, y, 2048, 128); g.clip(); g.fillStyle = '#a39d93'; g.fillRect(0, y, 2048, 128); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${r() < .5 ? '80,76,70' : '205,200,190'},.10)`; g.fillRect(r() * 2048, y + r() * 128, 20 + r() * 90, 3 + r() * 30); } g.lineJoin = g.lineCap = 'round';
      const cloud = (x: number, z: number, R: number, c: string) => { const q = g.createRadialGradient(x, z, 0, x, z, R); q.addColorStop(0, `rgba(${c},.8)`); q.addColorStop(.6, `rgba(${c},.45)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - R, z - R, R * 2, R * 2); };
      // closed shape through jittered points round a box, smoothed: a letter bent out of reading
      const blob = (x: number, z: number, w: number, h: number, lean: number) => { const n = 7 + (r() * 4 | 0), p = Array.from({ length: n }, (_, i): [number, number] => { const a = i / n * 6.283 + r() * .35, m = .72 + r() * .5, sq = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) ** .7, b = Math.sin(a) * h / 2 * m * sq; return [x + Math.cos(a) * w / 2 * m * sq - b * lean, z + b]; }); g.beginPath(); p.forEach((v, i) => { const e = p[(i + 1) % n], m = [(v[0] + e[0]) / 2, (v[1] + e[1]) / 2]; if (!i) { const o = p[n - 1]; g.moveTo((o[0] + v[0]) / 2, (o[1] + v[1]) / 2); } if (r() < .58) { g.lineTo(v[0], v[1]); g.lineTo(m[0], m[1]); } else g.quadraticCurveTo(v[0], v[1], m[0], m[1]); }); g.closePath(); };
      for (let x = -40; x < 2080;) { const w = 200 + r() * 190, bare = r() < .13, ink = r() < .8 ? '#24211f' : ['#3a2c3f', '#5a2620', '#22343f'][r() * 3 | 0], fill = [['#c9c4ba', '#dcd8cf'], ['#c9c4ba', '#b7b1a6'], ['#c8a7a0', '#ddc9c1'], ['#8f8d8a', '#c3beb4'], ['#b9764f', '#d59b70'], ['#9fa9ab', '#c5cbca']][r() * 6 | 0], halo = ['204,74,38', '196,92,40', '110,104,100', '92,88,86', '190,140,60'][r() * 5 | 0], lean = (r() - .4) * .5;
        if (bare) { x += w * .5; continue; } for (let i = 0; i < 7; i++) cloud(x + r() * w, y + 30 + r() * 90, 26 + r() * 34, halo); const n = 3 + (r() * 3 | 0), lw = w / n, L = Array.from({ length: n }, (_, i) => ({ x: x + lw * (i + .5), z: y + 58 + (r() - .5) * 20, w: lw * (1.25 + r() * .4), h: 88 + r() * 30, s: r() }));
        for (const l of L) { g.save(); g.translate(5, 7); g.fillStyle = ink; blob(l.x, l.z, l.w, l.h, lean); g.fill(); g.restore(); const q = g.createLinearGradient(0, l.z - 50, 0, l.z + 50); q.addColorStop(0, fill[1]); q.addColorStop(1, fill[0]); g.fillStyle = q; blob(l.x, l.z, l.w, l.h, lean); g.fill(); g.strokeStyle = ink; g.lineWidth = 5 + r() * 5; g.stroke(); g.save(); g.clip(); g.lineWidth = 2.5; g.globalAlpha = .55; for (let i = 0, m = 3 + r() * 6; i < m; i++) { const a = l.x - l.w / 2 + r() * l.w, e = l.z + (r() - .5) * l.h; g.beginPath(); g.moveTo(a, e); g.lineTo(a + 10 + r() * 16, e + 24 + r() * 30); g.stroke(); } g.restore();
          g.fillStyle = r() < .6 ? ink : `rgb(${halo})`; blob(l.x + (r() - .5) * l.w * .3, l.z + (r() - .5) * 26, l.w * (.12 + r() * .14), 16 + r() * 26, lean); g.fill(); g.strokeStyle = 'rgba(245,242,235,.75)'; g.lineWidth = 3; g.beginPath(); g.arc(l.x - l.w * .2, l.z - l.h * .22, 8 + r() * 8, 3.3, 4.8); g.stroke(); g.strokeStyle = ink; for (let i = 0, m = r() * 4 | 0; i < m; i++) { const a = l.x + (r() - .5) * l.w * .8, e = l.z + l.h * .35; g.lineWidth = 1.4 + r() * 1.6; g.beginPath(); g.moveTo(a, e); g.lineTo(a, e + 12 + r() * 34); g.stroke(); } }
        x += w * (.82 + r() * .22); }
      for (let i = 0; i < 9; i++) { let a = r() * 2048, e = y + 24 + r() * 80, d = r() * 6.28; g.strokeStyle = ['#1f1d1c', '#1f1d1c', '#8d2f24', '#c4652c', '#e2ded4', '#44506a'][r() * 6 | 0]; g.lineWidth = 2 + r() * 3; g.beginPath(); g.moveTo(a, e); for (let j = 0, m = 7 + r() * 9; j < m; j++) { d += (r() - .3) * 2.6; const s = 14 + r() * 24, cx2 = a + Math.cos(d) * s, cy2 = e + Math.sin(d) * s * .8; d += (r() - .2) * 1.8; a = cx2 + Math.cos(d) * s * .6 + 5; e = Math.max(y + 12, Math.min(y + 116, cy2 + Math.sin(d) * s * .6)); g.quadraticCurveTo(cx2, cy2, a, e); } g.stroke(); }
      for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(${['168,163,154', '190,184,172', '140,136,130'][r() * 3 | 0]},.72)`; g.fillRect(r() * 2048, y + r() * 60, 40 + r() * 70, 30 + r() * 60); }
      g.restore(); }
    // hanging signs
    g.fillStyle = '#23262a'; g.fillRect(0, 1120, 640, 190); g.strokeStyle = '#a02430'; g.lineWidth = 8; g.strokeRect(6, 1126, 628, 178); g.strokeStyle = '#fff'; g.lineWidth = 10; g.beginPath(); g.moveTo(46, 1262); for (let i = 0; i < 5; i++) { g.lineTo(46 + i * 18, 1262 - i * 19 - 19); g.lineTo(64 + i * 18, 1262 - i * 19 - 19); } g.stroke(); metroMark(g, 238, 1215, 130); g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = '500 88px Arial, sans-serif'; g.fillText('Salida', 330, 1220, 215); arrow(590, 1215, 58, -Math.PI / 4);
    g.fillStyle = '#103c2b'; g.fillRect(640, 1120, 330, 190); g.strokeStyle = '#cfe0d2'; g.lineWidth = 5; g.strokeRect(650, 1130, 310, 170); g.fillStyle = '#e6f2e8'; g.font = '700 66px Arial, sans-serif'; g.fillText('SALIDA', 662, 1218, 200); arrow(918, 1215, 62, -Math.PI / 2, '#e6f2e8');
    for (const [x, d] of [[970, Math.PI / 4], [1160, -Math.PI / 4]] as const) { g.fillStyle = '#eceeed'; g.fillRect(x, 1120, 190, 190); g.fillStyle = '#4c5a5c'; g.fillRect(x + 12, 1132, 166, 166); arrow(x + 95, 1215, 110, d); }
    for (const [x, n] of [[1350, '1'], [1699, '2']] as const) { g.fillStyle = '#2c5a66'; g.fillRect(x, 1120, 349, 190); g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = '500 33px Arial, sans-serif'; g.fillText('Vía', x + 86, 1146); g.fillText('Platform', x + 146, 1146); g.save(); g.translate(x + 174, 1236); g.rotate(Math.PI / 4); g.fillStyle = '#e8322f'; g.fillRect(-46, -46, 92, 92); g.restore(); g.textAlign = 'center'; g.font = '700 82px Arial, sans-serif'; g.fillStyle = '#fff'; g.fillText(n, x + 174, 1241); }
    g.fillStyle = '#eef0ee'; g.fillRect(0, 1310, 1500, 200); g.fillStyle = '#e5202a'; g.fillRect(0, 1310, 210, 200); emblem(g, 105, 1410, 76, '#ffffff', '#e5202a'); g.fillStyle = '#2b3a42'; g.textAlign = 'left'; g.font = '700 128px Arial, sans-serif'; g.fillText('Vallecas', 262, 1416); g.fillStyle = '#2b3a42'; g.font = '500 54px Arial, sans-serif'; g.fillText('Sierra de Guadalupe', 880, 1420, 440); metroMark(g, 1408, 1410, 130);
    g.fillStyle = '#b41229'; g.fillRect(1500, 1310, 548, 200); trainDisc(g, 1596, 1410, 72); metroMark(g, 1774, 1410, 170); emblem(g, 1950, 1410, 72, '#ffffff', '#c8202f'); g.fillStyle = '#e0562b'; g.fillRect(0, 1510, 420, 90); g.fillStyle = '#fff'; g.font = '700 38px Arial, sans-serif'; g.fillText('No atravesar las vías', 24, 1556, 372);
    // stained faces of the side platforms, 6 m by 1 m
    for (let k = 0; k < 2; k++) { const x = 420 + k * 814; g.save(); g.beginPath(); g.rect(x, 1510, 814, 130); g.clip(); g.fillStyle = '#a6a59e'; g.fillRect(x, 1510, 814, 130); for (let i = 0; i < 4; i++) { g.fillStyle = ['rgba(92,74,56,.5)', 'rgba(190,196,198,.4)', 'rgba(70,64,58,.3)'][r() * 3 | 0]; g.fillRect(x + i * 204, 1510, 202, 130); } for (let i = 0; i < 130; i++) { const X = x + r() * 814, L = 20 + r() * 110, q = g.createLinearGradient(0, 1510, 0, 1510 + L); q.addColorStop(0, `rgba(48,38,30,${.2 + r() * .4})`); q.addColorStop(1, 'rgba(48,38,30,0)'); g.fillStyle = q; g.fillRect(X, 1510, 2 + r() * 14, L); } g.fillStyle = '#4b463f'; for (let i = 0; i < 5; i++) g.fillRect(x + i * 203.5 - 1, 1510, 3, 130); g.fillStyle = 'rgba(40,32,26,.55)'; g.fillRect(x, 1510, 814, 5); g.restore(); }
    // posters behind the glass
    [['#7a1f24', '#f0c24a', 'TEATRO'], ['#13324a', '#d9e7ee', 'EL HOBBIT'], ['#f3f3ef', '#c8202f', 'Horarios'], ['#e9ecea', '#20509f', 'Plano']].forEach(([bg, fg, t], i) => { const x = i * 256; g.fillStyle = bg; g.fillRect(x, 1660, 256, 388); if (i < 2) { const q = g.createRadialGradient(x + 128, 1830, 10, x + 128, 1830, 150); q.addColorStop(0, fg); q.addColorStop(1, bg); g.fillStyle = q; g.fillRect(x + 12, 1720, 232, 250); } else { g.strokeStyle = '#8d989c'; g.lineWidth = 2; for (let y = 1740; y < 2020; y += 16) { g.beginPath(); g.moveTo(x + 20, y); g.lineTo(x + 236, y); g.stroke(); } } g.fillStyle = fg; g.textAlign = 'center'; g.font = '800 40px Arial, sans-serif'; g.fillText(t, x + 128, i < 2 ? 1998 : 1692, 230); });
  }, { repeat: false, aniso: 16 });
}
/** Platform surface by distance from the edge (5.2 m across): coping, brown-red warning strip, big worn slabs. */
const floorTex = () => canvasTex(1024, 1024, g => {
  const r = rng(5), M = 1024 / 5.2, box = (x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(x * M, y * M, w * M, h * M); }; box(0, 0, 5.2, 5.2, '#b7a78c');
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) box(1.15 + i * 2.05, j * 2.6, 2.05, 2.6, `rgba(${r() < .5 ? '120,108,92' : '214,200,176'},${.08 + r() * .16})`); for (let j = 0; j < 4; j++) box(0, j * 1.3, .75, 1.3, `rgba(${r() < .5 ? '110,106,98' : '206,192,168'},${.12 + r() * .15})`);
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${r() < .55 ? '92,82,70' : '240,234,222'},.12)`; const s = 1 + r() * 2.4; g.fillRect(r() * 1024, r() * 1024, s, s); } for (let i = 0; i < 26; i++) { const x = r() * 1024, y = r() * 1024, R = 20 + r() * 90, q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, `rgba(84,74,62,${.08 + r() * .16})`); q.addColorStop(1, 'rgba(84,74,62,0)'); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2); }
  box(.75, 0, .4, 5.2, '#a3584d'); for (let y = 0; y < 5.2; y += .065) for (let x = .78; x < 1.14; x += .06) { g.fillStyle = '#6d3431'; g.fillRect(x * M, y * M, 6, 6.5); g.fillStyle = '#b06a62'; g.fillRect(x * M + 1, y * M + 1, 3.5, 3.5); } for (let y = 0; y < 5.2; y += .4) box(.75, y, .4, .008, '#5b302d');
  for (const y of [0, 1.3, 2.6, 3.9]) box(0, y, .75, .014, '#5f594f'); for (const x of [.74, 1.15, 3.2]) box(x, 0, .014, 5.2, '#5f594f'); for (const y of [0, 2.6]) box(1.15, y, 4.05, .016, '#5a544a');
});
/** Materials of this station only. */
export const vallecasMats = (u: Uniforms): Record<string, THREE.Material> => { const a = atlas(), f = floorTex(), t = canvasTex(2048, 1280, g => r450Sheet(g as CanvasRenderingContext2D), { repeat: false, aniso: 16 }), S = (map: THREE.Texture, roughness: number, o: THREE.MeshStandardMaterialParameters = {}) => { const m = bake(new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness, ...o }), u); m.addEventListener('dispose', () => map.dispose()); return m; }; return { r450: S(t, .4), vsg: S(a, .55), vfl: S(f, .82, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }) }; };

const RING = (() => { // raised ring of the emblem, three quarters of a turn with square ends: x right, y up, front towards -z
  const make = (n: number) => { const p: number[] = [], N: number[] = [], uv: number[] = [], c: number[] = [], i: number[] = [], ri = .47, t = .16, q = (a: number[], b: number[], d: number[], e: number[], nn: (k: number) => number[]) => { const o = p.length / 3; [a, b, d, e].forEach((v, k) => { p.push(...v); N.push(...nn(k)); uv.push(0, 0); c.push(1, 1, 1); }); i.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    for (let k = 0; k < n; k++) { const A = Math.PI / 2 - k / n * Math.PI * 1.5, B = Math.PI / 2 - (k + 1) / n * Math.PI * 1.5, P = (a: number, r: number, z: number) => [-Math.cos(a) * r, Math.sin(a) * r, z]; // mirrored in x because the front looks towards -z
      q(P(A, ri, -t), P(B, ri, -t), P(B, 1, -t), P(A, 1, -t), () => [0, 0, -1]); q(P(B, 1, -t), P(A, 1, -t), P(A, 1, 0), P(B, 1, 0), j => { const a = j === 0 || j === 3 ? B : A; return [-Math.cos(a), Math.sin(a), 0]; }); q(P(A, ri, -t), P(B, ri, -t), P(B, ri, 0), P(A, ri, 0), j => { const a = j === 0 || j === 3 ? A : B; return [Math.cos(a), -Math.sin(a), 0]; }); }
    q([0, ri, -t], [0, ri, 0], [0, 1, 0], [0, 1, -t], () => [1, 0, 0]); q([ri, 0, -t], [1, 0, -t], [1, 0, 0], [ri, 0, 0], () => [0, 1, 0]); return { p, n: N, uv, c, i }; };
  return { hi: make(48), lo: make(15) };
})();

export function* vallecas(e: Env): Generator<void, void> {
  const { b, tf, q } = e, s = tf.s, h = .68, p = e.plats.find(x => x.island && Math.abs(x.mid(0) - tf.d(MID)) < 3); e.own = vallecasMats; if (!p) return; setFine(b, true); const F = q > 1;
  // the same calls in the reference frame: turning by half a turn keeps every face the right way round
  yield;
  const T = (v: P3): P3 => [tf.d(v[0]), v[1], tf.a(v[2])], quad = (m: string, A: P3, B: P3, D: P3, E: P3, o: Opt = {}) => b.quad(m, T(A), T(B), T(D), T(E), o), beam = (m: string, A: P3, B: P3, w: number, k: number, col: RGB, lit?: number) => b.beam(m, T(A), T(B), w, k, { col, lit }), pipe = (P: P3[], r: number, col: RGB, m = 'paint') => b.pipe(m, P.map(T), r, { col });
  yield;
  const box = (m: string, d: number, y: number, a: number, w: number, k: number, l: number, col: RGB, o: { lit?: number; us?: number; skip?: string } = {}) => b.box(m, tf.d(d), y, tf.a(a), w, k, l, { col, ...o }), rbox = (m: string, d: number, y: number, a: number, w: number, k: number, l: number, col: RGB, r?: number) => b.rbox(m, tf.d(d), y, tf.a(a), w, k, l, { col, r });
  yield;
  const sw = (m: string, f: Prof | ((a: number) => Prof), a0: number, a1: number, o: Parameters<typeof b.sweep>[4] = {}) => { const g = typeof f === 'function' ? f : () => f, [x, y] = tf.ra([a0, a1]); b.sweep(m, a => { const P = g(s > 0 ? a + (0 - tf.a(0)) : tf.a(0) - a); return s > 0 ? P.map(v => [tf.d(v[0]), v[1], v[2], v[3]] as Prof[number]) : P.map(v => [tf.d(v[0]), v[1], v[2], v[3]] as Prof[number]).reverse(); }, x, y, o); };
  yield;
  type Dr = 'N' | 'S' | 'W' | 'E'; const DIR: Record<Dr, 'L' | 'R' | 'F' | 'B'> = s > 0 ? { N: 'R', S: 'L', W: 'F', E: 'B' } : { N: 'L', S: 'R', W: 'B', E: 'F' }, face = (m: string, d: number, y: number, a: number, w: number, k: number, dir: Dr, o: Opt = {}) => b.panel(m, tf.d(d), y, tf.a(a), w, k, DIR[dir], o);
  yield;
  const pa = (a: number) => tf.a(a), L = (a: number) => (s > 0 ? p.L(pa(a)) : tf.d(0) - p.R(pa(a))), R = (a: number) => (s > 0 ? p.R(pa(a)) : tf.d(0) - p.L(pa(a))), M = (a: number) => (L(a) + R(a)) / 2, [E0, E1] = s > 0 ? [tf.d(0) + 0, 0] : [0, 0]; void E0; void E1;
  yield;
  const lamp = (d: number, y: number, a0: number, a1: number, i: number) => { const [x, z] = tf.ra([a0, a1]); b.addLamp({ d: tf.d(d), y, a0: x, a1: z, i }); }, busy = (a0: number, a1: number, d0: number, d1: number) => { const [x, z] = tf.ra([a0, a1]), [u, v] = tf.rd([d0, d1]); p.busy.push({ a0: x, a1: z, d0: u, d1: v }); }, gnd = (d: number, a: number) => e.ground(tf.d(d), tf.a(a));
  yield;
  const P0 = -119, P1 = 119, CAN: [number, number][] = [[-79.4, 6], [64, 88]], roofed = (a: number) => CAN.some(c => a > c[0] && a < c[1]);

  // ---- platform surface: from each edge inwards, darker under the canopies
  yield;
  { const W = 2.15, DK: RGB = [.6, .62, .63], cut = [P0 - .9, ...CAN.flat(), P1 + .9], u = (x: number) => x / 5.2, [lo, hi] = tf.ra([-119.9, 119.9]), c0 = (a: number) => Math.min(Math.max(a, s > 0 ? tf.ra([0, 0])[0] - 200 : -200), 200); void lo; void hi; void c0;
    const lim = tf.s > 0 ? [p.a0, p.a1] : [-p.a1 + tf.a(0), -p.a0 + tf.a(0)]; cut[0] = lim[0] + .02; cut[cut.length - 1] = lim[1] - .02;
    for (let i = 0; i + 1 < cut.length; i++) { const col: RGB = i % 2 ? DK : [1, 1, 1], y = h + .014, parts = cut[i] < ENC[1] && cut[i + 1] > ENC[1] ? [[cut[i], ENC[1]], [ENC[1], cut[i + 1]]] : [[cut[i], cut[i + 1]]]; for (const [x, z] of parts) { const inn = x >= ENC[0] - .1 && z <= ENC[1] + .1 ? W : 0;
      sw('vfl', a => [[L(a) + .0, y, 0], [L(a) + 1.2, y, u(1.2)], [M(a) - inn, y, u(M(a) - inn - L(a))]], x, z, { vs: 1 / 5.2, col }); sw('vfl', a => [[M(a) + inn, y, u(R(a) - M(a) - inn)], [R(a) - 1.2, y, u(1.2)], [R(a), y, 0]], x, z, { vs: 1 / 5.2, col }); } } }

  // ---- canopies: white columns in pairs, cross beams with knee braces, dark ribbed soffit, deep fascia
  yield;
  for (const [a0, a1] of CAN) {
    const big = a0 < 0, yi = h + 3.16, yo = h + 3.38, D = (a: number, g: number, t: number) => { const x0 = M(a) + g * 2.05, x1 = (g > 0 ? R(a) - .42 : L(a) + .42); return x0 + (x1 - x0) * t; }, z0 = a0 + (big ? .4 : 0);
    for (const g of [-1, 1]) {
      const P = (a: number, f: (t: number) => number, ts = [0, 1]): Prof => { const v = ts.map(t => [D(a, g, t), f(t), t * 2.4] as [number, number, number]); return g > 0 ? v : v.reverse(); }, Yb = (t: number) => yi + (yo - yi) * t, rev = (x: Prof) => [...x].reverse() as Prof;
      sw('corr', a => rev(P(a, Yb)), z0, a1, { col: SOFF, vs: 1.6, wall: true }); sw('paint', a => P(a, t => Yb(t) + .18), z0, a1, { col: rgb(0xc9ccca) });
      const fd = (a: number) => D(a, g, 1), fas = (o: number) => (a: number): Prof => { const x = fd(a) + g * o, v: Prof = [[x, yo - .12], [x, yo + .2]]; return (g > 0) === (o > 0) ? rev(v) : v; }; sw('paint', fas(.05), z0, a1, { col: WHITE }); sw('paint', fas(-.02), z0, a1, { col: IVORY }); sw('paint', a => { const v: Prof = [[fd(a) - g * .02, yo - .12], [fd(a) + g * .05, yo - .12]]; return g > 0 ? rev(v) : v; }, z0, a1, { col: IVORY }); sw('paint', a => { const v: Prof = [[fd(a) - g * .02, yo + .2], [fd(a) + g * .05, yo + .2]]; return g > 0 ? v : rev(v); }, z0, a1, { col: WHITE });
      for (const [a, k] of [[z0, -1], [a1, 1]] as const) { const v: P3[] = [[D(a, g, 0), yi - .02, a], [fd(a) + g * .05, yo - .12, a], [fd(a) + g * .05, yo + .2, a], [D(a, g, 0), yi + .2, a]]; if ((g > 0) === (k < 0)) quad('paint', v[0], v[1], v[2], v[3], { col: rgb(0x8d8272) }); else quad('paint', v[1], v[0], v[3], v[2], { col: rgb(0x8d8272) }); }
      // purlin with the light fittings, columns, beams and braces
      sw('paint', a => { const d = D(a, g, .55), y = Yb(.55); return [[d + .05, y], [d + .05, y - .1], [d - .05, y - .1], [d - .05, y]]; }, z0, a1, { col: IVORY }); lamp(D((a0 + a1) / 2, g, .5), yi - .1, a0, a1, 1.5);
      const n = Math.round((a1 - z0 - 1.6) / 6), st = (a1 - z0 - 1.6) / n; for (let i = 0; i <= n; i++) {
        const a = z0 + .8 + i * st, cd = M(a) + g * 2.42; column(b, tf.d(cd), h, pa(a), .14, yi - .02 - h, WHITE, 'paint', F ? 24 : q ? 10 : 6); if (!big || a > ENC[1]) busy(a - .3, a + .3, cd - .3, cd + .3);
        const y = (d: number) => { const t = (d - D(a, g, 0)) / (fd(a) - D(a, g, 0)); return Yb(t) - .12; }; beam('paint', [cd, y(cd), a], [fd(a) - g * .03, y(fd(a)) + .01, a], .12, .22, WHITE); if (q) beam('paint', [cd + g * .1, y(cd) - .52, a], [cd + g * .56, y(cd + g * .56) - .08, a], .06, .09, WHITE);
        if (i < n && q) { const m = a + st / 2, d = D(m, g, .55); box('paint', d, Yb(.55) - .19, m, .15, .08, 1.5, [1, 1, .96], { lit: 2.4 }); if (F && i % 3 === 1) rbox('paint', D(a, g, .62), Yb(.62) - .5, a, .2, .24, .13, rgb(0xb3a98e)); }
      }
    }
    // roof between the two wings: white band over the columns, flat deck above
    for (const g of [-1, 1]) { sw('paint', a => { const x = M(a) + g * 2.24, v: Prof = [[x, yi - .32], [x, yi + .78]]; return g > 0 ? v.reverse() as Prof : v; }, z0, a1, { col: IVORY }); sw('paint', a => { const x = M(a) + g * 2.16, v: Prof = [[x, yi - .32], [x, yi + .78]]; return g > 0 ? v : v.reverse() as Prof; }, z0, a1, { col: WHITE }); sw('paint', a => { const v: Prof = [[M(a) + g * 2.16, yi - .32], [M(a) + g * 2.24, yi - .32]]; return g > 0 ? v.reverse() as Prof : v; }, z0, a1, { col: IVORY }); }
    sw('paint', a => [[M(a) - 2.34, yi + .74], [M(a) - 2.34, yi + .86], [M(a) + 2.34, yi + .86], [M(a) + 2.34, yi + .74]], z0, a1, { col: rgb(0xd4d6d3) }); sw('corr', a => [[M(a) + 2.2, yi + .5, 0], [M(a) - 2.2, yi + .5, 4.4]], z0, a1, { col: rgb(0x8d9090), vs: 1.6, wall: true }); for (const [a, k] of [[z0, 'E'], [a1, 'W']] as [number, Dr][]) face('paint', M(a), yi + .35, a, 4.46, 1, k, { col: WHITE });
    if (big) { const [c0, c1] = [ENC[0] + .1, ENC[1]], y0 = yi + .86, y1 = yi + 1.66, n = q < 1 ? 8 : 24; for (const g of [-1, 1]) for (let i = 0; i < n; i++) { const a = c0 + (c1 - c0) * i / n, z = c0 + (c1 - c0) * (i + 1) / n, x = M(a) + g * 1.95, k = M(z) + g * 1.95; if (g > 0) quad('room', [x, y0, a], [k, y0, z], [k, y1, z], [x, y1, a], { col: [.4, .5, .4], lit: .5, uv: [i * 1.8, 3.2, i * 1.8 + 1.8, 2.4] }); else quad('room', [k, y0, z], [x, y0, a], [x, y1, a], [k, y1, z], { col: [.4, .5, .4], lit: .5, uv: [i * 1.8, 3.2, i * 1.8 + 1.8, 2.4] }); beam('paint', [x + g * .04, y0, a], [x + g * .04, y1, a], .07, .07, WHITE); }
      sw('paint', a => [[M(a) - 2.3, y1 - .02], [M(a) - 2.3, y1 + .24], [M(a) + 2.3, y1 + .24], [M(a) + 2.3, y1 - .02], [M(a) - 2.3, y1 - .02]], c0, c1, { col: rgb(0xd9dbd8) }); for (const [a, k] of [[c0, 'E'], [c1, 'W']] as [number, Dr][]) { face('paint', M(a), (y0 + y1) / 2, a, 3.96, y1 - y0, k, { col: IVORY }); face('paint', M(a), y1 + .11, a, 4.6, .26, k, { col: WHITE }); } }
    if (a0 > 0 || q) { const [x, z] = tf.ra(big ? [ENC[1] + 1, a1] : [a0, a1]); e.covers.push({ p, a0: x + .5, a1: z - .5, y: yi + .3 }); }
  }

  // ---- glazed stair hall in the middle of the platform
  yield;
  const HOLES: [number, number, 1 | -1][] = [[-70.6, -59.6, -1], [-54.4, -43.4, 1]], DOORS: [number, number][] = [[-58.6, -55.4], [-39.6, -37.2]], hw = 1.98;
  yield;
  { const [E0, E1] = ENC, top = h + 2.82, mid = h + 1.18, step = q < 1 ? 5.4 : 1.8;
    busy(E0 - 2.5, E1 + .2, M(-57) - 2.2, M(-57) + 2.2);
    for (const g of [-1, 1]) {
      const n = Math.round((E1 - E0) / step), x = (a: number) => M(a) + g * 2.15; for (let i = 0; i <= n; i++) {
        const a = E0 + (E1 - E0) * i / n, z = a + (E1 - E0) / n, m = (a + z) / 2, open = DOORS.some(d => m > d[0] && m < d[1]); beam('paint', [x(a), h, a], [x(a), top, a], .07, i % 3 ? .05 : .13, i % 3 ? rgb(0x4e5a5a) : WHITE); if (i === n || open) continue;
        const o: [P3, P3, P3, P3] = g > 0 ? [[x(a), h + .05, a], [x(z), h + .05, z], [x(z), top, z], [x(a), top, a]] : [[x(z), h + .05, z], [x(a), h + .05, a], [x(a), top, a], [x(z), top, z]]; quad('glass', ...o, { col: rgb(0x86cdb2) });
        for (const [y, k] of [[mid, .13], [h + .02, .09]]) beam('paint', [x(a), y, a], [x(z), y, z], .08, k, WHITE); if (F && i % 2) quad('glass', ...(o.map(v => [v[0] - g * .35, v[1], v[2]]) as [P3, P3, P3, P3]), { col: rgb(0xb5dccb) });
      }
      for (const [d0, d1] of DOORS) { const m = (d0 + d1) / 2, k = E0 + Math.round((m - E0) / step) * step; void k; beam('paint', [x(m), h + 2.3, d0 - .2], [x(m), h + 2.3, d1 + .2], .1, .12, WHITE); }
      // signs in front of the way in
      if (q) for (const a of [-60.8, -34.6]) { const d = x(a) + g * 1.3, y = h + 2.36; for (const k of ['E', 'W'] as Dr[]) { face('vsg', d, y, a + (k === 'E' ? -.045 : .045), 1.18, .35, k, { uv: V.exit, lit: 1.1 }); face('vsg', d - g * .2, y + .38, a + (k === 'E' ? -.03 : .03), .52, .3, k, { uv: V.salida, lit: 1.2 }); } box('paint', d, y - .175, a, 1.18, .35, .08, C.dark); box('paint', d - g * .2, y + .23, a, .52, .3, .05, C.dark); for (const o of [-.5, .5]) pipe([[d + o, y + .17, a], [d + o, h + 3.2, a]], .012, C.dark); }
    }
    for (const a of [E0, E1]) { for (const d of [-2.15, 2.15]) beam('paint', [M(a) + d, h, a], [M(a) + d, h + 3.1, a], .16, .16, WHITE); } face('paint', M(E0), (h + top + .3) / 2 + .2, E0 + .02, 4.2, top + .3 - h + .4, 'E', { col: WHITE }); face('paint', M(E0), (h + top) / 2 + .2, E0 + .06, 4.2, top - h + .4, 'W', { col: IVORY });
    lamp(M(-57), h + 3.3, E0, E1, 1.9); if (q) for (let a = E0 + 3; a < E1; a += 6) box('paint', M(a), h + 3.5, a, .16, .07, 2.4, [1, 1, .96], { lit: 2.4 });
    // two flights down from the landing, each beside an escalator
    for (const [a0, a1, dir] of HOLES) { const m = M((a0 + a1) / 2), [x, z] = tf.ra([a0, a1]), [u, v] = tf.rd([m - hw, m + hw]); p.holes.push({ a0: x, a1: z, d0: u, d1: v }); const st = dir > 0 ? a0 : a1, len = (h - G) * 1.75, end = st + dir * len, wl = rgb(0xc9c8c1);
      for (const [d, w, col] of [[m - 1.02, 1.7, undefined], [m + .72, .78, rgb(0x4a4e51)], [m + 1.55, .78, rgb(0x4a4e51)]] as [number, number, RGB | undefined][]) stairs(b, tf.d(d), pa(end), (-dir * s) as 1 | -1, G, h, w, { rail: !col && q > 0, under: true, col, glass: false });
      if (q) for (const d of [m + .28, m + 1.13, m + 1.97]) { quad('glass', [d, h + .05, st], [d, G + .05, end], [d, G + 1, end], [d, h + 1, st], { col: rgb(0xa9c4c2) }); beam('paint', [d, h + .98, st - dir * .5], [d, h + .98, st], .09, .07, C.black); beam('paint', [d, h + .98, st], [d, G + .98, end], .09, .07, C.black); }
      const lo = Math.min(a0, a1), hi = Math.max(a0, a1); quad('plaster', [m - hw, G, lo], [m - hw, G, hi], [m - hw, h, hi], [m - hw, h, lo], { col: wl, uv: [0, 0, 3, 1.5] }); quad('plaster', [m + hw, G, hi], [m + hw, G, lo], [m + hw, h, lo], [m + hw, h, hi], { col: wl, uv: [0, 0, 3, 1.5] }); const f = dir > 0 ? hi : lo; face('plaster', m, (h - 1.2 + h) / 2, f, hw * 2, 1.2, dir > 0 ? 'E' : 'W', { col: wl }); quad('gran', [m - hw, G, lo - 4], [m + hw, G, lo - 4], [m + hw, G, hi + 4], [m - hw, G, hi + 4], { col: rgb(0x9b9a95), uv: [0, 0, 1.6, 7] });
      for (const g of [-1, 1]) { pipe([[m + g * (hw - .02), h + 1, lo], [m + g * (hw - .02), h + 1, hi]], .024, STEEL); } face('glass', m, h + .55, f, hw * 2, 1, 'E', { col: C.glass }); pipe([[m - hw, h + 1.06, f], [m + hw, h + 1.06, f]], .026, STEEL); }
  }

  // ---- the red tower: three by seven panels a side with dark joints, grey plinth and the ring on three faces
  yield;
  { const W = 2.7, H = 6.5, y0 = h + .42, a = TOWER, d = M(a), row = H / 7, cols = [0, .145, .855, 1]; busy(a - 1.9, a + 1.9, d - 1.9, d + 1.9);
    rbox('stone', d, h, a, W + .14, .43, W + .14, rgb(0x7d8588), .02); box('paint', d, y0, a, W - .06, H, W - .06, JOINT); rbox('paint', d, y0 + H - .01, a, W + .04, .07, W + .04, DEEP, .02); b.addLamp({ d: tf.d(d), y: h + 6, a0: pa(a), a1: pa(a), i: .5 });
    const put = (u0: number, u1: number, y: number, k: number, dir: Dr, i: number) => { const g = .018, w = (u1 - u0) * W - g * 2, m = ((u0 + u1) / 2 - .5) * W, t = .045, c = 1 - ((i * 7) % 5) * .018, col: RGB = [RED[0] * c, RED[1] * c, RED[2] * c], o = W / 2 - .03 + t / 2; if (dir === 'E' || dir === 'W') rbox('paint', d + m, y + g, a + (dir === 'W' ? o : -o), w, k - g * 2, t, col, .012); else rbox('paint', d + (dir === 'N' ? o : -o), y + g, a + m, t, k - g * 2, w, col, .012); };
    for (const dir of ['E', 'N', 'S', 'W'] as Dr[]) for (let i = 0; i < 7; i++) for (let k = 0; k < 3; k++) put(cols[k], cols[k + 1], y0 + i * row, row, dir, i * 3 + k);
    const ry: Record<Dr, number> = { W: 0, E: Math.PI, N: -Math.PI / 2, S: Math.PI / 2 }, ey = y0 + row * 5; for (const dir of ['E', 'N', 'S'] as Dr[]) { const o = W / 2 + .1, v: P3 = dir === 'E' ? [d, ey, a - o] : dir === 'N' ? [d + o, ey, a] : [d - o, ey, a]; b.add('paint', F ? RING.hi : RING.lo, tf.d(v[0]), v[1], pa(v[2]), { ry: ry[dir] + (s < 0 ? Math.PI : 0), sc: [.92, .92, 1], col: rgb(0xe9e8df), lit: .28 }); }
    for (const [o, uv] of [[-1.14, V.downR], [1.14, V.downL]] as [number, UV][]) { const x = d - o; face('vsg', x, y0 + row * 3.42, a - W / 2 - .06, .36, .36, 'E', { uv, lit: .5 }); box('paint', x, y0 + row * 3.42 - .18, a - W / 2 - .035, .36, .36, .04, WHITE); } }

  // ---- a double-deck set waiting at the other face of the platform, away from the player's track and the one that oncoming trains use
  yield;
  if (q) { const d = -13.45, a = -30, at = (v: P3): P3 => [v[0] + d, v[1], v[2] + a]; r450({ quad: (m, A, B, D, E, o) => quad(m, at(A), at(B), at(D), at(E), o.uv ? { ...o, uv: [o.uv[0], 1 - o.uv[3], o.uv[2], 1 - o.uv[1]] } : o), box: (x, y, z, w, k, l, col) => box('paint', d + x, y, a + z, w, k, l, col), pipe: (P, k, col) => pipe(P.map(at), k, col) }, F); }

  // ---- lamps with two white globes, posts with the name of the station, track signs
  yield;
  const globe = latheT(Array.from({ length: F ? 13 : 7 }, (_, i): [number, number] => { const t = Math.PI * i / (F ? 12 : 6); return [Math.sin(t) * .2, .2 - Math.cos(t) * .2]; }), F ? 20 : 8), light = (a: number, sign?: number) => { const d = M(a), y = h + 3.95; busy(a - .3, a + .3, d - .3, d + .3); column(b, tf.d(d), h, pa(a), .055, 3.95, WHITE, 'paint', F ? 14 : 6); rbox('paint', d, h, a, .24, .03, .24, STEEL); pipe([[d - .34, y - .06, a], [d + .34, y - .06, a]], .03, WHITE); for (const g of [-1, 1]) { b.add('paint', globe, tf.d(d + g * .34), y - .02, pa(a), { col: rgb(0xf4f3ec), lit: 1.7 }); if (F) column(b, tf.d(d + g * .34), y - .08, pa(a), .08, .08, rgb(0x8c6f4a), 'paint', 12); } lamp(d, y, a, a, 2.4);
    if (sign && q) for (const g of [-1, 1]) { const x = d + g * .52, uv = V.via[g > 0 ? 0 : 1]; box('paint', x, h + 2.75, a, .9, .52, .05, rgb(0x2c5a66)); for (const k of ['E', 'W'] as Dr[]) face('vsg', x, h + 3.01, a + (k === 'E' ? -.03 : .03), .9, .5, k, { uv, lit: .8 }); } };
  yield;
  for (let a = -113.4, i = 0; a < -90; a += 14.1, i++) light(a, +(i === 1)); for (let a = 14, i = 0; a < 116; a += q ? 12.5 : 25, i++) if (!roofed(a)) light(a, +(i % 4 === 1));
  yield;
  const names = (a: number) => { const d = M(a); busy(a - 3.2, a + 3.2, d - .3, d + .3); for (const o of [-2.6, 0, 2.6]) { column(b, tf.d(d), h, pa(a + o), .085, 3.05, STEEL, 'metal', F ? 20 : 8); if (!q) continue; for (const y of [.02, .62, 1.9, 2.55]) column(b, tf.d(d), h + y, pa(a + o), y < .1 ? .16 : .092, y < .1 ? .05 : .2, C.black, 'paint', F ? 20 : 8); for (const g of [-1, 1]) face('paint', d + g * .089, h + 1.36, a + o, .05, 1.05, g > 0 ? 'N' : 'S', { col: rgb(0xe23b2e), lit: .2 }); }
    box('paint', d, h + 2.5, a, .07, .62, 5.4, WHITE); for (const g of ['N', 'S'] as Dr[]) face('vsg', d + (g === 'N' ? .042 : -.042), h + 2.81, a, 5.3, .58 * 1.05, g, { uv: V.name, lit: .8 }); };
  yield;
  names(-91.5); names(-107); for (const a of [20.2, 45.2, 95.2]) names(a);

  // ---- viaduct: deck, side platforms with their railings, walls, and the curved front under each side
  yield;
  const ends: [number, number] = [-128, -24.5]; for (const [a0, a1, k] of [[ends[0], -74, 1.2], [-74, -40, 7.2], [-40, ends[1], 1.2]]) box('conc', (N_EDGE + S_EDGE) / 2, -1.62, (a0 + a1) / 2, N_EDGE - S_EDGE - k, .66, a1 - a0, rgb(0x8f8271), { us: .25 });
  yield;
  for (const g of [1, -1]) {
    const edge = g > 0 ? N_EDGE : S_EDGE, D = (o: number) => edge - g * o, TA: [number, number] = [-101, 112], face0 = g > 0 ? 3.75 + 1.68 : -17.6 - 1.68, OUT: Dr = g > 0 ? 'N' : 'S', IN: Dr = g > 0 ? 'S' : 'N', dirP = (P: Prof): Prof => (g > 0 ? P : [...P].reverse()), yT = .6;
    // side platform: worn top, stained panels towards the track
    sw('conc', dirP([[face0 - g * .05, yT - .16], [face0 - g * .05, yT], [D(1.6), yT], [D(.1), yT]]), TA[0], TA[1], { col: rgb(0xc2b8a5), vs: .25 }); sw('conc', dirP([[face0 + g * .05, yT - .16], [face0 - g * .05, yT - .16]]), TA[0], TA[1], { col: SOFF }); const nq = Math.round((TA[1] - TA[0]) / 6); for (let i = 0; i < nq; i++) { const a = TA[0] + (i + .5) * (TA[1] - TA[0]) / nq; face('vsg', face0 + g * .05, yT - .16 - .68, a, (TA[1] - TA[0]) / nq + .01, 1.36, IN, { uv: V.stain[i % 2] }); if (q && i % 6 === 2) face('vsg', face0 - g * .06, yT - .1, a, .72, .155, IN, { uv: V.warn, lit: .3 }); }
    for (const [a, k] of [[TA[0], 'E'], [TA[1], 'W']] as [number, Dr][]) face('conc', (face0 + D(.1)) / 2, -.2, a, Math.abs(D(.1) - face0), 1.6, k, { col: WALL });
    // walls down to the street: plain concrete with joints, red cladding round the hall
    const wall = (a0: number, a1: number, red: boolean) => { const o = red ? .5 : .18, n = Math.max(1, Math.round((a1 - a0) / (red ? 2.4 : 6))), w = (a1 - a0) / n; for (let i = 0; i < n; i++) { const a = a0 + (i + .5) * w, lo = Math.min(gnd(D(-.6), a - w / 2), gnd(D(-.6), a + w / 2), -1) - .7, y1 = red ? .04 : yT - .16; if (red) { face('paint', D(o + .03), (lo + y1) / 2, a, w, y1 - lo, OUT, { col: JOINT }); for (const [u, v, c] of [[lo, -1.42, DEEP], [-1.38, y1, CLAD]] as [number, number, RGB][]) face('paint', D(o), (u + v) / 2, a, w - .03, v - u, OUT, { col: c }); } else { face('conc', D(o), (lo + y1) / 2, a, w + .01, y1 - lo, OUT, { col: WALL, uv: [i * 1.5, 0, i * 1.5 + 1.5, (y1 - lo) * .25] }); if (q) box('paint', D(o - .005), lo, a - w / 2, .02, y1 - lo, .035, rgb(0x6f706c)); } } };
    const deck: [number, number] = [-104, -26]; wall(-128, -104, false); wall(-104, -92, true); wall(-26, -17, true); wall(-17, 118, false);
    for (const [a0, a1] of [[-92, -74], [-40, -26]]) { face('paint', D(.5), -.78, (a0 + a1) / 2, a1 - a0, 1.64, OUT, { col: CLAD }); face('paint', D(.6), -.78, (a0 + a1) / 2, a1 - a0, 1.64, IN, { col: DEEP }); } void deck;
    // edge of the slab, then the railing with its panels
    sw('conc', dirP([[D(.6), .0], [D(0), .0], [D(0), yT + .04], [D(.22), yT + .04], [D(.22), yT - .02]].reverse() as Prof), -128, 118, { col: CONC, vs: .25, wall: true });
    const rl = -128, rh = 118, rn = Math.round((rh - rl) / (q ? 1.64 : 4.92)), rw = (rh - rl) / rn, x = D(.12); for (let i = 0; i <= rn; i++) { const a = rl + i * rw, hall = a > -104 && a < -22; if (i % (q ? 1 : 2) === 0) box('paint', x, yT, a, .06, 1.16, .05, WHITE); if (i === rn) break; const m = a + rw / 2, y = yT + .62, k = V.graf[(Math.floor(i / 9) + (g > 0 ? 0 : 2)) % 4], u0 = k[0] + (k[2] - k[0]) * (i % 9) / 9, uv: UV = [u0, k[1], u0 + (k[2] - k[0]) / 9, k[3]];
      if (hall || (i * 7 >> 3) % 5 === 0) { face('vsg', x + g * .012, y, m, rw - .07, .86, OUT, { uv }); face('vsg', x - g * .012, y, m, rw - .07, .86, IN, { uv }); } else { face('mesh', x, y, m, rw - .07, .86, OUT, { col: rgb(0xe3e0da), uv: [0, 0, rw, .86] }); face('glass', x, y, m, rw - .07, .86, OUT, { col: rgb(0xd9d4cb) }); } }
    for (const [y, w] of [[yT + 1.16, .07], [yT + .16, .05]]) sw('paint', [[x - .03, y - w], [x - .03, y], [x + .03, y], [x + .03, y - w], [x - .03, y - w]], rl, rh, { col: WHITE }); if (q) b.tube('paint', () => tf.d(x - g * .14), yT + .06, ...tf.ra([TA[0], TA[1]]), .035, { col: rgb(0xc09a4c) });
    // street front
    const c0 = edge - g * (.5 + R0), at = (X: number, y: number, o = 0): P3 => [c0 + g * Math.sqrt((R0 + o) ** 2 - X * X), y, HALL + g * X], N = q < 1 ? 12 : q < 2 ? 24 : 56, arc = (m: string, x0: number, x1: number, y0: number, y1: number, o: number, op: Opt = {}, sub = 1) => { const n = Math.max(1, Math.ceil((x1 - x0) / (HW * 2) * N * sub)), uv = op.uv; for (let i = 0; i < n; i++) { const u = x0 + (x1 - x0) * i / n, v = x0 + (x1 - x0) * (i + 1) / n; quad(m, at(u, y0, o), at(v, y0, o), at(v, y1, o), at(u, y1, o), { ...op, uv: uv && [uv[0] + (uv[2] - uv[0]) * i / n, uv[1], uv[0] + (uv[2] - uv[0]) * (i + 1) / n, uv[3]] }); } }, bar = (X: number, y0: number, y1: number, w: number, t: number, col: RGB, o = .03) => { const u = at(X, y0, o), v = at(X, y1, o); beam('paint', u, v, t, w, col); }, hor = (y: number, x0: number, x1: number, k: number, t: number, col: RGB, o = .03) => { const n = Math.max(1, Math.ceil((x1 - x0) / (HW * 2) * N)); for (let i = 0; i < n; i++) beam('paint', at(x0 + (x1 - x0) * i / n, y, o), at(x0 + (x1 - x0) * (i + 1) / n, y, o), t, k, col); };
    const sill = G + .03, t1 = G + 1.12, t2 = G + 2.3, hd = G + 3.42, sg = G + 4.87, DW = 2.2, dk = rgb(0x2e3436);
    if (g < 0) { lamp(D(3.6), -.5, HALL - 9, HALL + 9, 1.2);
    arc('room', -HW, -DW, sill, hd, -.32, { col: [.42, .6, .42], uv: [0, 3.4, 7.6, 0], lit: .55 }); arc('room', DW, HW, sill, hd, -.32, { col: [.42, .6, .42], uv: [12, 3.4, 19.6, 0], lit: .55 }); arc('room', -DW, DW, sill, hd, -1.6, { col: [.42, .6, .42], uv: [7.6, 3.4, 12, 0], lit: .55 });
    for (const [x0, x1, y0, y1] of [[-HW, -DW, sill, hd], [DW, HW, sill, hd], [-DW, DW, t2, hd]]) { arc('glass', x0, x1, y0, y1, 0, { col: rgb(0x26302f) }); if (q) arc('glass', x0, x1, y0, y1, -.06, { col: rgb(0x1c2423) }); } arc('paint', -HW, HW, hd, sg, .1, { col: IVORY }); arc('vsg', -HW, 0, hd, sg, .125, { uv: V.blue, lit: .75 }); arc('vsg', 0, HW, hd, sg, .125, { uv: V.white, lit: .75 }); hor(hd - .02, -HW, HW, .07, .16, WHITE, .06); arc('paint', -HW, HW, sg, .04, .02, { col: CLAD }); if (q) for (let X = -8.4; X < HW; X += 2.8) bar(X, sg, .04, .02, .02, JOINT);
    for (const X of [-HW, -8.6, -5.4, -DW, DW, 5.4, 8.6, HW]) bar(X, sill - .3, hd, .15, .13, WHITE, .05); hor(t2, -HW, HW, .1, .12, WHITE, .05); for (const [u, v] of [[-HW, -DW], [DW, HW]]) { hor(t1, u, v, .055, .09, WHITE); hor(sill, u, v, .12, .13, WHITE); }
    if (q) { for (const X of [-7, -3.8, 3.8, 7]) bar(X, sill, t2, .035, .05, dk); for (let X = -9.2; X < HW; X += 1.07) bar(X, t2, hd, .035, .05, dk); }
    for (const X of [-.73, .73]) bar(X, sill, t2, .1, .1, WHITE, .04); for (const X of [-2.08, -.85, -.61, .61, .85, 2.08]) { const u = at(X, sill, 0), v = at(X, sill, -1.05), k: P3 = [v[0], t2 - .06, v[2]], z: P3 = [u[0], t2 - .06, u[2]]; quad('glass', u, v, k, z, { col: rgb(0x708883) }); beam('paint', v, k, .045, .045, dk); beam('paint', u, z, .045, .045, dk); beam('paint', z, k, .045, .06, dk); }
    for (const [X, i] of [[-6.3, 0], [6.3, 1], [-9.1, 2], [4.5, 3]]) { const A = at(X - .55, sill + .62, -.06), B = at(X + .55, sill + .62, -.06), up = (v: P3): P3 => [v[0], v[1] + 1.6, v[2]]; quad('vsg', A, B, up(B), up(A), { uv: V.post[i], lit: .7 }); }
    } else { arc('paint', -HW, HW, G - .5, .02, -.03, { col: JOINT }); const n = q < 1 ? 5 : 8, w = HW * 2 / n, BRICK = rgb(0x9a4434); for (let i = 0; i < n; i++) for (const [u, v, c] of [[G - .5, G + 1.6, BRICK], [G + 1.63, sg - .4, BRICK], [sg - .37, .02, CLAD]] as [number, number, RGB][]) arc('paint', -HW + i * w + .02, -HW + (i + 1) * w - .02, u, v, .02, { col: c }); if (q) for (const X of [-5.6, 5.6]) arc('paint', X - .9, X + .9, G, G + 2.2, .04, { col: rgb(0x4a4f52) }); }
    // clad walls beside the arc, set back under the slab, and the soffit in front of them
    const wd = at(HW, 0)[0], sof = (a0: number, a1: number) => quad('conc', [D(.02), 0, g > 0 ? a0 : a1], [D(4.8), 0, g > 0 ? a0 : a1], [D(4.8), 0, g > 0 ? a1 : a0], [D(.02), 0, g > 0 ? a1 : a0], { col: rgb(0x8a7f74), uv: [0, 0, 1.2, 6] }); sof(-74, -40);
    for (const [x0, x1] of [[-17, -HW], [HW, 17]]) { const n = 3, w = (x1 - x0) / n; for (let i = 0; i < n; i++) { const X = x0 + (i + .5) * w, a = HALL + g * X; face('paint', wd - g * .03, -2.6, a, w, 5.3, OUT, { col: JOINT }); for (const [u, v, c] of [[G - .3, t2, DEEP], [t2, hd, DEEP], [hd, sg, CLAD], [sg, .02, CLAD]] as [number, number, RGB][]) face('paint', wd, (u + v) / 2, a, w - .03, v - u - .03, OUT, { col: c }); } if (x0 > 0 && g < 0) face('vsg', wd + g * .02, (hd + sg) / 2, HALL + g * 13.2, 3.9, 1.42, OUT, { uv: V.pict, lit: .7 }); }
    // paving in front, large grey slabs with darker courses
    { const o0 = -.02, n = q < 1 ? 4 : 9, dep = 9.5; for (let i = 0; i < 12; i++) for (let j = 0; j < n; j++) { const X0 = -17 + i * 34 / 12, X1 = X0 + 34 / 12, near = (X: number) => (Math.abs(X) < HW ? at(X, 0)[0] - g * o0 : wd), far = D(-dep), y = (d: number, a: number) => Math.max(gnd(d, a), G - .12) + .045, pt = (X: number, k: number): P3 => { const u = near(X), d = u + (far - u) * k / n, a = HALL + g * X; return [d, y(d, a), a]; }, dark = i === 3 || i === 8 || j === 3; quad('pave', pt(X1, j), pt(X0, j), pt(X0, j + 1), pt(X1, j + 1), { col: dark ? rgb(0x625f5d) : rgb(0x8c8882), uv: [0, 0, 1.18, 1.18] }); } const [x, z] = tf.ra([HALL - 17, HALL + 17]), [u, v] = tf.rd(g > 0 ? [wd, D(-dep)] : [D(-dep), wd]); void x; void z; void u; void v; }
    // totem and bollards on the forecourt
    { const d = D(-7), a = HALL + g * 8.6, y = gnd(d, a); box('paint', d, y - .3, a, .5, .5, 1.3, C.dark); box('paint', d, y + .2, a, .3, 4.1, 1.06, [.9, .032, .05], { lit: .25 }); for (const k of ['N', 'S'] as Dr[]) { face('sign', d + (k === 'N' ? .156 : -.156), y + 3.7, a, .98, .98, k, { uv: U.mark, lit: 1 }); face('sign', d + (k === 'N' ? .156 : -.156), y + 1.7, a, .84, 1.29, k, { uv: U.zone, lit: .8 }); } if (q) for (let X = -14; X <= 14; X += 2.8) { const D1 = D(-9.4), A = HALL + g * X, Y = gnd(D1, A); column(b, tf.d(D1), Y - .1, pa(A), .06, 1.05, C.dark, 'paint', F ? 12 : 6); } }
  }
  // abutments across the two streets, and the body of the hall between them
  yield;
  for (const [a, k] of [[-92, 'W'], [-74, 'E'], [-40, 'W'], [-26, 'E']] as [number, Dr][]) { const m = (N_EDGE + S_EDGE) / 2, w = N_EDGE - S_EDGE - 1.2; face('conc', m, -3.5, a, w, 5, k, { col: rgb(0x9b9890), uv: [0, 0, w * .25, 1.25] }); }
  yield;
  setFine(b, true);
}
