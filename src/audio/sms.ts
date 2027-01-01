// Plays Open Rails / MSTS sound scripts (.sms) as their author wrote them, from the player's own unmodified files.
// Only data that is never committed is read: without it the synthesised sounds are used.
type Node = string | Node[];
interface Wav { url: string; bin?: [string, number, number]; size: number; rate: number; cue?: [number, number]; buf?: AudioBuffer; busy?: boolean; bad?: boolean }
interface Act { kind: string; files: string[]; vol?: number; seq: number }
interface Trig { type: 'var' | 'event' | 'random' | 'start'; v?: string; inc?: boolean; at?: number; delay?: [number, number]; vols?: [number, number]; due?: number; act: Act }
interface Curve { by: string; pts: [number, number][] }
interface Stream { vol: number; set: number; trigs: Trig[]; vols: Curve[]; freq?: Curve; g?: GainNode; loop?: { file: string; src?: AudioBufferSourceNode; tail: boolean } }
export interface SmsState { speed: number; force: number; dyn: number; dist: number; curve: number; /** Shift of pitch heard beside the track. */ dop?: number; /** How hard the motors sound, 0…1. */ load?: number }
interface Index { files: Record<string, { u: string; s: number; r?: number; c?: [number, number]; /** Bundle, start and length, when small files travel together (tools/bundle.py). */ b?: [string, number, number] }>; sms: Record<string, string[]>; units: { force: number; dyn: number }; credit: string }

