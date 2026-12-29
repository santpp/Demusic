import { crisp } from '../../world/crisp';
import * as THREE from 'three';
import type { CabState, CarModel, Quality, TrainDef, TrainModel } from '../../types';
import { baked, canvasTex, Geo, lit, rhombus, type BakedMat } from './geo';
import { bogie, DOOR, glassPanes, hx, lamps, layout, leaf, noseShell, noseTrim, PANTO, pantoArm, saloon, saloonBake, shell, under, wheelset, type Layout } from './body';
import { buildCab, EYE } from './cab';

/** Static decals: logo, fleet numbers, notices. */
const decals = () => canvasTex(1024, 1024, g => {
  g.clearRect(0, 0, 1024, 1024); rhombus(g, 128, 90, 230, 150);
  g.fillStyle = '#fff'; g.font = 'bold 60px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; ['3401', 'R-3402', 'R-3403', '3404'].forEach((t, i) => g.fillText(i % 3 ? t : 'M-' + t, 380 + (i % 2) * 260, 40 + Math.floor(i / 2) * 80));
  // bulkhead vinyl
  const y0 = 200; g.fillStyle = '#5d666d'; g.fillRect(0, y0, 512, 420); g.save(); g.beginPath(); g.rect(0, y0, 512, 420); g.clip(); g.globalAlpha = .9; rhombus(g, 256, y0 + 210, 560, 360, 'Metro'); g.restore();
  // line map above the doors
  g.fillStyle = '#fff'; g.fillRect(512, y0, 512, 70); g.fillStyle = '#d5121e'; g.fillRect(590, y0 + 40, 400, 7); g.fillRect(524, y0 + 18, 38, 38); g.fillStyle = '#fff'; g.font = 'bold 30px Arial'; g.fillText('2', 543, y0 + 38);
  const st = ['Las Rosas', 'Av. Guadalajara', 'Alsacia', 'La Almudena', 'La Elipa', 'Ventas', 'M. Becerra', 'Goya', 'P. Vergara', 'Retiro', 'Banco España', 'Sevilla', 'Sol', 'Ópera', 'Sto. Domingo', 'Noviciado', 'S. Bernardo', 'Quevedo', 'Canal', 'C. Caminos']; g.textAlign = 'left'; st.forEach((n, i) => { const x = 594 + i * 20.6; g.fillStyle = '#fff'; g.strokeStyle = '#d5121e'; g.lineWidth = 3; g.beginPath(); g.arc(x, y0 + 43, 6, 0, 7); g.fill(); g.stroke(); g.save(); g.translate(x, y0 + 34); g.rotate(-.75); g.fillStyle = '#123'; g.font = '9px Arial'; g.fillText(n, 0, 0); g.restore(); });
  // network map poster and notices
  g.fillStyle = '#fafafa'; g.fillRect(512, 290, 180, 330); g.fillStyle = '#d5121e'; g.fillRect(512, 290, 180, 26); const c = ['#29a8e0', '#d5121e', '#ffd200', '#9b5a2e', '#8cc63f', '#8d8f92', '#f7921e', '#ec7fae', '#93278f', '#1f4e9e', '#00863d', '#a49a00']; c.forEach((k, i) => { g.strokeStyle = k; g.lineWidth = 4; g.beginPath(); const a = 330 + (i * 47) % 130; g.moveTo(520, a + 20); g.lineTo(560 + (i * 31) % 60, a + 20 + (i % 3) * 40); g.lineTo(600 + (i * 23) % 60, 480 + (i * 29) % 90); g.lineTo(684, 440 + (i * 41) % 150); g.stroke(); });
  g.fillStyle = '#0a5ca8'; g.fillRect(710, 290, 130, 130); g.fillStyle = '#fff'; g.beginPath(); g.arc(775, 320, 13, 0, 7); g.fill(); g.lineWidth = 9; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(772, 340); g.lineTo(772, 375); g.lineTo(798, 377); g.lineTo(806, 402); g.stroke(); g.beginPath(); g.arc(772, 382, 24, .6, 4.2); g.stroke();
  g.fillStyle = '#fff'; g.fillRect(860, 290, 130, 130); g.strokeStyle = '#d0121c'; g.lineWidth = 12; g.beginPath(); g.arc(925, 355, 52, 0, 7); g.stroke(); g.beginPath(); g.moveTo(888, 318); g.lineTo(962, 392); g.stroke();
  g.fillStyle = '#0a7a3c'; g.fillRect(710, 440, 280, 70); g.fillStyle = '#fff'; g.font = 'bold 30px Arial'; g.textAlign = 'center'; g.fillText('SALIDA DE EMERGENCIA', 850, 476, 260);
  g.fillStyle = '#fff'; g.font = 'bold 40px Arial'; g.fillText('S/3000', 780, 570);
});
type R4 = [number, number, number, number];
const UVR = { logo: [6, 8, 250, 172], num: [[254, 6, 506, 74], [514, 6, 766, 74], [254, 86, 506, 154], [514, 86, 766, 154]], vinyl: [2, 202, 510, 618], map: [514, 202, 1022, 268], poster: [512, 290, 692, 620], pmr: [710, 290, 840, 420], no: [860, 290, 990, 420] };
const uv = (r: number[]): R4 => [r[0] / 1024, 1 - r[3] / 1024, r[2] / 1024, 1 - r[1] / 1024];

