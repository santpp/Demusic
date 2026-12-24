import { type Builder, type P3, type RGB, type Tmpl, type UV, boxT, latheT, merge, rgb } from './geo';
import { LU, U } from './signs';
import type { Plat } from './platforms';

export const C = { steel: rgb(0x8d959b), dark: rgb(0x33393e), white: rgb(0xeef0ee), red: rgb(0xc4122b), wine: rgb(0x7c1f2b), blue: rgb(0x2b4f80), green: rgb(0x37614a), cream: rgb(0xe6dcc4), iron: rgb(0x2c4038), grey: rgb(0xb9bcb9), glass: rgb(0x9fc3cc), wood: rgb(0x8a6542), black: rgb(0x15181a), yellow: rgb(0xe9b91f) };
const B = boxT, L = latheT, Q = Math.PI / 2;
/** Rotation that makes a template (front towards -z) face left or right. */
export const face = (f: -1 | 1) => (f < 0 ? Q : -Q);
export const K: Record<string, Tmpl> = {};
const def = (k: string, f: () => Tmpl) => Object.defineProperty(K, k, { configurable: true, enumerable: true, get() { const v = f(); Object.defineProperty(K, k, { value: v }); return v; } });
def('bench', () => merge([...[-.62, 0, .62].flatMap(x => [{ t: B(.56, .035, .44), x, y: .44, z: 0, c: C.steel }, { t: B(.56, .42, .03), x, y: .5, z: .24, rx: .16, c: C.steel }]), { t: B(2, .05, .07), y: .39, z: .05, c: C.dark }, ...[-.75, .75].flatMap(x => [{ t: B(.06, .4, .06), x, z: .05, c: C.dark }, { t: B(.1, .02, .4), x, z: .02, c: C.dark }]), ...[-.93, .93].map(x => ({ t: B(.035, .2, .4), x, y: .44, c: C.dark }))]));
def('benchLow', () => merge([{ t: B(1.9, .06, .45), y: .42, c: C.steel }, { t: B(1.9, .4, .05), y: .5, z: .24, c: C.steel }, { t: B(1.5, .42, .08), c: C.dark }]));
def('granite', () => merge([{ t: B(2.2, .42, .5), c: rgb(0x9b9a96) }, { t: B(2.3, .06, .56), y: .42, c: rgb(0xc4c2bc) }]));
def('bin', () => merge([{ t: L([[.05, 0], [.05, .3]], 6), c: C.dark }, { t: L([[.0, .25], [.2, .26], [.22, .95], [.0, .98]], 10), c: rgb(0x9aa2a7) }, { t: L([[.225, .8], [.225, .88]], 10), c: rgb(0xd8b400) }]));
def('bins', () => merge([rgb(0x4b7bb5), rgb(0xd8b400), rgb(0x7a7f83)].flatMap((c, i) => [{ t: B(.36, .95, .36), x: (i - 1) * .4, c: C.steel }, { t: B(.36, .16, .37), x: (i - 1) * .4, y: .78, c }])));
def('cctv', () => merge([{ t: B(.05, .3, .05), y: -.3, c: C.white }, { t: B(.12, .11, .32), y: -.4, rx: -.3, c: C.white }, { t: B(.09, .08, .03), y: -.42, z: -.17, rx: -.3, c: C.black }]));
def('horn', () => merge([{ t: B(.04, .16, .04), y: -.16, c: C.white }, { t: L([[.05, 0], [.16, .24]], 8), y: -.26, z: -.1, rx: -1.2, c: rgb(0xd5d8d8) }]));
def('ext', () => merge([{ t: B(.3, .7, .2), c: C.red }, { t: L([[.07, 0], [.08, .42], [.03, .52]], 8), y: .1, z: -.1, c: rgb(0xe03a2a) }]));
def('help', () => merge([{ t: B(.28, 1.75, .16), c: C.red }, { t: B(.2, .3, .02), y: 1.25, z: -.09, c: C.white }, { t: L([[.0, 0], [.03, .001], [.0, .02]], 8), y: 1.2, z: -.1, rx: -Q, c: C.blue }]));
def('post', () => merge([{ t: L([[.14, 0], [.14, .12], [.075, .16], [.045, 5.6]], 8), c: C.steel }, { t: B(.05, .05, 1.1), y: 5.5, z: -.5, c: C.steel }, { t: B(.26, .09, .62), y: 5.46, z: -1.0, c: C.dark }]));
def('post2', () => merge([{ t: L([[.14, 0], [.14, .12], [.075, .16], [.045, 5.6]], 8), c: C.steel }, ...[-1, 1].flatMap(s => [{ t: B(.05, .05, 1), y: 5.5, z: s * .5, c: C.steel }, { t: B(.26, .09, .62), y: 5.46, z: s * 1.0, c: C.dark }])]));
def('fernando', () => merge([{ t: L([[.2, 0], [.2, .15], [.12, .3], [.1, .9], [.06, 1], [.05, 3.1], [.09, 3.2], [.04, 3.3]], 8), c: C.iron }, { t: L([[.23, .43], [.24, .46], [.09, .64], [.03, .72], [0, .82]], 6), y: 3.25, c: C.iron }, { t: B(.7, .04, .04), y: 2.9, c: C.iron }]));
def('globe', () => L([[.09, 0], [.19, .42]], 6));
def('stairDoor', () => merge([{ t: B(1.1, 2.1, .06), c: rgb(0xaeb6ba) }, { t: B(.02, 2.05, .08), c: C.dark }]));
def('gate', () => merge([{ t: B(.28, 1.02, 1.5), c: rgb(0xc3c9cc) }, { t: B(.3, .05, 1.52), y: 1.02, c: C.dark }, { t: B(.5, .7, .03), x: .38, y: .3, c: rgb(0xc55) }, { t: B(.12, .02, .16), y: 1.08, z: -.5, c: C.yellow }]));
def('buffer', () => merge([{ t: B(2.3, .35, .3), y: .85, c: C.red }, ...[-.75, .75].flatMap(x => [{ t: B(.16, 1.1, .2), x, c: C.dark }, { t: B(.14, .14, 1.5), x, y: .35, z: .7, rx: .6, c: C.dark }, { t: L([[.17, 0], [.17, .3]], 8), x: x * 1.16, y: 1.02, rx: -Q, c: C.black }])]));
def('planter', () => merge([{ t: B(1.4, .5, .7), c: rgb(0x8f8d87) }, ...[[-.4, 0], [.1, .1], [.45, -.05]].map(([x, z], i) => ({ t: L([[.05, 0], [.3 + i * .03, .2], [.24, .5], [0, .68]], 6), x, z, y: .45, c: rgb([0x4b6b3a, 0x587a40, 0x3f5c34][i]) }))]));

