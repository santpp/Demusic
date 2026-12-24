import * as THREE from 'three';
import type { CarModel, Quality, TrainDef, TrainModel } from '../../types';
import { Build, E, Paint, Prof, cercanias, lin, makeUniforms, renfeLogo, st, text, tint, type Hole, type Style } from './kit';
import { Atlas, C, CarBuf, bellows, bogieMesh, buildBogie, buildSides, carMats, carMeshes, decal, endWall, doorDetail, noseSurf, pantograph, pantographArm, pole, roofGear, saloonBox, seat, sideDecal, sideSurf, underframe, type DoorSpec, type SeatSty, type Win } from './parts';
import { lineMap } from './lines';
import { finish } from './model';
import { cab446 } from './cab446';

const L = 25.33, HB = 12.33, FRONT = -L / 2 + .3, ZB = FRONT + 1.35, BULK = -10.15, FL = 1.17, UNIT = '281';
export const prof446 = new Prof([[1.28, .3], [1.39, .62], [1.44, 1.0], [1.45, 1.6], [1.448, 2.2], [1.425, 2.9], [1.385, 3.3], [1.31, 3.55], [1.17, 3.7], [.9, 3.785], [.5, 3.835], [0, 3.85]]);
const plan = new Prof([[0, 1.35], [.6, 1.335], [1.0, 1.295], [1.22, 1.21], [1.35, 1.05], [1.425, .75], [1.45, .35], [1.45, 0]]);
const P = prof446;
export const nose446 = noseSurf(P, plan, 1.45, 1.35, ZB, (y, t) => {
  const k: [number, number][] = [[.3, 1.2], [.8, 1.33], [1.15, 1.35], [1.7, 1.28], [2.2, 1.2], [2.7, 1.06], [3.1, .92], [3.45, .82], [3.7, .74], [3.85, .6]]; let i = 0; while (i < k.length - 2 && y > k[i + 1][0]) i++;
  return THREE.MathUtils.lerp(k[i][1], k[i + 1][1], THREE.MathUtils.clamp((y - k[i][0]) / (k[i + 1][0] - k[i][0]), 0, 1)) - .04 * t * t;
});
export const U446 = plan.len;
export const geo446 = { FRONT, ZB, BULK, FL };
/** Openings in the nose, in (arc across the front, arc up the section). */
export const screen446: Hole = { u0: -1.27, u1: 1.27, v0: P.vy(2.3), v1: P.vy(3.06), r: .09 };
export const cabWin446 = (s: number): Hole => s < 0 ? { u0: -U446 + .16, u1: -U446 + .84, v0: P.vy(2.24), v1: P.vy(3.02), r: .06 } : { u0: U446 - .84, u1: U446 - .16, v0: P.vy(2.24), v1: P.vy(3.02), r: .06 };

const WHITE = st(0xeceded, .32, 0, E.paint), RED = st(0xd42a22, .34, 0, E.paint), PURPLE = st(0x6c2a63, .36, 0, E.paint), GREY = st(0x54575a, .6, 0, E.paint), ROOF = st(0x7f8589, .65, 0, E.paint), BLACK = st(0x0b0c0f, .16, 0, E.paint), GLASS = st(0x0d1216, .04, 0, 0, .52), WSC = st(0x141b1f, .03, 0, 0, .46);
const W0 = 1.8, W1 = 2.84;
const door = (z: number): DoorSpec => ({ z, w: 1.3, y0: 1.12, y1: 3.08, win: { inset: .13, y0: 1.62, y1: 2.86, r: .07 } });

function sidePaint(cabEnd: boolean) {
  const bands: [number, number][] = [];
  return { bands, f: (z: number, y: number, dr: boolean): Style => {
    if (y > 3.36) return ROOF; if (y > 3.27) return RED; if (y < .74) return GREY; if (dr) return WHITE;
    if (y > W0 - .06 && y < W1 + .06 && bands.some(b => z > b[0] && z < b[1])) return BLACK;
        if (y > 1.6 && y < 1.67) return RED; if (y > 1.34 && y < 1.52) return PURPLE; return WHITE;
  } };
}
const seatSty: SeatSty = { shell: st(0x9aa0a6, .5, 0, E.saloon), pad: st(0x3c4a78, .85, 0, E.saloon), accent: st(0x4a2a5e, .8, 0, E.saloon) };

