// Components shared by the two trains: body sides with openings, doors, bogies, seats, gangways, roof gear.
import * as THREE from 'three';
import type { Quality } from '../../types';
import { Build, E, lin, st, surfPN, uber, type Hole, type Prof, type Style, type Surf, type Uni } from './kit';

type V2 = [number, number];
export const C = {
  rubber: st(0x101113, .75), blackGloss: st(0x07080a, .12), steel: st(0xb9bcc0, .28, .95), darkSteel: st(0x4b4d50, .5, .7),
  frame: st(0x34363a, .75, .2, E.under), wheel: st(0x5d5a57, .5, .75, E.under), tread: st(0xc9ccd0, .22, 1), box: st(0x4a4d52, .7, .15, E.under),
  axle: st(0x6a6864, .55, .6, E.under), spring: st(0x26282b, .6, .2, E.under), roofGear: st(0x8c9094, .7, .1, E.under), copper: st(0x8a5a3c, .5, .6),
  insul: st(0x6b2f22, .35), alu: st(0xc9ccce, .35, .85), interior: st(0xe4e5e2, .55, 0, E.saloon), interiorGrey: st(0xa9adb0, .6, 0, E.saloon),
  floor: st(0x55595f, .9, 0, E.saloon), poleY: st(0xf0b414, .35, .1, E.saloon), poleR: st(0xc9252b, .35, .1, E.saloon), poleS: st(0xc8cbce, .25, .8, E.saloon),
  strip: st(0xffffff, .4, 0, E.strip), dark: st(0x1a1c1f, .8), darkIn: st(0x2a2d31, .7, 0, E.saloon), hazard: st(0xe8b500, .6, 0, E.saloon),
};

/** One buffer per draw call of a car. */
export class CarBuf {
  shell = new Build(); gear = new Build(); saloon = new Build(); glass = new Build(); decal = new Build();
  addTurned(b: CarBuf) { for (const k of ['shell', 'gear', 'saloon', 'glass', 'decal'] as const) this[k].addTurned(b[k]); return this; }
}
export interface Mats { body: THREE.Material; plain: THREE.Material; glass: THREE.Material; decal: THREE.Material }
export function carMats(u: Uni, atlas: THREE.Texture, q: Quality): Mats {
  return {
    body: uber(u, { moves: true }), plain: uber(u, { bump: q === 'high' }), glass: uber(u, { glass: true, moves: true, envMapIntensity: 1.25 }),
    decal: uber(u, { moves: true, map: atlas, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  };
}
export function carMeshes(b: CarBuf, m: Mats, name: string): THREE.Group {
  const g = new THREE.Group(); g.name = name;
  const add = (k: Build, mat: THREE.Material, n: string, order = 0, shadow = false) => {
    if (!k.idx.length) return; const geo = k.geometry(), hasD = !!geo.getAttribute('aD');
    if (!hasD && mat !== m.plain) geo.setAttribute('aD', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 4), 4));
    const e = new THREE.Mesh(geo, mat); e.name = `${name}-${n}`; e.renderOrder = order; e.castShadow = shadow; e.receiveShadow = n === 'shell' || n === 'gear'; g.add(e);
  };
  add(b.shell, m.body, 'shell', 0, true); add(b.gear, m.body, 'gear'); add(b.saloon, m.plain, 'saloon'); add(b.decal, m.decal, 'decal', 1); add(b.glass, m.glass, 'glass', 3);
  return g;
}

export interface Win { z0: number; z1: number; y0: number; y1: number; r?: number }
export interface DoorSpec { z: number; w: number; y0: number; y1: number; win: { inset: number; y0: number; y1: number; r: number } }
export interface SideSpec {
  prof: Prof; z0: number; z1: number; y0: number; wins: Win[]; doors: DoorSpec[];
  paint: (z: number, y: number, door: boolean) => Style; lines: { z: number[]; y: number[] };
  /** Lining: floor height, height where the side lining ends, thickness. null for no interior. */
  lining: { floor: number; top: number; t: number; z0: number; z1: number; style: (y: number) => Style } | null;
  glass: Style; sides?: (-1 | 1)[];
}
export const sideSurf = (p: Prof, s: number): Surf => (z, v) => { const [x, y] = p.at(v); return [s * x, y, z]; };

