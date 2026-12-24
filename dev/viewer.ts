// Model viewer. ?train=civia465|s446|m3400 or ?route=C7F&st=11
// &cam=x,y,z&look=x,y,z (vehicle coords, or s-offset/up/lateral for stations: cam=lateral,up,alongOffset) &fov=50 &doors=1 &cab=1 &eye=1 &night=0..1 &q=high
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { CabState, Quality, StationCtx, TrainId } from '../src/types';
const q = new URLSearchParams(location.search), v = (k: string, d: string) => (q.get(k) ?? d).split(',').map(Number);
const W = innerWidth, H = innerHeight, r = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: false });
r.setSize(W, H); r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; document.body.append(r.domElement);
const sc = new THREE.Scene(), night = Number(q.get('night') ?? 0);
sc.background = new THREE.Color(night > .5 ? 0x05070a : 0x9fc0dd);
sc.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), .04).texture; sc.environmentIntensity = night > .5 ? .12 : .55;
const sun = new THREE.DirectionalLight(0xfff1dd, night > .5 ? 0 : 3); sun.position.set(40, 60, -30); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, far: 200 }); sc.add(sun);
const cam = new THREE.PerspectiveCamera(Number(q.get('fov') ?? 50), W / H, .05, 2000), Q = (q.get('q') ?? 'high') as Quality;
const st: CabState = { speed: 72, limit: 100, target: 80, lever: .4, emergency: false, effort: .4, brakeCyl: 0, brakePipe: 5, mainRes: 8.6, lineVolts: 3120, doors: [0, 0], doorsLocked: true, headlights: true, cabLight: false, wipers: false, horn: false, nextStation: 'Recoletos', distance: 840, line: 'C-7', destination: 'Príncipe Pío', clock: '08:42', aspect: 'green', night, sys: { battery: true, panto: true, pantoUp: 1, breaker: true, compressor: true, compressorRunning: false, reverser: 1, parking: false, sand: false, dynamic: true, cruise: null, head: 2, tail: true, cabLight: false, deskLight: true, saloon: 2, wipers: 0, climate: true, asfa: true, asfaAlert: false, tripped: false, vigilance: false, vigilanceAlert: false, mainRes: 8.6, slipping: false } };
// &set={"speed":0,"sys":{"battery":false}} overrides any of the state above
const set = JSON.parse(q.get('set') ?? '{}'); Object.assign(st, set, { sys: { ...st.sys, ...set.sys } });
try {
  if (q.get('train')) {
    const { TRAINS } = await import('../src/trains');
    const m = TRAINS[q.get('train') as TrainId].build(Q); let z = 0;
    m.cars.forEach((c, i) => { if (i) z += (m.cars[i - 1].length + c.length) / 2; c.group.position.z = z; sc.add(c.group); });
    if (Number(q.get('ground') ?? 1)) { const g = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0x77736b, roughness: 1 })); g.rotation.x = -Math.PI / 2; g.position.y = -.2; g.receiveShadow = true; sc.add(g); }
    m.cab.visible = q.get('cab') !== '0'; const d = Number(q.get('doors') ?? 0); m.setDoors(1, d); m.setDoors(-1, d);
    m.setLights({ head: true, tail: true, interior: 1 }); m.setDestination(st.line, st.destination); m.setPantograph?.(st.sys.pantoUp); for (let i = 0; i < 40; i++) m.update(.05, { ...st, doors: [d, d] });
    if (q.get('eye')) { cam.position.copy(m.eye); cam.lookAt(m.eye.x, m.eye.y + Number(q.get('pitch') ?? -.25) * 10, m.eye.z - 10); }
    else if (q.get('pax')) { const p = m.passengerView; cam.position.copy(p.pos).add(m.cars[p.car].group.position); cam.lookAt(cam.position.x, cam.position.y - .6, cam.position.z - 10); }
    else { cam.position.fromArray(v('cam', '7,2.6,-22')); cam.lookAt(new THREE.Vector3().fromArray(v('look', '0,1.8,-6'))); }
  } else {
    const { buildStation } = await import('../src/stations'); const { makeStationCtx } = await import('./stationctx');
    const c: StationCtx = await makeStationCtx(q.get('route') ?? 'C7F', Number(q.get('st') ?? 0), Q);
    const m = buildStation(c); sc.add(m.group); m.update(.1, { clock: '08:42', eta: '2 min', open: 0, night, trainS: 0 });
    const at = (k: string, d: string) => { const [l, u, a] = v(k, d), f = c.frame(c.station.s + a); return f.p.clone().addScaledVector(f.r, l).add(new THREE.Vector3(0, u, 0)); };
    if (!c.station.ug) { const g = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ color: 0x9a927f, roughness: 1 })); g.rotation.x = -Math.PI / 2; g.position.y = -.9; sc.add(g); }
    for (const d of c.tracksAt(c.station.s)) for (const o of [-.76, .76]) { const pts = []; for (let s = c.station.s - 200; s <= c.station.s + 200; s += 10) { const f = c.frame(s); pts.push(f.p.clone().addScaledVector(f.r, d + o).add(new THREE.Vector3(0, -.06, 0))); } sc.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, .06, 4), new THREE.MeshStandardMaterial({ color: 0x888888, metalness: .8, roughness: .3 }))); }
    cam.position.copy(at('cam', '0,2.9,-110')); cam.lookAt(at('look', '0,2,0'));
  }
  r.render(sc, cam); r.render(sc, cam);
  (window as any).info = { calls: r.info.render.calls, tris: r.info.render.triangles };
} catch (e) { console.error(e); (window as any).info = { error: String(e) }; }
