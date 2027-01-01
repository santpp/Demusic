import * as T from 'three';
import type { Route } from './route';
import type { StationCtx, StationModel } from '../types';

// Batch static objects by material.
type Owned = { dispose(): void }[];
// Tileable relief and mortar, generated once per material and shared by chunks.
function surface(kind: 'granite' | 'slate' | 'paving') {
  const size = 512,
    pixels = new Uint8Array(size * size * 4);
  let seed = 341;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const slate = kind === 'slate',
    paving = kind === 'paving';
  const w = paving ? 64 : slate ? 32 : 64,
    h = paving ? 64 : slate ? 16 : 32;
  const tones = Array.from({ length: 1024 }, rand);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const row = Math.floor(y / h),
        u = x + (row % 2 && !paving ? w / 2 : 0),
        offset = 4 * (y * size + x);
      const wave = Math.sin(((x + y) * Math.PI) / 64) + Math.sin((y * Math.PI) / 16) * Math.sin((x * Math.PI) / 32);
      let value = 201 + 45 * tones[row * 16 + Math.floor((u % 512) / w)] + wave * 4 + (rand() - 0.5) * 31;
      if (u % w === 0 || y % h < 2) value *= slate ? 0.42 : 0.66;
      if (y % h === 2) value += 23;
      pixels[offset] = Math.min(255, value);
      pixels[offset + 1] = Math.min(255, value);
      pixels[offset + 2] = Math.min(255, value);
      pixels[offset + 3] = 255;
    }
  const map = new T.DataTexture(pixels, size, size);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

export function batch(parent: T.Object3D, own: Owned, tile?: Parameters<typeof surface>[0]) {
  const coords: number[] = [],
    pos: number[] = [],
    colors: number[] = [],
    idx: number[] = [];
  const cube = new T.BoxGeometry(),
    cone = new T.ConeGeometry(1, 1, 7),
    pole = new T.CylinderGeometry(0.5, 0.5, 1, 7);
  const m = new T.Matrix4(),
    v = new T.Vector3(),
    c = new T.Color(),
    q = new T.Quaternion(),
    scale = new T.Vector3();
  function box(
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
    rx = 0,
    ry = 0,
    rz = 0,
    shape: T.BufferGeometry = cube,
  ) {
    const n = pos.length / 3,
      p = shape.attributes.position;
    m.compose(v.set(x, y, z), q.setFromEuler(new T.Euler(rx, ry, rz, 'YXZ')), scale.set(w, h, l));
    c.set(color);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m);
      pos.push(v.x, v.y, v.z);
      colors.push(c.r, c.g, c.b);
      if (tile) {
        const normal = shape.attributes.normal;
        const u = Math.abs(normal.getX(i)) > 0.5 ? v.z : v.x;
        const t = Math.abs(normal.getY(i)) > 0.5 ? v.z : v.y;
        coords.push(u / 5, t / 5);
      }
    }
    for (const i of shape.index!.array) idx.push(i + n);
  }
  function finish() {
    cube.dispose();
    pole.dispose();
    cone.dispose();
    if (!idx.length) return;
    const g = new T.BufferGeometry(),
      mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
    if (tile) {
      mat.map = surface(tile);
      own.push(mat.map);
      g.setAttribute('uv', new T.Float32BufferAttribute(coords, 2));
    }
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, mat);
    mesh.receiveShadow = true;
    parent.add(mesh);
    own.push(g, mat);
  }
  return { box, cone, pole, finish };
}