function carDecals(g: Geo, l: Layout, num: number, low: boolean) {
  const side = (s: number, z: number, w: number, y0: number, y1: number, r: number[], off = .004) => { const x = (y: number) => (hx(y) + off) * s, a = s > 0 ? z + w / 2 : z - w / 2, b = s > 0 ? z - w / 2 : z + w / 2; g.quad([x(y0), y0, a], [x(y0), y0, b], [x(y1), y1, b], [x(y1), y1, a], [1, 1, 1], uv(r)); };
  for (const s of [-1, 1]) { side(s, l.cab ? -2.35 : -6.2, .62, 1.2, 1.58, UVR.logo); side(s, 2.4, .5, .96, 1.09, UVR.num[num]); if (l.cab) side(s, -5.3, .5, 1.24, 1.4, UVR.num[num]); }
  if (l.cab) { g.quad([.27, 1.13, -7.515], [-.27, 1.13, -7.515], [-.27, 1.44, -7.515], [.27, 1.44, -7.515], [1, 1, 1], uv(UVR.logo)); g.quad([.75, 1.52, -7.515], [.43, 1.52, -7.515], [.43, 1.62, -7.515], [.75, 1.62, -7.515], [.02, .05, .15], uv(UVR.num[num])); g.quad([-.98, 1.35, -5.33], [.98, 1.35, -5.33], [.98, 2.75, -5.33], [-.98, 2.75, -5.33], [.75, .75, .75], uv(UVR.vinyl)); }
  if (low) return;
  for (const s of [-1, 1]) for (const d of l.doors) { const X = (v: number) => v * s, q = (x0: number, y0: number, x1: number, y1: number, z0: number, z1: number, r: number[]) => { const [a, b] = s > 0 ? [z0, z1] : [z1, z0]; g.quad([X(x0), y0, a], [X(x0), y0, b], [X(x1), y1, b], [X(x1), y1, a], [1.1, 1.1, 1.1], uv(r)); }; q(.985, 2.752, .885, 2.792, d - .62, d + .62, UVR.map); q(.876, 1.72, .855, 2.12, d + .84, d + 1.0, UVR.poster); q(.876, 1.95, .865, 2.08, d - 1.0, d - .86, UVR.pmr); }
}

