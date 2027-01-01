import { fine } from '../../world/texq';
import * as THREE from 'three';
import type { CabState, CarModel, Quality, TrainDef, TrainModel } from '../../types';
import { cab465 } from './cab465';
import { E, Paint, Prof, brk, cercanias, lin, makeUniforms, renfeLogo, st, text, tint, type Build, type Hole, type Style, type Surf } from './kit';
import { lineMap } from './lines';
import { finish } from './model';
import { Atlas, C, CarBuf, bogieMesh, buildBogie, buildSides, carMats, carMeshes, decal, doorDetail, loft, pantograph, pantographArm, pole, roofGear, saloonBox, sideDecal, sideSurf, underframe, type DoorSpec, type Win } from './parts';
import { coupler, doorSign, ledText, wheelchair } from './s446';

type V2 = [number, number]; type V3 = [number, number, number]; type R4 = [number, number, number, number];
const LE = 21.6, LM = 18.28, GAP = .3, FRONT = -LE / 2 + .1, CAB = 3.5, ZB = FRONT + CAB, FL = 1.06, FLC = 1.22, UNIT = '031';
const P = new Prof([[1.34, .3], [1.42, .62], [1.465, 1.1], [1.47, 1.7], [1.465, 2.3], [1.435, 2.85], [1.375, 3.25], [1.27, 3.52], [1.08, 3.74], [.78, 3.88], [.4, 3.94], [0, 3.95]]);
const PL = new Prof([[0, 3.5], [.5, 3.465], [.9, 3.33], [1.15, 3.09], [1.33, 2.66], [1.43, 2.1], [1.466, 1.65], [1.47, 1.3], [1.47, .6], [1.47, 0]]);
const lerpT = (t: V2[], y: number) => { let i = 0; while (i < t.length - 2 && y > t[i + 1][0]) i++; const k = THREE.MathUtils.clamp((y - t[i][0]) / (t[i + 1][0] - t[i][0]), 0, 1); return t[i][1] + (t[i + 1][1] - t[i][1]) * k; };
// smooth the rake table with a cubic so highlights run cleanly down the nose
const rakeC = new Prof([[.3, .83], [.62, .955], [1.1, 1.0], [1.6, .965], [2.2, .855], [2.8, .7], [3.3, .53], [3.7, .37], [3.95, .24]].map(([y, k]) => [k, y] as V2), 80);
const rake = (y: number) => rakeC.xy(y), sm = THREE.MathUtils.smoothstep;
const cheek = (u: number, y: number) => .1 * sm(u, .5, .72) * (1 - sm(u, 1.25, 1.95)) * sm(y, .5, .78) * (1 - sm(y, 1.1, 1.55));
const uOfX = (x: number) => { let a = 0, b = PL.len; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; PL.at(m)[0] < x ? a = m : b = m; } return a; };
const uOfD = (d: number) => { let a = 0, b = PL.len; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; PL.at(m)[1] > d ? a = m : b = m; } return a; };
export const noseCivia: Surf = (u, v) => { const [x, y] = P.at(v), a = Math.abs(u), [px, pd] = PL.at(a), k = pd <= 1.3 ? pd : 1.3 + (pd - 1.3) * rake(y); return [Math.sign(u) * px * x / 1.47, y, ZB - k - cheek(a, y)]; };
const U = PL.len, VTOP = P.len;
/** Front-view x to surface parameter at height y. */
const fu = (x: number, y: number) => Math.sign(x) * uOfX(Math.min(1.4699, Math.abs(x) * 1.47 / Math.max(.02, P.xy(y))));
/** Distance behind the nose tip to parameter, straight part of the cab side only. */
const su = (behind: number) => uOfD(CAB - behind);
export const screenCivia: Hole = { u0: -1.13, u1: 1.13, v0: P.vy(2.3), v1: P.vy(3.33), r: .2 };
export const sideWinCivia = (s: number): Hole => { const a = su(2.12), b = su(2.55); return s > 0 ? { u0: a, u1: b, v0: P.vy(2.3), v1: P.vy(2.95), r: .07 } : { u0: -b, u1: -a, v0: P.vy(2.3), v1: P.vy(2.95), r: .07 }; };
export const cabDoorWinCivia = (s: number): Hole => { const a = su(2.8), b = su(3.22); return s > 0 ? { u0: a, u1: b, v0: P.vy(2.05), v1: P.vy(3.08), r: .1 } : { u0: -b, u1: -a, v0: P.vy(2.05), v1: P.vy(3.08), r: .1 }; };
export const civiaGeo = { FRONT, ZB, FL: FLC, P, U, su };

const cWHITE = '#eef0f0', cRED = '#d4231d', cPURP = '#6b2a66', cGREY = '#5b6064', cMASK = '#2c3034';
const WHITE = st(0xeceeee, .3, 0, E.paint), RED = st(0xd4231d, .32, 0, E.paint), PURPLE = st(0x6b2a66, .34, 0, E.paint), SILL = st(0x5f6468, .55, .1, E.paint), ROOF = st(0x63686c, .8, 0, E.paint), BLACK = st(0x0a0b0e, .1, 0, E.paint), GLASS = st(0x0b1014, .03, 0, 0, .52), WS = st(0x10171b, .03, 0, 0, .4);
const W0 = 1.92, W1 = 2.9, Y = { sill: .82, p0: 1.3, p1: 1.47, r0: 1.57, r1: 1.65, c0: 3.12, c1: 3.21, roof: 3.42 };
const door = (z: number, fl: number): DoorSpec => ({ z, w: 1.3, y0: fl - .08, y1: 3.0, win: { inset: .12, y0: 1.72, y1: 2.84, r: .09 } });
const seatShell = st(0x8f9599, .5, 0, E.saloon), seatPad = st(0x474a6c, .85, 0, E.saloon), floorC = st(0x52606e, .75, 0, E.saloon), wallC = st(0xdddfdf, .5, 0, E.saloon), kick = st(0x7b8186, .6, 0, E.saloon);

