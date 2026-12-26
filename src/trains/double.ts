// Double composition: a second unit coupled tail to tail behind the driver's, cab facing the other way.
import * as THREE from 'three';
import type { CabState, CarModel, TrainModel } from '../types';

export function doubled(lead: TrainModel, rear: TrainModel): TrainModel {
  const turned: CarModel[] = [...rear.cars].reverse().map(c => {
    const group = new THREE.Group(); c.group.position.set(0, 0, 0); c.group.quaternion.set(0, 1, 0, 0); group.add(c.group);
    return { group, length: c.length, pivots: [-c.pivots[1], -c.pivots[0]], bogies: c.bogies.map(b => ({ group: b.group, z: -b.z })) };
  });
  const cars = [...lead.cars, ...turned]; rear.cab.visible = false; rear.setView?.(false);
  // the front of the rear unit is the end of the train, so its own front lamps show red
  const back = (o: { head: boolean; tail: boolean; interior: number }) => { lead.setLights({ ...o, tail: false }); if (rear.setRear) rear.setRear(o); else rear.setLights({ ...o, head: false }); };
  return {
    cars, length: cars.reduce((a, c) => a + c.length, 0), eye: lead.eye, passengerView: lead.passengerView, cab: lead.cab, setView: lead.setView?.bind(lead),
    setDoors(side, open) { lead.setDoors(side, open); rear.setDoors(side < 0 ? 1 : -1, open); },
    setLights: back,
    setDestination(l, t) { lead.setDestination(l, t); rear.setDestination(l, t); },
    setPantograph(k) { lead.setPantograph?.(k); rear.setPantograph?.(k); },
    update(dt: number, s: CabState) { lead.update(dt, s); rear.update(dt, { ...s, speed: -s.speed, wipers: false, sys: s.sys && { ...s.sys, wipers: 0 } }); },
    dispose() { lead.dispose(); rear.dispose(); for (const c of turned) c.group.removeFromParent(); },
  };
}
