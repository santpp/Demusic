import type { Sim } from './sim';

export type Trouble = { kind: 'door'; stop: number } | { kind: 'signal'; sig: number } | { kind: 'breaker' | 'motor' | 'air'; s: number } | { kind: 'ill'; stop: number } | { kind: 'train'; sig: number } | { kind: 'wind'; a: number; b: number; v: number } | { kind: 'slick'; a: number; b: number } | { kind: 'works'; a: number; b: number; v: number };
/** Things that go wrong on a journey, spread along the way so that two never come together. */
export class Incidents {
  readonly plan: Trouble[] = []; /** The door that will not lock at this stop. */ door: 'stuck' | 'isolating' | null = null; /** Doors taken out of use. */ isolated = 0; private tries = 0; private t = 0; private hold = -1; private holdT = 0; readonly radio: string[] = []; solved = 0;
  /** Share of the motors that work. */ motors = 1; private reset = false; /** The compressor has tripped. */ air = false; /** Seconds until help reaches a passenger who is ill. */ ill = 0; private told = new Set<Trouble>(); private wait = 0;
  constructor(private sim: Sim, seed: number) {
    let a = (seed % 2147483646) + 1; const r = () => ((a = (a * 16807) % 2147483647) / 2147483647); r(); r();
    const s = sim, from = s.next, legs = s.stops.length - 1 - from; if (legs < 1) return;
    const kinds: Trouble['kind'][] = ['door', 'signal', 'works', 'breaker', 'motor', 'air', 'ill', 'train', 'wind', 'slick']; for (let i = kinds.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
    const n = Math.min(legs, Math.max(1, Math.round(legs / 3.6))); // about one every three or four stations
    for (let k = 0; k < n; k++) {
      const leg = from + Math.floor((k + .15 + r() * .7) * legs / n), p = s.stops[leg], q = s.stops[leg + 1]; if (!q) continue; const L = q.stop - p.stop;
      for (let t = 0; t < kinds.length; t++) { // the first kind that fits this stretch
        const kind = kinds[(k + t) % kinds.length], out = !s.route.metro, open = (x: number) => !s.route.covered(x); if (t && this.plan.some(p => p.kind === kind)) continue;
        if (kind === 'door') { if (leg === from || this.plan.filter(p => p.kind === 'door').length > 1) continue; this.plan.push({ kind, stop: leg }); break; }
        if (kind === 'ill') { if (leg === from) continue; this.plan.push({ kind, stop: leg }); break; }
        if (kind === 'signal' || kind === 'train') { const g = s.signals.findIndex(x => x.exitOf < 0 && x.s > p.stop + 900 && x.s < q.stop - s.length - 40); if (g < 0) continue; this.plan.push({ kind, sig: g }); break; }
        if (kind === 'works') { const len = 300 + r() * 300, a0 = p.stop + 900 + r() * Math.max(0, L - 1900 - len - s.length); if (L < 2300 + s.length || s.route.metro || s.route.tunnel(a0) || s.route.tunnel(a0 + len) || s.route.tunnel(a0 - 700)) continue; this.plan.push({ kind, a: a0, b: a0 + len, v: r() < .5 ? 30 : 50 }); break; }
        if (L < (s.route.metro ? 600 : 1500)) continue; if (kind === 'wind') { const a0 = p.stop + 1700 + r() * 400, b0 = Math.min(a0 + 3500, q.stop - 700); if (!out || b0 - a0 < 1200 || !open(a0) || !open((a0 + b0) / 2) || !open(b0) || s.route.limit((a0 + b0) / 2) <= 90) continue; this.plan.push({ kind, a: a0, b: b0, v: 80 }); break; }
        if (kind === 'slick') { if (!out || !open(q.stop - 800) || !open(q.stop - 400)) continue; this.plan.push({ kind, a: q.stop - 1000, b: q.stop + 5 }); break; }
        this.plan.push({ kind, s: p.stop + L * (.3 + r() * .2) }); break;
      }
    }
    for (const x of this.plan) if (x.kind === 'works') s.works.push(x); else if (x.kind === 'wind') s.works.push({ a: x.a, b: x.b, v: x.v, order: true }); else if (x.kind === 'signal' || x.kind === 'train') s.signals[x.sig].held = true;
  }
  /** Called when the leaves meet; false while one of them has not locked. */
  shut() {
    if (this.door === 'isolating') return false; const x = this.plan.find(p => p.kind === 'door' && p.stop === this.sim.next); if (!x || this.isolated) return true;
    if (this.door === 'stuck' && ++this.tries >= 1) { this.fixed('Door locked'); this.plan.splice(this.plan.indexOf(x), 1); return true; }
    if (!this.door) { this.door = 'stuck'; this.radio.push('A door has not locked. Open and close again, or isolate it'); } return false;
  }
  isolate() { if (this.door !== 'stuck') return 'No door to isolate'; if (this.sim.doors[0] + this.sim.doors[1] > 0) return 'Close the doors first'; this.door = 'isolating'; this.t = 12; return null; }
  private fixed(t: string) { this.door = null; this.tries = 0; this.solved++; this.radio.push(t); }
  step(dt: number) {
    const s = this.sim;
    if (this.door === 'isolating' && (this.t -= dt) <= 0) { this.isolated++; this.plan.splice(this.plan.findIndex(p => p.kind === 'door' && p.stop === s.next), 1); this.fixed('Door out of use. You can leave'); s.locked(); }
    for (const x of this.plan) {
      if (x.kind === 'breaker' || x.kind === 'motor' || x.kind === 'air') {
        if (s.s < x.s || s.v < 8) continue; this.plan.splice(this.plan.indexOf(x), 1); this.wait = 0;
        if (x.kind === 'breaker') { s.sys.breaker = false; s.sys.cruise = null; this.solved++; this.radio.push('The main breaker has opened. Close it to get power back'); }
        else if (x.kind === 'motor') { this.motors = .5; this.reset = false; this.radio.push('Half of the motors have failed. Open and close the main breaker to reset them'); }
        else { this.air = true; s.sys.compressor = false; this.radio.push('The compressor has stopped. Switch it on before the air runs low'); }
        break;
      }
      if (x.kind === 'ill' && x.stop === s.next && s.dwell > 5 && !s.riders.exchanging) { this.plan.splice(this.plan.indexOf(x), 1); this.ill = 45; this.radio.push('A passenger is ill. Keep the doors open until help arrives'); break; }
      if ((x.kind === 'wind' || x.kind === 'slick') && !this.told.has(x) && s.s > x.a - (x.kind === 'wind' ? 1500 : 500)) { this.told.add(x); this.radio.push(x.kind === 'wind' ? `Strong wind ahead. Do not go over ${x.v} km/h for ${((x.b - x.a) / 1000).toFixed(1)} km` : 'Slippery rails before the next station. Brake early and use sand'); }
      if ((x.kind === 'wind' || x.kind === 'slick') && s.s - (x.kind === 'wind' ? s.length : 0) > x.b) { this.plan.splice(this.plan.indexOf(x), 1); this.solved++; if (x.kind === 'wind') this.radio.push('The wind has dropped. Normal speed again'); break; }
    }
    if (this.ill > 0 && (this.ill -= dt) <= 0) { this.ill = 0; this.solved++; this.radio.push('The passenger is in good hands'); }
    if (this.motors < 1) { if (s.auto && (this.wait += dt) > 12) this.motors = 1; if (!s.sys.breaker) this.reset = true; if (this.reset && s.sys.breaker) this.motors = 1; if (this.motors === 1) { this.solved++; this.radio.push('All motors are working again'); } }
    if (this.air) { if (s.auto && (this.wait += dt) > 12) s.sys.compressor = true; s.sys.mainRes = Math.max(0, s.sys.mainRes - dt * .012); if (s.sys.compressor) { this.air = false; this.solved++; this.radio.push('The compressor is running again'); } }
    // a signal held at danger clears about 40 s after the train has drawn up to it
    const i = s.signals.findIndex(g => g.held && g.s > s.s - 1), g = s.signals[i]; if (!g || g.s - s.s > 1500) return;
    if (this.hold !== i) { this.hold = i; this.holdT = 0; this.radio.push(this.behind(i) ? 'A train has broken down ahead. Stop at the red signal and wait' : 'Signal at danger ahead. Stop before it and wait'); }
    if (s.v < .05 && g.s - s.s < 250 && (this.holdT += dt) > (this.behind(i) ? 75 : 40)) { g.held = false; this.solved++; s.updateSignals(); if (!this.behind(i)) this.radio.push('The signal has cleared'); else { s.works.push({ a: g.s, b: Math.min(g.s + 1200, s.distance + s.s), v: 40, order: true }); this.radio.push('The train ahead is moving again. Follow it at 40 km/h'); } }
  }
  private behind(i: number) { return this.plan.some(p => p.kind === 'train' && p.sig === i); }
  /** Wet leaves, frost or oil on the rails where the train is. */
  get slick() { const s = this.sim.s; return this.plan.some(p => p.kind === 'slick' && s > p.a && s < p.b); }
  /** Permission to pass a held signal, given by the control room once the train has waited beside it. */
  permit() { const g = this.sim.signals.find(x => x.s > this.sim.s - 1); if (!g || g.aspect !== 'red') return 'The next signal is not at danger'; if (g.exitOf >= 0) return 'Finish at this station first'; if (this.sim.v > .05 || g.s - this.sim.s > 60) return 'Stop within 60 m of the signal first'; if (this.behind(this.hold)) return 'There is a train ahead. Wait for it to move'; if (this.holdT < 15) return 'The control room asks you to wait'; return null; }
}
