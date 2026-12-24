import * as THREE from 'three';
import { type Builder, type RGB, type Space, type Tmpl, boxT, latheT, merge, rgb } from './geo';
import { bake, type Uniforms } from './tex';

/* Colours carry the body part: 1,0,0 top - 0,1,0 legs - 0,0,1 skin - 1,1,0 hair - 0,0,0 shoes - 1,1,1 bag. */
const TOP: RGB = [1, 0, 0], LEG: RGB = [0, 1, 0], SKIN: RGB = [0, 0, 1], HAIR: RGB = [1, 1, 0], SHOE: RGB = [0, 0, 0], BAG: RGB = [1, 1, 1];
const S = 7;
const head = (y: number, long: boolean) => [{ t: latheT([[.045, 0], [.05, .06], [.078, .1], [.09, .17], [.082, .25], [.045, .3], [0, .31]], S), y, z: -.01, c: SKIN }, { t: latheT(long ? [[.115, -.12], [.108, .02], [.112, .14], [.09, .23], [0, .29]] : [[.096, .02], [.104, .1], [.088, .2], [0, .245]], S), y: y + .075, z: .028, s: [1, 1, 1] as [number, number, number], c: HAIR }];
const torso = (y: number, w: number, d: number, hem: number) => ({ t: latheT([[.16, 0], [.17, hem], [.155, .22 + hem], [.19, .44 + hem], [.17, .54 + hem], [.06, .6 + hem]], 8), y, s: [w, 1, d] as [number, number, number], c: TOP });
const limb = (r0: number, r1: number, l: number) => latheT([[r1, 0], [(r0 + r1) / 2 * 1.06, l * .55], [r0, l], [0, l + r0 * .5]], 6);
function stand(kind: 0 | 1 | 2): Tmpl {
  const long = kind === 1, leg = kind === 1 ? LEG : LEG;
  return merge([...[-1, 1].flatMap(s => [{ t: limb(.092, .055, .8), x: s * .09, y: .07, c: leg }, { t: boxT(.09, .075, .26), x: s * .09, z: -.045, c: SHOE }]), torso(.8, 1, .68, 0), ...head(1.42, long),
    { t: limb(.052, .036, .6), x: -.225, y: .74, rx: .06, c: TOP }, { t: boxT(.05, .1, .07), x: -.225, y: .66, z: .02, c: SKIN },
    ...(kind === 0 ? [{ t: limb(.052, .042, .3), x: .225, y: 1.05, c: TOP }, { t: limb(.042, .034, .3), x: .2, y: 1.06, rx: -1.9, c: TOP }, { t: boxT(.06, .13, .02), x: .17, y: 1.12, z: -.29, c: SHOE }] : [{ t: limb(.052, .036, .6), x: .225, y: .74, rx: -.05, c: TOP }, { t: boxT(.05, .1, .07), x: .225, y: .66, z: -.02, c: SKIN }]),
    ...(kind === 2 ? [{ t: boxT(.3, .42, .15), y: .95, z: .2, c: BAG }] : kind === 1 ? [{ t: boxT(.09, .24, .3), x: .3, y: .8, c: BAG }, { t: latheT([[.2, 0], [.17, .34]], 8), y: .62, s: [1, 1, .75] as [number, number, number], c: TOP }] : [])]);
}
function seated(): Tmpl { return merge([...[-1, 1].flatMap(s => [{ t: limb(.06, .052, .42), x: s * .1, y: .06, z: -.38, c: LEG }, { t: limb(.09, .062, .42), x: s * .1, y: .5, z: -.4, rx: Math.PI / 2, c: LEG }, { t: boxT(.09, .075, .25), x: s * .1, z: -.42, c: SHOE }]), torso(.44, 1, .7, 0), ...head(1.06, false), ...[-1, 1].flatMap(s => [{ t: limb(.052, .04, .32), x: s * .22, y: .68, c: TOP }, { t: limb(.042, .034, .3), x: s * .2, y: .7, z: -.02, rx: -1.7, c: TOP }])]); }