/** Body sides and roof with real window and door openings, seals, glazing, lining and sliding door leaves. */
export function buildSides(b: CarBuf, sp: SideSpec, q: Quality) {
  const p = sp.prof, hi = q !== 'low', wins: Hole[] = sp.wins.map(w => ({ u0: w.z0, u1: w.z1, v0: p.vy(w.y0), v1: p.vy(w.y1), r: w.r ?? .1 }));
  const drs: Hole[] = sp.doors.map(d => ({ u0: d.z - d.w / 2, u1: d.z + d.w / 2, v0: p.vy(d.y0), v1: p.vy(d.y1), r: .06 }));
  const vb = p.vy(sp.y0), cut = p.vy(3.0), vs = [...lin(vb, cut, q === 'high' ? 14 : hi ? 9 : 5), ...lin(cut, p.len, q === 'high' ? 22 : hi ? 12 : 7), ...sp.lines.y.map(y => p.vy(y))].filter(v => v >= vb);
  const us = [sp.z0, sp.z1, ...sp.lines.z];
  for (const s of [-1, 1] as const) {
    const S = sideSurf(p, s), out = s > 0 ? -1 : 1;
    b.shell.patch(S, us, vs, { holes: [...wins, ...drs], out, style: (z, v) => sp.paint(z, p.at(v)[1], false) });
    for (const h of wins) {
      b.gear.ring(S, h, { in: -.012, off: .004 }, { in: .02, off: .004 }, C.rubber, out, hi ? 3 : 1, 2);
      if (hi) b.gear.ring(S, h, { in: .02, off: .004 }, { in: .02, off: -.02 }, C.rubber, out, 3, 2);
      b.glass.patch(S, [h.u0, h.u1], lin(h.v0, h.v1, 3), { out, off: -.008, style: sp.glass });
      if (sp.lining) b.saloon.ring(S, h, { in: .02, off: -.02 }, { in: 0, off: -sp.lining.t }, C.interiorGrey, out, hi ? 3 : 1, 2);
    }
    sp.doors.forEach((d, i) => {
      const h = drs[i]; b.gear.ring(S, h, { in: -.02, off: .003 }, { in: .004, off: .003 }, C.rubber, out, 2, 3);
      if (sp.lining) b.gear.ring(S, h, { in: .002, off: .002 }, { in: .002, off: -sp.lining.t }, C.darkIn, out, 1, 3);
      // sill step
      const [x, y] = p.at(h.v0); b.gear.cbox(s * (x + .02), y - .03, d.z, .16, .05, d.w + .1, C.alu); b.gear.cbox(s * (x + .101), y - .03, d.z, .004, .03, d.w + .1, C.hazard);
      for (const e of [-1, 1] as const) leaf(b, S, out, s, d, h, e, sp, hi);
    });
    if (sp.lining) {
      const L = sp.lining, ls = [...lin(p.vy(L.floor), p.vy(L.top), 6)];
      const T: Surf = (z, v) => { const [q0] = surfPN(S, z, v, out, -L.t); return q0; };
      b.saloon.patch(T, [L.z0, L.z1], ls, { holes: [...wins, ...drs].filter(h => h.u0 > L.z0 - .01 && h.u1 < L.z1 + .01).map(h => ({ ...h, v0: Math.max(h.v0, ls[0]) })), out, flip: true, style: (_z, v) => L.style(p.at(v)[1]) });
    }
  }
}
function leaf(b: CarBuf, S: Surf, out: 1 | -1, s: number, d: DoorSpec, h: Hole, e: -1 | 1, sp: SideSpec, hi: boolean) {
  const p = sp.prof, u0 = e < 0 ? h.u0 + .012 : d.z + .004, u1 = e < 0 ? d.z - .004 : h.u1 - .012, v0 = h.v0 + .012, v1 = h.v1 - .012;
  const w: Hole = { u0: u0 + d.win.inset, u1: u1 - d.win.inset, v0: p.vy(d.win.y0), v1: p.vy(d.win.y1), r: d.win.r }, full: Hole = { u0, u1, v0, v1, r: .02 };
  const mv: [number, number, number, number] = [s, e * d.w * .49, s > 0 ? 1 : 0, 1];
  b.shell.move = b.gear.move = b.glass.move = mv;
  const vs = [v0, v1, ...lin(v0, v1, 4), ...sp.lines.y.map(y => p.vy(y))].filter(v => v >= v0 && v <= v1);
  b.shell.patch(S, [u0, u1], vs, { holes: [w], out, off: .001, style: (_z, v) => sp.paint(d.z, p.at(v)[1], true) });
  b.gear.patch(S, [u0, u1], lin(v0, v1, 3), { holes: [w], out, off: -.045, flip: true, style: st(0xcfd1d0, .5, 0, E.saloon) });
  b.gear.ring(S, full, { in: 0, off: .001 }, { in: 0, off: -.045 }, C.rubber, out === 1 ? -1 : 1, 1, 2);
  b.gear.ring(S, w, { in: -.01, off: .005 }, { in: .02, off: .005 }, C.rubber, out, hi ? 3 : 1, 2);
  b.gear.ring(S, w, { in: .02, off: .005 }, { in: .02, off: -.05 }, C.rubber, out, hi ? 3 : 1, 2);
  b.glass.patch(S, [w.u0, w.u1], lin(w.v0, w.v1, 3), { out, off: -.006, style: sp.glass });
  // rubber finger guard on the closing edge
  const ue = e < 0 ? u1 : u0; b.gear.patch(S, [ue - .025, ue + (e < 0 ? .004 : .025)], [v0, (v0 + v1) / 2, v1], { out, off: .006, style: C.rubber });
  b.shell.move = b.gear.move = b.glass.move = [0, 0, 0, 0];
}

