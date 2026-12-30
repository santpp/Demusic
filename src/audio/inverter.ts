// The Civia's traction, played live. Frequencies and levels were measured in recordings of the real train starting and braking:
// the pulse frequency climbs from 300 Hz to 828 Hz in the first metre a second, stretches to 1 kHz and stays there until the motors run in step with it.

/** Pulse frequency by speed, m/s. */
const PULSE: [number, number][] = [[0, 300], [1.2, 828], [2.9, 880], [5.1, 945], [6, 1000], [10, 1003]];
/** Multiples of the pulse frequency that sound, the last ones above what the recordings hold. */
const PART = [1, 1.5, 2, 2.38, 2.57, 2.83, 3, 4, 4.5, 5, 5.5, 6, 7, 8];
/** Their levels in dB by speed: pulling, then braking. */
const PULL: [number, number[]][] = [
  [0, [-42, -60, -58, -62, -60, -64, -60, -65, -71, -72, -74, -76, -78, -80]], [.28, [-42, -55, -52, -58, -59, -60, -58, -66, -69, -65, -66, -70, -72, -74]], [.6, [-41, -56, -51, -61, -61, -62, -61, -61, -68, -56, -66, -64, -66, -70]], [.94, [-44, -59, -55, -71, -69, -69, -58, -57, -64, -54, -62, -61, -64, -67]],
  [1.5, [-41, -64, -52, -75, -73, -75, -46, -49, -59, -55, -68, -60, -63, -66]], [2.1, [-41, -58, -54, -72, -72, -72, -45, -55, -58, -59, -68, -62, -66, -70]], [2.9, [-39, -59, -59, -65, -63, -69, -50, -59, -66, -57, -73, -66, -70, -74]], [3.9, [-39, -61, -65, -66, -62, -61, -58, -57, -70, -66, -78, -72, -76, -80]],
  [4.9, [-39, -64, -69, -62, -61, -61, -65, -65, -67, -63, -82, -76, -80, -84]], [5.9, [-38, -60, -66, -60, -65, -73, -73, -66, -74, -74, -84, -80, -84, -88]], [7.9, [-40, -65, -68, -62, -67, -75, -73, -65, -74, -74, -86, -84, -88, -90]], [10, [-45, -64, -67, -64, -65, -73, -72, -64, -70, -73, -86, -84, -88, -90]],
];
const BRAKE: [number, number[]][] = [
  [0, [-48, -54, -52, -56, -54, -56, -57, -59, -62, -64, -68, -70, -74, -78]], [.52, [-45, -51, -49, -58, -50, -54, -55, -56, -58, -60, -64, -66, -70, -74]], [.94, [-45, -51, -49, -56, -57, -61, -53, -56, -58, -57, -60, -62, -66, -70]], [1.4, [-45, -52, -50, -62, -63, -64, -44, -50, -61, -51, -64, -58, -62, -66]],
  [1.9, [-43, -53, -53, -64, -61, -67, -45, -55, -58, -56, -62, -61, -65, -69]], [2.5, [-43, -56, -53, -63, -52, -64, -44, -56, -61, -57, -60, -63, -67, -71]], [3.1, [-38, -56, -60, -62, -48, -56, -47, -57, -61, -50, -61, -62, -67, -72]], [3.75, [-39, -54, -61, -58, -56, -64, -58, -63, -62, -63, -70, -70, -74, -78]],
  [5, [-42, -54, -58, -58, -58, -66, -56, -61, -63, -67, -76, -74, -78, -82]], [6.3, [-44, -54, -50, -57, -54, -61, -59, -55, -56, -66, -80, -76, -80, -84]], [10, [-42, -58, -54, -55, -60, -65, -60, -62, -65, -64, -84, -80, -84, -88]],
];
/** Tones that follow the speed itself once the pulses run in step with the motors: Hz per m/s, dB. */
const STEP: [number, number][] = [[86, -50], [113, -46], [248, -52], [348, -58]];
const curve = (p: [number, number][], v: number) => { let i = 0; while (i + 2 < p.length && v > p[i + 1][0]) i++; const [a, b] = [p[i], p[i + 1]]; return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (v - a[0]) / (b[0] - a[0]))); };
const gain = (p: [number, number[]][], v: number, n: number) => { let i = 0; while (i + 2 < p.length && v > p[i + 1][0]) i++; const [a, b] = [p[i], p[i + 1]]; return Math.pow(10, (a[1][n] + (b[1][n] - a[1][n]) * Math.max(0, Math.min(1, (v - a[0]) / (b[0] - a[0])))) / 20); };
export const pulse = (v: number) => curve(PULSE, v);

