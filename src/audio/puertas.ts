// The Civia's doors closing and Renfe's jingle on board, both played live. Pitches, rhythm and levels were measured in recordings the player made;
// the crowd, the ventilation and the rolling train in them are left out.

const noises = new WeakMap<BaseAudioContext, AudioBuffer>();
const noise = (c: BaseAudioContext) => { let b = noises.get(c); if (!b) { b = c.createBuffer(1, c.sampleRate * 3, c.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; noises.set(c, b); } return b; };
const amp = (db: number) => Math.pow(10, db / 20), rnd = (a: number) => (Math.random() * 2 - 1) * a;

/** When the leaves meet and lock, seconds after the order: the leaves on screen take as long. */
export const SHUT = 2.6;
/** Buzzer, second beeper, leaves running, rubber edges meeting, bolt. Returns a way to cut it short when somebody holds the door. */
export function closeDoors(c: BaseAudioContext, to: AudioNode, at: number) {
  const out = c.createGain(), src: AudioScheduledSourceNode[] = [], end = SHUT + .5; out.gain.value = .88; out.connect(to);
  const osc = (f: number, a: number, b: number, g: GainNode) => { const o = c.createOscillator(); o.frequency.value = f; o.connect(g).connect(out); o.start(a); o.stop(b); src.push(o); };
  /** One beep: swells in, holds, drops. */
  const beep = (f: number, t: number, len: number, up: number, down: number, v: number) => { const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(v, t, up / 3); g.gain.setValueAtTime(v, t + len - down); g.gain.linearRampToValueAtTime(0, t + len); osc(f, t, t + len + .01, g); };
  for (let t = 0; t < end; t += .1605) { const v = amp(-13 + rnd(.6)); beep(1448.6, at + t, .104, .034, .022, v); beep(2897.2, at + t, .104, .03, .022, v * amp(-31)); beep(4345.8, at + t, .1, .03, .02, v * amp(-40)); }
  for (let t = .06; t < end - .2; t += .53) { beep(2833.5, at + t, .3, .05, .06, amp(-22)); beep(1901.9, at + t, .28, .06, .06, amp(-35)); }
  /** Noise in one band: points of time and level in dB. */
  const hiss = (type: BiquadFilterType, f: number, q: number, p: [number, number][]) => { const s = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain(), a = at + p[0][0], z = at + p[p.length - 1][0]; s.buffer = noise(c); s.loop = true; k.type = type; k.frequency.value = f; k.Q.value = q; g.gain.setValueAtTime(amp(p[0][1]), a); for (const [t, db] of p.slice(1)) g.gain.exponentialRampToValueAtTime(amp(db), at + t); s.connect(k).connect(g).connect(out); s.start(a, Math.random() * 2); s.stop(z + .02); src.push(s); };
  // leaves running along their rail: motor and rollers, hardly louder than the buzzer's echo
  const run = c.createGain(); run.gain.setValueAtTime(.0001, at + .25); run.gain.exponentialRampToValueAtTime(amp(-40), at + .5); run.gain.setValueAtTime(amp(-40), at + SHUT - .4); run.gain.exponentialRampToValueAtTime(.0001, at + SHUT); const m = c.createOscillator(); m.type = 'triangle'; m.frequency.setValueAtTime(120, at + .25); m.frequency.linearRampToValueAtTime(265, at + .7); m.frequency.setValueAtTime(265, at + SHUT - .6); m.frequency.linearRampToValueAtTime(140, at + SHUT); m.connect(run).connect(out); m.start(at + .25); m.stop(at + SHUT + .05); src.push(m);
  hiss('bandpass', 420, .7, [[.25, -70], [.5, -36], [SHUT - .35, -33], [SHUT, -60]]);
  // the leaf leaves its pocket: a short dry knock
  const c0 = SHUT - .74 + rnd(.04); hiss('bandpass', 700, .6, [[c0, -60], [c0 + .02, -3], [c0 + .05, -8], [c0 + .15, -50]]); hiss('bandpass', 4200, .7, [[c0, -60], [c0 + .015, -26], [c0 + .06, -30], [c0 + .16, -60]]); hiss('lowpass', 260, .7, [[c0, -50], [c0 + .025, 0], [c0 + .07, -7], [c0 + .22, -50]]);
  // rubber edges pressed together, then the bolt and the blow through the body
  const b0 = SHUT - .12; hiss('bandpass', 3600, .45, [[b0, -60], [b0 + .03, -19], [b0 + .1, -21], [b0 + .16, -27], [b0 + .28, -38], [b0 + .4, -66]]); hiss('bandpass', 1300, .7, [[b0, -60], [b0 + .03, -7], [b0 + .12, -9], [b0 + .19, -19], [b0 + .27, -16], [b0 + .37, -55]]); hiss('lowpass', 300, .7, [[b0, -50], [b0 + .03, 1], [b0 + .1, 2], [b0 + .2, -7], [b0 + .36, -50]]);
  const k = amp(rnd(1.2)); for (const [f, db, tau] of [[154, -13, .045], [184, -11, .05], [274, -17, .04], [361, -18, .035], [436, -17, .03], [584, -22, .03], [68, -14, .06]] as const) { const g = c.createGain(), t = at + SHUT; g.gain.setValueAtTime(0, t - .006); g.gain.linearRampToValueAtTime(amp(db) * k, t + .004); g.gain.setTargetAtTime(0, t + .008, tau); osc(f * (1 + rnd(.01)), t - .006, t + .4, g); }
  hiss('lowpass', 420, .6, [[SHUT - .02, -50], [SHUT + .005, -9], [SHUT + .04, -14], [SHUT + .16, -55]]); hiss('bandpass', 700, 1.2, [[SHUT + .09, -60], [SHUT + .12, -22], [SHUT + .2, -52]]);
  const off = setTimeout(() => out.disconnect(), (end + 1) * 1000 + Math.max(0, at - c.currentTime) * 1000);
  return () => { const t = c.currentTime; clearTimeout(off); out.gain.setTargetAtTime(0, t, .03); for (const s of src) try { s.stop(t + .2); } catch { /* over */ } setTimeout(() => out.disconnect(), 400); };
}

/** Renfe's jingle, E G C D E over C, then C and G: onset, pitch, level, seconds to fall 20 dB, and how much of the mallet's knock. The first C is almost buried by the train in the recording, so its level is that of its neighbours. */
const JINGLE: [number, number, number, number, number][] = [[0, 329.63, -18, .62, -13], [.25, 392, -13.5, .75, -22], [.5, 523.25, -16.5, .75, -24], [.75, 587.33, -17, .8, -24], [1.18, 659.26, -17.5, .9, -24], [1.18, 523.25, -25, .9, -40], [1.66, 523.25, -19.5, 1.2, -26], [1.66, 392, -25, .9, -40], [1.92, 392, -17, 1.1, -24], [1.92, 329.63, -23, 1.1, -40]];
export const JINGLE_LENGTH = 2.9;
export function playJingle(c: BaseAudioContext, to: AudioNode, at: number, gain = 1) {
  const out = c.createGain(); out.gain.value = gain; out.connect(to);
  for (const [t0, f, db, fall, knock] of JINGLE) for (const [n, l, k] of [[1, 0, 1], [2.003, -23, .7], [3.98, -30, .3], [5.15, knock, .09]] as const) {
    const o = c.createOscillator(), g = c.createGain(), t = at + t0, tau = fall * k / 2.3; o.frequency.value = f * n; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp(db + l), t + (n > 5 ? .003 : .009)); g.gain.setTargetAtTime(0, t + .012, tau); o.connect(g).connect(out); o.start(t); o.stop(t + Math.min(3, tau * 7));
  }
}