/** Flat transverse wall with a rectangular opening, drawn on both faces. */
export function endWall(k: Build, outline: V2[], hole: { w: number; y0: number; y1: number; x?: number } | null, z: number, t: number, front: Style | null, back: Style | null) {
  const sh = new THREE.Shape(outline.map(p => new THREE.Vector2(...p)));
  if (hole) { const x = hole.x ?? 0, w = hole.w / 2; sh.holes.push(new THREE.Path([[x - w, hole.y0], [x - w, hole.y1], [x + w, hole.y1], [x + w, hole.y0]].map(p => new THREE.Vector2(...p as V2)))); }
  if (back) k.geo(new THREE.ShapeGeometry(sh, 1), back, 0, 0, z + t / 2);
  if (front) { const g = new THREE.ShapeGeometry(sh, 1), a = g.index!.array as Uint16Array; for (let i = 0; i < a.length; i += 3) { const t0 = a[i]; a[i] = a[i + 1]; a[i + 1] = t0; } const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setZ(i, -1); k.geo(g, front, 0, 0, z - t / 2); }
  if (hole) {
    const x = hole.x ?? 0, w = hole.w / 2, c = back ?? front!, a = z - t / 2, d = z + t / 2;
    k.quad([x - w, hole.y0, a], [x - w, hole.y1, a], [x - w, hole.y1, d], [x - w, hole.y0, d], c, undefined, [1, 0, 0]);
    k.quad([x + w, hole.y0, d], [x + w, hole.y1, d], [x + w, hole.y1, a], [x + w, hole.y0, a], c, undefined, [-1, 0, 0]);
    k.quad([x - w, hole.y1, a], [x + w, hole.y1, a], [x + w, hole.y1, d], [x - w, hole.y1, d], c, undefined, [0, -1, 0]);
  }
}

/** Corrugated gangway between z0 and z1. Outer face black rubber, inner face light. */
export function bellows(b: CarBuf, w: number, y0: number, y1: number, z0: number, z1: number, folds: number, floorY: number, inner = st(0x8f9396, .8, 0, E.saloon), outer = C.rubber) {
  const loop = (g: number): V2[] => { const a = w / 2 + g, r = .18 + g, t = y1 + g, o: V2[] = [[a, y0 - g * .5]]; for (let i = 0; i <= 4; i++) { const c = i / 4 * Math.PI / 2; o.push([a - r + Math.cos(c) * r, t - r + Math.sin(c) * r]); } return [...o, ...o.map(([x, y]) => [-x, y] as V2).reverse()]; };
  const n = folds * 2; let P = loop(.03), zp = z0;
  for (let i = 1; i <= n; i++) {
    const Q = loop(i % 2 ? .085 : .03), z = z0 + (z1 - z0) * i / n;
    for (let j = 0; j + 1 < P.length; j++) {
      const a: [number, number, number] = [...P[j], zp], c: [number, number, number] = [...P[j + 1], zp], d: [number, number, number] = [...Q[j + 1], z], e: [number, number, number] = [...Q[j], z];
      b.gear.quad(a, c, d, e, outer); const k = (p: [number, number, number]): [number, number, number] => [p[0] * .955, y0 + (p[1] - y0) * .975, p[2]]; b.saloon.quad(k(e), k(d), k(c), k(a), inner);
    }
    b.gear.quad([Q[Q.length - 1][0], y0 - .03, z], [Q[Q.length - 1][0], y0 - .03, zp], [Q[0][0], y0 - .03, zp], [Q[0][0], y0 - .03, z], outer);
    P = Q; zp = z;
  }
  b.saloon.box(-w / 2, floorY - .05, z0, w / 2, floorY, z1, C.floor);
  b.saloon.box(-w / 2, floorY + .001, z0 + .02, w / 2, floorY + .006, z0 + .1, st(0xb7b9ba, .35, .7, E.saloon));
}