export const occupied = (p: Plat, a: number, r = 1.6) => p.holes.concat(p.busy).some(h => a > h.a0 - r && a < h.a1 + r);
export const signBox = (b: Builder, d: number, y: number, a: number, w: number, h: number, dir: 'L' | 'R' | 'F' | 'B', uv: UV, o: { lit?: number; back?: UV; t?: number; frame?: RGB; mat?: string } = {}) => {
  const t = o.t ?? .08, lr = dir === 'L' || dir === 'R'; b.box('paint', d, y - h / 2 - .025, a, lr ? t : w + .05, h + .05, lr ? w + .05 : t, { col: o.frame ?? C.dark });
  const m = o.mat ?? 'sign'; if (o.back) b.both(m, d, y, a, w, h, dir, { uv, lit: o.lit }, t + .012); else { const g = t / 2 + .006, s = dir === 'R' ? [1, 0] : dir === 'L' ? [-1, 0] : dir === 'F' ? [0, 1] : [0, -1]; b.panel(m, d + s[0] * g, y, a + s[1] * g, w, h, dir, { uv, lit: o.lit }); }
};
export const nameBoard = (b: Builder, p: Plat, d: number, y: number, a: number, k = 1, two = true) => signBox(b, d, y, a, 4.1 * k, .6 * k, p.f < 0 ? 'L' : 'R', U.name, { back: two ? U.name : undefined, lit: .75 });
export const ad = (i: number): UV => { const x = (i % 4) / 4, y = ((i >> 2) % 2) / 2; return [x + .003, y + .003, x + .247, y + .497]; };