interface Voice { o: OscillatorNode; g: GainNode; /** Slow wandering of its level: the sound reaches the ear by many ways. */ w: number }
export class Inverter {
  private part: Voice[] = []; private twin: Voice[] = []; private step: Voice[] = []; private on = 0; private owed = 0; private mix = 0; private sync = false; private out: GainNode; private tone: BiquadFilterNode; private grit: GainNode; private gritF: BiquadFilterNode; private body: GainNode; private bodyF: BiquadFilterNode; private hiss: GainNode; private nodes: AudioScheduledSourceNode[] = [];
  constructor(ctx: BaseAudioContext, dest: AudioNode, noise: AudioBuffer) {
    this.out = ctx.createGain(); this.tone = ctx.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 7000; this.tone.Q.value = .3; this.tone.connect(this.out).connect(dest);
    const v = (): Voice => { const o = ctx.createOscillator(), g = ctx.createGain(); g.gain.value = 0; o.connect(g).connect(this.tone); o.start(); this.nodes.push(o); return { o, g, w: 0 }; };
    this.part = PART.map(v); this.twin = [0, 2, 6].map(v); this.step = STEP.map(v);
    // the magnetic rush under the tones
    const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; this.gritF = ctx.createBiquadFilter(); this.gritF.type = 'bandpass'; this.gritF.Q.value = 1.1; this.grit = ctx.createGain(); this.grit.gain.value = 0; s.connect(this.gritF).connect(this.grit).connect(this.tone);
    // the motors' own body, below 450 Hz the loudest part of the recording, and the cooling air above
    this.bodyF = ctx.createBiquadFilter(); this.bodyF.type = 'bandpass'; this.bodyF.Q.value = .8; this.body = ctx.createGain(); this.body.gain.value = 0; s.connect(this.bodyF).connect(this.body).connect(this.tone);
    const h = ctx.createBiquadFilter(); h.type = 'bandpass'; h.frequency.value = 2900; h.Q.value = .45; this.hiss = ctx.createGain(); this.hiss.gain.value = 0; s.connect(h).connect(this.hiss).connect(this.tone); s.start(); this.nodes.push(s);
  }
  /** `effort` −1…1 as the motors give it, `dop` the shift heard by somebody beside the track. */
  tick(now: number, dt: number, o: { v: number; effort: number; live: boolean; level: number; cut: number; dop: number }) {
    /* thirty times a second is plenty for the ear and light on a tablet */ if ((this.owed += dt) < .028) return; dt = this.owed; this.owed = 0;
    const e = Math.abs(o.effort), v = o.v, run = o.live && e > .03 && (o.effort > 0 || v > .12); this.on += ((run ? 1 : 0) - this.on) * Math.min(1, dt * (run ? 22 : 9)); this.mix += ((o.effort < 0 ? 1 : 0) - this.mix) * Math.min(1, dt * 12);
    if (this.sync ? v < 9.8 : v > 10.2) this.sync = !this.sync; const f0 = pulse(v) * o.dop, load = .32 + .68 * Math.min(1, e), A = this.on * load * o.level * 1.25, T = .02;
    const put = (x: Voice, f: number, a: number) => { x.w += (Math.random() * 2 - 1) * Math.sqrt(dt) * 2.6 - x.w * Math.min(1, dt * 5); x.o.frequency.setTargetAtTime(f * (1 + x.w * .0011), now, T); x.g.gain.setTargetAtTime(a * Math.exp(x.w * .42), now, T); };
    // light running leaves the high multiples weak
    this.part.forEach((x, i) => { const n = PART[i], a = this.sync ? 0 : (gain(PULL, v, i) * (1 - this.mix) + gain(BRAKE, v, i) * this.mix) * Math.pow(load, n * .3); put(x, f0 * n, a * A); });
    this.twin.forEach((x, j) => { const i = [0, 2, 6][j], a = this.sync ? 0 : gain(PULL, v, i) * .5; put(x, f0 * PART[i] * (1.0035 + .0011 * j), a * A); }); // the second motor bogie, a hair off
    const far = Math.max(0, 1 - Math.max(0, v - 12) / 14); this.step.forEach((x, i) => put(x, Math.max(40, STEP[i][0] * v * o.dop), this.sync ? Math.pow(10, STEP[i][1] / 20) * A * far : 0));
    this.gritF.frequency.setTargetAtTime((this.sync ? 420 + v * 38 : f0 * 1.25), now, .04); this.grit.gain.setTargetAtTime(A * .013 * Math.min(1, .35 + v / 6), now, .04); // it gives way to the motor recordings, which start at 4 m/s
    const own = 1 - .5 * Math.max(0, Math.min(1, (v - 4) / 4)); this.bodyF.frequency.setTargetAtTime(120 + Math.min(v, 8) * 22, now, .05); this.body.gain.setTargetAtTime(A * own * (.2 + .1 * this.mix) * Math.min(1, .5 + v / 5), now, .05); this.hiss.gain.setTargetAtTime(A * own * (.03 + .02 * this.mix), now, .05);
    this.tone.frequency.setTargetAtTime(o.cut, now, .1);
  }
  dispose() { for (const n of this.nodes) try { n.stop(); } catch { /* ended */ } this.out.disconnect(); }
}
