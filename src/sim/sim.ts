import type { Side, StationData, TrainDef } from '../types';
import { Systems } from './systems';
import type { Route } from '../world/route';

/** Minutes after departure at each stop. Cercanías: Renfe timetable. Metro: running times estimated from distance. */
const TIMES: Record<string, number[]> = {
  C10F: [0, 3, 8, 13, 17, 20, 23, 27, 31, 34, 40, 43, 46, 48, 53, 56, 60, 67],
  C10R: [0, 4, 8, 13, 16, 19, 21, 25, 30, 34, 37, 41, 44, 48, 51, 58, 61, 66],
  C7R: [0, 4, 8, 11, 15, 18, 30, 33, 35, 42, 47, 51, 56, 61, 63, 66, 68, 71, 74, 78, 83, 87, 91, 96],
  C7F: [0, 2, 6, 9, 14, 18, 22, 25, 27, 31, 33, 39, 42, 46, 53, 57, 60, 64, 76, 79, 83, 87, 90, 96],
};
const G = 9.81, MARGIN = 5, STOP_WINDOW = 8;
export interface Stop { st: StationData; stop: number; side: Side; due: number; state: 'ahead' | 'served' | 'missed'; error?: number }
export interface Signal { s: number; exitOf: number; aspect: 'green' | 'yellow' | 'red' }
export type SimEvent = { type: 'depart' | 'arrive' | 'doorsOpen' | 'doorsClose' | 'doorsReady' | 'overspeed' | 'emergency' | 'missed' | 'approach' | 'end' | 'spad' | 'wrongSide'; stop?: Stop; error?: number };

