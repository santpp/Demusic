// Light inside a station, bounced from surface to surface. The building is turned into half-metre blocks, a grid of points looks around in every direction, and light from the sky, the sun and the lamps is passed on until it settles. No three.js here, so that a worker can run it.
/** Points of the grid along, up and across the station. */
export const NU = 128, NV = 24, NW = 40;
const VOX = .5, PI = Math.PI;
export interface Soup { p: Float32Array; i: Uint16Array | Uint32Array | null; c: Uint8Array | null; l: Float32Array | null; /** Average of the picture on it. */ k: number; m: number[] | null }
export interface Site {
  /** Corner, direction along the station (x, z) and size of the box: along, up, across. */ o: [number, number, number]; ax: [number, number]; size: [number, number, number];
  /** Rail height along the box, evenly spaced. */ rail: number[]; soup: Soup[]; /** Strips: two ends, strength, 1 when never switched off. */ lamps: Float32Array; rays: number; /** Tops of the platforms, x y z: solid down to the rails. */ solid: Float32Array; /** False for a cavern with no way out to the sky. */ open: boolean; /** Underground: daylight only comes from above, and through an end that is 1. */ ends: [number, number] | null;
}
export interface Light { /** Radiance overhead, at the horizon and from the ground far away. */ top: number[]; hor: number[]; low: number[]; sun: number[]; /** Towards the sun. */ dir: number[]; night: number }
/** Irradiance and its direction, as half floats; the last of b is how open the place is to the sky. */
export interface Lit { a: Uint16Array; b: Uint16Array }
const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
function half(v: number) { f32[0] = v; const x = u32[0], s = (x >>> 16) & 0x8000, e = ((x >>> 23) & 255) - 112; return e <= 0 ? s : e > 30 ? s | 0x7bff : s | (e << 10) | ((x >>> 13) & 1023); }
interface Field { /** r g b mean radiance, then the direction of its brightness. */ d: Float32Array }
export class Baker {
  private n = NU * NV * NW; private vx: number; private vy: number; private vz: number; private occ: Uint8Array; private col: Uint8Array; private step: number[];
  private dirs: Float32Array; private hits!: Int32Array; private bad!: Uint8Array; private sv: number[] = []; private sf: number[] = []; private lampIn!: Field; private lampOut!: Field; private day!: Field; private at0: number[] = []; /** How much of the sky each point sees. */ private open = new Float32Array(this.n); private gain = 1;
  constructor(private s: Site) {
    const [L, H, W] = s.size; this.vx = Math.ceil(L / VOX); this.vy = Math.ceil(H / VOX); this.vz = Math.ceil(W / VOX); const N = this.vx * this.vy * this.vz; this.occ = new Uint8Array(N); this.col = new Uint8Array(N * 3); this.step = [L / (NU - 1), H / (NV - 1), W / (NW - 1)];
    this.dirs = new Float32Array(s.rays * 3); for (let i = 0; i < s.rays; i++) { const y = 1 - 2 * (i + .5) / s.rays, r = Math.sqrt(1 - y * y), a = i * 2.399963; this.dirs.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3); }
  }
  private into(x: number, y: number, z: number, o: number[]) { const s = this.s, a = x - s.o[0], b = z - s.o[2]; o[0] = a * s.ax[0] + b * s.ax[1]; o[1] = y - s.o[1]; o[2] = -a * s.ax[1] + b * s.ax[0]; }
  *prepare(): Generator<void, void> {
    const { vx, vy, vz, occ, col, s } = this, A = [0, 0, 0], B = [0, 0, 0], C = [0, 0, 0]; let work = 0;
    for (let i = 0; i < vx; i++) { const t = i / vx * (s.rail.length - 1), k = Math.min(s.rail.length - 2, Math.floor(t)), h = s.rail[k] + (s.rail[k + 1] - s.rail[k]) * (t - k) - s.o[1] - .35, m = Math.max(1, Math.floor(h / VOX)); for (let j = 0; j < m && j < vy; j++) for (let l = 0; l < vz; l++) { const v = (j * vz + l) * vx + i; occ[v] = 1; col[v * 3] = 52; col[v * 3 + 1] = 47; col[v * 3 + 2] = 41; } }
    for (let q = 0; q < s.solid.length; q += 3) { this.into(s.solid[q], s.solid[q + 1], s.solid[q + 2], A); const i = Math.floor(A[0] / VOX), l = Math.floor(A[2] / VOX); if (i < 0 || l < 0 || i >= vx || l >= vz) continue; for (let j = Math.min(vy - 1, Math.floor((A[1] - .05) / VOX)); j >= 0; j--) { const v = (j * vz + l) * vx + i; if (occ[v]) break; occ[v] = 1; col[v * 3] = col[v * 3 + 1] = col[v * 3 + 2] = 105; } }
    const seeds: number[] = [];
    for (const q of s.soup) {
      const nt = (q.i ? q.i.length : q.p.length / 3) / 3, pt = (k: number, o: number[]) => { let x = q.p[k * 3], y = q.p[k * 3 + 1], z = q.p[k * 3 + 2]; if (q.m) { const e = q.m, a = x, b = y, c = z; x = e[0] * a + e[4] * b + e[8] * c + e[12]; y = e[1] * a + e[5] * b + e[9] * c + e[13]; z = e[2] * a + e[6] * b + e[10] * c + e[14]; } this.into(x, y, z, o); };
      for (let t = 0; t < nt; t++) {
        const a = q.i ? q.i[t * 3] : t * 3, b = q.i ? q.i[t * 3 + 1] : t * 3 + 1, c = q.i ? q.i[t * 3 + 2] : t * 3 + 2; pt(a, A); pt(b, B); pt(c, C);
        const e = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]), f = Math.hypot(C[0] - A[0], C[1] - A[1], C[2] - A[2]), g = Math.hypot(C[0] - B[0], C[1] - B[1], C[2] - B[2]), n = Math.min(2000, Math.ceil(e / .24)), m = Math.min(2000, Math.ceil(f / .24)); if (Math.max(e, f, g) < .2) continue; // too small to hold back light
        const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], wx = C[0] - A[0], wy = C[1] - A[1], wz = C[2] - A[2], area = Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) / 2; if (area / Math.max(e, f, g) < .06) continue; // wires, rails and bars
        const r = q.c ? q.c[a * 3] * q.k : 160, gg = q.c ? q.c[a * 3 + 1] * q.k : 160, bb = q.c ? q.c[a * 3 + 2] * q.k : 160;
        for (let i = 0; i <= n; i++) for (let j = 0, top = Math.floor((1 - i / n) * m + 1e-6); j <= top; j++) {
          const x = Math.floor((A[0] + ux * i / n + wx * j / m) / VOX), y = Math.floor((A[1] + uy * i / n + wy * j / m) / VOX), z = Math.floor((A[2] + uz * i / n + wz * j / m) / VOX); if (x < 0 || y < 0 || z < 0 || x >= vx || y >= vy || z >= vz) continue;
          const v = (y * vz + z) * vx + x; if (occ[v]) { col[v * 3] += (r - col[v * 3]) * .3; col[v * 3 + 1] += (gg - col[v * 3 + 1]) * .3; col[v * 3 + 2] += (bb - col[v * 3 + 2]) * .3; } else { occ[v] = 1; col[v * 3] = r; col[v * 3 + 1] = gg; col[v * 3 + 2] = bb; }
        }
        // some surfaces with the light their builder gave them, to set the strength of the lamps
        if (q.l && area > .5 && t % 7 === 0) { const l = q.l[a], y = (A[1] + B[1] + C[1]) / 3; if (Math.abs(l) < 8 && Math.abs(l) > .01) { const k = 1 / (2 * area); seeds.push((A[0] + B[0] + C[0]) / 3, y, (A[2] + B[2] + C[2]) / 3, (uy * wz - uz * wy) * k, (uz * wx - ux * wz) * k, (ux * wy - uy * wx) * k, l); } }
        if ((work += n * m) > 60000) { work = 0; yield; }
      }
    }
    this.at0 = seeds; yield* this.look(); this.lampIn = yield* this.solve(1); this.lampOut = yield* this.solve(0);
  }
  private filled(x: number, y: number, z: number) { const i = Math.floor(x / VOX), j = Math.floor(y / VOX), k = Math.floor(z / VOX); return i >= 0 && j >= 0 && k >= 0 && i < this.vx && j < this.vy && k < this.vz && this.occ[(j * this.vz + k) * this.vx + i] === 1; }
  /** First block on the way: its number and the face (0-5) entered, -1 for the sky and -2 for the land outside. Far: stop after this many metres (-3). */
  private cast(x: number, y: number, z: number, dx: number, dy: number, dz: number, far = 1e9) {
    const { vx, vy, vz, occ } = this; let i = Math.floor(x / VOX), j = Math.floor(y / VOX), k = Math.floor(z / VOX), f = 0; const si = dx > 0 ? 1 : -1, sj = dy > 0 ? 1 : -1, sk = dz > 0 ? 1 : -1, ex = Math.abs(VOX / (dx || 1e-9)), ey = Math.abs(VOX / (dy || 1e-9)), ez = Math.abs(VOX / (dz || 1e-9));
    let tx = ((dx > 0 ? (i + 1) * VOX - x : x - i * VOX) / VOX) * ex, ty = ((dy > 0 ? (j + 1) * VOX - y : y - j * VOX) / VOX) * ey, tz = ((dz > 0 ? (k + 1) * VOX - z : z - k * VOX) / VOX) * ez, t = 0;
    for (;;) {
      if (tx < ty && tx < tz) { t = tx; tx += ex; i += si; f = dx > 0 ? 1 : 0; } else if (ty < tz) { t = ty; ty += ey; j += sj; f = dy > 0 ? 3 : 2; } else { t = tz; tz += ez; k += sk; f = dz > 0 ? 5 : 4; }
      if (t > far) return -3; if (i < 0 || k < 0 || j < 0 || i >= vx || k >= vz || j >= vy) { const e = this.s.ends; return j >= vy || (dy > .02 && (!e || (i < 0 ? e[0] : i >= vx && e[1]))) ? -1 : -2; } const v = (j * vz + k) * vx + i; if (occ[v]) return v * 6 + f;
    }
  }
  /** What each point of the grid sees, once and for all. */
  private *look(): Generator<void, void> {
    const { n, dirs, s, step } = this, R = s.rays, first = new Int32Array(this.occ.length).fill(-1), face: number[] = []; this.hits = new Int32Array(n * R); this.bad = new Uint8Array(n);
    for (let p = 0; p < n; p++) {
      const x = Math.min(s.size[0] - .01, Math.max(.01, (p % NU) * step[0])), y = Math.min(s.size[1] - .01, Math.max(.01, Math.floor(p / (NU * NW)) * step[1])), z = Math.min(s.size[2] - .01, Math.max(.01, (Math.floor(p / NU) % NW) * step[2])); if (this.filled(x, y, z)) { this.bad[p] = 1; continue; }
      for (let r = 0; r < R; r++) { const h = this.cast(x, y, z, dirs[r * 3], dirs[r * 3 + 1], dirs[r * 3 + 2]); if (h < 0) { if (h === -1) this.open[p] += 2 / R; this.hits[p * R + r] = h; continue; } const v = Math.floor(h / 6), f = h % 6; let b = first[v]; if (b < 0) { b = first[v] = face.length; for (let q = 0; q < 6; q++) face.push(-1); } if (face[b + f] < 0) { face[b + f] = this.sv.length; this.sv.push(v); this.sf.push(f); } this.hits[p * R + r] = face[b + f]; }
      if (p % 48 === 47) yield;
    }
    if (!s.open) this.open.fill(0); else for (let p = 0; p < n; p++) if (this.bad[p]) { let a = 0, c = 0; for (const d of [1, -1, NU, -NU, NU * NW, -NU * NW]) { const q = p + d; if (q >= 0 && q < n && !this.bad[q]) { a += this.open[q]; c++; } } if (c) this.open[p] = a / c; }
  }
  private front(i: number, o: number[]) { const v = this.sv[i], f = this.sf[i], x = v % this.vx, r = Math.floor(v / this.vx), z = r % this.vz, y = Math.floor(r / this.vz); o[3] = f === 0 ? 1 : f === 1 ? -1 : 0; o[4] = f === 2 ? 1 : f === 3 ? -1 : 0; o[5] = f === 4 ? 1 : f === 5 ? -1 : 0; o[0] = (x + .5 + o[3] * .52) * VOX; o[1] = (y + .5 + o[4] * .52) * VOX; o[2] = (z + .5 + o[5] * .52) * VOX; }
  /** Light straight from the strips at a point, as a vector pointing to them; brightness in e[3]. */
  private strips(L: number[][], x: number, y: number, z: number, nx: number, ny: number, nz: number, e: number[]) {
    e[0] = e[1] = e[2] = e[3] = 0; const flat = nx * nx + ny * ny + nz * nz > .5;
    for (const l of L) { const t = Math.max(0, Math.min(1, ((x - l[0]) * l[3] + (y - l[1]) * l[4] + (z - l[2]) * l[5]) / l[6])), dx = l[0] + l[3] * t - x, dy = l[1] + l[4] * t - y, dz = l[2] + l[5] * t - z, d = Math.hypot(dx, dy, dz) || .01; if (d > 20) continue; const c = flat ? (dx * nx + dy * ny + dz * nz) / d : 1; if (c <= .02) continue; if (d > 1 && this.cast(x, y, z, dx / d, dy / d, dz / d, d - .85) !== -3) continue; const k = l[7] * c / (d + .6) * Math.min(1, 6 / d); e[3] += k; e[0] += k * dx / d; e[1] += k * dy / d; e[2] += k * dz / d; }
  }
  private see(F: Float32Array, x: number, y: number, z: number, nx: number, ny: number, nz: number, o: number[]) {
    const s = this.step, u = Math.max(0, Math.min(NU - 1.001, (x + nx * .5) / s[0])), v = Math.max(0, Math.min(NV - 1.001, (y + ny * .5) / s[1])), w = Math.max(0, Math.min(NW - 1.001, (z + nz * .5) / s[2])), i = u | 0, j = v | 0, k = w | 0, a = u - i, b = v - j, c = w - k; let R = 0, G = 0, B = 0, X = 0, Y = 0, Z = 0;
    for (let q = 0; q < 8; q++) { const g = (q & 1 ? a : 1 - a) * (q & 2 ? b : 1 - b) * (q & 4 ? c : 1 - c), p = (((j + ((q >> 1) & 1)) * NW + k + (q >> 2)) * NU + i + (q & 1)) * 6; R += F[p] * g; G += F[p + 1] * g; B += F[p + 2] * g; X += F[p + 3] * g; Y += F[p + 4] * g; Z += F[p + 5] * g; }
    const m = .3 * R + .59 * G + .11 * B, t = PI * Math.max(.05, 1 + (X * nx + Y * ny + Z * nz) * .6667 / (m + 1e-6)); o[0] = R * t; o[1] = G * t; o[2] = B * t;
  }
  /** Points buried in a wall borrow from their neighbours, and a light blur along the station hides the grid. */
  private mend(F: Float32Array) {
    const bad = this.bad.slice(), lum = (p: number) => F[p * 6] + F[p * 6 + 1] + F[p * 6 + 2], D = [1, -1, NU, -NU, NU * NW, -NU * NW]; // so do those shut in behind a wall or under a floor, which are black
    const dark: number[] = []; for (let p = 0; p < this.n; p++) if (!bad[p]) { let m = 0; for (const d of D) { const q = p + d; if (q >= 0 && q < this.n && !bad[q]) m = Math.max(m, lum(q)); } if (lum(p) < m * .06) dark.push(p); } for (const p of dark) bad[p] = 1;
    for (let pass = 0; pass < 3; pass++) { const now = bad.slice(); for (let p = 0; p < this.n; p++) if (bad[p]) { let c = 0; const a = [0, 0, 0, 0, 0, 0]; for (const d of D) { const q = p + d; if (q < 0 || q >= this.n || bad[q]) continue; c++; for (let k = 0; k < 6; k++) a[k] += F[q * 6 + k]; } if (c) { for (let k = 0; k < 6; k++) F[p * 6 + k] = a[k] / c; now[p] = 0; } } bad.set(now); }
    const up = NU * NW; for (let p = this.n - up - 1; p >= 0; p--) if (bad[p] && !bad[p + up]) { for (let k = 0; k < 6; k++) F[p * 6 + k] = F[(p + up) * 6 + k]; bad[p] = 0; }
    for (let r = 0; r < this.n; r += NU) for (let k = 0; k < 6; k++) { let a = F[r * 6 + k]; for (let i = 1; i < NU - 1; i++) { const q = (r + i) * 6 + k, v = F[q]; F[q] = a * .25 + v * .5 + F[q + 6] * .25; a = v; } }
  }
  /** Lamps when `day` is a number (1: always on, 0: at night), else sky and sun. */
  private *solve(day: number | Light): Generator<void, Field> {
    const { n, s, dirs } = this, R = s.rays, m = this.sv.length, E0 = new Float32Array(m * 3), E = new Float32Array(m * 3), F = new Float32Array(n * 6), P = [0, 0, 0, 0, 0, 0], q = [0, 0, 0, 0], sky = typeof day === 'number' ? null : day, L: number[][] = [];
    if (!sky) { const a = [0, 0, 0], b = [0, 0, 0]; for (let i = 0; i < s.lamps.length; i += 8) { const l = s.lamps; if ((l[i + 7] > .5 ? 1 : 0) !== day) continue; this.into(l[i], l[i + 1], l[i + 2], a); this.into(l[i + 3], l[i + 4], l[i + 5], b); const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; L.push([...a, ...d, d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1e-6, l[i + 6] * PI]); } if (!L.length) return { d: F }; }
    const cells = new Map<number, number[][]>(); for (const l of L) for (let k = Math.floor((Math.min(l[0], l[0] + l[3]) - 20) / 10); k <= Math.floor((Math.max(l[0], l[0] + l[3]) + 20) / 10); k++) { let c = cells.get(k); if (!c) cells.set(k, (c = [])); c.push(l); } const NONE: number[][] = [], by = (x: number) => cells.get(Math.floor(x / 10)) ?? NONE;
    const sd = [0, 0, 0]; if (sky) { sd[0] = sky.dir[0] * s.ax[0] + sky.dir[2] * s.ax[1]; sd[1] = sky.dir[1]; sd[2] = -sky.dir[0] * s.ax[1] + sky.dir[2] * s.ax[0]; }
    for (let i = 0; i < m; i++) { this.front(i, P); if (sky) { const c = P[3] * sd[0] + P[4] * sd[1] + P[5] * sd[2]; if (s.open && c > 0 && sd[1] > .02 && this.cast(P[0], P[1], P[2], sd[0], sd[1], sd[2]) === -1) for (let k = 0; k < 3; k++) E0[i * 3 + k] = sky.sun[k] * c; } else { this.strips(by(P[0]), P[0], P[1], P[2], P[3], P[4], P[5], q); E0[i * 3] = q[3]; E0[i * 3 + 1] = q[3] * .97; E0[i * 3 + 2] = q[3] * .91; } if (i % 400 === 399) yield; } E.set(E0);
    // sky seen by each direction
    const Y = new Float32Array(R * 3); if (sky && s.open) for (let r = 0; r < R; r++) { const h = Math.sqrt(Math.max(0, dirs[r * 3 + 1])); for (let k = 0; k < 3; k++) Y[r * 3 + k] = sky.hor[k] + (sky.top[k] - sky.hor[k]) * h; }
    const low = sky && s.open && !s.ends ? sky.low : [0, 0, 0], T = [0, 0, 0], BO = new Float32Array(m * 3);
    for (let pass = 0; pass < 4; pass++) {
      for (let i = 0; i < m; i++) { const v = this.sv[i] * 3; for (let k = 0; k < 3; k++) BO[i * 3 + k] = E[i * 3 + k] * this.col[v + k] / 255 / PI; }
      for (let p = 0; p < n; p++) { let r0 = 0, g0 = 0, b0 = 0, x = 0, y = 0, z = 0; if (this.bad[p]) continue; for (let r = 0; r < R; r++) { const h = this.hits[p * R + r]; let a, b, c; if (h >= 0) { a = BO[h * 3]; b = BO[h * 3 + 1]; c = BO[h * 3 + 2]; } else if (h === -1) { a = Y[r * 3]; b = Y[r * 3 + 1]; c = Y[r * 3 + 2]; } else { a = low[0]; b = low[1]; c = low[2]; } const l = .3 * a + .59 * b + .11 * c; r0 += a; g0 += b; b0 += c; x += l * dirs[r * 3]; y += l * dirs[r * 3 + 1]; z += l * dirs[r * 3 + 2]; } const o = p * 6; F[o] = r0 / R; F[o + 1] = g0 / R; F[o + 2] = b0 / R; F[o + 3] = 3 * x / R; F[o + 4] = 3 * y / R; F[o + 5] = 3 * z / R; if (p % 3000 === 2999) yield; }
      this.mend(F); if (pass === 3) break; for (let i = 0; i < m; i++) { this.front(i, P); this.see(F, P[0], P[1], P[2], P[3], P[4], P[5], T); for (let k = 0; k < 3; k++) E[i * 3 + k] = E0[i * 3 + k] + T[k]; if (i % 8000 === 7999) yield; }
    }
    if (!sky) for (let p = 0; p < n; p++) { if (this.bad[p]) continue; const x = (p % NU) * this.step[0]; this.strips(by(x), x, Math.floor(p / (NU * NW)) * this.step[1], (Math.floor(p / NU) % NW) * this.step[2], 0, 0, 0, q); const o = p * 6, k = 1 / (3 * PI); F[o] += q[3] * k; F[o + 1] += q[3] * k * .97; F[o + 2] += q[3] * k * .91; F[o + 3] += q[0] * k * 2; F[o + 4] += q[1] * k * 2; F[o + 5] += q[2] * k * 2; if (p % 1500 === 1499) yield; } if (!sky) this.mend(F);
    return { d: F };
  }
  /** Light for one moment of the day. */
  *light(l: Light): Generator<void, Lit> {
    this.day = yield* this.solve(l); const n = this.n, A = this.lampIn.d, B = this.lampOut.d, D = this.day.d;
    { // lamps as strong as the station's builder meant them: by the surfaces indoors, or by those lit at night
      let want = 0, has = 0; const S = this.at0, o = [0, 0, 0]; for (let i = 0; i < S.length; i += 7) { const v = S[i + 6], F = v < 0 ? A : B, x = S[i], y = S[i + 1], z = S[i + 2]; if (x < 4 || z < 1 || y < .3 || x > this.s.size[0] - 4 || z > this.s.size[2] - 1 || y > this.s.size[1] - 1) continue; this.see(F, x, y, z, S[i + 3], S[i + 4], S[i + 5], o); if (o[1] < .02) continue; want += Math.min(1.5, Math.abs(v)) * PI; has += o[1]; } this.gain = has ? Math.max(.4, Math.min(2.6, .96 * want / has)) : 1;
    }
    const a = new Uint16Array(n * 4), b = new Uint16Array(n * 4), g = this.gain, w = g * l.night, one = half(1);
    for (let p = 0; p < n; p++) { const o = p * 6, r = D[o] + A[o] * g + B[o] * w, gg = D[o + 1] + A[o + 1] * g + B[o + 1] * w, bb = D[o + 2] + A[o + 2] * g + B[o + 2] * w, m = .3 * r + .59 * gg + .11 * bb + 1e-6, q = p * 4; a[q] = half(r * PI); a[q + 1] = half(gg * PI); a[q + 2] = half(bb * PI); a[q + 3] = one; for (let k = 0; k < 3; k++) b[q + k] = half((D[o + 3 + k] + A[o + 3 + k] * g + B[o + 3 + k] * w) * .6667 / m); b[q + 3] = half(Math.min(1, this.open[p])); }
    return { a, b };
  }
  get info() { return { faces: this.sv.length, ends: this.s.ends, gain: this.gain, buried: this.bad.reduce((x, y) => x + y, 0) }; }
}
