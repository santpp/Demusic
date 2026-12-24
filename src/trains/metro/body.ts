// Geometry of the 3400 cars: shells, saloon, doors, bogies and roof gear.
import * as THREE from 'three';
import { col, mixC, mul, type Geo, type RGB, type V3 } from './geo';

export const FLOOR = 1.0, LEN_END = 15.1, LEN_MID = 14.9, NOSE = 6.75, FRONT = 7.5, DOOR = 1.3;
export const C = { white: col(0xf3f5f6), sky: col(0x3f9bd6), blue: col(0x1d57a6), navy: col(0x15306e), black: col(0x0b0d10), rubber: col(0x14161a), skirt: col(0x3a4048), roof: col(0xaeb4b8), dark: col(0x24272b), steel: col(0x8e9499), red: col(0xd5121e), pole: col(0xf59b14), seat: col(0x3f7cb8), pad: col(0xc3dcec), floor: col(0x5f8b99), panel: col(0xe9ecec), cove: col(0x2f64a3), kick: col(0x3f5f73), yellow: col(0xf2c417) };

const PROF: [number, number][] = [[.7, 1.05], [.95, 1.125], [1.2, 1.15], [2.05, 1.15], [2.92, 1.075], [3.06, 1.02], [3.2, .9], [3.31, .72], [3.38, .48], [3.42, .22], [3.43, 0]];
/** Half width of the body at height y. */
export function hx(y: number) { for (let i = 0; i + 1 < PROF.length; i++) if (y <= PROF[i + 1][0]) { const [a, b] = PROF[i], [c, d] = PROF[i + 1]; return b + (d - b) * Math.max(0, (y - a) / (c - a)); } return 0; }
export interface Hole { z0: number; z1: number; y0: number; y1: number; r: number; kind: 'door' | 'win' | 'cab' }
export interface Layout { L: number; z0: number; z1: number; doors: number[]; holes: Hole[]; cab: boolean }
export function layout(cab: boolean): Layout {
  const L = cab ? LEN_END : LEN_MID, z0 = cab ? -NOSE : -L / 2 + .2, z1 = L / 2 - .2, doors = cab ? [-3.95, .7, 5.35] : [-4.7, 0, 4.7], holes: Hole[] = [];
  for (const d of doors) holes.push({ z0: d - DOOR / 2, z1: d + DOOR / 2, y0: FLOOR - .02, y1: 2.9, r: 0, kind: 'door' });
  const win = (a: number, b: number) => holes.push({ z0: a, z1: b, y0: 1.78, y1: 2.72, r: .1, kind: 'win' });
  for (let i = 0; i + 1 < doors.length; i++) win(doors[i] + 1.17, doors[i + 1] - 1.17);
  if (cab) { holes.push({ z0: -6.45, z1: -5.75, y0: 1.8, y1: 2.68, r: .08, kind: 'cab' }); win(doors[2] + 1.0, z1 - .22); } else { win(z0 + .25, doors[0] - 1.1); win(doors[2] + 1.1, z1 - .25); }
  return { L, z0, z1, doors, holes, cab };
}
const uniq = (a: number[]) => [...new Set(a.map(v => Math.round(v * 1e4) / 1e4))].sort((x, y) => x - y);
/** One side wall with holes. inner: offset inwards and facing the saloon. */
export function wall(g: Geo, l: Layout, sgn: 1 | -1, y0: number, y1: number, k: (y: number, z: number) => RGB, extraY: number[], inset = 0, extraZ: number[] = []) {
  const zs = uniq([l.z0, l.z1, ...extraZ, ...l.holes.flatMap(h => [h.z0, h.z1])]), ys = uniq([y0, y1, ...PROF.map(p => p[0]), ...extraY, ...l.holes.flatMap(h => [h.y0, h.y1])]).filter(y => y >= y0 && y <= y1);
  const inn = inset > 0, X = (y: number) => (hx(y) - inset) * sgn, nrm = (y: number): V3 => { const s = (hx(y + .02) - hx(y - .02)) / .04; return inn ? [-sgn, s, 0] : [sgn, -s, 0]; };
  const q = (za: number, zb: number, a: number, b: number, c: RGB) => { const f = (sgn > 0) !== inn, z = f ? [zb, za] : [za, zb], na = nrm(a), nb = nrm(b); g.quad([X(a), a, z[0]], [X(a), a, z[1]], [X(b), b, z[1]], [X(b), b, z[0]], c, [0, 0, 1, 1], [na, na, nb, nb]); };
  for (let j = 0; j + 1 < ys.length; j++) for (let i = 0; i + 1 < zs.length; i++) {
    const zc = (zs[i] + zs[i + 1]) / 2, yc = (ys[j] + ys[j + 1]) / 2; if (l.holes.some(h => zc > h.z0 && zc < h.z1 && yc > h.y0 && yc < h.y1)) continue;
    let n = 1; if (inn) n = Math.ceil((zs[i + 1] - zs[i]) / 1.2); for (let m = 0; m < n; m++) q(zs[i] + (zs[i + 1] - zs[i]) * m / n, zs[i] + (zs[i + 1] - zs[i]) * (m + 1) / n, ys[j], ys[j + 1], k(yc, zc));
  }
  for (const h of l.holes) { // rounded corners and reveals
    if (h.r) for (const [cz, cy, dz, dy] of [[h.z0, h.y0, 1, 1], [h.z1, h.y0, -1, 1], [h.z0, h.y1, 1, -1], [h.z1, h.y1, -1, -1]]) for (let i = 0; i < 4; i++) {
      const p = (a: number): V3 => { const z = cz + dz * h.r * (1 - Math.cos(a)), y = cy + dy * h.r * (1 - Math.sin(a)); return [X(y), y, z]; }, A: V3 = [X(cy), cy, cz], a = p(i * Math.PI / 8), b = p((i + 1) * Math.PI / 8), kk = k(cy - dy * .02, cz + dz * .02);
      if ((dz * dy * sgn > 0) !== inn) g.tri(A, a, b, kk); else g.tri(A, b, a, kk);
    }
    if (!inn) { const t = .07, c = h.kind === 'door' ? C.steel : C.rubber, xo = X, xi = (y: number) => (hx(y) - t) * sgn;
      const m = (h.y0 + h.y1) / 2; for (const [a, b] of [[h.y0, m], [m, h.y1]]) { const f0: [V3, V3, V3, V3] = [[xi(a), a, h.z0], [xo(a), a, h.z0], [xo(b), b, h.z0], [xi(b), b, h.z0]], f1: [V3, V3, V3, V3] = [[xo(a), a, h.z1], [xi(a), a, h.z1], [xi(b), b, h.z1], [xo(b), b, h.z1]]; for (const f of [f0, f1]) sgn > 0 ? g.quad(...f, c) : g.quad(f[1], f[0], f[3], f[2], c); }
      const e = (y: number, up: boolean) => { const f: [V3, V3, V3, V3] = [[xi(y), y, h.z1], [xo(y), y, h.z1], [xo(y), y, h.z0], [xi(y), y, h.z0]]; (sgn > 0) === up ? g.quad(...f, c) : g.quad(f[1], f[0], f[3], f[2], c); }; e(h.y0, true); e(h.y1, false); }
  }
}
export const BANDY = [.95, 1.12, 1.2, 1.5, 1.6, 1.7, 2.8, 2.9, 3.0];
export function livery(l: Layout) {
  return (y: number, z: number): RGB => {
    if (y < .93) return C.skirt;
    if (y < 1.12) return C.navy;
    if (l.cab && z < -5.2 && y < 1.6) return C.navy;
    if (y < 1.6) return C.sky;
    if (y < 1.7) return C.white;
    if (y < 2.8) { const h = l.holes.find(h => h.kind !== 'door' && z > h.z0 - .12 && z < h.z1 + .12); return h ? C.black : C.white; }
    return y < 2.92 ? C.white : C.sky;
  };
}
export function shell(g: Geo, l: Layout) {
  const k = livery(l), ez = l.holes.filter(h => h.kind !== 'door').flatMap(h => [h.z0 - .1, h.z1 + .1]);
  for (const s of [1, -1] as const) wall(g, l, s, .7, 3.06, k, BANDY, 0, [...ez, ...(l.cab ? [-5.2] : [])]);
  const r = PROF.slice(5).map(p => [p[1], p[0]] as [number, number]), line = [...r, ...r.slice(0, -1).reverse().map(p => [-p[0], p[1]] as [number, number])];
  g.extrude(line, l.z0, l.z1, i => (i === 0 || i === line.length - 2 ? C.sky : C.roof), true);
  for (const s of [1, -1]) g.box(s * .985 - .02, 3.075, l.z0 + .1, s * .985 + .02, 3.11, l.z1 - .1, C.dark); // rain gutter
  // ends around the gangway
  for (const e of l.cab ? [1] : [1, -1]) { const z = e > 0 ? l.z1 : l.z0, w = .78, ys = [.7, .95, 1.2, 2.05, 2.92, 3.06], f = (a: V3, b: V3, c: V3, d: V3) => (e > 0 ? g.quad(a, b, c, d, C.dark) : g.quad(b, a, d, c, C.dark));
    for (const s of [1, -1]) for (let i = 0; i + 1 < ys.length; i++) { const a = ys[i], b = ys[i + 1]; if (s > 0) f([w, a, z], [hx(a), a, z], [hx(b), b, z], [w, b, z]); else f([-hx(a), a, z], [-w, a, z], [-w, b, z], [-hx(b), b, z]); }
    f([-w, .7, z], [w, .7, z], [w, FLOOR, z], [-w, FLOOR, z]); for (let i = 0; i + 1 < line.length; i++) f([line[i + 1][0], 3.0, z], [line[i][0], 3.0, z], [line[i][0], line[i][1], z], [line[i + 1][0], line[i + 1][1], z]); }
}
// ---- cab front -----------------------------------------------------------
const zf = (y: number) => -(FRONT - (y > 1.65 ? (y - 1.65) * .17 : 0) - (y > 3 ? ((y - 3) / .43) ** 2 * .35 : 0) - (y < 1.05 ? (1.05 - y) * .25 : 0));
const nose = (y: number, a: number, off = 0): V3 => { const w = Math.max(0, hx(y) - off), d = -NOSE - (zf(y) + off), e = 2 / 3.6, c = Math.cos(a), s = Math.sin(a); return [w * Math.sign(c) * Math.abs(c) ** e, y, -NOSE - d * Math.abs(s) ** e]; };
const split = (a: number[], n: number) => a.flatMap((v, i) => (i + 1 < a.length ? Array.from({ length: n }, (_, k) => v + (a[i + 1] - v) * k / n) : [v]));
const NA = [0, .06, .14, .26, .42, .62, .86, 1.12, 1.35, Math.PI / 2], ANG0 = [...NA, ...NA.slice(0, -1).reverse().map(a => Math.PI - a)];
const NY0 = [.7, .82, .95, 1.1, 1.2, 1.28, 1.46, 1.68, 1.8, 2.05, 2.4, 2.76, 2.86, 2.92, 2.98, 3.06, 3.14, 3.22, 3.3, 3.36, 3.4, 3.43];
const GA = .26, isGlass = (a: number, y: number) => y > 1.8 && y < 2.76 && a > GA && a < Math.PI - GA;
/** Cab front. Glass cells go to `glass`; inner adds the lining seen from the cab. */
export function noseShell(g: Geo, glass: Geo | null, inner = false, fine = 1) {
  const off = inner ? .05 : 0, ANG = split(ANG0, fine), NY = split(NY0, fine > 1 ? 2 : 1);
  for (let j = 0; j + 1 < NY.length; j++) for (let i = 0; i + 1 < ANG.length; i++) {
    const a = nose(NY[j], ANG[i], off), b = nose(NY[j], ANG[i + 1], off), c = nose(NY[j + 1], ANG[i + 1], off), d = nose(NY[j + 1], ANG[i], off), y = (NY[j] + NY[j + 1]) / 2, m = Math.abs((a[0] + b[0]) / 2);
    const nn = [[ANG[i], NY[j]], [ANG[i + 1], NY[j]], [ANG[i + 1], NY[j + 1]], [ANG[i], NY[j + 1]]].map(([q, yy]) => { const h = .03, p1 = nose(yy, Math.min(Math.PI, q + h)), p0 = nose(yy, Math.max(0, q - h)), u1 = nose(Math.min(3.429, yy + h), q), u0 = nose(yy - h, q), t = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], v = [u1[0] - u0[0], u1[1] - u0[1], u1[2] - u0[2]]; const s = inner ? -1 : 1; let n: V3 = [t[1] * v[2] - t[2] * v[1], t[2] * v[0] - t[0] * v[2], t[0] * v[1] - t[1] * v[0]]; if (yy > 3.38) n = [0, 1, -.15]; const L = Math.hypot(...n) || 1; return n.map(x => x / L * s) as V3; });
    const am = (ANG[i] + ANG[i + 1]) / 2, gl = isGlass(am, y);
    if (inner) { if (!gl && y < 3.0) g.quad(b, a, d, c, y > 2.7 ? col(0x6d747a) : col(0x33383d), [0, 0, 1, 1], [nn[1], nn[0], nn[3], nn[2]]); continue; }
    if (gl) { glass?.quad(a, b, c, d, [1, 1, 1], [0, 0, 1, 1], nn); continue; }
    let k: RGB = C.white;
    if (y > 3.06) k = am < .06 || am > Math.PI - .06 ? C.sky : C.roof; else if (y > 2.98) k = C.sky; else if (y > 1.68) k = am > .06 && am < Math.PI - .06 ? C.black : C.white;
    else if (y < .95) k = C.skirt; else if (y < 1.1) k = C.navy; else if (y < 1.46) k = m > .5 ? C.black : C.sky; else k = C.white;
    g.quad(a, b, c, d, k, [0, 0, 1, 1], nn);
  }
}
export const PANTO = { y: 3.61, z: 4.9 };
/** Moving part of the pantograph, relative to its hinge; the train folds it by scaling in y. */
export function pantoArm(g: Geo) {
  g.pos(0, -PANTO.y, 0, () => {
    const z = PANTO.z, y0 = 3.56, k = col(0x7a2f2a);
    for (const sx of [-1, 1]) { g.cyl([sx * .32, y0 + .05, z + .5], [sx * .28, 3.8, z - .42], .02, 6, k); g.cyl([sx * .28, 3.8, z - .42], [sx * .22, 4.0, z + .12], .015, 6, k); }
    g.cyl([-.32, 3.8, z - .42], [.32, 3.8, z - .42], .015, 6, k); for (const o of [0, .22]) { g.box(-.5, 4.0, z + o, .5, 4.04, z + o + .05, C.dark); for (const s of [-1, 1]) g.tube([[s * .5, 4.02, z + o + .025], [s * .64, 3.98, z + o + .025], [s * .7, 3.88, z + o + .025]], .014, 5, C.dark); }
    g.tube([[.5, 3.6, z - .6], [.5, 3.5, z - 1.3], [.3, 3.4, z - 1.6]], .018, 5, C.dark);
  });
}
/** Rubber seal round the windscreen, seam between shell and front, coupler hoses and steps. */
export function noseTrim(g: Geo, seg: number) {
  const rim: V3[] = [], n = seg * 4, lim: [number, number][] = [[GA, 1.8], [Math.PI - GA, 1.8], [Math.PI - GA, 2.76], [GA, 2.76], [GA, 1.8]]; for (let i = 0; i < 4; i++) for (let k = 0; k < n; k++) { const t = k / n, a = lim[i][0] + (lim[i + 1][0] - lim[i][0]) * t, y = lim[i][1] + (lim[i + 1][1] - lim[i][1]) * t; rim.push(nose(y, a, -.006)); } rim.push(rim[0]); g.tube(rim, .014, seg > 1 ? 7 : 5, C.rubber);
  for (const s of [-1, 1]) { g.tube([[s * .2, .62, -FRONT - .1], [s * .27, .5, -FRONT - .16], [s * .36, .46, -FRONT - .12], [s * .45, .52, -FRONT + .02], [s * .48, .72, -FRONT + .12]], .02, 8, C.rubber); g.box(s * 1.02 - .07, .7, -6.35, s * 1.02 + .12, .73, -5.85, C.steel); g.tube([[s * 1.16, 1.25, -5.62], [s * 1.2, 1.3, -5.62], [s * 1.18, 2.2, -5.62], [s * 1.13, 2.26, -5.62]], .014, 7, C.steel); }
}
/** Head and tail lamps sit in the black corner panels. */
export function lamps(g: Geo, frame: Geo, tail: boolean) {
  const put = (x: number, y: number, r: number, k: RGB) => { const s = Math.sign(x), z = -(FRONT - .02) + Math.max(0, Math.abs(x) - .62) ** 2 * .9; frame.cyl([x, y, z + .06], [x, y, z - .035], r + .022, 16, C.steel, true); g.cyl([x, y, z], [x, y, z - .042], r, 24, mul(k, .45), true); g.cyl([x, y, z - .042], [x, y, z - .047], r * .8, 24, k, true); g.cyl([x, y, z - .047], [x, y, z - .051], r * .34, 14, mul(k, .7), true); void s; };
  for (const s of [-1, 1]) { put(s * .64, 1.28, .072, tail ? [.12, .12, .13] : [1, .97, .9]); put(s * .83, 1.28, .055, tail ? [1, .03, .02] : [1, .97, .9]); g.box(s * .3 - .05, 2.885, -7.325, s * .3 + .05, 2.92, -7.27, tail ? [1, .03, .02] : [.9, .9, .85]); }
}
export function glassPanes(g: Geo, l: Layout) {
  for (const s of [1, -1]) for (const h of l.holes) { if (h.kind === 'door') continue; const m = 2.05, x = (y: number) => (hx(y) - .018) * s; for (const [a, b] of [[h.y0, m], [m, h.y1]]) { const z = s > 0 ? [h.z1, h.z0] : [h.z0, h.z1]; g.quad([x(a), a, z[0]], [x(a), a, z[1]], [x(b), b, z[1]], [x(b), b, z[0]], [1, 1, 1], [0, 0, 1, 1], [[s, 0, 0], [s, 0, 0], [s, .09, 0], [s, .09, 0]]); } }
}
/** Outer and inner skins of one door leaf centred on z = 0; alpha is carried in uv.x (glass .35). */
export function leaf(g: Geo) {
  const w = DOOR / 2 - .004, ys = [FLOOR - .03, 1.2, 1.62, 2.05, 2.74, 2.93], zs = [-w / 2, -w / 2 + .03, -w / 2 + .1, w / 2 - .1, w / 2 - .03, w / 2];
  for (const inn of [false, true]) for (let j = 0; j + 1 < ys.length; j++) for (let i = 0; i + 1 < zs.length; i++) {
    const gl = j > 1 && j < 4 && i === 2, y = (ys[j] + ys[j + 1]) / 2, k: RGB = gl ? [.03, .04, .05] : i === 0 || i === 4 ? C.rubber : inn ? (y < 1.2 ? C.kick : C.panel) : y < 1.12 ? C.navy : j === 0 ? C.sky : C.sky, al = gl ? (inn ? .12 : .3) : 1, o = inn ? .04 : 0;
    const x = (yy: number) => hx(yy) - o, a = ys[j], b = ys[j + 1], [z0, z1] = inn ? [zs[i], zs[i + 1]] : [zs[i + 1], zs[i]], n: V3 = inn ? [-1, 0, 0] : [1, .04, 0];
    g.quad([x(a), a, z0], [x(a), a, z1], [x(b), b, z1], [x(b), b, z0], k, [al, 0, al, 0], [n, n, n, n]);
  }
  for (const s of [-1, 1]) { const z = s * w / 2; for (let j = 0; j + 1 < ys.length; j++) { const a = ys[j], b = ys[j + 1], p: V3 = [hx(a) - .04, a, z], q: V3 = [hx(a), a, z], r: V3 = [hx(b), b, z], t: V3 = [hx(b) - .04, b, z]; s > 0 ? g.quad(p, q, r, t, C.rubber, [1, 0, 1, 0]) : g.quad(q, p, t, r, C.rubber, [1, 0, 1, 0]); } }
}
// ---- underframe, bogies, roof --------------------------------------------
export function under(g: Geo, l: Layout, panto: boolean, low: boolean) {
  const f = l.cab ? -NOSE : l.z0; g.box(-1.02, .86, f, 1.02, .97, l.z1, C.dark, 'yzZxX');
  const boxes: [number, number, number, number][] = l.cab ? [[-2.6, 1.5, -.95, .95], [-.7, 1.3, -.95, -.1], [-.7, 1.3, .15, .95], [1.0, 1.4, -.95, .95]] : [[-2.4, 1.3, -.95, .2], [-.8, 1.4, -.95, .95], [1.1, 1.8, -.95, -.05], [1.1, 1.2, .1, .95]];
  for (const [z, d, a, b] of boxes) { g.box(a, .34, z - d / 2, b, .86, z + d / 2, col(0x2f3338), 'xXyzZ'); if (!low) for (const x of [a, b]) for (let i = 0; i < 4; i++) g.cbox(x, .45 + i * .1, z, .02, .035, d * .8, col(0x4a5057)); }
  g.cyl([.62, .55, -.2], [.62, .55, .6], .13, low ? 6 : 12, col(0x51575d)); g.tube([[-.4, .82, f + .6], [-.4, .82, l.z1 - .4]], .03, 5, C.steel);
  if (l.cab) { g.box(-.16, .5, -FRONT - .12, .16, .72, -6.9, C.dark); g.cyl([0, .61, -FRONT - .22], [0, .61, -FRONT - .1], .13, 24, C.steel); g.cyl([0, .61, -FRONT - .225], [0, .61, -FRONT - .22], .07, 16, C.dark); g.box(-.95, .28, -FRONT + .28, .95, .36, -FRONT + .36, C.dark); for (const s of [-1, 1]) g.box(s * .75 - .04, .3, -FRONT + .3, s * .75 + .04, .86, -FRONT + .4, C.dark); }
  // gangway bellows
  for (const e of l.cab ? [1] : [1, -1]) for (let i = 0; i < 3; i++) { const z = e * (l.L / 2 - .18 + i * .06), a = e > 0 ? z : z - .05, b = a + .05; for (const s of [-1, 1]) g.box(s * .92 - .09, .9, a, s * .92 + .09, 3.0, b, C.rubber); g.box(-1.0, 2.9, a, 1.0, 3.06, b, C.rubber); g.box(-1.0, .86, a, 1.0, .985, b, C.rubber); }
  // roof
  const ac = l.cab ? [-3.2, 1.0] : [-3.6, 2.6];
  for (const z of ac) { g.box(-.72, 3.24, z - 1.05, .72, 3.52, z + 1.05, col(0x9aa1a5)); g.box(-.74, 3.5, z - 1.08, .74, 3.53, z + 1.08, col(0xb9bfc2)); if (!low) for (const q of [-.5, .5]) { g.cyl([0, 3.53, z + q], [0, 3.545, z + q], .36, 18, C.dark); g.cyl([0, 3.545, z + q], [0, 3.55, z + q], .1, 10, C.steel); } }
  if (panto) {
    const z = l.cab ? 4.9 : 5.2, y0 = 3.56, k = col(0x7a2f2a); for (const sx of [-1, 1]) { for (const sz of [-.55, .55]) g.cyl([sx * .42, 3.32, z + sz], [sx * .42, y0, z + sz], .045, 8, col(0x6b3b2c)); g.box(sx * .42 - .025, y0, z - .62, sx * .42 + .025, y0 + .05, z + .62, k); }
    for (const sz of [-.55, .55]) g.box(-.45, y0, z + sz - .025, .45, y0 + .05, z + sz + .025, k);
  }
  for (const s of [-1, 1]) g.box(s * .55 - .05, 3.3, l.z0 + .4, s * .55 + .05, 3.4, l.z1 - 2.6, col(0x7b8286));
  if (l.cab) g.cyl([0, 3.4, -5.6], [0, 3.52, -5.6], .04, 8, C.white);
}
export function bogie(g: Geo, low: boolean) {
  const k = col(0x33373b), m = col(0x4d5359);
  for (const s of [-1, 1]) { g.box(s * .93 - .07, .36, -1.35, s * .93 + .07, .52, 1.35, k); g.box(s * .93 - .08, .28, -.45, s * .93 + .08, .4, .45, k); for (const z of [-1, 1]) { g.cbox(s * .95, .42, z, .22, .26, .3, m); g.cyl([s * 1.04, .42, z], [s * 1.09, .42, z], .1, 12, C.steel); if (!low) for (const o of [-.2, .2]) g.cyl([s * .93, .52, z + o], [s * .93, .68, z + o], .055, 8, m); } g.cyl([s * .85, .52, 0], [s * .85, .84, 0], .2, low ? 8 : 16, C.rubber); if (!low) { g.tube([[s * 1.0, .5, -.35], [s * 1.0, .8, -.3]], .03, 6, C.yellow); g.box(s * .72 - .05, .05, -1.62, s * .72 + .05, .14, -1.45, k); g.box(s * .72 - .04, .14, -1.55, s * .72 + .04, .42, -1.48, k); } }
  g.box(-.85, .4, -.2, .85, .6, .2, k); for (const z of [-1.32, 1.32]) g.box(-.88, .4, z - .06, .88, .5, z + .06, k); for (const z of [-.52, .52]) g.cyl([-.42, .42, z], [.42, .42, z], .2, low ? 8 : 12, m);
}
export function wheelset(g: Geo, low: boolean) {
  const n = low ? 14 : 24, R = .42, ring = (x: number, r0: number, r1: number, x2: number, k: RGB) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2, p = (q: number, r: number, xx: number): V3 => [xx, Math.cos(q) * r, Math.sin(q) * r]; const f: [V3, V3, V3, V3] = [p(a, r0, x), p(b, r0, x), p(b, r1, x2), p(a, r1, x2)]; g.quad(...f, i % 6 === 0 && r1 < R - .1 ? mul(k, .55) : k); } };
  for (const s of [-1, 1]) g.pos(0, 0, 0, () => { ring(.79, .05, .3, .775, C.steel); ring(.775, .3, .36, .79, col(0x5a6066)); ring(.79, .36, R, .79, col(0xb9bec2)); ring(.79, R, R, .7, col(0xd2d6d9)); ring(.7, R, R + .028, .69, col(0xaab0b4)); ring(.69, R + .028, R + .028, .665, col(0x8a9095)); ring(.665, R + .028, .05, .665, col(0x4d5359)); }, s < 0 ? Math.PI : 0);
  g.cyl([-.7, 0, 0], [.7, 0, 0], .08, 10, C.steel, false);
}
function rail(g: Geo, pts: V3[], r: number, seg: number, n: number) { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))); g.tube(c.getPoints(n).map(p => [p.x, p.y, p.z] as V3), r, seg, C.pole); }
// ---- saloon --------------------------------------------------------------
export function saloonBake(p: { x: number; y: number; z: number }, n: { x: number; y: number }) {
  let e = .26; for (const s of [-1, 1]) { const dx = s * .72 - p.x, dy = 2.86 - p.y, d = Math.hypot(dx, dy) + .05; e += .55 * Math.max(0, (n.x * dx + n.y * dy) / d) / (.55 + d); } if (n.y < -.5 && p.y < 2) e *= .45; if (p.y < 1.45) e *= .72 + .6 * (p.y - FLOOR); return Math.min(1.05, e);
}
export function saloon(g: Geo, l: Layout, low: boolean) {
  const zA = l.cab ? -5.35 : -l.L / 2, zB = l.L / 2, in0 = l.cab ? zA : l.z0, inL: Layout = { ...l, z0: in0, holes: l.holes.filter(h => h.kind !== 'cab') };
  for (let z = zA; z < zB - .01; z += 1) { const b = Math.min(zB, z + 1), wide = z >= l.z0 && b <= l.z1, w = wide ? 1.06 : .83; for (const [a, c] of [[-w, -.4], [-.4, .4], [.4, w]]) g.quad([a, FLOOR, b], [c, FLOOR, b], [c, FLOOR, z], [a, FLOOR, z], C.floor); }
  for (const s of [1, -1] as const) {
    wall(g, inL, s, FLOOR, 2.78, (y, z) => { const h = l.holes.find(h => h.kind === 'door' && z > h.z0 - .5 && z < h.z1 + .5); return y < 1.2 ? C.kick : h && y < 2.76 ? C.white : C.panel; }, [1.2, 1.55, 2.78], .075, inL.holes.filter(h => h.kind === 'door').flatMap(h => [h.z0 - .5, h.z1 + .5]));
    // blue cove, light diffuser, side ceiling
    const X = (v: number) => v * s, strip = (a: [number, number], b: [number, number], k: RGB) => { for (let z = in0; z < l.z1 - .01; z += 1.2) { const e = Math.min(l.z1, z + 1.2), f: [V3, V3, V3, V3] = [[X(a[0]), a[1], e], [X(a[0]), a[1], z], [X(b[0]), b[1], z], [X(b[0]), b[1], e]]; s > 0 ? g.quad(f[1], f[0], f[3], f[2], k) : g.quad(...f, k); } };
    strip([1.0, 2.74], [.88, 2.8], C.cove); strip([.88, 2.8], [.79, 2.86], C.cove); strip([.79, 2.86], [.55, 2.96], [2.1, 2.15, 2.15]); strip([.55, 2.96], [.5, 2.98], C.steel);
    if (!low) for (let z = in0 + 1.2; z < l.z1 - .5; z += 1.2) g.pos(X(.67), 2.9, z, () => g.box(-.13, -.012, -.012, .13, 0, .012, C.steel), 0, 0, s * -.39);
    for (const d of l.doors) for (const e of [-1, 1]) { const z = d + e * (DOOR / 2 + .27); // pillar fairing and curved orange rail
      const line: [number, number][] = [[1.07, -.22], [.94, -.2], [.88, -.1], [.88, .1], [.94, .2], [1.07, .22]];
      for (let i = 0; i < 5; i++) for (const [y0, y1, k] of [[FLOOR, 1.3, C.kick], [1.3, 2.05, C.white], [2.05, 2.76, C.white]] as [number, number, RGB][]) { const [xa, za] = line[i], [xb, zb] = line[i + 1], f = (y: number) => (y > 2 ? (y - 2.05) * .09 : 0), q: [V3, V3, V3, V3] = [[X(xa - f(y0)), y0, z + za], [X(xb - f(y0)), y0, z + zb], [X(xb - f(y1)), y1, z + zb], [X(xa - f(y1)), y1, z + za]]; s < 0 ? g.quad(q[1], q[0], q[3], q[2], k) : g.quad(...q, k); }
      if (!low) { const ze = z - e * .1; rail(g, [[X(.87), 1.45, ze], [X(.8), 1.52, ze - e * .03], [X(.77), 1.95, ze - e * .05], [X(.8), 2.42, ze - e * .03], [X(.85), 2.5, ze]], .017, 6, 9); }
      // tall bowed pole at the bench end
      const zb = z + e * .34; rail(g, [[X(.62), FLOOR + .42, zb], [X(.57), 1.6, zb], [X(.6), 2.2, zb], [X(.7), 2.86, zb]], .019, low ? 5 : 7, low ? 3 : 8); g.tube([[X(.57), 1.6, zb], [X(.98), 1.62, zb]], .016, 6, C.pole);
    }
    // benches
    for (const h of l.holes) if (h.kind === 'win') { const len = h.z1 - h.z0, n = Math.max(1, Math.floor(len / .5)), w = len / n; g.box(Math.min(X(.72), X(1.07)), FLOOR, h.z0, Math.max(X(.72), X(1.07)), 1.38, h.z1, C.dark, s > 0 ? 'xzZ' : 'XzZ');
      for (let i = 0; i < n; i++) { const z = h.z0 + (i + .5) * w; seat(g, X, s, z, w, low); } }
    // hopper bar in the windows
    for (const h of l.holes) if (h.kind === 'win') g.cbox(X(1.03), 2.42, (h.z0 + h.z1) / 2, .025, .035, h.z1 - h.z0, C.rubber);
  }
  for (let z = zA; z < zB - .01; z += 1.2) { const b = Math.min(zB, z + 1.2); g.quad([-.5, 2.98, z], [.5, 2.98, z], [.5, 2.98, b], [-.5, 2.98, b], C.white); g.quad([-.03, 2.976, z + .1], [.03, 2.976, z + .1], [.03, 2.976, b - .1], [-.03, 2.976, b - .1], mul(C.steel, .8)); }
  // gangway frames
  for (const e of l.cab ? [1] : [1, -1]) { const z = e * (l.L / 2 - .1); for (const s of [-1, 1]) { g.box(s * .92 - .09, FLOOR, z - .12, s * .92 + .09, 2.98, z + .12, C.panel, s > 0 ? 'xzZ' : 'XzZ'); g.box(s * 1.0 - .08, FLOOR, z - e * .14 - .01, s * 1.0 + .08, 2.9, z - e * .14 + .01, C.panel); } g.box(-.84, 2.84, z - .12, .84, 2.98, z + .12, C.panel, 'yzZ'); g.box(-.83, FLOOR + .002, z - .1, .83, FLOOR + .008, z + .1, C.steel, 'Y'); }
  for (const d of l.doors) for (const s of [-1, 1]) g.box(Math.min(s * .93, s * 1.1), FLOOR + .001, d - DOOR / 2, Math.max(s * .93, s * 1.1), FLOOR + .006, d + DOOR / 2, C.yellow, 'Y');
  const poles = l.doors.flatMap(d => [d - .42, d + .42]); for (const z of poles) { g.cyl([0, FLOOR, z], [0, 2.98, z], .02, low ? 6 : 10, C.pole, false); g.cyl([0, FLOOR, z], [0, FLOOR + .08, z], .05, 10, C.steel, true, .024); }
  for (const s of [-1, 1]) { for (let i = 0; i + 1 < l.doors.length; i++) { const a = l.doors[i] + .95, b = l.doors[i + 1] - .95; g.cyl([s * .5, 2.68, a], [s * .5, 2.68, b], .017, 6, C.pole, true); for (const z of [a + .2, b - .2]) g.cyl([s * .5, 2.68, z], [s * .5, 2.97, z], .013, 5, C.pole, false); } }
  for (const d of l.doors.slice(0, 2)) { const z = d + 1.6; g.box(-.3, 2.6, z - .1, .3, 2.98, z + .1, C.panel); for (const e of [-1, 1]) g.box(-.23, 2.65, z + e * .1 - .004, .23, 2.93, z + e * .1 + .004, C.black); }
  if (l.cab) { const z = -5.35; g.box(-1.08, FLOOR, z - .04, 1.08, 2.98, z, C.panel, 'Z'); g.box(-.42, FLOOR, z, -.4, 2.9, z + .006, C.dark); g.box(.4, FLOOR, z, .42, 2.9, z + .006, C.dark); g.box(-.42, 2.88, z, .42, 2.9, z + .006, C.dark); g.box(.3, 1.9, z, .34, 2.06, z + .05, C.steel); }
}
function seat(g: Geo, X: (v: number) => number, s: number, z: number, w: number, low: boolean) {
  const pts: [number, number][] = low ? [[.6, 1.4], [.94, 1.41], [1.05, 1.86]] : [[.58, 1.37], [.6, 1.42], [.72, 1.43], [.92, 1.4], [.97, 1.46], [1.03, 1.72], [1.05, 1.92]];
  const st = (z0: number, z1: number, o: number, k: RGB, a = 0, b = pts.length - 1) => { for (let i = a; i < b; i++) { const [xa, ya] = pts[i], [xb, yb] = pts[i + 1], q: [V3, V3, V3, V3] = [[X(xa - o * .5), ya + o, z1], [X(xa - o * .5), ya + o, z0], [X(xb - o * .5), yb + o, z0], [X(xb - o * .5), yb + o, z1]]; s > 0 ? g.quad(q[1], q[0], q[3], q[2], k) : g.quad(...q, k); } };
  st(z - w / 2, z + w / 2, 0, C.seat); st(z - w * .38, z + w * .38, .012, C.pad, low ? 0 : 1, pts.length - 1);
  if (!low) for (const e of [-1, 1]) g.cbox(X(.8), 1.43, z + e * w * .49, .34, .03, .012, mixC(C.seat, C.dark, .4), 'Yxz' + 'XZ');
}