function interior(b: CarBuf, zs: number, ze: number, doors: number[], q: Quality, map: [number, number, number, number]) {
  const k = b.saloon, hi = q !== 'low', T = 3.32;
  saloonBox(k, { prof: P, z0: zs, z1: ze, floor: FL, top: 3.08, ceil: T, t: .07, strips: [-.62, .62], stripW: .16, ceilStyle: C.interior, q });
  k.box(-.26, T - .06, zs, .26, T - .01, ze, C.interiorGrey, 'Y'); if (hi) for (let z = zs + .3; z < ze; z += .55) k.cbox(0, T - .065, z, .4, .012, .3, C.darkIn);
  const edges = [zs, ...doors.flatMap(d => [d - .78, d + .78]), ze];
  for (let i = 0; i < edges.length; i += 2) {
    const a = edges[i], c = edges[i + 1], n = Math.floor((c - a) / 1.62), off = (c - a - n * 1.62) / 2;
    for (const s of [-1, 1]) {
      for (let j = 0; j < n; j++) { const z = a + off + j * 1.62; seat(k, s * .88, FL, z + .3, 1, 2, seatSty, q); seat(k, s * .88, FL, z + 1.32, -1, 2, seatSty, q); }
      if (hi) { // luggage rack
        k.rod([s * 1.0, 2.96, a + .1], [s * 1.0, 2.96, c - .1], .012, C.poleS, 6); k.rod([s * 1.16, 2.94, a + .1], [s * 1.16, 2.94, c - .1], .012, C.poleS, 6);
        for (let z = a + .15; z < c; z += .8) k.cbox(s * 1.17, 2.95, z, .36, .02, .025, C.poleS);
      }
      for (const [z, d] of [[a, 1], [c, -1]]) { // draught screens by the doors
        if ((z === zs || z === ze)) continue; const zz = z + d * .02;
        k.box(s * .5 - (s > 0 ? 0 : .86), FL, zz - .02, s * .5 + (s > 0 ? .86 : 0), FL + .85, zz + .02, C.interiorGrey); b.glass.quad([s * .5, FL + .85, zz], [s * 1.36, FL + .85, zz], [s * 1.36, 2.75, zz], [s * .5, 2.75, zz], st(0x9fb2ba, .05, 0, 0, .16)); b.glass.quad([s * 1.36, FL + .85, zz], [s * .5, FL + .85, zz], [s * .5, 2.75, zz], [s * 1.36, 2.75, zz], st(0x9fb2ba, .05, 0, 0, .16));
        pole(k, s * .5, zz, FL, T, C.poleS, q, .02);
      }
    }
  }
  for (const d of doors) { pole(k, 0, d, FL, T, C.poleS, q, .02); for (const s of [-1, 1]) { k.box(s * 1.32 - .02, 3.02, d - .7, s * 1.32 + .02, 3.24, d + .7, C.interiorGrey); const x = s * 1.297; s > 0 ? b.decal.quad([x, 3.05, d - .6], [x, 3.05, d + .6], [x, 3.21, d + .6], [x, 3.21, d - .6], st(0xffffff, .5, 0, E.saloon), map) : b.decal.quad([x, 3.05, d + .6], [x, 3.05, d - .6], [x, 3.21, d - .6], [x, 3.21, d + .6], st(0xffffff, .5, 0, E.saloon), map); } }
  if (hi) for (const s of [-1, 1]) { k.rod([s * .5, 2.98, zs + .3], [s * .5, 2.98, ze - .3], .014, C.poleS, 6); for (let z = zs + 1; z < ze; z += 1.6) k.rod([s * .5, 2.98, z], [s * .5, T, z], .01, C.poleS, 5); }
}

