import { cab442 } from './cab442';
import * as T from 'three';
import type { TrainDef, CarModel, CabAction } from '../../types';
import { batch } from '../../world/mountain';

// Provisional dimensions and performance until a measured cab and traction curves are available.
export const s442: TrainDef = {
  id: 's442',
  name: 'Renfe serie 442',
  perf: { massKg: 61000, powerW: 524000, maxSpeedKmh: 40, accel: 1.04, serviceBrake: 1.18, emergencyBrake: 1.62, jerk: 0.85 },
  build(q) {
    const own: { dispose(): void }[] = [],
      cars: CarModel[] = [],
      desk = cab442(q), cab = desk.group,
      panto = new T.Group();
    const red = 0xd51b27,
      ivory = 0xeeeae0,
      steel = 0x51585a,
      black = 0x192022;
    const cube = new T.BoxGeometry();
    own.push(cube);
    function part(
      parent: T.Object3D,
      color: number,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      l: number,
      action?: CabAction,
    ) {
      const mat = new T.MeshStandardMaterial({ color });
      own.push(mat);
      const m = new T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>(cube, mat);
      m.position.set(x, y, z);
      m.scale.set(w, h, l);
      parent.add(m);
      if (action) m.userData.action = action;
      return m;
    }
    const glass = new T.MeshStandardMaterial({
      color: 0x5c8485,
      transparent: true,
      opacity: 0.23,
      roughness: 0.27,
      depthWrite: false,
      side: T.DoubleSide,
    });
    const lens = new T.CylinderGeometry(.5,.5,1,16).rotateX(Math.PI/2);
    own.push(glass,lens);
    const doors: { m: T.Mesh; side: number; dir: number; z: number }[] = [],
      lamps: T.MeshStandardMaterial[] = [];
    for (let i = 0; i < 2; i++) {
      const group = new T.Group(),
        { box: B, pole, finish } = batch(group, own);
      for (const side of [-1, 1]) {
        const win = new T.Mesh(cube, glass);
        win.scale.set(0.01, 0.94, 17.42);
        win.position.set(side * 1.173, 2.47, 0);
        group.add(win);
      }
      B(steel, 0, 0.81, 0, 2.38, 0.29, 17.4);
      B(0xb9b4a1, 0, 1.01, 0, 2.38, 0.12, 17.6);
      B(0x838581, 0, 3.35, 0, 2.36, 0.18, 17.7);
      B(steel, 0, 3.5, 0, 1.65, 0.18, 15);
      B(black, 0, 0.56, 0, 1.55, 0.47, 7.7);
      for (const side of [-1, 1]) {
        const x = side * 1.17;
        B(ivory, x, 3.1, 0, 0.085, 0.35, 17.65);
        for (const [a, b] of [
          [-8.8, -6.7],
          [-5.3, 5.3],
          [6.7, 8.8],
        ]) {
          const l = b - a,
            z = (a + b) / 2;
          B(ivory, x, 1.5, z, 0.085, 1.07, l);
          B(red, x * 1.041, 1.29, z, 0.012, 0.07, l);
          B(0x91204a, x * 1.041, 1.15, z, 0.012, 0.09, l);
          const n = Math.round(l / 1.5);
          for (let k = 0; k <= n; k++) B(ivory, x, 2.46, a + (k * l) / n, 0.09, 1, 0.15);
          B(steel, x, 2.58, z, 0.06, 0.035, l);
        }
        for (const at of [-6, 6])
          for (const dir of [-1, 1]) {
            const z = at + dir * 0.35,
              m = part(group, ivory, x, 1.95, z, 0.085, 1.99, 0.69);
            part(m, black, side * 0.54, 0.19, 0, 0.08, 0.42, 0.53);
            doors.push({ m, side, dir, z });
          }
        for (let j = -4; j <= 4; j += 1.46) {
          B(0x436a78, side * 0.78, 1.45, j, 0.66, 0.17, 0.65);
          B(0x345868, side * 0.78, 1.79, j + 0.33, 0.68, 0.78, 0.12);
        }
      }
      const front = i ? 1 : -1,
        z = front * 8.81;
      const screen = new T.Mesh(cube, glass);
      screen.scale.set(2.28, 1.04, 0.01);
      screen.position.set(0, 2.49, z);
      group.add(screen);
      if (!i) {
        screen.name = 'windscreen';
      }
      B(ivory, 0, 1.41, z, 2.4, 1.1, 0.13);
      B(red, 0, 3.13, z, 2.38, 0.32, 0.13);
      for (const x of [-1.12, -0.17, 0.17, 1.12]) B(red, x, 2.45, z, 0.103, 1.13, 0.14);
      B(red, 0, 1.97, z, 2.37, 0.084, 0.14);
      B(black, 0, 0.57, front * 9, 0.52, 0.33, 0.41);
      B(red, 0, 3.34, z, 0.54, 0.24, 0.18);
      B(steel, 0, 3.32, z, 0.32, 0.22, 0.32, Math.PI / 2, 0, 0, pole);
      for (const x of [-0.79, 0.79]) {
        B(steel, x, 1.47, z, 0.29, 0.26, 0.29, Math.PI / 2, 0, 0, pole);
        const lamp = part(group, 0xfff1ce, x, 1.47, front * 8.96, 0.17, 0.17, 0.035);
        lamp.geometry = lens;
        lamp.name = 'lamp442';
        lamps.push(lamp.material);
      }
      B(0x928e84, 0, 2, -z, 2.34, 2.4, 0.09);
      B(black, 0, 2, -z * 1.01, 0.92, 2.23, 0.12);
      B(0xb6b8aa, 0, 2, front * 7.32, 2.3, 2.42, 0.09);
      B(0x3c4746, 0, 1.55, front * 8.48, 2.22, 0.55, 0.57);
      const bogies = [-5.8, 5.8].map((z) => {
        const g = new T.Group();
        g.position.z = z;
        group.add(g);
        const k = batch(g, own);
        for (const x of [-0.535, 0.535])
          for (const d of [-0.77, 0.77]) k.box(black, x, 0.35, d, 0.7, 0.13, 0.7, 0, 0, Math.PI / 2, k.pole);
        k.box(steel, 0, 0.51, 0, 1.72, 0.32, 2.22);
        k.finish();
        return { group: g, z };
      });
      finish();
      cars.push({ group, length: 18.3, pivots: [-5.8, 5.8], bogies });
    }
    cab.name = 'cab442';
    panto.name = 'panto442';
    cars[0].group.add(cab, panto);
    panto.position.set(0, 3.62, 4);
    for (const side of [-1, 1])
      for (const y of [0.42, 1.26])
        part(panto, steel, side * 0.29, y, 0, 0.045, 1.54, 0.045).rotation.x = (y < 1 ? 1 : -1) * 0.99;
    part(panto, black, 0, 1.68, -0.64, 1.61, 0.045, 0.08);
    const resources = new Set<{ dispose(): void }>();
    cab.traverse(node => {
      if (!(node instanceof T.Mesh)) return;
      if (node instanceof T.InstancedMesh) resources.add(node);
      resources.add(node.geometry);
      for (const mat of [node.material].flat()) {
        resources.add(mat);
        if (mat.map) resources.add(mat.map);
      }
    });
    own.push(...resources);
    return {
      cars,
      length: 36.6,
      eye: new T.Vector3(0.53, 2.455, -7.52),
      passengerView: { car: 1, pos: new T.Vector3(0, 2.31, 5.52) },
      cab,
      setDoors(side, open) {
        for (const d of doors)
          if (d.side === side) {
            d.m.position.z = d.z + d.dir * 0.68 * open;
            d.m.position.x = side * (1.17 + 0.115 * open);
          }
      },
      setLights(o) {
        lamps.forEach((m, i) => m.emissive.setHex(i < 2 ? (o.head ? 0xffffca : 0) : o.tail ? red : 0));
      },
      setView(inCab) {
        cars[0].group.getObjectByName('windscreen')!.visible = !inCab;
      },
      setPantograph(up) {
        panto.scale.y = 0.1 + 0.9 * up;
      },
      setDestination() {},
      update(dt, s) {
        if (cab.visible) desk.update(dt,s);
      },
      dispose() {
        own.forEach((o) => o.dispose());
      },
    };
  },
};
