import type { Phrase } from './avisos';
import { nativeVoice } from './voz';
import { closeDoors, JINGLE_LENGTH, playJingle } from './puertas';
import { LENGTH, playTone, speakers } from './tono';
import type { TrainId, TrainSystems } from '../types';
import { Inverter } from './inverter';
import { SmsPlayer } from './sms';
/** Sounds are synthesised unless the player loads their own recording into a slot. */
export const SLOTS = { motor: 'Motor (loop)', rolling: 'Rolling (loop)', brake: 'Brakes (loop)', horn: 'Horn', doorWarn: 'Door warning', doorMove: 'Doors moving', chime: 'Announcement chime' } as const;
export type Slot = keyof typeof SLOTS;
const DB = 'madrid-sim', ST = 'sounds';
const db = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = async <T>(m: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>) => { const d = await db(); try { return await new Promise<T>((ok, no) => { const r = f(d.transaction(ST, m).objectStore(ST)); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); } finally { d.close(); } };
export const recordings = {
  key: (t: TrainId, s: Slot) => `${t}/${s}`,
  list: () => tx('readonly', s => s.getAllKeys()).then(k => k.map(String)), save: (k: string, b: Blob) => tx('readwrite', s => s.put(b, k)), remove: (k: string) => tx('readwrite', s => s.delete(k)), get: (k: string) => tx<Blob | undefined>('readonly', s => s.get(k)),
};
/** Character of each drive. Harmonics are orders of motor speed at `ref` km/h. */
const VOICE = {
  civia465: { steps: [[0, 420], [9, 420], [9.1, 300], [22, 640], [22.1, 330], [42, 640], [42.1, 260], [120, 720]], carrier: .5, gear: 13.2, gearGain: .16, horn: [370, 466], beep: 1960, joint: .25, hum: 100 },
  s446: { steps: [[0, 300], [100, 300]], carrier: .34, gear: 17.5, gearGain: .34, horn: [311, 370], beep: 1240, joint: .5, hum: 300 },
  m6000: { steps: [[0, 700], [12, 700], [12.1, 420], [30, 860], [30.1, 440], [110, 1080]], carrier: .4, gear: 18, gearGain: .22, horn: [392, 494], beep: 2100, joint: .35, hum: 150 },
  m3400: { steps: [[0, 760], [14, 760], [14.1, 380], [34, 900], [34.1, 420], [80, 980]], carrier: .4, gear: 21, gearGain: .22, horn: [440, 554], beep: 2350, joint: .35, hum: 150 },
} satisfies Record<TrainId, { steps: number[][]; carrier: number; gear: number; gearGain: number; horn: number[]; beep: number; joint: number; hum: number }>;
const lerpSteps = (a: number[][], v: number) => { for (let i = a.length - 2; i >= 0; i--) if (v >= a[i][0]) return a[i][1] + (a[i + 1][1] - a[i][1]) * Math.min(1, (v - a[i][0]) / (a[i + 1][0] - a[i][0])); return a[0][1]; };

let shared: AudioContext | undefined;
/** Call from a tap: phones only allow sound that a gesture has started. */
export function unlockAudio() { shared ??= new AudioContext(); void shared.resume(); return shared; }

/** Key of a recorded announcement: station name without accents, spaces or signs. */
export const voiceKey = (n: string) => `voice/${n.normalize('NFD').replace(/[^a-zA-Z0-9]/g, '').toLowerCase()}`;
export class TrainAudio {
  readonly ctx = unlockAudio(); private out: GainNode; private bus: GainNode; private filter: BiquadFilterNode; private wet: GainNode; private noise: AudioBuffer; private n: Record<string, { g: GainNode; o?: OscillatorNode; f?: BiquadFilterNode }> = {}; private rec: Partial<Record<Slot, AudioBuffer>> = {}; private loops: Partial<Record<Slot, { s: AudioBufferSourceNode; g: GainNode }>> = {}; private hornOn: (() => void) | null = null; private jointS = 0; private warnT = 0;  private voice; muted = false; private real!: GainNode; private echo!: GainNode; private sms: SmsPlayer | null = null; private was: Record<string, number> = {}; private ann?: SpeechSynthesisVoice; private inv?: Inverter; private gone = 0; private dop = 1; private rub = 0; /** How this stop's brake blocks sing: never twice the same. */ private sing = { g: 0, f: 3000 }; private passG?: GainNode; private passF?: BiquadFilterNode; private passP?: StereoPannerNode; private met = false;
  constructor(readonly train: TrainId) {
    const c = this.ctx; this.voice = VOICE[train]; this.out = c.createGain(); this.out.gain.value = .85; const lim = c.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 6; this.out.connect(lim).connect(c.destination);
    this.bus = c.createGain(); this.filter = c.createBiquadFilter(); this.filter.type = 'lowpass'; this.filter.frequency.value = 5000; this.bus.connect(this.filter).connect(this.out);
    const len = c.sampleRate * 2, ir = c.createBuffer(2, len, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); } const conv = c.createConvolver(); conv.buffer = ir; this.real = c.createGain(); this.real.gain.value = .55; this.echo = c.createGain(); this.echo.gain.value = 0; this.real.connect(this.out); this.real.connect(this.echo).connect(conv); this.wet = c.createGain(); this.wet.gain.value = 0; this.filter.connect(conv).connect(this.wet).connect(this.out);
    this.noise = c.createBuffer(1, c.sampleRate * 4, c.sampleRate); { const d = this.noise.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = .97 * b + .03 * w; d[i] = w * .35 + b * 3.2; } }
    const osc = (k: string, type: OscillatorType, lp = 0) => { const o = c.createOscillator(), g = c.createGain(); o.type = type; g.gain.value = 0; let f: BiquadFilterNode | undefined; if (lp) { f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; o.connect(f).connect(g); } else o.connect(g); g.connect(this.bus); o.start(); this.n[k] = { g, o, f }; };
    const nz = (k: string, type: BiquadFilterType, f0: number, q = .7) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.loop = true; f.type = type; f.frequency.value = f0; f.Q.value = q; g.gain.value = 0; s.connect(f).connect(g).connect(this.bus); s.start(Math.random() * 0, Math.random() * 3); this.n[k] = { g, f }; };
    osc('car', 'square', 2600); osc('car2', 'sawtooth', 3200); osc('sideA', 'triangle'); osc('sideB', 'triangle'); osc('gear', 'triangle'); osc('gear2', 'sawtooth', 1800); osc('hum', 'sine'); osc('hum2', 'sine');
    nz('roll', 'lowpass', 220); nz('roll2', 'bandpass', 800, .8); nz('wind', 'highpass', 2200); nz('brk', 'bandpass', 2600, 3); nz('sq', 'bandpass', 3400, 22); nz('air', 'highpass', 3000); nz('vent', 'bandpass', 420, 1.1); nz('cmp', 'bandpass', 130, 5);
    const pick = () => { const v = speechSynthesis.getVoices(); this.ann = v.find(x => x.lang === 'es-ES' && /natural|premium|enhanced|google/i.test(x.name)) ?? v.find(x => x.lang === 'es-ES') ?? v.find(x => x.lang.startsWith('es')); }; if ('speechSynthesis' in window) { pick(); speechSynthesis.addEventListener('voiceschanged', pick); }
  }
  async loadRecordings() { for (const s of Object.keys(SLOTS) as Slot[]) try { const b = await recordings.get(recordings.key(this.train, s)); if (b) this.rec[s] = await this.ctx.decodeAudioData(await b.arrayBuffer()); } catch { /* unreadable recording: keep the synthesised sound */ } }
  /** The player's own recordings of the real train, if this copy of the game has them. */
  async loadReal(light: boolean) { this.sms = await SmsPlayer.load(this.train, this.ctx, this.real, light, this.train === 'civia465' ? /iniciocaf|frenadocaf/ : undefined); if (this.sms && this.train === 'civia465') { this.sms.lively = true; const v = this.inv = new Inverter(this.ctx, this.real, this.noise); void Promise.all([this.sms.take('voice-pull.wav'), this.sms.take('voice-brake.wav')]).then(([a, b]) => { if (a && b) v.voice(this.ctx, a, b); }); } return this.sms?.credit ?? null; }
  get hasReal() { return !!this.sms?.ready; }
  /** Turn changes in the train's systems into the sound events the recordings were scripted for. */
  systems(y: TrainSystems, o: { live: boolean; emergency: boolean; braking: boolean; aspect: string }) {
    const p = this.sms; if (!p) return; const w = this.was, first = w.panto === undefined, now = { panto: +y.panto, sand: +y.sand, wipers: +(y.wipers > 0), climate: +(y.climate && o.live), park: +y.parking, bat: +y.battery, cab: +y.cabLight, head: y.head, rev: y.reverser, vig: +y.vigilanceAlert, emg: +o.emergency, brk: +o.braking, asp: ['', 'green', 'yellow', 'red'].indexOf(o.aspect) }, pair = (k: keyof typeof now, on: number, off: number) => { if ((w[k] ?? 0) !== now[k]) now[k] ? p.fire(on, off) : p.fire(off); };
    pair('panto', 45, 46); pair('sand', 4, 5); pair('wipers', 6, 7); pair('climate', 162, 163); if ((w.vig ?? 0) !== now.vig) { if (now.vig) p.fire(56, 57); else { p.fire(57); p.fire(48); } }
    if (!first) { if (w.park !== now.park) p.fire(now.park ? 22 : 21); if (w.bat !== now.bat) p.fire(now.bat ? 189 : 190); if (w.cab !== now.cab) p.fire(161); if (w.head !== now.head) p.fire(37); if (w.rev !== now.rev) { p.fire(now.rev ? 103 : 104); p.fire(15); } if (now.emg && !w.emg) p.fire(53); else if (w.brk !== now.brk) p.fire(now.brk ? 14 : 54); }
    this.was = now;
  }
  private set(k: string, gain: number, freq?: number, t = .06) { const n = this.n[k], now = this.ctx.currentTime; n.g.gain.setTargetAtTime(gain, now, t); if (freq !== undefined) (n.o ? n.o.frequency : n.f!.frequency).setTargetAtTime(freq, now, .03); }
  private loop(s: Slot, gain: number, rate: number) { const b = this.rec[s]; if (!b) return false; let l = this.loops[s]; if (!l) { const n = this.ctx.createBufferSource(), g = this.ctx.createGain(); n.buffer = b; n.loop = true; g.gain.value = 0; n.connect(g).connect(this.bus); n.start(); l = this.loops[s] = { s: n, g }; } l.g.gain.setTargetAtTime(gain, this.ctx.currentTime, .08); l.s.playbackRate.setTargetAtTime(Math.max(.05, rate), this.ctx.currentTime, .05); return true; }
  private shot(s: Slot, gain = .9) { const b = this.rec[s]; if (!b) return false; const n = this.ctx.createBufferSource(), g = this.ctx.createGain(); n.buffer = b; g.gain.value = gain; n.connect(g).connect(this.bus); n.start(); return true; }
  private tone(f: number, at: number, len: number, gain: number, type: OscillatorType = 'sine', dest: AudioNode = this.out) { const t = this.ctx.currentTime + at, o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .012); g.gain.setValueAtTime(gain, t + Math.max(.015, len - .05)); g.gain.exponentialRampToValueAtTime(.0004, t + len); o.connect(g).connect(dest); o.start(t); o.stop(t + len + .02); }
  private burst(len: number, f: number, gain: number, type: BiquadFilterType = 'highpass', q = .8) { const t = this.ctx.currentTime, s = this.ctx.createBufferSource(), b = this.ctx.createBiquadFilter(), g = this.ctx.createGain(); s.buffer = this.noise; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0005, t + len); s.connect(b).connect(g).connect(this.bus); s.start(t, Math.random() * 2, len); }
  update(dt: number, o: { v: number; effort: number; accel: number; s: number; tunnel: number; inside: boolean; doorOpen: number; curve: number; paused: boolean; live: boolean; climate: boolean; compressor: boolean; rain: number; view: number; dist: number; bend: number; emergency?: boolean }) {
    if (this.ctx.state === 'suspended' && !o.paused) void this.ctx.resume(); this.out.gain.setTargetAtTime(this.muted || o.paused ? 0 : .85, this.ctx.currentTime, .05);
    this.echo.gain.setTargetAtTime(o.view === 1 || o.view === 2 ? .8 : 0, this.ctx.currentTime, .3); this.wet.gain.setTargetAtTime(o.tunnel * (o.inside ? .16 : .5), this.ctx.currentTime, .3);
    if (this.sms) { this.sms.setView(o.view === 0 ? 'cab' : o.view === 3 ? 'passenger' : 'outside'); this.real.gain.setTargetAtTime(o.view === 0 ? 3 : o.view === 3 ? 1.8 : .75, this.ctx.currentTime, .1); if (!o.paused) { const shift = o.view === 2 && dt > 0 ? Math.max(.8, Math.min(1.25, 343 / (343 + (o.dist - this.gone) / dt))) : 1; this.gone = o.dist; this.dop += ((Math.abs(shift - 1) > .19 ? 1 : shift) - this.dop) * Math.min(1, dt * 6); this.sms.tick(dt, { speed: o.v, force: Math.max(0, o.effort), dyn: Math.max(0, -o.effort), dist: o.dist, curve: o.bend, dop: this.dop, load: this.inv?.load }); this.inv?.tick(this.ctx.currentTime, dt, { v: o.v, effort: o.effort, live: o.live, level: 1.5 * (o.view === 0 ? 1 : o.view === 3 ? 1.5 : 2.4 * Math.min(1, 12 / Math.max(1, o.dist))), cut: o.view === 0 ? 5600 : o.view === 3 ? 3900 : 9500, dop: this.dop }); } if (this.sms.ready) { for (const n of ['car', 'car2', 'sideA', 'sideB', 'gear', 'gear2', 'hum', 'hum2', 'roll', 'roll2', 'brk', 'sq', 'vent', 'cmp']) this.set(n, 0); this.set('wind', Math.pow(o.v * 3.6 / 120, 2.4) * .02 + o.rain * .05); if (this.inv) this.blocks(dt, o); this.jointS = o.s; if (this.warnT > 0) this.warnT -= dt; return; } }
    const V = this.voice, k = o.v * 3.6, m = Math.min(1, k / 80), e = Math.abs(o.effort), on = !this.inv && e > .03 && (o.effort > 0 || k > 6) ? .25 + .75 * e : 0, low = 1 - .55 * Math.min(1, k / 90);
    if (!this.loop('motor', on * .8 + m * .15, .35 + k / 70)) {
      const f = lerpSteps(V.steps, k), c = on * V.carrier * low; this.set('car', c * .05, f); this.set('car2', c * .028, f * 2.01); const side = k * V.gear * .23; this.set('sideA', c * .11, f + side); this.set('sideB', c * .09, Math.max(40, f - side));
      this.set('gear', V.gearGain * (.2 + on * .8) * Math.min(1, k / 22) * .24, Math.max(20, k * V.gear)); this.set('gear2', V.gearGain * (.15 + on * .6) * Math.min(1, k / 30) * .07, Math.max(20, k * V.gear * .5));
    }
    this.set('hum', o.live ? .035 : 0, V.hum); this.set('hum2', o.live ? .012 : 0, V.hum * 2);
    if (!this.loop('rolling', m, .4 + k / 80)) { this.set('roll', Math.pow(m, 1.3) * .62 * (1 + o.tunnel * .5), 90 + k * 3.4); this.set('roll2', Math.pow(m, 1.8) * .17 * (1 + o.tunnel), 500 + k * 9); }
    this.set('wind', Math.pow(k / 120, 2.4) * (o.inside ? .035 : .12) + o.rain * .05); const br = o.effort < -.05 && k > .6 ? e : 0;
    if (!this.loop('brake', br * Math.max(0, 1 - k / 50), .7 + k / 90)) { this.set('brk', br * Math.max(0, 1 - k / 38) * .16, 1500 + k * 45); this.set('sq', br * Math.max(0, 1 - Math.abs(k - 7) / 8) * .55 + Math.max(0, o.curve - .35) * m * .9, 2900 + k * 24); }
    this.set('vent', (o.live && o.climate ? .05 : .004) + o.doorOpen * .02); this.set('cmp', o.compressor ? .5 : 0, 118, .4);
    this.filter.frequency.setTargetAtTime(o.inside ? 2600 + o.doorOpen * 4000 : 11000, this.ctx.currentTime, .15); this.wet.gain.setTargetAtTime(o.tunnel * (o.inside ? .16 : .5), this.ctx.currentTime, .3);
    // Welded rail: only the occasional joint or crossing, one click per axle pair.
    if (o.v > 2 && Math.floor(o.s / 360) !== Math.floor(this.jointS / 360)) for (let i = 0; i < 5; i++) for (const d of [0, 2.4]) { const t = (i * 17 + d) / o.v; if (t < 4) setTimeout(() => this.burst(.09, 190, V.joint * (.5 + m * .6) * (1 - i * .13), 'lowpass', 2), t * 1000); } this.jointS = o.s;
    if (this.warnT > 0) this.warnT -= dt;
  }
  /** The Civia's friction brake: it takes over from the motors in the last metres and in an emergency, and rubs a little differently at each stop. */
  private blocks(dt: number, o: { v: number; effort: number; view: number; curve: number; inside: boolean; doorOpen: number; emergency?: boolean }) {
    const k = o.v * 3.6, e = Math.max(0, -o.effort), want = k > .15 && e > .05 ? e * (o.emergency ? 1 : Math.max(0, 1 - Math.max(0, k - 2) / 7)) : 0; if (want > 0 && this.rub < .01) this.sing = { g: Math.random() < .35 ? 0 : .25 + Math.random() * .75, f: 2350 + Math.random() * 1300 };
    this.rub += (want - this.rub) * Math.min(1, dt * (want > this.rub ? 5 : 14)); const out = o.inside ? 1 : 1.8, end = Math.max(0, 1 - Math.abs(k - 3.2) / 3.6); this.filter.frequency.setTargetAtTime(o.inside ? 2600 + o.doorOpen * 4000 : 11000, this.ctx.currentTime, .15);
    this.set('brk', this.rub * (o.emergency ? .12 : .16) * out * Math.min(1, k / 3), 700 + k * 60); this.set('roll', this.rub * .16 * Math.min(1, k / 4), 110 + k * 5); const flange = Math.max(0, o.curve - .35) * Math.min(1, k / 80) * .7; this.set('sq', (this.rub * end * this.sing.g * .5 + flange) * out, flange > this.rub ? 2900 + k * 24 : this.sing.f - (3.2 - k) * 60);
  }
  /** Wheels over a joint or a crossing, bogie after bogie along the train. */
  joint(v: number, hard: boolean) { if (!this.inv || v < 2) return; for (let i = 0; i < 6; i++) for (const d of [0, 2.2]) { const t = (i * 17.5 + d) / v; if (t < 3.5) setTimeout(() => { this.burst(.07, 210, (hard ? .55 : .24) * Math.min(1, .35 + v / 30) * (1 - i * .15), 'lowpass', 2); if (hard && i < 2) this.burst(.03, 1500, .07, 'bandpass', 1.5); }, t * 1000); } }
  /** Another train beside this one: the bow wave, the roar of its bogies going by, and the pull at its tail. */
  meet(m: { k: number; ahead: number; side: number; rel: number; u: number; car: number } | null, inside: boolean) {
    const c = this.ctx, now = c.currentTime; if (!m && !this.passG) return; if (!this.passG) { const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true; this.passF = c.createBiquadFilter(); this.passF.type = 'lowpass'; this.passF.Q.value = .5; this.passG = c.createGain(); this.passG.gain.value = 0; this.passP = c.createStereoPanner(); s.connect(this.passF).connect(this.passG).connect(this.passP).connect(this.out); s.start(); }
    if (!m) { this.passG.gain.setTargetAtTime(0, now, .18); this.met = false; return; } const q = Math.min(1.3, m.rel / 45), beside = m.k > .02, come = beside ? 1 : Math.max(0, 1 - m.ahead / 90) ** 2 * .3, gap = beside ? .62 + .38 * Math.abs(Math.cos(Math.PI * m.u / m.car)) ** 3 /* louder where its bogies are */ : 1;
    this.passG.gain.setTargetAtTime(q * come * gap * (beside ? .35 + .65 * m.k : 1) * (inside ? .5 : .8), now, .03); this.passF!.frequency.setTargetAtTime((inside ? 380 : 900) + m.rel * (inside ? 16 : 45) * (beside ? 1 : 1.35), now, .05); this.passP!.pan.setTargetAtTime(m.side * .7, now, .05);
    if (beside !== this.met) { this.met = beside; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), a = q * q * (beside ? 1.5 : .8) * (inside ? 1 : 1.3); s.buffer = this.noise; f.type = 'lowpass'; f.frequency.value = beside ? 95 : 70; g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(a, now + .025); g.gain.exponentialRampToValueAtTime(.0005, now + .42); s.connect(f).connect(g).connect(this.passP!); s.start(now, Math.random() * 3, .5); }
  }
  horn(on: boolean, low = false) { if (on && !this.hornOn) { if (this.hasReal) { const a = low === (this.train === 'm6000') ? 10 : 8; /* 6000: whistle on 8, buzzer on 10; Civia and 446: high horn on 10, low on 8 */ this.sms!.fire(a, a + 1); this.hornOn = () => this.sms?.fire(a + 1); return; } if (this.rec.horn) { this.shot('horn'); this.hornOn = () => {}; return; } const t = this.ctx.currentTime, g = this.ctx.createGain(), f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2400; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.2, t + .06); const os = this.voice.horn.map(h => (low ? h * .7 : h)).flatMap(h => [h, h * 2.003, h * 3.01]).map((h, i) => { const o = this.ctx.createOscillator(), a = this.ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(h * .96, t); o.frequency.linearRampToValueAtTime(h, t + .09); a.gain.value = [1, .45, .25][i % 3]; o.connect(a).connect(f); o.start(); return o; }); f.connect(g).connect(this.bus); this.hornOn = () => { const e = this.ctx.currentTime; g.gain.setTargetAtTime(0, e, .05); os.forEach(o => o.stop(e + .4)); }; } else if (!on && this.hornOn) { this.hornOn(); this.hornOn = null; } }
  private shutting?: () => void;
  doors(open: boolean) { this.shutting?.(); this.shutting = undefined; if (!open && this.train === 'civia465' && !this.rec.doorWarn && !this.rec.doorMove) { if (!this.muted) this.shutting = closeDoors(this.ctx, this.bus, this.ctx.currentTime + .02); return; } if (this.hasReal) { this.sms!.fire(open ? 105 : 106); return; } if (open) { this.burst(.35, 2600, .5); if (!this.shot('doorMove')) this.burst(1.9, 520, .16, 'bandpass', 1.4); return; } if (!this.shot('doorWarn')) for (let i = 0; i < 9; i++) this.tone(this.voice.beep, i * .17, .1, .055, 'square', this.bus); setTimeout(() => { if (!this.shot('doorMove')) { this.burst(1.8, 480, .16, 'bandpass', 1.4); setTimeout(() => { this.burst(.12, 150, 1.2, 'lowpass'); this.burst(.3, 3000, .3); }, 1500); } }, 500); }
  /** A switch on the desk, and the breaker or pantograph thump behind the cab. */
  click() { if (!this.hasReal) this.burst(.03, 3200, .25); }
  thump() { if (!this.hasReal) this.burst(.18, 130, 1.1, 'lowpass'); }
  /** The equipment's own tones, from the recordings when this copy has them. */
  asfa(k: 'clear' | 'caution' | 'stop' | 'ack' | 'over' | 'brake') {
    const f = { clear: 'r463_asfa_via_libre.wav', caution: 'r463_asfa_pre-parada.wav', stop: 'r463_asfa1.wav', ack: '', over: '', brake: '' }[k]; if (f && this.sms?.extra(f, .45)) return;
    const T = { clear: [[1000, 0, .12]], caution: [[1200, 0, .18], [1200, .26, .18]], stop: [[1500, 0, .16], [1500, .22, .16], [1500, .44, .16]], ack: [[800, 0, .07]], over: [[1700, 0, .09], [1700, .14, .09]], brake: [[620, 0, .5]] }[k]; for (const [q, at, len] of T) this.tone(q, at, len, .07, 'square');
  }
  private pa: { b: AudioBuffer[]; at: Record<string, AudioBuffer[]>; not?: AudioBuffer } | null = null;
  /** Recorded station announcements, if this copy has them. */
  async loadPa() { try { const u = `${import.meta.env.BASE_URL}private/megafonia/`, r = await fetch(`${u}index.json`); if (!r.ok || !(r.headers.get('content-type') ?? '').includes('json')) return; const j = await r.json() as { station: string[]; at?: Record<string, string[]>; noCrossing?: string }, get = async (f: string) => this.ctx.decodeAudioData(await (await fetch(u + f)).arrayBuffer()); const b = await Promise.all(j.station.map(get)), at: Record<string, AudioBuffer[]> = {}; for (const k in j.at ?? {}) at[k] = await Promise.all(j.at![k].map(get)); this.pa = { b, at, not: j.noCrossing ? b[j.station.indexOf(j.noCrossing)] : undefined }; } catch { this.pa = null; } }
  /** Whether a station has announcements of its own. */
  hasCalls(name: string) { return Object.keys(this.pa?.at ?? {}).some(k => name.startsWith(k)); }
  /** A station's own loudspeakers, heard through the open doors. `cross`: passengers cross the tracks here on boards, so nobody tells them not to. */
  stationCall(k: number, name = '', cross = false, ug = false) {
    const p = this.pa; if (!p?.b.length || this.muted) return; const own = Object.keys(p.at).find(x => name.startsWith(x)), L = own ? p.at[own] : cross ? p.b.filter(b => b !== p.not) : p.b, b = L[k % L.length], c = this.ctx, at = c.currentTime + .2;
    const g = c.createGain(), P = speakers(c, g, ug, k + name.length * 7), s = c.createBufferSource(); g.gain.value = .28; g.connect(this.bus); playTone(c, P.tone, at); s.buffer = b; s.connect(P.voice); s.start(at + LENGTH - .05); s.onended = () => setTimeout(() => { P.off(); g.disconnect(); }, 3000);
  }
  alert() { if (this.hasReal && this.was.vig) return; this.tone(1350, 0, .12, .08, 'square'); }
  brakeRelease() { if (!this.hasReal) this.burst(.9, 2800, .28); }
  warn() { if (this.warnT > 0) return; this.warnT = .5; this.tone(880, 0, .14, .1, 'square'); this.tone(660, .16, .14, .1, 'square'); }
  private said?: AudioBufferSourceNode;
  /** Speak an announcement. A recording of the real voice is used when the player has added one under any of these names. */
  async announce(text: Phrase[], ...names: string[]) {
    if (this.muted) return; for (const n of names) try { const b = await recordings.get(voiceKey(n)); if (!b) continue; const a = await this.ctx.decodeAudioData(await b.arrayBuffer()); try { this.said?.stop(); } catch { /* already over */ } this.hush(); const s = this.said = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = a; g.gain.value = .95; s.connect(g).connect(this.out); s.start(); return; } catch { /* unreadable: use the synthetic voice */ }
    this.speak(text);
  }
  private turn = 0; private talk?: GainNode;
  /** Android's own voice, played by the train's small ceiling loudspeakers. */
  private async tannoy(text: Phrase[], at: number) {
    const v = nativeVoice!, c = this.ctx, me = this.turn, parts = await Promise.all(text.map(p => v(p[0]).then(b => c.decodeAudioData(b)))); if (me !== this.turn) return;
    const g = this.talk = c.createGain(), h = c.createBiquadFilter(), l = c.createBiquadFilter(), p = c.createBiquadFilter(); g.gain.value = .9; h.type = 'highpass'; h.frequency.value = 320; l.type = 'lowpass'; l.frequency.value = 5200; p.type = 'peaking'; p.frequency.value = 1900; p.Q.value = .9; p.gain.value = 4; g.connect(h).connect(p).connect(l).connect(this.out);
    let t = Math.max(at, c.currentTime + .05); parts.forEach((b, i) => { const s = c.createBufferSource(); s.buffer = b; s.connect(g); s.start(t); t += b.duration + text[i][1]; });
  }
  private hush() { this.turn++; this.talk?.disconnect(); this.talk = undefined; if ('speechSynthesis' in window) speechSynthesis.cancel(); }
  /** The sound before a message; returns how long to wait for the voice. */
  private chime() { if (this.shot('chime', .7)) return 1.1; if (this.train[0] !== 'm') { playJingle(this.ctx, this.out, this.ctx.currentTime + .03, .7); return JINGLE_LENGTH + .25; } [659, 523].forEach((f, i) => { this.tone(f, i * .26, .7, .085); this.tone(f * 2, i * .26, .4, .02); }); return 1.1; }
  private speak(text: Phrase[]) {
    this.hush(); const me = this.turn, wait = this.chime(); if (nativeVoice) { this.tannoy(text, this.ctx.currentTime + wait).catch(() => { /* this device has no voice */ }); return; } if (!('speechSynthesis' in window)) return;
    const say = (i: number) => { if (me !== this.turn || i >= text.length) return; const u = new SpeechSynthesisUtterance(text[i][0]); u.lang = 'es-ES'; if (this.ann) u.voice = this.ann; u.rate = .95; u.volume = .9; u.onend = () => setTimeout(say, text[i][1] * 600, i + 1); speechSynthesis.speak(u); }; setTimeout(say, wait * 1000, 0);
  }
  dispose() { this.shutting?.(); this.inv?.dispose(); this.sms?.dispose(); this.hush(); void this.ctx.close(); shared = undefined; }
}