export interface BogieOpt { base: number; r: number; motor: boolean; jacobs?: boolean; frameX: number; q: Quality; color?: Style }
/** Bogie about its own centre, rail top at y = 0. Real Iberian gauge (1668 mm). */
export function buildBogie(o: BogieOpt): Build {
  const b = new Build(), { r, base, frameX: fx } = o, hi = o.q !== 'low', seg = o.q === 'high' ? 36 : hi ? 20 : 12, fr = o.color ?? C.frame, gx = .87;
  for (const e of [-1, 1]) {
    const z = e * base / 2; b.move = [r, z, 0, 2];
    b.cyl(0, r, z, .085, 2 * fx - .1, 'x', C.axle, hi ? 10 : 6);
    for (const s of [-1, 1]) {
      // lathed wheel: hub, web, rim, tread and flange (profile in radius / axial offset, inside positive)
      const pr: V2[] = hi ? [[.0, -.1], [.12, -.1], [.13, -.035], [r - .11, -.02], [r - .07, -.07], [r - .005, -.07], [r, .03], [r + .004, .045], [r + .03, .055], [r + .03, .075], [r - .06, .08], [r - .1, .03], [.14, .02], [.13, .09]] : [[0, -.07], [r, -.07], [r, .05], [r + .03, .06], [r + .03, .08], [.1, .08]];
      const g = new THREE.LatheGeometry(pr.map(p => new THREE.Vector2(...p)), seg); b.geo(g, C.wheel, s * gx, r, z, 0, 0, s > 0 ? Math.PI / 2 : -Math.PI / 2);
      b.geo(new THREE.CylinderGeometry(r + .001, r + .001, .07, seg, 1, true), C.tread, s * (gx + .015), r, z, 0, 0, Math.PI / 2);
      if (hi) for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; b.cyl(s * (gx + .045), r + Math.cos(a) * .2, z + Math.sin(a) * .2, .022, .03, 'x', C.darkSteel, 5); }
      if (hi && !o.motor) for (const x of [.28, .5]) { b.cyl(s * x, r, z, .3, .06, 'x', C.darkSteel, 18); }
    }
    if (hi) { b.cyl(0, r, z + e * 0, .105, .25, 'x', C.axle, 10); }
    b.move = [0, 0, 0, 0];
    for (const s of [-1, 1]) {
      const x = s * fx;
      b.rbox(x, r, z, .22, .3, .34, .05, fr, hi ? 2 : 1); b.cyl(x + s * .13, r, z, .12, .06, 'x', C.box, 12);
      if (hi) {
        for (let i = 0; i < 4; i++) { const a = (i + .5) / 4 * Math.PI * 2; b.cyl(x + s * .165, r + Math.cos(a) * .08, z + Math.sin(a) * .08, .015, .02, 'x', C.steel, 6); }
        for (const d of [-1, 1]) { const sz = z + d * .27; for (let i = 0; i < 4; i++) b.cyl(x, r - .02 + i * .055, sz, .095 - (i % 2) * .018, .055, 'y', C.spring, 9); b.cbox(x, r - .075, sz, .24, .05, .22, fr); }
        b.rod([x + s * .1, r + .02, z + e * .28], [x + s * .1, r + .42, z + e * .34], .035, C.darkSteel, 7); // axle damper
      }
    }
    if (o.motor && hi) { b.cyl(0, r + .03, z - e * .52, .27, .95, 'x', C.box, 14); b.rbox(.45, r, z - e * .22, .24, .42, .75, .1, C.frame, 2); }
  }
  // side frames (swan-neck), transoms
  const h = base / 2, y = r + .2;
  for (const s of [-1, 1]) {
    const pts: V2[] = [[-h - .42, y + .02], [-h - .3, y - .06], [-h + .32, y - .06], [-h + .55, y - .2], [h - .55, y - .2], [h - .32, y - .06], [h + .3, y - .06], [h + .42, y + .02], [h + .38, y + .13], [h - .45, y + .13], [h - .62, y + .02], [-h + .62, y + .02], [-h + .45, y + .13], [-h - .38, y + .13]];
    b.prismX(pts, s * fx - .09, s * fx + .09, fr);
    if (hi) {
      for (const dz of o.jacobs ? [-.42, .42] : [0]) { b.cyl(s * fx * .98, y + .1, dz, .27, .06, 'y', C.darkSteel, 16); b.cyl(s * fx * .98, y + .2, dz, .29, .16, 'y', C.spring, 16, .24); b.cyl(s * fx * .98, y + .3, dz, .2, .05, 'y', C.darkSteel, 14); }
      b.rod([s * (fx + .16), y - .02, -.75], [s * (fx + .16), y + .16, .35], .04, C.spring, 8); b.rod([s * (fx + .16), y + .07, -.2], [s * (fx + .16), y + .16, .35], .028, C.steel, 7);
      b.cbox(s * (fx + .12), y - .03, -.78, .16, .14, .1, fr);
      for (const e of [-1, 1]) { b.rbox(s * .87, r + .02, e * (h - r - .1), .13, .22, .12, .03, C.box, 1); b.rod([s * .87, .1, e * (h + r + .02)], [s * .87, .5, e * (h + r + .16)], .022, C.darkSteel, 6); b.cbox(s * .87, .5, e * (h + r + .13), .12, .18, .1, C.box); }
    }
  }
  b.cbox(0, y - .08, -.2, fx * 2, .16, .2, fr); b.cbox(0, y - .08, .2, fx * 2, .16, .2, fr); b.cyl(0, y + .05, 0, .16, .35, 'y', C.frame, 12);
  return b;
}
export function bogieMesh(geo: THREE.BufferGeometry, m: Mats, z: number): { group: THREE.Group; z: number } {
  const group = new THREE.Group(); group.name = 'bogie'; group.position.z = z; const e = new THREE.Mesh(geo, m.body); e.receiveShadow = true; group.add(e); return { group, z };
}