/** Front livery in surface parameters: red cap, black screen band, white apron, red and purple diagonals. */
function paintNose(p: Paint) {
  const g = p.g, W = p.w, H = p.h, U = U446, V0 = P.vy(1.13), X = (u: number) => (u + U) / (2 * U) * W, Yy = (y: number) => H * (1 - (P.vy(y) - V0) / (P.len - V0)), F = (c: string, u0: number, u1: number, y0: number, y1: number) => { g.fillStyle = c; g.fillRect(X(u0), Yy(y1), X(u1) - X(u0), Yy(y0) - Yy(y1)); };
  const poly = (c: string, t: [number, number][]) => { for (const s of [-1, 1]) { g.fillStyle = c; g.beginPath(); t.forEach(([u, y], i) => i ? g.lineTo(X(s * u), Yy(y)) : g.moveTo(X(s * u), Yy(y))); g.closePath(); g.fill(); } }; const R = '#d42a22', PU = '#6c2a63', K = '#0e1013';
  g.fillStyle = '#ecedec'; g.fillRect(0, 0, W, H); g.fillStyle = R; g.fillRect(0, 0, W, Yy(3.1)); F(K, -U, U, 2.2, 3.1); poly('#ecedec', [[U, 2.2], [U - .1, 2.2], [U, 2.32]]); F(R, -(U - .8), U - .8, 2.13, 2.22);
  poly(PU, [[U, 1.52], [U - .06, 1.52], [U - .5, 1.13], [U - .26, 1.13], [U, 1.36]]); poly(R, [[U, 1.67], [U - .3, 1.67], [U - .92, 1.13], [U - .56, 1.13], [U - .02, 1.6], [U, 1.6]]);
  g.strokeStyle = 'rgba(40,42,45,.5)'; g.lineWidth = W * .0011; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(X(s * .62), H); g.lineTo(X(s * .62), Yy(1.18)); g.stroke(); }
}

