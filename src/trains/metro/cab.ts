// Driver's cab of the 3400: desk, screens, gauges, lever and tappable controls.
import * as THREE from 'three';
import type { CabAction, CabState } from '../../types';
import { baked, canvasTex, col, Geo, mul, type BakedMat, type RGB, type V3 } from './geo';
import { C, FLOOR, FRONT, layout, noseShell, wall } from './body';

export const EYE = new THREE.Vector3(.1, 2.24, -6.1);
const DESK = { z: -7.02, y: 1.8, tilt: .66 }; // centre of the instrument slope
/** Place content on the sloped instrument panel: u to the right, v up the slope. */
const onPanel = (u: number, v: number, lift = 0): V3 => { const c = Math.cos(DESK.tilt), s = Math.sin(DESK.tilt); return [u, DESK.y + v * s + lift * c, DESK.z - v * c + lift * s]; };
const SW = 1024, SH = 512;
export interface Cab { group: THREE.Group; update(dt: number, s: CabState): void; dispose(): void }
export function buildCab(low: boolean): Cab {
  const group = new THREE.Group(), trash: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(x: T) => (trash.push(x), x);
  const mat = keep(baked({ rough: .75, level: .5, real: .35, low })), g = new Geo(), gray = col(0x3b4248), lite = col(0x7d868c), dk = col(0x1b1e21), top = col(0x2a2f34);
  g.bake = (p, n) => (.45 + .55 * Math.max(0, n.y) + .25 * Math.max(0, n.z)) * (p.y < 1.5 ? .55 : 1);
  noseShell(g, null, true, low ? 1 : 2); const l = layout(true);
  for (const s of [1, -1] as const) wall(g, { ...l, z0: -6.75, z1: -5.42, holes: l.holes.filter(h => h.kind === 'cab') }, s, FLOOR, 3.0, y => (y < 1.7 ? gray : lite), [1.7], .05);
  g.box(-1.05, FLOOR - .01, -6.9, 1.05, FLOOR, -5.42, dk, 'Y'); g.box(-.8, FLOOR - .01, -7.3, .8, FLOOR, -6.9, dk, 'Y'); g.box(-1.0, 2.93, -6.9, 1.0, 2.96, -5.42, lite, 'y'); g.box(-.85, 2.93, -7.2, .85, 2.96, -6.9, lite, 'y'); g.box(-1.09, FLOOR, -5.44, 1.09, 2.6, -5.42, lite, 'z'); g.box(-1.02, 2.6, -5.44, 1.02, 2.96, -5.42, lite, 'z'); g.box(-.38, FLOOR, -5.46, .38, 2.85, -5.44, gray, 'zxXY');
  // desk: wide top under the windscreen, sloped panel, knee well
  const W = 1.0, p0 = onPanel(0, -.2), p1 = onPanel(0, .2), wedge = (x0: number, x1: number, pts: [number, number][], k: RGB) => { for (let i = 0; i + 1 < pts.length; i++) { const f = (z: number) => (z > -7 ? 1 : z > -7.3 ? .94 : .66), a = f(pts[i][0]), b = f(pts[i + 1][0]); g.quad([x0 * a, pts[i][1], pts[i][0]], [x1 * a, pts[i][1], pts[i][0]], [x1 * b, pts[i + 1][1], pts[i + 1][0]], [x0 * b, pts[i + 1][1], pts[i + 1][0]], i === 3 ? dk : k); } };
  wedge(-W, W, [[-6.62, 1.5], [-6.6, 1.58], [-6.62, 1.63], [p0[2], p0[1]], [p1[2], p1[1]], [p1[2] - .03, p1[1] + .035], [-7.42, p1[1] + .02]], top);
  g.box(-W * .9, FLOOR, -7.2, -.42, 1.5, -6.68, gray, 'XzZ'); g.box(.62, FLOOR, -7.2, W * .9, 1.5, -6.68, gray, 'xzZ'); g.box(-.42, 1.44, -7.3, .62, 1.5, -6.62, dk, 'yZ'); g.box(-.42, FLOOR, -7.3, .62, 1.44, -7.28, dk, 'Z');
  g.box(-.2, 1.08, -7.0, .44, 1.12, -6.8, C.steel); // foot rest
  // radio, side CCTV unit, ATP box
  g.pos(-.9, 2.06, -6.92, () => { g.box(-.13, -.12, -.06, .13, .12, .06, dk); g.box(-.115, -.105, .06, .115, .105, .062, col(0x111417)); }, .55, -.15);
  g.pos(.9, 1.93, -6.84, () => { g.box(-.1, -.15, -.05, .1, .15, .05, dk); g.box(-.035, -.13, .05, .035, .13, .085, top); g.tube([[.0, -.13, .07], [.03, -.25, .1], [-.03, -.3, .06], [.04, -.36, .02]], .007, 5, dk); }, -.6, -.1);
  // pillar units above the windscreen
  g.box(-.75, 2.72, -7.12, .75, 2.92, -6.95, gray, 'yZxX'); for (let i = 0; i < 9; i++) g.cbox(-.6 + i * .15, 2.82, -6.945, .09, .1, .01, i === 4 ? dk : col(0x4a5158));
  // sun blind roll and grab rails
  g.cyl([-.72, 2.7, -7.1], [.72, 2.7, -7.1], .022, 8, lite); for (const s of [-1, 1]) g.tube([[s * 1.02, 1.95, -6.66], [s * .97, 2.0, -6.66], [s * .97, 2.45, -6.66], [s * 1.02, 2.5, -6.66]], .014, 6, C.pole);
  // seat behind the eye
  g.box(-.14, 1.42, -6.08, .38, 1.54, -5.66, col(0x25303f)); g.pos(.12, 1.92, -5.6, () => g.box(-.24, -.4, -.05, .24, .4, .05, col(0x25303f)), 0, -.12); g.cyl([.12, FLOOR, -5.86], [.12, 1.42, -5.86], .06, 12, C.steel);
  // bezels
  const plate = (u: number, v: number, w: number, h: number, t: number, k: RGB) => { const m = new THREE.Matrix4().makeRotationX(-(Math.PI / 2 - DESK.tilt)).setPosition(...onPanel(u, v)); g.at(m, () => g.box(-w / 2, -h / 2, 0, w / 2, h / 2, t, k)); };
  plate(.12, .02, .4, .27, .012, col(0x0c0e10)); plate(-.29, .02, .36, .27, .012, col(0x0c0e10)); plate(-.645, .02, .31, .27, .012, col(0x0c0e10));
  group.add(new THREE.Mesh(keep(g.build()), mat));
  // --- screens (one canvas atlas)
  const cv = document.createElement('canvas'); cv.width = SW; cv.height = SH; const x = cv.getContext('2d')!, tx = keep(new THREE.CanvasTexture(cv)); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  const sg = new Geo(), scr = (u: number, v: number, w: number, h: number, r: [number, number, number, number]) => sg.at(new THREE.Matrix4().makeRotationX(-(Math.PI / 2 - DESK.tilt)).setPosition(...onPanel(u, v, .014)), () => sg.quad([-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0], [.5, .5, .5], [r[0] / SW, 1 - r[3] / SH, r[2] / SW, 1 - r[1] / SH]));
  scr(.12, .02, .37, .235, [0, 0, 512, 320]); scr(-.29, .02, .33, .235, [512, 0, 1024, 320]); scr(-.645, .02, .285, .235, [0, 320, 384, 512]);
  sg.pos(-.9, 2.06, -6.92, () => sg.quad([-.105, -.09, .064], [.105, -.09, .064], [.105, .09, .064], [-.105, .09, .064], [.5, .5, .5], [384 / SW, 0, 768 / SW, 192 / SH]), .55, -.15);
  const sm = keep(new THREE.MeshBasicMaterial({ map: tx, toneMapped: true })); group.add(new THREE.Mesh(keep(sg.build()), sm));
  // --- gauges: double manometer and voltmeter
  const G: { u: number; v: number; r: number; max: number; n: string; red?: boolean }[] = [{ u: .43, v: .085, r: .068, max: 10, n: 'bar' }, { u: .43, v: -.075, r: .068, max: 900, n: 'V' }];
  const face = keep(canvasTex(1024, 512, c => {
    c.fillStyle = '#20252a'; c.fillRect(0, 0, 1024, 512);
    G.forEach((q, i) => { const X = 128 + i * 256, Y = 128; c.fillStyle = '#0a0b0c'; c.beginPath(); c.arc(X, Y, 126, 0, 7); c.fill(); c.fillStyle = '#f1f0e6'; c.beginPath(); c.arc(X, Y, 114, 0, 7); c.fill(); c.strokeStyle = c.fillStyle = '#111'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let k = 0; k <= 20; k++) { const a = Math.PI * (.75 + 1.5 * k / 20), R = k % 2 ? 98 : 90; c.lineWidth = k % 2 ? 2 : 4; c.beginPath(); c.moveTo(X + Math.cos(a) * 108, Y + Math.sin(a) * 108); c.lineTo(X + Math.cos(a) * R, Y + Math.sin(a) * R); c.stroke(); if (k % 4 === 0) { c.font = 'bold 24px Arial'; c.fillText(String(Math.round(q.max * k / 20)), X + Math.cos(a) * 70, Y + Math.sin(a) * 70); } } c.font = '22px Arial'; c.fillText(q.n, X, Y + 78); });
    // printed labels
    c.fillStyle = '#e9edef'; c.font = 'bold 26px Arial'; ['PUERTAS IZQ', 'PUERTAS DCHA', 'SILBATO', 'FAROS', 'LUZ CABINA', 'LIMPIA', 'EMERGENCIA', 'TRACCIÓN', 'FRENO'].forEach((t, i) => c.fillText(t, 128 + (i % 4) * 256, 300 + Math.floor(i / 4) * 80, 240));
  }));
  const fm = keep(baked({ map: face, level: .75, real: .3, rough: .4, low })), fg = new Geo(), onP = (u: number, v: number, lift: number, fn: () => void, q = fg) => q.at(new THREE.Matrix4().makeRotationX(-(Math.PI / 2 - DESK.tilt)).setPosition(...onPanel(u, v, lift)), fn);
  const decal = (u: number, v: number, w: number, h: number, r: [number, number, number, number], lift = .003) => onP(u, v, lift, () => fg.quad([-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0], [1, 1, 1], [r[0] / 1024, 1 - r[3] / 512, r[2] / 1024, 1 - r[1] / 512]));
  G.forEach((q, i) => decal(q.u, q.v, q.r * 2, q.r * 2, [i * 256 + 1, 1, i * 256 + 255, 255]));
  const lab = (i: number, u: number, v: number, w = .085) => decal(u, v, w, w * .2, [(i % 4) * 256 + 4, 274 + Math.floor(i / 4) * 80, (i % 4) * 256 + 252, 326 + Math.floor(i / 4) * 80]);
  // --- controls
  const btn: { m: BakedMat; on: (s: CabState) => boolean; hi: number; lo: number }[] = [];
  const button = (a: CabAction, label: number, u: number, v: number, r: number, c: number, on: (s: CabState) => boolean, square = false) => {
    const b = new Geo(); onP(u, v, .001, () => { if (square) { b.box(-r, -r * .75, 0, r, r * .75, .008, dk); b.box(-r * .84, -r * .6, 0, r * .84, r * .6, .018, [1, 1, 1]); } else { b.cyl([0, 0, 0], [0, 0, .008], r, 16, dk); b.cyl([0, 0, 0], [0, 0, a === 'emergency' ? .045 : .02], r * (a === 'emergency' ? .55 : .75), 16, [1, 1, 1]); if (a === 'emergency') b.cyl([0, 0, .035], [0, 0, .055], r * 1.05, 20, [1, 1, 1]); } }, b);
    const m = keep(baked({ rough: .45, level: .5, real: .3, low })); m.color.set(c); const me = new THREE.Mesh(keep(b.build()), m); me.userData.action = a; me.name = a; group.add(me); btn.push({ m, on, hi: 1.9, lo: .32 }); lab(label, u, v - r - .012, a.startsWith('doors') ? .095 : .07);
  };
  button('doorsL', 0, -.86, -.06, .034, 0x36d05a, s => s.doors[0] > .02, true); button('doorsR', 1, .78, .1, .036, 0x36d05a, s => s.doors[1] > .02, true);
  button('horn', 2, .55, .1, .024, 0xe8c22a, s => s.horn); button('lights', 3, .64, .1, .022, 0x59a7ff, s => s.headlights); button('cabLight', 4, .64, .01, .022, 0xf4f0d8, s => s.cabLight); button('wipers', 5, .55, .01, .022, 0xc9ced2, s => s.wipers); button('emergency', 6, .8, -.02, .026, 0xd4121a, s => s.emergency);
  lab(7, .62, -.095, .075); lab(8, .62, -.19, .06); group.add(new THREE.Mesh(keep(fg.build()), fm));
  // combined power and brake lever, right hand
  const lg = new Geo(), piv = onPanel(.7, -.15, 0); lg.box(-.018, 0, -.018, .018, .1, .018, C.steel); lg.cyl([-.055, .115, 0], [.055, .115, 0], .021, 12, dk); lg.ball(-.055, .115, 0, .022, .022, .022, 10, 5, dk); const lever = new THREE.Mesh(keep(lg.build()), mat); lever.position.set(...piv); lever.userData.action = 'lever' satisfies CabAction; lever.name = 'lever';
  group.add(lever); const slot = new Geo(); onP(.7, -.14, .002, () => slot.box(-.02, -.07, 0, .02, .07, .004, mul(dk, .4)), slot); const slotM = new THREE.Mesh(keep(slot.build()), mat); group.add(slotM);
  // needles
  const nm = keep(new THREE.MeshBasicMaterial({ color: 0x111111 })), rm = keep(new THREE.MeshBasicMaterial({ color: 0xc01018 })), ng = new Geo(); ng.box(-.0016, -.012, 0, .0016, .05, .0015, [1, 1, 1]); const nGeo = keep(ng.build());
  const base = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -(Math.PI / 2 - DESK.tilt)), needle = (i: number, m: THREE.Material, lift: number) => { const n = new THREE.Mesh(nGeo, m); n.position.set(...onPanel(G[i].u, G[i].v, lift)); group.add(n); return n; }, Zax = new THREE.Vector3(0, 0, 1), qq = new THREE.Quaternion();
  const nB = needle(0, nm, .006), nR = needle(0, rm, .008), nV = needle(1, nm, .006), turn = (n: THREE.Mesh, f: number) => n.quaternion.copy(base).multiply(qq.setFromAxisAngle(Zax, Math.PI * .75 - Math.PI * 1.5 * Math.min(1, Math.max(0, f))));
  // wiper, outside the glass
  const wg = new Geo(); wg.box(-.012, 0, -.012, .012, .62, 0, dk); wg.box(-.02, .28, -.02, .02, .8, -.012, mul(dk, .5)); const wiper = new THREE.Mesh(keep(wg.build()), mat); wiper.position.set(-.05, 1.74, -FRONT - .015); wiper.rotation.order = 'XYZ'; group.add(wiper);

  let tick = 1, wt = 0, lev = 0; const shown = { sp: 0, bc: 0, mr: 8, v: 600 };
  const txt = (t: string, X: number, Y: number, f: string, c: string, a: CanvasTextAlign = 'left', mw?: number) => { x.font = f; x.fillStyle = c; x.textAlign = a; x.fillText(t, X, Y, mw); };
  const draw = (s: CabState) => {
    x.textBaseline = 'middle'; x.fillStyle = '#05080b'; x.fillRect(0, 0, SW, SH);
    // speed and ATP
    const X = 190, Y = 168, max = 100, an = (v: number) => Math.PI * (.75 + 1.5 * Math.min(1, v / max)), arc = (r: number, w: number, c: string, a: number, b: number) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.arc(X, Y, r, an(a), an(b)); x.stroke(); };
    arc(138, 12, '#1d2a33', 0, max); arc(138, 12, '#2fb457', 0, Math.min(s.target || s.limit, s.limit)); arc(138, 12, '#d8262c', s.limit, max); for (let k = 0; k <= 10; k++) { const a = an(k * 10); x.strokeStyle = '#e8eef2'; x.lineWidth = 4; x.beginPath(); x.moveTo(X + Math.cos(a) * 128, Y + Math.sin(a) * 128); x.lineTo(X + Math.cos(a) * 112, Y + Math.sin(a) * 112); x.stroke(); if (k % 2 === 0) txt(String(k * 10), X + Math.cos(a) * 92, Y + Math.sin(a) * 92, 'bold 22px Arial', '#dfe7ec', 'center'); }
    const a = an(shown.sp), over = s.speed > s.limit + 1; x.strokeStyle = over ? '#ff3b30' : '#ffb020'; x.lineWidth = 8; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(a) * 118, Y + Math.sin(a) * 118); x.stroke(); x.fillStyle = '#0b1218'; x.beginPath(); x.arc(X, Y, 54, 0, 7); x.fill(); txt(String(Math.round(s.speed)), X, Y - 4, 'bold 54px Arial', over ? '#ff5147' : '#fff', 'center'); txt('km/h', X, Y + 30, '16px Arial', '#8fa2ae', 'center');
    txt('ATP', 372, 26, 'bold 20px Arial', '#8fa2ae'); x.fillStyle = s.aspect === 'green' ? '#24b84e' : s.aspect === 'yellow' ? '#f0b81c' : '#e0242b'; x.fillRect(430, 12, 70, 28); txt('LÍMITE', 372, 72, '18px Arial', '#8fa2ae'); txt(String(Math.round(s.limit)), 500, 72, 'bold 34px Arial', '#fff', 'right'); txt('OBJETIVO', 372, 118, '18px Arial', '#8fa2ae', 'left', 72); txt(String(Math.round(s.target)), 500, 118, 'bold 34px Arial', '#ffd34d', 'right'); txt('DIST', 372, 164, '18px Arial', '#8fa2ae'); txt(s.distance > 999 ? (s.distance / 1000).toFixed(1) + ' km' : Math.max(0, Math.round(s.distance)) + ' m', 500, 164, 'bold 24px Arial', '#fff', 'right');
    x.fillStyle = '#1b262e'; x.fillRect(372, 200, 128, 26); const e = s.effort; x.fillStyle = e >= 0 ? '#2fb457' : '#f08a24'; x.fillRect(436, 200, e * 64, 26); x.fillStyle = '#fff'; x.fillRect(435, 196, 2, 34); txt(e >= 0 ? 'TRACCIÓN' : 'FRENO', 436, 246, '16px Arial', '#cfd8dd', 'center');
    txt(s.emergency ? 'FRENO DE EMERGENCIA' : s.doorsLocked ? 'PUERTAS CERRADAS' : 'PUERTAS ABIERTAS', 256, 300, 'bold 20px Arial', s.emergency ? '#ff4a40' : s.doorsLocked ? '#41d26a' : '#ffb020', 'center');
    // train and trip
    x.fillStyle = '#0e2340'; x.fillRect(512, 0, 512, 50); x.fillStyle = '#d5121e'; x.fillRect(524, 9, 32, 32); txt('2', 540, 26, 'bold 26px Arial', '#fff', 'center'); txt(s.destination, 568, 26, 'bold 24px Arial', '#fff', 'left', 330); txt(s.clock, 1012, 26, 'bold 26px Arial', '#fff', 'right');
    txt('PRÓXIMA', 530, 76, '16px Arial', '#8fa2ae'); txt(s.nextStation, 530, 106, 'bold 32px Arial', '#ffd34d', 'left', 480);
    for (let i = 0; i < 4; i++) { const cx = 536 + i * 116; x.strokeStyle = '#9fb3bf'; x.lineWidth = 3; x.strokeRect(cx, 160, 106, 44); for (let d = 0; d < 3; d++) for (const [sd, yy] of [[0, 156], [1, 198]] as const) { x.fillStyle = s.doors[sd] > .02 ? '#ffb020' : '#2fb457'; x.fillRect(cx + 14 + d * 32, yy, 16, 10); } txt(String(i + 1), cx + 53, 182, '18px Arial', '#cfd8dd', 'center'); }
    txt(`Línea ${Math.round(shown.v)} V`, 536, 250, '20px Arial', '#cfd8dd'); txt(`CF ${shown.bc.toFixed(1)} bar`, 700, 250, '20px Arial', '#cfd8dd'); txt(`DP ${shown.mr.toFixed(1)} bar`, 860, 250, '20px Arial', '#cfd8dd'); txt('Conducción manual', 536, 292, '18px Arial', '#7fd1ff'); txt('S-3400', 1010, 292, '18px Arial', '#8fa2ae', 'right');
    // platform cameras
    for (let i = 0; i < 4; i++) { const X0 = (i % 2) * 192, Y0 = 320 + Math.floor(i / 2) * 96, open = s.doors[0] > .02 || s.doors[1] > .02 || s.speed < 25; x.fillStyle = open ? '#4a5254' : '#101416'; x.fillRect(X0 + 2, Y0 + 2, 188, 92); if (open) { x.fillStyle = '#8b9392'; x.beginPath(); x.moveTo(X0 + 2, Y0 + 94); x.lineTo(X0 + 80, Y0 + 30); x.lineTo(X0 + 120, Y0 + 30); x.lineTo(X0 + 150, Y0 + 94); x.fill(); x.fillStyle = '#2e6da8'; x.beginPath(); x.moveTo(X0 + 150, Y0 + 94); x.lineTo(X0 + 120, Y0 + 30); x.lineTo(X0 + 122, Y0 + 10); x.lineTo(X0 + 190, Y0 + 2); x.lineTo(X0 + 190, Y0 + 94); x.fill(); x.fillStyle = '#23282a'; for (let k = 0; k < 4; k++) x.fillRect(X0 + 40 + k * 22 + (i * 7) % 12, Y0 + 38 + k * 6, 7, 20); } txt(`CAM ${i + 1}`, X0 + 8, Y0 + 14, '12px Arial', '#d8e0e4'); }
    // radio
    x.fillStyle = '#0c1c12'; x.fillRect(384, 320, 384, 192); txt('TETRA', 400, 346, 'bold 24px Arial', '#6fe28b'); txt('PCC LÍNEA 2', 400, 386, '24px Arial', '#d6f5dd'); txt(s.clock, 752, 346, 'bold 24px Arial', '#d6f5dd', 'right'); txt('Canal 02 · disponible', 400, 426, '20px Arial', '#8fcaa0'); txt(s.line === 'Línea 2' ? 'Tren 214' : s.line, 400, 470, '24px Arial', '#d6f5dd');
    tx.needsUpdate = true;
  };
  return {
    group,
    update(dt, s) {
      const k = Math.min(1, dt * 8); shown.sp += (s.speed - shown.sp) * k; shown.bc += (s.brakeCyl - shown.bc) * k; shown.mr += (s.mainRes - shown.mr) * k; shown.v += (s.lineVolts - shown.v) * k;
      turn(nB, shown.bc / 10); turn(nR, shown.mr / 10); turn(nV, shown.v / 900); lev += (s.lever - lev) * Math.min(1, dt * 12); lever.rotation.x = -.45 - lev * .6;
      wt = s.wipers ? wt + dt * 2.4 : wt % (Math.PI * 2) > .2 ? wt + dt * 2.4 : 0; wiper.rotation.set(.17, 0, 1.25 - Math.sin(wt - Math.PI / 2) * 1.0 - 1.0 + .0);
      const amb = s.cabLight ? 1.05 : .85 - .2 * s.night; mat.userData.level.value = amb; fm.userData.level.value = .45 + amb * .4; for (const b of btn) b.m.userData.level.value = b.on(s) ? b.hi : b.lo + amb * .3;
      if (group.visible && (tick += dt) > .125) { tick = 0; draw(s); }
    },
    dispose() { trash.forEach(t => t.dispose()); },
  };
}