/** Rows of underframe cases between two z positions, with lids, handles and louvres. */
export function underframe(b: CarBuf, z0: number, z1: number, w: number, y0: number, y1: number, q: Quality, seed = 1) {
  const g = b.gear; let r = seed * 7919; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  g.box(-.35, y1 - .1, z0 - .2, .35, y1 + .15, z1 + .2, C.frame);
  for (const s of [-1, 1]) for (let z = z0; z < z1 - .5;) {
    const l = Math.min(.7 + rnd() * 1.5, z1 - z), h = (y1 - y0) * (.72 + rnd() * .28), x = s * w / 2, zc = z + l / 2 - .04, d = .75;
    g.rbox(x - s * d / 2, y1 - h / 2, zc, d, h, l - .1, .035, C.box, 1);
    if (q !== 'low') {
      if (rnd() > .55) for (let i = 0; i < 6; i++) g.cbox(x + s * .006, y1 - h * .2 - i * h * .11, zc, .02, .018, l * .7, C.dark);
      else { g.cbox(x + s * .004, y1 - h / 2, zc, .012, h * .72, l - .28, st(0x565a5f, .65, .2, E.under)); for (const e of [-1, 1]) g.cbox(x + s * .014, y1 - h * .55, zc + e * (l / 2 - .28), .02, .09, .03, C.darkSteel); }
    }
    z += l;
  }
  if (q !== 'low') for (const s of [-1, 1]) g.rod([s * .42, y1 + .02, z0 - .8], [s * .42, y1 + .02, z1 + .8], .03, C.darkSteel, 6);
}

