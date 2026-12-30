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

/** Where in each recording the train ran at a given speed, and the pulse frequency heard there. */
const AT = {
  pull: { t: [[0, 0], [.05, .25], [.155, .45], [.295, .62], [.49, .8], [.784, 1.05], [1.02, 1.2], [1.2, 1.3], [2.9, 3], [5.1, 5.2], [6, 6], [10, 10.1], [13, 12.8]] as [number, number][], f: [[0, 300], [.25, 322], [.45, 368], [.62, 430], [.8, 516], [1.05, 645], [1.2, 750], [1.3, 828], [3, 880], [5.2, 945], [6, 1000], [10.1, 1003]] as [number, number][] },
  brake: { t: [[0, 11.15], [1.2, 10.05], [3.46, 6.4], [5.3, 1.4], [6, .75], [30, .75]] as [number, number][], f: [[0, 1000], [1.4, 957], [6.4, 897], [10.05, 828], [11.2, 300]] as [number, number][] },
};
const HOP = .055, LEN = HOP * 2, WIN = Float32Array.from({ length: 65 }, (_, i) => .5 - .5 * Math.cos(i / 64 * 2 * Math.PI));
/** The inverter's voice out of a recording of the real train (tools/sound/voice.py leaves the cab and the hiss behind), read at the speed of this one: short overlapping pieces, taken from where that train ran as fast. It is the machine's own voice, but it goes wherever the driver goes. */
class Reel {
  private next = 0; private pos = -1; private g: GainNode; private d: Float32Array; private r: number;
  constructor(private ctx: BaseAudioContext, dest: AudioNode, private b: AudioBuffer, private at: { t: [number, number][]; f: [number, number][] }) { this.g = ctx.createGain(); this.g.gain.value = 0; this.g.connect(dest); this.d = b.getChannelData(0); this.r = b.sampleRate; }
  tick(now: number, v: number, dop: number, a: number) {
    this.g.gain.setTargetAtTime(a, now, .03); if (a < .004) { this.next = 0; this.pos = -1; return; }
    if (this.next < now) this.next = now + .015;
    while (this.next < now + .13) {
      const want = curve(this.at.t, v), slack = v < 1.4 ? .1 : v < 6 ? .3 : .55; let p = this.pos;
      // run on while the piece still fits this speed, else go back to a place that joins in step
      if (p < 0) p = want; else if (Math.abs(p - want) > slack) p = this.join(p, want + (Math.random() - .5) * slack);
      p = Math.max(0, Math.min(this.b.duration - LEN * 1.4, p)); const rate = Math.max(.7, Math.min(1.4, pulse(v) / curve(this.at.f, p))) * dop, s = this.ctx.createBufferSource(), w = this.ctx.createGain();
      s.buffer = this.b; s.playbackRate.value = rate; w.gain.value = 0; w.gain.setValueCurveAtTime(WIN, this.next, LEN); s.connect(w).connect(this.g); s.start(this.next, p, LEN * rate + .02); s.stop(this.next + LEN + .005); this.pos = p + HOP * rate; this.next += HOP;
    }
  }
  /** The place near `to` that looks most like what follows at `from`. */
  private join(from: number, to: number) {
    const { d, r } = this, n = Math.round(.018 * r), k = Math.round(.014 * r), a = Math.round(from * r), b = Math.round(to * r); if (a < 0 || a + n >= d.length || b - k < 0 || b + k + n >= d.length) return Math.max(0, to); let best = -1e9, at = 0;
    for (let i = -k; i <= k; i++) { let c = 0, e = 1e-6; for (let j = 0; j < n; j += 2) { const y = d[b + i + j]; c += d[a + j] * y; e += y * y; } c /= Math.sqrt(e); if (c > best) { best = c; at = i; } } return (b + at) / r;
  }
}

