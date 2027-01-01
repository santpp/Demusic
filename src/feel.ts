// How the train feels: movement of the driver's head in the cab, sparks at the pantograph, and the phone's vibration motor.
import * as THREE from 'three';
import type { TrainId } from './types';

const KEY = 'madrid-feel', reduced = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
/** Player's choices, kept on this device. */
export const feel = { motion: !reduced(), haptics: true, /** ASFA may apply the emergency brake. */ asfaBrakes: false };
try { Object.assign(feel, JSON.parse(localStorage.getItem(KEY) ?? '{}')); } catch { /* storage unavailable */ }
export const saveFeel = () => { try { localStorage.setItem(KEY, JSON.stringify(feel)); } catch { /* storage unavailable */ } };

/** Phone vibration. Android browsers have it; on iPhones only a small tick for taps is possible, through a hidden switch. */
class Haptics {
  private until = 0; private sw?: HTMLLabelElement;
  readonly full = typeof navigator.vibrate === 'function';
  private go(p: number | number[], level: number) { if (!feel.haptics || !this.full) return; const now = performance.now(); if (level < 2 && now < this.until) return; try { navigator.vibrate(p); } catch { /* not allowed here */ } if (level > 1) this.until = now + (Array.isArray(p) ? p.reduce((a, b) => a + b, 0) : p); }
  /** Rail joints and lever notches. */
  tick(ms = 8) { this.go(ms, 0); }
  /** A switch under the finger. Call it from a tap. */
  tap() {
    if (this.full) { this.go(16, 1); return; } if (!feel.haptics) return;
    if (!this.sw) { const l = document.createElement('label'), i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1; l.setAttribute('aria-hidden', 'true'); l.style.cssText = 'position:fixed;left:-99px;opacity:0;pointer-events:none'; l.append(i); document.body.append(l); this.sw = l; } this.sw.click();
  }
  thud() { this.go([35, 30, 20], 2); }
  alarm() { this.go([70, 60, 70], 2); }
  emergency() { this.go([220, 50, 120, 50, 80], 2); }
  horn(on: boolean) { if (!this.full || !feel.haptics) return; this.until = 0; try { navigator.vibrate(on ? 1200 : 0); } catch { /* not allowed here */ } }
  stop() { if (this.full) try { navigator.vibrate(0); } catch { /* not allowed here */ } }
}
export const haptics = new Haptics();

/** Damped spring: x follows its target and rings a little when it changes. */
class Spring { x = 0; private v = 0; constructor(private w: number, private z: number) {} hit(i: number) { this.v += i; } step(dt: number, to = 0) { for (let k = Math.min(dt, .1); k > 1e-5; k -= 1 / 120) { const h = Math.min(k, 1 / 120); this.v += (this.w * this.w * (to - this.x) - 2 * this.z * this.w * this.v) * h; this.x += this.v * h; } return this.x; } }
export class Motion {
  readonly pos = new THREE.Vector3(); readonly rot = new THREE.Euler(0, 0, 0, 'YXZ');
  private t = 0; private z = new Spring(7, .32); private y = new Spring(13, .2); private x = new Spring(6, .3); private roll = new Spring(5, .3); private pitch = new Spring(8, .3); private next = 0; private seen = false; private side = 1; private last2 = 0; /** Called when the wheels meet a joint. */ onJoint?: (v: number, hard: boolean) => void; private last = 0;
  update(dt: number, o: { s: number; v: number; accel: number; power: number; bend: number; /** Cant of the track, a slope to the right. */ cant: number; /** The other train beside this one: pressed away from it at its bow, drawn to it at its tail. */ meet: { k: number; side: number; rel: number } | null; metro: boolean }) {
    if (dt <= 0) return; this.t += dt; const t = this.t, k = o.v * 3.6, run = Math.min(1.25, k / 90), n = (f: number, p: number) => Math.sin(t * f * 6.283 + p);
    // joints, crossings and dips in the track
    if (Math.abs(o.s - this.last) > 60) this.next = o.s; this.last = o.s;
    if (o.s >= this.next || this.next - o.s > 120) { const hard = Math.random() < .22, a = Math.min(1, k / 50) * (hard ? 1 : .4) * (o.metro ? 1.25 : 1); this.next = o.s + 18 + Math.random() * 50; if (k > 4) { this.y.hit(-.05 * a); this.roll.hit((Math.random() - .5) * .03 * a); this.x.hit((Math.random() - .5) * .045 * a); haptics.tick(hard ? 14 : 7); this.onJoint?.(o.v, hard); } }
    const by = o.meet && o.meet.k > .25 ? o.meet : null, blow = by ? Math.min(1.3, by.rel / 45) ** 2 : 0;
    if (by && !this.seen) { this.side = by.side; this.x.hit(-by.side * (.03 + .13 * blow)); this.roll.hit(-by.side * (.01 + .05 * blow)); haptics.tick(24 + 26 * blow); this.last2 = blow; } else if (!by && this.seen) { this.x.hit(this.side * (.02 + .08 * this.last2)); this.roll.hit(this.side * (.008 + .03 * this.last2)); haptics.tick(14); } this.seen = !!by; const buffet = blow * .0034;
    const lat = THREE.MathUtils.clamp(o.v * o.v * o.bend - 9.81 * o.cant, -1.6, 1.6), hum = o.power * Math.max(0, 1 - k / 35) * .0006, r = run * run;
    this.pos.set(this.x.step(dt, -lat * .018) + r * .0022 * (n(1.3, 0) + .5 * n(2.9, 2)) + buffet * (n(4.7, 1) + .6 * n(8.3, 0)), this.y.step(dt) + r * .0023 * (n(7.3, 1) + .7 * n(11.9, 3)) + hum * n(23, 0), this.z.step(dt, o.accel * .022));
    this.rot.set(this.pitch.step(dt, o.accel * .006) + r * .001 * n(6.1, 2), 0, this.roll.step(dt, lat * .009) + r * .0016 * (n(.9, 1) + .5 * n(2.3, 0)));
  }
}