export interface CanopyStyle { prof: [t: number, top: number, bot: number][]; side?: [number, number, number][]; col?: 'round' | 'h' | 'iron' | 'conc' | 'tube'; pitch: number; paint: RGB; soffit: RGB; top: string; bot: string; roof?: RGB; valance?: boolean; twin?: boolean; ends?: boolean }
const arc = (n: number, lo: number, hi: number, th: number): [number, number, number][] => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, y = lo + (hi - lo) * Math.sin(Math.PI * t); return [t, y + th, y]; });
export const CANOPY: Record<string, CanopyStyle> = {
  wing: { prof: [[0, 4.72, 4.6], [.5, 4.16, 3.96], [1, 4.72, 4.6]], side: [[0, 4.78, 4.66], [.84, 4.08, 3.86], [1, 4.14, 3.96]], col: 'h', pitch: 9, paint: C.steel, soffit: rgb(0xdfe3e2), top: 'corr', bot: 'slat', roof: rgb(0xaab0b2) },
  red: { prof: [[0, 4.6, 4.46], [.5, 4.2, 3.98], [1, 4.6, 4.46]], side: [[0, 4.6, 4.46], [.86, 4.15, 3.95], [1, 4.2, 4.02]], col: 'round', pitch: 8, paint: C.red, soffit: C.white, top: 'corr', bot: 'corr', roof: rgb(0xc9ccca) },
  flat: { prof: [[0, 4.3, 4.02], [1, 4.3, 4.02]], col: 'round', pitch: 8, paint: rgb(0xc6cbcc), soffit: C.white, top: 'corr', bot: 'panel', roof: rgb(0xb5b9b8) },
  conc: { prof: [[0, 4.32, 4.14], [.3, 4.34, 4.02], [.5, 4.36, 3.74], [.7, 4.34, 4.02], [1, 4.32, 4.14]], side: [[0, 4.4, 4.24], [.5, 4.36, 4.02], [.86, 4.32, 3.66], [1, 4.32, 3.74]], col: 'conc', pitch: 8, paint: rgb(0xc9c5ba), soffit: rgb(0xe3dfd4), top: 'conc', bot: 'conc', roof: rgb(0x9c998f) },
  arch: { prof: arc(10, 4.05, 5.0, .09), side: arc(8, 4.0, 4.75, .09), col: 'tube', pitch: 10, paint: C.white, soffit: rgb(0xe6ebec), top: 'corr', bot: 'slat', roof: rgb(0xcbd2d4), twin: true },
  norte: { prof: [[0, 3.95, 3.87], [.5, 4.95, 4.85], [1, 3.95, 3.87]], side: [[0, 4.35, 4.27], [1, 4.95, 4.87]], col: 'iron', pitch: 6, paint: C.iron, soffit: rgb(0xb89a74), top: 'corr', bot: 'corr', roof: rgb(0x7d7a74), valance: true },
  glass: { prof: [[0, 4.5, 4.44], [.5, 4.1, 4.02], [1, 4.5, 4.44]], side: [[0, 4.6, 4.54], [.9, 4.0, 3.92], [1, 4.02, 3.95]], col: 'tube', pitch: 7.5, paint: rgb(0x5d676d), soffit: rgb(0xd5e4e6), top: 'glass', bot: '', roof: rgb(0xbcd8de) },
};
/** Canopy over part of a platform. Returns the clear height so signs can hang from it. */
export function canopy(b: Builder, p: Plat, a0: number, a1: number, s: CanopyStyle, q: number) {
  a0 = Math.max(p.a0 + 1, a0); a1 = Math.min(p.a1 - 1, a1); if (a1 - a0 < 5) return;
  const pr = !p.island && s.side ? s.side : s.prof, flip = !p.island && p.f > 0, xl = (a: number) => (p.snapL ? p.L(a) + .22 : Math.max(p.L(a) - .1, p.R(a) - 9)), xr = (a: number) => (p.snapR ? p.R(a) - .22 : Math.min(p.R(a) + .1, p.L(a) + 9)), D = (t: number, a: number) => { const k = flip ? 1 - t : t; return xl(a) + (xr(a) - xl(a)) * k; }, y0 = p.h - .68;
  const P = flip ? [...pr].reverse() : pr, roof = s.roof ?? C.grey, smooth = pr.length > 6, tw = s.twin && p.island && p.w > 7;
  const yb = (t: number) => { for (let i = 0; i + 1 < pr.length; i++) if (t <= pr[i + 1][0]) { const u = pr[i], v = pr[i + 1]; return u[2] + ((v[2] - u[2]) * (t - u[0])) / (v[0] - u[0]) + y0; } return pr[pr.length - 1][2] + y0; };
  const lt = p.island ? (p.w > 6 ? [.24, .76] : [.3]) : [.42]; for (const t of lt) b.addLamp({ d: D(t, (a0 + a1) / 2), y: yb(t) - .12, a0, a1, i: 1.05 });
  if (s.top === 'glass') { b.sweep('glass', a => P.map(x => [D(x[0], a), x[1] + y0]), a0, a1, { col: roof }); for (const t of [0, .5, 1]) b.sweep('paint', a => { const x = P.reduce((m, z) => (Math.abs(z[0] - t) < Math.abs(m[0] - t) ? z : m)), d = D(x[0], a), y = x[2] + y0; return [[d - .06, y], [d - .06, y + .12], [d + .06, y + .12], [d + .06, y], [d - .06, y]]; }, a0, a1, { col: s.paint }); }
  else {
    b.sweep(s.top, a => P.map(x => [D(x[0], a), x[1] + y0, undefined, 1]), a0, a1, { col: roof, vs: s.top === 'corr' ? 1 : .25, smooth });
    b.sweep(s.bot, a => [...P].reverse().map(x => [D(x[0], a), x[2] + y0]), a0, a1, { col: s.soffit, vs: s.bot === 'corr' || s.bot === 'slat' ? 1 : .42, smooth });
    const fas = s.valance ? .3 : .05; b.sweep('paint', a => { const e = P[0], d = D(e[0], a); return [[d, e[2] - fas + y0], [d, e[1] + .03 + y0]]; }, a0, a1, { col: s.paint }); b.sweep('paint', a => { const e = P[P.length - 1], d = D(e[0], a); return [[d, e[1] + .03 + y0], [d, e[2] - fas + y0]]; }, a0, a1, { col: s.paint });
    for (const [a, e] of [[a0, 0], [a1, 1]]) for (let i = 0; i + 1 < P.length; i++) { const u = P[i], v = P[i + 1], q4: P3[] = [[D(u[0], a), u[2] + y0, a], [D(v[0], a), v[2] + y0, a], [D(v[0], a), v[1] + y0, a], [D(u[0], a), u[1] + y0, a]]; if (e) b.quad('paint', q4[1], q4[0], q4[3], q4[2], { col: s.paint }); else b.quad('paint', q4[0], q4[1], q4[2], q4[3], { col: s.paint }); }
  }
  const n = Math.max(1, Math.round((a1 - a0 - 3) / s.pitch)), ts = p.island ? (tw ? [.27, .73] : [.5]) : [s.side ? .86 : .82];
  for (let i = 0; i <= n; i++) {
    const a = a0 + 1.5 + ((a1 - a0 - 3) * i) / n, hw = s.col === 'conc' ? .22 : .08;
    for (const t of ts) {
      const d = D(t, a), h = yb(t) - p.h; p.busy.push({ a0: a - .3, a1: a + .3, d0: d - .3, d1: d + .3 });
      if (s.col === 'conc') b.box('conc', d, p.h, a, .42, h + .05, .55, { col: s.paint, us: .25 });
      else if (s.col === 'iron') { b.add('paint', ironCol, d, p.h, a, { sc: [1, h, 1], col: s.paint }); for (const e of [-1, 1]) for (let k = 0; k < 3; k++) { const f = (z: number): P3 => [d, p.h + h - 1 + Math.sin(z * Q) * .95, a + e * (1 - Math.cos(z * Q)) * 1.1]; b.beam('paint', f(k / 3), f((k + 1) / 3), .06, .07, { col: s.paint }); } }
      else if (s.col === 'h') b.box('paint', d, p.h, a, .2, h, .2, { col: s.paint }); else b.add('paint', colR, d, p.h, a, { sc: [1, h, 1], col: s.paint });
    }
    if (s.bot !== 'conc') for (let k = 0; k + 1 < pr.length; k += smooth ? 2 : 1) { const u = pr[k], v = pr[Math.min(pr.length - 1, k + (smooth ? 2 : 1))]; b.beam('paint', [D(u[0], a), u[2] + y0 - hw, a], [D(v[0], a), v[2] + y0 - hw, a], .1, .16, { col: s.paint }); }
  }
  // strip lights
  for (const t of lt) for (let a = a0 + 2; a < a1 - 1; a += q < 2 || Math.abs(p.mid(a0)) > 26 ? 9 : 4.5) b.box('paint', D(t, a), yb(t) - .16, a, .16, .08, 1.5, { col: [1, 1, .97], lit: 2.6, skip: 'u' });
}
const colR = latheT([[.15, 0], [.15, .03], [.11, .04], [.11, 1]], 10), ironCol = latheT([[.2, 0], [.2, .06], [.13, .08], [.09, .14], [.075, .84], [.12, .86], [.12, .875], [.08, .89], [.08, 1]], 10);

