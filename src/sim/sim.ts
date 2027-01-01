import type { Side, StationData, TrainDef } from '../types';
import { Asfa } from './asfa';
import { Incidents } from './incidents';
import { Riders, rush } from './riders';
import { Systems } from './systems';
import type { Route } from '../world/route';

/** Minutes after departure at each stop. Cercanías: Renfe timetable. Metro: running times estimated from distance. */
const TIMES: Record<string, number[]> = {
  C9F: [0, 26, 40], C9R: [0, 14, 40],
  C10F: [0, 3, 8, 13, 17, 20, 23, 27, 31, 34, 40, 43, 46, 48, 53, 56, 60, 67],
  C10R: [0, 4, 8, 13, 16, 19, 21, 25, 30, 34, 37, 41, 44, 48, 51, 58, 61, 66],
  C7R: [0, 4, 8, 11, 15, 18, 30, 33, 35, 42, 47, 51, 56, 61, 63, 66, 68, 71, 74, 78, 83, 87, 91, 96],
  C8F: [0, 6, 9, 13, 24, 27, 34, 37, 42, 44, 47, 56], C8R: [0, 5, 8, 13, 17, 22, 27, 31, 43, 46, 48, 55],
  C8SF: [0, 6, 9, 13, 24, 27, 34, 37, 42, 44, 47, 56, 62, 69, 75], C8SR: [0, 6, 13, 21, 26, 29, 34, 38, 43, 48, 52, 64, 67, 69, 76],
  C8BF: [0, 3, 6, 10, 21, 24, 31, 34, 40, 42, 46, 53, 57, 64], C8BR: [0, 4, 9, 15, 18, 24, 27, 32, 37, 41, 53, 56, 58, 66],
  /* the Regional calls at every station of the C-8b; its ten minutes at Cercedilla are cut to one or two */
  MSF: [0, 4, 7, 11, 22, 25, 32, 35, 41, 43, 47, 54, 59, 68, 75, 78, 82, 85, 91, 94, 99, 104, 113], MSR: [0, 8, 12, 17, 20, 26, 29, 33, 37, 45, 50, 55, 61, 64, 70, 73, 78, 83, 87, 99, 102, 104, 111],
  C7F: [0, 2, 6, 9, 14, 18, 22, 25, 27, 31, 33, 39, 42, 46, 53, 57, 60, 64, 76, 79, 83, 87, 90, 96],
};
const G = 9.81, MARGIN = 5, STOP_WINDOW = 8;
export interface Stop { st: StationData; stop: number; side: Side; due: number; state: 'ahead' | 'served' | 'missed'; error?: number; /** Clock when the train stood at the platform, and when it left. */ at?: number; left?: number }
export interface Signal { s: number; exitOf: number; aspect: 'green' | 'yellow' | 'red'; /** Kept at danger by an incident. */ held?: boolean }
/** Temporary speed limit over a stretch of track. */
export interface Works { a: number; b: number; v: number; /** Given by radio: there are no boards beside the track. */ order?: boolean }
export type SimEvent = { type: 'depart' | 'arrive' | 'doorsOpen' | 'doorsClose' | 'doorsReady' | 'overspeed' | 'emergency' | 'missed' | 'approach' | 'end' | 'spad' | 'wrongSide' | 'doorHeld' | 'leftBehind' | 'radio'; stop?: Stop; error?: number; text?: string; count?: number };

