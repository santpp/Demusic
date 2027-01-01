import { Cab465Panel } from './trains/pack/cab465';
import { attach442 } from './trains/pack/s442';
import { Gi } from './world/gi';
import { Daylight } from './world/daylight';
import { Stage } from './world/stage';
import { loadScreens } from './world/screens';
import * as THREE from 'three';
import { pics } from './world/texq';
import { ATOCHA, Atocha, HALL } from './world/atocha';
import type { CabAction, CabState, Quality, RouteId, Side, TrainDef, TrainId, TrainModel } from './types';
import { toSantaMaria } from './trains/renfe/lines';
import { lag } from './ui/touch';
import { TrainAudio } from './audio/audio';
import { Arc, feel, haptics, Motion, Press } from './feel';
import { Sim, type SimEvent } from './sim/sim';
import { TRAINS } from './trains';
import { doubled } from './trains/double';
import { Traffic } from './world/traffic';
import { civiaFromPack, loadCiviaPack } from './trains/pack/civia';
import { loadM6000Pack, m6000FromPack } from './trains/pack/m6000';
import { Railway } from './world/railway';
import { Route } from './world/route';
import { Rain } from './world/rain';
import { Crisp } from './world/crisp';
import { Post } from './world/post';
import { Sky } from './world/sky';
import { Swarm } from './world/city';
import { Terrain } from './world/terrain';
import { Landmarks } from './world/sierra';

/** Frame rate cap: keeps phones cool. */
const MAX_FPS = 49;
/** The scene is never drawn with fewer lines than this, whatever the setting or the frame rate. The rest keeps rounding from taking one away. */
const LINES = 700.01;
/** Steps the automatic mode can take once the picture is at its smallest. */
const EASE = 4;
import type { Rings } from './world/sunshadow';
export interface Setup { route: RouteId; train: TrainId; start: number; clock: number; auto: boolean; cold: boolean; rain: boolean; snow?: boolean; quality: Quality; textures?: Quality; /** Picture size: as the screen allows, or fixed at 720 or 1080 lines. */ res?: 'auto' | '720' | '1080'; /** Two units coupled. */ double?: boolean; weekend?: boolean; /** Seed for incidents; none without it. */ trouble?: number }
/** Name, camera, and for the cab where the driver looks: ahead, at the desk, or out of the side window. */
export const VIEWS: [string, number, number][] = [['Cab', 0, 0], ['Desk', 0, 1], ['Side window', 0, 2], ['Outside', 1, 0], ['Trackside', 2, 0], ['Passenger', 3, 0]];
const V3 = THREE.Vector3;

