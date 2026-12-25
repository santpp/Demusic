import { type P3, type RGB, latheT, rgb } from './geo';
import { building, hall, lightLine } from './arch';
import { C, focus, signBox, stairs } from './kit';
import { U } from './signs';
import type { Env } from './furnish';
import type { Plat } from './platforms';

/*
 * Príncipe Pío, the former Estación del Norte. Outlines follow the open map data; platform sizes, triangular canopy
 * trusses, Polonceau roof and concrete walls follow Renfe's description of the station. Heights are estimated.
 */
const iron = rgb(0x3b4f49), zinc = rgb(0x9aa3a6), cream = rgb(0xe9dcc3), trim = rgb(0xf4eee0), slate = rgb(0x565e67), white = rgb(0xeceae3), wall = rgb(0xb9b5ab);

/** Double-pitched platform canopy: iron columns, triangular trusses, purlins and sheet roof, bent with the platform. */
export function trussCanopy(e: Env, p: Plat, x0: number, x1: number) {
  const { b, q } = e, a0 = Math.max(p.a0 + 1, x0), a1 = Math.min(p.a1 - .3, x1); if (a1 - a0 < 8) return; focus(b, p); const F = b.fine;
  const lo = (a: number) => p.L(a) + (p.snapL ? .3 : .1), hi = (a: number) => p.R(a) - (p.snapR ? .3 : .1), W = hi((a0 + a1) / 2) - lo((a0 + a1) / 2), D = (t: number, a: number) => lo(a) + (hi(a) - lo(a)) * t, yE = 4.42, yR = yE + W * .2, up = (t: number) => yE + (yR - yE) * (1 - Math.abs(2 * t - 1));
  const cols = W > 6.9 ? [.24, .76] : [.5], y = (t: number) => up(t) + .1; for (const t of W > 5 ? [.27, .73] : [.5]) b.addLamp({ d: D(t, (a0 + a1) / 2), y: yE - .1, a0, a1, i: 1.1 });
  b.sweep('corr', a => [0, .25, .5, .75, 1].map(t => [D(t, a), y(t) + .05]), a0, a1, { col: zinc, vs: 1 }); b.sweep('corr', a => [1, .75, .5, .25, 0].map(t => [D(t, a), y(t)]), a0, a1, { col: rgb(0xd9d6cc), vs: 1 });
  for (const t of [0, 1]) { const k = t ? 1 : -1; b.sweep('paint', a => { const d = D(t, a), q: [number, number][] = [[d + k * .012, yE - .16], [d + k * .012, yE + .17], [d - k * .05, yE + .17]]; return t ? q.reverse() : q; }, a0, a1, { col: iron }); b.sweep('paint', a => { const d = D(t, a) - k * .012, q: [number, number][] = [[d, yE + .1], [d, yE - .16]]; return t ? q.reverse() : q; }, a0, a1, { col: iron }); }
  for (const t of F ? [.17, .34, .66, .83] : []) b.sweep('paint', a => { const d = D(t, a), z = up(t); return [[d - .035, z + .09], [d - .035, z], [d + .035, z], [d + .035, z + .09]].reverse() as [number, number][]; }, a0, a1, { col: iron });
  b.sweep('paint', a => { const d = D(.5, a); return [[d - .16, yR + .08], [d, yR + .19], [d + .16, yR + .08]]; }, a0, a1, { col: rgb(0x868e91) });
  const n = Math.max(2, Math.round((a1 - a0 - 1.6) / (q < 1 ? 8 : 4))), s = F ? .07 : .09;
  for (let i = 0; i <= n; i++) {
    const a = a0 + .8 + (a1 - a0 - 1.6) * i / n, P = (t: number, z: number): P3 => [D(t, a), z, a], bar = (A: P3, Z: P3, w = s, h = s) => b.beam('paint', A, Z, w, h, { col: iron });
    bar(P(.01, yE), P(.99, yE), .08, .1); bar(P(.01, yE), P(.5, yR), .08, .1); bar(P(.5, yR), P(.99, yE), .08, .1);
    if (q) { bar(P(.5, yE), P(.5, yR), .06, .06); for (const k of [.25, .75]) { bar(P(k, yE), P(k, up(k)), .05, .05); bar(P(.5, yE), P(k, up(k)), .05, .05); } }
    if (i % (q < 1 ? 1 : 2)) continue;
    for (const t of cols) {
      const d = D(t, a); b.add('paint', F ? shaftHi : shaft, d, p.h, a, { sc: [1, yE - .05 - p.h, 1], col: iron }); p.busy.push({ a0: a - .3, a1: a + .3, d0: d - .3, d1: d + .3 });
      if (q) for (const z of [-1, 1]) { const w = Math.min(1.1, W * .2) * z, f = (k: number): P3 => [d + (1 - Math.cos(k * Math.PI / 2)) * w, yE - 1 + Math.sin(k * Math.PI / 2) * .95, a]; if (F) b.pipe('paint', [0, 1, 2, 3, 4, 5].map(k => f(k / 5)), .03, { col: iron, seg: 8 }); else for (let k = 0; k < 2; k++) b.beam('paint', f(k / 2), f((k + 1) / 2), .06, .06, { col: iron }); }
    }
  }
  for (const a of [a0, a1]) for (const [t, u] of [[0, .5], [.5, 1]]) { const c: P3[] = [[D(t, a), up(t), a], [D(u, a), up(u), a], [D(u, a), y(u) + .05, a], [D(t, a), y(t) + .05, a]]; if (a === a0) b.quad('paint', c[0], c[1], c[2], c[3], { col: iron }); else b.quad('paint', c[1], c[0], c[3], c[2], { col: iron }); }
  for (const t of W > 5 ? [.27, .73] : [.5]) for (let a = a0 + 2.8; a < a1 - 1; a += q < 2 ? 8 : 4) { b.rbox('paint', D(t, a), yE - .19, a, .17, .07, 1.5, { col: rgb(0xc9cdce) }); b.rbox('paint', D(t, a), yE - .22, a, .13, .05, 1.44, { col: [1, 1, .97], lit: 2.6 }); if (F) for (const z of [-.5, .5]) b.box('paint', D(t, a), yE - .13, a + z, .02, .16, .02, { col: C.dark }); }
  e.covers.push({ p, a0, a1, y: yE - .08 });
}
const shaft = latheT([[.19, 0], [.19, .06], [.11, .09], [.09, .9], [.14, .95], [.14, 1]], 10), shaftHi = latheT([[.21, 0], [.21, .03], [.19, .038], [.19, .07], [.14, .085], [.125, .1], [.12, .16], [.135, .165], [.135, .175], [.11, .182], [.09, .88], [.115, .89], [.115, .905], [.1, .915], [.15, .965], [.165, .975], [.165, 1]], 24);
const dome = latheT([[1, 0], [1.02, .04], [.98, .22], [.88, .45], [.7, .68], [.45, .86], [.2, .96], [.14, 1], [.14, 1.18], [.2, 1.2], [.17, 1.34], [0, 1.52]], 24);

