// High-speed trains seen at Atocha: exterior only, drawn as instanced power/end cars and trailers.
import * as THREE from 'three';
import { canvas, rng } from '../world/textures';
import { lean } from './shells';
import { S102Fleet, type S102Pack } from './pack/s102';

export type AveKind = 's102' | 's103' | 's112' | 's100' | 'avant' | 'ic' | 'avlo' | 'ouigo' | 'iryo';
/** Also those on the older lines. */
export type LineKind = AveKind | 'md' | 's130';
interface Spec { name: string; end: number; mid: number; n: number; nose: number; h: number; snout: number; duck: number; talgo?: boolean; deck2?: boolean; paint: (c: CanvasRenderingContext2D, X: (z: number) => number, Y: (y: number) => number, L: number, end: boolean) => void }
const PU = '#6d2077', PK = '#a3156d', W = '#eceef0';
const band = (c: CanvasRenderingContext2D, X: (z: number) => number, Y: (y: number) => number, L: number, y0: number, y1: number, col: string) => { c.fillStyle = col; c.fillRect(0, Y(y1), X(L), Y(y0) - Y(y1)); };
const text = (c: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, col: string, f = 'italic 700') => { c.fillStyle = col; c.font = `${f} ${px}px Arial`; c.textBaseline = 'middle'; if (!flip) { c.fillText(s, x, y); return; } c.save(); c.translate(x + c.measureText(s).width, y); c.scale(-1, 1); c.fillText(s, 0, 0); c.restore(); };
/** The right-hand side is painted separately so lettering reads the right way round. */
let flip = false;
const SPEC: Record<LineKind, Spec> = {
  s103: { name: 'AVE S-103', end: 25.7, mid: 24.8, n: 6, nose: 6.4, h: 3.89, snout: 1.2, duck: 1.25, paint: (c, X, Y, L, e) => { band(c, X, Y, L, 0, 4, W); band(c, X, Y, L, 1.18, 1.42, PU); band(c, X, Y, L, .5, .62, '#b9bdc2'); text(c, 'renfe', X(e ? 9.2 : 1.8), Y(3.2), 34, PU); text(c, 'AVE', X(L * .55), Y(.93), 30, PU); } },
  s102: { name: 'AVE S-102', end: 20, mid: 13.14, n: 12, nose: 8.2, h: 4, snout: .95, duck: 2.3, talgo: true, paint: (c, X, Y, L, e) => { band(c, X, Y, L, 0, 4.1, W); band(c, X, Y, L, 1.05, 1.3, PU); band(c, X, Y, L, .3, .55, '#a9aeb3'); if (e) text(c, 'renfe', X(12), Y(2.2), 58, PU); else text(c, 'AVE', X(1.2), Y(.8), 26, PU); } },
  s112: { name: 'AVE S-112', end: 20, mid: 13.14, n: 12, nose: 8.2, h: 4, snout: .95, duck: 2.3, talgo: true, paint: (c, X, Y, L, e) => { band(c, X, Y, L, 0, 4.1, W); band(c, X, Y, L, 1.05, 1.3, PU); band(c, X, Y, L, .3, .55, '#a9aeb3'); if (e) text(c, 'renfe', X(12), Y(2.2), 58, PU); else text(c, 'AVE', X(1.2), Y(.8), 26, PU); } },
  s100: { name: 'AVE S-100', end: 22.1, mid: 18.7, n: 8, nose: 4.6, h: 3.8, snout: 1.25, duck: 1, paint: (c, X, Y, L, e) => { band(c, X, Y, L, 0, 4, W); band(c, X, Y, L, .3, 1.15, '#c9ccd1'); band(c, X, Y, L, 1.15, 1.45, PU); if (e) { text(c, 'AVE', X(9), Y(2.35), 84, PU); c.fillStyle = '#5c6166'; for (let i = 0; i < 5; i++) c.fillRect(X(13.5 + i * 1.4), Y(3.2), 50, 70); } } },
  avant: { name: 'AVANT', end: 26.9, mid: 25.9, n: 2, nose: 4.8, h: 3.85, snout: 1.25, duck: 1.15, paint: (c, X, Y, L, e) => { band(c, X, Y, L, 0, 4, W); band(c, X, Y, L, .3, 1.2, PU); band(c, X, Y, L, 1.2, 1.32, '#e26a1c'); text(c, 'avant', X(e ? 8 : 2), Y(.75), 40, '#ffffff'); } },
  ic: { name: 'Intercity S-120', end: 26.8, mid: 25.9, n: 2, nose: 4.2, h: 4, snout: 1.35, duck: 1.1, paint: (c, X, Y, L, e) => { band(c, X, Y, L, 0, 4.1, '#e6e8ea'); band(c, X, Y, L, 1.1, 1.25, PK); band(c, X, Y, L, .3, 1.1, '#8f969d'); text(c, 'renfe', X(e ? 8 : 2), Y(3.25), 32, PU); } },
  avlo: { name: 'AVLO S-112', end: 20, mid: 13.14, n: 12, nose: 8.2, h: 4, snout: .95, duck: 2.3, talgo: true, paint: (c, X, Y, L, e) => { band(c, X, Y, L, 0, 4.1, '#5a1e78'); band(c, X, Y, L, .3, .7, '#41b6a6'); if (e) text(c, 'avlo', X(11.6), Y(2.2), 110, '#ffffff', '800'); } },
  ouigo: { name: 'Ouigo', end: 22.1, mid: 18.7, n: 8, nose: 5, h: 4.3, snout: 1.25, duck: 1.15, deck2: true, paint: (c, X, Y, L, e) => { band(c, X, Y, L, 0, 4.4, '#00a3dd'); c.fillStyle = '#e6007e'; c.beginPath(); c.moveTo(X(L * (e ? .55 : .3)), Y(4.4)); c.lineTo(X(L), Y(4.4)); c.lineTo(X(L), Y(0)); c.lineTo(X(L * (e ? .35 : .1)), Y(0)); c.fill(); if (e) text(c, 'OUIGO', X(8), Y(2.3), 96, '#ffffff', '900'); } },
  iryo: { name: 'iryo', end: 26.2, mid: 24.9, n: 6, nose: 6.2, h: 4, snout: 1.15, duck: 1.3, paint: (c, X, Y, L, e) => { band(c, X, Y, L, 0, 4.1, '#c8102e'); band(c, X, Y, L, .3, .8, '#8e0b20'); text(c, 'iryo', X(e ? 9 : 2), Y(3.25), 40, '#ffffff', '800'); } },
  md: { name: 'Media Distancia S-449', end: 20.6, mid: 18.9, n: 3, nose: 1.9, h: 3.9, snout: 1.7, duck: .8, paint: (c, X, Y, L, e) => { band(c, X, Y, L, 0, 4.1, W); band(c, X, Y, L, .3, 1.05, '#8d949b'); band(c, X, Y, L, 1.05, 1.2, '#e2711d'); band(c, X, Y, L, 3.35, 3.75, PU); text(c, 'renfe', X(e ? 6 : 2.2), Y(3), 34, PU); text(c, 'Media Distancia', X(L * .5), Y(.72), 30, '#ffffff'); } },
  s130: { name: 'Alvia S-130', end: 20, mid: 13.14, n: 11, nose: 6.2, h: 3.95, snout: .95, duck: 2, talgo: true, paint: (c, X, Y, L, e) => { band(c, X, Y, L, 0, 4.1, W); band(c, X, Y, L, 1.05, 1.3, PU); band(c, X, Y, L, .3, .55, '#a9aeb3'); if (e) { text(c, 'renfe', X(9.6), Y(2.2), 58, PU); c.fillStyle = '#5c6166'; for (let i = 0; i < 3; i++) c.fillRect(X(15.2 + i * 1.3), Y(3), 60, 74); } else text(c, 'ALVIA', X(1.2), Y(.8), 26, PU); } },
};
export const aveLength = (k: LineKind) => SPEC[k].end * 2 + SPEC[k].mid * SPEC[k].n;