export interface Spot { d: number; y: number; a: number; ry: number; seat?: boolean; lit: number; /** Edge of the player's track side this person can board from. */ edge?: number }
interface P { m: number; i: number; s: Spot; sc: number; w: number; sp: number; state: number; d: number; a: number; ry: number; tgt: number }
const TOPS = [0x23303f, 0x1f2328, 0x7a2430, 0x3c5a7d, 0xb9b4a6, 0x4b5d3a, 0xd7d3c8, 0x8a8f94, 0x9b5a2c, 0x30455a, 0x5a3560, 0xc9a13b, 0x2f6d6a, 0xe4e4e2, 0xa33d34], LEGS = [0x1c222b, 0x2a3a55, 0x3d4650, 0x14161a, 0x6d6553, 0x33425c, 0x4a4034], HAIRS = [0x17120e, 0x2a1c12, 0x4a3120, 0x6b4a2a, 0x8a8580, 0xb08a4e, 0x0e0d0d], SKINS = [0xe2b393, 0xd19f7c, 0xb98363, 0x8a5a3c, 0x5c3b27, 0xecc4a7];
/** Instanced waiting passengers with idle motion, boarding when the doors open. */
export class Crowd {
  readonly meshes: THREE.InstancedMesh[] = []; private people: P[] = []; private wasOpen = 0; private o = [0, 0, 0, 0, 0]; private mt = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private mat: THREE.Material;
  constructor(private sp: Space, spots: Spot[], u: Uniforms, r: () => number, q: number, indoor: boolean) {
    const kinds: Tmpl[] = q < 1 ? [stand(2), seated()] : [stand(0), stand(1), stand(2), seated()], by: Spot[][] = kinds.map(() => []); for (const s of spots) by[s.seat ? kinds.length - 1 : Math.floor(r() * (kinds.length - 1))].push(s);
    this.mat = bake(new THREE.MeshStandardMaterial({ roughness: .85 }), u, s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 part;attribute vec3 iTop;attribute vec3 iLeg;attribute vec3 iSkin;attribute vec3 iHair;attribute vec2 iAnim;varying vec3 vP;uniform float uTime;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
vP = part.r>.5 ? (part.b>.5 ? iTop.bgr*.55+.04 : part.g>.5 ? iHair : iTop) : part.g>.5 ? iLeg : part.b>.5 ? iSkin : vec3(.03);
float ph=iAnim.x*6.283; float sw=iAnim.y; vLit=lit; float up=smoothstep(.75,1.5,position.y);
transformed.x+=up*sin(uTime*.7+ph)*.018*(1.-sw); transformed.z+=up*sin(uTime*.53+ph*2.)*.014*(1.-sw);
if(position.y>1.44){float t=sin(uTime*.35+ph*3.)*.45*(1.-sw);float cs=cos(t),sn=sin(t);transformed.xz=mat2(cs,sn,-sn,cs)*transformed.xz;}
if(sw>.01){float g=sin(uTime*7.5+ph)*.42*sw;if(position.y<.86&&part.r<.5)transformed.z+=sign(position.x)*g*(.86-position.y);else if(abs(position.x)>.17&&position.y<1.35)transformed.z-=sign(position.x)*g*(1.35-position.y)*.7;transformed.y+=abs(cos(uTime*7.5+ph))*.02*sw;}`).replace('vLit=lit;', '');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=vP;');
    }, 'people');
    kinds.forEach((t, m) => {
      const L = by[m]; if (!L.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(t.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(t.n, 3)); g.setAttribute('part', new THREE.Float32BufferAttribute(t.c, 3)); g.setIndex(t.i);
      const im = new THREE.InstancedMesh(g, this.mat, L.length), n = L.length, col = (h: number, k = 1) => { const c = new THREE.Color(h); return [c.r * k, c.g * k, c.b * k]; }, A = { iTop: new Float32Array(n * 3), iLeg: new Float32Array(n * 3), iSkin: new Float32Array(n * 3), iHair: new Float32Array(n * 3) }, an = new Float32Array(n * 2), li = new Float32Array(n), pick = (a: number[]) => a[Math.floor(r() * a.length)];
      L.forEach((s, i) => { const k = .8 + r() * .4; A.iTop.set(col(pick(TOPS), k), i * 3); A.iLeg.set(col(pick(LEGS), k), i * 3); A.iSkin.set(col(pick(SKINS)), i * 3); A.iHair.set(col(pick(HAIRS)), i * 3); an[i * 2] = r(); li[i] = indoor ? -s.lit : s.lit; const p: P = { m: this.meshes.length, i, s, sc: .9 + r() * .15, w: .92 + r() * .2, sp: .9 + r() * .5, state: 0, d: s.d, a: s.a, ry: s.ry, tgt: s.a }; this.people.push(p); });
      for (const k in A) g.setAttribute(k, new THREE.InstancedBufferAttribute(A[k as keyof typeof A], 3)); const at = new THREE.InstancedBufferAttribute(an, 2); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iAnim', at); g.setAttribute('lit', new THREE.InstancedBufferAttribute(li, 1)); im.castShadow = true; im.frustumCulled = false; im.name = 'people'; this.meshes.push(im);
    });
    for (const p of this.people) this.place(p, 1); 
  }
  private place(p: P, vis: number) {
    this.sp.at(p.d, p.s.y, p.a, this.o); const [x, y, z, rx, rz] = this.o, yaw = Math.atan2(-rz, rx) + p.ry, k = vis * p.sc; this.q.setFromEuler(this.e.set(0, yaw, 0)); const im = this.meshes[p.m]; im.setMatrixAt(p.i, this.mt.compose(new THREE.Vector3(x, y, z), this.q, new THREE.Vector3(k * p.w, k, k * p.w))); im.instanceMatrix.needsUpdate = true;
  }
  private walk(p: P, w: number) { const at = this.meshes[p.m].geometry.getAttribute('iAnim') as THREE.InstancedBufferAttribute; at.setY(p.i, w); at.needsUpdate = true; }
  update(dt: number, open: number, away: boolean, r: () => number) {
    if (open > .5 && this.wasOpen <= .5) for (const p of this.people) if (p.state === 0 && p.s.edge !== undefined && Math.abs(p.a) < 52 && Math.abs(p.d - p.s.edge) < 7 && r() < .75) { p.state = 1; p.tgt = Math.round((p.a - 3) / 6.5) * 6.5 + 3 + (r() - .5); this.walk(p, 1); }
    this.wasOpen = open;
    for (const p of this.people) {
      if (p.state === 1) {
        const e = p.s.edge!, dir = Math.sign(e - p.s.d), near = Math.abs(p.a - p.tgt) < 1.2, gd = (near ? e + dir * .7 : e - dir * .9) - p.d, ga = p.tgt - p.a, l = Math.hypot(gd, ga), st = Math.min(l, p.sp * dt);
        if (open < .3 && dir * (e - p.d) > .5) { p.state = 0; this.walk(p, 0); continue; }
        if (l < .06 || (dir * (p.d - e) > .55)) { p.state = 2; this.walk(p, 0); this.place(p, 0); continue; } p.d += (gd / l) * st; p.a += (ga / l) * st; p.ry = Math.atan2(-gd, ga); this.place(p, 1);
      } else if (p.state === 2 && away) { p.state = 0; p.d = p.s.d; p.a = p.s.a; p.ry = p.s.ry; this.place(p, 1); }
    }
  }
  dispose() { for (const m of this.meshes) { m.geometry.dispose(); m.dispose(); } this.mat.dispose(); }
}
void ({} as Builder); void rgb;