/** Platforms mapped as two strips side by side are one island in reality: join them for canopies and stairs. */
function islands(e: Env): { p: Plat; of: Plat[] }[] {
  const P = e.plats.filter(p => p.a1 - p.a0 > 60), out: { p: Plat; of: Plat[] }[] = [], used = new Set<Plat>();
  for (const p of P) { if (used.has(p)) continue; const o = P.find(z => { if (z === p || used.has(z)) return false; const m = (Math.max(p.a0, z.a0) + Math.min(p.a1, z.a1)) / 2; return Math.abs(p.R(m) - z.L(m)) < .4 || Math.abs(z.R(m) - p.L(m)) < .4; }), m = o ? (Math.max(p.a0, o.a0) + Math.min(p.a1, o.a1)) / 2 : 0;
    if (!o || o.w + p.w > 8.5) { used.add(p); out.push({ p, of: [p] }); continue; } used.add(p); used.add(o); const [l, r] = p.L(m) < o.L(m) ? [p, o] : [o, p], a0 = Math.max(l.a0, r.a0), a1 = Math.min(l.a1, r.a1);
    out.push({ of: [l, r], p: { ...l, a0, a1, R: r.R, snapR: r.snapR, island: l.snapL && r.snapR, w: r.R(m) - l.L(m), mid: a => (l.L(a) + r.R(a)) / 2, line: a => (l.L(a) + r.R(a)) / 2, holes: [], busy: [] } }); }
  return out;
}
export function principepio(e: Env) {
  const { b, tf, q } = e, s = tf.s, box = (a: [number, number], d: [number, number]) => ({ a: tf.ra(a), d: tf.rd(d) }), gnd = -4.6;
  b.sp.rigid(tf.a(0), () => {
    // iron and glass train shed: low double pitch with a raised lantern, long side towards the platforms
    const S = box([-37, 163], [27.5, 61]), [a0, a1] = S.a, [d0, d1] = S.d, m = (d0 + d1) / 2, hw = (d1 - d0) / 2, eave = 9.2, rise = 7.4, L = 4.2, yl = eave + rise * (1 - L / hw), near = s > 0 ? d0 : d1, o = s > 0 ? -1 : 1;
    for (const k of [-1, 1]) { const A = m + k * (hw + .7), y0 = eave - .28, z = m + k * L; b.sweep('corr', k < 0 ? [[A, y0], [z, yl]] : [[z, yl], [A, y0]], a0 - .6, a1, { col: zinc, vs: 1, step: 40 });
      for (const [u, v] of [[.16, .4], [.56, .8]]) for (let a = a0 + 4; a < a1 - 8; a += 16) { const x = A + (z - A) * u, X = A + (z - A) * v, yy = (d: number) => y0 + (yl - y0) * (d - A) / (z - A) + .05; const c: P3[] = [[Math.min(x, X), yy(Math.min(x, X)), a], [Math.max(x, X), yy(Math.max(x, X)), a], [Math.max(x, X), yy(Math.max(x, X)), a + 6], [Math.min(x, X), yy(Math.min(x, X)), a + 6]]; b.quad('win', c[0], c[1], c[2], c[3], { col: rgb(0x9fb2b6), lit: .5 }); } // translucent panels
      const w = m + k * L; if (k < 0) b.quad('win', [w, yl, a1], [w, yl, a0], [w, yl + 1.3, a0], [w, yl + 1.3, a1], { col: rgb(0x50636a), lit: .5 }); else b.quad('win', [w, yl, a0], [w, yl, a1], [w, yl + 1.3, a1], [w, yl + 1.3, a0], { col: rgb(0x50636a), lit: .5 });
    }
    b.sweep('corr', [[m - L - .5, yl + 1.2], [m, yl + 2.9], [m + L + .5, yl + 1.2]], a0 - .6, a1, { col: rgb(0xa6aeb1), vs: 1, step: 40 });
    b.box('conc', near, gnd, (a0 + a1) / 2, .5, 3.4 - gnd, a1 - a0, { col: wall, us: .25 }); b.box('paint', near + o * .06, 3.4, (a0 + a1) / 2, .5, .16, a1 - a0, { col: trim });
    b.panel('win', near + o * .02, (3.5 + eave) / 2, (a0 + a1) / 2, a1 - a0, eave - 3.5, o < 0 ? 'L' : 'R', { col: rgb(0x3e5159), lit: .6 }); b.box('paint', near + o * .1, eave - .5, (a0 + a1) / 2, .45, .5, a1 - a0, { col: iron }); b.box('paint', near + o * .5, eave - .36, (a0 + a1) / 2, .3, .22, a1 - a0, { col: rgb(0x868e91) });
    const bay = 8, n = Math.round((a1 - a0) / bay);
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; b.rbox('conc', near + o * .3, gnd, a, .5, 3.5 - gnd, .9, { col: rgb(0xcbc6b9) }); b.box('paint', near + o * .3, 3.5, a, .34, eave - 4, .34, { col: iron }); if (i === n) break; const w = (a1 - a0) / n;
      for (let k = 1; k < (q < 1 ? 2 : 5); k++) b.box('paint', near + o * .06, 3.5, a + w * k / (q < 1 ? 2 : 5), .1, eave - 4, .07, { col: iron }); for (const y of [5, 6.5, 7.7]) b.box('paint', near + o * .06, y, a + w / 2, .1, .07, w - .3, { col: iron });
      if (q) for (const z of [-1, 1]) { const f = (k: number): P3 => [near + o * .3, eave - 1.75 + Math.sin(k * Math.PI / 6) * 1.2, a + w / 2 + z * (w / 2 - .17 - (1 - Math.cos(k * Math.PI / 6)) * 1.5)]; for (let k = 0; k < 3; k++) b.beam('paint', f(k), f(k + 1), .12, .1, { col: iron }); } }
    // glazed gable towards the open end of the station
    const g = s > 0 ? a0 : a1, G = s > 0 ? -1 : 1, yy = (d: number) => eave + rise * (1 - Math.abs(d - m) / hw), N = q < 1 ? 6 : 16; b.box('conc', m, gnd, g, hw * 2, 5.2 - gnd, .5, { col: wall, us: .25 });
    for (let i = 0; i < N; i++) { const x = d0 + hw * 2 * i / N, z = d0 + hw * 2 * (i + 1) / N, u = g + G * .04; if (G < 0) b.quad('win', [x, 5.2, u], [z, 5.2, u], [z, yy(z), u], [x, yy(x), u], { col: rgb(0x455a62), lit: .7 }); else b.quad('win', [z, 5.2, u], [x, 5.2, u], [x, yy(x), u], [z, yy(z), u], { col: rgb(0x455a62), lit: .7 }); b.box('paint', x, 5.2, g + G * .1, .12, yy(x) - 5.2, .16, { col: iron }); }
    for (const y of [5.2, 7.4, 9.2]) b.box('paint', m, y, g + G * .12, hw * 2, .16, .18, { col: iron }); for (const k of [-1, 1]) b.beam('paint', [m + k * (hw + .7), eave - .4, g + G * .3], [m, eave + rise - .02, g + G * .3], .3, .5, { col: iron });
    // later extension of the shopping centre, north of the shed
    building(b, { ...box([-194, -37.4], [27.5, 60]), y0: gnd, h: 8.4, floors: 2, wall: 'panel', tint: rgb(0xd8d3c6), win: 'none', trim: rgb(0xb9b7af), roof: 'flat' });
    { const X = box([-194, -37.4], [27.5, 60]), f = (s > 0 ? X.d[0] : X.d[1]) + o * .1, [x0, x1] = X.a; for (let a = x0 + 6; a < x1 - 2; a += 12) b.box('paint', f, gnd, a, .22, 8.2 - gnd, .4, { col: rgb(0x8f9694) }); }
    // passenger building of 1882 along Paseo de la Florida, three pavilions
    const old = { y0: gnd, floors: 2, wall: 'plaster', trim, base: rgb(0xcfc7b5), win: 'arch' as const, quoin: true, roof: 'mansard' as const, roofCol: slate };
    building(b, { ...old, ...box([-14, 141], [61.6, 84]), h: 10.6, tint: cream, rise: 3, bay: 4.4 }); for (const x of [[-15.7, -1.8], [43.3, 82], [127.4, 141.7]] as [number, number][]) building(b, { ...old, ...box(x, [61.3, 89]), h: 13.2, tint: cream, rise: 4.6, bay: 4 });
    // head building of 1928 on Cuesta de San Vicente, white, between two towers
    const head = { y0: gnd, wall: 'plaster', tint: white, trim, base: rgb(0xc9c3b4), quoin: true }; building(b, { ...head, ...box([163, 187.5], [-14, 73]), h: 17, floors: 4, win: 'arch', roof: 'mansard', roofCol: slate, rise: 3.4, bay: 4.6 });
    for (const d of [[-17.4, -3.4], [69.4, 85.5]] as [number, number][]) { const T = box([177, 192], d), x = (T.d[0] + T.d[1]) / 2, z = (T.a[0] + T.a[1]) / 2, r = (T.d[1] - T.d[0]) * .42; building(b, { ...head, ...T, h: 24, floors: 5, win: 'arch', roof: 'flat', bay: 3.6 }); b.add('plaster', latheT([[1, 0], [1, .92], [1.09, .93], [1.09, 1]], 24), x, 24, z, { sc: [r, 4.2, r], col: white }); for (let i = 0; i < 8; i++) { const t = (i + .5) * Math.PI / 4; b.box('win', x + Math.cos(t) * (r - .1), 24.8, z + Math.sin(t) * (r - .1), 1.3, 2.4, 1.3, { col: rgb(0x34454c), ry: t, lit: .5 }); } b.add('paint', dome, x, 28.2, z, { sc: [r, r * .95, r], col: slate }); }
  });
  // canopies on every platform up to the concourse
  const G = islands(e); for (const { p, of } of G) { const [x0, x1] = tf.ra([p.w > 7.15 ? -118 : -150, 84.5]); trussCanopy(e, p, x0, x1); if (of.length > 1) { const c = e.covers.pop()!; for (const z of of) { z.busy.push(...p.busy); e.covers.push({ ...c, p: z, a0: Math.max(c.a0, z.a0), a1: Math.min(c.a1, z.a1) }); } } }
  // concrete slab with the Cercanías concourse on top, over the south end of the platforms
  const [c0, c1] = tf.ra([85.3, 98]), [w0, w1] = tf.rd([-32.7, 27.2]); b.ambient = .22; b.inside = (a, y) => a > c0 && a < c1 && y < 7.05 && y > -2; for (const p of e.plats) if (p.w > 3) lightLine(b, () => p.mid(tf.a(85)), 5.6, c0, c1, .2, 2.2, [1.8, 1.2]);
  hall(b, { a0: c0, a1: c1, wl: () => w0, wr: () => w1, bands: [{ y0: -.5, y1: 7, m: 'conc', col: wall }], ceil: [[0, 7], [1, 7]], ceilMat: 'conc', ceilCol: rgb(0xaaa79e), portal: s > 0 ? [false, true] : [true, false], tracks: e.tr }); e.shell = tf.ra([77.5, 98]); 
  { const x0 = s > 0 ? c1 : c0 - 30, x1 = x0 + 30, z = s > 0 ? x1 : x0, k: RGB = [.012, .012, .013], o = { col: k, lit: 0 }; for (const [l, r] of (e.c.route.startsWith('C7') ? [[w0, w1]] : [[w0, -5], [5, w1]])) if (r - l > .5) b.panel('paint', (l + r) / 2, 3, z, r - l, 8, s > 0 ? 'B' : 'F', o); b.panel('paint', w0, 3, (x0 + x1) / 2, 30, 8, 'R', o); b.panel('paint', w1, 3, (x0 + x1) / 2, 30, 8, 'L', o); } // darkness under the head building, beside the running tunnel
  for (const z of [c0 + 3, c0 + 9.5]) b.box('conc', (w0 + w1) / 2, 6.35, z, w1 - w0, .65, .6, { col: rgb(0xa5a199), us: .25 });
  b.sp.rigid(tf.a(85.3), () => building(b, { a: tf.ra([85.3, 162.6]), d: [w0, w1], y0: 7.02, h: 11.6, floors: 1, wall: 'conc', tint: rgb(0xd4d0c5), win: 'band', trim: rgb(0x8b8f8d), roof: 'flat' }));
  const f = tf.a(85.3); b.box('conc', (w0 + w1) / 2, 6.3, f - s * .2, w1 - w0, 1.1, .45, { col: rgb(0xc3beb2), us: .25 }); signBox(b, 0, 8.1, f - s * .5, 7, 1.03, s > 0 ? 'B' : 'F', U.name, { lit: 1 });
  for (const { p, of } of G) { const run = (7.02 - p.h) * 1.75, z = f - s * run, d = p.mid(z); if (z < p.a0 || z > p.a1) continue; stairs(b, d, z, s as 1 | -1, p.h, 7.02, 2, { glass: true }); for (const k of of) k.busy.push({ a0: Math.min(z, f) - .6, a1: Math.max(z, f) + .6, d0: d - 1.3, d1: d + 1.3 }); }
}
