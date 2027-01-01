import { batch } from '../../world/mountain';
import * as T from 'three';
import type { TrainModel } from '../../types';

// Optional local output of tools/convert442.py. Keep the interactive driving cab.
export async function attach442(model: TrainModel): Promise<boolean> {
  const response = await fetch(import.meta.env.BASE_URL + 'private/UT442.glb').catch(() => null);
  if (!response?.ok || response.headers.get('content-type')?.includes('html')) return false;
  const resources = new Set<T.BufferGeometry | T.Material | T.Texture>();
  function release() {
    for (const r of resources) {
      if (r instanceof T.Texture && r.image instanceof ImageBitmap) r.image.close();
      r.dispose();
    }
  }
  try {
    const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
    const { scene } = await new GLTFLoader().parseAsync(await response.arrayBuffer(), '');
    scene.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      resources.add(o.geometry);
      for (const mat of [o.material].flat()) {
        resources.add(mat);
        if (mat.map) resources.add(mat.map);
      }
    });
    const fittings: (T.BufferGeometry | T.Material | T.Texture)[] = [];
    const cars = ['M', 'C'].map((name, i) => {
      const root = scene.getObjectByName(name);
      if (!root) throw Error(name);
      function part(key: string) {
        const node = root!.getObjectByName(name + '_' + key);
        if (!node) throw Error(key);
        return node;
      }
      const dir = i ? -1 : 1;
      const bogies = [1, 2].map((n) => {
        const pivot = new T.Group(),
          mesh = part('BOGIE' + n);
        const z = (n === 1 ? 1 : -1) * dir * 5.549;
        mesh.position.z = -z;
        pivot.position.z = z;
        pivot.add(mesh);
        root.add(pivot);
        return { group: pivot, z };
      });
      // Match the simulator's loading gauge and 18.3 m car spacing.
      root.position.z = 0;
      root.scale.set(0.91, 1, 18.3 / 16.64);
      const doors = [part('DOOR_B'), part('DOOR_E')];
      const leaves = doors.map((door, side) => {
        const leaves = [{door, z: 0, slide: dir}];
        if (root.userData.vestibules) for (const centre of root.userData.vestibules as number[]) {
          const leaf = door.clone();
          leaf.name = name + '_vestibule_' + centre + '_' + side;
          const z = dir * (centre + .572);
          leaf.position.z = z;
          leaf.scale.x = 1.16;
          root.add(leaf);
          leaves.push({door: leaf, z, slide: -Math.sign(centre)*dir});
        }
        return leaves;
      });
      const {box, pole, finish} = batch(root, fittings);
      const steel = 0x929697, seal = 0x212327, red = 0xc81c2a;
      const front = (color:number,x:number,y:number,z:number,r:number,d:number) =>
        box(color,x,y,-dir*z,r,d,r,Math.PI/2,0,0,pole);
      front(steel,0,3.167,7.88,.281,.195);
      front(seal,0,3.167,7.991,.233,.039);
      front(0xf8e8c2,0,3.167,8.018,.194,.024);
      for(const side of [-1,1]) {
        for(const x of [.64,.805]) {
          front(red,side*x,3.066,7.87,.128,.145);
          front(0x711f23,side*x,3.066,7.955,.084,.032);
        }
        box(steel,side*.24,1.52,-dir*7.902,.022,.56,.035);
        for(const h of [1.25,1.79]) box(steel,side*.24,h,-dir*7.842,.023,.024,.154);
        box(seal,side*.76,2.38,-dir*7.866,.017,.683,.023,0,0,-side*.22);
        box(0x872047,side*.937,1.086,-dir*7.859,.645,.056,.021);
        box(red,side*.937,1.182,-dir*7.859,.645,.035,.021);
        for(const centre of (root.userData.vestibules ?? []) as number[]) {
          box(steel,side*1.231,.821,dir*centre,.26,.061,1.11);
          for(const d of [-1,1]) box(seal,side*1.318,1.924,dir*(centre+d*.516),.029,2.04,.04);
        }
      }
      finish();
      return { root, dir, bogies, leaves };
    });
    fittings.forEach(f=>resources.add(f));
    const original = model.cars[0].group.children.filter(
      (o) => !['cab442', 'panto442', 'lamp442'].includes(o.name),
    );
    cars.forEach(({ root, bogies }, i) => {
      const car = model.cars[i];
      for (const child of car.group.children) {
        if (child.name === 'lamp442') {
          child.position.set(Math.sign(child.position.x) * 0.795, 1.741, i ? 8.86 : -8.86);
        } else if (child.name !== 'cab442' && child.name !== 'panto442') child.visible = false;
      }
      car.group.add(root);
      car.bogies = bogies.map((b) => ({ group: b.group, z: b.z * root.scale.z }));
    });
    const { setDoors, dispose } = model;
    model.setDoors = (side, open) => {
      setDoors(side, open);
      for (const { leaves, dir } of cars) {
        for (const {door,z,slide} of leaves[side === dir ? 1 : 0])
          door.position.set(side * (z ? .105 : .23) * open, 0, z + slide * 1.04 * open);
      }
    };
    model.setView = (inCab) => {
      cars[0].root.visible = !inCab;
      for (const child of original) child.visible = inCab;
      // The procedural desk protrudes through the shorter imported nose.
      model.cab.visible = inCab;
      model.cars[0].group.getObjectByName('windscreen')!.visible = false;
    };
    model.dispose = () => {
      release();
      dispose();
    };
    return true;
  } catch (error) {
    release();
    console.warn('Cannot load UT442.glb', error);
    return false;
  }
}
