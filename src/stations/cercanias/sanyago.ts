import { type P3, type RGB, type Tmpl, rgb, rng } from './geo';
import * as THREE from 'three';
import { LU, U } from './signs';
import { bake, canvasTex } from './tex';
import type { Env } from './furnish';
import { type Word, area, nw, word } from './noroeste';
import { rodT } from './west';
import { adifLogo } from '../../world/screens';

/*
 * San Yago. Two side platforms on a straight between Villalba and El Escorial, among holm oaks and dry grass. The outline of the low white
 * building, the shelter and the length of the platforms (257 m) follow the open map; the building, the bench, the clock, the signs, the
 * green steel fences and the works at the far end follow photographs. Heights and depths are estimated from them.
 * Reference frame: C-8a towards El Escorial (a ahead, d right).
 */
type Tools = ReturnType<typeof nw>; type G2 = CanvasRenderingContext2D;
const ring = (n: number, z: number[], uv: boolean): Tmpl => { const t: Tmpl = { p: [], n: [], uv: [], c: [], i: [] }, u = LU.clock; if (uv) { t.p.push(0, 0, 0); t.n.push(0, 0, 1); t.uv.push((u[0] + u[2]) / 2, 1 - (u[1] + u[3]) / 2); t.c.push(1, 1, 1); } for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), o = t.p.length / 3; for (const y of z) { t.p.push(c, s, y); t.n.push(uv ? 0 : c, uv ? 0 : s, uv ? 1 : 0); t.uv.push(u[0] + (u[2] - u[0]) * (.5 + c * .5), 1 - (u[1] + (u[3] - u[1]) * (.5 - s * .5))); t.c.push(1, 1, 1); } if (i) uv ? t.i.push(0, o - 1, o) : t.i.push(o - 2, o - 1, o, o - 1, o + 1, o); } return t; };
const drumT = ring(32, [.1, -.1], false), dialT = ring(32, [0], true);
/** Round station clock with a steel rim, read from both ends of the platform. */
export function roundClock(w: Tools, d: number, y: number, a: number, r: number, rim: RGB) { w.add('metal', drumT, d, y, a, { sc: [r * 1.09, r * 1.09, 1], col: rim }); for (const s of [0, Math.PI]) w.add('led', dialT, d, y, a + (s ? -.102 : .102) * -1, { ry: s, sc: [r, r, 1], col: [.95, .97, 1], lit: 1.1 }); }
/** Square lattice mast. */
export function lattice(w: Tools, d: number, a: number, y0: number, h: number, wd: number, col: RGB, tip = wd, bay = wd * 1.25) { const n = Math.max(2, Math.round(h / bay)), at = (k: number, x: number, z: number): P3 => { const t = k / n, s = (wd + (tip - wd) * t) / 2; return [d + x * s, y0 + h * t, a + z * s]; }, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (const [x, z] of C) w.beam('paint', at(0, x, z), at(n, x, z), wd * .11, wd * .11, col); if (!w.F && n > 24) return; for (let k = 0; k < n; k++) C.forEach(([x, z], i) => { const [X, Z] = C[(i + 1) % 4], f = (k + i) % 2; w.beam('paint', at(k + f, x, z), at(k + 1 - f, X, Z), wd * .05, wd * .05, col); }); }
/** Spray-paint lettering: fat outlined letters, plain tags between them. */
export function spray(g: G2, x: number, y: number, W: number, H: number, seed: number, cols: string[]) { const r = rng(seed), A = 'SKRTOEAZNBCMUVXGH'; g.save(); g.beginPath(); g.rect(x, y, W, H); g.clip(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; for (let X = x + H * .4, i = 0; X < x + W - H * .5; i++) { const n = 3 + (r() * 3 | 0), big = i % 3 !== 1, c = cols[(r() * cols.length) | 0], c2 = cols[(r() * cols.length) | 0], px = H * (big ? .92 : .42), tilt = (r() - .5) * .1; for (let k = 0; k < n; k++) { g.save(); g.translate(X, y + H * (big ? .54 : .35 + r() * .3) + (r() - .5) * H * .08); g.rotate(tilt + (r() - .5) * .28); g.transform(1, 0, -.18, 1, 0, 0); g.scale(big ? 1.05 : .8, 1); const t = A[(r() * A.length) | 0]; if (big) { g.font = `900 ${px}px "Arial Black", Impact, Arial, sans-serif`; g.lineWidth = H * .2; g.strokeStyle = '#1d2026'; g.strokeText(t, 0, 0); const q = g.createLinearGradient(0, -px / 2, 0, px / 2); q.addColorStop(0, c); q.addColorStop(1, c2); g.lineWidth = H * .09; g.strokeStyle = '#e9e9e4'; g.strokeText(t, 0, 0); g.fillStyle = q; g.fillText(t, 0, 0); } else { g.font = `italic 700 ${px}px "Comic Sans MS", cursive, sans-serif`; g.fillStyle = c; g.fillText(t, 0, 0); } g.restore(); X += px * (big ? .74 : .5); } X += H * (.6 + r() * 1.8); } g.restore(); }
/** Red board of the ban on crossing, in both languages, with the crossed-out walker at each end. */
export function noCross(g: G2, x: number, y: number, W: number, H: number) { g.fillStyle = '#c3202b'; g.fillRect(x, y, W, H); const man = (X: number) => { const Y = y + H / 2, k = H / 120; g.fillStyle = '#fff'; g.beginPath(); g.arc(X, Y, 44 * k, 0, 7); g.fill(); g.strokeStyle = '#c3202b'; g.lineWidth = 7 * k; g.beginPath(); g.arc(X, Y, 37 * k, 0, 7); g.stroke(); g.strokeStyle = '#222'; g.lineCap = 'round'; g.lineWidth = 8 * k; g.beginPath(); g.moveTo(X, Y - 12 * k); g.lineTo(X, Y + 6 * k); g.lineTo(X - 10 * k, Y + 25 * k); g.moveTo(X, Y + 6 * k); g.lineTo(X + 11 * k, Y + 24 * k); g.moveTo(X - 13 * k, Y + 2 * k); g.lineTo(X, Y - 10 * k); g.lineTo(X + 13 * k, Y); g.stroke(); g.fillStyle = '#222'; g.beginPath(); g.arc(X, Y - 23 * k, 6 * k, 0, 7); g.fill(); g.strokeStyle = '#c3202b'; g.lineWidth = 7 * k; g.beginPath(); g.moveTo(X - 26 * k, Y - 26 * k); g.lineTo(X + 26 * k, Y + 26 * k); g.stroke(); }; man(x + H * .5); man(x + W - H * .5);
  g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; const X = x + H * 1.02, M = W - H * 2.06, L = (a: string, b: string, Y: number) => { g.font = `700 ${H * .24}px Arial, sans-serif`; const w1 = g.measureText(a).width; g.font = `400 ${H * .19}px Arial, sans-serif`; const k = Math.min(1, M / (w1 + H * .08 + g.measureText(b).width)); g.save(); g.translate(X, Y); g.scale(k, 1); g.font = `700 ${H * .24}px Arial, sans-serif`; g.fillText(a, 0, 0); g.font = `400 ${H * .19}px Arial, sans-serif`; g.fillText(b, w1 + H * .08, 1); g.restore(); }; L('PROHIBIDO CRUZAR LAS VÍAS', 'excepto por paso habilitado', y + H * .34); L('CROSSING THE TRACK IS PROHIBITED', 'except by designated walkway', y + H * .68); }
/** Continuous steel fence: posts and ribbed panels seen from both sides. */
export function steelFence(w: Tools, a0: number, a1: number, d: number, y: (a: number) => number, h: number, col: RGB, tag?: (i: number) => ReturnType<typeof area> | null) { const n = Math.max(1, Math.round((a1 - a0) / 2.5)); for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, z = a0 + (a1 - a0) * (i + 1) / n, y0 = y(a), y1 = y(z), s = Math.sign(d) || 1, k = col.map(c => c * .82) as RGB, L = (z - a) * 2.4; w.quad('corr', [d, y0, z], [d, y0, a], [d, y0 + h, a], [d, y0 + h, z], { col: s < 0 ? k : col, uv: [0, 0, L, 1] }); w.quad('corr', [d, y0, a], [d, y0, z], [d, y0 + h, z], [d, y0 + h, a], { col: s < 0 ? col : k, uv: [0, 0, L, 1] }); w.box('paint', d, y0 - .3, a, .09, h + .38, .09, k); const u = tag?.(i); if (u && w.F) { const D = d - s * .05; if (s > 0) w.quad('wsg', [D, y0 + .3, z - .1], [D, y0 + .3, a + .1], [D, y0 + 1.75, a + .1], [D, y0 + 1.75, z - .1], { uv: u, lit: .05 }); else w.quad('wsg', [D, y0 + .3, a + .1], [D, y0 + .3, z - .1], [D, y0 + 1.75, z - .1], [D, y0 + 1.75, a + .1], { uv: u, lit: .05 }); } void y1; } }
/** Paving and coping of these platforms in place of the usual ones. x = 0 is the edge, one picture covers 1.25 m across and 2.4 m along; paving repeats every 2.4 m. */
export function paving(e: Env, k: 'grey' | 'dashes' | 'tiles') {
  const old = e.own, X = 512 / 1.25, Z = 512 / 2.4; const blocks = (g: G2, r: () => number, x0: number, W: number, H: number, bw: number, bl: number, v0: number, warm: number, sx: number, sz: number) => { g.fillStyle = `rgb(${v0 * .72 | 0},${v0 * .71 | 0},${v0 * .68 | 0})`; g.fillRect(x0, 0, W - x0, H); const nx = Math.ceil((W - x0) / (bw * sx)), nz = Math.round(H / (bl * sz)); for (let i = 0; i < nx; i++) for (let j = -1; j < nz; j++) { const v = v0 * (.94 + r() * .1), o = i % 2 && bl > bw * 1.5 ? .5 : 0, y = (j + o) * H / nz; g.fillStyle = `rgb(${v | 0},${v * (1 - warm * .4) | 0},${v * (1 - warm) | 0})`; g.fillRect(x0 + i * bw * sx + 1, y + 1, bw * sx - 2, H / nz - 2); } };
  const dirt = (g: G2, r: () => number, W: number, H: number) => { for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${r() < .6 ? '50,46,40' : '255,252,244'},${r() * .12})`; g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2); } for (let i = 0; i < 12; i++) { const x = r() * W, y = r() * H, R = 20 + r() * 60, q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, `rgba(60,54,46,${r() * .12})`); q.addColorStop(1, 'rgba(60,54,46,0)'); g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2); } };
  e.own = u => { const T = canvasTex(512, 512, g => { const r = rng(5); g.fillStyle = k === 'dashes' ? '#dcdad3' : '#c4bcac'; g.fillRect(0, 0, 512, 512); g.fillStyle = 'rgba(50,46,40,.55)'; for (let j = 0; j < (k === 'tiles' ? 3 : 4); j++) g.fillRect(0, j * 512 / (k === 'tiles' ? 3 : 4), X * .42, 2.5);
      if (k === 'dashes') { g.fillStyle = '#4e5153'; for (let j = 0; j < 8; j++) g.fillRect(X * .07, (j + .22) * 64, X * .055, 36); blocks(g, r, X * .42, 512, 512, .6, .4, 168, .04, X, Z); g.fillStyle = '#dfa23a'; g.fillRect(X * .5, 0, X * .5, 512); for (let i = 0; i < 9; i++) for (let j = 0; j < 44; j++) { g.fillStyle = 'rgba(110,66,10,.5)'; g.beginPath(); g.arc(X * (.53 + i * .055) + 1, (j + .5) * 512 / 44 + 1.5, 3.2, 0, 7); g.fill(); g.fillStyle = '#f0b64e'; g.beginPath(); g.arc(X * (.53 + i * .055), (j + .5) * 512 / 44, 2.8, 0, 7); g.fill(); } g.fillStyle = 'rgba(90,60,20,.5)'; for (let j = 0; j < 6; j++) g.fillRect(X * .5, j * 512 / 6, X * .5, 1.6); }
      else { if (k === 'grey') blocks(g, r, X * .42, 512, 512, .1, .2, 178, .1, X, Z); else blocks(g, r, X * .42, 512, 512, .2, .2, 206, .03, X, Z); g.fillStyle = k === 'grey' ? '#ecdcb4' : '#efcf2a'; g.fillRect(X * (k === 'grey' ? .62 : .86), 0, X * .11, 512); for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(150,140,120,.35)'; g.fillRect(X * (k === 'grey' ? .62 : .86) + r() * X * .1, r() * 512, 1 + r() * 5, 1 + r() * 7); } }
      dirt(g, r, 512, 512); }, { aniso: 16 }), P2 = k === 'dashes' ? null : canvasTex(1024, 1024, g => { const r = rng(6), s = 1024 / 2.4; if (k === 'grey') blocks(g, r, 0, 1024, 1024, .1, .2, 238, .02, s, s); else blocks(g, r, 0, 1024, 1024, .2, .2, 240, .01, s, s); dirt(g, r, 1024, 1024); }, { aniso: 16 });
    const M = (map: THREE.Texture) => { const m = bake(new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: .82 }), u); m.addEventListener('dispose', () => map.dispose()); return m; }; return { ...(old?.(u) ?? {}), edge: M(T), ...(P2 ? { pave: M(P2) } : {}) }; };
}
export const FENCE = rgb(0x2c4a3f);

const WORDS: Word[] = [['Aseos', '#33393e', '#ffffff'], ['Salida / Exit', '#23282d', '#ffffff'], ['Avda. Saltos del Sil', '#1d2a55', '#ffffff', '600 46px Arial, sans-serif'], ['San Yago', '#c3202b', '#ffffff', '700 62px Arial, sans-serif']];
const WHITE = rgb(0xeceae4), CONC = rgb(0xb9b4a8), GREY = rgb(0x8f979b), POST = rgb(0x7f888d), BROWN = rgb(0x5a4a3c), DARK = rgb(0x24282b), GALV = rgb(0xb4babc), RED = rgb(0xc3202b), TRIM = rgb(0xa39d92), LEAF = rgb(0x5f7440), OLIVE = rgb(0x7a8250), PINE = rgb(0x4b6038), DRY = rgb(0xb8a56a);
const paint = (g: G2) => {
  noCross(g, 0, 768, 1100, 120);
  g.fillStyle = '#f4f5f3'; g.fillRect(1104, 768, 240, 240); adifLogo(g, 1140, 800, 74, '#6fa03a'); g.fillStyle = '#33393e'; g.font = '700 44px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('San Yago', 1224, 930, 210); g.fillStyle = '#d8dad6'; g.fillRect(1124, 892, 200, 4);
  g.fillStyle = '#1b1c1e'; g.fillRect(1348, 768, 128, 128); g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.arc(1412, 832, 50, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.font = '700 74px Arial, sans-serif'; g.fillText('A', 1412, 836); // start of the braking zone for departing trains
  g.fillStyle = '#f0c400'; g.fillRect(1348, 900, 250, 120); g.fillStyle = '#1c1d1f'; g.font = '700 25px Arial, sans-serif'; ['Atención, obras.', 'Disculpen las', 'molestias.'].forEach((t, i) => g.fillText(t, 1508, 930 + i * 30, 164)); g.beginPath(); g.moveTo(1372, 996); g.lineTo(1396, 954); g.lineTo(1420, 996); g.fill();
  ['120', '130', '150', '180'].forEach((t, i) => { const x = 1604 + i * 100, y = 768; g.fillStyle = '#8a8f90'; g.fillRect(x, y, 98, 98); g.save(); g.translate(x + 49, y + 49); g.rotate(Math.PI / 4); g.fillStyle = '#1b1c1e'; g.fillRect(-34, -34, 68, 68); g.fillStyle = '#f4f4f0'; g.fillRect(-29, -29, 58, 58); g.restore(); g.fillStyle = '#1b1c1e'; g.font = '700 32px Arial, sans-serif'; g.fillText(t, x + 49, y + 51); });
  for (const [x, y, W, H, s, bg] of [[0, 892, 1100, 66, 5, '#a9a69c'], [0, 960, 1100, 62, 9, '#aba79d'], [1604, 870, 440, 74, 13, '#2c4a3f'], [1604, 946, 440, 74, 21, '#2c4a3f']] as const) { g.fillStyle = bg; g.fillRect(x, y, W, H); spray(g, x, y, W, H, s, bg[1] === '2' ? ['#dfe3e0', '#9fb0a8', '#3a3f45'] : ['#3f6fa8', '#5a9a86', '#c9ced2', '#7a5a9a', '#b8483c']); }
};
export function* sanYago(e: Env): Generator<void, void> {
  const { b, tf, q } = e, r = rng(71), w = nw(e, WORDS, paint), { F, G, block, front, sheet, edge, box, rbox, span, beam, pipe, add, plant, rail, folk, sign, quad, busy } = w, P = .68;
  yield;
  const S = edge(3.8, 1), N = edge(-7, -1), T0 = edge(3.8, -1), T1 = edge(-7, 1), B = 6.2; // outer edges and track edges
  yield;
  paving(e, 'grey'); for (const a of [-118.4, -72.4, -25.4, 21, 69, 117.6]) { busy(3.8, a - .5, a + .5, 2.8, 3.6); busy(-7, a - .5, a + .5, -6.8, -6); } // catenary masts
  yield;
  yield* b.sp.rigidly(tf.a(0), function* () {
    // ---- the low white building: ticket hall behind sliding doors, waiting corner, concrete eaves
    const H = P + 2.62, X = block([B, 8.95], [B, -1.4], 4.5, H, { k: 'flat', cap: .5, trim: CONC }), f = X.S, L = f.L, Y = P + .16; // u from the El Escorial end
    yield;
    f.wall('wwb', -.9, H, WHITE, .5, [{ u: 1.72, w: 2.5, y0: Y, y1: H - .12, k: 'open' }, { u: 4.62, w: 3.1, y0: Y, y1: H - .12, k: 'open' }, { u: 8.15, w: 2.9, y0: Y, y1: H - .12, k: 'open' }], { dep: .24, sill: null }); f.box('conc', 0, L, P - .1, Y, -.02, .28, CONC, { us: .4 });
    yield;
    for (const s of [X.E, X.W, X.N]) s.wall(s === X.N ? 'wwb' : 'plaster', -.9, H, s === X.N ? WHITE : rgb(0xd9d8d2), .4, s === X.N ? [{ u: 2.4, w: .9, y0: H - .75, y1: H - .3, n: 2 }, { u: 7.4, w: 1, y0: P, y1: P + 2.05, k: 'door', n: 1 }] : [], { frame: GREY, sill: CONC });
    yield;
    { const in0 = B + .24, in1 = B + 4.2; span('conc', [in0, in1], [Y - .06, Y], [-1.2, 8.75], rgb(0x8f8c85), { us: .5 }); quad('plaster', [in1, Y, 8.75], [in1, Y, -1.2], [in1, H, -1.2], [in1, H, 8.75], { col: rgb(0xb5b3ab), uv: [0, 0, 3, 1] }); for (const a of [5.86, 2.55]) span('plaster', [in0, in1], [Y, H - .02], [a - .08, a + .08], rgb(0xa9a79f), { us: .33 }); quad('paint', [in0, H - .05, 8.75], [in1, H - .05, 8.75], [in1, H - .05, -1.2], [in0, H - .05, -1.2], { col: rgb(0x9b9a94) }); for (const a of [7.2, .8]) box('paint', B + 1.8, H - .12, a, .16, .07, 1.3, [1, 1, .95], { lit: 2 });
      rbox('paint', B + 1.3, Y, 8.1, .8, 1.85, 1, rgb(0x9da5aa), .02); w.face('sign', 'N', B + .89, Y + 1, 8.1, .92, 1.66, { uv: U.tick, lit: 1 }); rbox('paint', B + 1.5, Y, -.6, .5, .95, .5, RED, .03); w.bench(B + 3.6, Y, .8, Math.PI / 2, 'benchLow'); }
    yield;
    for (let i = 0; i < 4; i++) f.box('corr', 3.07 + i * .775, 3.07 + (i + 1) * .775 - .02, Y + .02, H - .14, -.2 + (i % 2) * .05, -.16 + (i % 2) * .05, GREY, { us: 1.6 }); f.box('paint', 3.05, 6.2, H - .2, H - .1, -.24, .02, POST); for (const u of [.24, 6.42, 9.98]) f.box('wwb', u - .26, u + .26, P, H, -.02, .05, WHITE, { us: .5 });
    yield;
    for (const u of [1.7, 6.4]) { f.box('paint', u - .12, u + .12, H + .08, H + .36, .04, .2, rgb(0xdad8d0), { r: .03 }); if (q) f.box('paint', u - .09, u + .09, H + .1, H + .32, .2, .215, [1, .95, .85], { lit: 1.6 }); }
    yield;
    if (q) for (let i = 0; i < 3; i++) pipe([X.W.at(4.5 - .3 - i * .1, 0, .05), X.W.at(4.5 - .3 - i * .1, P + 1.5 + i * .12, .05), X.W.at(3.2 - i * .2, P + 1.5 + i * .12, .05)].map(p => [p[0], p[1], p[2]] as P3), .022, rgb(0xd4d3cc), 6);
    yield;
    { const A = tf.ra([-1.5, 9]), D = tf.rd([B - .1, B + 4.6]); e.solid.push({ a0: A[0], a1: A[1], d0: D[0], d1: D[1], at: tf.a(0) }); }
    yield;
    block([7.4, 11.4], [7.4, 9.2], 1.7, 1.7, { k: 'flat', cap: .12, trim: CONC }).S.box('plaster', 0, 2.2, -.8, 1.7, -1.7, 0, WHITE, { us: .33 }); { const K0 = block([7, 16.6], [7, 12.7], 3.1, 2.3, { k: 'flat', cap: .2, trim: CONC }); for (const s of [K0.S, K0.E, K0.N, K0.W]) s.wall('wwb', -.9, 2.3, WHITE, .5, s === K0.S ? [{ u: 1.2, w: 1, y0: P, y1: 2.15, k: 'door', n: 1 }] : [], { frame: GREY }); }
    // paving between platform and building, and the path in from the avenue
    yield;
    sheet('wsl', -14, 17.5, a => S(a) - .2, () => B + .02, () => P - .01, rgb(0xc4bdae), .8); { const y = (d: number) => { const g = G(26, -8.5), t = Math.max(0, Math.min(1, (d - 8) / 9)); return P + (g - P) * t + .02; }; sheet('wsl', -10.2, -7, () => B - .1, () => 26, d => y(d), rgb(0xb4ada0), .8); w.cutq(-10.1, -7.1, () => B, () => 25.8); if (q) for (const a of [-10.2, -7]) rail([[B + .6, P, a], [8, P, a], [17, y(17), a]], 1, [.5, 1], 1.8, GALV); }
    // ---- what stands on the platform in the photograph: bench on a curved leg, ban on crossing, clock, totem, screens
    yield;
    { const a = 12.4, d = B - 1.05; span('conc', [d - .3, d + .3], [P + .36, P + .5], [a - 1.6, a + 1.6], WHITE, { us: .4 }); for (const s of [-1, 1]) { span('conc', [d - .27, d + .27], [P, P + .37], s < 0 ? [a - 1.6, a - 1.24] : [a + 1.24, a + 1.6], WHITE, { us: .4 }); for (let i = 1; i < 4; i++) span('conc', [d - .27, d + .27], [P + .37 - .3 / i / i, P + .37], s < 0 ? [a - 1.24 + (i - 1) * .13, a - 1.24 + i * .13] : [a + 1.24 - i * .13, a + 1.24 - (i - 1) * .13], WHITE, { us: .4 }); } busy(3.8, a - 1.7, a + 1.7, d - .4, d + .4); }
    yield;
    { const d = B - .75, a0 = 9.7, a1 = 12.9; for (const a of [a0, a1]) box('paint', d, P, a, .09, 2.95, .09, POST); box('paint', d, P + 2.28, (a0 + a1) / 2, .05, .56, a1 - a0, GREY); for (const s of ['S', 'N'] as const) w.face('wsg', s, d + (s === 'S' ? .03 : -.03), P + 2.56, (a0 + a1) / 2, a1 - a0 - .02, .52, { uv: area(0, 768, 1100, 120), lit: .5 }); }
    yield;
    { const d = 4.2, a = 7.8; add('paint', rodT, d, P, a, { sc: [.062, 3.7, .062], col: BROWN }); add('paint', rodT, d, P, a, { sc: [.16, .04, .16], col: BROWN }); roundClock(w, d - .46, P + 3.45, a, .42, GALV); beam('paint', [d, P + 3.45, a], [d - .1, P + 3.45, a], .08, .08, BROWN); if (q) for (const [x, z] of [[4.4, 8.4], [3, 6.9], [2.9, 3.4]]) box('paint', x, P + .004, z, z > 8 ? 1.1 : .8, .012, z > 8 ? 1 : .5, rgb(0x7a4c3c)); busy(3.8, a - .3, a + .3, d - .3, d + .3); }
    yield;
    { const d = 4.6, a = -4.4; for (const s of [-.52, .52]) box('paint', d + s, P, a, .07, 2.95, .07, GALV); box('paint', d, P + 2.05, a, 1.1, .92, .08, WHITE); for (const s of ['E', 'W'] as const) w.face('wsg', s, d, P + 2.51, a + (s === 'E' ? .045 : -.045), .92, .88, { uv: area(1104, 768, 240, 240), lit: .7 }); box('conc', d + .1, P, a - 1.4, .5, .5, .9, WHITE, { us: .4 }); }
    yield;
    const screen = (d: number, a: number, k: number) => { box('paint', d, P, a, .12, 3.05, .12, BROWN); rbox('paint', d - .1, P + 2.2, a, 1.62, .86, .2, BROWN, .03); for (const s of ['E', 'W'] as const) w.face('led', s, d - .1, P + 2.63, a + (s === 'E' ? .105 : -.105), 1.42, .78, { uv: LU.board[k], lit: 1.3 }); }; screen(4.7, -7.6, 0); screen(-7.9, 3.4, 1);
    // name boards: red, small, on two posts
    yield;
    const name = (d: number, a: number, to: 'S' | 'N', W = 2.5) => { for (const s of [-W * .42, W * .42]) box('paint', d, P, a + s, .06, 2, .06, GALV); box('paint', d, P + 1.62, a, .05, .42, W, RED); w.face('wsg', to, d + (to === 'S' ? .031 : -.031), P + 1.83, a, 2.2, .4125, { uv: word(3), lit: .7 }); };
    yield;
    for (const a of [-88, -44, -16, 40, 84]) { name(N(a) + .45, a, 'S'); if (Math.abs(a) > 30) name(S(a) - .45, a, 'N'); }
    // ---- platform faces: painted concrete under the coping, tags towards El Escorial
    yield;
    for (const [E, s] of [[T1, 1], [T0, -1]] as const) for (let a = -120, i = 0; a < 128; a += 11.6, i++) { const d = E(a) + s * .02, u = area(0, i % 2 ? 892 : 960, 1100, i % 2 ? 66 : 62), y0 = -.62, y1 = P - .2, d2 = E(a + 11.6) + s * .02; if (r() < (s > 0 ? .25 : .72)) { if (s > 0) quad('conc', [d, y0, a], [d2, y0, a + 11.6], [d2, y1, a + 11.6], [d, y1, a], { col: rgb(0xd0ccc0), uv: [0, 0, 6, .6] }); else quad('conc', [d2, y0, a + 11.6], [d, y0, a], [d, y1, a], [d2, y1, a + 11.6], { col: rgb(0xd0ccc0), uv: [0, 0, 6, .6] }); continue; } if (s > 0) quad('wsg', [d, y0, a], [d2, y0, a + 11.6], [d2, y1, a + 11.6], [d, y1, a], { uv: u, lit: .05 }); else quad('wsg', [d2, y0, a + 11.6], [d, y0, a], [d, y1, a], [d2, y1, a + 11.6], { uv: u, lit: .05 }); }
    // ---- dark green steel fences behind both platforms
    yield;
    const tag = (i: number) => (i * 7 % 5 < 2 ? area(1604, i % 2 ? 870 : 946, 440, 74) : null); steelFence(w, -122, 131, N(0) - .3, () => P - .1, 2.15, FENCE, tag); steelFence(w, 22, 131, S(60) + 3.4, a => Math.max(-.7, G(9, a)), 2.15, FENCE, tag); if (q) rail([[S(24) - .05, P, 18], [S(120) - .05, P, 131]], 1, F ? [.12, .55, 1] : [.5, 1], F ? 1.6 : 3, GALV, .02);
    // ---- towards El Escorial: ramps with mesh railings, duct across the ballast, braking boards, works notices
    yield;
    { const a0 = 72, a1 = 86; for (const [d, s] of [[S(79) - 1.5, 1], [N(79) + 1.5, -1]] as const) { for (const x of [0, 1.45 * s]) { rail([[d + x, P, a0], [d + x, P, a1]], 1.02, F ? [.1, .55, 1.02] : [.5, 1.02], 1.6, GALV, .024); if (F) for (let a = a0 + .12; a < a1; a += .16) box('paint', d + x, P + .1, a, .012, .92, .012, GALV, { skip: 'ud' }); } busy(s > 0 ? 3.8 : -7, a0 - .3, a1 + .3, Math.min(d, d + 1.5 * s), Math.max(d, d + 1.5 * s)); }
      const D: [number, number][] = [[T1(70) + .05, -4.6], [-2.4, -.95], [.95, T0(70) - .05]]; if (T1(70) > -6) for (const [x, y] of D) if (y > x) { span('conc', [x, y], [-.24, -.03], [69.6, 70.4], rgb(0x9c978c), { us: .5 }); if (F) for (const z of [69.4, 70.6]) pipe([[x, -.14, z], [y, -.14, z]], .05, z < 70 ? rgb(0x8a2f2a) : DARK, 6); }
      for (const [d, s] of [[S(66) - .9, 'W'], [N(66) + .9, 'W']] as const) { for (const x of [-.34, .34]) box('paint', d + x, P, 66, .06, 2.7, .06, DARK); box('paint', d, P + 1.95, 66, .84, .84, .05, DARK); sign([s, d, P + 2.37, 65.96, .82, .82], area(1348, 768, 128, 128), .5); }
      for (const d of [S(90) - 1, N(90) + 1]) { box('paint', d, P, 92, .1, 3.3, .1, GALV); for (let i = 0; i < 4; i++) { sign(['W', d, P + 3 - i * .58, 91.93, .56, .56], area(1604 + i * 100, 768, 98, 98), .5); box('paint', d, P + 2.72 - i * .58, 91.97, .56, .56, .03, GREY); } }
      for (const [d, a] of [[S(63) - .7, 63], [N(62) + .7, 62]] as const) { for (const x of [-.55, .55]) box('paint', d + x, P, a, .05, 2.3, .05, GALV); box('paint', d, P + 1.65, a, 1.3, .62, .03, rgb(0xf0c400)); sign(['W', d, P + 1.96, a - .02, 1.28, .6], area(1348, 900, 250, 120), .4); } }
    yield;
    { const d = B - .3, a = -12.4; sign(['N', d, P + 1.9, a, 1.6, .3], word(1), .8, DARK, .06); for (const s of [-.7, .7]) box('paint', d, P, a + s, .05, 2.05, .05, GALV); }
    // ---- telephone mast, holm oaks and dry grass
    yield;
    lattice(w, 11.5, -128, G(11.5, -128) - .3, 27, 1.5, rgb(0xc9cccb), .7, 1.5); for (const [x, z, y] of [[-.7, 0, 23], [.6, .5, 23], [.1, -.7, 24.4], [.6, -.4, 25]]) rbox('paint', 11.5 + x, G(11.5, -128) + y, -128 + z, .28, 1.9, .2, WHITE, .03);
    yield;
    const n = q > 1 ? 74 : q ? 44 : 16; for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, a = -128 + r() * 268, d = s > 0 ? (a > 18 ? S(a > 125 ? 125 : a) + 5.5 : 13.5) + r() * 9 : N(Math.max(-120, Math.min(125, a))) - 3 - r() * 15; if (s > 0 && a > -16 && a < 20) continue; plant(r() < .55 ? 'tree' : 'bush', d, G(d, a) - .12, a, [PINE, OLIVE, LEAF][i % 3], .55 + r() * .6); }
    yield;
    if (q) for (let i = 0; i < (F ? 90 : 40); i++) { const s = i % 3 ? 1 : -1, a = -120 + r() * 250, d = s > 0 ? (a > 18 ? S(Math.min(125, a)) + .5 + r() * 2.6 : B + 5.5 + r() * 6) : N(Math.max(-120, Math.min(125, a))) - .8 - r() * 3; if (s > 0 && a < 18 && a > -13) continue; plant('tuft', d, G(d, a) - .03, a, DRY, .8 + r()); }
    yield;
    if (q) { folk(B - .7, P + .01, 4.5, -1.4); folk(B + 1.6, Y + .01, 6.9, 1.6); folk(B - 1.05, P + .01, 17.6, -.6, [B - 1, -10]); }
  });
}