/** Paints the nose livery in surface parameters, so curves stay sharp and follow the real panel lines. */
function paintNose(p: Paint) {
  const g = p.g, W = p.w, H = p.h, V0 = P.vy(.3), X = (u: number) => (u + U) / (2 * U) * W, Yv = (v: number) => H * (1 - (v - V0) / (VTOP - V0)), Yy = (y: number) => Yv(P.vy(y));
  const f = (x: number, y: number): V2 => [X(fu(x, y)), Yy(y)], q = (u: number, y: number): V2 => [X(u), Yy(y)];
  const smooth = (pts: V2[], close: boolean) => { const c = new THREE.CatmullRomCurve3(pts.map(([a, b]) => new THREE.Vector3(a, b, 0)), close, 'centripetal').getPoints(pts.length * 14); g.beginPath(); c.forEach((v, i) => i ? g.lineTo(v.x, v.y) : g.moveTo(v.x, v.y)); if (close) g.closePath(); };
  const mirror = (pts: V2[]) => [...pts, ...pts.slice(1, -1).reverse().map(([x, y]) => [-x, y] as V2)];
  const poly = (pts: V2[], c: string) => { g.fillStyle = c; g.beginPath(); pts.forEach((t, i) => i ? g.lineTo(...t) : g.moveTo(...t)); g.closePath(); g.fill(); };
  g.fillStyle = cWHITE; g.fillRect(0, 0, W, H); g.fillStyle = '#63686c'; g.fillRect(0, 0, W, Yy(Y.c1)); g.fillStyle = cRED; g.fillRect(0, Yy(Y.c1), W, Yy(Y.c0) - Yy(Y.c1));
  for (const s of [-1, 1]) {
    // graphite cab side panel, sloping with the windscreen
    const gr: V2[] = [[su(3.5), 2.2], [1.86, 2.2], [2.04, 2.8], [2.1, Y.c0]].map(([u, y]) => q(s * u, y)); gr.push(q(s * su(3.5), Y.c0)); poly(gr, cGREY);
    // cab door: white below the window line, seam all round
    const a = su(2.68), b = su(3.36); g.fillStyle = cWHITE; g.beginPath(); g.roundRect(Math.min(X(s * a), X(s * b)), Yy(3.08), Math.abs(X(b) - X(a)), Yy(1.12) - Yy(3.08), W * .006); g.strokeStyle = '#54585c'; g.lineWidth = W * .0016; g.stroke();
    // stripes run into the diagonal band that drops to the bumper
    g.fillStyle = cRED; g.fillRect(Math.min(X(s * su(3.5)), X(s * su(2.62))), Yy(Y.r1), Math.abs(X(su(3.5)) - X(su(2.62))), Yy(Y.r0) - Yy(Y.r1)); g.fillStyle = cPURP; g.fillRect(Math.min(X(s * su(3.5)), X(s * su(2.72))), Yy(Y.p1), Math.abs(X(su(3.5)) - X(su(2.72))), Yy(Y.p0) - Yy(Y.p1));
    poly([[su(2.73), Y.p1], [su(2.55), Y.p1], [su(2.2), Y.sill], [su(2.44), Y.sill]].map(([u, y]) => q(s * u, y)), cPURP);
    poly([[su(2.63), Y.r1], [su(1.98), Y.r1], [1.4, .62], [1.98, .62], [su(2.63), Y.r0]].map(([u, y]) => q(s * u, y)), cRED);
    // graphite sill under the cab
    poly([[U, Y.sill], [2.12, Y.sill], [1.9, .62], [1.9, .3], [U, .3]].map(([u, y]) => q(s * u, y)), '#4c5054');
  }
  // valance
  g.fillStyle = '#4c5054'; g.fillRect(X(-1.9), Yy(.6), X(1.9) - X(-1.9), H);
  // red surround, over the lip onto the roof
  const right: V2[] = [f(.38, 1.26), f(.72, 1.33), q(1.03, 1.46), q(1.28, 1.7), q(1.52, 2.0), q(1.72, 2.4), q(1.85, 2.8), q(1.93, 3.15), q(1.98, 3.42), [X(1.99), Yy(3.7)], [X(1.99), Yy(3.9)], [X(1.99), -20]];
  const left = right.map(([x, y]) => [W - x, y] as V2).reverse(); g.fillStyle = cRED; smooth([...left, f(0, 1.25), ...right], false); g.closePath(); g.fill();
  // glazed mask
  const m = mirror([[0, 3.8], [.42, 3.765], [.76, 3.63], [1.03, 3.38], [1.18, 3.02], [1.2, 2.62], [1.11, 2.27], [.92, 2.0], [.64, 1.83], [.32, 1.755], [0, 1.735]] as V2[]).map(([x, y]) => f(x, y));
  g.fillStyle = cMASK; smooth(m, true); g.fill(); g.strokeStyle = '#121416'; g.lineWidth = W * .003; g.stroke();
  // darker ceramic band around the windscreen
  g.fillStyle = '#0b0c0e'; const sc = screenCivia, r = W * .034, e = .055; g.beginPath(); g.roundRect(X(sc.u0 - e), Yv(sc.v1 + e), X(sc.u1 + e) - X(sc.u0 - e), Yv(sc.v0 - e) - Yv(sc.v1 + e), r); g.fill();
  // coupler hatch and panel joints
  g.strokeStyle = '#34373a'; g.lineWidth = W * .0022; g.beginPath(); ([f(-.56, .62), f(-.55, 1.15), f(-.5, 1.5), f(-.4, 1.62), f(0, 1.64), f(.4, 1.62), f(.5, 1.5), f(.55, 1.15), f(.56, .62)] as V2[]).forEach((t, i) => i ? g.lineTo(...t) : g.moveTo(...t)); g.stroke();
  g.lineWidth = W * .0012; g.strokeStyle = '#7d8185'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(...q(s * 1.6, .62)); g.lineTo(...q(s * 1.6, 1.3)); g.lineTo(...q(s * 1.42, 1.62)); g.stroke(); }
}

