// Shared cab machinery: dials with instanced needles, canvas screens, lamps, invisible hit boxes, wipers.
import { near } from '../../world/crisp';
import * as THREE from 'three';
import type { CabAction, CabState, Quality, TrainSystems } from '../../types';
import { Build, E, Paint, st, surfPN, text, uber, type Style, type Surf, type Uni } from './kit';
import { Atlas, C } from './parts';
import { routeSheet } from './lines';

export interface Cab { group: THREE.Group; wipers: THREE.Group[]; update(dt: number, s: CabState): void }
type Rect = [number, number, number, number];
interface Needle { m: THREE.Matrix4; val: (s: CabState) => number; a0: number; a1: number; cur: number; red: boolean }
interface Grip { m: THREE.Matrix4; at: (y: TrainSystems) => number; cur: number }
export const lampSty = (k: number, on: number): Style => st(on, .45, 0, k, 1);

export class CabKit {
  o = new Build(); d = new Build(); gl = new Build(); atlas: Atlas; group = new THREE.Group(); screens: Screen[] = [];
  private needles: Needle[] = []; private grips: Grip[] = []; private gripMesh?: THREE.InstancedMesh; private movers: ((s: CabState, k: number) => void)[] = []; private mat?: THREE.MeshStandardMaterial; private inst?: THREE.InstancedMesh; private hitMat = new THREE.MeshBasicMaterial({ visible: false }); private frame = 0;
  constructor(public u: Uni, public q: Quality, private screenScale = 1.75) { const N = 2048; /* buttons and dials must be readable whatever the graphics */ this.atlas = new Atlas(new Paint(N, N), N / 1400); this.group.name = 'cab'; this.o.hdiv = q === 'high' ? 14 : 6; }
  /** Runs f with the origin on a tilted panel: x right, y up the slope, z towards the driver. */
  panel(x: number, y: number, z: number, tilt: number, yaw: number, f: (pose: THREE.Matrix4) => void) {
    const m = new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(yaw)).multiply(new THREE.Matrix4().makeRotationX(-tilt)); this.o.with(m, () => this.d.with(m, () => this.gl.with(m, () => f(m))));
  }
  label(x: number, y: number, w: number, h: number, r: Rect, k: number = E.dial, z = .002) { this.d.quad([x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z], st(0xffffff, .45, 0, k), r); }
  dial(pose: THREE.Matrix4, x: number, y: number, r: number, face: Rect, hands: { val: (s: CabState) => number }[], a0 = 2.356, a1 = -2.356) {
    this.o.geo(new THREE.TorusGeometry(r * 1.03, r * .085, this.q === 'high' ? 10 : 6, this.q === 'high' ? 56 : this.q === 'low' ? 18 : 30), st(0x1b1c1e, .35, .3, E.cab), x, y, .012); this.o.cyl(x, y, .006, r * 1.03, .012, 'z', st(0x0c0d0e, .6, 0, E.cab), this.q === 'high' ? 56 : 24); this.label(x, y, r * 2, r * 2, face, E.dial, .0135);
    hands.forEach((h, i) => this.needles.push({ m: pose.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, .02 + i * .004)).multiply(new THREE.Matrix4().makeScale(r / .1, r / .1, 1)), val: h.val, a0, a1, cur: 0, red: i > 0 }));
    if (this.q !== 'low') { const g = new THREE.SphereGeometry(r * 3, 20, 4, 0, Math.PI * 2, 0, .335); this.gl.geo(g, st(0xffffff, .04, 0, 0, .07), x, y, .032 - r * 2.835, Math.PI / 2); }
    this.o.cyl(x, y, .026, r * .1, .012, 'z', C.dark, 10);
  }
  /** Engraved legend, one or two lines. */
  legend(t: string, x: number, y: number, w: number, h: number, c = '#e8e8e4', bg = '#17181a', k: number = E.dial, z = .003) {
    const S = 1200, W = Math.round(w * S), H = Math.round(h * S), L = t.split('\n'); this.label(x, y, w, h, this.atlas.add(W, H, g => { g.fillStyle = bg; g.fillRect(0, 0, W, H); L.forEach((l, i) => text(g, l, W / 2, H * (i + .5) / L.length + 1, Math.min(H / L.length * .82, 34), c, { w: 700, max: W - 8 })); }), k, z);
  }
  private moving = new Set<(dt: number) => void>();
  private positions!: THREE.BufferAttribute;
  private labels!: THREE.BufferAttribute;
  /** Push a range of vertices along the local panel normal, including its printed legend.
   * Keep the pedestal and touch target stationary. Upload only the moving ranges. */
  spring(hit: THREE.Object3D, labelStart: number, travel = .007, bodyStart = this.o.pos.length) {
    const body = Float32Array.from(this.o.pos.slice(bodyStart));
    const label = Float32Array.from(this.d.pos.slice(labelStart));
    const axis = new THREE.Vector3(0,0,travel).applyQuaternion(hit.quaternion);
    let depth = 0, held = 0, minimum = 0;
    const move = (positions: THREE.BufferAttribute, rest: Float32Array, start: number) => {
      if (!rest.length) return;
      for (let i=0; i<rest.length; i+=3)
        positions.setXYZ((start+i)/3,rest[i]-axis.x*depth,rest[i+1]-axis.y*depth,rest[i+2]-axis.z*depth);
      positions.addUpdateRange(start,rest.length);
      positions.needsUpdate = true;
    };
    const animate = (dt: number) => {
      if (!dt) return;
      depth = held || minimum > 0 ? Math.min(1,depth+dt*26) : Math.max(0,depth-dt*14);
      minimum -= dt;
      move(this.positions,body,bodyStart);
      move(this.labels,label,labelStart);
      if (depth === 0 || (depth === 1 && held)) this.moving.delete(animate);
    };
    hit.userData.depress = () => {
      held++; minimum = .075; this.moving.add(animate);
      return () => { held--; this.moving.add(animate); };
    };
  }
  /** Push button with its legend on the cap and, when it switches something on, a lamp bar that shows the state. */
  push(pose: THREE.Matrix4, x: number, y: number, w: number, h: number, t: string, action: CabAction, o: { led?: number; color?: number; cap?: string } = {}) {
    const cap = o.cap ?? '#c9cdcf'; this.o.rbox(x, y, .005, w + .012, h + .012, .012, .005, st(0x0f1012, .5, 0, E.cab), 2); const body = this.o.pos.length, label = this.d.pos.length; this.o.rbox(x, y, .013, w, h, .014, .005, st(new THREE.Color(cap).getHex(), .5, 0, E.cab), 2);
    this.legend(t, x, y - (o.led ? h * .1 : 0), w * .9, h * (o.led ? .6 : .78), '#141618', cap, E.dial, .0205); if (o.led) this.o.rbox(x, y + h * .36, .0205, w * .5, h * .11, .003, .0015, lampSty(o.led, o.color ?? 0x3ee06a), 1);
    this.spring(this.hit(pose, x, y, .02, Math.max(w * 1.12, .08), Math.max(h * 1.12, .072), .05, action),label,.006,body);
  }
  /** Square illuminated cap with its legend engraved underneath. */
  cap(pose: THREE.Matrix4, x: number, y: number, w: number, h: number, t: string, action: CabAction, kind: number, color: number) {
    this.o.rbox(x, y, .006, w + .014, h + .014, .012, .004, st(0x0c0d0e, .5, 0, E.cab), 1); const body = this.o.pos.length; this.o.rbox(x, y, .014, w, h, .014, .004, lampSty(kind, color), 2); this.legend(t, x, y - h / 2 - .017, w * 1.5, .016); this.spring(this.hit(pose, x, y - .01, .02, Math.max(w * 1.5, .08), Math.max(h + .04, .08), .05, action),this.d.pos.length,.006,body);
  }
  /** Round illuminated push button in a pale ring, with its legend engraved beside it. */
  ring(pose: THREE.Matrix4, x: number, y: number, r: number, t: string, action: CabAction, kind: number | null, color: number, ly = -1) {
    const n = this.q === 'high' ? 28 : 14; this.o.cyl(x, y, .003, r * 1.42, .006, 'z', C.darkSteel, n); this.o.cyl(x, y, .009, r * 1.3, .012, 'z', st(0xd9d8d2, .4, 0, E.cab), n, r * 1.2); const body = this.o.pos.length; this.o.cyl(x, y, .014, r, .012, 'z', kind === null ? st(color, .4, 0, E.cab) : lampSty(kind, color), n, r * .9);
    if (t) this.legend(t, x, y + ly * (r * 1.42 + (t.includes('\n') ? .0125 : .008)), Math.min(.078, .012 + .0085 * Math.max(...t.split('\n').map(l => l.length))), t.includes('\n') ? .023 : .013, '#eceae2', '#3a4045', E.dial, .0015); this.spring(this.hit(pose, x, y, .02, .078, .078, .05, action),this.d.pos.length,.005,body);
  }
  /** Plain indicator lamp. */
  round(x: number, y: number, r: number, kind: number, color: number, h = .012) { this.o.cyl(x, y, .004, r * 1.3, .008, 'z', C.darkSteel, 16); this.o.cyl(x, y, h / 2 + .006, r, h, 'z', lampSty(kind, color), 16, r * .85); }
  /** Rotary selector whose grip turns to the marked position. */
  rotary(pose: THREE.Matrix4, x: number, y: number, r: number, t: string, marks: string[], at: (y: TrainSystems) => number, action: CabAction, spread = .7) {
    const n = (marks.length - 1) / 2; this.o.cyl(x, y, .004, r * 1.35, .008, 'z', st(0x0f1012, .5, 0, E.cab), 20); this.o.cyl(x, y, .012, r, .016, 'z', st(0x1c1e20, .5, .1, E.cab), 20); marks.forEach((m, i) => { const a = (i - n) * spread; this.legend(m, x + Math.sin(a) * r * 1.85, y + Math.cos(a) * r * 1.85, m.length > 1 ? .032 : .016, .016); }); this.legend(t, x, y - r * 1.9, .1, .016);
    this.grips.push({ m: pose.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, .028)).multiply(new THREE.Matrix4().makeScale(r / .02, r / .02, 1)), at: s => -(at(s) - n) * spread, cur: 0 }); this.hit(pose, x, y, .02, .115, .1, .06, action);
  }
  /** Part that moves with a control: set() runs every frame, k is the easing factor. */
  mover(build: Build, parent: THREE.Matrix4, set: (m: THREE.Mesh, s: CabState, k: number) => void) { const g = new THREE.Group(), m = new THREE.Mesh(build.geometry(), this.mat ??= uber(this.u, { bump: this.q === 'high' })); g.applyMatrix4(parent); g.add(m); this.group.add(g); this.movers.push((s, k) => set(m, s, k)); }
  /** Dead-man foot pedal on a sloping rest. */
  pedal(x: number, y: number, z: number) {
    const m = new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationX(-1.15)), b = new Build(); this.o.with(m, () => this.o.rbox(0, 0, -.03, .5, .3, .03, .02, C.darkSteel, 2)); b.rbox(0, 0, .02, .3, .2, .02, .012, st(0x202225, .92, 0, E.cab), 2); for (let i = 0; i < 6; i++) b.cbox(0, -.07 + i * .028, .032, .24, .008, .006, C.rubber);
    this.mover(b, m, (p, s, k) => { p.rotation.x += ((s.sys.vigilanceAlert ? .12 : 0) - p.rotation.x) * k; }); this.hit(m, 0, 0, .03, .42, .28, .1, 'pedal');
  }
  hit(pose: THREE.Matrix4, x: number, y: number, z: number, w: number, h: number, d: number, action: CabAction, parent: THREE.Object3D = this.group) {
    const e = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.hitMat); e.applyMatrix4(pose.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z))); e.userData.action = action; e.name = `hit-${action}`; parent.add(e); return e;
  }
  screen(pose: THREE.Matrix4, x: number, y: number, w: number, h: number, px: number, draw: (g: CanvasRenderingContext2D, W: number, H: number, s: CabState) => void, bezel: Style = st(0x141517, .45, 0, E.cab), b = .018) {
    this.o.rbox(x, y, .01, w + b * 2, h + b * 2, .03, .012, bezel, 2); const s = new Screen(px, Math.round(px * h / w), draw, this.screenScale), m = near(new THREE.Mesh(new THREE.PlaneGeometry(w, h), s.mat)); m.applyMatrix4(pose.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, .0265))); this.group.add(m); this.screens.push(s); return s;
  }
  /** Emergency mushroom button: stays pushed in until the brake is rearmed. */
  mushroom(pose: THREE.Matrix4, x: number, y: number, r = .032) {
    this.o.cyl(x, y, .004, r * 1.5, .008, 'z', C.hazard, 24); const b = new Build(); b.cyl(0, 0, .012, r * .5, .04, 'z', C.steel, 12); b.cyl(0, 0, .04, r, .018, 'z', st(0xc4170f, .35, 0, E.cab), 24, r * .86);
    this.mover(b, pose.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, 0)), (m, s, k) => { m.position.z += ((s.emergency ? -.016 : 0) - m.position.z) * k; }); this.hit(pose, x, y, .03, .12, .12, .08, 'emergency');
  }
  /** Route sheet clipped to the desk, redrawn when the line or destination changes. */
  sheet(w: number, h: number) { const r = this.atlas.rect(240, 340); let was = ''; this.o.rbox(0, 0, -.004, w + .014, h + .02, .008, .003, st(0x1a1c1e, .5, 0, E.cab), 1); this.o.rbox(0, h / 2 + .004, .004, .06, .016, .01, .003, C.steel, 1); this.label(0, 0, w, h, this.atlas.p.uv(...r), E.cab, .002); this.movers.push(s => { const k = `${s.line}|${s.destination}`; if (k === was) return; was = k; this.atlas.paint(...r, (g, W, H) => routeSheet(g, W, H, s.line, s.destination)); this.atlas.p.tex.needsUpdate = true; }); }
  finish() {
    const mat = this.mat ??= uber(this.u, { bump: this.q === 'high' }), dm = uber(this.u, { map: this.atlas.p.tex }), a = new THREE.Mesh(this.o.geometry(), mat), b = near(new THREE.Mesh(this.d.geometry(), dm)); this.group.add(a, b); if (this.gl.idx.length) { const g = near(new THREE.Mesh(this.gl.geometry(), uber(this.u, { glass: true }))); g.renderOrder = 4; this.group.add(g); }
    if (this.needles.length) {
      const n = new Build(); n.geo(new THREE.ShapeGeometry(new THREE.Shape([[-.0035, -.022], [.0035, -.022], [.0026, .07], [0, .084], [-.0026, .07]].map(p => new THREE.Vector2(...p as [number, number])))), st(0xffffff, .5, 0, E.dial));
      this.inst = near(new THREE.InstancedMesh(n.geometry(), mat, this.needles.length)); this.inst.frustumCulled = false; const c = new THREE.Color(); this.needles.forEach((n, i) => this.inst!.setColorAt(i, c.set(n.red ? 0xff5030 : 0xffffff))); this.group.add(this.inst);
    }
    if (this.grips.length) { const g = new Build(); g.rbox(0, 0, 0, .012, .04, .018, .004, st(0x34383c, .45, 0, E.cab), 2); g.cbox(0, .011, .0095, .003, .016, .002, st(0xf4f4f0, .5, 0, E.dial, .6)); this.gripMesh = near(new THREE.InstancedMesh(g.geometry(), mat, this.grips.length)); this.gripMesh.frustumCulled = false; this.group.add(this.gripMesh); }
    this.positions = a.geometry.getAttribute('position') as THREE.BufferAttribute;
    this.labels = b.geometry.getAttribute('position') as THREE.BufferAttribute;
  }
  tick(dt: number, s: CabState) {
    for (const animate of this.moving) animate(dt);
    if (this.inst) { const t = new THREE.Matrix4(), k = 1 - Math.exp(-dt * 7); this.needles.forEach((n, i) => { n.cur += (THREE.MathUtils.clamp(n.val(s), -.02, 1.03) - n.cur) * k; this.inst!.setMatrixAt(i, t.makeRotationZ(n.a0 + (n.a1 - n.a0) * n.cur).premultiply(n.m)); }); this.inst.instanceMatrix.needsUpdate = true; }
    if (this.gripMesh) { const t = new THREE.Matrix4(), k = 1 - Math.exp(-dt * 16); this.grips.forEach((g, i) => { g.cur += (g.at(s.sys) - g.cur) * k; this.gripMesh!.setMatrixAt(i, t.makeRotationZ(g.cur).premultiply(g.m)); }); this.gripMesh.instanceMatrix.needsUpdate = true; }
    const ease = 1 - Math.exp(-dt * 14); this.movers.forEach(f => f(s, ease)); if (!s.sys.battery) { this.screens.forEach(x => { x.age = Infinity; x.mat.color.setScalar(0); }); return; }
    // one screen per frame at most, each at about 8 Hz
    this.screens.forEach(x => x.age += dt); const o = this.screens.reduce<Screen | null>((a, x) => x.age > (x.age === Infinity ? 0 : this.q === 'high' ? x.period : x.period * 1.7) && (!a || x.age > a.age) ? x : a, null); if (o) o.paint(s); this.frame++;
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
export const offset = (S: Surf, out: number, d: number): Surf => (a, b) => surfPN(S, a, b, out, d, .04)[0];
/** Dashboard top that follows the inside of the front down to a straight back edge. */
export function shelf(k: Build, S: Surf, U: number, v: number, y: number, zb: number, drop: number, s: Style, n = 40) {
  let p: [number, number, number] | null = null;
  for (let i = 0; i <= n; i++) { const q = S(-U + 2 * U * i / n, v); if (p && Math.min(p[2], q[2]) < zb) { k.quad([p[0], y, zb], [q[0], y, zb], [q[0], y, Math.min(zb, q[2])], [p[0], y, Math.min(zb, p[2])], s, undefined, [0, 1, 0]); k.quad([p[0], y - drop, zb], [q[0], y - drop, zb], [q[0], y, zb], [p[0], y, zb], s); } p = q; }
}
/** Driver's seat with arm rests, facing -Z. y is the floor. */
export function driverSeat(k: Build, x: number, y: number, z: number, c: Style, h = .5) {
  k.at(x, y, z, () => { k.cyl(0, h * .4, .05, .06, h * .8, 'y', C.darkSteel, 10); k.cyl(0, .03, .05, .24, .05, 'y', C.dark, 16); k.rbox(0, h, 0, .5, .13, .5, .05, c, 3); k.rbox(0, h + .42, .27, .48, .72, .12, .05, c, 3, -.12); k.rbox(0, h + .9, .34, .3, .2, .1, .045, c, 3, -.12); for (const s of [-1, 1]) k.rbox(s * .3, h + .24, .05, .07, .06, .36, .025, C.dark, 2); });
}