export class Sim {
  s: number; v = 0; lever = 0; effort = 0; accel = 0; emergency = false; auto = false;
  doors: [number, number] = [0, 0]; private doorWant: [boolean, boolean] = [false, false];
  time: number; readonly t0: number; stops: Stop[]; next: number; dwell = 0; overspeed = false; private overT = 0; finished = false; score = 100; private first = 0; /** Stops within a metre of the mark in a row. */ streak = 0;
  /** Hold-to-drive controls: 1 while power is held, -1 while the brake is held, 0 to coast. Null leaves the lever alone. */
  pedal: number | null = null;
  readonly sys = new Systems(this); signals: Signal[] = []; private announced = -1; private emitted: SimEvent[] = [];
  constructor(readonly route: Route, readonly train: TrainDef, readonly length: number, start: number, clock: number, /** Coaches in the whole train. */ readonly coaches = 0) {
    const base = TIMES[route.d.id]?.map(m => m * 60) ?? (() => { let t = 0; return route.stations.map((st, i) => (i ? (t += 38 + (st.s - route.stations[i - 1].s) / 11.5) : 0)); })();
    this.t0 = clock - base[start]; this.time = clock;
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
    this.signals.sort((a, b) => a.s - b.s); this.updateSignals();
  }
  /** Alcalá is a bay with a buffer stop. */
  private get lineEnd() { const r = this.route; return r.d.id === 'C7R' ? r.stations[r.stations.length - 1].s + 54 : r.length - 5; }
  get stopNow() { return this.stops[this.next] as Stop | undefined; }
  /** Still at the station the journey began from, so there is nothing to stop for. */
  get leaving() { return this.next === this.first; }
  get distance() { return this.stopNow ? this.stopNow.stop - this.s : 0; }
  get limit() { let l = Infinity; for (let d = 0; d <= this.length; d += 20) l = Math.min(l, this.route.limit(Math.max(0, this.s - d))); return Math.min(l, this.train.perf.maxSpeedKmh, this.sys.way < 0 ? 20 : 999); }
  get atPlatform() { return !!this.stopNow && this.v < .05 && Math.abs(this.distance) < STOP_WINDOW; }
  get doorsClosed() { return this.doors[0] === 0 && this.doors[1] === 0 && !this.doorWant[0] && !this.doorWant[1]; }
  events() { const e = this.emitted; this.emitted = []; return e; }
  toggleDoors(side: Side) {
    const i = side < 0 ? 0 : 1;
    if (this.doorWant[i]) { this.doorWant[i] = false; this.emit('doorsClose'); return true; }
    if (this.v > .05 || !this.sys.battery) return false;
    if (!this.atPlatform || this.stopNow!.side !== side) { this.doorWant[i] = true; this.score -= 5; this.emit('wrongSide'); return true; }
    this.doorWant[i] = true; this.dwell = 0; const p = this.stopNow!; p.error = this.distance; this.streak = Math.abs(p.error) < 1 ? this.streak + 1 : 0; this.emit('doorsOpen', p); return true;
  }
  setEmergency() { if (!this.emergency) { this.emergency = true; this.emit('emergency'); } }
  private emit(type: SimEvent['type'], stop?: Stop, error?: number) { this.emitted.push({ type, stop, error }); }
  /** Highest speed (m/s) that still respects every limit and the next stop, using a comfortable braking rate. */
  private safe(b: number) {
    let v = this.limit / 3.6; const look = this.v * this.v / (2 * b) + 80;
    for (const [s, l] of this.route.d.speeds) if (s > this.s && s < this.s + look) v = Math.min(v, Math.sqrt((l / 3.6) ** 2 + 2 * b * Math.max(0, s - this.s - 15)));
    if (this.stopNow) v = Math.min(v, Math.sqrt(2 * b * .86 * Math.max(0, this.distance - .25)));
    return v;
  }
  /** Speed the driver should be braking to, km/h. */
  get target() { return Math.floor(this.safe(this.train.perf.serviceBrake * .75) * 3.6); }
  get aspect() { return this.signals.find(x => x.s > this.s - 1)?.aspect ?? 'green'; }
  private updateSignals() {
    for (let i = this.signals.length - 1; i >= 0; i--) {
      const g = this.signals[i];
      if (g.exitOf >= 0) g.aspect = g.exitOf < this.next ? 'green' : 'red';
      else g.aspect = this.signals[i + 1]?.aspect === 'red' ? 'yellow' : 'green';
    }
  }
  private drive(dt: number) {
    const p = this.train.perf, st = this.stopNow; if (!st) { this.lever = -.5; return; }
    if (this.atPlatform) {
      this.lever = -.4; const i = st.side < 0 ? 0 : 1;
      if (!this.doorWant[i] && this.doors[i] === 0 && this.dwell === 0) this.toggleDoors(st.side);
      else if (this.doorWant[i] && this.dwell > 14 && (this.time >= st.due - 5 || this.dwell > 60)) this.toggleDoors(st.side);
      return;
    }
    if (!this.doorsClosed) { this.lever = -.4; return; }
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
    this.lever += Math.max(-6 * dt, Math.min(6 * dt, want - this.lever)); if (!k && y.cruise !== null && this.lever < 0 && this.v > .05) this.lever = 0;
  }
  /** Metres the train still runs if the service brake is held from this moment. */
  brakingDistance() {
    const p = this.train.perf, y = this.sys, rate = p.jerk / Math.max(p.accel, .1), dt = .1; let v = this.v, e = this.effort, d = 0;
    for (let i = 0; i < 900 && v > .01; i++) {
      e = Math.max(-1, e - rate * dt); const k = v * 3.6, g = G * this.route.gradient(Math.max(10, Math.min(this.route.length - 10, this.s + d - this.length / 2)));
      let a = e > 0 ? e * Math.min(p.accel, p.powerW * .85 / (p.massKg * Math.max(v, 1))) : e * p.serviceBrake * (y.dynamic ? 1 : .82); if (y.wet && !y.sand && e < -.75 && v > 3) a *= .6;
      const w = Math.max(0, v + (a - g * y.way - .012 - .00012 * k - .0000045 * k * k) * dt); d += (v + w) / 2 * dt; v = w;
    }
    return d;
  }
  step(dt: number) {
    dt = Math.min(dt, .1); this.time += dt; this.sys.step(dt); if (this.auto) this.drive(dt); else if (this.pedal !== null) this.follow(dt);
    const p = this.train.perf, stopped = this.v < .02;
    for (const i of [0, 1] as const) {
      const was = this.doors[i]; this.doors[i] = Math.max(0, Math.min(1, was + (this.doorWant[i] ? dt / 2.2 : -dt / 2.6)));
      if (this.doorWant[i] && this.doors[i] === 1 && this.atPlatform && (this.stopNow!.side < 0 ? 0 : 1) === i) { this.dwell += dt; if (this.dwell >= 12 && this.dwell - dt < 12) this.emit('doorsReady'); }
      if (was > 0 && this.doors[i] === 0) this.served();
    }
    // Effort requested, with traction locked out while a door is open or in emergency braking.
    let want = this.lever; if (Math.abs(want) < .04) want = 0;
    const y = this.sys; if (y.cruise !== null && want >= 0) want = Math.max(-.6, Math.min(1, (y.cruise / 3.6 - this.v) * .8 + .12));
    if (want > 0 && !y.canPull) want = 0; if (y.parking && this.v < 3 && want > -.6) want = -.6;
    if (this.finished && want > 0) want = 0; if (want > 0) want = Math.min(want, Math.max(0, ((y.way < 0 ? 20 : p.maxSpeedKmh) - this.v * 3.6) * .4)); // motors fade out at top speed, 20 km/h in reverse
    const rate = (this.emergency ? 2.2 : p.jerk) / Math.max(p.accel, .1); const goal = this.emergency || y.tripped ? -1 : want;
    this.effort += Math.max(-rate * dt, Math.min(rate * dt, goal - this.effort));
    const g = G * this.route.gradient(Math.max(10, this.s - this.length / 2)), kmh = this.v * 3.6;
    const drag = this.v > 0 ? .012 + .00012 * kmh + .0000045 * kmh * kmh : 0;
    let a = this.effort > 0 ? this.effort * Math.min(p.accel, p.powerW * .85 / (p.massKg * Math.max(this.v, 1))) : this.effort * (this.emergency ? p.emergencyBrake : p.serviceBrake * (y.dynamic ? 1 : .82));
    y.slipping = y.wet && !y.sand && (this.effort > .55 && this.v < 11 || this.effort < -.75 && this.v > 3); if (y.slipping) a *= .6;
    if (stopped && this.effort <= 0) { a = 0; this.v = this.effort < -.05 || Math.abs(g) < .03 ? 0 : this.v; } // holding brake
    else { a -= g * y.way * (this.v > 0 || this.effort > 0 ? 1 : 0) + drag; }
    const v1 = Math.max(0, this.v + a * dt); this.accel = (v1 - this.v) / dt; const s0 = this.s; this.s += y.way * (this.v + v1) / 2 * dt; this.v = v1;
    if (y.way > 0) for (const x of this.signals) if (x.s > s0 && x.s <= this.s) { if (x.aspect === 'red') this.emit('spad'); y.signal(x.aspect); }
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
    const st = this.stopNow; if (!st || !this.atPlatform || !this.doorsClosed) return;
    if (this.dwell < 5) { this.dwell = 0; return; }
    st.state = 'served'; this.score += Math.abs(st.error ?? 9) < 1 ? 2 : 0; this.dwell = 0; this.next++; this.updateSignals();
    if (this.next >= this.stops.length) { this.finished = true; this.emit('end', st); } else this.emit('depart', st);
  }
}
export const stopMargin = MARGIN;