export class Game {
  cabPanel: Cab465Panel | null = null;
  private post?: Post; private crisp: Crisp; readonly scene = new THREE.Scene(); readonly camera = new THREE.PerspectiveCamera(58, 1, .08, 96000); readonly renderer: THREE.WebGLRenderer;
  sim!: Sim; route!: Route; audio?: TrainAudio; cam = 0; paused = false; horn = false; private rain?: Rain; private lit = ''; private alertAt = 0; private model!: TrainModel; private def!: TrainDef; private rail!: Railway; private terrain: Terrain | null = null; private marks?: Landmarks; private sky!: Sky;
  private origin = new V3(); private carS: number[] = []; private under = 0; /** How much of the daylight a passing train takes. */ private shade = 0; private sweep = 0; private eye = 0; private day?: Daylight; private motion = new Motion(); private arc?: Arc; private press = new Press(); private hitAt = new V3(); private notch = 0; private yaw = 0; private pitch = 0; private zoom = 1; private lastInput = -1e9; private flyS = -1e9; private flyP = new V3(); private cabLamp = new THREE.PointLight(0xffe2c0, 0, 3.2, 1.2); private spot = new THREE.SpotLight(0xfff0d8, 0, 320, .42, .85, 1); private busy = false; private t = 0; private fps = MAX_FPS; private dprT = 0; private dpr: number; private traffic?: Traffic; private raf = 0; private last = 0; private spins = 0;
  onFrame?: (g: Game, dt: number) => void; onEvent?: (e: SimEvent) => void;
  constructor(readonly canvas: HTMLCanvasElement, readonly quality: Quality, private res: Setup['res'] = 'auto') {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = .9; this.renderer.shadowMap.enabled = quality !== 'low'; this.renderer.shadowMap.type = THREE.PCFShadowMap; this.renderer.debug.checkShaderErrors = location.search.includes('check'); if (quality === 'high') this.post = new Post(this.renderer); this.crisp = new Crisp(this.renderer, quality === 'medium' ? 4 : 0, !!this.post); this.top = this.maxDpr(); this.dpr = this.top * (this.share = this.kept());
    addEventListener('resize', this.resize); this.resize(); this.pointer();
  }
  /** High renders at the screen's own resolution up to QHD (2560 x 1440 pixels). */
  /** The share of the full resolution this device managed last time: it begins there, without a rough first minute. */
  private kept() { if (this.res !== 'auto') return 1; let k = 0; try { k = Number(localStorage.getItem(`scale-${this.quality}`)); this.ease = Math.max(0, Math.min(EASE, Number(localStorage.getItem(`ease-${this.quality}`)) | 0)); } catch { /* private mode */ } return k > 0 ? Math.min(1, k) : this.quality === 'medium' ? .84 : 1; }
  private keep() { try { localStorage.setItem(`scale-${this.quality}`, this.share.toFixed(3)); localStorage.setItem(`ease-${this.quality}`, String(this.ease)); } catch { /* private mode */ } }
  private maxDpr() { const px = innerWidth * innerHeight, low = this.floor(); if (this.res !== 'auto') return Math.max(low, Math.sqrt((this.res === '1080' ? 1920 * 1080 : 1280 * 720) / px)); const cap = this.quality === 'high' ? 2560 * 1440 : this.quality === 'medium' ? 1920 * 1080 : 1120 * 630; return Math.max(low, Math.min(this.quality === 'high' ? Math.max(devicePixelRatio, 1.5) : devicePixelRatio, Math.sqrt(cap / px))); }
  /** Scale at which the short side has `LINES` lines, more than the screen itself on small phones; a mere strip of a window stops at 4096 across. */
  private floor() { return Math.min(LINES / Math.max(1, Math.min(innerWidth, innerHeight)), 4096 / Math.max(1, innerWidth, innerHeight)); }
  /** The smallest scale the automatic mode goes down to. */
  private least() { return Math.max(this.floor(), this.top * (this.quality === 'high' ? .62 : .5)); }
  /** The largest scale for this window, and how much of it is in use, also after the window changes. */ private top = 1; private share = 1; /** What has been given up beyond the resolution, 0 to EASE: shadows of the distance drawn less often, full trees and grass only closer by (twice), then fewer samples at edges or no contact shadows. */ private ease = 0;
  private resize = () => { const w = innerWidth, h = innerHeight; this.top = this.maxDpr(); this.dpr = Math.max(this.least(), this.top * this.share); this.renderer.setPixelRatio(Math.max(this.dpr, Math.min(devicePixelRatio, Math.sqrt(2560 * 1600 / (w * h))))); this.renderer.setSize(w, h, false); this.fit(); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); };
  async load(o: Setup, progress: (p: number, t: string) => void) {
    pics.q = o.textures ?? o.quality;
    const tick = () => new Promise(r => setTimeout(r)); progress(.05, 'Reading the line'); [this.route] = await Promise.all([Route.load(o.route), loadScreens()]); progress(.2, 'Building the train'); await tick();
    this.def = TRAINS[o.train]; const pack = o.train === 'civia465' ? await loadCiviaPack(this.quality) : null, m6 = o.train === 'm6000' ? await loadM6000Pack(this.quality) : null; toSantaMaria(this.route.d.id); this.model = m6 ? m6000FromPack(m6) : this.def.build(this.quality); if (pack) this.model = civiaFromPack(pack, this.model);
    if (o.train === 'civia465') this.cabPanel = await Cab465Panel.load(this.canvas);
    const imported442 = o.train === 's442' && !o.double && await attach442(this.model);
    if (o.double && !this.route.metro) { await tick(); const u = this.def.build(this.quality === 'high' && !pack ? 'medium' : 'low'); this.model = doubled(this.model, pack ? civiaFromPack(pack, u, true) : u); } this.sim = new Sim(this.route, this.def, this.model.length, o.start, o.clock, this.route.metro ? 0 : this.model.cars.length, { weekend: o.weekend, trouble: o.trouble }); this.sim.asfa.brakes = feel.asfaBrakes; { let d = 0; const at = o.train === 's442' ? [2.15/18.3,16.15/18.3] : o.train === 's446' || this.route.metro ? [.18, .5, .82] : [.32, .72]; this.sim.doorAt = this.model.cars.flatMap((c, i) => { const a = d; d += c.length; const openings: number[] = c.group.getObjectByName(i ? 'C' : 'M')?.userData.vestibules ?? [];
      return (imported442 ? [-.572,...openings].map(z => .5 + (i ? -1 : 1)*z/16.64).sort((a,b)=>a-b) : o.train === 'civia465' && i % 5 === 2 ? [.5] : at).map(f => a + f * c.length); }); } this.sim.auto = o.auto; this.sim.sys.wet = o.rain || !!o.snow; if (o.cold && !o.auto) this.sim.sys.cold(); this.sky = new Sky(this.scene, this.renderer, this.quality); if (o.rain || o.snow) { this.sky.rain = 1; this.rain = new Rain(this.quality === 'high' ? 3600 : this.quality === 'medium' ? 1800 : 800, o.snow); this.scene.add(this.rain.mesh); }
    for (const c of this.model.cars) this.scene.add(c.group); let d = 0; this.carS = this.model.cars.map(c => { const s = d + c.length / 2; d += c.length; return s; }); this.scene.add(this.spot, this.spot.target); if (this.route.line !== 'C-9' && !this.route.metro && !(this.route.d.id.startsWith('C8') || this.route.d.id.startsWith('MS')) && this.quality !== 'low') this.scene.add(HALL); this.model.cars[0].group.add(this.cabLamp); this.cabLamp.position.copy(this.model.eye).add(new V3(0, .28, .1)); this.model.setLights({ head: true, tail: true, interior: 1 }); this.model.setDestination(this.route.line, this.route.stations[this.route.stations.length - 1].name);
    if (!this.route.metro) { progress(.4, 'Laying out Madrid'); this.terrain = await Terrain.load(this.quality); this.terrain.mat.snow = !!o.snow; this.scene.add(this.terrain.group, this.terrain.streets.group); if ((this.route.d.id.startsWith('C8') || this.route.d.id.startsWith('MS'))) { this.marks = new Landmarks(this.quality); this.scene.add(this.marks.group); } const { Tile } = await import('./world/terrain'); const n = this.route.n; const grid = new Set<string>(); for (let i = 0; i < n; i++) for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) grid.add(`${Math.round(this.route.X[i] / 6) + x},${Math.round(this.route.Z[i] / 6) + z}`); const cell = new Map<string, [number, number][]>(); for (let s = 0; s < this.route.length; s += 5) { if (this.route.tunnel(s)) continue; const q = this.route.frame(s); const D = [...this.route.tracksAt(s)]; for (const st of this.route.stations) for (const p of st.plats) if (s > p[0] && s < p[1]) { const right = p[2] + p[3] > 0; for (let e = 0; e < p[3] - p[2] - 2.9; e += 2) D.push(right ? p[2] + e : p[3] - e); } for (const d of D) { const x = q.p.x + q.r.x * d, z = q.p.z + q.r.z * d, k = `${Math.floor(x / 16)},${Math.floor(z / 16)}`; const l = cell.get(k); if (l) l.push([x, z]); else cell.set(k, [[x, z]]); } }
      const { cercaniasClear } = await import('./stations/cercanias'); for (let i = 0; i < this.route.stations.length; i++) {
        const { base, index } = this.route.stationSite(i), st = base.stations[index];
        const clear = base.line === 'C-9' ? [[st.s-45,st.s+45,-16,16]] : cercaniasClear(st.name, base.d.id, st.s);
        for (const [a, b, c, d] of clear) for (let s = Math.max(1, a); s <= Math.min(base.length - 1, b); s += 4) {
          const q = base.frame(s);
          for (let e = c; e <= d; e += 4) { const x = q.p.x + q.r.x * e, z = q.p.z + q.r.z * e, k = `${Math.floor(x / 16)},${Math.floor(z / 16)}`, l = cell.get(k); if (l) l.push([x, z]); else cell.set(k, [[x, z]]); } }
      }
      // Build the street-detail corridor once, independent of the current train position.
      const close = new Set<number>();
      for (let i = 0; i < n; i += 3) {
        const x = Math.round(this.route.X[i] / 32), z = Math.round(this.route.Z[i] / 32);
        for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++)
          if (a*a + b*b <= 25) close.add((x + a) * 65536 + z + b);
      }
      Tile.detailed = (x, z) => close.has(Math.round(x / 32) * 65536 + Math.round(z / 32));
      Tile.foul = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 2)); for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n, cx = Math.floor(x / 16), cz = Math.floor(z / 16); for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) for (const [px, pz] of cell.get(`${cx + u},${cz + v}`) ?? []) if ((px - x) ** 2 + (pz - z) ** 2 < 9.6) return true; } return false; };
      Tile.skip = (x, z) => { const e = x - ATOCHA.x, n = -(z - ATOCHA.z), a = e * .77014 + n * .63787, b = -e * .63787 + n * .77014; return (a > -200 && a < -56 && b > -205 && b < 425) || (a > -66 && a < 40 && b > 110 && b < 252); };
      Tile.yard = (x, z) => { const e = x - ATOCHA.x, n = -(z - ATOCHA.z), a = e * .77014 + n * .63787, b = -e * .63787 + n * .77014; return a > -205 && a < 75 && b > -1000 && b < 430; };
      const band = new Map<string, [number, number][]>(), B = Tile.BAND, seen = new Set<string>(); for (let i = 0; i < n; i += 2) { if (this.route.tunnel(i * this.route.length / (n - 1))) continue; const cx = Math.floor(this.route.X[i] / B), cy = Math.floor(-this.route.Z[i] / B); for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) { const X = cx + u, Y = cy + v, k = `${X},${Y}`; if (seen.has(k)) continue; seen.add(k); const T = `${X >> 4},${Y >> 4}`, l = band.get(T), c: [number, number] = [(X & 15) * B, (Y & 15) * B]; if (l) l.push(c); else band.set(T, [c]); } } Tile.band = (x, y) => band.get(`${x / 512},${y / 512}`) ?? [];
      Tile.clearFn = (x, z) => !grid.has(`${Math.round(x / 6)},${Math.round(z / 6)}`); const p = this.route.at(this.sim.s), f = this.route.frame(this.sim.s); this.rebase(p); { const r = this.route, H = r.stations.map(st => { const l = st.plats.length ? Math.max(...st.plats.map(q => q[1])) : st.s, a = st.plats.length ? Math.min(...st.plats.map(q => q[0])) : st.s, c = r.at((a + l) / 2); return [c.x, c.z, (l - a) / 2]; }); await this.terrain.span((x, z) => H.some(h => Math.hypot(h[0] - x, h[1] - z) < h[2])); } await this.terrain.update(p.x, p.z, f.t.x, f.t.z, true); }
    else this.rebase(this.route.at(this.sim.s));
    progress(.7, 'Placing stations'); await tick(); this.rail = new Railway(this.route, this.terrain, this.quality, this.sim); if (this.quality !== 'low') this.gi = new Gi(this.quality === 'high' ? 64 : 40); this.rail.rebase(this.origin); this.rail.prepare(); for (const c of this.model.cars) c.group.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh && !Array.isArray(m.material) && !m.material.transparent && !o.renderOrder) o.renderOrder = -5; }); /* the cab hides half of the picture: drawn first, nothing behind it is worked out */ this.stage = new Stage(this.renderer, this.scene, this.camera, () => this.post?.target ?? this.crisp.target); this.rail.stage = this.stage; this.scene.add(this.rail.group); this.rail.update(this.sim.s, true);
    if (this.route.line !== 'C-9') { this.traffic = await Traffic.make(this.route, this.rail, this.quality, o.train, { double: !!o.double, weekend: !!o.weekend }); this.traffic.rebase(this.origin); this.scene.add(this.traffic.group); }
    this.arc = new Arc(o.train); this.model.cars[this.arc.car].group.add(this.arc.group);
    progress(.9, 'Warming up'); await tick(); this.under = this.route.tunnel(this.sim.s) ? 1 : 0; this.audio = new TrainAudio(o.train); await this.audio.loadRecordings(); if (!this.route.metro) void this.audio.loadPa(); this.motion.onJoint = (v, hard) => this.audio?.joint(v, hard); const audioReady = this.audio.loadReal(this.quality !== 'high' || matchMedia('(pointer: coarse)').matches).then(c => { if (c && o.train !== 's442') this.onSay?.(`Real train sounds recorded by ${c}`); }); if (o.train === 's442') await audioReady; this.frame(1 / 60); await this.stage.compile(this.scene); progress(1, 'Ready');
  }
  /** Frames per second aimed at: at most MAX_FPS, and where the screen allows, every second or third of its own pictures, so that all last equally long. */
  private goal = MAX_FPS;
  run() { this.last = performance.now(); let due = this.last, was = this.last, k = 0, each = 0; const step = 1000 / MAX_FPS, gaps: number[] = [], f = (n: number) => { this.raf = requestAnimationFrame(f);
    gaps.push(n - was); was = n; if (gaps.length > 90) { const hz = 1000 / [...gaps].sort((a, b) => a - b)[30], z = [60, 75, 90, 120, 144, 165].find(x => Math.abs(hz / x - 1) < .06) ?? 0, m = Math.ceil(z / MAX_FPS - .01); each = m > 1 && z / m >= 40 ? m : 0; this.goal = each ? z / each : MAX_FPS; gaps.length = 0; }
    if (this.full(n)) return; if (each) { if (++k < each && n - this.last < 1000 / this.goal - 2) return; k = 0; due = n; } else { if (n < due) return; due = n - due > step ? n + step : due + step; } const dt = Math.min(.1, (n - this.last) / 1000); this.last = n; this.adapt(dt); this.frame(dt); this.sent(n); }; this.raf = requestAnimationFrame(f); }
  /** Pictures handed to the graphics chip and not finished. A long queue would show every touch that much later, so no more than two wait there. */
  private sentF: WebGLSync[] = []; private sentAt = 0; private jam = 0;
  private full(n: number) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext, q = this.sentF; while (q.length && gl.getSyncParameter(q[0], gl.SYNC_STATUS) === gl.SIGNALED) gl.deleteSync(q.shift()!);
    if (q.length < (n - lag.at < 600 ? 1 : 2) /* while a finger acts the queue is kept shorter still */) { this.jam *= .98; return false; } if (n - this.sentAt > 120) { for (const s of q.splice(0)) gl.deleteSync(s); return false; } this.jam = Math.min(1, this.jam + .04); return true;
  }
  private sent(n: number) { const gl = this.renderer.getContext() as WebGL2RenderingContext, s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (s) this.sentF.push(s); gl.flush(); this.sentAt = n; }
  /** Size of the scene's own picture; the canvas has the pixels of the display, for what has to be read. */
  private fit() { this.size.set(Math.round(innerWidth * this.dpr), Math.round(innerHeight * this.dpr)); if (!this.post) this.crisp.setSize(this.size.x, this.size.y); }
  private size = new THREE.Vector2(4, 4);
  /** What the player can read out: frames per second and the size of the picture. */
  get rate() { return `${Math.round(this.fps)} fps · ${this.size.x}×${this.size.y}${lag.ms ? ` · touch ${Math.round(lag.ms)} ms` : ''}`; }
  /** Trade resolution for frame rate on slower phones, and at the smallest picture some of what is in it. */
  private adapt(dt: number) { if (!dt) return; this.fps = 1 / (1 / this.fps + (dt - 1 / this.fps) * .04); if (this.res === '720') return; this.calm -= dt; /* after making the picture smaller, wait a good while before trying a larger one: each change is felt */ this.dprT += dt; if (this.dprT < (this.fps < this.goal * .55 ? 1.5 : 4)) return; const max = this.top, min = this.res === '1080' ? max : this.least(); if (this.fps < this.goal * (this.jam > .3 ? .92 : .8) /* a chip that is always behind also answers late */ && (this.dpr > min || this.ease < EASE)) { if (this.dpr > min) { this.dpr = Math.max(min, this.dpr * .86); this.share = this.dpr / this.top; this.fit(); } else this.ease++; if (this.res === 'auto') this.keep(); this.dprT = 0; this.calm = 90; } else if (this.fps > this.goal * .96 && (this.dpr < max || this.ease) && this.calm < 0) { if (this.ease) this.ease--; else { this.dpr = Math.min(max, this.dpr * 1.06); this.share = this.dpr / this.top; this.fit(); } if (this.res === 'auto') this.keep(); this.dprT = 0; } }
  private rebase(p: THREE.Vector3) { this.flyP.add(this.origin).sub(p); const was = this.origin.clone(); this.origin.set(Math.round(p.x), Math.round(p.y), Math.round(p.z)); this.post?.shift(was.sub(this.origin).negate()); this.flyP.add(p).sub(this.origin); this.terrain?.rebase(this.origin); this.marks?.rebase(this.origin); this.rail?.rebase(this.origin); this.traffic?.rebase(this.origin); }
  get clock() { const s = Math.floor(this.sim.time) % 86400, p = (n: number) => String(Math.floor(n)).padStart(2, '0'); return `${p(s / 3600)}:${p(s / 60 % 60)}`; }
  private place(m: TrainModel, s: number, lat: (s: number) => number, dir: 1 | -1, bump: number) {
    const M = new THREE.Matrix4(); let off = 0;
    m.cars.forEach((c, i) => {
      const cs = s - dir * (off + c.length / 2); off += c.length; const pt = (z: number) => { const f = this.route.frame(THREE.MathUtils.clamp(cs - dir * z, 0, this.route.length), this.origin), d = lat(cs); return f.p.addScaledVector(f.r, d); };
      const a = pt(c.pivots[0]), b = pt(c.pivots[1]), s0 = THREE.MathUtils.clamp(cs, 0, this.route.length), k = this.route.cant(s0), up = new V3(0, 1, 0); if (k) { a.y += Math.abs(this.route.cant(cs - dir * c.pivots[0])) * this.route.halfGauge; b.y += Math.abs(this.route.cant(cs - dir * c.pivots[1])) * this.route.halfGauge; const f = this.route.frame(s0); up.addScaledVector(f.r, k).normalize(); } const z = b.clone().sub(a).normalize(), x = up.clone().cross(z).normalize(); up.crossVectors(z, x); M.makeBasis(x, up, z); c.group.quaternion.setFromRotationMatrix(M); c.group.position.copy(a).addScaledVector(z, -c.pivots[0]);
      if (bump) { const t = this.t * 7 + i * 1.7, w = (Math.sin(t) + Math.sin(t * 1.63 + 1)) * bump; c.group.position.y += w * .004; c.group.rotateZ(w * .0016); }
      for (const g of c.bogies) { const h = 3, p = pt(g.z - h), q = pt(g.z + h).sub(p), v = q.applyQuaternion(c.group.quaternion.clone().invert()); g.group.rotation.y = Math.atan2(v.x, v.z); }
    });
  }
  frame(dt: number) {
    { const s = this.sky.sun.shadow as Rings, e = this.ease; s.wide = this.cam !== 0; s.slow = e > 0; Swarm.near = 1 - .15 * THREE.MathUtils.clamp(e - 1, 0, 2); if (this.post) this.post.contact = e < EASE; else if (this.quality === 'medium') this.crisp.samples = e < EASE ? 4 : 2; }
    const sim = this.sim, r = this.route; if (!this.paused) { this.t += dt; let k = dt; while (k > 1e-6 && !sim.finished) { sim.step(Math.min(k, 1 / 60)); k -= 1 / 60; } }
    for (const e of sim.events()) this.event(e);
    const head = r.at(sim.s); if (head.distanceTo(this.origin) > 400) this.rebase(head); const kmh = sim.v * 3.6, cs = sim.s - (this.cam === 1 ? 20 : 2); if (!this.day) this.day = new Daylight(r, this.rail); this.day.update(sim.s, this.origin, dt, !!this.ave && Math.hypot(head.x - ATOCHA.x, head.z - ATOCHA.z) < 260); this.under = this.day.dark(cs); const deep = this.day.deep;
    this.place(this.model, sim.s, () => 0, 1, Math.min(1, kmh / 70)); this.traffic?.update(this.paused ? 0 : dt, { s: sim.s, v: sim.v, time: sim.time, night: this.sky.night, under: this.under, camera: this.camera.position, playerLength: this.model.length });
    const y = sim.sys, f = r.frame(sim.s, this.origin); { /* the eye takes a moment to get used to the light */ this.eye += (this.under - this.eye) * Math.min(1, dt * (this.eye > this.under ? 1.1 : .8)); const n = this.sky.night; this.renderer.toneMappingExposure = .9 * (1 + .26 * this.eye * (1 - n) + .12 * this.eye * n + .2 * n * (1 - this.eye)) * (1 - this.shade * .1 * (1 - n)); this.sky.update(sim.time, deep, f.p, deep); } const dark = Math.max(this.under, this.sky.night);
    if (this.terrain) { this.terrain.mat.night(this.sky.night); const see = (deep < .97 || !r.tunnel(sim.s + 400) || !r.tunnel(Math.max(0, sim.s - 200))) && (!r.tunnel(sim.s) || this.rail.bored(sim.s)); this.terrain.group.visible = see; if (this.marks) this.marks.group.visible = see; const c = r.at(Math.min(r.length, sim.s + 160)); this.terrain.streets.update(this.paused ? 0 : dt, c.x, c.z, this.origin, see); }
    this.puerta(dt, head);
    this.spot.position.copy(f.p).add(new V3(0, 1.4, 0)).addScaledVector(f.t, .6); this.spot.target.position.copy(r.frame(Math.min(r.length, sim.s + 70), this.origin).p); this.spot.intensity = y.battery ? Math.max(dark, this.sky.rain * .25 * (1 - this.under)) * [0, 55, 190][y.head] : 0;
    const lit = `${y.battery}${y.head}${y.tail}${y.saloon}${y.live}`; if (lit !== this.lit) { this.lit = lit; this.model.setLights({ head: y.battery && y.head > 0, tail: y.battery && y.tail, interior: y.battery ? y.saloon / 2 * (y.live ? 1 : .45) : 0 }); } this.model.setPantograph?.(y.pantoUp);
    this.model.setDoors(-1, sim.doors[0]); this.model.setDoors(1, sim.doors[1]);
    const cabState = this.state(dark);
    if (this.cabPanel) {
      const show = this.cabPanel.enabled && this.cam === 0 && this.seat === 0;
      this.cabPanel.canvas.hidden = !show;
      this.model.cars[0].group.visible = !show;
      if (show) this.cabPanel.paint(cabState);
    }
    this.model.update(this.paused ? 0 : dt, cabState); this.model.cab.visible = this.cam === 0 || this.cam === 1; this.model.setView?.(this.cam === 0 && this.lean < .6); this.cabLamp.intensity = this.cam === 0 && y.battery ? (y.cabLight ? 1.6 : y.deskLight ? dark * .5 : 0) : 0; { /* the other train takes the daylight from one side; at night its windows sweep the cab, one soft wave a car */ const m = feel.motion ? this.traffic?.meeting : null, k = m && m.k > .02 ? m.k : 0; this.shade += (k - this.shade) * Math.min(1, dt * 9); if (this.shade > .01 && dark > .4 && this.cam === 0) this.cabLamp.intensity += this.shade * dark * (.3 + .3 * Math.sin(this.sweep += Math.min(12, (m ? m.rel / m.car : 0) * 6.283) * dt)); } if (this.terrain) this.terrain.mat.clearR.value = this.cam === 1 || this.cam === 2 ? 17 : 0;
    const h = Math.hypot(f.t.x, f.t.z), wp = f.p.clone().add(this.origin); void this.terrain?.update(wp.x, wp.z, f.t.x / h, f.t.z / h); if (!this.busy) { this.busy = true; this.rail.update(sim.s); this.stage.tick(); this.busy = false; }
    {
      const d = this.paused ? 0 : dt, a = r.frame(Math.max(0, sim.s - 12)).t, b = r.frame(Math.min(r.length, sim.s + 12)).t;
      this.motion.update(d, { s: sim.s, v: sim.v, accel: sim.accel, power: Math.abs(sim.effort), bend: (a.z * b.x - a.x * b.z) / 24 * -1, cant: r.cant(sim.s), meet: this.traffic?.meeting ?? null, metro: r.metro }); this.audio?.meet(this.paused || r.metro ? null : this.traffic?.meeting ?? null, this.cam === 0 || this.cam === 3); this.arc?.update(d, { v: sim.v, effort: sim.effort, contact: y.live, rain: this.sky.rain * (1 - this.under) }); if (this.terrain && !this.paused && feel.motion) this.terrain.mat.wind.value += dt * (1 + this.sky.rain);
      const n = Math.abs(sim.lever) < .5 ? 0 : Math.sign(sim.lever); if (n !== this.notch) { this.notch = n; if (!sim.auto && !this.paused) haptics.tick(n === 0 ? 22 : 10); }
    } this.press.update(dt, this.camera);
    this.rail.tick(dt, { clock: this.clock, night: dark, open: Math.max(...sim.doors), s: sim.s }); this.gi?.update(this.rail.lightAt(sim.s), () => this.sky.light(), dt); this.view(dt); this.rain?.update(this.paused ? 0 : dt, this.camera.position, f.t.clone().multiplyScalar(this.cam === 2 ? 0 : sim.v * y.way), 1 - this.under);
    for (const k of sim.asfa.sounds.splice(0)) this.audio?.asfa(k);
    if ((y.asfaAlert || y.vigilanceAlert) && this.t > this.alertAt) { this.alertAt = this.t + .4; this.audio?.alert(); haptics.alarm(); }
    const cr = 1 - Math.min(1, r.frame(sim.s).t.dot(r.frame(Math.min(r.length, sim.s + 40)).t)); this.audio?.systems(y, { emergency: sim.emergency, braking: sim.effort < -.05 || (sim.v < .05 && !(sim.effort > 0)), live: y.live, aspect: this.state(dark).aspect }); this.audio?.update(dt, { view: this.cam, dist: this.cam === 2 ? this.camera.position.distanceTo(f.p) : 6, bend: Math.min(250, 40 * sim.v * sim.v * cr * 2 / 40 * 10), v: sim.v, effort: sim.effort, accel: sim.accel, s: sim.s, tunnel: this.under, inside: this.cam === 0 || this.cam === 3, doorOpen: Math.max(...sim.doors), curve: Math.sqrt(cr) * 3, paused: this.paused, live: y.live, emergency: sim.emergency, climate: y.climate, compressor: y.compressorRunning, rain: this.sky.rain * (1 - this.under) });
    this.marks?.update(this.sky.night, this.camera.position); if (this.post) { const u = this.post.sun; u.dir.copy(this.sky.to); u.color.copy(this.sky.sun.color); u.k = this.sky.shine * THREE.MathUtils.lerp(.55, .16, THREE.MathUtils.smoothstep(this.sky.to.y, .08, .5)); } if (this.post) this.post.render(this.scene, this.camera, this.model.cars[0].group, this.model.length, this.model.cars[0].length / 2, dt, this.size); else { this.renderer.setRenderTarget(this.crisp.target); this.renderer.render(this.scene, this.camera); const I = this.renderer.info.render, c = I.calls, n = I.triangles; this.crisp.present(); I.calls = c; I.triangles = n; } this.crisp.draw(this.scene, this.camera, this.post?.target ?? this.crisp.target, this.sky.rain > .05 && this.cam === 0 ? 0 : 70); this.onFrame?.(this, dt);
  }
  state(night: number): CabState { const s = this.sim, k = s.v * 3.6, br = Math.max(0, -s.effort); return { speed: k, limit: s.limit, target: Math.min(s.target, Math.floor(s.asfa.control ?? 999)), lever: s.lever, emergency: s.emergency, effort: s.effort, brakeCyl: br * 3.8 * (k < 18 || s.emergency ? 1 : .35) + (s.v < .05 ? 1.6 : 0), brakePipe: s.emergency ? 0 : 5 - br * 1.5, mainRes: s.sys.mainRes, lineVolts: (s.sys.pantoUp > .98 ? 1 : 0) * (this.route.metro ? 600 : this.route.line === 'C-9' ? 1500 : 3000) * (1.04 - Math.max(0, s.effort) * .07 + Math.max(0, br - .1) * .04), doors: [...s.doors], doorsLocked: s.doorsClosed, headlights: s.sys.battery && s.sys.head > 0, cabLight: s.sys.battery && s.sys.cabLight, wipers: s.sys.wipers > 0, sys: s.sys, horn: this.horn, nextStation: s.stopNow?.st.name ?? 'Fin de trayecto', distance: Math.max(0, s.distance), line: this.route.line, destination: this.route.stations[this.route.stations.length - 1].name, clock: this.clock, aspect: s.aspect, night }; }
  private event(e: SimEvent) {
    const a = this.audio, metro = this.route.metro, last = this.route.stations[this.route.stations.length - 1].name;
    if (e.type === 'doorsOpen' || e.type === 'doorsClose') haptics.thud(); else if (e.type === 'emergency') haptics.emergency(); else if (e.type === 'overspeed' || e.type === 'spad' || e.type === 'wrongSide') haptics.alarm();
    if (e.type === 'doorsOpen' && !metro && (this.sim.next % 3 === 1 || this.audio?.hasCalls(this.route.stations[this.sim.next]?.name ?? ''))) setTimeout(() => { if (!this.paused && this.sim.doors[0] + this.sim.doors[1] > 0) { const t = this.route.stations[this.sim.next]; this.audio?.stationCall(this.sim.next + (this.sim.time / 600 | 0), t?.name, (this.route.d.walks ?? []).some(w => Math.abs(w[0] - (t?.s ?? -1e9)) < 200), !!t?.ug); } }, 2600);
    if (e.type === 'doorsOpen' || e.type === 'doorHeld') a?.doors(true); else if (e.type === 'doorsClose') a?.doors(false); else if (e.type === 'overspeed' || e.type === 'radio') a?.warn(); else if (e.type === 'emergency') a?.brakeRelease(); else if (e.type === 'wrongSide') { a?.doors(true); a?.warn(); }
    else if (e.type === 'approach' && e.stop) { const n = e.stop.st.name; a?.announce(`${n}@${this.route.d.line}${n === last ? '!' : ''}`, n); }
    else if (e.type === 'depart' && !metro) a?.announce(`Destino ${last}`);
    this.onEvent?.(e);
  }
  doors() { const s = this.sim, side: Side = s.doors[0] > 0 ? -1 : s.doors[1] > 0 ? 1 : s.stopNow?.side ?? 1; return s.toggleDoors(side); }
  setHorn(on: boolean, low = false) { if (on !== this.horn) haptics.horn(on); this.horn = on; this.audio?.horn(on, low); }
  /** Where the stopping mark is on the screen, in pixels, or null when it is not in view from the driver's seat. */
  markAt(): [number, number] | null {
    const st = this.sim.stopNow; if (!st || this.cam !== 0) return null; const f = this.route.frame(st.stop, this.origin), p = f.p.clone().addScaledVector(f.r, st.side * 2.2).add(new V3(0, 3.7, 0)).project(this.camera);
    return p.z > 1 || Math.abs(p.x) > .96 || Math.abs(p.y) > .9 ? null : [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight];
  }
  /** What the driver looks at from the seat; see VIEWS. */ seat = 0; private lean = 0; private leanTo: 1 | -1 = -1;
  /** Index in VIEWS. */
  get viewing() { return VIEWS.findIndex(v => v[1] === this.cam && v[2] === (this.cam ? 0 : this.seat)); }
  setView(i: number) { const v = VIEWS[i % VIEWS.length], stay = this.cam === 0 && v[1] === 0; this.cam = v[1]; this.seat = v[2]; if (this.seat === 2) this.leanTo = this.sim.stopNow?.side ?? -1;
    this.zoom = this.seat === 1 && (this.def.id === 'civia465' || this.def.id === 's442') ? .86 : stay && this.seat === 1 ? 1.15 : 1;
    if (stay) { this.lastInput = -1e9; return; }
    [this.yaw, this.pitch] = this.gaze();
    if (this.cam === 1) {
      this.yaw = this.def.id === 's442' ? -.48 : 2.62;
      if (this.def.id === 's442') this.zoom = 1.28;
    }
    this.flyS = -1e9; }
  /** Direction the driver's head comes back to. */
  private gaze(): [number, number] {
    if (this.cam || !this.seat) return [0, 0]; if (this.seat === 1) { const f = this.focus && this.toward(this.focus); if (f) return f; if (this.def.id === 'civia465') return [0, -.52]; if (this.def.id === 's442') return [.21,-.46]; const P = (['compressor', 'breaker', 'panto', 'lights', 'saloon', 'reverser', 'lever'] as CabAction[]).map(a => this.toward(a)?.[1]).filter(x => x !== undefined); return [0, P.length ? THREE.MathUtils.clamp(P.reduce((a, b) => a + b, 0) / P.length + .05, -.5, -.15) : -.4]; }
    return [(this.sim.v < 1 ? 2.86 : .12) * -this.leanTo, -.06];
  }
  /** Control the driver looks at in the desk view. */ focus: CabAction | null = null;
  /** Turn of the head towards a control. */
  private toward(a: CabAction): [number, number] | null { const o = this.spot3(a), e = this.model.eye; if (!o) return null; const p = this.model.cars[0].group.worldToLocal(o.getWorldPosition(new V3())).sub(e); return [Math.atan2(-p.x, -p.z), Math.atan2(p.y, Math.hypot(p.x, p.z)) + .055]; }
  private spot3(a: CabAction) { let o = this.spots.get(a); if (o === undefined) { o = null; this.model.cab.traverse(x => { if (!o && x.userData.action === a) o = x; }); this.spots.set(a, o); } return o; }
  /** Where a control of the cab is on the screen: x, y and radius in pixels. */
  spotAt(a: CabAction): [number, number, number] | null {
    if (this.cam || this.seat === 2) return null; const o = this.spot3(a); if (!o) return null;
    const m = o as THREE.Mesh, w = m.getWorldPosition(new V3()), d = w.distanceTo(this.camera.position), p = w.project(this.camera); if (p.z > 1 || Math.abs(p.x) > .97 || Math.abs(p.y) > .97) return null; if (!m.geometry?.boundingSphere) m.geometry?.computeBoundingSphere(); const R = THREE.MathUtils.clamp((m.geometry?.boundingSphere?.radius ?? .03) * .8, .02, .06);
    return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight, Math.max(20, R / d / Math.tan(this.camera.fov * Math.PI / 360) * innerHeight / 2)];
  }
  private spots = new Map<CabAction, THREE.Object3D | null>();
  /** Works any control, from the cab or the panel. Tells the driver why when it can't be used. */
  action(a: CabAction) {
    const s = this.sim, y = s.sys, was = [y.breaker, y.panto]; this.audio?.click(); let no: string | null = null;
    switch (a) {
      case 'doorsL': case 'doorsR': { const side = a === 'doorsL' ? -1 : 1; if (!s.toggleDoors(side)) no = y.battery ? 'Stop before opening the doors' : 'Switch the battery on first'; break; }
      case 'doorsClose': for (const side of [-1, 1] as const) if (s.doors[side < 0 ? 0 : 1] > 0) s.toggleDoors(side); break;
      case 'horn': case 'hornLow': this.setHorn(true, a === 'hornLow'); setTimeout(() => this.setHorn(false), 600); break;
      case 'sand': y.sand = true; setTimeout(() => (y.sand = false), 4000); break;
      case 'announce': this.event({ type: 'approach', stop: s.stopNow }); break;
      case 'announceDoors': this.audio?.announce('Puertas'); break;
      case 'lever': break; // drag it; it springs back
      default: no = y.use(a);
    }
    if (was[0] !== y.breaker || was[1] !== y.panto) { this.audio?.thump(); haptics.thud(); if (was[1] && !y.panto && this.sim.sys.breaker) this.arc?.strike(1.4); } if (no) this.onSay?.(no);
  }
  onSay?: (t: string) => void;
  /** Cab control under a finger. Tries the exact point, then a small ring round it, so little switches are easy to hit. */
  private pick(x: number, y: number, by = 'mouse', down?: (release: () => void) => void): CabAction | null {
    if (this.cabPanel && !this.cabPanel.canvas.hidden) return this.cabPanel.pick(x,y);
    const h = new THREE.Raycaster(); h.far = 4;
    for (const [r, n] of by === 'mouse' ? [[0, 1], [9, 6], [18, 10]] : [[0, 1], [10, 6], [20, 10], [30, 12]]) for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2; h.setFromCamera(new THREE.Vector2((x + Math.cos(a) * r) / innerWidth * 2 - 1, 1 - (y + Math.sin(a) * r) / innerHeight * 2), this.camera);
      let o: THREE.Object3D | null = h.intersectObject(this.model.cab, true)[0]?.object ?? null; while (o && !o.userData.action) o = o.parent; if (o) { o.getWorldPosition(this.hitAt); if (down && o.userData.depress) down(o.userData.depress()); } if (o) return o.userData.action as CabAction;
    }
    return null;
  }
  private pointer() {
    const P = new Map<number, [number, number]>(); const gone = new Map<number, number>(); let pinch = 0, drag = -1; const c = this.canvas;
    const releases = new Map<number, () => void>();
    const release = (e: PointerEvent) => { releases.get(e.pointerId)?.(); releases.delete(e.pointerId); };
    c.addEventListener('lostpointercapture', release);
    c.addEventListener('pointerup', release);
    c.addEventListener('pointercancel', release);
    c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); gone.set(e.pointerId, 0); pinch = 0; if (this.cam === 0 && drag < 0 && !this.sim.auto && this.pick(e.clientX, e.clientY, e.pointerType, end => releases.set(e.pointerId,end)) === 'lever') drag = e.pointerId; });
    c.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; P.set(e.pointerId, [e.clientX, e.clientY]); gone.set(e.pointerId, gone.get(e.pointerId)! + Math.hypot(dx, dy)); this.lastInput = this.t; if (drag === e.pointerId) { this.sim.pedal = THREE.MathUtils.clamp((this.sim.pedal ?? 0) - dy / 90, -1, 1); return; } const eyes = [...P].filter(([id]) => id !== drag).map(([, q]) => q); if (eyes.length > 1) { const [a, b] = eyes, d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) this.zoom = THREE.MathUtils.clamp(this.zoom * d / pinch, .55, 3.2); pinch = d; return; } const k = (this.cam === 1 ? .006 : -.0032) / Math.sqrt(this.zoom); this.yaw += dx * -k * (this.cam === 1 ? 1 : -1); this.pitch = THREE.MathUtils.clamp(this.pitch + dy * k * (this.cam === 1 ? 1 : 1) * (this.cam === 1 ? 1 : -1) * (this.cam === 1 ? 1 : -1), -1.1, 1.1); if (this.cam === 0) this.yaw = THREE.MathUtils.clamp(this.yaw, -2.4, 2.4); });
    const up = (e: PointerEvent) => { const held = drag; if (e.pointerId === drag) { drag = -1; this.sim.pedal = 0; } const far = gone.get(e.pointerId) ?? 99; gone.delete(e.pointerId); pinch = 0; if (P.delete(e.pointerId) && far < (e.pointerType === 'mouse' ? 8 : 18) && this.cam === 0 && e.type === 'pointerup') { const hit = this.pick(e.clientX, e.clientY, e.pointerType); if (hit && !(held === e.pointerId && hit === 'lever')) { haptics.tap(); if (!this.cabPanel || this.cabPanel.canvas.hidden) this.press.at(this.model.cars[0].group, this.hitAt); this.action(hit); } } }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', e => { if (e.pointerId === drag) { drag = -1; this.sim.pedal = 0; } P.delete(e.pointerId); gone.delete(e.pointerId); pinch = 0; });
    c.addEventListener('wheel', e => { e.preventDefault(); this.zoom = THREE.MathUtils.clamp(this.zoom * Math.exp(-e.deltaY * .0012), .55, 3.2); }, { passive: false });
  }
  private view(dt: number) {
    const c = this.camera, car = this.model.cars[0].group, s = this.sim, r = this.route; let fov = 56;
    if (this.cam === 0 || this.cam === 3) {
      if (this.cam === 0 && this.t - this.lastInput > 14) { const k = Math.min(1, dt * (this.lastInput < -1e8 ? 6 : 1.6)), [gy, gp] = this.gaze(); this.yaw += (gy - this.yaw) * k; this.pitch += (gp - this.pitch) * k; } this.lean += ((this.cam === 0 && this.seat === 2 ? 1 : 0) - this.lean) * Math.min(1, dt * 7);
      const pv = this.model.passengerView; const g = this.cam === 0 ? car : this.model.cars[pv.car].group, e = (this.cam === 0 ? this.model.eye : pv.pos).clone(); if (this.cam === 0 && this.lean > .002) e.x += (this.leanTo * 1.86 - e.x) * this.lean; const M = feel.motion ? this.motion : null; if (M) e.add(M.pos);
      c.position.copy(e).applyMatrix4(g.matrixWorld.compose(g.position, g.quaternion, g.scale)); c.quaternion.copy(g.quaternion); if (M) c.quaternion.multiply(new THREE.Quaternion().setFromEuler(M.rot)); c.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(this.pitch - (this.cam === 0 ? .055 : .04), this.yaw + (this.cam === 3 ? 0 : 0), 0, 'YXZ')));
    } else if (this.cam === 1) {
      const f = r.frame(Math.max(0, s.s - 14), this.origin), base = Math.atan2(-f.t.x, -f.t.z), tun = r.tunnel(s.s), d = (tun ? 11 : 30) / this.zoom, el = THREE.MathUtils.clamp(.16 + this.pitch, .02, 1.3), a = base + this.yaw + Math.PI * 0; const o = new V3(Math.sin(a) * Math.cos(el), Math.sin(el), Math.cos(a) * Math.cos(el)).multiplyScalar(-d); o.y = Math.abs(o.y); const at = f.p.clone().add(new V3(0, 1.9, 0)); if (tun) { const n = r.frame(s.s, this.origin); at.copy(n.p).add(new V3(0, 1.7, 0)); const x = o.dot(n.r), z = o.dot(n.t); o.addScaledVector(n.r, THREE.MathUtils.clamp(x, -1.9, 1.9) - x).addScaledVector(n.t, Math.max(5, Math.abs(z)) - z); o.y = Math.min(o.y, 1.3); } c.position.copy(at).add(o); const gh = this.terrain?.height(c.position.x + this.origin.x, c.position.z + this.origin.z); if (gh != null && !tun) c.position.y = Math.max(c.position.y, gh - this.origin.y + 1); c.lookAt(at); fov = 50;
    } else {
      if (s.s - this.flyS > 130 || s.s < this.flyS - 260) { this.flyS = Math.min(r.length - 5, s.s + Math.max(70, s.v * 6)); const f = r.frame(this.flyS, this.origin), tun = r.tunnel(this.flyS), T = r.tracksAt(this.flyS), st = r.stations.find(x => x.plats.some(p => this.flyS > p[0] && this.flyS < p[1])); let d = tun ? 2.2 : T[T.length - 1] + 6 + Math.random() * 4; if (st) { const p = [...st.plats].filter(p => this.flyS > p[0] && this.flyS < p[1]).sort((a, b) => Math.min(Math.abs(a[2]), Math.abs(a[3])) - Math.min(Math.abs(b[2]), Math.abs(b[3])))[0]; d = p[2] + p[3] > 0 ? p[2] + .75 : p[3] - .75; } this.flyP.copy(f.p).addScaledVector(f.r, d); const g = this.terrain?.height(this.flyP.x + this.origin.x, this.flyP.z + this.origin.z); this.flyP.y = st || tun || g == null ? f.p.y + 2.4 : Math.max(f.p.y + 1.6, g - this.origin.y + 1.9); }
      const f = r.frame(Math.max(0, s.s - 12), this.origin); c.position.copy(this.flyP); c.lookAt(f.p.add(new V3(0, 1.8, 0))); const dist = c.position.distanceTo(f.p); fov = THREE.MathUtils.clamp(2 * Math.atan(9 / dist) * 57.3, 14, 58);
    }
    const target = this.cam === 0 || this.cam === 3 ? fov / Math.max(.8, this.zoom) : fov; if (Math.abs(c.fov - target) > .05) { c.fov = target; c.updateProjectionMatrix(); } this.sky.dome.position.copy(c.position);
  }
  /** Occasional train the other way on the neighbouring track. */
  private ave?: Atocha; private aveOn = false;
  /** Load the AVE station as the train gets near it and drop it afterwards. */
  private puerta(dt: number, head: THREE.Vector3) {
    if (!this.terrain || !this.rail) return; const d = Math.hypot(head.x - ATOCHA.x, head.z - ATOCHA.z), R = this.quality === 'low' ? 1500 : 3000;
    if (d < R && !this.aveOn) { this.aveOn = true; const g = new Set<string>(), put = (x: number, z: number) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) g.add(`${Math.round(x / 1.1) + a},${Math.round(z / 1.1) + b}`); }, line = (ax: number, az: number, bx: number, bz: number) => { if (Math.hypot(ax - ATOCHA.x, az - ATOCHA.z) > 4000) return; const n = Math.ceil(Math.hypot(bx - ax, bz - az)) || 1; for (let i = 0; i <= n; i++) put(ax + (bx - ax) * i / n, az + (bz - az) * i / n); }; for (let i = 0; i + 1 < this.route.n; i++) line(this.route.X[i], this.route.Z[i], this.route.X[i + 1], this.route.Z[i + 1]); for (const t of this.rail.nb) for (let i = 0; i + 1 < t.pts.length; i++) line(t.pts[i].x, t.pts[i].z, t.pts[i + 1].x, t.pts[i + 1].z);
      void Atocha.load(this.quality, this.terrain, (x, z) => g.has(`${Math.round(x / 1.1)},${Math.round(z / 1.1)}`)).then(a => { if (!this.aveOn || !this.terrain) { a.dispose(); return; } this.ave = a; this.scene.add(a.group); this.stage.enter(a.group); }).catch(() => { /* the line runs without it */ }); }
    if (d > R + 500 && this.aveOn) { this.aveOn = false; if (this.ave) this.stage.leave(this.ave.group); this.ave?.dispose(); this.ave = undefined; }
    if (this.terrain) { const H = this.terrain.mat.hall.value, o = this.origin; H.set(ATOCHA.x - o.x, ATOCHA.y - o.y, ATOCHA.z - o.z, this.aveOn ? 1 : 0); }
    this.ave?.update(this.paused ? 0 : dt, this.sim.time, this.origin, this.sky.night, this.day?.deep ?? 0, d);
  }
  private calm = 0; private stage!: Stage;
  /** Light bounced around inside the stations; not on the lowest quality. */ gi?: Gi;
  dispose() { this.cabPanel?.canvas.remove(); this.crisp.dispose(); HALL.intensity = 0; this.gi?.dispose(); this.day?.dispose(); this.ave?.dispose(); this.aveOn = false; cancelAnimationFrame(this.raf); haptics.stop(); this.arc?.dispose(); removeEventListener('resize', this.resize); this.audio?.dispose(); this.rail?.dispose(); this.terrain?.dispose(); this.marks?.dispose(); this.model?.dispose(); this.traffic?.dispose(); this.sky?.dispose(); this.post?.dispose(); this.rain?.dispose(); this.renderer.dispose(); }
}