/** How fast the motors let go and the brake takes hold or lets go, in full strokes a second. */
const CUT = 8, BITE = 1.6, PULL = 1.1, GRAB = 5 /* emergency brake */;
export class Sim {
  began: number; s: number; v = 0; lever = 0; effort = 0; accel = 0; emergency = false; auto = false;
  doors: [number, number] = [0, 0]; private doorWant: [boolean, boolean] = [false, false];
  time: number; readonly t0: number; stops: Stop[]; next: number; dwell = 0; overspeed = false; private overT = 0; finished = false; score = 100; private first = 0; /** Stops within a metre of the mark in a row. */ streak = 0;
  /** Hold-to-drive controls: 1 while power is held, -1 while the brake is held, 0 to coast. Null leaves the lever alone. */
  pedal: number | null = null;
  readonly sys = new Systems(this); signals: Signal[] = []; readonly works: Works[] = []; /** Metres from the front of the train to each door of one side. */ doorAt: number[] = []; readonly asfa = new Asfa(this); readonly riders: Riders; readonly incidents: Incidents; /** Everyone is on and off: the doors may close. */ ready = false; private foot = -1; private announced = -1; private emitted: SimEvent[] = [];
  constructor(readonly route: Route, readonly train: TrainDef, readonly length: number, start: number, clock: number, /** Coaches in the whole train. */ readonly coaches = 0, o: { weekend?: boolean; /** Seed for incidents; none without it. */ trouble?: number } = {}) {
    const base = TIMES[route.d.id]?.map(m => m * 60) ?? (() => { let t = 0; return route.stations.map((st, i) => (i ? (t += 38 + (st.s - route.stations[i - 1].s) / 11.5) : 0)); })();
    this.t0 = clock - base[start]; this.time = this.began = clock;
    this.stops = route.stations.map((st, i) => {
      const adj = [...st.plats].sort((a, b) => Math.min(Math.abs(a[2]), Math.abs(a[3])) - Math.min(Math.abs(b[2]), Math.abs(b[3])))[0];
      const on = st.halt ?? adj, mid = on ? (on[0] + on[1]) / 2 : st.s, end = on ? on[1] - 2.5 : st.s + length / 2;
      let stop = Math.min(mid + length / 2, Math.max(end, mid));
      if (length > 120 && !st.halt) { // a double train draws up along the whole platform, whose edge the map may hold in pieces
        const near = st.plats.filter(q => Math.min(Math.abs(q[2]), Math.abs(q[3])) < 3); if (near.length) stop = Math.max(stop, Math.min(Math.max(...near.map(q => q[1])) - 2.5, Math.min(...near.map(q => q[0])) + length + 3));
      }
      if (i === route.stations.length - 1) stop = Math.min(stop, this.lineEnd - 3);
      return { st, stop, side: adj && adj[2] + adj[3] < 0 ? -1 : 1, due: this.t0 + base[i] + 25, state: i < start ? 'served' : 'ahead' };
    });
    this.next = this.first = start; this.s = this.stops[start].stop;
    const gap = route.metro ? 380 : 1400;
    this.stops.forEach((p, i) => {
      const exit = Math.max(p.stop, ...p.st.plats.filter(a => Math.min(Math.abs(a[2]), Math.abs(a[3])) < 3).map(a => a[1])) + 12;
      if (i < this.stops.length - 1) this.signals.push({ s: exit, exitOf: i, aspect: 'red' });
      if (i + 1 < this.stops.length) { const to = this.stops[i + 1].stop - length - 60, n = Math.floor((to - exit) / gap); for (let k = 1; k <= n; k++) this.signals.push({ s: exit + ((to - exit) * k) / n, exitOf: -1, aspect: 'green' }); }
    });
    this.signals.sort((a, b) => a.s - b.s); this.riders = new Riders(this, Math.round(length * 2.8), !!o.weekend, length / 4.9);
    this.incidents = new Incidents(this, o.trouble ?? 0); if (o.trouble === undefined) { this.incidents.plan.length = this.works.length = 0; for (const g of this.signals) g.held = false; }
    this.updateSignals(); this.asfa.lay();
  }
  /** Alcalá is a bay with a buffer stop. */
  private get lineEnd() { const r = this.route; return r.d.id === 'C7R' ? r.stations[r.stations.length - 1].s + 54 : r.length - 5; }
  get rush() { return rush(this.time, this.riders.weekend); }
  get stopNow() { return this.stops[this.next] as Stop | undefined; }
  /** Stop the journey began from, and the clock then. */ get from() { return this.first; }
  /** Still at the station the journey began from, so there is nothing to stop for. */
  get leaving() { return this.next === this.first; }
  get distance() { return this.stopNow ? this.stopNow.stop - this.s : 0; }
  get limit() { let l = Infinity; for (const w of this.works) if (this.s > w.a && this.s - this.length < w.b) l = Math.min(l, w.v); for (let d = 0; d <= this.length; d += 20) l = Math.min(l, this.route.limit(Math.max(0, this.s - d))); return Math.min(l, this.train.perf.maxSpeedKmh, this.sys.way < 0 ? 20 : 999); }
  get atPlatform() { return !!this.stopNow && this.v < .05 && Math.abs(this.distance) < STOP_WINDOW; }
  get doorsClosed() { return !this.incidents.door && this.leavesShut; }
  private get leavesShut() { return this.doors[0] === 0 && this.doors[1] === 0 && !this.doorWant[0] && !this.doorWant[1]; }
  events() { const e = this.emitted; this.emitted = []; return e; }
  toggleDoors(side: Side) {
    const i = side < 0 ? 0 : 1;
    if (this.doorWant[i] && this.incidents.ill > 0) { this.emit('radio', undefined, { text: 'Help has not arrived yet. Keep the doors open' }); return true; }
    if (this.doorWant[i]) { this.doorWant[i] = false; if (!this.auto && this.atPlatform && this.stopNow!.side === side && this.riders.blocks()) this.foot = i; this.emit('doorsClose'); return true; }
    if (this.v > .05 || !this.sys.battery) return false;
    if (!this.atPlatform || this.stopNow!.side !== side) { this.doorWant[i] = true; this.score -= 5; this.emit('wrongSide'); return true; }
    this.doorWant[i] = true; const p = this.stopNow!; if (p.error !== undefined) return true; /* opened again */ this.dwell = 0; this.ready = false; this.riders.arrive(p.st.name, this.next === this.stops.length - 1); p.error = this.distance; p.at = this.time; this.streak = Math.abs(p.error) < 1 ? this.streak + 1 : 0; this.emit('doorsOpen', p); return true;
  }
  setEmergency() { if (!this.emergency) { this.emergency = true; this.emit('emergency'); } }
  private emit(type: SimEvent['type'], stop?: Stop, more: Partial<SimEvent> = {}) { this.emitted.push({ type, stop, ...more }); }
  /** The front of the train went by a signal at danger without permission. */
  passedRed(g: Signal) { if (g.held) this.score -= 10; this.emit('spad'); }
  /** A door that would not lock is out of use. */
  locked() { this.served(); }
  /** Highest speed (m/s) that still respects every limit and the next stop, using a comfortable braking rate. */
  private safe(b: number, stop = this.stopNow !== undefined) {
    let v = this.limit / 3.6; const look = this.v * this.v / (2 * b) + 80;
    for (const [s, l] of this.route.d.speeds) if (s > this.s && s < this.s + look) v = Math.min(v, Math.sqrt((l / 3.6) ** 2 + 2 * b * Math.max(0, s - this.s - 15)));
    for (const w of this.works) if (w.a > this.s && w.a < this.s + look) v = Math.min(v, Math.sqrt((w.v / 3.6) ** 2 + 2 * b * Math.max(0, w.a - this.s - 15)));
    for (const g of this.signals) if (g.held && g.s > this.s && g.s < this.s + look) v = Math.min(v, Math.sqrt(2 * b * .86 * Math.max(0, g.s - this.s - 25)));
    if (stop) v = Math.min(v, Math.sqrt(2 * b * .86 * Math.max(0, this.distance - .25)));
    return v;
  }
  /** Speed the driver should be braking to, km/h. */
  get target() { return Math.floor(this.safe(this.train.perf.serviceBrake * .75, !!this.stopNow && !this.leaving) * 3.6); }
  /** The next signal ahead. */
  get signal() { return this.signals.find(x => x.s > this.s - 1); }
  get aspect() { return this.signals.find(x => x.s > this.s - 1)?.aspect ?? 'green'; }
  updateSignals() {
    for (let i = this.signals.length - 1; i >= 0; i--) {
      const g = this.signals[i];
      const ahead = this.signals[i + 1], two = this.signals[i + 2]; if (g.held || (g.exitOf >= this.next && !(this.leaving && g.exitOf === this.first))) g.aspect = 'red';
      else g.aspect = ahead?.aspect === 'red' || (!this.route.metro && ahead?.aspect === 'yellow' && two?.aspect === 'red' && two.s - g.s < 1300) ? 'yellow' : 'green'; // short of braking distance, caution is given twice
    }
  }
  private drive(dt: number) {
    const p = this.train.perf, st = this.stopNow; if (!st) { this.lever = -.5; return; }
    if (this.atPlatform) {
      this.lever = -.4; const i = st.side < 0 ? 0 : 1;
      if (this.incidents.door === 'stuck' && this.leavesShut) this.incidents.isolate();
      if (!this.doorWant[i] && this.doors[i] === 0 && this.dwell === 0) this.toggleDoors(st.side);
      else if (this.doorWant[i] && this.ready && this.dwell > 14 && (this.time >= st.due - 5 || this.dwell > 60)) this.toggleDoors(st.side);
      return;
    }
    if (!this.doorsClosed) { this.lever = -.4; return; } if (!this.sys.breaker && this.sys.live) this.sys.breaker = true; if (this.incidents.slick) this.sys.sand = true; else if (this.sys.sand) this.sys.sand = false;
    const vt = this.safe(p.serviceBrake * .62) - (this.distance > 60 ? .5 : 0), e = vt - this.v;
    const hill = G * this.route.gradient(Math.max(10, this.s - this.length / 2)); // hold back on a falling grade
    let want = e > 0 ? Math.min(1, e * .7 + Math.max(0, hill) * .8) : Math.max(-1, e * .9 - (this.distance < 400 ? .45 : .1) + Math.min(0, hill) / p.serviceBrake);
    if (hill < 0 && e < .6 && e > 0) want += hill / p.serviceBrake;
    if (this.distance < 25 && this.v < 1 && e > 0) want = Math.min(want, .25);
    this.lever += Math.max(-1.6 * dt, Math.min(1.2 * dt, want - this.lever));
  }
  /** The lever follows the held control and springs back to coast; at rest the brake keeps the train still. */
  private follow(dt: number) {
    const k = this.pedal!, y = this.sys; if (k > 0) y.cruise = null; const want = k || (this.v < .05 ? -.4 : 0);
    this.lever = want; if (!k && y.cruise !== null && this.lever < 0 && this.v > .05) this.lever = 0;
  }
  /** Metres the train still runs if the service brake is held from this moment. */
  brakingDistance() {
    const p = this.train.perf, y = this.sys, dt = .1; let v = this.v, e = this.effort, d = 0;
    for (let i = 0; i < 900 && v > .01; i++) {
      e = Math.max(-1, e - (e > 0 ? CUT : BITE) * dt); const k = v * 3.6, g = G * this.route.gradient(Math.max(10, Math.min(this.route.length - 10, this.s + d - this.length / 2)));
      let a = e > 0 ? e * Math.min(p.accel, p.powerW * .85 / (p.massKg * Math.max(v, 1))) : e * p.serviceBrake * (y.dynamic ? 1 : .82); if ((y.wet || this.incidents.slick) && !y.sand && e < -.75 && v > 3) a *= .6; if (e > 0) a *= this.incidents.motors;
      const w = Math.max(0, v + (a - g * y.way - .012 - .00012 * k - .0000045 * k * k) * dt); d += (v + w) / 2 * dt; v = w;
    }
    return d;
  }
  step(dt: number) {
    dt = Math.min(dt, .1); this.time += dt; this.sys.step(dt); this.incidents.step(dt); for (const t of this.incidents.radio.splice(0)) this.emit('radio', undefined, { text: t }); if (this.auto) this.drive(dt); else if (this.pedal !== null) this.follow(dt);
    const p = this.train.perf, stopped = this.v < .02;
    for (const i of [0, 1] as const) {
      const was = this.doors[i]; this.doors[i] = Math.max(0, Math.min(1, was + (this.doorWant[i] ? dt / 2.2 : -dt / 2.6)));
      if (this.doorWant[i] && this.doors[i] === 1 && this.atPlatform && (this.stopNow!.side < 0 ? 0 : 1) === i) { this.dwell += dt; this.riders.flow(dt); if (!this.ready && this.dwell >= 8 && !this.riders.exchanging && !this.incidents.ill) { this.ready = true; this.emit('doorsReady'); } }
      if (this.foot === i && this.doors[i] < .4) { this.foot = -1; this.doorWant[i] = true; this.emit('doorHeld'); }
      if (was > 0 && this.doors[i] === 0) this.served();
    }
    // Effort requested, with traction locked out while a door is open or in emergency braking.
    let want = this.lever; if (Math.abs(want) < .04) want = 0;
    const y = this.sys; if (y.cruise !== null && want >= 0) want = Math.max(-.6, Math.min(1, (y.cruise / 3.6 - this.v) * .8 + .12));
    if (want > 0 && !y.canPull) want = 0; if (y.parking && this.v < 3 && want > -.6) want = -.6;
    if (this.finished && want > 0) want = 0; if (want > 0) want = Math.min(want, Math.max(0, ((y.way < 0 ? 20 : p.maxSpeedKmh) - this.v * 3.6) * .4)); // motors fade out at top speed, 20 km/h in reverse
    const goal = this.emergency || y.tripped ? -1 : want;
    const down = this.effort > 0 ? CUT : this.emergency ? GRAB : BITE, up = this.effort < 0 ? CUT : PULL; this.effort += Math.max(-down * dt, Math.min(up * dt, goal - this.effort));
    const g = G * this.route.gradient(Math.max(10, this.s - this.length / 2)), kmh = this.v * 3.6;
    const drag = this.v > 0 ? .012 + .00012 * kmh + .0000045 * kmh * kmh : 0;
    let a = this.effort > 0 ? this.effort * Math.min(p.accel, p.powerW * .85 / (p.massKg * Math.max(this.v, 1))) : this.effort * (this.emergency ? p.emergencyBrake : p.serviceBrake * (y.dynamic ? 1 : .82));
    if (this.effort > 0) a *= this.incidents.motors; y.slipping = (y.wet || this.incidents.slick) && !y.sand && (this.effort > .55 && this.v < 11 || this.effort < -.75 && this.v > 3); if (y.slipping) a *= .6;
    if (stopped && this.effort <= 0) { a = 0; this.v = this.effort < -.05 || Math.abs(g) < .03 ? 0 : this.v; } // holding brake
    else { a -= g * y.way * (this.v > 0 || this.effort > 0 ? 1 : 0) + drag; }
    const v1 = Math.max(0, this.v + a * dt); this.accel = (v1 - this.v) / dt; const s0 = this.s; this.s += y.way * (this.v + v1) / 2 * dt; this.v = v1;
    this.asfa.step(dt, s0);
    if (this.emergency && this.v === 0 && this.lever <= 0 && !y.manualRearm) this.emergency = false;
    // Overspeed supervision only warns, at +5 km/h and every 6 s after. The emergency brake is the driver's alone.
    const over = kmh - this.limit; if (over > 5 && (y.asfa || this.auto)) { if (!this.overspeed) { this.overspeed = true; this.score -= 2; this.emit('overspeed'); } if ((this.overT += dt) > 6) { this.overT = 0; this.emit('overspeed'); } } else if (over < 1) { this.overspeed = false; this.overT = 0; }
    const st = this.stopNow;
    if (st) {
      if (this.announced !== this.next && this.distance < Math.max(500, this.v * 28) && this.distance > 60) { this.announced = this.next; this.emit('approach', st); }
      if (this.distance < -45) { // too far past to set back
        if (this.next === this.stops.length - 1) this.finished = true;
        const left = this.next === this.first; st.state = left ? 'served' : 'missed'; if (left) { this.next++; this.updateSignals(); this.emit('depart', st); return; } this.streak = 0; this.score -= 10; this.next++; this.updateSignals(); this.emit('missed', st);
      }
    }
    const end = this.lineEnd; if (this.s > end) { this.s = end; this.v = 0; } const low = Math.min(this.length + 2, this.stops[0].stop); if (this.s < low) { this.s = low; this.v = 0; }
  }
  private served() {
    const st = this.stopNow; if (!st || !this.atPlatform || !this.leavesShut || !this.incidents.shut()) return;
    if (this.dwell < 5) { this.dwell = 0; st.error = undefined; return; } const left = this.riders.leave(); if (left) { this.score -= Math.min(5, Math.ceil(left / 12)); this.emit('leftBehind', st, { count: left }); }
    st.state = 'served'; st.left = this.time; this.score += Math.abs(st.error ?? 9) < 1 ? 2 : 0; this.dwell = 0; this.next++; this.updateSignals();
    if (this.next >= this.stops.length) { this.finished = true; this.emit('end', st); } else this.emit('depart', st);
  }
}
export const stopMargin = MARGIN;
