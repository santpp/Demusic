import * as THREE from 'three';
import { type RGB, type Space, type Tmpl, boxT, merge } from './geo';
import { bake, T, type Uniforms } from './tex';

/* Colours carry the body part: 1,0,0 top - 0,1,0 legs - 0,0,1 skin - 1,1,0 hair - 0,0,0 shoes - 1,1,1 bag. */
const TOP: RGB = [1, 0, 0], LEG: RGB = [0, 1, 0], SKIN: RGB = [0, 0, 1], HAIR: RGB = [1, 1, 0], SHOE: RGB = [0, 0, 0], BAG: RGB = [1, 1, 1];
/** Ring of a body tube: centre, half-widths across x and z, and an occlusion factor. */
type Ring = [x: number, y: number, z: number, rx: number, rz: number, k?: number];
/** Smooth tube through elliptical rings. */
function tube(R: Ring[], seg: number, col: RGB, cap = true): Tmpl {
  const t: Tmpl = { p: [], n: [], uv: [], c: [], i: [] }, X = new THREE.Vector3(), Z = new THREE.Vector3(), T = new THREE.Vector3(), n = new THREE.Vector3(), P = (r: Ring) => new THREE.Vector3(r[0], r[1], r[2]);
  const E = R[R.length - 1], rings: Ring[] = cap ? [[R[0][0], R[0][1], R[0][2], .001, .001, R[0][5]], ...R, [E[0], E[1], E[2], .001, .001, E[5]]] : R;
  rings.forEach((r, i) => {
    const a = P(rings[Math.max(0, i - 1)]), b = P(rings[Math.min(rings.length - 1, i + 1)]); T.subVectors(b, a); if (T.lengthSq() < 1e-8) T.set(0, 1, 0); T.normalize(); X.set(1, 0, 0).addScaledVector(T, -T.x); if (X.lengthSq() < .05) X.set(0, 0, 1).addScaledVector(T, -T.z); X.normalize(); Z.crossVectors(X, T).normalize();
    const q = rings[Math.max(0, i - 1)], w = rings[Math.min(rings.length - 1, i + 1)], len = P(q).distanceTo(P(w)) || .001, sl = ((q[3] + q[4]) - (w[3] + w[4])) / 2 / len, k = r[5] ?? 1;
    for (let s = 0; s <= seg; s++) { const A = (s / seg) * Math.PI * 2, c = Math.cos(A), d = Math.sin(A); t.p.push(r[0] + X.x * c * r[3] + Z.x * d * r[4], r[1] + X.y * c * r[3] + Z.y * d * r[4], r[2] + X.z * c * r[3] + Z.z * d * r[4]); n.set(0, 0, 0).addScaledVector(X, c / Math.max(.02, r[3])).addScaledVector(Z, d / Math.max(.02, r[4])).normalize().addScaledVector(T, Math.max(-3, Math.min(3, sl))).normalize(); t.n.push(n.x, n.y, n.z); t.c.push(col[0] * k, col[1] * k, col[2] * k); t.uv.push(0, 0); }
  });
  for (let i = 0; i + 1 < rings.length; i++) for (let s = 0; s < seg; s++) { const o = i * (seg + 1) + s, u = o + seg + 1; if (!cap || i + 2 < rings.length) t.i.push(o, u, u + 1); if (!cap || i) t.i.push(o, u + 1, o + 1); } return t;
}
type Item = Parameters<typeof merge>[0][number];
const SKULL: [y: number, z: number, rx: number, rz: number][] = [[-.1, .02, .05, .05], [.03, .008, .05, .055], [.055, -.012, .052, .062], [.085, -.018, .062, .078], [.125, -.012, .072, .088], [.165, -.006, .076, .092], [.205, 0, .075, .092], [.245, .006, .064, .078], [.272, .01, .035, .045], [.284, .01, .004, .005]];
const skull = (y: number) => { let i = 0; while (i < SKULL.length - 2 && y > SKULL[i + 1][0]) i++; const a = SKULL[i], b = SKULL[i + 1], t = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0]))); return [1, 2, 3].map(k => a[k] + (b[k] - a[k]) * t); };
/** Hair as a shell over the skull with a shaped hairline: 0 short, 1 long, 2 cropped. */
function hairShell(kind: 0 | 1 | 2, seg: number): Tmpl {
  const t: Tmpl = { p: [], n: [], uv: [], c: [], i: [] }, N = 6, thick = kind === 2 ? .011 : .014, sm = (x: number) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  for (let i = 0; i <= N; i++) for (let s = 0; s <= seg; s++) {
    const A = (s / seg) * Math.PI * 2, cx = Math.cos(A), cz = Math.sin(A), f = -cz, back = kind === 1 ? -.1 : kind === 2 ? .095 : .075, rim = f > .2 ? .165 + .052 * sm((f - .2) / .45) : back + ((kind === 1 ? .02 : .15) - back) * sm((f + 1) / 1.2), y = rim + (.284 - rim) * (i / N) ** .85, [z0, rx, rz] = skull(y), long = kind === 1 ? sm((.12 - y) / .12) : 0, w = thick * (i ? 1 : .6), X = rx + (.08 - rx) * long + w, Z = rz + (.07 - rz) * long * .8 + w, [, ru] = skull(y + .012), [, rd] = skull(y - .012), up = long ? .1 : (rd - ru) / .024;
    const n = new THREE.Vector3(cx / X, 0, cz / Z).normalize(); n.y = Math.min(6, Math.max(-.6, up)); n.normalize(); t.p.push(cx * X, y + (i === N ? thick : thick * .7 * (i / N)), z0 + long * .03 + cz * Z); t.n.push(n.x, n.y, n.z); t.uv.push(0, 0); const k = i ? 1 : .7; t.c.push(HAIR[0] * k, HAIR[1] * k, HAIR[2] * k);
  }
  for (let i = 0; i < N; i++) for (let s = 0; s < seg; s++) { const o = i * (seg + 1) + s, u = o + seg + 1; t.i.push(o, u, u + 1, o, u + 1, o + 1); } return t;
}
const at0 = (w: number, h: number, l: number, x: number, y: number, z: number, c: RGB): Item => { const b = boxT(w, h, l, 0, 'bdlr'), P = b.p.slice(); for (let i = 0; i < P.length; i += 3) { P[i] += x; P[i + 1] += y; P[i + 2] += z; } return { t: { ...b, p: P }, c }; };
/** Eyes, brows, mouth and ears. */
const face: Item[] = [...[-1, 1].flatMap(s => [at0(.02, .008, .006, s * .03, .165, -.0895, SHOE), at0(.028, .006, .008, s * .031, .182, -.088, HAIR), { t: tube([[s * .078, .13, .004, .008, .011, .8], [s * .081, .172, .008, .009, .016]], 5, SKIN), c: [1, 1, 1] as RGB }]), at0(.036, .006, .006, 0, .096, -.0945, [0, 0, .5])];
const head = (y: number, z: number, hair: 0 | 1 | 2, S: number, tilt = 0): Item[] => {
  const f = tube([[0, -.06, .012, .052, .055, .7], [0, .03, .008, .05, .055, .6], [0, .055, -.012, .045, .06, .75], [0, .085, -.018, .062, .078, .95], [0, .125, -.012, .072, .088], [0, .165, -.006, .076, .092], [0, .205, 0, .075, .092], [0, .245, .006, .064, .078], [0, .272, .01, .035, .045]], S, SKIN), nose = tube([[0, .118, -.094, .013, .012], [0, .14, -.102, .012, .012], [0, .17, -.09, .008, .008]], 5, SKIN);
  const h: Ring[] = hair === 1 ? [[0, -.09, .062, .085, .04, .7], [0, .0, .05, .09, .06, .8], [0, .08, .034, .092, .075], [0, .16, .018, .09, .092], [0, .215, .006, .086, .1], [0, .258, .008, .068, .08], [0, .288, .012, .03, .036]] : hair === 2 ? [[0, .1, .05, .066, .05, .8], [0, .15, .028, .084, .076], [0, .2, .012, .083, .094], [0, .235, .008, .078, .092], [0, .268, .01, .055, .062], [0, .28, .012, .02, .025]] : [[0, .07, .048, .058, .045, .75], [0, .13, .03, .081, .072, .9], [0, .185, .014, .083, .09], [0, .23, .004, .078, .094], [0, .268, .006, .056, .068], [0, .284, .01, .025, .03]];
  return [{ t: f, y, z, rx: tilt, c: [1, 1, 1] }, ...(S > 7 ? [{ t: nose, y, z, rx: tilt, c: [1, 1, 1] as RGB }] : []), { t: S > 7 ? hairShell(hair, S) : tube(h, S, HAIR), y, z, rx: tilt, c: [1, 1, 1] }, ...(S > 7 ? face.map(k => ({ ...k, y, z, rx: tilt })) : [])];
};
const arm = (s: number, S: number, el: [number, number, number], hand: [number, number, number], short = false): Item[] => {
  const sh: [number, number, number] = [s * .19, 1.33, .008], mix = (a: number[], b: number[], t: number, r: number, r2 = r, k?: number): Ring => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, r, r2, k], O: Item = { t: tube([[s * .075, 1.437, .012, .024, .05], [s * .132, 1.419, .01, .041, .058], [s * .172, 1.385, .009, .052, .062], mix(sh, el, 0, .055, .062), mix(sh, el, .4, .05, .057, .92), mix(sh, el, .97, .043, .047), ...(short ? [mix(el, hand, .15, .043, .046)] : [mix(el, hand, .5, .039, .042), mix(el, hand, .86, .034, .036, .85)])], Math.max(5, S - 4), TOP) };
  return [O, { t: tube([mix(el, hand, short ? .15 : .82, .027), mix(el, hand, 1, .031, .024), mix(el, hand, 1.2, .036, .02), mix(el, hand, 1.38, .02, .013)], 5, SKIN) }];
};
const legs = (S: number, L: number[], R2: number[], wide = 1, coat = 0): Item[] => ([[-1, L], [1, R2]] as [number, number[]][]).flatMap(([s, o]) => { const x = s * .088, fx = x + o[0], fz = o[1], kz = o[2] ?? -.01, w = wide; void coat; return [
  { t: tube([[x * .75, .93, .012, .07, .088, .8], [x, .8, .008, .09 * w, .1, .72], [x + o[0] * .3, .66, (kz + fz) * .2, .078 * w, .088, .82], [x + o[0] * .5, .5, kz, .064 * w, .07], [x + o[0] * .7, .36, kz * .5 + fz * .5 + .012, .06 * w, .068], [fx, .18, fz + .008, .05 * w, .056], [fx, .075, fz, .054 * w, .064]], S - 2, LEG) },
  { t: tube([[fx, .04, fz + .072, .037, .037], [fx, .046, fz + .01, .044, .046], [fx, .036, fz - .08, .047, .034], [fx, .029, fz - .155, .04, .026], [fx, .025, fz - .19, .02, .014]], 6, SHOE) }]; });