const SPOT: Record<TrainId, [number, number, number, number]> = { s442: [0,0,5.3,4], civia465: [2, 0, 5.34, 8.9], s446: [0, 0, 5.32, 9.64], m3400: [0, 0, 4.06, 5.12], m6000: [2, 0, 4.05, -6.11] };
/** Blue-white flashes where the pantograph leaves the wire for an instant, with a few falling sparks. */
export class Arc {
  readonly group = new THREE.Group(); private light = new THREE.PointLight(0x9cc8ff, 0, 26, 1.4); private glow: THREE.Sprite; private pts: THREE.Points; private p = new Float32Array(42); private v: THREE.Vector3[] = []; private life = 0; private spark = 0; private tex: THREE.CanvasTexture;
  constructor(readonly train: TrainId) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!, d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, '#fff'); d.addColorStop(.18, 'rgba(205,228,255,.95)'); d.addColorStop(.5, 'rgba(90,150,255,.28)'); d.addColorStop(1, 'rgba(60,110,255,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); this.tex = new THREE.CanvasTexture(c);
    this.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); this.glow.visible = false;
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); this.pts = new THREE.Points(b, new THREE.PointsMaterial({ color: 0xffd9a0, size: .05, map: this.tex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); this.pts.frustumCulled = false; this.pts.visible = false; for (let i = 0; i < 14; i++) this.v.push(new THREE.Vector3()); this.group.add(this.light, this.glow, this.pts);
  }
  get car() { return SPOT[this.train][0]; }
  strike(size = 1) { this.life = .05 + Math.random() * .09; this.glow.scale.setScalar(size * (.7 + Math.random() * .8)); this.spark = .55; this.v.forEach((v, i) => { this.p.set([(Math.random() - .5) * .5, 0, 0], i * 3); v.set((Math.random() - .5) * 2, Math.random() * 1.6, 2 + Math.random() * 5); }); }
  update(dt: number, o: { v: number; effort: number; contact: boolean; rain: number }) {
    const [, x, y, z] = SPOT[this.train]; this.group.position.set(x, y, z); if (dt <= 0) return; if (o.contact && Math.random() < dt * Math.abs(o.effort) * Math.min(1, o.v / 14) * (.22 + o.rain * .9)) this.strike(); else if (o.contact && this.life > 0 && Math.random() < dt * 5) this.life += .05;
    this.life -= dt; const on = this.life > 0 && Math.random() > .2; this.glow.visible = on; this.light.intensity = on ? 70 : 0; this.spark -= dt; this.pts.visible = this.spark > 0; if (this.pts.visible) { this.v.forEach((v, i) => { v.y -= 9.8 * dt; this.p[i * 3] += v.x * dt; this.p[i * 3 + 1] += v.y * dt; this.p[i * 3 + 2] += v.z * dt; }); (this.pts.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true; (this.pts.material as THREE.PointsMaterial).opacity = Math.min(1, this.spark * 3); }
  }
  dispose() { this.tex.dispose(); this.pts.geometry.dispose(); (this.pts.material as THREE.Material).dispose(); this.glow.material.dispose(); }
}
/** A ring that spreads from the switch just pressed. */
export class Press {
  readonly mesh = new THREE.Mesh(new THREE.RingGeometry(.8, 1, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthTest: false, depthWrite: false, side: THREE.DoubleSide })); private t = 1;
  constructor() { this.mesh.visible = false; this.mesh.renderOrder = 20; }
  at(parent: THREE.Object3D, p: THREE.Vector3) { parent.add(this.mesh); this.mesh.position.copy(parent.worldToLocal(p.clone())); this.t = 0; }
  update(dt: number, cam: THREE.Camera) { if (this.t >= 1) { this.mesh.visible = false; return; } this.t = Math.min(1, this.t + dt * 3.2); const e = 1 - (1 - this.t) ** 3; this.mesh.visible = true; this.mesh.scale.setScalar(feel.motion ? .014 + .03 * e : .034); this.mesh.material.opacity = .85 * (1 - this.t); if (this.mesh.parent) this.mesh.quaternion.copy(this.mesh.parent.getWorldQuaternion(new THREE.Quaternion()).invert()).multiply(cam.quaternion); }
}