interface Voice { o: OscillatorNode; g: GainNode; /** Slow wandering of its level: the sound reaches the ear by many ways. */ w: number }
export class Inverter {
  private part: Voice[] = []; private twin: Voice[] = []; private step: Voice[] = []; /** How hard the motors work, as heard: quick to come, slow to go. */ load = 0; private owed = 0; private mix = 0; private reel: { pull: Reel; brake: Reel } | null = null; private sync = false; private out: GainNode; private tone: BiquadFilterNode; private grit: GainNode; private gritF: BiquadFilterNode; private body: GainNode; private bodyF: BiquadFilterNode; private hiss: GainNode; private beat: OscillatorNode; private beatG: GainNode; private roar: { f: BiquadFilterNode; g: GainNode }[] = []; private cog: Voice; private cogF: BiquadFilterNode; private wob = 0; private nodes: AudioScheduledSourceNode[] = [];
  constructor(ctx: BaseAudioContext, dest: AudioNode, noise: AudioBuffer) {
    this.out = ctx.createGain(); this.tone = ctx.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.frequency.value = 7000; this.tone.Q.value = .3; this.tone.connect(this.out).connect(dest);
    const v = (): Voice => { const o = ctx.createOscillator(), g = ctx.createGain(); g.gain.value = 0; o.connect(g).connect(this.tone); o.start(); this.nodes.push(o); return { o, g, w: 0 }; };
    this.part = PART.map(v); this.twin = [0, 2, 6].map(v); this.step = STEP.map(v);
    // steel: the pull of the motors is never even, so everything they sound beats with their turning
    this.beat = ctx.createOscillator(); this.beat.type = 'triangle'; this.beatG = ctx.createGain(); this.beatG.gain.value = 0; this.beat.connect(this.beatG).connect(this.out.gain); this.beat.start(); this.nodes.push(this.beat);
    // the teeth of the gears, rough rather than pure
    { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sawtooth'; g.gain.value = 0; this.cogF = ctx.createBiquadFilter(); this.cogF.type = 'bandpass'; this.cogF.Q.value = .9; o.connect(this.cogF).connect(g).connect(this.tone); o.start(); this.nodes.push(o); this.cog = { o, g, w: 0 }; }
    // the magnetic rush under the tones
    const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; this.gritF = ctx.createBiquadFilter(); this.gritF.type = 'bandpass'; this.gritF.Q.value = 1.1; this.grit = ctx.createGain(); this.grit.gain.value = 0; s.connect(this.gritF).connect(this.grit).connect(this.tone);
    // the motors' own body, below 450 Hz the loudest part of the recording, and the cooling air above
    for (let i = 0; i < 4; i++) { const f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'bandpass'; f.Q.value = 16; g.gain.value = 0; s.connect(f).connect(g).connect(this.tone); this.roar.push({ f, g }); }
    this.bodyF = ctx.createBiquadFilter(); this.bodyF.type = 'bandpass'; this.bodyF.Q.value = .8; this.body = ctx.createGain(); this.body.gain.value = 0; s.connect(this.bodyF).connect(this.body).connect(this.tone);
    const h = ctx.createBiquadFilter(); h.type = 'bandpass'; h.frequency.value = 2900; h.Q.value = .45; this.hiss = ctx.createGain(); this.hiss.gain.value = 0; s.connect(h).connect(this.hiss).connect(this.tone); s.start(); this.nodes.push(s);
  }
  /** The recordings of the real train starting and braking. */
  voice(ctx: BaseAudioContext, pull: AudioBuffer, brake: AudioBuffer) { this.reel = { pull: new Reel(ctx, this.tone, pull, AT.pull), brake: new Reel(ctx, this.tone, brake, AT.brake) }; }
  /** `effort` −1…1 as the motors give it, `dop` the shift heard by somebody beside the track. */
  tick(now: number, dt: number, o: { v: number; effort: number; live: boolean; level: number; cut: number; dop: number }) {
    /* thirty times a second is plenty for the ear and light on a tablet */ if ((this.owed += dt) < .028) return; dt = this.owed; this.owed = 0;
    const e = Math.abs(o.effort), v = o.v, run = o.live && e > .03 && (o.effort > 0 || v > .12); const goal = run ? e : 0; this.load += (goal - this.load) * Math.min(1, dt * (goal > this.load ? 11 : v < .12 ? 5 : 3.2)); if (e > .03) this.mix += ((o.effort < 0 ? 1 : 0) - this.mix) * Math.min(1, dt * 6);
    if (this.sync ? v < 9.8 : v > 10.2) this.sync = !this.sync; const f0 = pulse(v) * o.dop, load = Math.min(1, this.load), loud = load < .004 ? 0 : Math.pow(load, .55) * o.level * (this.reel ? 1.35 : 1.25), real = !!this.reel, A = loud * (real ? .42 : 1), N = loud * (real ? .8 : 1), T = .02;
    const put = (x: Voice, f: number, a: number) => { x.w += (Math.random() * 2 - 1) * Math.sqrt(dt) * 2.6 - x.w * Math.min(1, dt * 5); x.o.frequency.setTargetAtTime(f * (1 + x.w * .0011), now, T); x.g.gain.setTargetAtTime(a * Math.exp(x.w * .42), now, T); };
    if (this.reel) { const far = Math.max(0, Math.min(1, (13 - v) / 4)); this.reel.pull.tick(now, v, o.dop, loud * (1 - this.mix) * far * (1 - .3 * Math.max(0, Math.min(1, (v - 4) / 4)))); this.reel.brake.tick(now, v, o.dop, loud * this.mix * Math.max(0, Math.min(1, (11 - v) / 5)) * (v < 2.2 ? 1.5 : 1)); }
    this.wob += (Math.random() * 2 - 1) * Math.sqrt(dt) * 2 - this.wob * Math.min(1, dt * 3); this.beat.frequency.setTargetAtTime(Math.max(5, Math.min(46, 7 + v * 3.8)) * (1 + this.wob * .05), now, .05); this.beatG.gain.setTargetAtTime(Math.min(.34, (.13 + .13 * this.mix + this.wob * .05) * (v < 3 ? 1.3 : 1)), now, .05);
    this.cog.o.frequency.setTargetAtTime(Math.max(20, 43 * v * o.dop), now, T); this.cogF.frequency.setTargetAtTime(Math.max(60, 95 * v), now, .05); this.cog.g.gain.setTargetAtTime(N * .011 * Math.min(1, v / 5) * Math.exp(this.wob * .5), now, .05);
    // the last metres of the brake: air and iron rasping round the pulses
    const last = this.mix * Math.max(0, Math.min(1, (3.6 - v) / 1.6)) * Math.min(1, v / .35); [3, 4, 4.5, 5].forEach((q, i) => { this.roar[i].f.frequency.setTargetAtTime(f0 * q, now, T); this.roar[i].g.gain.setTargetAtTime(N * last * [.09, .1, .06, .08][i] * Math.exp(this.wob * .4), now, .04); });
    // light running leaves the high multiples weak
    this.part.forEach((x, i) => { const n = PART[i], a = this.sync ? 0 : (gain(PULL, v, i) * (1 - this.mix) + gain(BRAKE, v, i) * this.mix) * Math.pow(load, n * .3); put(x, f0 * n, a * A); });
    this.twin.forEach((x, j) => { const i = [0, 2, 6][j], a = this.sync ? 0 : gain(PULL, v, i) * .5; put(x, f0 * PART[i] * (1.0035 + .0011 * j), a * A); }); // the second motor bogie, a hair off
    const far = Math.max(0, 1 - Math.max(0, v - 12) / 14); this.step.forEach((x, i) => put(x, Math.max(40, STEP[i][0] * v * o.dop), this.sync ? Math.pow(10, STEP[i][1] / 20) * A * far * (real ? .5 : 1) : 0));
    this.gritF.frequency.setTargetAtTime((this.sync ? 420 + v * 38 : f0 * 1.25), now, .04); this.grit.gain.setTargetAtTime(N * .013 * Math.min(1, .35 + v / 6), now, .04); // it gives way to the motor recordings, which start at 4 m/s
    const own = 1 - .5 * Math.max(0, Math.min(1, (v - 4) / 4)); this.bodyF.frequency.setTargetAtTime(120 + Math.min(v, 8) * 22, now, .05); this.body.gain.setTargetAtTime(N * own * (.2 + .1 * this.mix) * Math.min(1, .5 + v / 5), now, .05); this.hiss.gain.setTargetAtTime(N * own * (.03 + .02 * this.mix), now, .05);
    this.tone.frequency.setTargetAtTime(o.cut, now, .1);
  }
  dispose() { for (const n of this.nodes) try { n.stop(); } catch { /* ended */ } this.out.disconnect(); }
}