/** Single-arm pantograph raised so the collector touches wireY. */
export function pantograph(k: Build, z: number, y0: number, wireY = 5.3, dir = 1, q: Quality = 'high') {
  const red = st(0xa3281f, .5, .2), S = q === 'low' ? 4 : 7, top = wireY - .07, H = top - y0 - .22;
  for (const sx of [-1, 1]) for (const e of [-1, 1]) { for (let i = 0; i < 3; i++) k.cyl(sx * .55, y0 + .04 + i * .055, z + e * .62, .07 - (i % 2) * .02, .055, 'y', C.insul, 8); }
  for (const sx of [-1, 1]) k.rod([sx * .55, y0 + .22, z - .7], [sx * .55, y0 + .22, z + .7], .03, red, S); for (const e of [-1, 1]) k.rod([-.55, y0 + .22, z + e * .62], [.55, y0 + .22, z + e * .62], .03, red, S);
  const hinge: [number, number, number] = [0, y0 + .28, z - dir * .55], knee: [number, number, number] = [0, y0 + .22 + H * .46, z + dir * 1.02], head: [number, number, number] = [0, top - .08, z - dir * .1];
  k.rod([-.3, y0 + .28, hinge[2]], [.3, y0 + .28, hinge[2]], .045, red, S); k.rod(hinge, knee, .042, red, S); k.rod([.12, y0 + .3, z - dir * .3], [.05, knee[1] - .1, knee[2] - dir * .02], .016, C.steel, 5);
  for (const sx of [-1, 1]) k.rod([sx * .08, knee[1], knee[2]], [sx * .28, head[1], head[2]], .024, red, S); k.rod([-.1, knee[1], knee[2]], [.1, knee[1], knee[2]], .05, red, S); k.rod([-.3, head[1], head[2]], [.3, head[1], head[2]], .022, red, S);
  for (const e of [-1, 1]) {
    const zz = head[2] + e * .16; k.rod([-.28, head[1], head[2]], [-.28, top, zz], .014, C.darkSteel, 5); k.rod([.28, head[1], head[2]], [.28, top, zz], .014, C.darkSteel, 5);
    k.cbox(0, top + .035, zz, 1.1, .04, .045, st(0x2b2b2d, .5, .3)); k.cbox(0, top + .005, zz, 1.2, .025, .05, C.alu);
    k.tube([[-.98, top - .22, zz], [-.86, top - .06, zz], [-.6, top + .02, zz]], .014, C.alu, 5, 8); k.tube([[.98, top - .22, zz], [.86, top - .06, zz], [.6, top + .02, zz]], .014, C.alu, 5, 8);
  }
}

export interface SeatSty { shell: Style; pad: Style; accent: Style }
/** Double or single bench seat. x: centre, dir: -1 faces forward (-Z), n seats across. */
export function seat(k: Build, x: number, y: number, z: number, dir: -1 | 1, n: number, sty: SeatSty, q: Quality) {
  k.at(x, y, z, () => {
    const W = .45, tw = n * W;
    if (q === 'low') { k.cbox(0, .4, 0, tw, .1, .44, sty.pad); k.cbox(0, .78, .24, tw, .72, .08, sty.pad); return; }
    for (let i = 0; i < n; i++) {
      const cx = (i - (n - 1) / 2) * W;
      k.rbox(cx, .43, -.02, W - .03, .09, .44, .03, sty.pad, 1); k.rbox(cx, .76, .235, W - .035, .62, .055, .025, sty.pad, 1, -.14); k.rbox(cx, 1.12, .29, W - .09, .17, .06, .028, sty.accent, 1, -.14);
    }
    k.rbox(0, .37, 0, tw, .05, .46, .02, sty.shell, 1); k.rbox(0, .76, .285, tw, .9, .035, .015, sty.shell, 1, -.14);
    k.cbox(0, .18, .06, tw * .7, .34, .07, C.darkIn); k.tube([[tw / 2 - .02, 1.12, .3], [tw / 2 + .02, 1.24, .32], [tw / 2 - .08, 1.27, .33]], .012, C.poleS, 5, 5);
  }, 0, dir > 0 ? Math.PI : 0);
}
export const pole = (k: Build, x: number, z: number, y0: number, y1: number, s: Style, q: Quality, r = .0175) => k.cyl(x, (y0 + y1) / 2, z, r, y1 - y0, 'y', s, q === 'low' ? 5 : 8, r, true);