/** Gangway opening: wide octagon with rounded head and chamfered lower corners, as in the real saloon. */
const portal = (fl: number, g = 0): V2[] => { const w = .86 + g, b = .52 + g * .6, t = fl + 2.0 + g, o: V2[] = [[b, fl - g * .3], [b + .02, fl + .16], [w, fl + .62]]; for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 2; o.push([w - .22 + Math.cos(a) * .22, t - .22 + Math.sin(a) * .22]); } return [...o, ...o.map(([x, y]) => [-x, y] as V2).reverse()]; };
function wallHole(k: Build, z: number, hole: V2[], top: number, fl: number, face: 1 | -1, s: Style, off = .06) {
  const o = P.outline(18, off).map(([x, y]) => [x, THREE.MathUtils.clamp(y, fl, top)] as V2), sh = new THREE.Shape(o.map(p => new THREE.Vector2(...p))); sh.holes.push(new THREE.Path(hole.map(p => new THREE.Vector2(p[0], Math.max(p[1], fl + .001)))));
  const g = new THREE.ShapeGeometry(sh, 1); if (face < 0) { const a = g.index!.array as Uint16Array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setZ(i, -1); } k.geo(g, s, 0, 0, z);
}

function gangway(b: CarBuf, z: number, out: 1 | -1, fl: number, hi: boolean) {
  const inn = z - out * .1, end = z + out * GAP, L = (k: Build, a: V2[], za: number, c: V2[], zb: number, s: Style, inside: boolean) => (inside === out > 0) ? loft(k, c, zb, a, za, s) : loft(k, a, za, c, zb, s);
  wallHole(b.gear, z, portal(FL, .1), 9, .56, out, st(0x3c4043, .7, 0, E.under), 0); wallHole(b.saloon, inn, portal(fl, .16), 3.4, fl, -out as 1 | -1, wallC);
  L(b.saloon, portal(fl, .16), inn, portal(fl, .13), inn - out * .05, wallC, true); L(b.saloon, portal(fl, .13), inn - out * .05, portal(fl, .02), inn - out * .02, wallC, true); L(b.saloon, portal(fl, .02), inn - out * .02, portal(fl, 0), z, wallC, true);
  const n = hi ? 6 : 2; for (let i = 0; i < n; i++) { const g0 = i % 2 ? .05 : 0, g1 = i % 2 ? 0 : .05, a = z + out * GAP * i / n, c = z + out * GAP * (i + 1) / n; L(b.saloon, portal(FL, g0), a, portal(FL, g1), c, kick, true); L(b.gear, portal(FL, .1 + g0 * 1.6), a, portal(FL, .1 + g1 * 1.6), c, C.rubber, false); }
  b.saloon.box(-.62, fl - .03, Math.min(inn, end), .62, FL + .004, Math.max(inn, end), tint(floorC, 0x6d7276)); for (const e of [.02, .24]) b.saloon.box(-.52, FL + .003, z + out * e - .025, .52, FL + .012, z + out * e + .025, C.poleS);
  // outer aerodynamic seal between bodies
  const o1 = P.outline(16, .05), o2 = P.outline(16, .12); for (let i = 0; i + 1 < o1.length; i++) { const q = (t: V2, zz: number): V3 => [t[0], Math.max(t[1], .6), zz]; out > 0 ? b.gear.quad(q(o1[i], end), q(o1[i], z), q(o1[i + 1], z), q(o1[i + 1], end), C.rubber) : b.gear.quad(q(o2[i], z), q(o2[i], end), q(o2[i + 1], end), q(o2[i + 1], z), C.rubber); }
  if (hi) for (const s of [-1, 1]) b.saloon.tube([[s * .92, fl + 1.35, inn - out * .06], [s * .86, fl + 1.0, inn - out * .11], [s * .66, fl + .35, inn - out * .11], [s * .64, fl + .22, inn - out * .06]], .018, C.poleS, 8, 14);
}