/** Straight stair parallel to the track. dir = 1 climbs ahead. Returns the far end. */
export function stairs(b: Builder, d: number, a: number, dir: 1 | -1, y0: number, y1: number, w: number, o: { col?: RGB; rail?: boolean; under?: boolean; glass?: boolean } = {}) {
  const n = Math.max(2, Math.round((y1 - y0) / (b.q < 1 ? .33 : .17))), r = (y1 - y0) / n, g = r * 1.75, l = d - w / 2, R = d + w / 2, col = o.col ?? rgb(0xbdbab3), e = (k: number) => a + dir * g * k, dark: RGB = [col[0] * .85, col[1] * .85, col[2] * .85];
  for (let k = 0; k < n; k++) {
    const A = e(k), Z = e(k + 1), y = y0 + r * k, Y = y + r;
    if (dir > 0) { b.quad('paint', [l, y, A], [R, y, A], [R, Y, A], [l, Y, A], { col: dark }); b.quad('paint', [l, Y, A], [R, Y, A], [R, Y, Z], [l, Y, Z], { col }); } else { b.quad('paint', [R, y, A], [l, y, A], [l, Y, A], [R, Y, A], { col: dark }); b.quad('paint', [l, Y, Z], [R, Y, Z], [R, Y, A], [l, Y, A], { col }); }
  }
  const E = e(n), t = .34;
  if (o.under !== false) for (const s of [-1, 1]) { const x = s < 0 ? l : R, q: P3[] = [[x, y0 - t, a], [x, y1 - t, E], [x, y1 + .08, E], [x, y0 + .08, a]]; if ((s > 0) === (dir > 0)) b.quad('paint', q[0], q[1], q[2], q[3], { col: C.steel }); else b.quad('paint', q[1], q[0], q[3], q[2], { col: C.steel }); }
  if (o.under !== false) { const q: P3[] = [[l, y0 - t, a], [R, y0 - t, a], [R, y1 - t, E], [l, y1 - t, E]]; if (dir > 0) b.quad('paint', q[3], q[2], q[1], q[0], { col: C.steel }); else b.quad('paint', q[0], q[1], q[2], q[3], { col: C.steel }); }
  if (o.rail !== false) for (const x of [l, R]) { b.beam('paint', [x, y0 + .95, a], [x, y1 + .95, E], .05, .05, { col: C.steel }); if (o.glass) b.quad('glass', [x, y0, a], [x, y1, E], [x, y1 + .92, E], [x, y0 + .92, a], { col: C.glass }); else { b.beam('paint', [x, y0 + .5, a], [x, y1 + .5, E], .03, .03, { col: C.steel }); for (let k = 0; k <= 6; k++) { const A = a + ((E - a) * k) / 6, y = y0 + ((y1 - y0) * k) / 6; b.beam('paint', [x, y, A], [x, y + .95, A], .035, .035, { col: C.steel }); } } }
  return E;
}
/** Glazed lift tower. */
export function lift(b: Builder, d: number, a: number, y0: number, y1: number, dir: 'L' | 'R' | 'F' | 'B', col: RGB = C.steel, w = 2, l = 2.2) {
  const h = y1 - y0; for (const x of [-1, 1]) for (const z of [-1, 1]) b.box('paint', d + x * (w / 2 - .06), y0, a + z * (l / 2 - .06), .12, h, .12, { col });
  for (let y = y0 + 2.4; y < y1; y += 2.4) { b.box('paint', d, y, a - l / 2 + .05, w, .1, .08, { col }); b.box('paint', d, y, a + l / 2 - .05, w, .1, .08, { col }); b.box('paint', d - w / 2 + .05, y, a, .08, .1, l, { col }); b.box('paint', d + w / 2 - .05, y, a, .08, .1, l, { col }); }
  b.box('glass', d, y0 + .1, a, w - .14, h - .2, l - .14, { col: C.glass, skip: 'ud' }); b.box('paint', d, y1, a, w + .3, .16, l + .3, { col }); b.box('paint', d, y0, a, w, .12, l, { col: C.dark }); b.box('paint', d, y0 + .1, a, w - .5, 2.4, l - .5, { col: rgb(0xc5cbce), lit: .5 });
  for (const y of [y0 + .1, y1 - 2.9]) { const m = (dir === 'L' || dir === 'R' ? w : l) / 2 + .02, s = dir === 'R' ? [m, 0] : dir === 'L' ? [-m, 0] : dir === 'F' ? [0, m] : [0, -m]; b.panel('paint', d + s[0], y + 1.08, a + s[1], 1.05, 2.1, dir, { col: rgb(0xb7bfc3) }); b.panel('sign', d + s[0] * 1.02, y + 2.4, a + s[1] * 1.02, .4, .42, dir, { uv: U.lift, lit: .9 }); }
}
export type BridgeStyle = 'truss' | 'glass' | 'conc';
/** Footbridge with stairs and lifts to every landing. */
export function footbridge(b: Builder, a: number, land: { d: number; h: number }[], ext: [number, number], style: BridgeStyle, col: RGB, tr: number[], lifts = true, dir?: 1 | -1) {
  const ds = land.map(x => x.d), d0 = Math.min(...ds, ext[0]) - 1.2, d1 = Math.max(...ds, ext[1]) + 1.2, w = 2.7, y = 6.35, top = y + .32, H = style === 'conc' ? 1.15 : 2.6, s = dir ?? (a > 0 ? -1 : 1);
  b.box(style === 'conc' ? 'conc' : 'paint', (d0 + d1) / 2, y, a, d1 - d0, .32, w, { col: style === 'conc' ? C.grey : col, us: .25 }); b.panel('paint', (d0 + d1) / 2, top + .004, a, d1 - d0, w - .2, 'U', { col: rgb(0x77797a) });
  for (const z of [-1, 1]) {
    const A = a + z * (w / 2 - .06); b.beam('paint', [d0, top + H, A], [d1, top + H, A], .12, .14, { col }); if (style !== 'conc') b.beam('paint', [d0, top + 1.1, A], [d1, top + 1.1, A], .06, .06, { col });
    const n = Math.max(2, Math.round((d1 - d0) / 2.4)); for (let i = 0; i <= n; i++) { const d = d0 + ((d1 - d0) * i) / n, e = d0 + ((d1 - d0) * (i + 1)) / n; b.beam('paint', [d, top, A], [d, top + H, A], .1, .1, { col }); if (style === 'truss' && i < n) b.beam('paint', i % 2 ? [d, top + H, A] : [d, top, A], i % 2 ? [e, top, A] : [e, top + H, A], .07, .07, { col }); }
    if (style === 'conc') b.box('conc', (d0 + d1) / 2, top, A, d1 - d0, 1.05, .1, { col: C.grey, us: .25 }); else if (style === 'glass') b.panel('glass', (d0 + d1) / 2, top + H / 2, A, d1 - d0, H, 'B', { col: C.glass }); else b.panel('mesh', (d0 + d1) / 2, top + .9, A, d1 - d0, 1.75, 'B', { col: C.steel, uv: [0, 0, d1 - d0, 2] });
  }
  if (style !== 'conc') { b.box('corr', (d0 + d1) / 2, top + H, a, d1 - d0, .1, w + .5, { col: rgb(0xb9bfc0), us: 1 }); b.addLamp({ d: (d0 + d1) / 2, y: top + H - .2, a0: a - 1, a1: a + 1, i: 1.6 }); for (let d = d0 + 2; d < d1; d += 4) b.box('paint', d, top + H - .1, a, 1.2, .07, .14, { col: [1, 1, 1], lit: 2.5 }); }
  for (const { d, h } of land) {
    const run = (top - h) * 1.75, sA = a + s * (w / 2), foot = sA + s * run; stairs(b, d, foot, s > 0 ? -1 : 1, h, top, 1.8, { glass: style === 'glass' });
    for (const z of [-1, 1]) for (const x of [-.8, .8]) if (tr.every(t => Math.abs(t - d - x) > 1.95)) b.box('paint', d + x, h, a + z * (w / 2 - .2), .22, y - h, .22, { col });
    if (lifts) lift(b, d, a - s * (w / 2 + 1.15), h, top + 3, s > 0 ? 'B' : 'F', col, 1.9, 2.1);
  }
  return { s, a0: Math.min(a - s * 3.6, a + s * (w / 2 + (top - .68) * 1.75)), a1: Math.max(a - s * 3.6, a + s * (w / 2 + (top - .68) * 1.75)) };
}
/** Stair down to an underpass, inside a hole already cut in the slab. */
export function subway(b: Builder, p: Plat, d: number, a0: number, a1: number, dir: 1 | -1, w: number, roof: boolean, col: RGB) {
  const h = p.h, y0 = -.9, s = dir > 0 ? a0 : a1, l = d - w / 2, r = d + w / 2, wl = rgb(0xb5b2aa); // stair goes down in direction dir
  stairs(b, d, s + dir * (h - y0) * 1.75, dir > 0 ? -1 : 1, y0, h, w - .1, { under: false, rail: false });
  b.quad('conc', [l, y0, a0], [l, y0, a1], [l, h, a1], [l, h, a0], { col: wl, uv: [0, 0, 2, .4] }); b.quad('conc', [r, y0, a1], [r, y0, a0], [r, h, a0], [r, h, a1], { col: wl, uv: [0, 0, 2, .4] });
  b.panel('paint', d, y0 + .02, (a0 + a1) / 2, w, a1 - a0, 'U', { col: [.03, .03, .03], lit: 0 }); const e = dir > 0 ? a1 : a0; b.panel('paint', d, (h + y0) / 2, e, w, h - y0, dir > 0 ? 'B' : 'F', { col: [.05, .05, .05], lit: 0 });
  for (const x of [l - .04, r + .04]) { b.box('paint', x, h, (a0 + a1) / 2, .08, .14, a1 - a0, { col }); b.panel('glass', x, h + .6, (a0 + a1) / 2, a1 - a0, .95, 'R', { col: C.glass }); b.beam('paint', [x, h + 1.1, a0], [x, h + 1.1, a1], .06, .06, { col }); for (let a = a0; a <= a1 + .01; a += (a1 - a0) / 5) b.box('paint', x, h, a, .06, 1.1, .06, { col }); }
  b.panel('glass', d, h + .6, e, w, .95, 'B', { col: C.glass }); b.beam('paint', [l, h + 1.1, e], [r, h + 1.1, e], .06, .06, { col });
  signBox(b, d, h + 2.75, s + dir * .3, w - .1, .42, dir > 0 ? 'B' : 'F', U.exit, { back: U.exit, lit: .8 }); for (const x of [l, r]) b.box('paint', x, h, s + dir * .3, .08, 3, .08, { col });
  if (roof) { const m = (a0 + a1) / 2, n = a1 - a0 + .8; b.box('corr', d, h + 3, m, w + .7, .1, n, { col: C.grey, us: 1 }); for (const a of [a0, a1]) for (const x of [l, r]) b.box('paint', x, h, a, .08, 3, .08, { col }); }
}
/** Small glazed waiting shelter. */
export function shelter(b: Builder, p: Plat, a: number, len: number, col: RGB) {
  const f = p.f, d = p.line(a) - (p.island ? 0 : -f * .1), dep = Math.min(1.7, p.w * .4), h = p.h, F = d + f * dep, s = (x: number) => Math.min(d, F) + x; void s;
  b.box('corr', (d + F) / 2, h + 2.55, a, dep + .5, .09, len + .4, { col: rgb(0xaeb4b5), us: 1 }); b.box('paint', F + f * .22, h + 2.5, a, .07, .18, len + .42, { col }); for (const z of [-1, 0, 1]) b.box('paint', d, h, a + z * (len / 2 - .05), .1, 2.55, .1, { col }); for (const z of [-1, 1]) { b.box('paint', F, h, a + z * (len / 2 - .05), .07, 2.55, .07, { col }); b.quad('glass', [d, h + .2, a + z * (len / 2 - .05)], [F, h + .2, a + z * (len / 2 - .05)], [F, h + 2.3, a + z * (len / 2 - .05)], [d, h + 2.3, a + z * (len / 2 - .05)], { col: C.glass }); }
  b.panel('glass', d, h + 1.3, a, len - .2, 2, f < 0 ? 'L' : 'R', { col: C.glass }); b.add('paint', K[b.q < 1 ? 'benchLow' : 'bench'], d + f * .42, h, a - len * .18, { ry: face(f) }); b.panel('ads', d + f * .05, h + 1.25, a + len * .3, .9, 1.7, f < 0 ? 'L' : 'R', { uv: ad(Math.abs(Math.round(a)) % 8), lit: .7 });
  b.addLamp({ d: (d + F) / 2, y: h + 2.45, a0: a - len / 2, a1: a + len / 2, i: 1.2 }); b.box('paint', (d + F) / 2, h + 2.46, a, .12, .06, len * .6, { col: [1, 1, 1], lit: 2.4 }); p.busy.push({ a0: a - len / 2, a1: a + len / 2, d0: Math.min(d, F), d1: Math.max(d, F) });
}
export function led(b: Builder, d: number, y: number, a: number, w = 1.9, two = true) { signBox(b, d, y, a, w, w * .3, 'B', LU.board as UV, { back: two ? (LU.board as UV) : undefined, mat: 'led', lit: 1.5, t: .16 }); }