/** Jacket or shirt, from hem to collar. */
const torso = (S: number, hem: number, w = 1, flare = 0): Item => ({ t: tube([[0, hem, .008, (.186 + flare) * w, .138 + flare, .62], [0, hem + .02, .008, (.19 + flare) * w, .142 + flare, .85], ...(hem < .8 ? [[0, .84, .008, (.18 + flare * .4) * w, .134 + flare * .4] as Ring] : []), [0, 1.0, .006, .158 * w, .114], [0, 1.1, .002, .15 * w, .108], [0, 1.22, -.004, .162 * w, .118], [0, 1.33, 0, .17 * w, .112], [0, 1.4, .006, .135 * w, .094], [0, 1.445, .01, .078, .07, .92], [0, 1.468, .01, .066, .066, .8], [0, 1.482, .01, .058, .06, .55]], S, TOP) });
/** Zip, placket or lapels down the front of a jacket. */
const zip = (y0: number, bulge = 0): Item => ({ t: tube([[0, y0, -.137 - bulge, .006, .004], [0, 1.0, -.113 - bulge * .3, .005, .004], [0, 1.1, -.109, .005, .004], [0, 1.22, -.125, .005, .004], [0, 1.33, -.115, .006, .004], [0, 1.42, -.075, .012, .004]], 4, SHOE, false) });
const HANG = (s: number): [[number, number, number], [number, number, number]] => [[s * .222, 1.1, .03], [s * .212, .87, -.03]];
function stand(kind: number, S: number): Tmpl {
  const [le, lh] = HANG(-1), [re, rh] = HANG(1), I: Item[] = [];
  if (kind === 0) I.push(...legs(S, [-.02, .02, -.02], [.05, -.05, -.05]), torso(S, .86), zip(.88), ...head(1.462, 0, 0, S, .22), ...arm(-1, S, le, lh), ...arm(1, S, [.225, 1.09, -.03], [.11, 1.17, -.2]), { t: boxT(.075, .15, .012), x: .085, y: 1.18, z: -.25, rx: -.6, c: SHOE });
  else if (kind === 1) I.push(...legs(S, [0, 0, -.01], [.02, -.04, -.04], .84), torso(S, .62, .93, .045), ...head(1.455, 0, 1, S), ...arm(-1, S, le, lh), ...arm(1, S, [.24, 1.1, .02], [.2, 1.2, -.14]), { t: tube([[.27, .8, .02, .06, .14], [.27, .82, .02, .072, .16], [.268, .98, .02, .06, .15], [.265, 1.02, .02, .02, .1]], 8, BAG) }, { t: boxT(.02, .42, .02), x: .215, y: 1.0, z: .02, c: BAG });
  else if (kind === 2) I.push(...legs(S, [-.03, -.02, -.02], [.04, .04, 0]), torso(S, .88, 1.02), ...head(1.462, 0, 2, S), ...arm(-1, S, [-.23, 1.12, .0], [-.13, 1.24, -.13]), ...arm(1, S, re, rh), { t: tube([[0, .93, .2, .13, .07], [0, .96, .21, .155, .095], [0, 1.16, .21, .16, .1], [0, 1.34, .19, .135, .08], [0, 1.4, .17, .07, .05]], S, BAG) }, ...[-1, 1].map(s => ({ t: tube([[s * .115, 1.415, .06, .019, .008], [s * .11, 1.418, -.02, .019, .008], [s * .108, 1.36, -.095, .019, .007], [s * .108, 1.24, -.118, .019, .007], [s * .115, 1.1, -.105, .019, .007], [s * .15, 1.0, -.05, .019, .007], [s * .165, .97, .05, .017, .007]], 6, BAG) })));
  else if (kind === 3) I.push(...legs(S, [-.01, .03, .0], [.02, -.03, -.03]), torso(S, .55, 1.04, .03), zip(.57, .03), ...head(1.462, 0, 0, S), ...arm(-1, S, le, lh), ...arm(1, S, [.25, 1.12, .06], [.285, .95, .12]), { t: tube([[.31, .06, .2, .17, .1], [.31, .08, .2, .19, .115], [.31, .6, .2, .19, .115], [.31, .63, .2, .17, .1]], 8, BAG) }, ...[-1, 1].map(s => ({ t: boxT(.014, .34, .014), x: .31 + s * .09, y: .6, z: .16, c: SHOE })), { t: boxT(.2, .025, .03), x: .31, y: .93, z: .16, c: SHOE });
  else I.push(...legs(S, [.02, -.1, -.08], [0, .02, 0]), torso(S, .87, .98), ...head(1.462, 0, 2, S, -.05), ...arm(-1, S, [-.235, 1.13, -.02], [-.02, 1.17, -.16]), ...arm(1, S, [.235, 1.11, -.03], [.03, 1.13, -.18]));
  return merge(I);
}
function seated(kind: number, S: number): Tmpl {
  const dy = -.4, I: Item[] = ([-1, 1] as const).flatMap(s => { const x = s * .095, kx = s * .12 + (kind ? .02 : 0), kz = -.42; return [{ t: tube([[x, .54, .03, .09, .1, .7], [x, .55, -.08, .092, .088], [kx, .55, -.26, .08, .075], [kx, .535, kz, .068, .066], [kx, .45, kz - .035, .064, .066], [kx, .28, kz - .01, .058, .062], [kx, .1, kz + .01, .05, .055]], S - 2, LEG) }, { t: tube([[kx, .035, kz + .08, .034, .03], [kx, .045, kz + .01, .045, .045], [kx, .034, kz - .1, .046, .032], [kx, .026, kz - .18, .02, .014]], Math.max(6, S - 4), SHOE) }]; });
  const up: Item[] = [torso(S, .9, kind ? .93 : 1), ...head(1.455, 0, kind ? 1 : 0, S, kind ? .05 : .3), ...arm(-1, S, [-.24, 1.13, -.03], kind ? [-.06, .98, -.25] : [-.07, 1.08, -.24]), ...arm(1, S, [.24, 1.13, -.03], kind ? [.05, .97, -.26] : [.08, 1.09, -.24])]; for (const u of up) u.y = (u.y ?? 0) + dy;
  if (!kind) I.push({ t: boxT(.075, .15, .012), y: .7, z: -.3, rx: -.7, c: SHOE }); else I.push({ t: tube([[0, .62, -.2, .12, .07], [0, .72, -.2, .13, .08], [0, .8, -.19, .1, .04]], 8, BAG) }); return merge([...I, ...up]);
}