function seatC(k: Build, x: number, y: number, z: number, dir: -1 | 1, q: Quality) {
  k.at(x, y, z, () => {
    if (q === 'low') { k.cbox(0, .42, 0, .43, .09, .42, seatPad); k.cbox(0, .8, .23, .43, .66, .06, seatShell); return; }
    if (q === 'medium') { k.cbox(0, .4, 0, .44, .07, .45, seatShell); k.cbox(0, .44, -.005, .38, .035, .4, seatPad, 'y'); k.at(0, .45, .2, () => { k.cbox(0, .3, .02, .44, .64, .05, seatShell, 'y'); k.cbox(0, .3, -.012, .375, .57, .025, seatPad, 'Zy'); k.rbox(0, .73, .03, .33, .16, .05, .035, seatShell, 1); }, .16); return; }
    const g = 1; k.rbox(0, .4, 0, .44, .07, .45, .03, seatShell, g); k.rbox(0, .445, -.005, .38, .035, .4, .015, seatPad, 1);
    k.at(0, .45, .2, () => { k.rbox(0, .3, .02, .44, .64, .05, .04, seatShell, g); k.rbox(0, .3, -.012, .375, .57, .025, .012, seatPad, 1); k.rbox(0, .73, .03, .33, .16, .05, .035, seatShell, g); for (const s of [-1, 1]) k.cbox(s * .08, .635, .035, .03, .06, .02, C.darkIn); }, .16);
    k.cbox(0, .2, .02, .06, .4, .28, C.darkIn); if (q === 'high') { const s = x > 0 ? -1 : 1; if (Math.abs(x) < .85) { k.tube([[s * .22, .45, .1], [s * .25, .62, .08], [s * .25, .64, -.12]], .013, C.poleS, 5, 5); k.tube([[s * .2, 1.02, .33], [s * .26, 1.1, .36], [s * .2, 1.2, .38]], .012, C.poleS, 5, 4); } }
  }, 0, dir > 0 ? Math.PI : 0);
}

function saloon(b: CarBuf, z0: number, z1: number, doors: number[], low: boolean, q: Quality, a: Art, cabEnd: boolean) {
  const k = b.saloon, hi = q !== 'low', CE = 3.3, fl = low ? .78 : FL, n0 = k.idx.length;
  saloonBox(k, { prof: P, z0, z1, floor: FL, top: 3.02, ceil: CE, t: .075, strips: [], stripW: .1, ceilStyle: tint(C.interior, 0xd3d6d6), q }); void n0;
  // rebuild the floor in the blue-grey vinyl, stepped down through ramps in the low-floor car
  const xf = P.xy(1.2) - .06, f = (za: number, ya: number, zb: number, yb: number) => k.quad([-xf, yb, zb], [xf, yb, zb], [xf, ya, za], [-xf, ya, za], floorC);
  const lo = low ? fl : FL + .003; if (low) { f(z0, FL + .003, z0 + .5, FL + .003); f(z0 + .5, FL + .003, z0 + 1.9, lo); f(z0 + 1.9, lo, z1 - 1.9, lo); f(z1 - 1.9, lo, z1 - .5, FL + .003); f(z1 - .5, FL + .003, z1, FL + .003); } else f(z0, lo, z1, lo);
  // lights: rows of square diffusers in dark channels, aluminium line either side of the centre panel
  for (const s of [-1, 1]) {
    if (!hi) k.box(s * .52 - .07, CE - .03, z0 + .2, s * .52 + .07, CE, z1 - .2, C.strip, 'Y'); else k.box(s * .52 - .1, CE - .012, z0 + .1, s * .52 + .1, CE + .01, z1 - .1, C.darkIn, 'Y'); if (hi) for (let z = z0 + .3; z + .34 < z1 - .1; z += .46) k.cbox(s * .52, CE - .012, z + .17, .15, .03, .34, C.strip, 'Yxz');
    for (const x of [.36, .8]) k.box(s * x - .008, CE - .008, z0, s * x + .008, CE + .005, z1, C.darkIn, 'Y');
  }
  const E0 = [z0, ...doors.flatMap(d => [d - .8, d + .8]), z1];
  for (let i = 0; i < E0.length; i += 2) {
    const m = i === 0 ? (cabEnd ? .1 : low ? 1.95 : .45) : 0, m2 = i === E0.length - 2 ? (low ? 1.95 : .45) : 0, A = E0[i] + m, B = E0[i + 1] - m2, pitch = 1.66, n = Math.max(0, Math.floor((B - A + .1) / pitch)), off = (B - A - n * pitch) / 2;
    const wheel = low && i === 2; // wheelchair and bicycle space
    for (const s of [-1, 1]) {
      if (wheel) { for (let j = 0; j < 4; j++) if (s < 0) seatC(k, s * 1.13, lo, A + .6 + j * .5, -1, q); k.rbox(s * 1.33, lo + .8, (A + B) / 2 + .8, .06, .5, 1.1, .02, st(0x3c4f86, .84, 0, E.saloon), 2); sideTag(b, s, (A + B) / 2 + .8, lo + 1.45, .24, .24, a.pmr); }
      else for (let j = 0; j < n; j++) for (const x of [.72, 1.17]) { const z = A + off + j * pitch; seatC(k, s * x, lo, z + .3, 1, q); seatC(k, s * x, lo, z + pitch - .3, -1, q); }
      if (q !== 'low') { // luggage shelf
        k.rbox(s * 1.13, 2.78, (A + B) / 2, .36, .025, Math.max(.1, B - A - .1), .01, wallC, 1); k.rod([s * .94, 2.8, A + .05], [s * .94, 2.8, B - .05], .016, C.poleS, 8);
        // ceiling grab rails with red ends
        k.rod([s * .52, 3.02, A + .3], [s * .52, 3.02, B - .3], .017, C.poleS, 6); for (const z of [A + .3, B - .3]) { k.geo(new THREE.SphereGeometry(.032, 8, 6), C.poleR, s * .52, 3.02, z); k.rod([s * .52, 3.02, z + (z < (A + B) / 2 ? .12 : -.12)], [s * .52, CE, z + (z < (A + B) / 2 ? .12 : -.12)], .013, wallC, 6); }
      }
      for (const [z, d] of [[E0[i], 1], [E0[i + 1], -1]] as V2[]) if (z !== z0 && z !== z1) {
        const zz = z + d * .03; k.rbox(s * 1.12, lo + .5, zz, .5, .96, .035, .015, wallC, 1); const gl = st(0xa8bcc4, .04, 0, 0, .14); b.glass.quad([s * .87, lo + .98, zz], [s * 1.37, lo + .98, zz], [s * 1.37, 2.72, zz], [s * .87, 2.72, zz], gl); b.glass.quad([s * 1.37, lo + .98, zz], [s * .87, lo + .98, zz], [s * .87, 2.72, zz], [s * 1.37, 2.72, zz], gl);
        pole(k, s * .86, zz, lo, CE - .02, C.poleS, q, .018);
      }
    }
  }
  for (const d of doors) for (const s of [-1, 1]) { // door header with line map, validator pole, hanging monitor
    k.rbox(s * 1.3, 3.06, d, .13, .22, 1.5, .03, wallC, 2); sideTag(b, s, d, 3.06, 1.28, .17, a.map, 1.228); if (hi) { k.rbox(s * 1.345, lo + 1.25, d + .74, .035, .2, .1, .012, C.hazard, 2); k.cyl(s * 1.322, lo + 1.27, d + .74, .022, .012, 'x', st(0x2fbf4a, .3, 0, E.strip, .5), 12); }
    if (hi && (s > 0) === (d > 0)) { k.rbox(s * .52, 2.86, d, .5, .33, .05, .02, seatShell, 2); k.rod([s * .52, 3.0, d], [s * .52, CE, d], .02, C.poleS, 8); const h = .13, w = .21, r = a.tv; b.decal.quad([s * .52 - w, 2.86 - h, d + .028], [s * .52 + w, 2.86 - h, d + .028], [s * .52 + w, 2.86 + h, d + .028], [s * .52 - w, 2.86 + h, d + .028], st(0xffffff, .3, 0, E.sign, .35), r); b.decal.quad([s * .52 + w, 2.86 - h, d - .028], [s * .52 - w, 2.86 - h, d - .028], [s * .52 - w, 2.86 + h, d - .028], [s * .52 + w, 2.86 + h, d - .028], st(0xffffff, .3, 0, E.sign, .35), r); }
  }
}
/** Sign on the inside of the side wall. */
function sideTag(b: CarBuf, s: number, z: number, y: number, w: number, h: number, r: R4, x = 1.355) { const X = s * x, a = z - w / 2, c = z + w / 2, y0 = y - h / 2, y1 = y + h / 2, S = st(0xffffff, .5, 0, E.saloon, 1.6 > 1 ? 1 : 1); s > 0 ? b.decal.quad([X, y0, a], [X, y0, c], [X, y1, c], [X, y1, a], S, r) : b.decal.quad([X, y0, c], [X, y0, a], [X, y1, a], [X, y1, c], S, r); }