function buildNose(b: CarBuf, a: Art, q: Quality) {
  const S = nose446, hi = q !== 'low', U = U446, us = lin(-U, U, q === 'high' ? 100 : hi ? 44 : 16), y = (v: number) => P.at(v)[1], holes = [screen446, cabWin446(-1), cabWin446(1)];
  const vs = [...lin(P.vy(1.13), P.vy(3.3), q === 'high' ? 26 : hi ? 14 : 8), ...lin(P.vy(3.3), P.len, q === 'high' ? 30 : hi ? 16 : 9), ...[1.6, 1.67, 1.34, 1.52, 2.14, 2.23, 3.12, 3.36].map(Y => P.vy(Y))].sort((m, n) => m - n);
  b.nose.patch(S, us, vs, { holes, out: -1, style: st(0xffffff, .28, 0, E.paint), uvf: (u, v) => [(u + U) / (2 * U), (v - P.vy(1.13)) / (P.len - P.vy(1.13))] }); void y;
  b.gear.hdiv = q === 'high' ? 14 : hi ? 8 : 4;
  // glazing and seals
  b.gear.ring(S, screen446, { in: -.02, off: .005 }, { in: .025, off: .005 }, C.rubber, -1, 4, 2); b.gear.ring(S, screen446, { in: .025, off: .005 }, { in: .025, off: -.07 }, C.rubber, -1, 4, 2);
  b.glass.patch(S, lin(screen446.u0, screen446.u1, 14), lin(screen446.v0, screen446.v1, 3), { out: -1, off: -.01, style: WSC });
  for (const s of [-1, 1]) { const h = cabWin446(s); b.gear.ring(S, h, { in: -.02, off: .006 }, { in: .02, off: .006 }, C.alu, -1, 3, 2); b.gear.ring(S, h, { in: .02, off: .006 }, { in: .02, off: -.07 }, C.rubber, -1, 3, 2); b.glass.patch(S, lin(h.u0, h.u1, 4), lin(h.v0, h.v1, 3), { out: -1, off: -.01, style: tint(WSC, 0x10161a) }); }
  // grey bumper band and skirt below, standing proud of the white panel
  const vy = (Y: number) => P.vy(Y), CH = .56; // coupler opening half width
  const op: Hole = { u0: -CH, u1: CH, v0: vy(.66), v1: vy(1.19), r: .12 };
  b.gear.patch(S, us, [vy(.72), vy(.95), vy(1.13)], { holes: [{ ...op, v0: vy(.72) - .001, v1: vy(1.13) + .001, r: 0 }], out: -1, off: .05, style: st(0x4c4f52, .7, 0, E.under) });
  b.gear.patch(S, us, [vy(1.13), vy(1.131)], { out: -1, off: .05, style: GREY });
  { const top = lin(-U, U, hi ? 40 : 12), v = vy(1.13); for (let i = 0; i + 1 < top.length; i++) { if (Math.abs((top[i] + top[i + 1]) / 2) < CH) continue; const f = (u: number, o: number) => { const p0 = S(u, v), d = .05; const e = u > 0 ? -1e-3 : 1e-3, t0 = S(u + e, v), t = e > 0 ? t0 : [2 * p0[0] - t0[0], 0, 2 * p0[2] - t0[2]], tx = t[0] - p0[0], tz = t[2] - p0[2], l = Math.hypot(tx, tz) || 1; return [p0[0] + (tz / l) * d * o * 1, p0[1], p0[2] - (tx / l) * d * o] as [number, number, number]; }; b.gear.quad(f(top[i + 1], 1), f(top[i], 1), f(top[i], 0), f(top[i + 1], 0), GREY, undefined, [0, 1, 0]); } }
  b.gear.patch(S, us, [vy(.3), vy(.5), vy(.72)], { holes: [], out: -1, off: .0, style: u => Math.abs(u) < CH ? C.dark : st(0x45484b, .75, 0, E.under) });
  b.gear.patch(S, [-CH, CH], [vy(.72), vy(1.13)], { out: -1, off: -.32, style: C.dark });
  for (const s of [-1, 1]) { const p0 = S(s * CH, vy(1)), z0 = p0[2]; b.gear.box(s * CH - .02, .7, z0 - .05, s * CH + .02, 1.17, z0 + .34, GREY); }
  b.gear.box(-CH, 1.13, FRONT - .04, CH, 1.17, FRONT + .34, GREY); b.gear.box(-CH, .68, FRONT - .03, CH, .72, FRONT + .34, GREY);
  // ribbed anti-climber pads
  for (const s of [-1, 1]) { const u = s * 1.12; b.gear.patch(S, lin(u - .24, u + .24, 6), [vy(.76), vy(1.16)], { out: -1, off: .12, style: st(0x5b5e61, .65, 0, E.under) }); for (let i = 0; i < 5; i++) { const v = vy(.8 + i * .08); b.gear.patch(S, lin(u - .24, u + .24, 6), [v, v + .035], { out: -1, off: .14, style: st(0x3b3d40, .7) }); } b.gear.ring(S, { u0: u - .24, u1: u + .24, v0: vy(.76), v1: vy(1.16), r: .03 }, { in: 0, off: .12 }, { in: 0, off: .04 }, GREY, 1, 2, 2); }
  coupler(b.gear, FRONT + .1, .96, q); // Scharfenberg head
  // lower lamp clusters: headlamp outboard, tail lamp inboard, behind clear covers
  const lamp = (u: number, y0: number, y1: number, w: number, f: (cu: number, cv: number) => void) => { const h: Hole = { u0: u - w / 2, u1: u + w / 2, v0: vy(y0), v1: vy(y1), r: .035 }; b.gear.patch(S, lin(h.u0, h.u1, hi ? 14 : 5), lin(h.v0, h.v1, 3), { out: -1, off: .006, style: st(0x16181b, .3) }); b.gear.ring(S, h, { in: -.015, off: .012 }, { in: .012, off: .012 }, st(0x2c2e31, .5), -1, 4, 3); if (hi) b.glass.patch(S, lin(h.u0, h.u1, 10), lin(h.v0, h.v1, 2), { out: -1, off: .046, style: st(0xffffff, .03, 0, 0, .1) }); f((h.v0 + h.v1) / 2, h.v1 - h.v0); };
  const disc = (u: number, v: number, r: number, s: Style, off = .024) => { const p = S(u, v), q0 = S(u + .02, v), an = Math.atan2(q0[2] - p[2], q0[0] - p[0]); b.gear.at(p[0], p[1], p[2], () => { b.gear.geo(new THREE.CylinderGeometry(r, r, .012, hi ? 20 : 8), s, 0, 0, -off, Math.PI / 2); b.gear.geo(new THREE.TorusGeometry(r, .008, hi ? 5 : 3, hi ? 20 : 8), C.alu, 0, 0, -off - .004); }, 0, -an, 0); };
  for (const s of [-1, 1]) {
    lamp(s * 1.12, 1.2, 1.4, .52, v => { disc(s * 1.24, v, .075, st(0xfff4dc, .15, .1, E.head)); disc(s * 1.03, v, .065, st(0xc41712, .2, 0, E.tail)); });
    lamp(s * 1.24, 3.32, 3.5, .3, v => { disc(s * 1.24, v, .055, st(0xf2efe6, .2, .2, E.head, .35)); });
    disc(s * .11, vy(3.545), .072, st(0xfff4dc, .15, .1, E.head));
  }
  b.gear.patch(S, lin(-.26, .26, 4), [vy(3.45), vy(3.64)], { out: -1, off: .003, style: st(0x23262a, .35) });
  // destination box
  b.gear.patch(S, lin(-.6, .6, 6), [vy(3.2), vy(3.41)], { out: -1, off: .004, style: C.blackGloss }); decal(b.decal, S, -1, 0, vy(3.305), 1.1, .17, a.dest, true, st(0xffffff, .5, 0, E.sign), .008);
  // logos and numbers
  decal(b.decal, S, -1, 0, vy(1.94), .78, .3, a.renfe, true); decal(b.decal, S, -1, 0, vy(1.62), .27, .27, a.c, true); decal(b.decal, S, -1, .84, vy(3.29), .36, .14, a.num, true, st(0xffffff, .4), .006);
  for (const s of [-1, 1]) { decal(b.decal, S, -1, s * (U - .46), vy(1.92), .42, .16, a.renfe, true); decal(b.decal, S, -1, s * (U - .62), vy(1.42), .17, .17, a.cw, true); decal(b.decal, S, -1, s * (U - .4), vy(3.24), .3, .12, a.num, true); sideDecal(b.decal, P, s, ZB + .2, 2.68, .42, .78, s > 0 ? a.triR : a.tri); }
  b.gear.hdiv = 1;
  // mirrors, handrails, cab steps
  for (const s of [-1, 1]) { const p = S(s * (U - .95), vy(2.66)); b.gear.rbox(p[0] + s * .13, 2.64, p[2] + .02, .1, .42, .17, .04, st(0x1b1d20, .4), 2, 0, 0, 0); b.gear.rod([p[0], 2.8, p[2] + .04], [p[0] + s * .12, 2.8, p[2] + .02], .015, C.darkSteel); b.gear.rod([p[0], 2.5, p[2] + .04], [p[0] + s * .12, 2.5, p[2] + .02], .015, C.darkSteel); }
  // horns and radio aerial on the roof front
  if (hi) for (const s of [-1, 1]) { b.gear.cyl(s * .18, 3.92, ZB + .3, .035, .3, 'z', C.steel, 10, .06); } b.gear.prismX([[ZB + .9, 3.84], [ZB + 1.1, 3.84], [ZB + 1.08, 4.03], [ZB + .98, 4.06]], -.02, .02, C.dark);
  // dark curtain wall so the cab does not look hollow when the detailed cab is hidden
  endWall(b.saloon, P.outline(16, .07).map(([x, Y]) => [x, Math.max(Y, FL)] as [number, number]), { w: .62, y0: FL, y1: FL + 1.95, x: .1 }, BULK, .05, st(0xb9b7ab, .6, 0, E.cab), C.interior);
  b.saloon.box(-.21, FL, BULK - .01, .41, FL + 1.95, BULK + .012, st(0x8d9298, .5, 0, E.saloon));
}
export function coupler(k: Build, z: number, y: number, q: Quality) {
  k.cyl(0, y, z + .22, .09, .5, 'z', C.darkSteel, 10); k.rbox(0, y, z - .12, .42, .3, .2, .05, st(0x77797c, .45, .6), 2); k.cyl(-.09, y, z - .26, .085, .12, 'z', C.steel, 14, .02); k.cyl(.1, y, z - .225, .09, .02, 'z', C.dark, 14);
  if (q === 'low') return; k.rbox(0, y - .23, z - .1, .36, .15, .22, .03, st(0x3a3c40, .6, .2), 2); for (let i = 0; i < 6; i++) k.cyl(-.12 + (i % 3) * .12, y - .2 - Math.floor(i / 3) * .06, z - .215, .018, .02, 'z', C.copper, 6);
  k.cyl(0, y + .2, z - .12, .03, .1, 'y', C.steel, 8); k.tube([[.19, y - .02, z], [.3, y - .22, z - .05], [.36, y - .12, z + .2]], .02, C.rubber, 6, 10); k.tube([[-.19, y - .02, z], [-.3, y - .22, z - .05], [-.36, y - .12, z + .2]], .02, C.rubber, 6, 10); k.rod([.12, y - .28, z - .15], [.02, y - .4, z - .3], .014, st(0xc03a2a, .5), 6);
}