const top = (s: Spec, z: number) => { const k = Math.min(1, Math.max(0, z / s.nose)); return s.snout + (s.h - s.snout) * (s.duck > 1.8 ? (k < .34 ? .16 * Math.sin(k / .34 * 1.57) : .16 + .84 * Math.sin(Math.min(1, (k - .34) / .62) * 1.57) ** 1.25) : Math.sin(k * 1.57) ** s.duck); };
const wide = (s: Spec, z: number) => { const k = Math.min(1, Math.max(0, z / s.nose)); return 1.47 * (.3 + .7 * Math.sqrt(1 - (1 - k) ** (s.duck > 1.8 ? 2.6 : 2))); };
/** Body between z=0 (front) and L, wheels down. The nose is at z=0 when `end`. */
function body(s: Spec, end: boolean): THREE.BufferGeometry {
  const L = end ? s.end : s.mid, p: number[] = [], n: number[] = [], u: number[] = [], S = 20, zs: number[] = []; if (end) for (let i = 0; i <= 16; i++) zs.push(s.nose * (i / 16) ** 1.5); else zs.push(.18); zs.push(L * .6, L - .18);
  const ring = (z: number) => { const w = end ? wide(s, z) : 1.47, t = end ? top(s, z) : s.h, k = end ? Math.min(1, z / s.nose) : 1, b = .28 + (1 - k) ** 2 * .3, c = (t + b) / 2, h = (t - b) / 2, o: [number, number][] = []; for (let i = 0; i <= S; i++) { const a = -Math.PI / 2 + i / S * Math.PI * 2, e = .3 + .35 * (1 - k), X = Math.cos(a), Y = Math.sin(a); o.push([Math.sign(X) * Math.abs(X) ** e * w, c + Math.sign(Y) * Math.abs(Y) ** (Y > 0 ? e * 1.35 : e * .7) * h]); } return o; };
  const R = zs.map(ring), N: number[][][] = R.map((r, j) => r.map((q, i) => { const a = r[(i + S - 1) % S], b = r[(i + 1) % S], j0 = Math.max(0, j - 1), j1 = Math.min(R.length - 1, j + 1), d0 = R[j0][i], d1 = R[j1][i], tx = b[0] - a[0], ty = b[1] - a[1], v = [d1[0] - d0[0], d1[1] - d0[1], (zs[j1] - zs[j0]) || 1], x = ty * v[2], y = -tx * v[2], z = tx * v[1] - ty * v[0], l = Math.hypot(x, y, z) || 1; void q; return [x / l, y / l, z / l]; }));
  const V = (j: number, i: number, side: number) => { p.push(R[j][i][0], R[j][i][1], zs[j]); n.push(...N[j][i]); u.push(zs[j] / L, Math.max(.012, Math.min(.99, R[j][i][1] / 4.5)) / 2 + (side > 0 ? .5 : 0)); };
  for (let j = 0; j + 1 < R.length; j++) for (let i = 0; i < S; i++) { const d = i < S / 2 ? 1 : -1; V(j, i, d); V(j + 1, i + 1, d); V(j + 1, i, d); V(j, i, d); V(j, i + 1, d); V(j + 1, i + 1, d); }
  const q = (a: number[], b: number[], c: number[], d: number[], nn: number[], uv: [number, number]) => { for (const e of [a, b, c, a, c, d]) { p.push(...e); n.push(...nn); u.push(...uv); } }, BL: [number, number] = [.5, .004], box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, uv = BL) => { q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], uv); q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], uv); q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], uv); q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], uv); q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], uv); };
  for (const j of end ? [R.length - 1] : [0, R.length - 1]) { const c = [0, 2, zs[j]]; for (let i = 0; i < S; i++) { const a = R[j][i], b = R[j][i + 1], A = [a[0], a[1], zs[j]], B = [b[0], b[1], zs[j]]; for (const e of j ? [c, A, B] : [c, B, A]) { p.push(...e); n.push(0, 0, j ? 1 : -1); u.push(...BL); } } }
  if (end) { const c = R[0].reduce((a, q) => [a[0], a[1] + q[1] / (S + 1)], [0, 0]); for (let i = 0; i < S; i++) for (const e of [c, R[0][i + 1], R[0][i]]) { p.push(e[0], e[1], zs[0]); n.push(0, 0, -1); u.push(.004, Math.max(.012, e[1] / 4.5) / 2); } } // blunt tip
  box(-1.2, 1.2, .9, s.h - .35, L - .3, L + .3); // gangway
  const bog = s.talgo && !end ? [L] : end ? [s.nose * .75 + 1.4, L - 3.4] : [2.6, L - 2.6]; for (const z of bog) { box(-1.25, 1.25, .2, .62, z - 1.5, z + 1.5); for (const d of s.talgo && !end ? [0] : [-1.25, 1.25]) box(-.8, .8, 0, .9, z + d - .42, z + d + .42); }
  if (end || !s.talgo) box(-.8, .8, s.h - .06, s.h + .16, L * .45, L * .75, [.5, .012]);
  if (end) { const z = L * .72, y = s.h + .1; for (const [a, b] of [[[z, y], [z + 1.5, y + .75]], [[z + 1.5, y + .75], [z + .2, 5.28]]]) for (const x of [-.05, .05]) q([x, a[1], a[0] - .06], [x, a[1], a[0] + .06], [x, b[1], b[0] + .06], [x, b[1], b[0] - .06], [Math.sign(x), 0, 0], BL); box(-.75, .75, 5.24, 5.3, z + .05, z + .35); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); return g.translate(0, 0, -L / 2);
}
function skin(s: Spec, end: boolean, glow: boolean) {
  const L = end ? s.end : s.mid, H = 256, Wd = 2048;
  return canvas(Wd, H * 2, c => { for (const f of [true, false]) { flip = f; c.save(); c.translate(0, f ? 0 : H); c.beginPath(); c.rect(0, 0, Wd, H); c.clip();
    const X = (z: number) => z / L * Wd, Y = (y: number) => H - y / 4.5 * H, r = rng(end ? 3 : 8); if (glow) { c.fillStyle = '#000'; c.fillRect(0, 0, Wd, H); } else { s.paint(c, X, Y, L, end); c.fillStyle = 'rgba(0,0,0,.18)'; for (let z = 3; z < L; z += 3.1) c.fillRect(X(z), 0, 1.5, H); }
    const z0 = end ? (s.talgo || s === SPEC.s100 || s.deck2 ? 99 : s.nose + 2.6) : 1.9, z1 = L - 1.8, win = (y0: number, y1: number) => { if (!glow) { c.fillStyle = '#12161b'; if (z1 > z0) c.fillRect(X(z0 - .2), Y(y1 + .06), X(z1 - z0 + .4), Y(y0 - .06) - Y(y1 + .06)); } for (let z = z0; z < z1 - 1; z += 1.72) { c.fillStyle = glow ? (r() < .93 ? '#ffe3b0' : '#4a3d2a') : '#26323c'; c.fillRect(X(z), Y(y1), X(1.45), Y(y0) - Y(y1)); if (glow && r() < .55) { c.fillStyle = '#6b5236'; c.fillRect(X(z + r() * .8), Y(y0 + .42), X(.4), Y(y0) - Y(y0 + .42)); } } }; if (s.deck2) { win(1.05, 1.75); win(2.75, 3.4); } else win(1.85, 2.62);
    if (!glow) for (const z of end ? [s.talgo ? 11 : s.nose + .9] : s.talgo ? [.9] : [1, L - 1]) { c.strokeStyle = 'rgba(20,22,25,.75)'; c.lineWidth = 2; c.strokeRect(X(z - .42), Y(3.1), X(.84), Y(.75) - Y(3.1)); c.fillStyle = '#1a2026'; c.fillRect(X(z - .22), Y(2.7), X(.44), Y(1.9) - Y(2.7)); }
    if (end) { const a = s.duck > 1.8 ? .47 : .3, b = s.duck > 1.8 ? .85 : .74; if (!glow) { c.fillStyle = '#0b0e12'; c.beginPath(); for (let i = 0; i <= 10; i++) { const z = s.nose * (a + (b - a) * i / 10); c.lineTo(X(z), Y(top(s, z) + .2)); } for (let i = 10; i >= 0; i--) { const z = s.nose * (a + (b - a) * i / 10); c.lineTo(X(z), Y(top(s, z) * (.8 + .06 * Math.cos(i / 10 * 3.1)) - (i === 10 ? .1 : 0))); } c.fill(); } const zl = s.nose * (s.duck > 1.8 ? .16 : .1), yl = Math.min(top(s, zl) * .72, 1.25); c.fillStyle = glow ? '#ffffff' : '#e9eef2'; c.beginPath(); c.ellipse(X(zl), Y(yl), X(s.nose * .06), 9, 0, 0, 7); c.fill(); }
    if (!glow) { c.fillStyle = '#17191c'; c.fillRect(0, H - 15, Wd, 15); } c.restore(); }
  }, { repeat: false, aniso: 8 });
}
/** Every trainset of one kind in the scene shares two instanced meshes. */
class AveFleet {
  readonly group = new THREE.Group(); private e: THREE.InstancedMesh; private m: THREE.InstancedMesh; private ne = 0; private nm = 0; readonly len: number; private own: { dispose(): void }[] = []; private s: Spec;
  constructor(kind: LineKind, sets: number, patch: (m: THREE.MeshStandardMaterial) => void, private night: { value: number }) {
    const s = this.s = SPEC[kind]; this.len = aveLength(kind); const mk = (end: boolean, n: number) => { const g = body(s, end), a = skin(s, end, false), b = skin(s, end, true), m = new THREE.MeshStandardMaterial({ map: a, emissiveMap: b, emissive: 0xffffff, roughness: .28, metalness: .1 }); patch(m); const i = new THREE.InstancedMesh(g, m, n); i.count = 0; i.frustumCulled = false; i.castShadow = true; this.group.add(i); this.own.push(g, a, b, m, i); return i; }; this.e = mk(true, sets * 2); this.m = mk(false, sets * s.n);
  }
  begin() { this.ne = this.nm = 0; }
  /** p(d): point on the track d metres from the buffer stops; `s` is where the end nearest the buffers stands. */
  put(p: (d: number, o: THREE.Vector3) => THREE.Vector3, s: number) {
    if (this.ne + 2 > this.e.instanceMatrix.count) return; let d = s; const S = this.s; for (let i = 0; i < S.n + 2; i++) { const L = i && i <= S.n ? S.mid : S.end, a = p(d + L * .18, A), b = p(d + L * .82, B); M.lookAt(i > S.n ? a : b, i > S.n ? b : a, lean); M.setPosition(MID.addVectors(a, b).multiplyScalar(.5)); if (i && i <= S.n) this.m.setMatrixAt(this.nm++, M); else this.e.setMatrixAt(this.ne++, M); d += L; }
  }
  end() { this.e.count = this.ne; this.m.count = this.nm; this.e.instanceMatrix.needsUpdate = this.m.instanceMatrix.needsUpdate = true; for (const i of [this.e, this.m]) (i.material as THREE.MeshStandardMaterial).emissiveIntensity = .12 + this.night.value * 1.1; }
  dispose() { for (const o of this.own) o.dispose(); }
}
const A = new THREE.Vector3(), B = new THREE.Vector3(), MID = new THREE.Vector3(), M = new THREE.Matrix4();
/** S-102 and S-112 come from the pack when the player has it; everything else is drawn here. */
export type Fleet = Pick<S102Fleet, 'group' | 'len' | 'begin' | 'put' | 'end' | 'dispose'>;
export const aveFleet = (kind: LineKind, sets: number, patch: (m: THREE.MeshStandardMaterial) => void, night: { value: number }, pack: S102Pack | null): Fleet => pack && kind === 's102' ? new S102Fleet(pack, sets, patch, night) : new AveFleet(kind, sets, patch, night);