export interface Spot { d: number; y: number; a: number; ry: number; seat?: boolean; lit: number; /** Edge of the player's track side this person can board from. */ edge?: number; /** Gets off the train and walks here: the side of the track, 1 right. */ off?: number; /** Keeps walking to this place and back. */ walk?: { d: number; a: number } }
interface P { m: number; i: number; s: Spot; sc: number; w: number; sp: number; state: number; d: number; a: number; ry: number; tgt: number; wait: number }
const TOPS = [0x23303f, 0x1f2328, 0x7a2430, 0x3c5a7d, 0xb9b4a6, 0x4b5d3a, 0xd7d3c8, 0x8a8f94, 0x9b5a2c, 0x30455a, 0x5a3560, 0xc9a13b, 0x2f6d6a, 0xe4e4e2, 0xa33d34], LEGS = [0x1c222b, 0x2a3a55, 0x3d4650, 0x14161a, 0x6d6553, 0x33425c, 0x4a4034], HAIRS = [0x17120e, 0x2a1c12, 0x4a3120, 0x6b4a2a, 0x8a8580, 0xb08a4e, 0x0e0d0d], SKINS = [0xe2b393, 0xd19f7c, 0xb98363, 0x8a5a3c, 0x5c3b27, 0xecc4a7];
/** Instanced waiting passengers with idle motion, boarding when the doors open. */
export class Crowd {
  readonly meshes: THREE.InstancedMesh[] = []; private people: P[] = []; private wasOpen = 0; private o = [0, 0, 0, 0, 0]; private mt = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler(); private mat: THREE.Material; private blobMat: THREE.Material | null = null; readonly blobs: THREE.InstancedMesh[] = [];
  constructor(private sp: Space, spots: Spot[], u: Uniforms, r: () => number, q: number, indoor: boolean | ((a: number) => boolean)) {
    const S = q > 1 ? 9 : q ? 6 : 6, std = q > 1 ? [0, 1, 2, 3, 4] : q ? [0, 1, 2] : [2], sit = q > 1 ? [0, 1] : [0], kinds: Tmpl[] = [...std.map(k => stand(k, S)), ...sit.map(k => seated(k, S))], by: Spot[][] = kinds.map(() => []); for (const s of spots) by[s.seat && sit.length ? std.length + Math.floor(r() * sit.length) : Math.floor(r() * std.length)].push(s);
    if (q) this.blobMat = new THREE.MeshBasicMaterial({ map: T.blob(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.mat = bake(new THREE.MeshStandardMaterial({ roughness: .85 }), u, s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 part;attribute vec3 iTop;attribute vec3 iLeg;attribute vec3 iSkin;attribute vec3 iHair;attribute vec2 iAnim;varying vec3 vP;uniform float uTime;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
float pk=max(part.r,max(part.g,part.b)); vec3 pn=part/max(pk,.001);
vP = pk<.01 ? vec3(.025) : (pn.r>.5 ? (pn.b>.5 ? iTop.bgr*.5+.03 : pn.g>.5 ? iHair : iTop) : pn.g>.5 ? iLeg : iSkin)*pk;
float ph=iAnim.x*6.283; float sw=iAnim.y; vLit=lit*(.62+.3*normal.y+.14*normal.z); float up=smoothstep(.75,1.5,position.y);
transformed.x+=up*sin(uTime*.7+ph)*.018*(1.-sw); transformed.z+=up*sin(uTime*.53+ph*2.)*.014*(1.-sw);
if(position.y>1.44){float t=sin(uTime*.35+ph*3.)*.45*(1.-sw);float cs=cos(t),sn=sin(t);transformed.xz=mat2(cs,sn,-sn,cs)*transformed.xz;}
if(sw>.01){float g=sin(uTime*7.5+ph)*.42*sw;if(position.y<.86&&part.r<.5)transformed.z+=sign(position.x)*g*(.86-position.y);else if(abs(position.x)>.17&&position.y<1.35)transformed.z-=sign(position.x)*g*(1.35-position.y)*.7;transformed.y+=abs(cos(uTime*7.5+ph))*.02*sw;}`).replace('vLit=lit;', '');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=vP;');
    }, 'people');
    kinds.forEach((t, m) => {
      const L = by[m]; if (!L.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(t.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(t.n, 3)); g.setAttribute('part', new THREE.Float32BufferAttribute(t.c, 3)); g.setIndex(t.i);
      const im = new THREE.InstancedMesh(g, this.mat, L.length), n = L.length, col = (h: number, k = 1) => { const c = new THREE.Color(h); return [c.r * k, c.g * k, c.b * k]; }, A = { iTop: new Float32Array(n * 3), iLeg: new Float32Array(n * 3), iSkin: new Float32Array(n * 3), iHair: new Float32Array(n * 3) }, an = new Float32Array(n * 2), li = new Float32Array(n), pick = (a: number[]) => a[Math.floor(r() * a.length)];
      L.forEach((s, i) => { const k = .8 + r() * .4; A.iTop.set(col(pick(TOPS), k), i * 3); A.iLeg.set(col(pick(LEGS), k), i * 3); const sk = Math.floor(r() * SKINS.length), dark = sk === 3 || sk === 4; A.iSkin.set(col(SKINS[sk]), i * 3); A.iHair.set(col(dark ? HAIRS[r() < .15 ? 4 : r() < .5 ? 0 : 6] : pick(HAIRS)), i * 3); an[i * 2] = r(); li[i] = (typeof indoor === 'function' ? indoor(s.a) : indoor) ? -s.lit : s.lit; if (s.walk) an[i * 2 + 1] = .8; const p: P = { m: this.meshes.length, i, s, sc: .9 + r() * .15, w: .92 + r() * .2, sp: .9 + r() * .5, state: s.off ? 5 : s.walk ? 3 : 0, wait: 0, d: s.d, a: s.a, ry: s.ry, tgt: s.walk ? r() * 200 : s.a }; this.people.push(p); });
      for (const k in A) g.setAttribute(k, new THREE.InstancedBufferAttribute(A[k as keyof typeof A], 3)); const at = new THREE.InstancedBufferAttribute(an, 2); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iAnim', at); g.setAttribute('lit', new THREE.InstancedBufferAttribute(li, 1)); im.castShadow = true; im.frustumCulled = false; im.name = 'people'; this.meshes.push(im);
      if (this.blobMat) { const pl = new THREE.PlaneGeometry(.95, .85); pl.rotateX(-Math.PI / 2); pl.translate(0, .012, m >= std.length ? -.15 : 0); const bm = new THREE.InstancedMesh(pl, this.blobMat, n); bm.instanceMatrix = im.instanceMatrix; bm.frustumCulled = false; this.blobs.push(bm); }
    });
    for (const p of this.people) this.place(p, p.s.off ? 0 : 1);
  }
  private place(p: P, vis: number) {
    this.sp.at(p.d, p.s.y, p.a, this.o); const [x, y, z, rx, rz] = this.o, yaw = Math.atan2(-rz, rx) + p.ry, k = vis * p.sc; this.q.setFromEuler(this.e.set(0, yaw, 0)); const im = this.meshes[p.m]; im.setMatrixAt(p.i, this.mt.compose(new THREE.Vector3(x, y, z), this.q, new THREE.Vector3(k * p.w, k, k * p.w))); im.instanceMatrix.needsUpdate = true;
  }
  private walk(p: P, w: number) { const at = this.meshes[p.m].geometry.getAttribute('iAnim') as THREE.InstancedBufferAttribute; at.setY(p.i, w); at.needsUpdate = true; }
  /** doors: where the train's doors stand along the platform. */
  update(dt: number, open: number, away: boolean, r: () => number, doors: number[]) {
    if (open > .5 && this.wasOpen <= .5 && doors.length) {
      const lo = Math.min(...doors) - 25, hi = Math.max(...doors) + 25, near = (a: number) => doors.reduce((m, x) => (Math.abs(x - a) < Math.abs(m - a) ? x : m));
      for (const p of this.people) {
        if (p.state === 5) { const from = doors[Math.floor(r() * doors.length)]; p.state = 6; p.wait = .3 + r() * 5; p.tgt = from + (r() - .5) * .7; p.a = p.tgt; p.d = p.s.edge! - p.s.off! * .7; }
        else if (p.state === 0 && p.s.edge !== undefined && !p.s.seat && p.a > lo && p.a < hi && Math.abs(p.d - p.s.edge) < 7 && r() < .85) { p.state = 1; p.wait = 1 + r() * 3.5; p.tgt = near(p.a) + (r() - .5) * .8; }
      }
    }
    this.wasOpen = open;
    for (const p of this.people) {
      if (p.state === 3) { const w = p.s.walk!, x = w.d - p.s.d, z = w.a - p.s.a, l = Math.hypot(x, z) || 1; p.tgt = (p.tgt + p.sp * dt) % (2 * l); const f = p.tgt < l, k = (f ? p.tgt : 2 * l - p.tgt) / l; p.d = p.s.d + x * k; p.a = p.s.a + z * k; p.ry = f ? Math.atan2(-x, z) : Math.atan2(x, -z); this.place(p, 1); }
      else if (p.state === 1) {
        if (p.wait > 0) { if (open < .3) p.state = 0; else if ((p.wait -= dt) <= 0) this.walk(p, 1); continue; } // let the others off first
        const e = p.s.edge!, dir = Math.sign(e - p.s.d), near = Math.abs(p.a - p.tgt) < 1.2, gd = (near ? e + dir * .7 : e - dir * .9) - p.d, ga = p.tgt - p.a, l = Math.hypot(gd, ga), st = Math.min(l, p.sp * dt);
        if (open < .3 && dir * (e - p.d) > .5) { p.state = 0; this.walk(p, 0); continue; }
        if (l < .06 || (dir * (p.d - e) > .55)) { p.state = 2; this.walk(p, 0); this.place(p, 0); continue; } p.d += (gd / l) * st; p.a += (ga / l) * st; p.ry = Math.atan2(-gd, ga); this.place(p, 1);
      } else if (p.state === 6) {
        if (p.wait > 0) { if (open < .3) { p.state = 5; continue; } if ((p.wait -= dt) <= 0) this.walk(p, 1); continue; }
        const out = p.s.off! * (p.d - p.s.edge!) > .9, gd = p.s.d - p.d, ga = out ? p.s.a - p.a : 0, l = Math.hypot(gd, ga), st = Math.min(l, p.sp * dt);
        if (out && Math.abs(ga) < .15) { p.state = 7; this.walk(p, 0); this.place(p, 0); continue; } if (l > 1e-3) { p.d += (gd / l) * st; p.a += (ga / l) * st; p.ry = Math.atan2(-gd, ga); } this.place(p, 1);
      } else if (p.state === 7 && away) p.state = 5;
      else if (p.state === 2 && away) { p.state = 0; p.d = p.s.d; p.a = p.s.a; p.ry = p.s.ry; this.place(p, 1); }
    }
  }
  dispose() { this.blobMat?.dispose(); for (const m of [...this.meshes, ...this.blobs]) { m.geometry.dispose(); m.dispose(); } this.mat.dispose(); }
}