/** Floor, ceiling panels and light strips. */
export function saloonBox(k: Build, o: { prof: Prof; z0: number; z1: number; floor: number; top: number; ceil: number; t: number; strips: number[]; stripW: number; ceilStyle: Style; q: Quality }) {
  const xw = o.prof.xy(o.top) - o.t, xf = o.prof.xy(o.floor + .05) - o.t + .02;
  const pts: V2[] = [[xw, o.top], [xw - .1, o.top + (o.ceil - o.top) * .45], [xw - .34, o.ceil - .05], [xw - .55, o.ceil], [0, o.ceil]];
  k.quad([-xf, o.floor, o.z1], [xf, o.floor, o.z1], [xf, o.floor, o.z0], [-xf, o.floor, o.z0], C.floor);
  for (const s of [-1, 1]) for (let i = 0; i + 1 < pts.length; i++) { const [a, c] = [pts[i], pts[i + 1]], f = (z: number, p: V2): [number, number, number] => [s * p[0], p[1], z]; s > 0 ? k.quad(f(o.z0, a), f(o.z1, a), f(o.z1, c), f(o.z0, c), o.ceilStyle) : k.quad(f(o.z1, a), f(o.z0, a), f(o.z0, c), f(o.z1, c), o.ceilStyle); }
  for (const x of o.strips) k.box(x - o.stripW / 2, o.ceil - .025, o.z0 + .2, x + o.stripW / 2, o.ceil + .01, o.z1 - .2, C.strip, 'Y');
}


/** Cab front: a plan curve (x, depth) swept up the body section. depthAt(y, t) scales depth; t runs 0..1 over the roof. */
export function noseSurf(p: Prof, plan: Prof, X: number, D: number, zb: number, depthAt: (y: number, roof: number) => number, lift: (depth: number, y: number) => number = () => 0): Surf {
  const vr = p.vy(3.3);
  return (u, v) => { const [x, y] = p.at(v), [px, pd] = plan.at(Math.abs(u)), k = depthAt(y, THREE.MathUtils.clamp((v - vr) / (p.len - vr), 0, 1)) / D * pd; return [Math.sign(u) * px * x / X, y - lift(k, y), zb - k]; };
}

/** Packs drawings into one texture. */
export class Atlas {
  private x = 4; private y = 4; private h = 0; readonly white: [number, number, number, number];
  constructor(public p: import('./kit').Paint, public sc = 1) { this.white = this.add(8, 8, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 8, 8); }); }
  rect = (w0: number, h0: number) => { const w = Math.round(w0 * this.sc), h = Math.round(h0 * this.sc); if (this.x + w + 4 > this.p.w) { this.x = 4; this.y += this.h + 4; this.h = 0; } const r = [this.x, this.y, w, h] as const; this.x += w + 4; this.h = Math.max(this.h, h); if (this.y + h > this.p.h) console.warn('atlas full'); return r; };
  add(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void): [number, number, number, number] {
    const [x, y, W, H] = this.rect(w, h); this.paint(x, y, W, H, draw); return this.p.uv(x, y, W, H);
  }
  paint(x: number, y: number, w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) { const g = this.p.g; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); g.clearRect(0, 0, w, h); g.scale(this.sc, this.sc); draw(g, w / this.sc, h / this.sc); g.restore(); }
}
/** Conforming decal centred on (u, v). mirror: true when texture left-to-right runs against +u. */
export function decal(k: Build, S: Surf, out: 1 | -1, u: number, v: number, w: number, h: number, r: [number, number, number, number], mirror: boolean, s: Style = st(0xffffff, .45), off = .004) {
  const u0 = u - w / 2, v0 = v - h / 2;
  k.patch(S, lin(u0, u0 + w, Math.max(1, Math.min(6, Math.round(w / .3)))), lin(v0, v0 + h, 2), { out, off, style: s, uvf: (a, b) => { const t = (a - u0) / w; return [r[0] + (r[2] - r[0]) * (mirror ? 1 - t : t), r[1] + (r[3] - r[1]) * (b - v0) / h]; } });
}
export const sideDecal = (k: Build, p: Prof, s: number, z: number, y: number, w: number, h: number, r: [number, number, number, number], sty?: Style) => decal(k, sideSurf(p, s), s > 0 ? -1 : 1, z, p.vy(y), w, h, r, s > 0, sty);