interface Art { renfe: R4; c: R4; cw: R4; num: R4; map: R4; pmr: R4; door: R4; tv: R4; dest: R4; uic: R4[]; em: R4 }

function buildNose(b: CarBuf, a: Art, q: Quality) {
  const S = noseCivia, hi = q !== 'low', V0 = P.vy(.3), nu = q === 'high' ? 112 : hi ? 54 : 24, nv = q === 'high' ? 60 : hi ? 30 : 15, uvf = (u: number, v: number): V2 => [(u + U) / (2 * U), (v - V0) / (VTOP - V0)];
  const holes = [screenCivia, sideWinCivia(1), sideWinCivia(-1), cabDoorWinCivia(1), cabDoorWinCivia(-1)], white = st(0xffffff, .32, 0, E.paint);
  b.nose.patch(S, lin(-U, U, nu), lin(V0, VTOP, nv), { holes, out: -1, style: white, uvf });
  b.gear.hdiv = q === 'high' ? 14 : hi ? 8 : 4;
  // screen: flush glass with a slim bonded seal
  b.gear.ring(S, screenCivia, { in: -.012, off: .003 }, { in: .02, off: .003 }, C.rubber, -1, hi ? 8 : 3, 6); b.gear.ring(S, screenCivia, { in: .02, off: .003 }, { in: .02, off: -.07 }, C.rubber, -1, 8, 6); b.glass.patch(S, lin(screenCivia.u0, screenCivia.u1, hi ? 24 : 10), lin(screenCivia.v0, screenCivia.v1, hi ? 8 : 4), { out: -1, off: -.006, style: WS });
  for (const h of holes.slice(1)) { b.gear.ring(S, h, { in: -.016, off: .005 }, { in: .016, off: .005 }, C.rubber, -1, 4, 3); b.gear.ring(S, h, { in: .016, off: .005 }, { in: .016, off: -.07 }, C.rubber, -1, 4, 3); b.glass.patch(S, lin(h.u0, h.u1, 3), lin(h.v0, h.v1, 4), { out: -1, off: -.008, style: tint(GLASS, 0x0b1014) }); }
  const pt = (x: number, y: number) => [fu(x, y), P.vy(y)] as V2;
  const onS = (u: number, v: number, f: () => void, off = 0) => { const e = 4e-3, p = S(u, v), A = S(u + e, v), B = S(u, v + e), X = new THREE.Vector3(A[0] - p[0], A[1] - p[1], A[2] - p[2]).normalize(), YY = new THREE.Vector3(B[0] - p[0], B[1] - p[1], B[2] - p[2]), Z = X.clone().cross(YY).normalize(); YY.copy(Z).cross(X); const m = new THREE.Matrix4().makeBasis(X, YY, Z).setPosition(new THREE.Vector3(...p).addScaledVector(Z, -off)); b.gear.with(m, f); };
  // oval lamp: recessed bowl, reflector, lens dome and bezel. Local -z points out of the body.
  const lamp = (u: number, v: number, rx: number, ry: number, rot: number, s: Style, two = false) => onS(u, v, () => { const N = q === 'high' ? 26 : hi ? 14 : 8, k = b.gear, m = new THREE.Matrix4().makeRotationZ(rot).multiply(new THREE.Matrix4().makeScale(rx, ry, Math.max(.05, rx * .7))); k.with(m, () => { k.geo(new THREE.CylinderGeometry(1.0, 1.0, .12, N), st(0x101214, .35), 0, 0, 0, Math.PI / 2); k.geo(new THREE.TorusGeometry(1.03, .075, q === 'high' ? 6 : 3, N), st(0x8b8f93, .35, .6), 0, 0, -.06); });
    for (const o of two ? [-.5, .5] : [0]) k.with(m.clone().multiply(new THREE.Matrix4().makeTranslation(o, 0, 0)), () => { const w = two ? .43 : .8, h = two ? .72 : .8; k.with(new THREE.Matrix4().makeScale(w, h, 1), () => { k.geo(new THREE.SphereGeometry(1, N, hi ? 3 : 2, 0, Math.PI * 2, 0, .8), s, 0, 0, .52, -Math.PI / 2); k.geo(new THREE.TorusGeometry(.78, .05, 4, N), C.steel, 0, 0, -.1); }); }); });
  const hd = st(0xfff6e4, .12, .1, E.head), tl = st(0xc3130e, .18, 0, E.tail);
  lamp(0, P.vy(3.615), .17, .1, 0, hd, true);
  for (const s of [-1, 1]) { const [u1, v1] = pt(s * 1.2, 2.06), [u2, v2] = pt(s * .93, 1.72); lamp(u1, v1, .125, .085, s * -.75, hd); lamp(u2, v2, .125, .085, s * -.55, tl); const [u3, v3] = pt(s * .8, 3.43); lamp(u3, v3, .05, .042, 0, tl); }
  // destination display behind the lower mask, emblem, numbers
  const dv = P.vy(2.04); b.gear.patch(S, lin(-.56, .56, 8), lin(dv - .1, dv + .1, 2), { out: -1, off: .004, style: C.blackGloss }); b.gear.ring(S, { u0: -.57, u1: .57, v0: dv - .11, v1: dv + .11, r: .06 }, { in: 0, off: .01 }, { in: .02, off: .006 }, st(0x6d7276, .4), -1, 6, 2); decal(b.decal, S, -1, 0, dv, 1.04, .16, a.dest, true, st(0xffffff, .5, 0, E.sign), .009);
  decal(b.decal, S, -1, 0, P.vy(1.44), .24, .24, a.cw, true); decal(b.decal, S, -1, 0, P.vy(.98), .72, .28, a.renfe, true, undefined, .005); { const [u, v] = pt(.46, 3.585); decal(b.decal, S, -1, u, v, .36, .11, a.num, true, st(0xffffff, .4, 0, 0), .006); }
  lamp(0, P.vy(1.86), .032, .032, 0, st(0x7a1512, .3));
  for (const s of [-1, 1]) { decal(b.decal, S, -1, s * (su(2.3) - .02), P.vy(1.93), .5, .19, a.renfe, true); decal(b.decal, S, -1, s * 2.36, P.vy(1.2), .22, .22, a.cw, true); }
  b.gear.hdiv = 1;
  // cab door hardware, steps, grab rails
  for (const s of [-1, 1]) {
    const at = (behind: number, y: number, o = 0): V3 => { const p = S(s * su(behind), P.vy(y)); return [p[0] + s * o, p[1], p[2]]; };
    b.gear.tube([at(3.42, 1.3, 0), at(3.42, 1.34, .05), at(3.42, 2.0, .05), at(3.42, 2.04, 0)], .013, C.alu, 7, 14); b.gear.tube([at(2.63, 1.3, 0), at(2.63, 1.34, .05), at(2.63, 2.0, .05), at(2.63, 2.04, 0)], .013, C.alu, 7, 14); const h = at(2.8, 1.72, .012); b.gear.rbox(h[0], h[1], h[2], .02, .045, .13, .008, C.darkSteel, 1); for (const y of [.42, .74]) { const e = at(3.02, .8, -.04); b.gear.rbox(e[0], y, e[2], .16, .03, .42, .01, C.alu, 1); }
    // rear-view camera pod
    const c = at(2.46, 3.05, .05); b.gear.rbox(c[0], c[1], c[2], .1, .08, .16, .03, st(0x1c1e21, .35), 3);
  }
  // valance lip, obstacle deflector and the tow eye below the closed hatch
  b.gear.patch((x, y) => { const p = S(x, P.vy(.5)); return [p[0] * .9, y, p[2] + .3]; }, lin(-1.7, 1.7, hi ? 40 : 14), [.22, .4], { out: -1, style: C.dark });
  onS(0, P.vy(.72), () => { b.gear.cyl(0, 0, 0, .05, .03, 'z', C.dark, 14); }, .01); b.gear.rod([0, .7, FRONT + .1], [.09, .62, FRONT - .13], .02, C.darkSteel, 8, false);
  if (q === 'high') coupler(b.gear, FRONT + .75, .95, q);
  // horns, aerials
  if (hi) { b.gear.cyl(.35, 4.0, ZB - .9, .012, .28, 'y', C.dark, 6); b.gear.rbox(-.3, 3.99, ZB - .85, .12, .07, .3, .03, C.dark, 2); }
  // glazed partition behind the driver
  const k = b.saloon, o = P.outline(14, .07).map(([x, y]) => [x, Math.max(y, FL)] as V2); void o; const gl = st(0x9fb3bb, .04, 0, 0, .12), z = ZB + .02, frame = tint(wallC, 0xc4c8ca);
  for (const [x0, x1, y0, y1] of [[-1.4, 1.4, FL, 1.95], [-1.2, 1.2, 3.02, 3.5], [-1.4, -1.28, 1.95, 3.02], [1.28, 1.4, 1.95, 3.02], [-.42, -.36, 1.95, 3.02], [.36, .42, 1.95, 3.02]]) k.box(Math.max(x0, -1.39), y0, z - .025, Math.min(x1, 1.39), y1, z + .025, frame);
  for (const [x0, x1] of [[-1.28, -.42], [-.36, .36], [.42, 1.28]]) { b.glass.quad([x0, 1.95, z], [x1, 1.95, z], [x1, 3.02, z], [x0, 3.02, z], gl); b.glass.quad([x1, 1.95, z], [x0, 1.95, z], [x0, 3.02, z], [x1, 3.02, z], gl); } k.cbox(.3, 2.0, z + .035, .03, .14, .03, C.poleS);
}

