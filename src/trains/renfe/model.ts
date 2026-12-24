// Wraps the built cars into the TrainModel the engine drives.
import * as THREE from 'three';
import type { CabState, CarModel, Side, TrainModel } from '../../types';
import type { Cab } from './cabkit';
import { E, releaseDetail, retainDetail, type Uni } from './kit';
import type { Mats } from './parts';

export function finish(o: { u: Uni; cars: CarModel[]; cab: Cab; mats: Mats; textures: THREE.Texture[]; eye: THREE.Vector3; pax: TrainModel['passengerView']; wheelR: number; dest: (line: string, text: string) => void }): TrainModel {
  const { u, cars, cab } = o, e = u.uE.value, li = { head: true, tail: true, interior: 1 }; let t = 0, wash = 0, night = 0, shown = '';
  const lights = () => {
    e[E.head] = li.head ? 5 : 0; e[E.tail] = 0; e[E.headR] = 0; e[E.tailR] = li.tail ? 3.2 : 0;
    e[E.saloon] = li.interior * (.36 - .1 * night); e[E.strip] = li.interior * 1.7; e[E.sign] = 1.5;
  };
  cars[0].group.add(...cab.wipers); retainDetail(); lights();
  return {
    cars, length: cars.reduce((a, c) => a + c.length, 0), eye: o.eye, passengerView: o.pax, cab: cab.group,
    setDoors(side: Side, open: number) { side < 0 ? u.uDoor.value.x = open : u.uDoor.value.y = open; },
    setLights(l) { Object.assign(li, l); lights(); },
    setDestination(line, text) { const k = `${line}|${text}`; if (k !== shown) { shown = k; o.dest(line, text); } },
    update(dt: number, s: CabState) {
      t += dt; night = s.night; u.uWheel.value = (u.uWheel.value - s.speed / 3.6 / o.wheelR * dt) % (Math.PI * 2); lights();
      const on = .95, off = .05, blink = Math.sin(t * 7) > 0 ? on : off, b = (v: boolean) => v ? on : off;
      e[E.cab] = s.cabLight ? .42 : .03 * (1 - night) + .012; e[E.dial] = .3 + .15 * (1 - night);
      e[E.lDoorL] = s.doors[0] > .02 ? (s.doors[0] < .98 ? blink : on) : .18; e[E.lDoorR] = s.doors[1] > .02 ? (s.doors[1] < .98 ? blink : on) : .18; e[E.lLocked] = b(s.doorsLocked); e[E.lEmg] = s.emergency ? blink : .15;
      e[E.lGreen] = b(s.aspect === 'green'); e[E.lYellow] = b(s.aspect === 'yellow'); e[E.lRed] = b(s.aspect === 'red'); e[E.lHead] = s.headlights ? 1.1 : .15; e[E.lCab] = s.cabLight ? 1.1 : .15; e[E.lWip] = s.wipers ? 1.1 : .15; e[E.lOn] = .7; e[E.lTrac] = b(s.effort > .02); e[E.lBrk] = b(s.effort < -.02 || s.brakeCyl > .2);
      if (s.wipers || wash > .001) { const w = wash + dt * 3.4; wash = !s.wipers && Math.floor(w / (Math.PI * 2)) > Math.floor(wash / (Math.PI * 2)) ? 0 : w; }
      cab.wipers.forEach(w => { const d = w.userData as { rest: number; sweep: number }; w.children[0].rotation.z = d.rest + d.sweep * (1 - Math.cos(wash)) / 2; });
      if (cab.group.visible) cab.update(dt, s);
    },
    dispose() {
      const seen = new Set<{ dispose(): void }>(), kill = (d: { dispose(): void } | null | undefined) => { if (d && !seen.has(d)) { seen.add(d); d.dispose(); } };
      for (const c of cars) { c.group.traverse(x => { if (x instanceof THREE.InstancedMesh) kill(x); if (x instanceof THREE.Mesh) { kill(x.geometry); for (const m of Array.isArray(x.material) ? x.material : [x.material]) { kill((m as THREE.MeshBasicMaterial).map); kill(m); } } }); c.group.removeFromParent(); }
      Object.values(o.mats).forEach(kill); o.textures.forEach(kill); releaseDetail();
    },
  };
}