function parse(t: string): Node[] {
  const st: Node[][] = [[]]; for (const x of t.match(/"[^"]*"|\(|\)|[^\s()"]+/g) ?? []) if (x === '(') { const n: Node[] = []; st[st.length - 1].push(n); st.push(n); } else if (x === ')') { if (st.length > 1) st.pop(); } else st[st.length - 1].push(x); return st[0];
}
const each = (l: Node[], name: string) => l.flatMap((x, i) => (Array.isArray(x) && typeof l[i - 1] === 'string' && (l[i - 1] as string).toLowerCase() === name ? [x] : []));
const interp = (p: [number, number][], x: number) => { if (!p.length) return 1; if (x <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (x <= p[i][0]) return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * (x - p[i - 1][0]) / Math.max(1e-6, p[i][0] - p[i - 1][0]); return p[p.length - 1][1]; };
const KINDS = ['StartLoop', 'StartLoopRelease', 'ReleaseLoopRelease', 'ReleaseLoopReleaseWithJump', 'PlayOneShot', 'SetStreamVolume'];
function action(l: Node[]): Act | null {
  for (let i = 0; i < l.length - 1; i++) if (KINDS.includes(l[i] as string) && Array.isArray(l[i + 1])) { const b = l[i + 1] as Node[]; return { kind: l[i] as string, files: each(b, 'file').map(f => String(f[0]).replace(/"/g, '').toLowerCase()), vol: l[i] === 'SetStreamVolume' ? Number(b[0]) : undefined, seq: 0 }; } return null;
}
function streams(t: string): Stream[] {
  const out: Stream[] = []; for (const sg of each(parse(t), 'tr_sms').flatMap(r => each(r, 'scalabiltygroup'))) {
    const gv = Number(each(sg, 'volume')[0]?.[0] ?? 1); for (const s of each(sg, 'streams').flatMap(x => each(x, 'stream'))) {
      const o: Stream = { vol: gv * Number(each(s, 'volume')[0]?.[0] ?? 1), set: 1, trigs: [], vols: [] };
      const curve = (c: Node[]): Curve => { const n = (each(c, 'curvepoints')[0] ?? []).map(Number).slice(1), pts: [number, number][] = []; for (let i = 0; i + 1 < n.length; i += 2) pts.push([n[i], n[i + 1]]); return { by: String(c[0]), pts }; };
      o.vols = each(s, 'volumecurve').map(curve); const f = each(s, 'frequencycurve')[0]; if (f) o.freq = curve(f);
      for (const tr of each(s, 'triggers')) for (let i = 1; i < tr.length; i++) {
        const b = tr[i], n = tr[i - 1]; if (!Array.isArray(b) || typeof n !== 'string') continue; const act = action(b); if (!act) continue;
        if (n === 'Discrete_Trigger') o.trigs.push({ type: 'event', at: Number(b[0]), act }); else if (n === 'Initial_Trigger') o.trigs.push({ type: 'start', act });
        else if (n === 'Variable_Trigger') { const m = /^(\w+)_(Inc|Dec)_Past$/.exec(String(b[0])); if (m) o.trigs.push({ type: 'var', v: m[1].toLowerCase(), inc: m[2] === 'Inc', at: Number(b[1]), act }); }
        else if (n === 'Random_Trigger') o.trigs.push({ type: 'random', delay: (each(b, 'delay_min_max')[0] ?? [10, 30]).map(Number) as [number, number], vols: (each(b, 'volume_min_max')[0] ?? [1, 1]).map(Number) as [number, number], act });
      } out.push(o);
    }
  } return out;
}
/** Loops of the Civia with a click in them or at their seam: the clean stretch, seconds. */
const CLEAN: Record<string, [number, number]> = { 'r463_motor1.': [1.8, 5.1], 'r463_mt.': [.06, 2.9] };
/** That stretch, its end faded into its beginning, so that nobody hears it come round. */
function seamless(ctx: BaseAudioContext, b: AudioBuffer, from: number, to: number) {
  const r = b.sampleRate, i0 = Math.round(from * r), n = Math.min(b.length, Math.round(to * r)) - i0, x = Math.round(.35 * r), o = ctx.createBuffer(b.numberOfChannels, n - x, r);
  for (let c = 0; c < b.numberOfChannels; c++) { const s = b.getChannelData(c), d = o.getChannelData(c); for (let i = 0; i < n - x; i++) { const t = i / x; d[i] = t < 1 ? s[i0 + i] * Math.sin(t * Math.PI / 2) + s[i0 + n - x + i] * Math.cos(t * Math.PI / 2) : s[i0 + i]; } } return o;
}
/** Bundles on their way or just used; let go after half a minute. */
const bins = new Map<string, Promise<ArrayBuffer>>();
async function bytes(w: Wav): Promise<ArrayBuffer> {
  const get = async (u: string) => { const r = await fetch(u); if (!r.ok) throw new Error(u); return r.arrayBuffer(); }; if (!w.bin) return get(w.url);
  const [u, at, n] = w.bin; let p = bins.get(u); if (!p) { p = get(u); bins.set(u, p); const drop = () => { bins.delete(u); }; p.then(() => setTimeout(drop, 30000), drop); } return (await p).slice(at, at + n);
}
export class SmsPlayer {
  private wavs: Record<string, Wav> = {}; private sets: Record<string, Stream[]> = {}; private live: Stream[] = []; private view = ''; private prev: Record<string, number> = {}; private queue: Wav[] = []; private t = 0; private held = new Map<number, number>(); private dead = false;
  private preload = false;
  /** Lower rate on phones: decoded sound is kept in memory. */
  private decoder: BaseAudioContext;
  private constructor(private ctx: AudioContext, private out: AudioNode, private base: string, private idx: Index, light: boolean) { this.decoder = light ? new OfflineAudioContext(1, 1, 24000) : ctx; for (const [k, f] of Object.entries(idx.files)) this.wavs[k] = { url: base + f.u, bin: f.b && [base + f.b[0], f.b[1], f.b[2]], size: f.s, rate: f.r ?? 44100, cue: f.c }; }
  /** `skip`: files whose streams are left out because something livelier plays that part. */
  static async load(train: string, ctx: AudioContext, out: AudioNode, light: boolean, skip?: RegExp) {
    try {
      const base = `${import.meta.env.BASE_URL}private/${train}-sound/`, r = await fetch(`${base}index.json`); if (!r.ok || !(r.headers.get('content-type') ?? '').includes('json')) return null; const idx = await r.json() as Index, p = new SmsPlayer(ctx, out, base, idx, light);
      for (const [view, l] of Object.entries(idx.sms)) { p.sets[view] = []; for (const f of l) { const b = await (await fetch(base + f)).arrayBuffer(), u = new Uint8Array(b, 0, 2); p.sets[view].push(...streams(new TextDecoder(u[0] === 255 ? 'utf-16le' : u[0] === 254 ? 'utf-16be' : 'windows-1252').decode(b)).filter(s => !skip || !s.trigs.some(t => t.act.files.some(f => skip.test(f))))); } }
      p.preload = train === 's442';
      p.setView('cab');
      if (p.preload) {
        // Keep the small 442 pack decoded across camera changes, including door one-shots.
        p.queue = Object.values(p.wavs).filter(w => !w.buf && !w.busy);
        await Promise.all([p.pump(), p.pump()]);
        if (!p.wav('motori0.wav')?.buf || !p.wav('442-bocina.wav')?.buf) return null;
      } else { void p.pump(); void p.pump(); }
      return p;
    } catch { return null; }
  }
  get credit() { return this.idx.credit; }
  get ready() { return !this.queue.length; }
  private wav(f: string) { return this.wavs[f.normalize('NFC')]; }
  setView(v: string) {
    if (v === this.view || !this.sets[v]) return; this.view = v; for (const s of this.live) this.stop(s, .15); this.live = this.sets[v]; this.prev = {}; this.queue = [];
    const need = new Set<Wav>(); for (const s of this.live) { s.set = 1; s.g = this.ctx.createGain(); s.g.gain.value = 0; s.g.connect(this.out); for (const t of s.trigs) { if (t.type === 'random') t.due = this.t + 2 + Math.random() * t.delay![1]; for (const f of t.act.files) { const w = this.wav(f); if (w && !w.bad) need.add(w); } } }
    for (const w of Object.values(this.wavs)) if (!this.preload && !need.has(w)) w.buf = undefined; this.queue = [...need].filter(w => !w.buf).sort((a, b) => a.size - b.size); if (!this.preload) void this.pump();
    for (const s of this.live) for (const t of s.trigs) if (t.type === 'start') this.run(s, t.act); for (const id of this.held.keys()) this.dispatch(id, true);
  }
  private async pump() { while (this.queue.length && !this.dead) { const w = this.queue.shift()!; if (w.buf || w.busy) continue; w.busy = true; try { const b = await this.decoder.decodeAudioData(await bytes(w)), c = Object.entries(CLEAN).find(([k]) => w.url.toLowerCase().includes(k)); w.buf = c ? seamless(this.ctx, b, ...c[1]) : b; } catch { w.bad = true; } w.busy = false; } }
  private stop(s: Stream, fade: number) { const g = s.g; if (g) { g.gain.cancelScheduledValues(this.ctx.currentTime); g.gain.setTargetAtTime(0, this.ctx.currentTime, fade / 3); setTimeout(() => { try { s0?.stop(); } catch { /* ended */ } g.disconnect(); }, fade * 1000 + 100); } const s0 = s.loop?.src; s.loop = undefined; s.g = undefined; }
  private play(s: Stream, f: string, gain = 1) { const w = this.wav(f); if (!w?.buf || !s.g) return; const n = this.ctx.createBufferSource(), g = this.ctx.createGain(); n.buffer = w.buf; g.gain.value = gain; n.connect(g).connect(s.g); n.start(); }
  private run(s: Stream, a: Act, quiet = false, gain = 1) {
    const pick = () => a.files[a.seq++ % a.files.length];
    if (a.kind === 'SetStreamVolume') s.set = a.vol!;
    else if (a.kind === 'PlayOneShot') { if (!quiet && a.files.length) this.play(s, pick(), gain); }
    else if (a.kind.startsWith('Start')) { if (a.files.length) { if (s.loop?.src) this.release(s, false); s.loop = { file: pick(), tail: a.kind === 'StartLoopRelease' }; } }
    else this.release(s, a.kind.endsWith('Jump'));
  }
  private release(s: Stream, jump: boolean) {
    const l = s.loop; s.loop = undefined; if (!l?.src) return; const w = this.wav(l.file), now = this.ctx.currentTime, src = l.src;
    if (l.tail && w?.cue && !jump) { src.loop = false; return; }
    const g = this.ctx.createGain(); if (s.g) { src.disconnect(); src.connect(g).connect(s.g); g.gain.setValueAtTime(1, now); g.gain.linearRampToValueAtTime(0, now + (jump ? .04 : .25)); } src.stop(now + .3);
    if (jump && w?.cue && w.buf && s.g) { const e = this.ctx.createBufferSource(); e.buffer = w.buf; e.connect(s.g); e.start(now, Math.min(w.cue[1], w.buf.duration - .01)); }
  }
  /** Fire an event by its Open Rails number. `hold` pairs, e.g. [8, 9] for a horn, are remembered across views. */
  fire(id: number, holdOff?: number) { if (holdOff !== undefined) this.held.set(id, holdOff); for (const [k, off] of this.held) if (off === id) this.held.delete(k); this.dispatch(id, false); }
  private dispatch(id: number, quiet: boolean) { for (const s of this.live) for (const t of s.trigs) if (t.type === 'event' && t.at === id) this.run(s, t.act, quiet); }
  /** Play a file of the pack that no script mentions, such as a warning tone. */
  /** One recording by its name, decoded. */
  async take(f: string) { const w = this.wavs[f]; if (!w) return null; try { return await this.decoder.decodeAudioData(await bytes(w)); } catch { return null; } }
  /** Set for the Civia, whose traction is played live. */ lively = false;
  extra(f: string, gain = .6) { const w = this.wavs[f]; if (!w) return false; if (!w.buf) { if (!w.bad) { this.queue.unshift(w); void this.pump(); } return false; } const n = this.ctx.createBufferSource(), g = this.ctx.createGain(); n.buffer = w.buf; g.gain.value = gain; n.connect(g).connect(this.out); n.start(); return true; }
  tick(dt: number, o: SmsState) {
    this.t += dt; const now: Record<string, number> = { speed: o.speed, variable1: o.force > 0 ? o.force * 100 : 0, variable2: o.force * this.idx.units.force, variable3: o.dyn * this.idx.units.dyn }, first = this.prev.speed === undefined;
    for (const s of this.live) {
      for (const t of s.trigs) if (t.type === 'var') { const v = now[t.v!], p = this.prev[t.v!] ?? 0; if (v === undefined) continue; if (t.inc ? p < t.at! && v >= t.at! : p >= t.at! && v < t.at!) this.run(s, t.act, first); } else if (t.type === 'random' && this.t >= t.due!) { t.due = this.t + t.delay![0] + Math.random() * (t.delay![1] - t.delay![0]); this.run(s, t.act, false, t.vols![0] + Math.random() * (t.vols![1] - t.vols![0])); }
      /* the Civia's motors: their level follows the load without the steps of the script */ let v = s.vol * (this.lively && s.trigs.some(t => t.act.files.some(f => /r463_(motor1|mt)\./.test(f))) ? .05 + .8 * Math.pow(o.load ?? Math.max(o.force, o.dyn), .75) : s.set); for (const c of s.vols) v *= interp(c.pts, /^speed/i.test(c.by) ? o.speed : /^dist/i.test(c.by) ? o.dist : /^curve/i.test(c.by) ? o.curve : now[c.by.toLowerCase().replace('controlled', '')] ?? 0);
      if (this.view === 'outside' && !s.vols.some(c => /^dist/i.test(c.by))) v *= Math.min(1, 12 / Math.max(1, o.dist));
      s.g?.gain.setTargetAtTime(v, this.ctx.currentTime, .05);
      const l = s.loop, w = l && this.wav(l.file); if (l && !l.src && w?.buf && s.g) { const n = this.ctx.createBufferSource(); n.buffer = w.buf; n.loop = true; if (w.cue && l.tail) { n.loopStart = w.cue[0]; n.loopEnd = w.cue[1]; } n.connect(s.g); n.start(0, w.cue && l.tail ? 0 : Math.random() * w.buf.duration * .9); l.src = n; }
      if (l?.src && s.freq && w) l.src.playbackRate.setTargetAtTime(Math.min(8, Math.max(.02, interp(s.freq.pts, o.speed) / w.rate * (o.dop ?? 1))), this.ctx.currentTime, .04);
    } this.prev = now;
  }
  dispose() { this.dead = true; for (const s of this.live) this.stop(s, .02); this.queue = []; for (const w of Object.values(this.wavs)) w.buf = undefined; }
}
