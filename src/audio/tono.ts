// The four-note tone of Adif's loudspeakers, played live. Pitch, level and decay of every overtone were measured in a recording of the real one;
// what a recording cannot give is the place: here the notes come out of several loudspeakers along the platform, near and far, into that station's air.

/** Onset in seconds, pitch, and per overtone its level in dB and how fast it dies, dB a second. */
const NOTES: { t: number; f: number; h: [number, number][] }[] = [
  { t: 0, f: 440.06, h: [[-8.3, 23.8], [-34.4, 12.8], [-31.7, 28.4], [-52.9, 11.5], [-72, 8]] },
  { t: .59, f: 553.68, h: [[-8.4, 24.1], [-32.7, 13.9], [-32.1, 28], [-51, 13.2], [-65.4, 11.6]] },
  { t: 1.183, f: 657.24, h: [[-8.3, 25.1], [-29.8, 17.2], [-31.9, 28.2], [-47, 18.8], [-60.2, 18.4], [-73, 10]] },
  { t: 1.773, f: 876.43, h: [[-11.4, 28], [-30.2, 26], [-35, 37], [-48.6, 32], [-63.4, 25], [-67.8, 30]] },
];
const RISE = .012, END = 2.95;
/** Notes give way once the next one sounds; the last one dies faster at its end. */
export const LENGTH = END;
export function playTone(c: BaseAudioContext, to: AudioNode, at: number) {
  NOTES.forEach((n, i) => { const next = (NOTES[i + 1]?.t ?? n.t + .5) - n.t, more = i < 3 ? 8 : 16, stop = Math.min(END - n.t, i < 3 ? 1.9 : 2); n.h.forEach(([db, k], j) => {
    const o = c.createOscillator(), g = c.createGain(), v = (d: number) => Math.pow(10, d / 20), t = at + n.t, late = i < 3 && j % 2 ? k + 16 : k + more; o.frequency.value = n.f * (j + 1); o.connect(g).connect(to);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v(db - k * RISE), t + RISE); g.gain.exponentialRampToValueAtTime(v(db - k * next), t + next); const cut = i < 3 ? 2.6 : 0; if (cut) g.gain.exponentialRampToValueAtTime(v(db - k * next - cut), t + next + .025); g.gain.exponentialRampToValueAtTime(v(db - k * next - cut - late * (stop - next)), t + stop); g.gain.linearRampToValueAtTime(0, t + stop + .02); o.start(t); o.stop(t + stop + .03);
  }); });
}

const airs = new WeakMap<BaseAudioContext, Map<boolean, AudioBuffer>>();
/** How the place answers: a long, dark tail in an underground station; outdoors little more than walls and canopies. */
function air(c: BaseAudioContext, ug: boolean) {
  let m = airs.get(c); if (!m) airs.set(c, (m = new Map())); let b = m.get(ug); if (b) return b;
  const T = ug ? 2.1 : .55, n = Math.round(T * c.sampleRate); b = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let y = 0; for (let i = 0; i < n; i++) { const u = i / n, k = 1 - Math.exp(-2 * Math.PI * (ug ? 4200 - 3000 * u : 3600 - 1800 * u) / c.sampleRate); y += ((Math.random() * 2 - 1) - y) * k; d[i] = y * Math.exp(-6.9 * u) * Math.min(1, i / (.006 * c.sampleRate)); } }
  m.set(ug, b); return b;
}
/** The loudspeakers of a station: returns where to send its sound. `k` picks where along the platform the cab stands. `voice` has the sound of a loudspeaker already and gets only the place. */
export function speakers(c: BaseAudioContext, to: AudioNode, ug: boolean, k: number) {
  const rnd = (i: number) => { const x = Math.sin(k * 12.9898 + i * 78.233) * 43758.5453; return x - Math.floor(x); }, tone = c.createGain(), voice = c.createGain(), sum = c.createGain();
  const hp = c.createBiquadFilter(), pk = c.createBiquadFilter(), lp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 260; hp.Q.value = .6; pk.type = 'peaking'; pk.frequency.value = 1900 + 500 * rnd(1); pk.Q.value = .8; pk.gain.value = 5; lp.type = 'lowpass'; lp.frequency.value = 6500;
  // the horn itself: driven a little hard
  const sh = c.createWaveShaper(), cv = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; cv[i] = Math.tanh(1.5 * x + .12 * x * x) / 1.5; } sh.curve = cv; sh.oversample = '2x'; tone.connect(sh).connect(hp).connect(pk).connect(lp).connect(sum); voice.connect(sum);
  // one every 18 m or so: each is heard later, softer and duller than the one before
  const d0 = 5 + 6 * rnd(2); for (let i = 0; i < 4; i++) { const d = i ? Math.abs((i % 2 ? 1 : -1) * Math.ceil(i / 2) * 18 + (rnd(3) - .5) * 9) + d0 : d0, dl = c.createDelay(.5), f = c.createBiquadFilter(), g = c.createGain(), p = c.createStereoPanner(); dl.delayTime.value = d / 340; f.type = 'lowpass'; f.frequency.value = 9000 / (1 + d / 22); g.gain.value = Math.pow(d0 / d, .9) * (i ? .8 : 1); p.pan.value = Math.max(-1, Math.min(1, (i % 2 ? -.5 : .45) * (i ? 1 : .4))); sum.connect(dl).connect(f).connect(g).connect(p).connect(to); }
  const v = c.createConvolver(), w = c.createGain(); v.buffer = air(c, ug); w.gain.value = ug ? .5 : .22; sum.connect(v).connect(w).connect(to);
  return { tone, voice, off() { for (const n of [tone, voice, sum]) n.disconnect(); w.disconnect(); } };
}