export const m3400: TrainDef = {
  id: 'm3400', name: 'Metro de Madrid serie 3400',
  perf: { massKg: 104000, powerW: 1.6e6, maxSpeedKmh: 70, accel: 1.05, serviceBrake: 1.0, emergencyBrake: 1.25, jerk: .8 },
  build(q: Quality): TrainModel {
    const low = q === 'low', trash: { dispose(): void }[] = [], keep = <T extends { dispose(): void }>(x: T) => (trash.push(x), x);
    const paint = keep(lit({ rough: .32, metal: .05, low, level: .3, hall: true })), dark = keep(lit({ rough: .7, metal: .25, low, level: .14, hall: true, side: THREE.DoubleSide })), inside = keep(baked({ rough: .55, level: 1, real: .15, low }));
    const glass = keep(new THREE.MeshStandardMaterial({ color: 0x0b1216, transparent: true, opacity: .3, roughness: .06, metalness: .1, envMapIntensity: 1.3, depthWrite: false })), screen = keep(glass.clone()); screen.opacity = .13;
    const dt = keep(decals()), decal = keep(new THREE.MeshStandardMaterial({ map: dt, vertexColors: true, transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2, emissive: 0xffffff, emissiveMap: dt, emissiveIntensity: .25 }));
    decal.color.setScalar(2);
    const door = keep(new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, roughness: .35, metalness: .05, side: THREE.FrontSide }));
    const doorGlow = { value: .22 }; door.onBeforeCompile = s => { s.uniforms.uGlow = doorGlow; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uGlow;\nvoid main() {').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= 2.0;').replace('#include <emissivemap_fragment>', 'if (vColor.a > .5) totalEmissiveRadiance += diffuseColor.rgb * uGlow;'); };
    // LED atlas: front destination on top, next stop strip below
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const c2 = cv.getContext('2d')!, led = keep(new THREE.CanvasTexture(cv)); led.colorSpace = THREE.SRGBColorSpace; led.anisotropy = 4;
    const ledM = keep(new THREE.MeshBasicMaterial({ map: led })); ledM.color.setScalar(1.5);
    let glow = .3, out = 999, line = '2', dest = 'Cuatro Caminos', next = '', key = '';
    const leds = () => { const k = line + dest + next; if (k === key) return; key = k; c2.fillStyle = '#060504'; c2.fillRect(0, 0, 512, 128); c2.textBaseline = 'middle'; c2.fillStyle = '#ffa21a'; c2.font = 'bold 46px Arial Narrow,Arial'; c2.textAlign = 'left'; c2.fillText(line.replace(/\D/g, '') || line, 14, 33, 60); c2.textAlign = 'center'; c2.fillText(dest, 286, 33, 420); c2.fillStyle = '#ff4a28'; c2.font = 'bold 40px Arial Narrow,Arial'; c2.fillText(next ? 'Próxima: ' + next : dest, 256, 97, 490); c2.globalAlpha = .35; c2.fillStyle = '#000'; for (let i = 0; i < 512; i += 4) c2.fillRect(i, 0, 1, 128); for (let i = 0; i < 128; i += 4) c2.fillRect(0, i, 512, 1); c2.globalAlpha = 1; led.needsUpdate = true; }; leds();
    const mk = (b: (g: Geo) => void, bake = false) => { const g = new Geo(); if (bake) g.bake = saloonBake; b(g); return keep(g.build()); };
    const LE = layout(true), LM = layout(false), set = (l: Layout) => { const w = new Geo(), s = mk(g => { shell(g, l); if (l.cab) noseShell(g, w, false, q === 'high' ? 3 : 1); }); return { l, s, w: l.cab ? keep(w.build()) : null, u: mk(g => { under(g, l, l.cab, low); if (l.cab) noseTrim(g, low ? 1 : 3); }), i: mk(g => saloon(g, l, low), true), g: mk(g => glassPanes(g, l)) }; };
    const E = set(LE), M = set(LM), headFrame = mk(g => lamps(new Geo(), g, false)), headG = mk(g => lamps(g, new Geo(), false)), tailG = mk(g => lamps(g, new Geo(), true));
    const bg = mk(g => { bogie(g, low); if (low) for (const z of [-1, 1]) g.pos(0, .42, z, () => wheelset(g, low)); }), wg = mk(g => wheelset(g, low)), lg = new Geo(); leaf(lg); const lgeo = keep(lg.build()); { const c = lgeo.getAttribute('color'), t = lgeo.getAttribute('uv'), a = new Uint16Array(c.count * 4); for (let i = 0; i < c.count; i++) a.set([c.getX(i) * 65535, c.getY(i) * 65535, c.getZ(i) * 65535, t.getX(i) * 65535], i * 4); lgeo.setAttribute('color', new THREE.BufferAttribute(a, 4, true)); lgeo.deleteAttribute('uv'); }
    const ledGeo = (l: Layout) => mk(g => { const F: R4 = [0, .5, 1, 1], Nx: R4 = [0, 0, 1, .5]; if (l.cab) g.quad([.56, 2.79, -7.27], [-.56, 2.79, -7.27], [-.56, 2.93, -7.25], [.56, 2.93, -7.25], [.5, .5, .5], F); const z = l.cab ? -5.32 : -l.L / 2 + .24, e = l.L / 2 - .24; g.quad([-.42, 2.8, z], [.42, 2.8, z], [.42, 2.9, z], [-.42, 2.9, z], [.5, .5, .5], Nx); g.quad([.42, 2.8, e], [-.42, 2.8, e], [-.42, 2.9, e], [.42, 2.9, e], [.5, .5, .5], Nx); for (const s of [-1, 1]) { const x = hx(2.62) - .03; const zc = l.holes.find(h => h.kind === 'win')!, a = (zc.z0 + zc.z1) / 2, w = .45; g.quad([s * x, 2.57, a + s * w], [s * x, 2.57, a - s * w], [s * (x - .008), 2.69, a - s * w], [s * (x - .008), 2.69, a + s * w], [.5, .5, .5], F); } });
    const ledE = ledGeo(LE), ledMid = ledGeo(LM);
    const headM = keep(new THREE.MeshBasicMaterial({ vertexColors: true })), tailM = keep(new THREE.MeshBasicMaterial({ vertexColors: true })); tailM.color.setScalar(.2);

    const cars: CarModel[] = [], wheels: THREE.InstancedMesh[] = [], doors: { m: THREE.InstancedMesh; l: Layout; flip: boolean }[] = [];
    for (let i = 0; i < 4; i++) {
      const rev = i === 3, s = i % 3 ? M : E, l = s.l, group = new THREE.Group(), body = new THREE.Group(), add = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], p: THREE.Object3D = body) => { const x = new THREE.Mesh(g, m); p.add(x); return x; };
      if (rev) body.rotation.y = Math.PI; group.add(body); group.name = `car${i}`;
      const sh = add(s.s, paint); sh.castShadow = true; sh.receiveShadow = true; add(s.u, dark); add(s.i, inside); const gl = add(s.g, glass); gl.renderOrder = 3; if (s.w) add(s.w, screen).renderOrder = 4;
      add(mk(g => carDecals(g, l, i, low)), decal).renderOrder = 1; crisp(add(i % 3 ? ledMid : ledE, ledM));
      if (i % 3 === 0) { add(headFrame, dark); add(rev ? tailG : headG, rev ? tailM : headM); }
      const dm = new THREE.InstancedMesh(lgeo, door, l.doors.length * 4); dm.renderOrder = 2; dm.frustumCulled = false; body.add(dm); doors.push({ m: dm, l, flip: rev });
      const pz: [number, number] = l.cab ? [-4.75, 4.85] : [-4.85, 4.85], pv: [number, number] = rev ? [-pz[1], -pz[0]] : pz, bogies = pv.map(z => { const b = new THREE.Group(); b.position.z = z; add(bg, dark, b); group.add(b); if (low) return { group: b, z }; const w = new THREE.InstancedMesh(wg, dark, 2); w.frustumCulled = false; b.add(w); wheels.push(w); return { group: b, z }; });
      cars.push({ group, length: l.L, pivots: pv, bogies });
    }
    const arm = mk(g => pantoArm(g)), pantos = [0, 3].map(i => { const x = new THREE.Mesh(arm, dark), h = cars[i].group.children[0]; x.position.set(0, PANTO.y, 0); h.add(x); return x; });
    const cab = buildCab(low); cars[0].group.add(cab.group);
    const m4 = new THREE.Matrix4(), rot = new THREE.Matrix4(), qt = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), ps = new THREE.Vector3(), open: [number, number] = [-1, -1];
    const place = (side: 0 | 1, o: number) => { if (open[side] === o) return; open[side] = o; const plug = Math.min(1, o * 6) * .075, tr = Math.max(0, (o - .08) / .92) * (DOOR / 2 - .03); for (const d of doors) { const local = d.flip ? 1 - side : side, s = local ? 1 : -1; d.l.doors.forEach((z, k) => { for (const e of [0, 1]) { const f = e ? 1 : -1; m4.compose(ps.set(s * (plug - .006), 0, z + f * (DOOR / 4 + tr)), qt.setFromAxisAngle(Y, s > 0 ? 0 : Math.PI), one); d.m.setMatrixAt(local * d.l.doors.length * 2 + k * 2 + e, m4); } }); d.m.instanceMatrix.needsUpdate = true; } };
    place(0, 0); place(1, 0); let ang = 0; const spin = () => { for (const w of wheels) { for (const e of [0, 1]) { rot.makeRotationX(-ang).setPosition(0, .42, e ? 1 : -1); w.setMatrixAt(e, rot); } w.instanceMatrix.needsUpdate = true; } }; spin();
    return {
      cars, length: cars.reduce((a, c) => a + c.length, 0), eye: EYE.clone(), passengerView: { car: 1, pos: new THREE.Vector3(.3, 2.55, 6.4) }, cab: cab.group,
      setDoors(side, o) { place(side < 0 ? 0 : 1, Math.min(1, Math.max(0, o))); },
      setLights(o) { headM.color.setScalar(o.head ? 3 : .15); tailM.color.setScalar(o.tail ? 1.6 : .12); (inside as BakedMat).userData.level.value = .06 + o.interior * 1.0; decal.emissiveIntensity = .05 + o.interior * .22; },
      setPantograph(up) { for (const x of pantos) x.scale.y = .16 + .84 * Math.min(1, Math.max(0, up)); },
      setDestination(l, t) { line = l; dest = t; leds(); },
      update(d, s: CabState) { { out = s.speed < .5 && s.distance < 6 ? 0 : out + s.speed / 3.6 * d; const near = s.distance < 62 || out < 62 ? .85 : .05; glow += (near - glow) * Math.min(1, d * Math.max(.6, s.speed / 14)); (paint as BakedMat).userData.level.value = glow; (dark as BakedMat).userData.level.value = glow * .45; doorGlow.value = .16 + glow * .5; } if (s.speed) { ang = (ang + s.speed / 3.6 * d / .42) % (Math.PI * 2); spin(); } if (next !== s.nextStation) { next = s.nextStation; leds(); } cab.update(d, s); },
      dispose() { trash.forEach(t => t.dispose()); cab.dispose(); wheels.forEach(w => w.dispose()); doors.forEach(d => d.m.dispose()); },
    };
  },
};