// The surrounding landscape is streamed by Terrain, just as on C-8b.
export function mountain(r: Route, a: number, b: number, o: T.Vector3, group: T.Group, own: Owned) {
  const rev = r.d.id === 'C9R',
    sign = rev ? -1 : 1;
  const camorritos = rev ? r.length - 3520 : 3520;
  if (a <= camorritos && camorritos < b) {
    const f = r.frame(camorritos, o);
    const hut = new T.Group();
    hut.position.copy(f.p).addScaledVector(f.r, sign * 7);
    hut.rotation.y = Math.atan2(-sign * f.t.x, -sign * f.t.z);
    group.add(hut);
    const kit = batch(hut, own),
      B = kit.box;
    B(0xa6afa6, 0, 1.35, 0, 4, 3.55, 9);
    B(0x8c8170, -2, 0.42, 0, 0.1, 1, 9);
    B(0x343e38, 0, 3.2, 0, 4.7, 0.25, 9.7, 0, 0, 0.09);
    B(0x191f1b, -2.1, 1, 2, 0.1, 2, 1.6);
    B(0x282e27, -2.1, 1.65, -2, 0.12, 1.4, 1.5);
    for (let j = 0; j < 12; j++) {
      const t = (j * Math.PI) / 11;
      B(0xbfb59e, -2.12, 2 + 0.91 * Math.sin(t), 2 + 0.91 * Math.cos(t), 0.16, 0.22, 0.28, -t);
    }
    B(0xa69b85, -3.6, -0.13, 0, 3, 0.6, 32);
    for (const z of [-4.3, 4.3]) B(0xc0ad8e, -2.14, 1.03, z, 0.51, 2.62, 0.5);
    for (const d of [-1, 1])
      for (let i = -1; i <= 1; i++) B(0x35312f, -2.22, 1.65, -2 + i * 0.42, 0.07, 1.62, 0.04, d * 0.39);
    B(0x513a29, 12, 2, -10, 8, 5, 11);
    B(0x494848, 12, 5, -10, 8, 4, 10, 0, 0.8, 0, new T.ConeGeometry(1, 1, 4));
    kit.finish();
  }
  if (rev ? a === 0 : b === r.length) {
    const end = a === 0 ? 0 : r.length,
      f = r.frame(end, o),
      forward = end === 0 ? -1 : 1;
    const wall = new T.Group();
    wall.position.copy(f.p);
    wall.rotation.y = Math.atan2(-f.t.x, -f.t.z);
    group.add(wall);
    const kit = batch(wall, own);
    for (const x of [-0.54, 0.54]) kit.box(0x3f3c35, x, 0.45, forward * 5, 0.18, 1.3, 1.8);
    kit.box(0xb5382a, 0, 1.05, forward * 5, 2, 0.26, 0.28);
    kit.box(0xffffff, 0, 1.05, forward * 5, 0.75, 0.28, 0.29);
    kit.finish();
  }
}

