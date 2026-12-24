// Shared cab machinery: dials with instanced needles, canvas screens, lamps, invisible hit boxes, wipers.
import * as THREE from 'three';
import type { CabAction, CabState, Quality } from '../../types';
import { Build, E, Paint, st, surfPN, text, uber, type Style, type Surf, type Uni } from './kit';
import { Atlas, C } from './parts';

export interface Cab { group: THREE.Group; wipers: THREE.Group[]; update(dt: number, s: CabState): void }
type Rect = [number, number, number, number];
interface Needle { m: THREE.Matrix4; val: (s: CabState) => number; a0: number; a1: number; cur: number }
export const lampSty = (k: number, on: number): Style => st(on, .25, 0, k, 1);

export class CabKit {
  o = new Build(); d = new Build(); gl = new Build(); atlas: Atlas; group = new THREE.Group(); screens: Screen[] = [];
  private needles: Needle[] = []; private inst?: THREE.InstancedMesh; private hitMat = new THREE.MeshBasicMaterial({ visible: false }); private frame = 0;
  constructor(public u: Uni, public q: Quality) { const S = q === 'high' ? 2 : 1; this.atlas = new Atlas(new Paint(1024 * S, 1024 * S), S); this.group.name = 'cab'; this.o.hdiv = q === 'high' ? 14 : 6; }
  /** Runs f with the origin on a tilted panel: x right, y up the slope, z towards the driver. */
  panel(x: number, y: number, z: number, tilt: number, yaw: number, f: (pose: THREE.Matrix4) => void) {
    const m = new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(yaw)).multiply(new THREE.Matrix4().makeRotationX(-tilt)); this.o.with(m, () => this.d.with(m, () => this.gl.with(m, () => f(m))));
  }
  label(x: number, y: number, w: number, h: number, r: Rect, k: number = E.dial, z = .002) { this.d.quad([x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z], st(0xffffff, .45, 0, k), r); }
  words(t: string, w: number, h: number, c = '#e8e8e4', bg = '#17181a') { return this.atlas.add(w, h, (g) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); text(g, t, w / 2, h / 2 + 1, h * .72, c, { w: 700, max: w - 6 }); }); }
  dial(pose: THREE.Matrix4, x: number, y: number, r: number, face: Rect, hands: { val: (s: CabState) => number }[], a0 = 2.356, a1 = -2.356) {
    this.o.geo(new THREE.TorusGeometry(r * 1.03, r * .085, this.q === 'high' ? 10 : 6, this.q === 'high' ? 56 : this.q === 'low' ? 18 : 30), st(0x1b1c1e, .35, .3, E.cab), x, y, .012); this.o.cyl(x, y, .006, r * 1.03, .012, 'z', st(0x0c0d0e, .6, 0, E.cab), this.q === 'high' ? 56 : 24); this.label(x, y, r * 2, r * 2, face, E.dial, .0135);
    hands.forEach((h, i) => this.needles.push({ m: pose.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, .02 + i * .004)).multiply(new THREE.Matrix4().makeScale(r / .1, r / .1, 1)), val: h.val, a0, a1, cur: 0 }));
    if (this.q !== 'low') { const g = new THREE.SphereGeometry(r * 3, 20, 4, 0, Math.PI * 2, 0, .335); this.gl.geo(g, st(0xffffff, .04, 0, 0, .07), x, y, .032 - r * 2.835, Math.PI / 2); }
    this.o.cyl(x, y, .026, r * .1, .012, 'z', C.dark, 10);
  }
  button(x: number, y: number, w: number, h: number, kind: number, color: number, r?: Rect, action?: CabAction, pose?: THREE.Matrix4) {
    this.o.rbox(x, y, .006, w + .012, h + .012, .012, .004, st(0x101113, .5, 0, E.cab), 1); this.o.rbox(x, y, .014, w, h, .014, .004, lampSty(kind, color), 1); if (r) this.label(x, y, w * .92, h * .8, r, kind, .0215);
    if (action && pose) this.hit(pose, x, y, .02, Math.max(w * 1.25, .075), Math.max(h * 1.25, .075), .05, action);
  }
  round(x: number, y: number, r: number, kind: number, color: number, h = .012) { this.o.cyl(x, y, .004, r * 1.35, .008, 'z', C.alu, 12); this.o.cyl(x, y, h / 2 + .006, r, h, 'z', lampSty(kind, color), 12, r * .85); }
  knob(x: number, y: number, r: number, a = 0) { this.o.cyl(x, y, .01, r, .02, 'z', st(0x131415, .5, 0, E.cab), 14); this.o.at(x, y, .026, () => { this.o.rbox(0, 0, 0, r * .5, r * 1.9, .014, .004, st(0x2b2e31, .45, 0, E.cab), 1); this.o.cbox(0, r * .5, .0075, r * .14, r * .8, .002, st(0xf4f4f0, .5, 0, E.dial, .6)); }, 0, 0, a); }
  hit(pose: THREE.Matrix4, x: number, y: number, z: number, w: number, h: number, d: number, action: CabAction, parent: THREE.Object3D = this.group) {
    const e = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.hitMat); e.applyMatrix4(pose.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z))); e.userData.action = action; e.name = `hit-${action}`; parent.add(e); return e;
  }
  screen(pose: THREE.Matrix4, x: number, y: number, w: number, h: number, px: number, draw: (g: CanvasRenderingContext2D, W: number, H: number, s: CabState) => void, bezel: Style = st(0x141517, .45, 0, E.cab), b = .018) {
    this.o.rbox(x, y, .01, w + b * 2, h + b * 2, .03, .012, bezel, 2); const s = new Screen(px, Math.round(px * h / w), draw, this.q === 'high' ? 1.75 : 1), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), s.mat); m.applyMatrix4(pose.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, .0265))); this.group.add(m); this.screens.push(s); return s;
  }
  /** Emergency mushroom button. */
  mushroom(pose: THREE.Matrix4, x: number, y: number, r = .032) { this.o.cyl(x, y, .004, r * 1.5, .008, 'z', C.hazard, 18); this.o.cyl(x, y, .018, r * .5, .03, 'z', C.steel, 10); this.o.cyl(x, y, .04, r, .02, 'z', lampSty(E.lEmg, 0xd0180f), 18, r * .8); this.hit(pose, x, y, .03, .1, .1, .08, 'emergency'); }
  finish() {
    const mat = uber(this.u, { bump: this.q === 'high' }), dm = uber(this.u, { map: this.atlas.p.tex }), a = new THREE.Mesh(this.o.geometry(), mat), b = new THREE.Mesh(this.d.geometry(), dm); this.group.add(a, b); if (this.gl.idx.length) { const g = new THREE.Mesh(this.gl.geometry(), uber(this.u, { glass: true })); g.renderOrder = 4; this.group.add(g); }
    if (this.needles.length) {
      const n = new Build(); n.geo(new THREE.ShapeGeometry(new THREE.Shape([[-.0035, -.022], [.0035, -.022], [.0026, .07], [0, .084], [-.0026, .07]].map(p => new THREE.Vector2(...p as [number, number])))), st(0xffffff, .5, 0, E.dial));
      this.inst = new THREE.InstancedMesh(n.geometry(), mat, this.needles.length); this.inst.frustumCulled = false; const c = new THREE.Color(); this.needles.forEach((_, i) => this.inst!.setColorAt(i, c.set(i % 7 === 6 ? 0xff5030 : 0xffffff))); this.group.add(this.inst);
    }
  }
  tick(dt: number, s: CabState) {
    if (this.inst) { const t = new THREE.Matrix4(), k = 1 - Math.exp(-dt * 7); this.needles.forEach((n, i) => { n.cur += (THREE.MathUtils.clamp(n.val(s), -.02, 1.03) - n.cur) * k; this.inst!.setMatrixAt(i, t.makeRotationZ(n.a0 + (n.a1 - n.a0) * n.cur).premultiply(n.m)); }); this.inst.instanceMatrix.needsUpdate = true; }
    // one screen per frame at most, each at about 8 Hz
    this.screens.forEach(x => x.age += dt); const o = this.screens.reduce<Screen | null>((a, x) => x.age > (x.age === Infinity ? 0 : x.period) && (!a || x.age > a.age) ? x : a, null); if (o) o.paint(s); this.frame++;
  }
}
export class Screen {
  p: Paint; mat: THREE.MeshBasicMaterial; age = Infinity; period = .125;
  constructor(public w: number, public h: number, private draw: (g: CanvasRenderingContext2D, W: number, H: number, s: CabState) => void, private sc = 1) { this.p = new Paint(Math.round(w * sc), Math.round(h * sc), false); this.mat = new THREE.MeshBasicMaterial({ map: this.p.tex, toneMapped: false }); }
  paint(s: CabState) { this.age = 0; this.p.g.setTransform(this.sc, 0, 0, this.sc, 0, 0); this.draw(this.p.g, this.w, this.h, s); this.p.tex.needsUpdate = true; this.mat.color.setScalar(1 - .35 * s.night); }
}
export function dialFace(a: Atlas, o: { px?: number; max: number; step: number; minor: number; label: string; min?: number; bg?: string; fg?: string; red?: number; sub?: string; num?: number }): Rect {
  const S = o.px ?? 200, fg = o.fg ?? '#f2f0e8', min = o.min ?? 0;
  return a.add(S, S, g => {
    g.fillStyle = o.bg ?? '#0d0e10'; g.fillRect(0, 0, S, S); g.translate(S / 2, S / 2); const R = S / 2 - 5, ang = (v: number) => (-225 + 270 * (v - min) / (o.max - min)) * Math.PI / 180;
    if (o.red !== undefined) { g.strokeStyle = '#d8321e'; g.lineWidth = S * .03; g.beginPath(); g.arc(0, 0, R - S * .015, ang(o.red), ang(o.max)); g.stroke(); }
    g.strokeStyle = fg; const n = Math.round((o.max - min) / o.minor);
    for (let i = 0; i <= n; i++) { const v = min + i * o.minor, t = ang(v), M = Math.abs((v - min) / o.step - Math.round((v - min) / o.step)) < 1e-6; g.lineWidth = M ? S * .014 : S * .007; g.beginPath(); g.moveTo(Math.cos(t) * R, Math.sin(t) * R); g.lineTo(Math.cos(t) * (R - S * (M ? .07 : .04)), Math.sin(t) * (R - S * (M ? .07 : .04))); g.stroke(); if (M) text(g, String(Math.round(v * 100) / 100), Math.cos(t) * (R - S * .135), Math.sin(t) * (R - S * .135), S * (o.num ?? .085), fg, { w: 600 }); }
    text(g, o.label, 0, S * .2, S * .085, fg, { w: 700 }); if (o.sub) text(g, o.sub, 0, S * .29, S * .05, fg, { max: S * .34 });
  });
}
/** Wiper pivoted on the glass surface; rotation.z sweeps it in the plane of the glass. */
export function wiper(S: Surf, u: number, v: number, len: number, blade: number, bladeAng: number, off = .03): Build {
  const b = new Build(); void S; void u; void v; void off;
  b.cyl(0, 0, .01, .03, .06, 'z', C.dark, 10); b.rod([0, 0, .03], [0, len, .012], .011, C.dark, 5); b.rod([.03, 0, .025], [.03, len - .04, .012], .006, C.dark, 4);
  b.at(0, len, .004, () => { b.cbox(0, 0, 0, .014, blade, .02, C.rubber); b.cbox(0, 0, .012, .02, blade * .7, .008, C.darkSteel); }, 0, 0, bladeAng); return b;
}
export function wiperPose(S: Surf, u: number, v: number, off = .02): THREE.Matrix4 {
  const [p, n] = surfPN(S, u, v, -1, off), z = new THREE.Vector3(...n), y = new THREE.Vector3(0, 1, 0).addScaledVector(z, -z.y).normalize(), x = y.clone().cross(z); return new THREE.Matrix4().makeBasis(x, y, z).setPosition(...p);
}
/** Offsets a surface along its outward normal. */
export const offset = (S: Surf, out: number, d: number): Surf => (a, b) => surfPN(S, a, b, out, d)[0];
/** Dashboard top that follows the inside of the front down to a straight back edge. */
export function shelf(k: Build, S: Surf, U: number, v: number, y: number, zb: number, drop: number, s: Style, n = 40) {
  let p: [number, number, number] | null = null;
  for (let i = 0; i <= n; i++) { const q = S(-U + 2 * U * i / n, v); if (p && Math.min(p[2], q[2]) < zb) { k.quad([p[0], y, zb], [q[0], y, zb], [q[0], y, Math.min(zb, q[2])], [p[0], y, Math.min(zb, p[2])], s, undefined, [0, 1, 0]); k.quad([p[0], y - drop, zb], [q[0], y - drop, zb], [q[0], y, zb], [p[0], y, zb], s); } p = q; }
}
/** Driver's seat with arm rests, facing -Z. y is the floor. */
export function driverSeat(k: Build, x: number, y: number, z: number, c: Style, h = .5) {
  k.at(x, y, z, () => { k.cyl(0, h * .4, .05, .06, h * .8, 'y', C.darkSteel, 10); k.cyl(0, .03, .05, .24, .05, 'y', C.dark, 16); k.rbox(0, h, 0, .5, .13, .5, .05, c, 3); k.rbox(0, h + .42, .27, .48, .72, .12, .05, c, 3, -.12); k.rbox(0, h + .9, .34, .3, .2, .1, .045, c, 3, -.12); for (const s of [-1, 1]) k.rbox(s * .3, h + .24, .05, .07, .06, .36, .025, C.dark, 2); });
}
