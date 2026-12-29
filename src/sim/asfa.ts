import type { Sim } from './sim';

/**
 * ASFA Digital, conventional mode, simplified. Balises lie 300 m before a signal and at its foot. Each reading of a restrictive
 * signal has to be acknowledged and starts a speed control. Speeds and distances approximate the published T120 curves.
 * By default the equipment only warns; it brakes the train when `brakes` is on.
 */
const ADVANCE = 300, FOOT = 5, CLEAR = 1800;
export type AsfaInfo = '' | 'Vía libre' | 'Anuncio de parada' | 'Parada' | 'Limitación temporal' | 'Rebase autorizado';
interface Beacon { s: number; sig: number; kind: 'advance' | 'foot' | 'limit' }
export type AsfaSound = 'clear' | 'caution' | 'stop' | 'ack' | 'over' | 'brake';

export class Asfa {
  /** Applies the emergency brake by itself. Off unless the driver chooses it. */
  brakes = false; info: AsfaInfo = ''; /** Speed being supervised now, km/h. */ control: number | null = null; ackLeft = 0; /** Seconds left of permission to pass a signal at danger. */ override = 0;
  private from = 0; private v0 = 0; private end = 0; private goal = 0; private goalAt = 0; private overT = 0; private list: Beacon[] = []; readonly sounds: AsfaSound[] = [];
  constructor(private sim: Sim) {}
  /** Place the balises. Signals closer together than the advance distance share one stretch. */
  lay() {
    if (this.sim.route.metro) { this.list = this.sim.signals.map((g, i) => ({ s: g.s, sig: i, kind: 'foot' as const })); return; }
    const S = this.sim.signals; this.list = S.flatMap((g, i) => { const prev = S[i - 1]?.s ?? -1e9; return [{ s: Math.max(g.s - ADVANCE, prev + 15), sig: i, kind: 'advance' as const }, { s: g.s - FOOT, sig: i, kind: 'foot' as const }]; });
    for (const l of this.sim.works) if (!l.order) this.list.push({ s: l.a - 700, sig: -1, kind: 'limit' });
    this.list.sort((a, b) => a.s - b.s);
  }
  reset() { this.info = ''; this.control = null; this.ackLeft = this.override = 0; }
  ack() { if (this.ackLeft <= 0) return false; this.ackLeft = 0; this.sounds.push('ack'); return true; }
  /** Permission to pass the next signal at danger, valid for twenty seconds. */
  allow() { this.override = 20; this.info = 'Rebase autorizado'; this.control = 40; this.goal = 40; this.v0 = 40; this.from = this.sim.s; this.goalAt = this.sim.s; this.end = this.sim.s + 400; }
  /** Three seconds as on the train; a little longer while the equipment only warns. */
  private ask() { this.ackLeft = this.brakes ? 3 : 5; }
  private start(info: AsfaInfo, v0: number, goal: number, at: number, end: number) { this.info = info; this.from = this.sim.s; this.v0 = v0; this.goal = goal; this.goalAt = at; this.end = end; }
  private read(b: Beacon) {
    const s = this.sim;
    if (b.kind === 'limit') { const l = s.works.find(w => Math.abs(w.a - 700 - b.s) < 1); if (l) { this.start('Limitación temporal', 120, l.v, l.a, l.b); this.ask(); this.sounds.push('caution'); } return; }
    const g = s.signals[b.sig], a = g.aspect; if (s.route.metro) { if (a === 'yellow') { this.ask(); this.sounds.push('caution'); } else if (a === 'red') { s.passedRed(g); this.trip(); } return; }
    if (b.kind === 'advance') { if (a === 'red') { this.start('Parada', 80, 30, g.s, g.s + 60); this.sounds.push('stop'); this.ask(); } return; }
    if (a === 'green') { if (this.info !== 'Limitación temporal') { this.info = 'Vía libre'; this.control = null; } this.sounds.push('clear'); }
    else if (a === 'yellow') { const same = this.info === 'Anuncio de parada'; if (this.info !== 'Parada') this.start('Anuncio de parada', same ? 100 : 120, 80, this.sim.s + 600, this.sim.s + CLEAR); this.ask(); this.sounds.push('caution'); }
    else if (this.override <= 0) { this.start('Parada', 30, 30, g.s, g.s + 200); this.sounds.push('stop'); s.passedRed(g); this.trip(); }
    else this.override = 0;
  }
  private trip() { if (!this.brakes || !this.sim.sys.asfa || this.sim.auto) return; this.sounds.push('brake'); this.sim.sys.tripped = true; this.sim.setEmergency(); }
  step(dt: number, was: number) {
    const s = this.sim, on = s.sys.asfa && s.sys.battery; this.sounds.length = Math.min(this.sounds.length, 4);
    if (s.sys.way > 0 && s.s > was) for (const b of this.list) if (b.s > was && b.s <= s.s) { if (on) this.read(b); else if (b.kind === 'foot' && s.signals[b.sig].aspect === 'red') { if (this.override > 0) this.override = 0; else s.passedRed(s.signals[b.sig]); } }
    if (this.override > 0 && (this.override -= dt) <= 0 && this.info === 'Rebase autorizado') this.override = 0;
    if (!on) { this.reset(); return; }
    if (s.auto) this.ackLeft = 0; else if (this.ackLeft > 0 && (this.ackLeft -= dt) <= 0) { this.ackLeft = 0; this.trip(); }
    if (this.info && this.info !== 'Vía libre') {
      // a stopping sequence ends when the signal ahead clears while the train waits in the platform
      const g = s.signals.find(x => x.s > s.s - 1); if (s.s > this.end || (this.info === 'Parada' && g && g.aspect !== 'red')) { this.info = ''; this.control = null; }
      else { const k = Math.max(0, Math.min(1, (this.goalAt - s.s) / Math.max(1, this.goalAt - this.from))); this.control = Math.sqrt(this.goal ** 2 + (this.v0 ** 2 - this.goal ** 2) * k); }
    } else this.control = null;
    const over = this.control === null || s.auto ? 0 : s.v * 3.6 - this.control;
    if (over > 3) { if ((this.overT -= dt) <= 0) { this.overT = 1.2; this.sounds.push('over'); } if (over > 8) this.trip(); } else this.overT = 0;
  }
}