export function mountainStation(ctx: StationCtx): StationModel {
  const group = new T.Group(),
    own: Owned = [],
    st = ctx.station,
    f = ctx.frame(st.s),
    side = st.plats[0][2] > 0 ? 1 : -1;
  group.rotation.y = Math.atan2(-f.t.x, -f.t.z);
  group.scale.x = side;
  const { box: B, finish, pole } = batch(group, own);
  const mason = batch(group, own, 'granite'),
    slate = batch(group, own, 'slate'),
    paving = batch(group, own, 'paving');
  const nav = st.name === 'Puerto de Navacerrada',
    cotos = st.name === 'Cotos',
    stone = 0x938a7e,
    white = 0xe7e5dc,
    red = 0xb72d33,
    green = 0x154335;
  mason.box(stone, 3.2, -0.11, 0, 3.66, 1.06, 78);
  paving.box(nav ? 0xd4c9ba : 0xd9d3c7, 4.35, 0.405, 0, 5.95, 0.09, 78);
  B(0xe4ddcd, 1.51, 0.435, 0, 0.26, 0.04, 78);
  for (let z = -38; z <= 38; z += 2) B(0x736e67, 1.51, 0.456, z, 0.26, 0.01, 0.018);
  B(0xe3b748, 1.8, 0.46, 0, 0.12, 0.02, 78);

  const y = nav ? 4.7 : 7.6,
    roof = nav ? 0x393a42 : 0xacaead;
  B(white, 10, y / 2, 0, 8, y, 26);
  for (const z of [-12.7, 12.7]) {
    B(stone, 6, y * 0.5, z, 0.34, y, 0.6);
    for (let h = 0.66; h < y; h += 0.82) B(stone, 6, h, z, 0.42, 0.4, 1.04);
  }
  for (const z of [-9, 6]) B(stone, 9.3, y + 3.12, z, 0.81, 3.54, 0.72);
  if (cotos) {
    for (let z=-4; z<=4; z+=2) {
      B(white,4.88,4.2,z,2.47,.085,.085);
      B(white,4.87,3.79,z,1.7,.082,.08,0,0,.49);
    }
    for(const z of [-28,26]) {
      B(0x4f3022,4.92,.91,z,.52,.11,3.2);
      for(let j=0;j<4;j++) B(0x975731,5.15,1.09+j*.12,z,.081,.099,3.23);
      for(const d of [-1,1]) B(0x272820,4.94,.69,z+d*1.35,.49,.5,.093);
    }
    B(white, 5, 4.35, 0, 2.4, 0.15, 11, 0, 0, 0.13);
    for (const z of [-5, -2, 2, 5]) B(0xd0c8b3, 5.25, 3.95, z, 1.28, 0.08, 0.08, 0, 0, -0.52);
    B(0x333635, 4.12, 3.83, 1.6, 0.6, 0.16, 0.6, 0, 0, Math.PI / 2, pole);
    B(0xeeeecc, 4.03, 3.83, 1.6, 0.52, 0.06, 0.52, 0, 0, Math.PI / 2, pole);
    B(0x21221e,3.99,3.905,1.6,.02,.17,.026);
    B(0x21221e,3.99,3.83,1.53,.02,.025,.146);
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 3; j++) B(0x694327, 8 + i * 0.3, 0.67 + j * 0.29, 16, 0.3, 2.5, 0.3, Math.PI / 2, 0, 0, pole);
  }
  mason.box(stone, 6, 0.5, 0, 0.13, 1.4, 26);
  for (const d of [-1, 1]) slate.box(roof, 10 + d * 2.15, y + 1.6, 0, 5.55, 0.21, 27, 0, 0, -d * 0.65);
  for (let i = 0; i < 16; i++) B(nav ? green : white, 10, y + 0.1 + i * 0.2, 0, 7.74 - i * 0.48, 0.21, 26);
  for (let i = -11; i < 12; i += 3) {
    for (const h of nav ? [2.1] : [2.2, 5.9]) {
      B(nav ? red : stone, 5.91, h, i, 0.2, 1.84, 1.47);
      B(0x253635, 5.79, h, i, 0.1, 1.48, 1.14);
      B(nav ? red : green, 5.71, h, i, 0.08, 1.48, 0.06);
    }
  }
  {
    for (let i = -1; i <= 1; i++) {
      for (let j = 0; j < 14; j++) {
        const t = (j * Math.PI) / 13;
        B(nav ? white : stone, 4.3, 2.39 + 1.42 * Math.sin(t), i * 3 + 1.42 * Math.cos(t), 0.55, 0.36, 0.38, -t);
      }
      B(nav ? red : green, 5.77, 1.67, i * 3, 0.16, 2.5, 1.3);
    }
    for (const z of [-4.5, -1.5, 1.5, 4.5]) B(stone, 4.3, 1.37, z, 0.55, 2.22, 0.47);
    B(roof, 4.85, 4, 0, 3.7, 0.19, 10, 0, 0, 0.08);
    if (nav) {
      for (let j = 0; j < 18; j++) B(green, 4.9, 4.18 + j * 0.19, 0, 3, 0.21, 9.4 - j * 0.51);
      for (const d of [-1, 1]) slate.box(roof, 4.9, 5.84, d * 2.5, 3.7, 0.24, 6.2, d * 0.61);
      mason.box(0xb3ada2, 16, 2, 0, 1, 6, 94);
      mason.box(0xcbbfaf, 25, 11, 0, 14, 14, 60);
      for (const h of [5, 14.4, 17.1, 19.3]) B(0x6a6259, 17.84, h, 0, 0.48, 0.21, 60.3);
      for (const z of [-24, -2, 18]) B(0x353639, 24, 21, z, 0.9, 2.4, 0.94);
      for (const z of [-30, 30])
        for (let h = 7; h <= 16; h += 3)
          for (let x = 20; x <= 30; x += 4) {
            B(0x544d46, x, h, z, 1.63, 1.7, 0.18);
            B(0x46525b, x, h, z * 1.004, 1.3, 1.38, 0.08);
          }
      for (const z of [-49, 47, 68]) {
        mason.box(0xe5ddd1, 40, 9, z, 13, 16, 15);
        B(0x383c42, 40, 17, z, 14, 0.8, 16);
        for (let i = -5; i <= 5; i += 3) for (let h = 6; h < 17; h += 3) B(0x455158, 33.46, h, z + i, 0.12, 1.4, 1.4);
      }
      B(0x653f33, 25, 18.3, 0, 15, 2.1, 61);
      for (const side of [-1, 1]) B(0x383a40, 25 + side * 3.75, 20.35, 0, 8.3, 0.3, 62, 0, 0, -side * 0.29);
      for (const z of [-8, 8]) {
        B(green, 7.26, 6.16, z, 2.65, 1.25, 2.58);
        B(red, 5.91, 6.24, z, 0.12, 0.87, 1.75);
        for (const i of [-0.56, 0, 0.56]) B(0x263031, 5.82, 6.24, z + i, 0.12, 0.62, 0.4);
        B(roof, 7.18, 6.94, z, 3.17, 0.23, 3, 0, 0, 0.12);
      }
      for (let z = -27; z < 30; z += 4)
        for (let h = 7; h <= 16; h += 3) {
          B(0x5c5148, 17.92, h, z, 0.16, 1.63, 1.55);
          B(0x404c55, 17.82, h, z, 0.06, 1.32, 1.28);
          B(0x716153, 17.76, h, z, 0.09, 1.39, 0.085);
          B(0xc7bdae, 17.75, h - 0.81, z, 0.38, 0.12, 1.8);
          B(0x252b31, 17.45, 18.3, z, 0.18, 1.16, 1.05);
        }
    } else {
      B(roof, 10, 3.5, 16, 9, 0.2, 7, 0.16);
      for (const x of [6, 10, 14]) B(stone, x, 1.38, 19, 0.5, 3.4, 0.5);
      B(stone, 8, 9, 10, 0.88, 4, 0.9);
    }
  }
  if (nav) {
    // Opposite platform, pedestrian crossings and railings visible from the pass.
    mason.box(0x958f83, -7.2, -0.12, 0, 3.05, 1.05, 74);
    paving.box(0xd2cfc0, -7.2, 0.425, 0, 3.05, 0.05, 74);
    B(0xe4b34a, -6.14, 0.46, 0, 0.12, 0.02, 74);
    for (const z of [-34, 34]) {
      for (const x of [0, -4.3]) B(0x484544, x, -0.025, z, 0.89, 0.075, 2.1);
      B(0x55524b, -2.15, -0.025, z, 3.03, 0.075, 2.1);
    }
    for (const end of [-1, 1]) {
      const z = 13 * end;
      mason.box(stone, 10, 0.78, z, 8, 0.78, 0.2);
      B(red, 9, 1.66, z * 1.012, 1.27, 2.48, 0.13);
      B(0x682527, 9, 1.62, z * 1.018, 0.92, 2.16, 0.06);
      B(red, 12, 2.13, z * 1.012, 1.37, 1.51, 0.12);
      B(0x30404a, 12, 2.13, z * 1.018, 1.14, 1.26, 0.06);
      B(red, 12, 2.13, z * 1.022, 0.08, 1.35, 0.04);
      B(white, 10, 5.95, z, 4.6, 1.68, 0.22);
      B(red, 10, 5.86, z * 1.014, 1.61, 1.08, 0.12);
      for (const x of [9.56, 10, 10.44]) B(0x342d32, x, 5.86, z * 1.021, 0.3, 0.81, 0.05);
      for (const d of [-1, 1]) B(0x82362c, 10 + d * 2.15, 6.21, end * 13.47, 5.57, 0.23, 0.21, 0, 0, -d * 0.65);
      B(0x3c3934, 10, 4.5, z * 1.014, 5.97, 0.94, 0.18);
    }
    for (const z of [-32, 32]) {
      for (let i = 0; i < 12; i++) B(0x264738, 4.91, 0.96, z + i * 0.27, 0.07, 1.09, 0.06);
      B(0x264738, 4.91, 1.51, z + 1.5, 0.07, 0.07, 3.1);
    }
    for (const z of [-10, 10]) B(0xb72d33, 5.86, 1.49, z, 0.13, 2.25, 1.12);
  }
  for (const z of [-28, -19, 21, 30]) {
    B(0x565e5b, 4.3, 2.56, z, 0.12, 4.2, 0.12);
    B(0xffefd7, 4.3, 4.66, z, 0.52, 0.33, 0.52, 0, 0, 0, pole);
    B(0xc6beb1, 3.8, 0.91, z + 2, 0.65, 0.14, 2.5);
    for (const end of [-1, 1]) B(stone, 3.8, 0.66, z + 2 + end, 0.53, 0.42, 0.18);
  }
  mason.finish();
  slate.finish();
  paving.finish();
  finish();
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 144;
  const pen = c.getContext('2d')!;
  pen.fillStyle = '#be202d';
  pen.fillRect(0, 0, 1024, 144);
  pen.fillStyle = 'white';
  pen.font = 'bold 82px sans-serif';
  pen.textAlign = 'center';
  pen.fillText(st.name, 512, 102, 980);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  const geo = new T.PlaneGeometry(5.5, 0.78),
    mat = new T.MeshBasicMaterial({ map, side: T.DoubleSide });
  own.push(map, mat, geo);
  for (const z of [-9, 9]) {
    const label = new T.Mesh(geo, mat);
    label.rotation.y = -Math.PI / 2;
    label.scale.x = side;
    label.position.set(5.66, 3.62, z);
    group.add(label);
  }
  if (nav)
    for (const end of [-1, 1]) {
      const label = new T.Mesh(geo, mat);
      label.rotation.y = end === 1 ? 0 : Math.PI;
      label.scale.x = side;
      label.position.set(10, 4.5, end * 13.29);
      group.add(label);
    }
  return {
    group,
    shell: null,
    update() {},
    dispose() {
      own.forEach((o) => o.dispose());
    },
  };
}