interface Art { renfe: [number, number, number, number]; c: [number, number, number, number]; num: [number, number, number, number]; dest: [number, number, number, number]; map: [number, number, number, number]; cw: [number, number, number, number]; tri: [number, number, number, number]; triR: [number, number, number, number]; uic: [number, number, number, number][]; pmr: [number, number, number, number]; door: [number, number, number, number] }

export const s446: TrainDef = {
  id: 's446', name: 'Renfe serie 446',
  perf: { massKg: 166000, powerW: 2400000, maxSpeedKmh: 100, accel: 1.0, serviceBrake: 1.0, emergencyBrake: 1.2, jerk: .8 },
  build(q: Quality): TrainModel {
    const u = makeUniforms(), SC = q === 'high' ? 1 : .5, paint = new Paint(2048 * SC, 1024 * SC), at = new Atlas(paint, SC), hi = q !== 'low'; let dr!: readonly [number, number, number, number];
    const art = { renfe: at.add(640, 248, (g, w, h) => renfeLogo(g, w / 2 - 16, h / 2 - 4, 168, '#6c2a63')), c: at.add(256, 256, g => cercanias(g, 128, 128, 122)), num: at.add(512, 200, (g, w, h) => text(g, UNIT + 'M', w / 2, h / 2, 184, '#fff', { w: 700, max: 500 })), cw: at.add(128, 128, g => cercanias(g, 64, 64, 60, '#ffffff', '#d42a22')), tri: at.add(210, 390, (g, w, h) => { g.fillStyle = '#34383c'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(0, h); g.fill(); }), triR: at.add(210, 390, (g, w, h) => { g.fillStyle = '#34383c'; g.beginPath(); g.moveTo(w, 0); g.lineTo(0, 0); g.lineTo(w, h); g.fill(); }), uic: ['9-446-' + UNIT + '-1', '7-446-' + UNIT + '-3', '9-446-' + UNIT + '-9'].map(t => at.add(300, 40, (g, w, h) => text(g, t, w / 2, h / 2, 34, '#3d3f42', { w: 600 }))), pmr: at.add(110, 110, wheelchair), door: at.add(110, 110, doorSign) } as unknown as Art;
    dr = at.rect(720, 112); art.dest = paint.uv(...dr); const mr = at.rect(900, 120); art.map = paint.uv(...mr);
    const np = new Paint(q === 'high' ? 2048 : 1024, q === 'high' ? 1024 : 512), mats = carMats(u, paint.tex, q, np.tex), cars: CarModel[] = []; paintNose(np);

    const body = (b: CarBuf, z0: number, z1: number, li0: number, li1: number, doors: number[], cabEnd: boolean) => {
      const pt = sidePaint(cabEnd), wins: Win[] = [], e = [li0, ...doors.flatMap(d => [d - .65, d + .65]), li1];
      for (let i = 0; i < e.length; i += 2) { const a = e[i] + .28, c = e[i + 1] - .28, n = Math.max(1, Math.round((c - a) / 1.6)), w = (c - a) / n; if (c - a < .7) continue; pt.bands.push([a - .05, c + .05]); for (let j = 0; j < n; j++) wins.push({ z0: a + j * w + .035, z1: a + (j + 1) * w - .035, y0: W0, y1: W1, r: .07 }); }
      buildSides(b, { prof: P, z0, z1, y0: .56, wins, doors: doors.map(door), paint: pt.f, lines: { z: [...pt.bands.flat(), ...(cabEnd ? [BULK + .3] : [])], y: [.74, 1.34, 1.52, 1.6, 1.67, W0 - .06, W1 + .06, 3.27, 3.36] }, lining: { floor: FL, top: 3.08, t: .07, z0: li0, z1: li1, style: y => y < 1.7 ? C.interiorGrey : C.interior }, glass: GLASS }, q);
      b.shell.patch((x, _v) => [x, .56, _v], [-1.38, 1.38], [z0, z1], { out: 1, style: C.dark });
      interior(b, li0, li1, doors, q, art.map);
      const seams = pt.bands; if (hi) for (const s of [-1, 1] as const) for (const [m] of seams) b.gear.patch(sideSurf(P, s), [m - .2, m - .194], lin(P.vy(.75), P.vy(3.26), 4), { out: s > 0 ? -1 : 1, off: .002, style: st(0x9a9c9e, .6) });
      if (q === 'high') for (const s of [-1, 1] as const) doorDetail(b, P, s, z0, z1, doors);
      for (const s of [-1, 1]) for (const d of doors) { sideDecal(b.decal, P, s, d - .82, 1.92, .13, .13, art.door); }
    };
    const inter = (b: CarBuf, z: number, out: number) => { // gangway end
      endWall(b.gear, P.outline(20).map(([x, y]) => [x, Math.max(y, .56)] as [number, number]), { w: .96, y0: FL, y1: FL + 1.95 }, z, .02, out < 0 ? st(0x6f7478, .6, 0, E.under) : null, out > 0 ? st(0x6f7478, .6, 0, E.under) : null);
      endWall(b.saloon, P.outline(12, .07).map(([x, y]) => [x, Math.max(y, FL)] as [number, number]), { w: .9, y0: FL, y1: FL + 1.95 }, z - out * .07, .06, C.interior, C.interior);
      const a = z, c = z + out * (L / 2 - HB); bellows(b, 1.0, FL, FL + 2.0, Math.min(a, c), Math.max(a, c), 4, FL); b.gear.cyl(0, .92, z + out * .16, .08, .36, 'z', C.darkSteel, 8);
      if (hi) for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) b.gear.tube([[s * (.75 + i * .09), 1.35, z], [s * (.72 + i * .09), .95, z + out * .2], [s * (.75 + i * .09), .9, z + out * .33]], .022, C.rubber, 5, 8); b.gear.cyl(s * 1.2, 1.6, z + out * .06, .05, .06, 'z', C.darkSteel, 8); }
    };
    const motor = (b: CarBuf, uic: number, up: boolean) => {
      const D = [-6.6, .35, 7.3]; body(b, ZB, HB, BULK + .03, HB - .1, D, true); buildNose(b, art, q); inter(b, HB, 1);
      roofGear(b, P, [[-9.5, -5.6], [-5.55, -1.6]], q, false, true); b.gear.rbox(0, 3.95, 1.6, 1.5, .34, 2.2, .08, C.roofGear, 2); pantograph(b.gear, 9.6, 3.86, 1, q, !up); b.gear.cbox(.6, 3.9, 6.4, .3, .16, .6, C.box); if (hi) { b.gear.rod([.45, 4.08, 3], [.45, 4.08, 9], .02, C.copper, 6); for (let z = 3.4; z < 9; z += 1.4) b.gear.cyl(.45, 3.95, z, .05, .22, 'y', C.insul, 8); }
      underframe(b, -5.8, 5.9, 2.72, .32, 1.02, q, 3 + uic);
      for (const s of [-1, 1] as const) { sideDecal(b.decal, P, s, BULK + .75, 3.05, .42, .16, art.renfe); sideDecal(b.decal, P, s, 4, .98, .8, .107, art.uic[uic]); // ventilation grille
        b.gear.patch(sideSurf(P, s), [-4.9, -2.6], [P.vy(.84), P.vy(1.24)], { out: s > 0 ? -1 : 1, off: .003, style: st(0x686c6f, .6, .1, E.under) }); if (hi) for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) b.gear.patch(sideSurf(P, s), [-4.85 + j * .76, -4.15 + j * .76], [P.vy(.86 + i * .042), P.vy(.882 + i * .042)], { out: s > 0 ? -1 : 1, off: .008, style: C.dark }); }
    };
    const M1 = new CarBuf(), R = new CarBuf(), M2s = new CarBuf(); motor(M1, 0, true); motor(M2s, 2, false); const M2 = new CarBuf().addTurned(M2s);
    { const D = [-7.3, 0, 7.3]; body(R, -HB, HB, -HB + .1, HB - .1, D, false); inter(R, HB, 1); inter(R, -HB, -1); for (const z of [-6, 6]) { R.gear.rbox(0, 3.97, z, 1.7, .36, 3, .1, C.roofGear, 2); for (const e of [-.7, .7]) R.gear.cyl(0, 4.155, z + e, .4, .03, 'y', C.frame, 16); } underframe(R, -6.6, 6.6, 2.72, .32, 1.02, q, 11); for (const s of [-1, 1]) { sideDecal(R.decal, P, s, 3.6, .98, .8, .107, art.uic[1]); sideDecal(R.decal, P, s, .82, 2.2, .2, .2, art.pmr); sideDecal(R.decal, P, s, -3.6, 3.12, .5, .19, art.renfe); } }
    const bm = buildBogie({ base: 2.5, r: .445, motor: true, frameX: 1.08, q }).geometry(), bt = buildBogie({ base: 2.5, r: .445, motor: false, frameX: 1.08, q }).geometry();
    [[M1, -8.75, 8.75, bm], [R, -8.75, 8.75, bt], [M2, -8.75, 8.75, bm]].forEach((e, i) => {
      const [b, a, c, g] = e as [CarBuf, number, number, THREE.BufferGeometry], group = carMeshes(b, mats, `446-${i + 1}`), bogies = [bogieMesh(g, mats, a), bogieMesh(g, mats, c)]; bogies.forEach(x => group.add(x.group)); cars.push({ group, length: L, pivots: [a, c], bogies });
    });
    const cab = cab446(u, q), panto = pantographArm(cars[0].group, mats, 9.6, 3.86, 1, q); cars[0].group.add(cab.group);
    return finish({ u, cars, cab, panto, mats, textures: [paint.tex, np.tex], eye: new THREE.Vector3(-.42, 2.62, FRONT + 1.72), pax: { car: 1, pos: new THREE.Vector3(.12, FL + 1.55, 10.6) }, wheelR: .445,
      dest: (line, t) => { at.paint(...dr, (g, w, h) => { g.fillStyle = '#0a0b0c'; g.fillRect(0, 0, w, h); ledText(g, `${line}  ${t}`.toUpperCase(), w, h, '#ffb02a'); }); at.paint(...mr, (g, w, h) => lineMap(g, w, h, line, t)); paint.tex.needsUpdate = true; } });
  },
};
/** Text drawn as a dot matrix. */
export function ledText(g: CanvasRenderingContext2D, s: string, w: number, h: number, c: string, x0 = 0) {
  text(g, s, x0 + (w - x0) / 2, h * .53, h * .74, c, { w: 700, max: (w - x0) * .94, f: '"Arial Narrow", Arial, sans-serif' }); g.fillStyle = 'rgba(0,0,0,.55)'; const d = h / 18; for (let y = 0; y < h; y += d) g.fillRect(x0, y, w, d * .28); for (let x = x0; x < w; x += d) g.fillRect(x, 0, d * .28, h);
}
export function wheelchair(g: CanvasRenderingContext2D, w: number) {
  g.fillStyle = '#1b5fb4'; g.beginPath(); g.roundRect(2, 2, w - 4, w - 4, 10); g.fill(); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = w * .06; g.scale(w / 100, w / 100); g.beginPath(); g.arc(44, 20, 8, 0, 7); g.fill();
  g.lineWidth = 7; g.beginPath(); g.moveTo(44, 32); g.lineTo(46, 56); g.lineTo(66, 56); g.lineTo(76, 78); g.stroke(); g.beginPath(); g.arc(48, 64, 20, 3.6, 7.2, true); g.stroke();
}
export function doorSign(g: CanvasRenderingContext2D, w: number) {
  g.fillStyle = '#c8241c'; g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 2, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 14, 0, 7); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 6; g.beginPath(); g.moveTo(34, 62); g.lineTo(60, 48); g.moveTo(66, 26); g.lineTo(66, 86); g.stroke(); g.strokeStyle = '#c8241c'; g.lineWidth = 9; g.beginPath(); g.moveTo(22, 22); g.lineTo(w - 22, w - 22); g.stroke();
}