export const civia465: TrainDef = {
  id: 'civia465', name: 'Renfe Civia 465',
  perf: { massKg: 157000, powerW: 2200000, maxSpeedKmh: 120, accel: 1.0, serviceBrake: 1.05, emergencyBrake: 1.25, jerk: .9 },
  build(q: Quality): TrainModel {
    const u = makeUniforms(), SC = 1, paint = new Paint(2048 * SC, 1024 * SC), at = new Atlas(paint, SC), np = new Paint(fine(2048, 1024, 1024), fine(1024, 512, 512)), hi = q !== 'low'; paintNose(np);
    const art = {
      renfe: at.add(640, 248, (g, w, h) => renfeLogo(g, w / 2 - 16, h / 2 - 4, 168, '#6b2a66')), c: at.add(200, 200, g => cercanias(g, 100, 100, 95)), cw: at.add(200, 200, g => cercanias(g, 100, 100, 95, '#ffffff', cRED)), num: at.add(440, 136, (g, w, h) => { text(g, UNIT, w * .4, h / 2, 128, '#e8322a', { w: 700 }); text(g, 'M', w * .86, h / 2, 128, '#f2c230', { w: 700 }); }),
      pmr: at.add(160, 160, wheelchair), door: at.add(110, 110, doorSign), uic: ['9-465-', '7-465-', '6-465-', '7-465-', '9-465-'].map((t, i) => at.add(300, 40, (g, w, h) => text(g, `${t}${i === 4 ? '5' : i === 3 ? '6' : '0'}${UNIT.slice(1)}-${i + 1}`, w / 2, h / 2, 34, '#3d3f42', { w: 600 }))), em: at.white,
    } as unknown as Art; const dr = at.rect(720, 112); art.dest = paint.uv(...dr); const mr = at.rect(900, 120), tr = at.rect(420, 260); art.map = paint.uv(...mr); art.tv = paint.uv(...tr);
    const mats = carMats(u, paint.tex, q, np.tex), cars: CarModel[] = [];
    const body = (b: CarBuf, z0: number, z1: number, doors: number[], low: boolean, cabEnd: boolean, i: number) => {
      const fl = low ? .78 : FL, li0 = cabEnd ? z0 + .03 : z0 + .1, li1 = z1 - .1, e = [z0 + (cabEnd ? .06 : .3), ...doors.flatMap(d => [d - .65, d + .65]), z1 - .3], wins: Win[] = [], bands: V2[] = [];
      for (let j = 0; j < e.length; j += 2) { const a = e[j] + (j ? .16 : .02), c = e[j + 1] - (j === e.length - 2 ? .02 : .16); if (c - a < .5) continue; const n = Math.max(1, Math.round((c - a) / 1.7)), w = (c - a) / n; bands.push([a - .04, c + .04]); for (let t = 0; t < n; t++) wins.push({ z0: a + t * w + .03, z1: a + (t + 1) * w - .03, y0: W0, y1: W1, r: .09 }); }
      const paintF = (z: number, y: number, dr: boolean): Style => {
        if (y > Y.c1) return ROOF; if (y > Y.c0 && y < Y.c1) return RED; if (y < Y.sill && !dr) return SILL; if (dr) return WHITE;
        if (y > W0 - .05 && y < W1 + .05 && bands.some(t => z > t[0] && z < t[1])) return BLACK; if (y > Y.r0 && y < Y.r1) return RED; if (y > Y.p0 && y < Y.p1) return PURPLE; return WHITE;
      };
      buildSides(b, { prof: P, z0, z1, y0: .56, wins, doors: doors.map(d => door(d, fl)), paint: paintF, lines: { z: bands.flat(), y: [Y.sill, Y.p0, Y.p1, Y.r0, Y.r1, W0 - .05, W1 + .05, Y.c0, Y.c1, Y.roof] }, lining: { floor: low ? .78 : FL, top: 3.05, t: .075, z0: li0, z1: li1, style: y => y < 1.62 ? kick : wallC }, glass: GLASS }, q);
      b.shell.patch((x, z) => [x, .56, z], [-1.4, 1.4], [z0, z1], { out: 1, style: C.dark }); saloon(b, li0, li1, doors, low, q, art, cabEnd);
      for (const s of [-1, 1] as const) {
        const S = sideSurf(P, s), out = s > 0 ? -1 : 1; sideDecal(b.decal, P, s, doors[0] - 2.2, .97, .7, .093, art.uic[i]); for (const d of doors) sideDecal(b.decal, P, s, d - .8, 1.8, .12, .12, art.door); if (low) sideDecal(b.decal, P, s, doors[0] + .82, 1.8, .19, .19, art.pmr);
        const zz = (doors[0] + doors[doors.length - 1]) / 2; b.gear.patch(S, [zz - .32, zz + .32], [P.vy(2.97), P.vy(3.1)], { out, off: .004, style: C.blackGloss }); decal(b.decal, S, out, zz, P.vy(3.035), .6, .1, art.dest, s > 0, st(0xffffff, .5, 0, E.sign), .008);
        if (cabEnd) { sideDecal(b.decal, P, s, z0 + 2.4, 3.02, .4, .155, art.renfe); }
        // welded panel joints, underside access flaps, door lamps and push buttons
        if (q === 'high') doorDetail(b, P, s, z0, z1, doors);
      }
    };
    const bufs: CarBuf[] = [];
    const endCar = (i: number) => { const b = new CarBuf(), z1 = LE / 2 - GAP / 2; body(b, ZB, z1, [-2.91, 6.23], false, true, i); buildNose(b, art, q); gangwayAt(b, z1, 1, false); roofGear(b, P, [[ZB - .55, -.9], [-.6, 4.6], [4.9, z1 - .3]], q, true); underframe(b, -3.9, 8.0, 2.8, .3, .66, q, 21 + i); return b; };
    const gangwayAt = (b: CarBuf, z: number, out: 1 | -1, _low: boolean) => gangway(b, z, out, FL, hi);
    const mid = (i: number, low: boolean, pan: number) => { const b = new CarBuf(), z1 = LM / 2 - GAP / 2; body(b, -z1, z1, [-4.57, 4.57], low, false, i); gangwayAt(b, z1, 1, low); gangwayAt(b, -z1, -1, low);
      if (pan) { roofGear(b, P, [[-z1 + .3, -3], [-2.7, 3.4]], q, false); pantograph(b.gear, 6.3, 3.95, 1, q, pan < 0); b.gear.rbox(.75, 4.06, 4.4, .35, .22, .8, .04, C.roofGear, 1); if (hi) { for (const z of [4.1, 4.9]) b.gear.cyl(.2, 4.1, z, .06, .3, 'y', C.insul, 10); b.gear.rod([.2, 4.27, 3.9], [.2, 4.27, 5.7], .02, C.copper, 6); } } else roofGear(b, P, [[-z1 + .3, -3.1], [-2.8, 2.8], [3.1, z1 - .3]], q, false);
      underframe(b, -6.4, 6.4, 2.8, .3, low ? .5 : .66, q, 31 + i); return b; };
    bufs.push(endCar(0), mid(1, false, 1), mid(2, true, 0), mid(3, false, -1), new CarBuf().addTurned(endCar(4)));
    const bo = (motor: boolean, jacobs: boolean) => buildBogie({ base: jacobs ? 2.7 : 2.3, r: .425, motor, jacobs, frameX: 1.1, q }).geometry(), be = bo(true, false), bj = bo(false, true), bjm = bo(true, true);
    const LEN = [LE, LM, LM, LM, LE], piv: V2[] = [[-6.55, LE / 2], [-LM / 2, LM / 2], [-LM / 2, LM / 2], [-LM / 2, LM / 2], [-LE / 2, 6.55]];
    bufs.forEach((b, i) => { const group = carMeshes(b, mats, `civia-${i + 1}`), bg = [...(i === 0 ? [bogieMesh(be, mats, piv[0][0])] : []), bogieMesh(i === 4 ? be : i === 1 || i === 2 ? bj : bjm, mats, piv[i][1])]; bg.forEach(x => group.add(x.group)); cars.push({ group, length: LEN[i], pivots: piv[i], bogies: bg }); });
    const cab = cab465(u, q), panto = pantographArm(cars[1].group, mats, 6.3, 3.95, 1, q); cars[0].group.add(cab.group);
    return finish({ u, cars, cab, panto, mats, textures: [paint.tex, np.tex], eye: new THREE.Vector3(0, 2.74, FRONT + 2.57), pax: { car: 1, pos: new THREE.Vector3(.02, FL + 1.5, 8.2) }, wheelR: .425,
      dest: (line, t) => { at.paint(...dr, (g, w, h) => { g.fillStyle = '#0a0b0c'; g.fillRect(0, 0, w, h); ledText(g, `${line} ${t}`.toUpperCase(), w, h, '#ff9a1f'); }); at.paint(...mr, (g, w, h) => lineMap(g, w, h, line, t)); paint.tex.needsUpdate = true; },
      next: s => { at.paint(...tr, (g, w, h) => monitor(g, w, h, s)); paint.tex.needsUpdate = true; } });
  },
};
/** Hanging saloon display: next stop, line and destination as the driver's display has them. */
function monitor(g: CanvasRenderingContext2D, w: number, h: number, s: CabState) { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#0b5fae'); l.addColorStop(1, '#0a3f7c'); g.fillStyle = l; g.fillRect(0, 0, w, h); cercanias(g, 40, 40, 26, '#ffffff', '#0b5fae'); text(g, s.line, 80, 41, 34, '#fff', { a: 'left', w: 800 }); text(g, 'Próxima parada', 20, 100, 26, '#b9dcfb', { a: 'left' }); text(g, s.nextStation, 20, 146, 44, '#fff', { a: 'left', w: 700, max: w - 40 }); g.fillStyle = '#d4231d'; g.fillRect(0, h - 58, w, 58); text(g, `Destino ${s.destination}`, 20, h - 28, 27, '#fff', { a: 'left', max: w - 40 }); }
