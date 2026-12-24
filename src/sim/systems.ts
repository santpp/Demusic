import type { CabAction, TrainSystems } from '../types';
import type { Sim } from './sim';
const near = (a: number, b: number, d: number) => (Math.abs(b - a) <= d ? b : a + Math.sign(b - a) * d);
const cycle = (n: 0 | 1 | 2) => ((n + 1) % 3) as 0 | 1 | 2;

/** Electrical, air and protection systems. Everything the driver can switch lives here; Sim asks it what the train may do. */
export class Systems implements TrainSystems {
  battery = true; panto = true; pantoUp = 1; breaker = true; compressor = true; compressorRunning = false;
  reverser: 1 | 0 | -1 = 1; parking = false; sand = false; dynamic = true; cruise: number | null = null;
  head: 0 | 1 | 2 = 2; tail = true; cabLight = false; deskLight = true; saloon: 0 | 1 | 2 = 2; wipers: 0 | 1 | 2 = 0; climate = true;
  asfa = true; asfaAlert = false; tripped = false; vigilance = false; vigilanceAlert = false; mainRes = 8.6; slipping = false;
  /** Way the train is actually rolling: forwards or backwards. */
  way: 1 | -1 = 1; wet = false; manualRearm = false; private alertT = 0; private vigT = 0; private lastLever = 0; private lastBrake = 0;
  constructor(private sim: Sim) {}
  /** Everything off, as the train is left overnight. */
  cold() { Object.assign(this, { battery: false, panto: false, pantoUp: 0, breaker: false, compressor: false, reverser: 0, parking: true, head: 0, tail: false, deskLight: false, saloon: 0, climate: false, asfa: false, mainRes: 3.6, manualRearm: true }); }
  ready() { Object.assign(this, { battery: true, panto: true, breaker: true, compressor: true, reverser: 1, parking: false, head: 2, tail: true, saloon: 2, climate: true, tripped: false, manualRearm: false }); }
  get live() { return this.battery && this.pantoUp > .98; }
  get powered() { return this.live && this.breaker; }
  /** What stops the train from pulling away, in the order the driver would fix it. */
  get blocker(): string | null {
    const s = this.sim;
    if (!this.battery) return 'Switch the battery on'; if (!this.panto) return 'Raise the pantograph'; if (this.pantoUp < .98) return 'Pantograph rising'; if (!this.breaker) return 'Close the main breaker';
    if (this.mainRes < 5) return this.compressor ? 'Waiting for air pressure' : 'Switch the compressor on'; if (this.tripped || s.emergency) return 'Rearm the emergency brake'; if (this.reverser === 0) return 'Choose a direction';
    if (this.parking) return 'Release the parking brake'; if (!s.doorsClosed) return 'Close the doors'; return null;
  }
  get canPull() { return this.blocker === null; }
  /** Returns a message when the control can't be used now. */
  use(a: CabAction): string | null {
    const s = this.sim, still = s.v < .05;
    switch (a) {
      case 'battery': if (this.battery && !still) return 'Stop before switching the battery off'; this.battery = !this.battery; if (!this.battery) { this.panto = this.breaker = false; this.cruise = null; } break;
      case 'panto': if (!this.battery) return 'Switch the battery on first'; this.panto = !this.panto; if (!this.panto) this.breaker = false; break;
      case 'breaker': if (!this.breaker && !this.live) return this.battery ? 'Raise the pantograph first' : 'Switch the battery on first'; this.breaker = !this.breaker; break;
      case 'compressor': this.compressor = !this.compressor; break;
      case 'reverser': if (!still) return 'Stop before changing direction'; this.reverser = this.reverser === 1 ? 0 : this.reverser === 0 ? (this.lastWay === 1 ? -1 : 1) : 0; if (this.reverser) this.lastWay = this.way = this.reverser; break;
      case 'parking': this.parking = !this.parking; break;
      case 'dynamic': this.dynamic = !this.dynamic; break;
      case 'cruise': if (this.cruise !== null) this.cruise = null; else if (s.v < 5 / 3.6 || !this.canPull) return 'Get moving before holding a speed'; else { this.cruise = Math.round(s.v * 3.6); if (s.lever < 0) s.lever = 0; } break;
      case 'lights': this.head = cycle(this.head); break;
      case 'tail': this.tail = !this.tail; break;
      case 'cabLight': this.cabLight = !this.cabLight; break;
      case 'deskLight': this.deskLight = !this.deskLight; break;
      case 'saloon': this.saloon = cycle(this.saloon); break;
      case 'wipers': this.wipers = cycle(this.wipers); break;
      case 'climate': this.climate = !this.climate; break;
      case 'asfa': if (!this.battery) return 'Switch the battery on first'; this.asfa = !this.asfa; this.asfaAlert = false; break;
      case 'asfaAck': this.asfaAlert = false; break;
      case 'rearm': if (!still) return 'Stop before rearming'; if (s.lever > 0) return 'Move the lever out of power first'; this.tripped = s.emergency = false; break;
      case 'vigilance': this.vigilance = !this.vigilance; this.pedal(); break;
      case 'pedal': this.pedal(); break;
      case 'emergency': s.setEmergency(); break;
    }
    return null;
  }
  setWay(w: 1 | 0 | -1) { if (this.sim.v > .05) return 'Stop before changing direction'; this.reverser = w; if (w) this.lastWay = this.way = w; return null; }
  private lastWay: 1 | -1 = 1;
  private pedal() { this.vigT = 0; this.vigilanceAlert = false; }
  /** Passing a signal at caution or danger. Returns true when the brakes must go in. */
  signal(aspect: string) { if (!this.asfa || !this.battery || this.sim.auto) return false; if (aspect === 'red') return true; if (aspect === 'yellow') { this.asfaAlert = true; this.alertT = 0; } return false; }
  step(dt: number) {
    const s = this.sim; this.pantoUp = near(this.pantoUp, this.panto ? 1 : 0, dt / 4.5);
    if (this.breaker && !this.live) this.breaker = false;
    const low = this.mainRes < 7.6, run = this.compressor && this.powered && (this.compressorRunning ? this.mainRes < 9 : low); this.compressorRunning = run; if (run) this.mainRes += dt * .11;
    const br = Math.max(0, -s.effort); if (br > this.lastBrake) this.mainRes -= (br - this.lastBrake) * .22; this.lastBrake = br; this.mainRes = Math.max(0, this.mainRes - dt * .0006);
    if (s.emergency && this.manualRearm) this.tripped = true;
    if (!this.battery && s.v > 0) s.setEmergency(); if (this.mainRes < 4.2 && s.v > 0) s.setEmergency();
    if (s.auto) { this.asfaAlert = this.vigilanceAlert = false; this.cruise = null; return; }
    if (this.asfaAlert) { this.alertT += dt; if (this.alertT > 5) { this.asfaAlert = false; s.setEmergency(); } }
    if (this.vigilance && s.v > .5) { if (Math.abs(s.lever - this.lastLever) > .01) this.pedal(); this.vigT += dt; if (this.vigT > 30) this.vigilanceAlert = true; if (this.vigT > 35) { this.pedal(); s.setEmergency(); } } else this.pedal();
    this.lastLever = s.lever; if (this.cruise !== null && (s.lever < -.04 || s.emergency || !this.canPull)) this.cruise = null;
  }
}
