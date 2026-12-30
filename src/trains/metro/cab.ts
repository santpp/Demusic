// Driver's cab of the 3400: desk, screens, gauges, lever and tappable controls.
import { near } from '../../world/crisp';
import * as THREE from 'three';
import type { CabAction, CabState, TrainSystems } from '../../types';
import { baked, canvasTex, col, Geo, mul, type RGB, type V3 } from './geo';
import { C, FLOOR, FRONT, layout, noseShell, wall } from './body';

export const EYE = new THREE.Vector3(.1, 2.24, -6.1);
const DESK = { z: -7.02, y: 1.8, tilt: .66 }; // centre of the instrument slope
/** Place content on the sloped instrument panel: u to the right, v up the slope. */
const onPanel = (u: number, v: number, lift = 0): V3 => { const c = Math.cos(DESK.tilt), s = Math.sin(DESK.tilt); return [u, DESK.y + v * s + lift * c, DESK.z - v * c + lift * s]; };
/** Printed names, in the order of ORDER, then the two ends of the lever quadrant. */
const ORDER: CabAction[] = ['horn', 'hornLow', 'lights', 'wipers', 'doorsR', 'emergency', 'parking', 'reverser', 'doorsL', 'doorsClose', 'announce', 'announceDoors', 'vigilance', 'asfaAck', 'rearm', 'cruise', 'dynamic', 'sand', 'deskLight', 'battery', 'panto', 'breaker', 'compressor', 'climate', 'saloon', 'cabLight', 'tail', 'asfa'];
const LABELS = ['SILBATO', 'BOCINA', 'FAROS', 'LIMPIA', 'PUERTAS DCHA', 'EMERGENCIA', 'FRENO EST.', 'INVERSOR', 'PUERTAS IZQ', 'CERRAR P.', 'MEGAFONÍA', 'AVISO PTAS', 'H. MUERTO', 'RECON. ATP', 'REARME', 'VEL. CONST.', 'FR. ELÉCTR.', 'ARENERO', 'LUZ PUPITRE', 'BATERÍA', 'PANTÓGRAFO', 'DISYUNTOR', 'COMPRESOR', 'CLIMA', 'LUZ SALA', 'LUZ CABINA', 'LUZ COLA', 'ATP', 'TRACCIÓN', 'FRENO'];
/** Everything switched on: used where no train systems are supplied, as in the model viewer. */
const READY: TrainSystems = { battery: true, panto: true, pantoUp: 1, breaker: true, compressor: true, compressorRunning: false, reverser: 1, parking: false, sand: false, dynamic: true, cruise: null, head: 1, tail: true, cabLight: false, deskLight: true, saloon: 2, wipers: 0, climate: true, asfa: true, asfaAlert: false, tripped: false, vigilance: true, vigilanceAlert: false, mainRes: 8.6, slipping: false };
const SW = 1024, SH = 512;
export interface Cab { group: THREE.Group; update(dt: number, s: CabState): void; dispose(): void }
export function buildCab(low: boolean): Cab {
  const group = new THREE.Group(), trash: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(x: T) => (trash.push(x), x);
  const mat = keep(baked({ rough: .75, level: .5, real: .35, low })), g = new Geo(), gray = col(0x3b4248), lite = col(0x7d868c), dk = col(0x262b30), top = col(0x3d454c);
  g.bake = (p, n) => (.45 + .55 * Math.max(0, n.y) + .25 * Math.max(0, n.z)) * (p.y < 1.5 ? .55 : 1);
  noseShell(g, null, true, low ? 1 : 2); const l = layout(true);
  for (const s of [1, -1] as const) wall(g, { ...l, z0: -6.75, z1: -5.42, holes: l.holes.filter(h => h.kind === 'cab') }, s, FLOOR, 3.0, y => (y < 1.7 ? gray : lite), [1.7], .05);
  g.box(-1.05, FLOOR - .01, -6.9, 1.05, FLOOR, -5.42, dk, 'Y'); g.box(-.8, FLOOR - .01, -7.3, .8, FLOOR, -6.9, dk, 'Y'); g.box(-1.0, 2.93, -6.9, 1.0, 2.96, -5.42, lite, 'y'); g.box(-.85, 2.93, -7.2, .85, 2.96, -6.9, lite, 'y'); g.box(-1.0, 2.955, -7.08, 1.0, 2.965, -6.88, lite, 'y'); g.box(-1.09, FLOOR, -5.44, 1.09, 2.6, -5.42, lite, 'z'); g.box(-1.02, 2.6, -5.44, 1.02, 2.96, -5.42, lite, 'z'); g.box(-.38, FLOOR, -5.46, .38, 2.85, -5.44, gray, 'zxXY');
  // desk: wide top under the windscreen, sloped panel, knee well
  const W = 1.0, p0 = onPanel(0, -.2), p1 = onPanel(0, .2), wedge = (x0: number, x1: number, pts: [number, number][], k: RGB) => { for (let i = 0; i + 1 < pts.length; i++) { const f = (z: number) => (z > -7 ? 1 : z > -7.3 ? .94 : .66), a = f(pts[i][0]), b = f(pts[i + 1][0]); g.quad([x0 * a, pts[i][1], pts[i][0]], [x1 * a, pts[i][1], pts[i][0]], [x1 * b, pts[i + 1][1], pts[i + 1][0]], [x0 * b, pts[i + 1][1], pts[i + 1][0]], i === 3 ? dk : k); } };
  wedge(-W, W, [[-6.62, 1.5], [-6.6, 1.58], [-6.62, 1.63], [p0[2], p0[1]], [p1[2], p1[1]], [p1[2] - .03, p1[1] + .035], [-7.42, p1[1] + .02]], top);
  g.box(-W * .9, FLOOR, -7.2, -.42, 1.5, -6.68, gray, 'XzZ'); g.box(.62, FLOOR, -7.2, W * .9, 1.5, -6.68, gray, 'xzZ'); g.box(-.42, 1.44, -7.3, .62, 1.5, -6.62, dk, 'yZ'); g.box(-.42, FLOOR, -7.3, .62, 1.44, -7.28, dk, 'Z');
  g.box(-.3, 1.04, -7.0, .54, 1.08, -6.6, C.steel);
  // radio, side CCTV unit, ATP box
  g.pos(-.9, 2.06, -6.92, () => { g.box(-.13, -.12, -.06, .13, .12, .06, dk); g.box(-.115, -.105, .06, .115, .105, .062, col(0x111417)); }, .55, -.15);
  g.pos(.93, 2.2, -6.88, () => { g.box(-.075, -.13, -.04, .075, .13, .04, dk); g.box(-.03, -.11, .04, .03, .11, .07, top); g.tube([[.0, -.11, .055], [.02, -.17, .07], [.05, -.13, .03]], .006, 5, dk); }, -.7, -.05);
  // pillar units above the windscreen
  g.box(-.75, 2.7, -7.12, .75, 2.93, -6.95, gray, 'yZxX'); g.box(-.72, 2.715, -6.95, .72, 2.915, -6.945, dk, 'Z');
  // sun blind roll and grab rails
  g.cyl([-.72, 2.7, -7.1], [.72, 2.7, -7.1], .022, 8, lite); for (const s of [-1, 1]) g.tube([[s * 1.02, 1.95, -6.66], [s * .97, 2.0, -6.66], [s * .97, 2.45, -6.66], [s * 1.02, 2.5, -6.66]], .014, 6, C.pole);
  // seat behind the eye
  g.box(-.14, 1.42, -6.08, .38, 1.54, -5.66, col(0x25303f)); g.pos(.12, 1.92, -5.6, () => g.box(-.24, -.4, -.05, .24, .4, .05, col(0x25303f)), 0, -.12); g.cyl([.12, FLOOR, -5.86], [.12, 1.42, -5.86], .06, 12, C.steel);
  // bezels
  const plate = (u: number, v: number, w: number, h: number, t: number, k: RGB) => { const m = new THREE.Matrix4().makeRotationX(-(Math.PI / 2 - DESK.tilt)).setPosition(...onPanel(u, v)); g.at(m, () => g.box(-w / 2, -h / 2, 0, w / 2, h / 2, t, k)); };
  plate(.12, .02, .4, .27, .012, col(0x0c0e10)); plate(-.29, .02, .36, .27, .012, col(0x0c0e10)); plate(-.645, .02, .31, .27, .012, col(0x0c0e10));
  group.add(new THREE.Mesh(keep(g.build()), mat));
  // --- screens (one canvas atlas)
  const cv = document.createElement('canvas'); cv.width = SW; cv.height = SH; const x = cv.getContext('2d', { willReadFrequently: true })!, tx = keep(new THREE.CanvasTexture(cv)); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  const sg = new Geo(), scr = (u: number, v: number, w: number, h: number, r: [number, number, number, number]) => sg.at(new THREE.Matrix4().makeRotationX(-(Math.PI / 2 - DESK.tilt)).setPosition(...onPanel(u, v, .014)), () => sg.quad([-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0], [.5, .5, .5], [r[0] / SW, 1 - r[3] / SH, r[2] / SW, 1 - r[1] / SH]));
  scr(.12, .02, .37, .235, [0, 0, 512, 320]); scr(-.29, .02, .33, .235, [512, 0, 1024, 320]); scr(-.645, .02, .285, .235, [0, 320, 384, 512]);
  sg.pos(-.9, 2.06, -6.92, () => sg.quad([-.105, -.09, .064], [.105, -.09, .064], [.105, .09, .064], [-.105, .09, .064], [.5, .5, .5], [384 / SW, 0, 768 / SW, 192 / SH]), .55, -.15);
  const sm = keep(new THREE.MeshBasicMaterial({ map: tx, toneMapped: true })); group.add(near(new THREE.Mesh(keep(sg.build()), sm)));
  // --- gauges: double manometer and voltmeter
  const G: { u: number; v: number; r: number; max: number; n: string; red?: boolean }[] = [{ u: .43, v: .085, r: .068, max: 10, n: 'bar' }, { u: .43, v: -.075, r: .068, max: 900, n: 'V' }];
  const face = keep(canvasTex(1024, 1024, c => {
    c.fillStyle = '#2b3136'; c.fillRect(0, 0, 1024, 1024);
    G.forEach((q, i) => { const X = 128 + i * 256, Y = 128; c.fillStyle = '#0a0b0c'; c.beginPath(); c.arc(X, Y, 126, 0, 7); c.fill(); c.fillStyle = '#f1f0e6'; c.beginPath(); c.arc(X, Y, 114, 0, 7); c.fill(); c.strokeStyle = c.fillStyle = '#111'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let k = 0; k <= 20; k++) { const a = Math.PI * (.75 + 1.5 * k / 20), R = k % 2 ? 98 : 90; c.lineWidth = k % 2 ? 2 : 4; c.beginPath(); c.moveTo(X + Math.cos(a) * 108, Y + Math.sin(a) * 108); c.lineTo(X + Math.cos(a) * R, Y + Math.sin(a) * R); c.stroke(); if (k % 4 === 0) { c.font = 'bold 24px Arial'; c.fillText(String(Math.round(q.max * k / 20)), X + Math.cos(a) * 70, Y + Math.sin(a) * 70); } } c.font = '22px Arial'; c.fillText(q.n, X, Y + 78); });
    // printed labels
    c.fillStyle = '#e9edef'; c.font = 'bold 34px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; LABELS.forEach((t, i) => c.fillText(t, 128 + (i % 4) * 256, 292 + Math.floor(i / 4) * 64, 246));
  }, { k: 2, aniso: 16 }));
  const fm = keep(baked({ map: face, level: .75, real: .3, rough: .4, low })), fg = new Geo(), onP = (u: number, v: number, lift: number, fn: () => void, q = fg) => q.at(new THREE.Matrix4().makeRotationX(-(Math.PI / 2 - DESK.tilt)).setPosition(...onPanel(u, v, lift)), fn);
  const decal = (u: number, v: number, w: number, h: number, r: [number, number, number, number], lift = .003) => onP(u, v, lift, () => fg.quad([-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0], [1, 1, 1], [r[0] / 1024, 1 - r[3] / 1024, r[2] / 1024, 1 - r[1] / 1024]));
  G.forEach((q, i) => decal(q.u, q.v, q.r * 2, q.r * 2, [i * 256 + 1, 1, i * 256 + 255, 255]));
  // --- controls. One mesh of caps recoloured on change, one instanced set of switch pointers, and unseen, larger touch areas.
  type Fr = (u: number, v: number, lift: number) => THREE.Matrix4;
  const desk: Fr = (u, v, lift) => new THREE.Matrix4().makeRotationX(-(Math.PI / 2 - DESK.tilt)).setPosition(...onPanel(u, v, lift)), over: Fr = (u, v, lift) => new THREE.Matrix4().setPosition(u, 2.815 + v, -6.945 + lift);
  const lab = (i: number, f: Fr, u: number, v: number, w = .092) => fg.at(f(u, v, .003), () => { const h = w * 52 / 252, X = (i % 4) * 256 + 2, Y = 266 + Math.floor(i / 4) * 64; fg.quad([-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0], [1, 1, 1], [X / 1024, 1 - (Y + 52) / 1024, (X + 252) / 1024, 1 - Y / 1024]); });
  type Lamp = { from: number; to: number; c: RGB; on(s: CabState, y: TrainSystems): number; was: number }; const caps = new Geo(), lampsL: Lamp[] = [], knobs: { m: THREE.Matrix4; at(y: TrainSystems, s: CabState): number; was: number; now: number }[] = [], hitM = keep(new THREE.MeshBasicMaterial());
  const lamp = (c: number, on: Lamp['on'], fn: () => void) => { const from = caps.p.length / 3; fn(); lampsL.push({ from, to: caps.p.length / 3, c: col(c), on, was: -1 }); };
  const hit = (a: CabAction, f: Fr, u: number, v: number, w: number, h: number, d = .05) => { const b = new THREE.Mesh(keep(new THREE.BoxGeometry(w, h, d)), hitM); f(u, v, d / 2).decompose(b.position, b.quaternion, b.scale); b.visible = false; b.name = a; b.userData.action = a; group.add(b); };
  /** Push button with a lit cap. */
  const push = (a: CabAction, f: Fr, u: number, v: number, c: number, on: Lamp['on'], o: { r?: number; sq?: boolean; big?: boolean; hw?: number } = {}) => {
    const r = o.r ?? .023; g2.at(f(u, v, .001), () => { if (o.sq) g2.box(-r * 1.15, -r * .85, 0, r * 1.15, r * .85, .009, rim); else { g2.cyl([0, 0, 0], [0, 0, .009], r, low ? 12 : 24, rim); g2.cyl([0, 0, .009], [0, 0, .0095], r * .8, low ? 12 : 24, col(0x0c0e10)); } });
    lamp(c, on, () => caps.at(f(u, v, .001), () => { if (o.sq) caps.box(-r * .98, -r * .68, .002, r * .98, r * .68, .018, [1, 1, 1]); else if (o.big) { caps.cyl([0, 0, 0], [0, 0, .04], r * .55, 16, [1, 1, 1]); caps.cyl([0, 0, .034], [0, 0, .05], r * 1.1, 24, [1, 1, 1], true, r * 1.02); } else caps.cyl([0, 0, 0], [0, 0, .02], r * .76, low ? 10 : 20, [1, 1, 1], true, r * .68); }));
    hit(a, f, u, v - .008, o.hw ?? .1, .078); lab(ORDER.indexOf(a), f, u, v - r - .017);
  };
  /** Rotary switch with a pointer and a pilot lamp. */
  const turnSw = (a: CabAction, f: Fr, u: number, v: number, at: (y: TrainSystems, s: CabState) => number, c: number, on: Lamp['on'], hw = .1) => {
    g2.at(f(u, v, .001), () => { g2.cyl([0, 0, 0], [0, 0, .006], .025, low ? 12 : 24, rim); g2.cyl([0, 0, .006], [0, 0, .02], .018, low ? 10 : 20, col(0x15181b), true, .0165); }); knobs.push({ m: f(u, v, .02), at, was: 9, now: 0 });
    lamp(c, on, () => caps.at(f(u + .034, v + .02, .001), () => caps.cyl([0, 0, 0], [0, 0, .008], .0065, 10, [1, 1, 1], true, .005))); hit(a, f, u, v - .008, hw, .078); lab(ORDER.indexOf(a), f, u, v - .042);
  };
  const g2 = new Geo(), rim = col(0x59626a), two = (v: boolean) => (v ? -.7 : .7), three = (v: number) => .8 - v * .8, blink = () => (Math.sin(clock * 9) > 0 ? 1 : .15);
  // desk: right-hand group, lower row, door keys
  push('horn', desk, .55, .11, 0xe8c22a, s => +s.horn, { hw: .088 }); push('hornLow', desk, .635, .11, 0xd98a1e, () => 0, { hw: .088 }); turnSw('lights', desk, .55, .025, y => three(y.head), 0x59a7ff, (_, y) => (y.head ? 1 : 0), .088); turnSw('wipers', desk, .635, .025, y => three(y.wipers), 0x59d0ff, (_, y) => (y.wipers ? 1 : 0), .088);
  push('doorsR', desk, .8, .125, 0x36d05a, s => (s.doors[1] > .02 ? 1 : .25), { r: .034, sq: true, hw: .12 }); push('emergency', desk, .83, -.02, 0xe0141c, s => +s.emergency, { r: .028, big: true, hw: .11 }); push('parking', desk, .85, -.135, 0xe0301c, (_, y) => +y.parking, { sq: true, r: .026 }); turnSw('reverser', desk, .545, -.12, y => (y.reverser === 1 ? .8 : y.reverser === 0 ? 0 : -.8), 0x36d05a, (_, y) => (y.reverser === 1 ? 1 : 0));
  push('doorsL', desk, -.875, -.02, 0x36d05a, s => (s.doors[0] > .02 ? 1 : .25), { r: .034, sq: true, hw: .1 });
  const row: [CabAction, number, Lamp['on']][] = [['doorsClose', 0xe0301c, s => +(s.doors[0] > .02 || s.doors[1] > .02)], ['announce', 0x59a7ff, () => 0], ['announceDoors', 0x59a7ff, () => 0], ['vigilance', 0xe9b820, (_, y) => (y.vigilanceAlert ? blink() : +y.vigilance * .5)], ['asfaAck', 0xf2f2ee, (_, y) => (y.asfaAlert ? blink() : 0)], ['rearm', 0xe0301c, (_, y) => (y.tripped ? blink() : 0)], ['cruise', 0x36d05a, (_, y) => +(y.cruise !== null)], ['dynamic', 0x36d05a, (_, y) => +y.dynamic], ['sand', 0xe8c22a, (_, y) => (y.sand || y.slipping ? 1 : 0)], ['deskLight', 0xf4f0d8, (_, y) => +y.deskLight]];
  row.forEach(([a, c, on], i) => push(a, desk, -.74 + i * .117, -.148, c, on, { r: .02, hw: .112 }));
  // overhead panel
  turnSw('battery', over, -.6, .03, y => two(y.battery), 0x36d05a, (_, y) => +y.battery, .14); turnSw('panto', over, -.45, .03, y => two(y.panto), 0x36d05a, (_, y) => (y.pantoUp > .98 ? 1 : y.panto ? blink() : 0), .14); turnSw('breaker', over, -.3, .03, y => two(y.breaker), 0x36d05a, (_, y) => +y.breaker, .14); turnSw('compressor', over, -.15, .03, y => two(y.compressor), 0xe8c22a, (_, y) => +y.compressorRunning, .14); turnSw('climate', over, 0, .03, y => two(y.climate), 0x59a7ff, (_, y) => +y.climate, .14);
  turnSw('saloon', over, .15, .03, y => three(y.saloon), 0xf4f0d8, (_, y) => y.saloon / 2, .14); turnSw('cabLight', over, .3, .03, y => two(y.cabLight), 0xf4f0d8, (_, y) => +y.cabLight, .14); turnSw('tail', over, .45, .03, y => two(y.tail), 0xe0301c, (_, y) => +y.tail, .14); turnSw('asfa', over, .6, .03, y => two(y.asfa), 0x36d05a, (_, y) => +y.asfa, .14);
  // dead-man pedal on the foot rest
  g2.pos(.12, 1.1, -6.74, () => { g2.box(-.09, 0, -.1, .09, .02, .1, rim); for (let i = 0; i < 5; i++) g2.box(-.08, .02, -.08 + i * .036, .08, .026, -.064 + i * .036, dk); }, 0, .3); hit('pedal', () => new THREE.Matrix4().setPosition(.12, 1.12, -6.74), 0, 0, .26, .16, .26);
  lab(ORDER.length, desk, .655, -.055, .07); lab(ORDER.length + 1, desk, .655, -.185, .055); fg.p.length && group.add(near(new THREE.Mesh(keep(fg.build()), fm))); group.add(new THREE.Mesh(keep(g2.build()), mat));
  const capG = keep(caps.build()), capC = capG.getAttribute('color') as THREE.BufferAttribute, capM = keep(baked({ rough: .4, level: 1, real: .15, low })); capC.setUsage(THREE.DynamicDrawUsage); group.add(new THREE.Mesh(capG, capM));
  const kg = new Geo(); kg.box(-.0055, -.019, 0, .0055, .019, .013, col(0x23282d)); kg.box(-.0016, .004, .013, .0016, .018, .0136, [1, 1, 1], 'Z'); const knob = new THREE.InstancedMesh(keep(kg.build()), mat, knobs.length); knob.frustumCulled = false; group.add(knob); trash.push({ dispose: () => knob.dispose() });
  const km = new THREE.Matrix4(), setKnobs = (y: TrainSystems, s: CabState, dt: number) => { let ch = false; knobs.forEach((k, i) => { const t = k.at(y, s); if (k.was === 9) k.now = t; else if (Math.abs(k.now - t) < 1e-3 && k.was === t) return; k.was = t; k.now += (t - k.now) * Math.min(1, dt * 16); if (Math.abs(k.now - t) < 2e-3) k.now = t; knob.setMatrixAt(i, km.makeRotationZ(k.now).premultiply(k.m)); ch = true; }); if (ch) knob.instanceMatrix.needsUpdate = true; };
  const setLamps = (y: TrainSystems, s: CabState, idle: number) => { let ch = false; for (const l of lampsL) { const e = Math.round((idle + (y.battery ? Math.min(1, l.on(s, y)) : 0) * 1.25) * 40) / 40; if (e === l.was) continue; l.was = e; for (let i = l.from; i < l.to; i++) capC.setXYZ(i, Math.min(1, l.c[0] * e / 2), Math.min(1, l.c[1] * e / 2), Math.min(1, l.c[2] * e / 2)); ch = true; } if (ch) capC.needsUpdate = true; };
  // combined power and brake lever, right hand
  const lg = new Geo(), piv = onPanel(.735, -.15, 0); lg.box(-.018, 0, -.018, .018, .1, .018, C.steel); lg.cyl([-.042, .115, 0], [.042, .115, 0], .021, 12, dk); lg.ball(-.042, .115, 0, .022, .022, .022, 10, 5, dk); const lever = new THREE.Mesh(keep(lg.build()), mat); lever.position.set(...piv); lever.userData.action = 'lever' satisfies CabAction; lever.name = 'lever';
  hit('lever', desk, .735, -.12, .085, .13, .07); group.add(lever); const slot = new Geo(); onP(.735, -.14, .002, () => slot.box(-.02, -.07, 0, .02, .07, .004, mul(dk, .4)), slot); const slotM = new THREE.Mesh(keep(slot.build()), mat); group.add(slotM);
  // needles
  const nm = keep(new THREE.MeshBasicMaterial({ color: 0x111111 })), rm = keep(new THREE.MeshBasicMaterial({ color: 0xc01018 })), ng = new Geo(); ng.box(-.0016, -.012, 0, .0016, .05, .0015, [1, 1, 1]); const nGeo = keep(ng.build());
  const base = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -(Math.PI / 2 - DESK.tilt)), needle = (i: number, m: THREE.Material, lift: number) => { const n = near(new THREE.Mesh(nGeo, m)); n.position.set(...onPanel(G[i].u, G[i].v, lift)); group.add(n); return n; }, Zax = new THREE.Vector3(0, 0, 1), qq = new THREE.Quaternion();
  const nB = needle(0, nm, .006), nR = needle(0, rm, .008), nV = needle(1, nm, .006), turn = (n: THREE.Mesh, f: number) => n.quaternion.copy(base).multiply(qq.setFromAxisAngle(Zax, Math.PI * .75 - Math.PI * 1.5 * Math.min(1, Math.max(0, f))));
  // wiper, outside the glass
  const wg = new Geo(); wg.box(-.012, 0, -.012, .012, .62, 0, dk); wg.box(-.02, .28, -.02, .02, .8, -.012, mul(dk, .5)); const wiper = new THREE.Mesh(keep(wg.build()), mat); wiper.position.set(-.05, 1.74, -FRONT - .015); wiper.rotation.order = 'XYZ'; group.add(wiper);

  let tick = 1, wt = 0, lev = 0, clock = 0; const shown = { sp: 0, bc: 0, mr: 8, v: 600 };
  const txt = (t: string, X: number, Y: number, f: string, c: string, a: CanvasTextAlign = 'left', mw?: number) => { x.font = f; x.fillStyle = c; x.textAlign = a; x.fillText(t, X, Y, mw); };
  const draw = (s: CabState, y: TrainSystems) => {
    x.textBaseline = 'middle'; x.fillStyle = y.battery ? '#05080b' : '#020303'; x.fillRect(0, 0, SW, SH); if (!y.battery) { tx.needsUpdate = true; return; }
    // speed and ATP
    const X = 190, Y = 168, max = 100, an = (v: number) => Math.PI * (.75 + 1.5 * Math.min(1, v / max)), arc = (r: number, w: number, c: string, a: number, b: number) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.arc(X, Y, r, an(a), an(b)); x.stroke(); };
    arc(138, 12, '#1d2a33', 0, max); arc(138, 12, '#2fb457', 0, Math.min(s.target || s.limit, s.limit)); arc(138, 12, '#d8262c', s.limit, max); for (let k = 0; k <= 10; k++) { const a = an(k * 10); x.strokeStyle = '#e8eef2'; x.lineWidth = 4; x.beginPath(); x.moveTo(X + Math.cos(a) * 128, Y + Math.sin(a) * 128); x.lineTo(X + Math.cos(a) * 112, Y + Math.sin(a) * 112); x.stroke(); if (k % 2 === 0) txt(String(k * 10), X + Math.cos(a) * 92, Y + Math.sin(a) * 92, 'bold 22px Arial', '#dfe7ec', 'center'); }
    const a = an(shown.sp), over = s.speed > s.limit + 4; x.strokeStyle = over ? '#ff3b30' : '#ffb020'; x.lineWidth = 8; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(a) * 126, Y + Math.sin(a) * 126); x.stroke(); x.fillStyle = '#0b1218'; x.beginPath(); x.arc(X, Y, 54, 0, 7); x.fill(); txt(String(Math.round(s.speed)), X, Y - 4, 'bold 54px Arial', over ? '#ff5147' : '#fff', 'center'); txt('km/h', X, Y + 30, '16px Arial', '#8fa2ae', 'center');
    txt('ATP', 372, 26, 'bold 20px Arial', '#8fa2ae'); x.fillStyle = !y.asfa ? '#2a343b' : s.aspect === 'green' ? '#4bd08b' : s.aspect === 'yellow' ? '#ffbf47' : '#ff4a3d'; x.fillRect(430, 12, 70, 28); if (!y.asfa) txt('OFF', 465, 27, 'bold 18px Arial', '#fff', 'center'); txt('LÍMITE', 372, 72, '18px Arial', '#8fa2ae'); txt(String(Math.round(s.limit)), 500, 72, 'bold 34px Arial', '#fff', 'right'); txt('OBJETIVO', 372, 118, '18px Arial', '#8fa2ae', 'left', 72); txt(String(Math.round(s.target)), 500, 118, 'bold 34px Arial', '#ffd34d', 'right'); txt('DIST', 372, 164, '18px Arial', '#8fa2ae'); txt(s.distance > 999 ? (s.distance / 1000).toFixed(1) + ' km' : Math.max(0, Math.round(s.distance)) + ' m', 500, 164, 'bold 24px Arial', '#fff', 'right');
    x.fillStyle = '#1b262e'; x.fillRect(372, 200, 128, 26); const e = s.effort; x.fillStyle = e >= 0 ? '#2fb457' : '#f08a24'; x.fillRect(436, 200, e * 64, 26); x.fillStyle = '#fff'; x.fillRect(435, 196, 2, 34); txt(e >= 0 ? 'TRACCIÓN' : 'FRENO', 436, 246, '16px Arial', '#cfd8dd', 'center');
    { const [t, c] = y.tripped ? ['ATP ACTUADO: REARMAR', '#ff4a40'] : s.emergency ? ['FRENO DE EMERGENCIA', '#ff4a40'] : y.vigilanceAlert ? ['PISE EL PEDAL', '#ffb020'] : y.asfaAlert ? ['RECONOCER ATP', '#ffb020'] : !s.doorsLocked ? ['PUERTAS ABIERTAS', '#ffb020'] : y.slipping ? ['PATINAJE', '#ffb020'] : y.cruise !== null ? [`VEL. CONSTANTE ${Math.round(y.cruise)}`, '#7fd1ff'] : ['PUERTAS CERRADAS', '#41d26a']; txt(t, 256, 300, 'bold 20px Arial', c, 'center', 480); }
    // train and trip
    x.fillStyle = '#0e2340'; x.fillRect(512, 0, 512, 50); x.fillStyle = '#d5121e'; x.fillRect(524, 9, 32, 32); txt('2', 540, 26, 'bold 26px Arial', '#fff', 'center'); txt(s.destination, 568, 26, 'bold 24px Arial', '#fff', 'left', 330); txt(s.clock, 1012, 26, 'bold 26px Arial', '#fff', 'right');
    txt('PRÓXIMA', 530, 76, '16px Arial', '#8fa2ae'); txt(s.nextStation, 530, 106, 'bold 32px Arial', '#ffd34d', 'left', 480);
    for (let i = 0; i < 4; i++) { const cx = 536 + i * 116; x.strokeStyle = '#9fb3bf'; x.lineWidth = 3; x.strokeRect(cx, 160, 106, 44); for (let d = 0; d < 3; d++) for (const [sd, yy] of [[0, 156], [1, 198]] as const) { x.fillStyle = s.doors[sd] > .02 ? '#ffb020' : '#2fb457'; x.fillRect(cx + 14 + d * 32, yy, 16, 10); } txt(String(i + 1), cx + 53, 182, '18px Arial', '#cfd8dd', 'center'); }
    txt(`Línea ${Math.round(shown.v)} V`, 536, 250, '20px Arial', '#cfd8dd'); txt(`CF ${shown.bc.toFixed(1)} bar`, 700, 250, '20px Arial', '#cfd8dd'); txt(`DP ${shown.mr.toFixed(1)} bar`, 860, 250, '20px Arial', '#cfd8dd'); txt(!y.breaker ? 'Disyuntor abierto' : y.pantoUp < .98 ? 'Pantógrafo bajado' : y.parking ? 'Freno de estacionamiento' : y.reverser === 0 ? 'Inversor en 0' : y.reverser < 0 ? 'Marcha atrás' : 'Conducción manual', 536, 292, '18px Arial', y.breaker && y.pantoUp > .98 && !y.parking && y.reverser === 1 ? '#7fd1ff' : '#ffb020'); txt('S-3400', 1010, 292, '18px Arial', '#8fa2ae', 'right');
    // platform cameras
    for (let i = 0; i < 4; i++) { const X0 = (i % 2) * 192, Y0 = 320 + Math.floor(i / 2) * 96, open = s.doors[0] > .02 || s.doors[1] > .02 || s.speed < 25; x.fillStyle = open ? '#4a5254' : '#101416'; x.fillRect(X0 + 2, Y0 + 2, 188, 92); if (open) { x.fillStyle = '#8b9392'; x.beginPath(); x.moveTo(X0 + 2, Y0 + 94); x.lineTo(X0 + 80, Y0 + 30); x.lineTo(X0 + 120, Y0 + 30); x.lineTo(X0 + 150, Y0 + 94); x.fill(); x.fillStyle = '#2e6da8'; x.beginPath(); x.moveTo(X0 + 150, Y0 + 94); x.lineTo(X0 + 120, Y0 + 30); x.lineTo(X0 + 122, Y0 + 10); x.lineTo(X0 + 190, Y0 + 2); x.lineTo(X0 + 190, Y0 + 94); x.fill(); x.fillStyle = '#23282a'; for (let k = 0; k < 4; k++) x.fillRect(X0 + 40 + k * 22 + (i * 7) % 12, Y0 + 38 + k * 6, 7, 20); } txt(`CAM ${i + 1}`, X0 + 8, Y0 + 14, '12px Arial', '#d8e0e4'); }
    // radio
    x.fillStyle = '#0c1c12'; x.fillRect(384, 320, 384, 192); txt('TETRA', 400, 346, 'bold 24px Arial', '#6fe28b'); txt('PCC LÍNEA 2', 400, 386, '24px Arial', '#d6f5dd'); txt(s.clock, 752, 346, 'bold 24px Arial', '#d6f5dd', 'right'); txt('Canal 02 · disponible', 400, 426, '20px Arial', '#8fcaa0'); txt(s.line === 'Línea 2' ? 'Tren 214' : s.line, 400, 470, '24px Arial', '#d6f5dd');
    tx.needsUpdate = true;
  };
  return {
    group,
    update(dt, s) {
      const y = s.sys ?? READY, k = Math.min(1, dt * 8); clock += dt; shown.sp = s.speed; shown.bc += (s.brakeCyl - shown.bc) * k; shown.mr += (s.mainRes - shown.mr) * k; shown.v += ((y.pantoUp > .98 ? s.lineVolts : 0) - shown.v) * k;
      turn(nB, shown.bc / 10); turn(nR, shown.mr / 10); turn(nV, shown.v / 900); lev += (s.lever - lev) * Math.min(1, dt * 12); lever.rotation.x = -.45 - lev * .6;
      wt = s.wipers ? wt + dt * (y.wipers > 1 ? 4.2 : 2.4) : wt % (Math.PI * 2) > .2 ? wt + dt * 2.4 : 0; wiper.rotation.set(.17, 0, 1.25 - Math.sin(wt - Math.PI / 2) * 1.0 - 1.0 + .0);
      const glow = y.battery && y.deskLight ? 1 : 0, amb = s.cabLight ? 1.15 : .8 - .42 * s.night + glow * .62; mat.userData.level.value = amb; fm.userData.level.value = .18 + amb * .35 + glow * .75; if (group.visible) { setLamps(y, s, .07 + amb * .16); setKnobs(y, s, dt); }
      if (group.visible && (tick += dt) > .125) { tick = 0; draw(s, y); }
    },
    dispose() { trash.forEach(t => t.dispose()); },
  };
}
