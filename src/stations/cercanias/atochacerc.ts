// Atocha Cercanías: Moneo's hall over ten tracks and five platforms, numbered as in service. One row of giant columns
// on the middle platform carries girders to both side walls; galleries run round the hall one level above the tracks.
import * as THREE from 'three';
import { codeOf, departures, type Dep, hhmm, idle, nameOf, list, platform, viaPlate } from '../../world/screens';
import { hall } from './arch';
import { type Env, gates } from './furnish';
import { type Builder, type P3, type RGB, type UV, bevT, latheT, merge, rgb, rng } from './geo';
import { ad, C, K, lift, signBox, stairs } from './kit';
import type { Spot } from './people';
import { U, roundel } from './signs';
import { bake, canvasTex } from './tex';

/** Track 8, not on the open map yet: laid beside track 9, 3.8 m nearer to track 7, and joining 9 beyond the south end. */
const GAP8 = (a: number) => 3.8 * Math.min(1, Math.max(0, (a + 176) / 60)) ** 1.5;
/** Adds track 8 to the tracks seen by everything built from here on and gives platform 7-8 its real, narrower shape. */
export function eighth(e: Env): (a: number) => number {
  const { tf } = e, raw = e.tr, a0 = tf.a(0), refA = (a: number) => (a - a0) / tf.s, far = (a: number) => { const T = raw(a).map(t => tf.s * t - tf.s * tf.d(0)).filter(t => t < -39.5 && t > -50.5); return T.length ? Math.max(...T) : -46.2; }, eight = (a: number) => { const r = refA(a); return tf.d(far(a) + GAP8(r)); }, cache = new Map<number, number[]>();
  const [n0, n1] = tf.ra([-168, 128]), on = (a: number) => a > n0 && a < n1;
  e.tr = a => { const k = Math.round(a * 2); let t = cache.get(k); if (!t) { t = raw(a); if (on(a)) { const x = eight(a); if (!t.some(y => Math.abs(y - x) < 1.6)) t = [...t, x].sort((p, q) => p - q); } cache.set(k, t); } return t; };
  for (const p of e.plats) {
    const m = (p.a0 + p.a1) / 2, x = eight(m); if (x < p.L(m) || x > p.R(m)) continue; const left = Math.abs(p.L(m) - x) < Math.abs(p.R(m) - x), L0 = p.L, R0 = p.R; // the edge nearest to track 8 moves in to it
    if (left) p.L = a => eight(a) + 1.65; else p.R = a => eight(a) - 1.65; p.mid = a => (p.L(a) + p.R(a)) / 2; p.line = p.mid; p.ref = left ? R0 : L0; p.w = p.R(m) - p.L(m);
  }
  return eight;
}
/** Which platform track a train uses, from where it comes and where it goes (es.wikipedia, "Estación de Atocha-Cercanías"). */
const viaFor = (d: Dep): number => { const n = d.stops[0]?.[1]; return d.line === 'C5' ? (n === '18003' ? 10 : 9) : n === '18001' ? 2 : n === '18101' ? 5 : n === '70002' ? 3 : n === '18003' ? 4 : 7; };
/** Track plates with the next train of each track: one texture, two columns of five. */
function screens(e: Env) {
  const { c } = e, code = codeOf(c.route, c.index), due = (c.due?.(c.index) ?? 30600) / 60, all = departures(code), line = c.line.replace('-', ''), until = (d: Dep) => (d.min - due + 1440) % 1440, k = e.q > 1 ? 1 : .5;
  return canvasTex(2048 * k, 1024 * k, g => { g.scale(k, k); for (let v = 1; v <= 10; v++) {
    const x = (v % 2 ? 0 : 1) * 512, y = ((v - 1) >> 1) * 200, d = all.filter(o => viaFor(o) === v && until(o) < 60).sort((p, q) => until(p) - until(q))[0]; viaPlate(g, x, y, 156, 200, String(v));
    if (v === e.via) { const C = Array.from({ length: c.count - c.index - 1 }, (_, i) => codeOf(c.route, c.index + 1 + i)); if (C.length) platform(g, x + 156, y, 356, 200, { when: hhmm(due), line, dest: C[C.length - 1], product: 'CERCANIAS', num: all.find(o => o.line === line && o.stops[0][1] === C[0])?.num ?? '', stops: C.map((s, i): [string, string] => [hhmm((c.due?.(c.index + 1 + i) ?? 0) / 60), s]) }); }
    else if (d) platform(g, x + 156, y, 356, 200, { when: hhmm(d.min), line: d.line, dest: d.dest, product: 'CERCANIAS', num: d.num, stops: d.stops.map(([t, s]): [string, string] => [hhmm(t), s]) }); else idle(g, x + 156, y, 356, 200, hhmm(due)); } const rows = all.filter(o => until(o) < 90).sort((p, q) => until(p) - until(q)).slice(0, 11).map(o => ({ when: until(o) < 16 ? `${Math.round(until(o))} min` : hhmm(o.min), line: o.line, dest: o.dest, via: o.stops.slice(0, -1).map(x => x[1]), product: 'CERCANIAS', num: o.num, plat: until(o) < 25 ? String(viaFor(o)) : '' })); list(g, 1024, 0, 1024, 853, 900, ['Estación de', nameOf(code) || 'Madrid Atocha Cercanías'], hhmm(due), rows); }, { repeat: false, aniso: 16 });
}
const plateUV = (v: number): UV => { const x = v % 2 ? 0 : 512, y = ((v - 1) >> 1) * 200; return [x / 2048, y / 1024, (x + 512) / 2048, (y + 200) / 1024]; }, LIST: UV = [.5, 0, 1, 853 / 1024];
const RED = rgb(0xc3121c), GREY = rgb(0xa9adae), POST = rgb(0x596067), CONC = rgb(0x7f766a), BROWN = rgb(0x6d6358);
/** Own drawing sheet: red track diamonds, red mosaic, the Cercanías panel of the pillars, the notice between the diamonds and the pierced balustrade. */
const S = (x: number, y: number, w: number, h: number): UV => [(x + 1) / 1024, (y + 1) / 1024, (x + w - 1) / 1024, (y + h - 1) / 1024], ART = { dia: (v: number) => S(((v - 1) % 8) * 128, v > 8 ? 128 : 0, 128, 128), mos: S(0, 256, 256, 256), pan: S(256, 256, 160, 256), note: S(256, 128, 512, 128), rail: S(0, 512, 1024, 512), frame: S(420, 256, 300, 256) };
const art = () => canvasTex(1024, 1024, g => {
  g.clearRect(0, 0, 1024, 1024); const r = rng(7); g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let v = 1; v <= 10; v++) { const x = ((v - 1) % 8) * 128 + 64, y = v > 8 ? 192 : 64; g.fillStyle = '#c4151c'; g.beginPath(); g.moveTo(x, y - 62); g.lineTo(x + 62, y); g.lineTo(x, y + 62); g.lineTo(x - 62, y); g.fill(); g.fillStyle = '#f3efe9'; g.font = '700 66px Arial, sans-serif'; g.fillText(String(v), x, y + 4, 62); }
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const x = i * 51.2, y = 256 + j * 51.2, m = 51.2, k = r() * 14, f = (c: string, P: [number, number][]) => { g.fillStyle = c; g.beginPath(); P.forEach(([u, v]) => g.lineTo(x + u * m, y + v * m)); g.fill(); }; g.fillStyle = '#5a0c0d'; g.fillRect(x, y, m, m); f(`rgb(${196 + k | 0},30,30)`, [[.04, .04], [.96, .04], [.5, .5]]); f(`rgb(${168 + k | 0},22,24)`, [[.04, .04], [.5, .5], [.04, .96]]); f(`rgb(${150 + k | 0},18,20)`, [[.96, .04], [.96, .96], [.5, .5]]); f(`rgb(${122 + k | 0},14,16)`, [[.04, .96], [.5, .5], [.96, .96]]); } // raised square studs
  g.fillStyle = '#f1f0ec'; g.fillRect(256, 256, 160, 256); g.fillStyle = '#c4151c'; g.fillRect(264, 264, 144, 6); roundel(g, 336, 330, 50); g.fillStyle = '#c4151c'; g.font = '700 26px Arial, sans-serif'; g.fillText('Cercanías', 336, 410, 140); g.fillStyle = '#4a4d50'; g.font = '700 22px Arial, sans-serif'; g.fillText('Renfe', 336, 446); g.fillRect(276, 474, 120, 3);
  g.fillStyle = '#d9ddd6'; g.fillRect(256, 128, 512, 128); g.fillStyle = '#8b9190'; g.fillRect(510, 128, 3, 128); g.fillStyle = '#565c5e'; g.font = '600 24px Arial, sans-serif'; g.textAlign = 'left'; ['Acceso a andenes', 'Access to platforms', 'Trenes de Cercanías'].forEach((t, i) => { g.fillText(t, 274, 164 + i * 30, 220); }); ['Mantenga libre', 'el paso en las', 'escaleras mecánicas'].forEach((t, i) => g.fillText(t, 530, 164 + i * 30, 224));
  g.fillStyle = '#b9141b'; g.fillRect(420, 256, 300, 256); g.fillStyle = '#e9e8e2'; g.fillRect(438, 312, 264, 184); g.fillStyle = '#fff'; g.font = '700 30px Arial, sans-serif'; g.fillText('Atocha', 446, 286); g.fillStyle = '#747a7c'; for (let i = 0; i < 11; i++) g.fillRect(452, 330 + i * 14, 120 + r() * 110, 4);
  // balustrade panel: cut into four by its diagonals, each quarter pierced with nested triangles
  g.strokeStyle = '#fff'; g.lineJoin = 'miter'; g.lineWidth = 22; g.strokeRect(11, 523, 1002, 490); const Q: [number, number][] = [[14, 526], [1010, 526], [1010, 1010], [14, 1010]], cx = 512, cy = 768; g.lineWidth = 13; for (let i = 0; i < 4; i++) { const T: [number, number][] = [Q[i], Q[(i + 1) % 4], [cx, cy]], l = T.map((_, k) => Math.hypot(T[(k + 1) % 3][0] - T[(k + 2) % 3][0], T[(k + 1) % 3][1] - T[(k + 2) % 3][1])), sum = l[0] + l[1] + l[2], I = [0, 1].map(k => (T[0][k] * l[0] + T[1][k] * l[1] + T[2][k] * l[2]) / sum), rad = 996 * 242 * 2 / 2 / sum / (i % 2 ? 1 : 1), n = Math.floor(rad / 25); for (let k = 0; k < n; k++) { const f = 1 - k / n; g.beginPath(); T.forEach(([x, y], m) => { const u = I[0] + (x - I[0]) * f, v = I[1] + (y - I[1]) * f; if (m) g.lineTo(u, v); else g.moveTo(u, v); }); g.closePath(); g.stroke(); } } g.lineWidth = 8; g.beginPath(); g.moveTo(cx, 520); g.lineTo(cx, 1016); g.moveTo(10, cy); g.lineTo(1014, cy); g.stroke();
}, { repeat: false, aniso: 16 });
/** Polished terracotta floor in one metre slabs, trodden and patched. */
const terracotta = () => canvasTex(512, 512, (g, w) => { const r = rng(31); g.fillStyle = 'rgb(114,76,58)'; g.fillRect(0, 0, w, w); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const k = r(); g.fillStyle = `rgba(${k < .5 ? '80,42,28' : '190,130,98'},${.02 + r() * .06})`; g.fillRect(i * w / 6, j * w / 6, w / 6, w / 6); } g.fillStyle = 'rgba(80,42,28,.28)'; for (let i = 0; i < 6; i++) { g.fillRect(i * w / 6, 0, 1.2, w); g.fillRect(0, i * w / 6, w, 1.2); } for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${r() < .5 ? '60,30,20' : '235,180,150'},${.05 + r() * .12})`; g.fillRect(r() * w, r() * w, 1 + r() * 2, 1 + r() * 2); } for (let i = 0; i < 16; i++) { const x = r() * w, y = r() * w, R = 30 + r() * 80, d = g.createRadialGradient(x, y, 0, x, y, R); d.addColorStop(0, 'rgba(70,38,26,.13)'); d.addColorStop(1, 'rgba(70,38,26,0)'); g.fillStyle = d; g.fillRect(0, 0, w, w); } }, { aniso: 16 });
/** Platform edge, 1.25 m across by 2.4 m: grey granite, one worn yellow line, then the terracotta. */
const edging = () => canvasTex(256, 512, (g, w, h) => { const r = rng(12), X = (m: number) => m / 1.25 * w; g.fillStyle = 'rgb(114,76,58)'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgb(108,108,103)'; g.fillRect(0, 0, X(.74), h); for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(${r() < .5 ? '40,40,38' : '190,188,180'},${.08 + r() * .16})`; g.fillRect(r() * X(.74), r() * h, 1.5, 1.5); } g.fillStyle = 'rgba(40,40,38,.55)'; for (let k = 0; k < 2; k++) g.fillRect(0, k * h / 2, X(.74), 2.5); g.fillStyle = 'rgb(178,142,40)'; g.fillRect(X(.72), 0, X(.11), h); for (let i = 0; i < 150; i++) { g.fillStyle = `rgba(${r() < .6 ? '110,95,60' : '225,190,80'},${.15 + r() * .3})`; g.fillRect(X(.72 + r() * .11), r() * h, 1 + r() * 4, 1 + r() * 7); } g.fillStyle = 'rgba(80,42,28,.3)'; for (let k = 0; k < 2; k++) g.fillRect(X(.83), k * h / 2, w, 1.4); }, { aniso: 16 });
/** The polished floor mirrors the bright south end of the hall in long, uneven streaks. */
const sheen = (south: THREE.Vector3, day: number) => (s: THREE.WebGLProgramParametersWithUniforms) => { s.uniforms.uSouth = { value: south }; s.uniforms.uDay = { value: day }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSouth;uniform float uDay;').replace('#include <opaque_fragment>', `{vec3 v=normalize((vec4(-vViewPosition,0.)*viewMatrix).xyz);float g=pow(1.-abs(v.y),7.),k=max(0.,dot(normalize(vec3(v.x,0.,v.z)),uSouth)),w=.74+.26*sin(vMapUv.y*7.);outgoingLight+=vec3(.92,.96,1.)*g*(.03+.5*pow(k,10.)*w)*(.12+.88*uDay);}\n#include <opaque_fragment>`); };
/** Dark slabs of the galleries. */
const floorTex = () => canvasTex(512, 512, (g, w) => { const r = rng(44); g.fillStyle = 'rgb(176,175,172)'; g.fillRect(0, 0, w, w); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = `rgba(30,30,30,${r() * .12})`; g.fillRect(i * w / 2, j * w / 2, w / 2, w / 2); } for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${r() < .5 ? '30,30,30' : '240,240,235'},${.04 + r() * .1})`; g.fillRect(r() * w, r() * w, 2, 2); } g.fillStyle = 'rgba(20,20,20,.5)'; for (let i = 0; i < 2; i++) { g.fillRect(i * w / 2, 0, 2, w); g.fillRect(0, i * w / 2, w, 2); } }, { aniso: 16 });
/** Hoop at the foot of each escalator balustrade. */
const hoop = (b: Builder, d: number, y: number, a: number, dir: number) => b.pipe('metal', Array.from({ length: 9 }, (_, i): P3 => { const t = i / 8 * Math.PI; return [d, y + .1 + .92 * Math.sin(t) ** .6, a - dir * (.05 + .62 * (1 - Math.cos(t)) / 2)]; }), .032, { col: rgb(0xc9cdcf) });
/** One escalator lane; `out` lists the sides that carry the solid red cladding. */
function escalator(b: Builder, d: number, a: number, dir: 1 | -1, y0: number, y1: number, w: number, out: number[]) {
  const run = (y1 - y0) * 1.75, E = a + dir * run, dk = rgb(0x4a4e52), n = b.q < 1 ? 14 : Math.round((y1 - y0) / .2), q = (m: string, A: P3, B: P3, D: P3, F: P3, col: RGB) => (dir > 0 ? b.quad(m, A, B, D, F, { col }) : b.quad(m, B, A, F, D, { col })), l = d - w / 2 + .17, r = d + w / 2 - .17;
  for (let k = 0; k < n; k++) { const Y = y0 + (y1 - y0) * k / n, H = (y1 - y0) / n, A = a + dir * run * k / n, Z = a + dir * run * (k + 1) / n; q('paint', [l, Y, A], [r, Y, A], [r, Y + H, A], [l, Y + H, A], rgb(0x2b2e31)); q('paint', [l, Y + H, A], [r, Y + H, A], [r, Y + H, Z], [l, Y + H, Z], rgb(0x777d82)); if (b.q > 1) b.panel('paint', d, Y + H + .003, A + dir * .025, r - l, .035, 'U', { col: C.yellow }); }
  for (const s of [-1, 1]) { const x = d + s * (w / 2 - .085), top = .92, P: P3[] = [[x, y0 + top, a - dir * .95], [x, y0 + top, a - dir * .2], [x, y1 + top, E - dir * .1], [x, y1 + top, E + dir * .75]]; b.pipe('paint', P, .04, { col: rgb(0x17191b) });
    b.quad('glass', [x, y0 + .3, a], [x, y1 + .3, E], [x, y1 + top, E], [x, y0 + top, a], { col: C.glass }); b.beam('metal', [x, y0 + .16, a], [x, y1 + .16, E], .17, .3, { col: rgb(0xb4babd) }); for (const [z, y] of [[a - dir * .5, y0], [E + dir * .35, y1]] as const) b.box('paint', x, y, z, .15, .86, .95, { col: dk }); if (b.q) hoop(b, x, y0, a - dir * 1.15, dir);
    if (out.includes(s)) { const X = d + s * (w / 2 + .03), f = (A: P3, B: P3, D: P3, F: P3, col: RGB) => ((s > 0) === (dir > 0) ? b.quad('paint', A, B, D, F, { col }) : b.quad('paint', B, A, F, D, { col })), t0 = y0 + .52, t1 = y1 + .52, u = .95; // red band down to the floor, dark cladding behind it
      f([X, y0, a - dir * u], [X, y0, a], [X, t0, a], [X, t0, a - dir * u], RED); f([X, y0, a], [X, y0, a + dir * 1.9], [X, y0 + 1.9 / 1.75 + .52, a + dir * 1.9], [X, t0, a], RED); f([X, y0, a + dir * 1.9], [X, y1 - 1.9 / 1.75, E], [X, t1, E], [X, y0 + 1.9 / 1.75 + .52, a + dir * 1.9], RED); f([X, y1 - 1.1, E], [X, y1 - 1.1, E + dir * u], [X, t1, E + dir * u], [X, t1, E], RED);
      const Y = X - s * .06; f([Y, y0, a + dir * 1.9], [Y, y0, a + dir * 6.4], [Y, y0 + 4.5 / 1.75, a + dir * 6.4], [Y, y0 + .03, a + dir * 1.9], rgb(0x4b535c)); } }
  q('paint', [d + w / 2, y0 - 1, a + dir * .6], [d - w / 2, y0 - 1, a + dir * .6], [d - w / 2, y1 - 1.06, E], [d + w / 2, y1 - 1.06, E], dk); if (dir > 0) b.panel('paint', d, (y0 + 1.3), a + dir * 6.4, w, 2.6, 'F', { col: rgb(0x4b535c) }); else b.panel('paint', d, (y0 + 1.3), a + dir * 6.4, w, 2.6, 'B', { col: rgb(0x4b535c) });
  for (const [z, y] of [[a - dir * .5, y0], [E + dir * .4, y1]] as const) b.box('paint', d, y, z, w - .3, .025, 1, { col: rgb(0x7f8589) }); return E;
}
/** Ballast, sleepers and rails of the added track. */
function lay(e: Env, at: (a: number) => number, a0: number, a1: number) {
  const { b, q } = e, k = rgb(0x5f5850); b.sweep('conc', a => { const d = at(a); return [[d + 2.2, -.5], [d + 1.6, -.17], [d - 1.6, -.17], [d - 2.2, -.5]]; }, a0, a1, { col: k, vs: .5, lit: .06 });
  for (const s of [-1, 1]) b.sweep('metal', a => { const d = at(a) + s * .87; return [[d + .036, -.16], [d + .036, 0], [d - .036, 0], [d - .036, -.16]]; }, a0, a1, { col: rgb(0x8a817a), lit: .25 }); if (q) for (let a = a0 + .3; a < a1; a += q > 1 ? .6 : 1.2) b.box('conc', at(a), -.22, a, 2.6, .07, .26, { col: rgb(0x9b968c), skip: 'd', lit: .06 });
}
/** Column with a ribbed lower band. */
const shaft = latheT([[1, 0], [1, 1]], 32), ribs = latheT([[1.02, 0], ...Array.from({ length: 13 }, (_, i): [number, number][] => [[1.035, .06 + i * .115], [1.035, .12 + i * .115], [1, .14 + i * .115], [1, .16 + i * .115]]).flat()], 32);
/** Bench: grey frame, red back and arms. */
const bench = merge([{ t: bevT(1.8, .05, .46, .02), y: .43, c: rgb(0x70757a) }, { t: bevT(1.8, .42, .04, .02), y: .52, z: .24, rx: .14, c: rgb(0x7d8287) }, ...[-.93, .93].flatMap(x => [{ t: bevT(.06, .72, .5, .02), x, c: RED }]), ...[-.32, .32].map(x => ({ t: bevT(.04, .16, .4, .01), x, y: .48, c: rgb(0x55595c) }))]);
const HALL: [number, number] = [-60, 114], STEP = 12, C0 = -58, TOP = 12.9, SOF = 11, DROP = 10.1, MZ = 6.35, FL = 6.85, ROWS = [-44.4, -30.7, -16.4, -1.9];
export function* atochaCercanias(e: Env): Generator<void, void> {
  const { b, tf, q } = e, eight = eighth(e), s = tf.s, Z = tf.a, X = tf.d, [a0, a1] = tf.ra(HALL), [w0, w1] = tf.rd([-60.2, 16.2]), L = w1 - w0, wm = (w0 + w1) / 2, hour = ((e.c.due?.(e.c.index) ?? 43200) / 3600) % 24, day = Math.min(1, Math.max(0, (hour - 6.6) / 1.2)) * Math.min(1, Math.max(0, (20.9 - hour) / 1.2)); // daylight in the roof lights when the train calls
  yield;
  e.via = s > 0 ? 2 : 3; // numbers run from 1 on the street side to 10 beside the high-speed hall
  yield;
  const P = e.plats.filter(p => p.a1 - p.a0 > 60 && p.w > 4), mids = [5.3, -9.25, -23.4, -37.7, -51.4], find = (d: number) => P.find(p => Math.abs(p.mid(Z(0)) - X(d)) < 4), five = mids.map(find), F: 'F' | 'B' = s > 0 ? 'F' : 'B', N: 'F' | 'B' = s > 0 ? 'B' : 'F'; void F; void N;
  yield;
  const [o0, o1] = tf.ra(HALL); // the open stretch south of the hall is lit by the sun
  yield;
  b.indoor = false; b.inside = a => a > o0 - .01 && a < o1 + .01; b.ambient = .13; for (const d of ROWS) b.addLamp({ d: X(d), y: TOP - .6, a0, a1, i: .5 + 2.6 * day }); for (const d of [15, -59]) b.addLamp({ d: X(d), y: 10.4, a0, a1, i: .3 + 1.2 * day }); for (const p of P) b.addLamp({ d: p.mid(0), y: 4.9, a0: Math.max(p.a0, o0), a1: Math.min(p.a1, o1), i: 1.5 });
  yield;
  e.shell = tf.ra([-141, HALL[1]]); hall(b, { a0, a1, wl: () => w0, wr: () => w1, tracks: e.tr, bands: [{ y0: 11.4, y1: TOP, m: 'conc', col: BROWN }, { y0: 9.5, y1: 11.4, m: 'paint', col: [.93, .97, 1], lit: .05 + 1.1 * day }, { y0: -.5, y1: 9.5, m: 'conc', col: BROWN, vs: .25 }], ceil: [[0, TOP], [1, TOP]], ceilMat: 'conc', ceilCol: CONC, ceilVs: .25, portal: s > 0 ? [false, true] : [true, false], portalMat: 'conc', portalCol: BROWN });
  yield;
  const five0 = five[2]?.mid ?? (() => X(-23.4)), sup = (a: number) => [X(-60.2), five0(a), X(16.2)].sort((x, y) => x - y), box = b.box.bind(b);
  yield;
  const girders: number[] = []; for (let r = C0; r < HALL[1]; r += STEP) girders.push(r);
  yield;
  for (const r of girders) { // girders, straight-haunched at the supports, on one giant column and two wall piers
    const a = Z(r), T = sup(a), w = .5; for (let k = 0; k < 2; k++) { const x0 = T[k], x1 = T[k + 1], hx = 8, pts: [number, number][] = [[x0, DROP], [x0 + 1.2, DROP], [x0 + hx, SOF], [(x0 + x1) / 2, SOF], [x1 - hx, SOF], [x1 - 1.2, DROP], [x1, DROP]]; for (let i = 0; i + 1 < pts.length; i++) { const [x, y] = pts[i], [v, u] = pts[i + 1], uv: UV = [x * .125, 0, v * .125, .3]; b.quad('conc', [x, y, a - w], [v, u, a - w], [v, TOP, a - w], [x, TOP, a - w], { col: CONC, uv }); b.quad('conc', [v, u, a + w], [x, y, a + w], [x, TOP, a + w], [v, TOP, a + w], { col: CONC, uv }); b.quad('conc', [x, y, a + w], [v, u, a + w], [v, u, a - w], [x, y, a - w], { col: BROWN, uv }); } }
    for (const [d, f] of [[w0, 1], [w1, -1]]) box('conc', d + f * .3, -.5, a, .6, DROP + .5, 1.1, { col: BROWN, us: .25 });
    const p = five[2]; if (p) { const on = a > p.a0 + 1 && a < p.a1 - 1, y = on ? p.h : -.5, d = T[1], col = rgb(0x86877b); b.add('conc', shaft, d, y, a, { sc: [.8, DROP - y, .8], col }); b.add('conc', ribs, d, y, a, { sc: [.8, 1, .8], col: rgb(0x70726a) }); p.busy.push({ a0: a - 1.1, a1: a + 1.1, d0: d - .95, d1: d + .95 }); }
  }
  yield;
  const tube = (A: P3, B: P3, w = .055) => b.beam('paint', A, B, w, w, { col: rgb(0x74797a) });
  yield;
  const truss = (zc: number) => { const x0 = w0 + 4.6, x1 = w1 - 4.6, n = q ? 58 : 28, dk = rgb(0x4d5356); for (const y of [7.1, 7.72]) b.beam('paint', [x0, y, zc], [x1, y, zc], .08, .08, { col: dk }); for (let k = 0; k < n; k++) b.beam('paint', [x0 + (x1 - x0) * k / n, k % 2 ? 7.72 : 7.1, zc], [x0 + (x1 - x0) * (k + 1) / n, k % 2 ? 7.1 : 7.72, zc], .045, .045, { col: dk });
    for (const d of e.tr(zc)) if (d > w0 + 2 && d < w1 - 2) { const f = d > five0(zc) ? 1 : -1; b.pipe('paint', [[d + f * 1.25, 7.1, zc], [d + f * 1.25, 6.35, zc], [d + f * 1.05, 6.12, zc], [d + f * .2, 6.05, zc]], .035, { col: dk }); b.pipe('paint', [[d + f * 1.05, 6.12, zc], [d + f * .75, 5.55, zc], [d, 5.36, zc]], .02, { col: dk }); box('paint', d + f * .55, 6.03, zc, .22, .1, .1, { col: rgb(0x6d3a2a) }); } };
  yield;
  for (const r of [-74, -98, -122]) { truss(Z(r)); for (const d of [w0 + 4.6, w1 - 4.6]) for (const o of [-.15, .15]) box('paint', d + o, -.6, Z(r), .08, 9, .2, { col: rgb(0x6a7073) }); }
  yield;
  for (let i = 0; i < girders.length; i++) { // between girders: ribs along the hall, roof lights, and the steel pyramids that carry the overhead line
    const g0 = i ? girders[i] + .5 : girders[0] + .5, g1 = i + 1 < girders.length ? girders[i + 1] - .5 : HALL[1], c = (g0 + g1) / 2, [z0, z1] = tf.ra([g0, g1]), zc = Z(c), lit = g1 - g0 > 9; if (g1 - g0 < 2) continue;
    const row = ROWS.map(d => X(d)); for (let d = w0 + 2.1; d < w1 - 1; d += 2.9) { const sky = lit && row.some(x => Math.abs(x - d) < 1.6); for (const [u, v] of sky ? [[z0, zc - 2.7], [zc + 2.7, z1]] : [[z0, z1]]) box('conc', d, TOP - .95, (u + v) / 2, .36, .95, v - u, { col: CONC, us: .25, skip: 'fbu' }); }
    if (!lit) continue; for (const d of row) {
      for (const zz of [-1, 1]) { box('conc', d, TOP - .95, zc + zz * 2.7, 5.4, .95, .3, { col: CONC, us: .25, skip: 'u' }); box('conc', d + zz * 2.35, TOP - .95, zc, .3, .95, 5.1, { col: rgb(0xb4aea2), us: .25, skip: 'ufb', lit: .15 + .75 * day }); } b.panel('paint', d, TOP - .03, zc, 4.4, 5.1, 'D', { col: rgb(0xeaf3f8), lit: .04 + 1.7 * day }); if (q) for (const o of [-.75, .75]) box('paint', d + o, TOP - .1, zc, .06, .07, 5.1, { col: C.dark });
      if (c > 76 || Math.abs(c + 28) < 4) continue; const y1 = TOP - .75, y0 = 7.8, h = 1.75, t = .22, K4 = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let j = 0; j < 4; j++) { const [u, v] = K4[j], [m, n] = K4[(j + 1) % 4], pt = (x: number, z: number, k: number): P3 => { const f = h + (t - h) * k; return [d + x * f, y1 + (y0 - y1) * k, zc + z * f]; }; tube(pt(u, v, 0), pt(u, v, 1)); tube(pt(u, v, 0), pt(m, n, 0)); tube(pt(u, v, .52), pt(m, n, .52)); if (q) { tube(pt((u + m) / 2, (v + n) / 2, 0), pt(u, v, 1), .045); tube(pt((u + m) / 2, (v + n) / 2, 0), pt(m, n, 1), .045); tube(pt(u, v, .52), pt((u + m) / 2, (v + n) / 2, .28), .04); } }
      tube([d, y0, zc], [d, 7.1, zc], .09);
    }
    if (c < 76 && Math.abs(c + 28) >= 4) truss(zc);
  }
  // tracks set in a concrete slab, with drain slots between the rails
  yield;
  for (const t0 of e.tr(Z(20))) { if (t0 < w0 || t0 > w1) continue; let last = t0; const at = (a: number) => e.tr(a).reduce((m, x) => (Math.abs(x - last) < Math.abs(m - last) ? x : m), 1e9), path = new Map<number, [number, number, number]>(); for (let r = a0; r <= a1 + .1; r += .5) { const c = at(r), T = e.tr(r), l = Math.max(...T.filter(x => x < c - 1), -1e9), g = Math.min(...T.filter(x => x > c + 1), 1e9); last = c; path.set(Math.round(r * 2), [c, Math.max(c - 1.72, (c + l) / 2, w0), Math.min(c + 1.72, (c + g) / 2, w1)]); } const get = (a: number) => path.get(Math.round(Math.max(a0, Math.min(a1, a)) * 2))!;
    b.sweep('conc', a => { const [c, l, r] = get(a), G = .87, k = .09; return [[r, -.05], [c + G + k, -.05], [c + G + k, -.12], [c + G - k, -.12], [c + G - k, -.05], [c + .3, -.06], [c - .3, -.06], [c - G + k, -.05], [c - G + k, -.12], [c - G - k, -.12], [c - G - k, -.05], [l, -.05]].map(([d, y], i): [number, number, undefined, number] => [d, y, undefined, i > 1 && i < 4 || i > 7 && i < 10 ? .4 : 1]).reverse(); }, a0, a1, { col: rgb(0x6d6a64) });
    if (q) for (let a = a0 + 3; a < a1; a += 13) { const [c] = get(a); b.panel('paint', c, -.045, a, .2, 2.6, 'U', { col: rgb(0x2a2a28) }); b.panel('paint', c + .55, -.042, a + 2.2, .3, .42, 'U', { col: rgb(0x2b2b29) }); } }
  // galleries along both walls, the concourse over the north end and the walkway across the south
  yield;
  const slab = (r0: number, r1: number, d0: number, d1: number) => { const [u, v] = tf.ra([r0, r1]), [l, r] = tf.rd([d0, d1]), n = Math.max(1, Math.round((r - l) / 3)), row = (y: number, up: boolean) => () => Array.from({ length: n + 1 }, (_, i): [number, number] => [up ? l + (r - l) * i / n : r - (r - l) * i / n, y]); b.sweep('conc', row(MZ, false), u, v, { col: BROWN }); b.sweep('atf', row(FL, true), u, v, { col: rgb(0x7b7a76), vs: .4 }); };
  yield;
  const kerb = (A: [number, number], B: [number, number]) => { // edge beam, posts, handrail and pierced panels between two reference points [ahead, right]
    const p: P3 = [X(A[1]), FL, Z(A[0])], r: P3 = [X(B[1]), FL, Z(B[0])], len = Math.hypot(r[0] - p[0], r[2] - p[2]), n = Math.max(1, Math.round(len / 2.1)), k = (t: number, y: number): P3 => [p[0] + (r[0] - p[0]) * t, FL + y, p[2] + (r[2] - p[2]) * t], lon = Math.abs(r[2] - p[2]) > Math.abs(r[0] - p[0]), near = Math.min(Math.abs(p[0]), Math.abs(r[0])) < 40;
    b.beam('conc', k(0, -.22), k(1, -.22), .34, .66, { col: rgb(0x8f8a80) }); b.pipe('metal', [k(0, 1.08), k(1, 1.08)], .06, { col: rgb(0xc6cacc), seg: near ? 12 : 6 });
    for (let i = 0; i <= n; i++) { const o = k(i / n, 0); box('paint', o[0], FL + .1, o[2], .09, .96, .09, { col: POST }); if (i === n) break; const g = .13 / (len / n), a = k((i + g) / n, 0), c = k((i + 1 - g) / n, 0); b.quad('atb', [a[0], FL + .2, a[2]], [c[0], FL + .2, c[2]], [c[0], FL + .98, c[2]], [a[0], FL + .98, a[2]], { col: GREY, uv: ART.rail }); } void lon;
  };
  yield;
  const NE = 79, SW: [number, number] = [-31, -25], E0 = 11.9, W0 = -55.9, dy = FL - .68, run = dy * 1.75;
  yield;
  slab(NE, HALL[1], -60.2, 16.2); slab(SW[0], SW[1], -60.2, 16.2); slab(SW[1], NE, E0, 16.2); slab(SW[1], NE, -60.2, W0);
  yield;
  kerb([SW[1], E0], [NE, E0]); kerb([SW[1], W0], [NE, W0]); const gapN: [number, number][] = [], gapS: [number, number][] = [], gapT: [number, number][] = [];
  yield;
  five.forEach((p, i) => {
    if (!p) return; const mid = i === 2, W = 1.12, off = mid ? 1.5 : W / 2 + .02;
    for (const [head, u] of [[NE, 1], [SW[1], -1]] as const) { // pairs of escalators in red cladding: from the concourse towards the south, from the walkway towards the north
      const foot = head - u * run, a = Z(foot), dir = (u * s) as 1 | -1; if (a < p.a0 + 2 || a > p.a1 - 2) continue; const m = p.mid(a); for (const k of [-1, 1]) escalator(b, m + k * off, a, dir, p.h, FL, W, mid ? [-1, 1] : [k]);
      const [lo, hi] = tf.ra(u > 0 ? [foot - 2, head + .5] : [head - .5, foot + 2]), wd = off + W / 2 + .1; p.busy.push({ a0: lo, a1: hi, d0: m - wd, d1: m + wd }); (u > 0 ? gapN : gapS).push(...(mid ? [[m - off, W / 2], [m + off, W / 2]] : [[m, W + .05]]) as [number, number][]);
      const zf = Z(foot - u * 3.4); if (p.w > 6) b.rbox('paint', m, p.h, zf, .62, 1.1, .4, { col: RED }); p.busy.push({ a0: zf - .6, a1: zf + .6, d0: m - .7, d1: m + .7 });
    }
    if (!mid) { const a = Z(SW[0] - run), m = p.mid(a), w = 1.9, dir = s as 1 | -1; if (a > p.a0 + 2 && a < p.a1 - 2) { stairs(b, m, a, dir, p.h, FL, w, { glass: true, col: rgb(0x8f8c86) }); const [lo, hi] = tf.ra([SW[0] - run - 1.5, SW[0]]); p.busy.push({ a0: lo, a1: hi, d0: m - 1.1, d1: m + 1.1 }); gapT.push([m, w / 2]); } }
    { // red mosaic pillar with the Cercanías panel behind the escalator heads
      const z = Z(SW[1] - 1.6), m = p.mid(z), H = 1.25, W = 2.1; for (let y = mid ? FL : p.h; y < 10.9; y += H) { const h = Math.min(H, 10.95 - y); if (y < FL && y + h > MZ + .1 && y > MZ - .5) continue; for (const D of ['L', 'R', 'F', 'B'] as const) { const x = D === 'L' ? -1 : D === 'R' ? 1 : 0, v = D === 'F' ? 1 : D === 'B' ? -1 : 0; b.panel('ats', m + x * W / 2, y + h / 2, z + v * H / 2, x ? H : W, h, D, { uv: ART.mos }); } }
      for (const D of ['F', 'B'] as const) b.panel('ats', m, FL + 2.75, z + (D === 'F' ? 1 : -1) * (H / 2 + .02), .92, 1.5, D, { uv: ART.pan, lit: .8 }); if (!mid) p.busy.push({ a0: z - .8, a1: z + .8, d0: m - 1.2, d1: m + 1.2 }); }
    // track diamonds on the girders before the concourse and the walkway, with the notice between them
    for (const r of [74, -10]) { const a = Z(r), m = p.mid(a), v0 = 2 * i + 1; for (const f of [-1, 1]) { const z = a + f * .53, D = f > 0 ? 'F' : 'B'; for (const k of [-1, 1]) { const right = k * s > 0; b.panel('ats', m + k * 2.35, 11.15, z, 1.3, 1.3, D, { uv: ART.dia(right ? v0 : v0 + 1), lit: .75 }); } if (r > 0) b.panel('ats', m, 11.2, z, 3.2, .8, D, { uv: ART.note, lit: .6 }); } }
    if (Z(84) > p.a0 && Z(84) < p.a1) { const a = Z(86), m = p.mid(a), dd = mid ? 0 : 0, col = girders.some(r => Math.abs(r - 86) < 2) && mid, z = col ? Z(91) : a; lift(b, m + dd, z, p.h, FL + 2.6, s > 0 ? 'F' : 'B', C.dark, 1.9, 2.1); p.busy.push({ a0: z - 1.5, a1: z + 1.5, d0: m - 1.2, d1: m + 1.2 }); }
    // lamps, signs and cables hang from a tray on slender posts
    const [u0, u1] = [Math.max(a0 + 1, p.a0 + 3), Math.min(a1, p.a1 - 3)], cuts = [tf.ra([NE - run - 2, HALL[1]]), tf.ra([SW[0] - (mid ? 0 : run) - 1, SW[1] + run + 2])].sort((x, y) => x[0] - y[0]), ty = 4.95; let c = u0; for (const [lo, hi] of [...cuts, [u1, u1] as [number, number]]) { if (lo - c > 5) { b.sweep('paint', a => { const d = p.mid(a); return [[d - .12, ty], [d - .12, ty + .1], [d + .12, ty + .1], [d + .12, ty], [d - .12, ty]] as [number, number][]; }, c, lo, { col: rgb(0x3f4a55) }); for (let a = c + 2; a < lo - 1.5; a += 3.2) b.panel('paint', p.mid(a), ty - .006, a, .15, 1.5, 'D', { col: [1, .98, .92], lit: 2.4 }); if (!mid) for (let a = c + 1; a < lo; a += 9) { box('paint', p.mid(a), p.h, a, .07, ty - p.h, .07, { col: POST }); p.busy.push({ a0: a - .3, a1: a + .3, d0: p.mid(a) - .2, d1: p.mid(a) + .2 }); } e.covers.push({ p, a0: c, a1: lo, y: ty }); } c = Math.max(c, hi); }
    const [n0, n1] = tf.ra([NE, HALL[1]]); if (n1 > p.a0 && n0 < p.a1) { e.covers.push({ p, a0: Math.max(n0, p.a0), a1: Math.min(n1, p.a1), y: MZ }); for (const k of [-.25, .25]) for (let a = n0 + 2; a < n1 - 2; a += 4) b.box('paint', p.mid(a) + k * p.w, MZ - .1, a, .14, .08, 1.4, { col: [1, 1, .97], lit: 2.4 }); }
    // red-framed station plans
    for (const r of [38, 14, -48]) { const a = Z(r + 3), d = p.mid(a); if (a < p.a0 + 3 || a > p.a1 - 3 || p.busy.some(o => o.a1 > a - 1.2 && o.a0 < a + 1.2 && o.a1 - o.a0 < 30)) continue; for (const o of [-.95, .95]) b.rbox('paint', d, p.h, a + o, .08, 2.45, .08, { col: RED }); for (const D of ['L', 'R'] as const) b.panel('ats', d + (D === 'R' ? .05 : -.05), p.h + 1.55, a, 1.82, 1.6, D, { uv: ART.frame, lit: .7 }); p.busy.push({ a0: a - 1.1, a1: a + 1.1, d0: d - .15, d1: d + .15 }); }
  });
  // balustrades across the hall, open at the escalators and stairs
  yield;
  const across = (r: number, g: [number, number][]) => { const G = g.map(([m, w]): [number, number] => [tf.d(0) * 0 + m - w, m + w]).sort((x, y) => x[0] - y[0]), ref = (d: number) => s * d - s * X(0), ends = [X(r === SW[0] ? -60.2 : W0), X(r === SW[0] ? 16.2 : E0)].sort((x, y) => x - y); let c = ends[0]; for (const [x, y] of [...G, [ends[1], ends[1]] as [number, number]]) { if (x - c > .3) kerb([r, ref(c)], [r, ref(x)]); c = Math.max(c, y); } }; across(NE, gapN); across(SW[1], gapS); across(SW[0], gapT);
  yield;
  gates(b, wm, FL, Z(101), 12, C.steel); for (const d of [-40, -8]) { signBox(b, X(d), FL + 3.2, Z(97), 2.6, .59, 'B', U.exit, { back: U.exit, lit: 1 }); for (const x of [-.9, .9]) box('paint', X(d) + x, FL + 3.5, Z(97), .04, 11 - FL - 3.5, .04, { col: C.dark }); }
  // departures lists over the edge of the concourse, plates with the next train on the platforms
  yield;
  for (const d of [-30.5, -2]) { const x = X(d), z = Z(81.5), y = FL + 2.9; b.rbox('paint', x, y - .76, z, 1.84, 1.52, .14, { col: C.dark }); b.both('atv', x, y, z, 1.72, 1.43, 'B', { uv: LIST, lit: 1.2 }, .16); for (const o of [-.6, .6]) box('paint', x + o, y + .7, z, .04, SOF + 1 - y, .04, { col: C.dark }); }
  yield;
  for (const p of P) for (const cv of e.covers.filter(c => c.p === p && c.y < MZ)) for (let i = 0, len = cv.a1 - cv.a0, n = Math.max(1, Math.round(len / (q < 1 ? 45 : Math.abs(p.mid(0)) > 24 ? 60 : 32))); i < n; i++) {
    // half-way between the signs that every platform gets
    const at = cv.a0 + len * (i + .5) / n - 6 * Math.max(.72, Math.min(1, len / n / 32)), v = (d: number) => { const T = e.tr(at), k = T.reduce((m, t, j) => (Math.abs(t - d) < Math.abs(T[m] - d) ? j : m), 0); return s > 0 ? T.length - k : k + 1; }; if (at < p.a0 + 3 || at > p.a1 - 3 || p.w < 5.4) continue;
    for (const o of [-1, 1]) { const ed = o < 0 ? p.L(at) : p.R(at), d = ed - o * 1.75, uv = plateUV(Math.min(10, v(ed))); b.rbox('paint', d, 3.32, at, 1.72, .72, .14, { col: C.dark }); b.both('atv', d, 3.68, at, 1.64, .64, 'B', { uv, lit: 1.2 }, .16); box('paint', (d + p.mid(at)) / 2, 4.22, at, Math.abs(d - p.mid(at)) + .2, .07, .07, { col: POST }); box('paint', d, 4, at, .06, .25, .06, { col: POST }); } box('paint', p.mid(at), 4.2, at, .07, .78, .07, { col: POST });
  }
  // the south front, and the open cutting between its retaining walls
  yield;
  box('conc', wm, SOF - .1, Z(HALL[0]) - s * .3, L + 1, 3.4, .7, { col: CONC, us: .25 }); { const [u, v] = tf.ra([-131, HALL[0]]); b.sweep('conc', [[w0, -.5], [w1, -.5]], u, v, { col: rgb(0x6f6a60), step: 20 }); for (const [d, f, y] of [[w0, 1, 7.2], [w1, -1, 6.2]] as const) { b.sweep('conc', () => (f > 0 ? [[d, y], [d, -.6]] : [[d, -.6], [d, y]]) as [number, number][], u, v, { col: rgb(0xa59d8f), wall: true }); box('conc', d - f * .15, y, (u + v) / 2, .7, .3, v - u, { col: rgb(0xb5ada0), us: .25 }); for (let a = u + 3; a < v; a += 6) box('conc', d + f * .2, -.5, a, .4, y + .5, .8, { col: rgb(0x9a9285), us: .25 }); } }
  yield;
  { const [z0, z1] = tf.ra([-168, HALL[0]]), [y0, y1] = tf.ra([HALL[1], 136]); lay(e, eight, z0, z1); lay(e, eight, y0, y1); const [r0, r1] = tf.ra(HALL); for (const o of [-1, 1]) b.sweep('metal', a => { const d = eight(a) + o * .87; return [[d + .036, -.16], [d + .036, 0], [d - .036, 0], [d - .036, -.16]]; }, r0, r1, { col: rgb(0x8a817a) }); }
  yield;
  if (q) for (const [v, k, r] of [[1, 's446', 22], [4, 's446', 112], [9, 'civia', 10], [6, 'civia', -30]] as const) { const T = [...e.tr(Z(20))].sort((x, y) => (y - x) * s), d = T[v - 1]; if (d !== undefined && Math.abs(d) > 5) e.yard.push({ kind: k, d, a: Z(r), dir: s }); }
  // side walls under the galleries: cable trays on brackets, lamps, conduits, framed posters and the station name, with the bare concrete between them
  yield;
  for (const [d, f] of [[w0, 1], [w1, -1]] as const) for (const [r0, r1, roof] of [[-128, -60, false], [-60, 113, true]] as const) {
    const [u, v] = tf.ra([r0, r1]), D = f > 0 ? 'R' : 'L', x = d + f * .04, dk = rgb(0x4a5055), zinc = rgb(0x8d9396), H = r0 < -60 ? 4.6 : 5.2;
    for (const [y, w] of [[H, .34], [H - .42, .24]] as const) { b.sweep('paint', () => (f > 0 ? [[x, y + .1], [x, y], [x + w, y], [x + w, y + .1]] : [[x - w, y + .1], [x - w, y], [x, y], [x, y + .1]]) as [number, number][], u, v, { col: zinc }); if (q) for (const [o, c] of [[.08, 0x1f2326], [.16, 0x2b2f33], [.23, 0x7a2a22]] as const) if (o < w) b.tube('paint', () => x + f * o, y + .05, u, v, .035, { col: rgb(c), seg: 6 }); }
    b.tube('paint', () => x + f * .06, 1.15, u, v, .045, { col: dk, seg: 6 }); b.tube('paint', () => x + f * .05, 1.4, u, v, .03, { col: rgb(0x9b2a22), seg: 6 });
    for (let r = r0 + 3, i = 0; r < r1 - 3; r += 6, i++) { const a = Z(r); box('paint', x + f * .1, H - .5, a, .2, .85, .06, { col: dk }); if (i % 2 === 0) { box('paint', x + f * .12, 3.72, a, .22, .14, 1.3, { col: dk }); b.panel('paint', x + f * .24, 3.75, a, 1.2, .12, D, { col: [1, .98, .92], lit: 2.2 }); b.panel('paint', x + f * .13, 3.715, a, .16, 1.2, 'D', { col: [1, .98, .92], lit: 2.2 }); } if (i % 5 === 3) { box('paint', x + f * .14, 1.55, a, .26, .7, .5, { col: rgb(0xa7adab) }); box('paint', x + f * .04, 2.2, a, .05, H - 2.6, .05, { col: dk }); } }
    for (let r = r0 + 9, i = 0; r < r1 - 6; r += 12, i++) { const a = Z(r); if (i % 3 === 1) { signBox(b, x + f * .05, 2.75, a, 4.1, .6, D, U.name, { lit: roof ? .8 : .3 }); continue; } if (!roof && i % 2) continue; b.rbox('paint', x + f * .05, 1.72, a, .1, 1.72, 2.72, { col: dk }); b.panel('ads', x + f * .11, 2.58, a, 2.56, 1.56, D, { uv: ad(i * 3 + (f > 0 ? 1 : 0)), lit: roof ? .75 : .1 }); }
  }
  // people: walking and leaning on the railings of the galleries and the walkway, crossing the concourse, and waiting on the platforms
  yield;
  if (q) { const g = rng(77), out: Spot[] = e.folk = [], lit = (d: number, y: number, a: number) => Math.max(.3, Math.min(1.1, b.light(d, y + 1.2, a, 0, 1) * .85)), k = q > 1 ? 1 : .6, on = (a: number) => a > o0 && a < o1;
    const go = (r0: number, d0: number, r1: number, d1: number) => { const d = X(d0), a = Z(r0); out.push({ d, y: FL, a, ry: 0, lit: lit((d + X(d1)) / 2, FL, (a + Z(r1)) / 2), walk: { d: X(d1), a: Z(r1) } }); }, lean = (r: number, d: number, to: [number, number]) => { const x = X(d), a = Z(r), dd = X(d + to[1]) - x, da = Z(r + to[0]) - a; out.push({ d: x, y: FL, a, ry: Math.atan2(-dd, da), lit: lit(x, FL, a) }); };
    for (let i = 0; i < 13 * k; i++) { const E = i % 3 < 2, m = E ? 12.6 : -56.6, w = E ? 2.9 : -2.9, d = m + w * g(); go(-24 + g() * 30, d, 40 + g() * 38, d + (g() - .5) * .4); } for (let i = 0; i < 9 * k; i++) { const r = SW[0] + .8 + g() * 4.4; go(r, -58 + g() * 26, r, -14 + g() * 28); }
    for (let i = 0; i < 12 * k; i++) { const E = g() < .6; if (i % 3) lean(-20 + g() * 95, E ? 12.35 : -56.35, [0, E ? -1 : 1]); else lean(SW[1] - .45, [-44, -30.5, -16, 0, 9][i % 5] + g() * 3, [1, 0]); } for (let i = 0; i < 12 * k; i++) { const r = 84 + g() * 14; go(r, -54 + g() * 25, r + (g() - .5) * 6, -20 + g() * 32); } for (let i = 0; i < 6 * k; i++) lean(NE + 1 + g() * 3, -50 + g() * 58, [g() < .5 ? -1 : 1, g() - .5]);
    for (const [i, p] of P.entries()) for (let n = 0, t = 0; n < [15, 19, 13, 11, 8][five.indexOf(p)] * k && t < 200; t++) { void i; const a = Z(-54 + g() * 148 - (g() < .15 ? 55 : 0)), d = p.L(a) + 1.5 + g() * (p.R(a) - p.L(a) - 3); if (a < p.a0 + 2 || a > p.a1 - 2 || p.busy.concat(p.holes).some(o => a > o.a0 - .5 && a < o.a1 + .5 && d > o.d0 - .5 && d < o.d1 + .5) || out.some(o => o.y < 2 && Math.hypot(o.d - d, o.a - a) < .7)) continue; const side = d > p.mid(a) ? 1 : -1; out.push({ d, y: p.h, a, ry: g() < .6 ? -side * Math.PI / 2 + (g() - .5) : g() * 6.28, lit: on(a) ? lit(d, p.h, a) : .25 }); n++; if (g() < .45) { const D = d + (g() - .5) * .3, A = a + .75; if (A < p.a1 - 2 && !p.busy.concat(p.holes).some(o => A > o.a0 - .5 && A < o.a1 + .5 && D > o.d0 - .5 && D < o.d1 + .5)) { out.push({ d: D, y: p.h, a: A, ry: Math.PI + (g() - .5) * .8, lit: on(A) ? lit(D, p.h, A) : .25 }); n++; } } }
  }
  // the station's own benches in place of the common ones
  yield;
  const add = b.add.bind(b); b.add = (m, t, d, y, a, o) => add(m, t === K.bench || t === K.benchLow ? bench : t, d, y, a, o);
  yield;
  e.own = u => { const o = [0, 0, 0, 0, 0], w = [0, 0, 0, 0, 0]; b.sp.at(0, 0, Z(30), o); b.sp.at(0, 0, Z(-30), w); const south = new THREE.Vector3(w[0] - o[0], 0, w[2] - o[2]).normalize(), mk = (t: THREE.Texture, o: THREE.MeshStandardMaterialParameters, wet = false) => { const m = bake(new THREE.MeshStandardMaterial({ map: t, vertexColors: true, ...o }), u, wet ? sheen(south, day) : undefined, wet ? 'atsheen' : ''); m.addEventListener('dispose', () => t.dispose()); return m; }; return { atv: mk(screens(e), { roughness: .35 }), ats: mk(art(), { roughness: .4, alphaTest: .5 }), atb: mk(art(), { roughness: .5, metalness: .2, side: THREE.DoubleSide, alphaTest: .32 }), gran: mk(terracotta(), { roughness: .2 }, true), edge: mk(edging(), { roughness: .55 }, true), atf: mk(floorTex(), { roughness: .5 }) }; };
}
