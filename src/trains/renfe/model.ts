// Wraps the built cars into the TrainModel the engine drives.
import * as THREE from 'three';
import type { CabState, CarModel, Side, TrainModel, TrainSystems } from '../../types';
import type { Cab } from './cabkit';
import { E, releaseDetail, retainDetail, type Uni } from './kit';
import type { Mats } from './parts';

/** A train in normal running order, for callers that do not simulate the systems. */
const running = (s: CabState): TrainSystems => ({
  battery: true, panto: true, pantoUp: 1, breaker: true, compressor: true, compressorRunning: false, reverser: 1, parking: false, sand: false, dynamic: true, cruise: null,
  head: s.headlights ? 2 : 0, tail: true, cabLight: s.cabLight, deskLight: true, saloon: 2, wipers: s.wipers ? 1 : 0, climate: true,
  asfa: true, asfaAlert: false, tripped: false, vigilance: false, vigilanceAlert: false, mainRes: s.mainRes, slipping: false,
});
export function finish(o: { u: Uni; cars: CarModel[]; cab: Cab; mats: Mats; textures: THREE.Texture[]; eye: THREE.Vector3; pax: TrainModel['passengerView']; wheelR: number; panto: (up: number) => void; dest: (line: string, text: string) => void; next?: (s: CabState) => void }): TrainModel {
  const { u, cars, cab } = o, e = u.uE.value, li = { head: true, tail: true, interior: 1, rear: false }; let t = 0, wash = 0, night = 0, shown = '', told = '', bat = true, dip = false;
  const lights = () => {
    const red = li.tail && bat ? 3.2 : 0; e[E.head] = li.head && bat ? dip ? 2.2 : 5 : 0; e[E.tail] = li.rear ? red : 0; e[E.headR] = 0; e[E.tailR] = li.rear ? 0 : red;
    const i = bat ? li.interior : 0; e[E.saloon] = i * (.36 + .12 * night); e[E.strip] = i * 2; e[E.sign] = bat ? 1.5 : 0;
  };
  cars[0].group.add(...cab.wipers); retainDetail(); lights();
  return {
    cars, length: cars.reduce((a, c) => a + c.length, 0), eye: o.eye, passengerView: o.pax, cab: cab.group,
    setDoors(side: Side, open: number) { side < 0 ? u.uDoor.value.x = open : u.uDoor.value.y = open; },
    setLights(l) { Object.assign(li, l, { rear: false }); lights(); }, setRear(l) { Object.assign(li, l, { head: false, rear: true }); lights(); },
    setDestination(line, text) { const k = `${line}|${text}`; if (k !== shown) { shown = k; o.dest(line, text); } },
    setPantograph: o.panto,
    update(dt: number, s0: CabState) {
      const y = s0.sys ?? running(s0), s: CabState = { ...s0, sys: y, lineVolts: y.battery && y.pantoUp > .97 ? s0.lineVolts : 0 };
      t += dt; night = s.night; bat = y.battery; dip = y.head === 1; u.uWheel.value = (u.uWheel.value - s.speed / 3.6 / o.wheelR * dt * (y.reverser < 0 ? -1 : 1)) % (Math.PI * 2); lights();
      const on = .85 - .1 * night, flash = Math.sin(t * 8) > 0, L = (k: number, v: boolean, blink = false) => { e[k] = bat && v && (!blink || flash) ? on : 0; }, live = bat && y.breaker && y.pantoUp > .97;
      e[E.cab] = (bat && y.cabLight ? .4 : 0) + (bat && y.deskLight ? .05 * night : 0) + .03 * (1 - night) + .008; e[E.tube] = bat && y.cabLight ? 1.6 : 0; e[E.dial] = bat && y.deskLight ? .32 + .18 * (1 - night) : .015 + .1 * (1 - night);
      L(E.lDoorL, s.doors[0] > .02, s.doors[0] < .98); L(E.lDoorR, s.doors[1] > .02, s.doors[1] < .98); L(E.lLocked, s.doorsLocked); L(E.lEmg, s.emergency || y.tripped, true);
      L(E.lGreen, y.asfa && s.aspect === 'green'); L(E.lYellow, y.asfa && s.aspect === 'yellow'); L(E.lRed, y.asfa && s.aspect === 'red'); L(E.lAsfa, y.asfa); L(E.lAck, y.asfaAlert, true); L(E.lRearm, y.tripped || s.emergency, true);
      L(E.lHead, y.head > 0); L(E.lTail, y.tail); L(E.lCab, y.cabLight); L(E.lDesk, y.deskLight); L(E.lWip, y.wipers > 0); L(E.lClim, y.climate); L(E.lBat, true);
      L(E.lPan, y.pantoUp > .02 || y.panto, y.panto !== y.pantoUp > .97); L(E.lBrkr, y.breaker); L(E.lComp, y.compressor); L(E.lCompR, y.compressorRunning); L(E.lPark, y.parking); L(E.lSand, y.sand); L(E.lDyn, y.dynamic); L(E.lCruise, y.cruise !== null);
      L(E.lTrac, live && s.effort > .02); L(E.lBrk, s.effort < -.02 || s.brakeCyl > .2); L(E.lSlip, y.slipping, true); L(E.lVig, y.vigilance); L(E.lPedal, y.vigilanceAlert, true);
      // wipers finish their stroke and park when switched off
      const w = bat ? y.wipers : 0; if (w || wash > .001) { const n = wash + dt * (w === 2 ? 5.6 : 2.9); wash = !w && Math.floor(n / (Math.PI * 2)) > Math.floor(wash / (Math.PI * 2)) ? 0 : n; }
      cab.wipers.forEach(x => { const d = x.userData as { rest: number; sweep: number }; x.children[0].rotation.z = d.rest + d.sweep * (1 - Math.cos(wash)) / 2; });
      const k = `${s.line}|${s.nextStation}|${s.destination}`; if (o.next && k !== told) { told = k; o.next(s); }
      if (cab.group.visible) cab.update(dt, s);
    },
    dispose() {
      const seen = new Set<{ dispose(): void }>(), kill = (d: { dispose(): void } | null | undefined) => { if (d && !seen.has(d)) { seen.add(d); d.dispose(); } };
      for (const c of cars) { c.group.traverse(x => { if (x instanceof THREE.InstancedMesh) kill(x); if (x instanceof THREE.Mesh) { kill(x.geometry); for (const m of Array.isArray(x.material) ? x.material : [x.material]) { kill((m as THREE.MeshBasicMaterial).map); kill(m); } } }); c.group.removeFromParent(); }
      Object.values(o.mats).forEach(m => kill(m as THREE.Material)); o.textures.forEach(kill); releaseDetail();
    },
  };
}
