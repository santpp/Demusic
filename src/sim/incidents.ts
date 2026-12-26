import type { Sim } from './sim';

export type Trouble = { kind: 'door'; stop: number } | { kind: 'signal'; sig: number } | { kind: 'breaker'; s: number } | { kind: 'works'; a: number; b: number; v: number };
/** Things that go wrong on a journey, spread along the way so that two never come together. */
export class Incidents {
  readonly plan: Trouble[] = []; /** The door that will not lock at this stop. */ door: 'stuck' | 'isolating' | null = null; /** Doors taken out of use. */ isolated = 0; private tries = 0; private t = 0; private hold = -1; private holdT = 0; readonly radio: string[] = []; solved = 0;
  constructor(private sim: Sim, seed: number) {
    let a = (seed % 2147483646) + 1; const r = () => ((a = (a * 16807) % 2147483647) / 2147483647); r(); r();
    const s = sim, from = s.next, legs = s.stops.length - 1 - from; if (legs < 1) return;
    const kinds: Trouble['kind'][] = ['door', 'signal', 'works', 'breaker']; for (let i = kinds.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
    const n = Math.min(legs, Math.max(1, Math.round(legs / 4.5))); // about one every four or five stations
    for (let k = 0; k < n; k++) {
      const leg = from + Math.floor((k + .15 + r() * .7) * legs / n), p = s.stops[leg], q = s.stops[leg + 1]; if (!q) continue; const L = q.stop - p.stop;
      for (let t = 0; t < 4; t++) { // the first kind that fits this stretch
        const kind = kinds[(k + t) % 4];
        if (kind === 'door') { if (leg === from || this.plan.filter(p => p.kind === 'door').length > 1) continue; this.plan.push({ kind, stop: leg }); break; }
        if (kind === 'signal') { const g = s.signals.findIndex(x => x.exitOf < 0 && x.s > p.stop + 900 && x.s < q.stop - s.length - 40); if (g < 0) continue; this.plan.push({ kind, sig: g }); break; }
        if (kind === 'works') { const len = 300 + r() * 300, a0 = p.stop + 900 + r() * Math.max(0, L - 1900 - len - s.length); if (L < 2300 + s.length || s.route.metro || s.route.tunnel(a0) || s.route.tunnel(a0 + len) || s.route.tunnel(a0 - 700)) continue; this.plan.push({ kind, a: a0, b: a0 + len, v: r() < .5 ? 30 : 50 }); break; }
        if (L < (s.route.metro ? 600 : 1500)) continue; this.plan.push({ kind: 'breaker', s: p.stop + L * (.35 + r() * .2) }); break;
      }
    }
    for (const x of this.plan) if (x.kind === 'works') s.works.push(x); else if (x.kind === 'signal') s.signals[x.sig].held = true;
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
    for (const x of this.plan) if (x.kind === 'breaker' && s.s > x.s && s.v > 8) { this.plan.splice(this.plan.indexOf(x), 1); s.sys.breaker = false; s.sys.cruise = null; this.solved++; this.radio.push('The main breaker has opened. Close it to get power back'); break; }
    // a signal held at danger clears about 40 s after the train has drawn up to it
    const i = s.signals.findIndex(g => g.held && g.s > s.s - 1), g = s.signals[i]; if (!g || g.s - s.s > 1500) return;
    if (this.hold !== i) { this.hold = i; this.holdT = 0; this.radio.push('Signal at danger ahead. Stop before it and wait'); }
    if (s.v < .05 && g.s - s.s < 250 && (this.holdT += dt) > 40) { g.held = false; this.solved++; s.updateSignals(); this.radio.push('The signal has cleared'); }
  }
  /** Permission to pass a held signal, given by the control room once the train has waited beside it. */
  permit() { const g = this.sim.signals.find(x => x.s > this.sim.s - 1); if (!g || g.aspect !== 'red') return 'The next signal is not at danger'; if (g.exitOf >= 0) return 'Finish at this station first'; if (this.sim.v > .05 || g.s - this.sim.s > 60) return 'Stop within 60 m of the signal first'; if (this.holdT < 15) return 'The control room asks you to wait'; return null; }
}