/** The rotary plough stands behind the parked railcar on the workshop track. */
export function addPlough(parent: T.Group, position: T.Vector3, heading: number) {
  const group = new T.Group(), own: Owned = [];
  group.name = 'Cercedilla · Quitanieves';
  group.position.copy(position);
  group.rotation.y = heading;
  parent.add(group);
  const { box, finish, pole } = batch(group, own), green = 0x154335;
  const B: typeof box = (color, x, y, z, ...size) => box(color, x, y, z - 13, ...size);
  B(0x202723,0,.57,13,2.38,.49,9.3);
  B(green,0,1.52,13,2.46,1.59,8.94);
  B(green,0,2.85,10.48,2.44,1.31,3.8);
  B(0x19312b,0,3.56,10.48,2.59,.16,4.05);
  for(const d of [-1,1]){
    const x=0+d*.57;
    B(0x4c6769,x,2.93,8.54,.99,.83,.07);
    B(0x232925,x,3.71,8.74,.22,.21,.22,Math.PI/2,0,0,pole);
    B(0xffeed1,x,3.71,8.62,.165,.04,.165,Math.PI/2,0,0,pole);
    for(const z of [9.4,10.62,11.84]) B(0x435f62,0+1.23*d,2.93,z,.04,.86,.98);
    for(const z of [10,11,15,16]) B(0x232522,0+.55*d,.36,z,.74,.15,.74,0,0,Math.PI/2,pole);
    B(0x0b4132,x,1.32,8.31,1.32,2.18,.44);
    B(0x141f1b,x,1.26,7.99,1.23,.32,1.23,Math.PI/2,0,0,pole);
    for(let j=0;j<6;j++){
      const t=j*Math.PI/3;
      B(0x198155,x+.334*Math.cos(t),1.26+.334*Math.sin(t),7.68,.56,.091,.53,0,d*.28,t);
    }
    B(0x225a40,x,1.26,7.57,.29,.62,.29,Math.PI/2,0,0,pole);
    B(0x0e714b,0+1.18*d,1.5,7.97,.1,2.5,1.1,0,-d*.19,d*.14);
  }
  finish();
  return () => own.forEach(o => o.dispose());
}
