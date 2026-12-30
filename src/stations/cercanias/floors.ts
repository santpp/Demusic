import { rng } from './geo';
import type { Env } from './furnish';
import type { Plat } from './platforms';
import { canvasTex, bake } from './tex';
import * as THREE from 'three';

/* Platform paving after photographs, for stations whose floor is not the common grey one. The edge strip is 1.25 m across from the track and 2.4 m along; the pavers are 2.4 m square and take their tint from the platform. */
type G2 = CanvasRenderingContext2D;
export interface Floor { /** Kerb stone. */ kerb: string; /** Studs beside the kerb: colour and width in metres, none where the photographs show none. */ stud?: [string, number]; /** Thin painted line: colour, distance from the edge. */ line?: [string, number]; /** Pavers of the strip behind them. */ pave: [r: number, g: number, b: number]; /** Paver size, across and along. */ size?: [number, number]; /** Pavers instead of the common slabs on the rest of the platform. */ all?: boolean }
const dust = (g: G2, w: number, h: number, n: number, seed: number) => { const r = rng(seed); for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${r() < .6 ? '50,40,34' : '255,248,240'},${r() * .15})`; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); } };
/** Pavers in running bond; k: pixels per metre across and along. */
const pavers = (g: G2, x0: number, w: number, h: number, kx: number, ky: number, [r0, g0, b0]: [number, number, number], [sx, sy]: [number, number], seed: number) => { const r = rng(seed), W = sx * kx, H = sy * ky; g.save(); g.beginPath(); g.rect(x0, 0, w, h); g.clip(); g.fillStyle = `rgb(${r0 * .62 | 0},${g0 * .62 | 0},${b0 * .62 | 0})`; g.fillRect(x0, 0, w, h); for (let j = 0; j < h / H; j++) for (let i = -1; i < w / W + 1; i++) { const v = .9 + r() * .2, t = (r() - .5) * 12; g.fillStyle = `rgb(${r0 * v + t | 0},${g0 * v | 0},${b0 * v - t * .5 | 0})`; g.fillRect(x0 + i * W + (j % 2) * W / 2 + 1, j * H + 1, W - 2, H - 2); } g.restore(); };
const edge = (f: Floor) => canvasTex(512, 1024, g => {
  const X = (m: number) => m / 1.25 * 512, sz = f.size ?? [.2, .1]; pavers(g, 0, 512, 1024, 512 / 1.25, 1024 / 2.4, f.pave, sz, 61); g.fillStyle = f.kerb; g.fillRect(0, 0, X(.42), 1024); g.fillStyle = 'rgba(50,46,42,.5)'; for (const y of [0, 512]) g.fillRect(0, y, X(.42), 4); g.fillRect(X(.42) - 2, 0, 4, 1024); for (let k = 0; k < 4; k++) g.fillRect(X(.05 + k * .045), 0, 3, 1024);
  if (f.stud) { const [c, w] = f.stud, n = Math.round(w / .05); g.fillStyle = c; g.fillRect(X(.43), 0, X(w), 1024); g.fillStyle = 'rgba(70,60,40,.35)'; for (let k = 0; k < 6; k++) g.fillRect(X(.43), k * 1024 / 6, X(w), 3); for (let i = 0; i < n; i++) for (let j = 0; j < 48; j++) { const x = X(.43 + (i + .5) * w / n), y = (j + .5) * 1024 / 48; g.fillStyle = 'rgba(70,58,30,.4)'; g.beginPath(); g.arc(x + 1.5, y + 2.4, 6, 0, 7); g.fill(); g.fillStyle = 'rgba(255,250,232,.42)'; g.beginPath(); g.arc(x, y, 5.2, 0, 7); g.fill(); } }
  if (f.line) { const [c, x] = f.line, r = rng(62); g.fillStyle = c; g.fillRect(X(x), 0, X(.1), 1024); for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(110,95,80,${.15 + r() * .3})`; g.fillRect(X(x) + r() * X(.1), r() * 1024, 2 + r() * 8, 2 + r() * 5); } } dust(g, 512, 1024, 7000, 63);
}, { aniso: 16 });
/** Lays the floor of the photographs on every platform of the station. */
export function floor(e: Env, f: Floor) {
  const own = e.own; e.own = u => { const M = (map: THREE.Texture) => { const m = bake(new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: .8 }), u); m.addEventListener('dispose', () => map.dispose()); return m; }; const sz = f.size ?? [.2, .1]; return { ...own?.(u), edge: M(edge(f)), ...(f.all ? { pave: M(canvasTex(1024, 1024, g => { pavers(g, 0, 1024, 1024, 1024 / 2.4, 1024 / 2.4, [226, 220, 215], sz, 64); dust(g, 1024, 1024, 9000, 65); }, { aniso: 16 })) } : {}) }; };
}
/** Dark ribbed strip for the blind along a platform, `at` metres from the edge beside the track; it stops at the stairs. */
export function guide(e: Env, p: Plat | undefined, at: number, col: [number, number, number] = [.16, .165, .17]) { if (!p) return; const s = p.snapL ? 1 : -1, d = (a: number) => (s > 0 ? p.L(a) : p.R(a)) + s * at, h = p.h + .004; let a0 = p.a0 + 4; for (const [x, z] of [...(e.cfg.sub ?? []).map(v => e.tf.a(v.a)).sort((u, v) => u - v).map(v => [v - 6.4, v + 6.4]), [p.a1 - 4, 0]]) { if (x > a0) e.b.sweep('wmk', a => { const c = d(a); return [[c - .2, h], [c + .2, h]]; }, a0, x, { col }); a0 = Math.max(a0, z); } }
