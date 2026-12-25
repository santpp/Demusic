// Atocha Cercanías: Moneo's hypostyle hall over ten tracks and five platforms, numbered as in service.
import * as THREE from 'three';
import { codeOf, departures, type Dep, F, hhmm, idle, platform, viaPlate } from '../../world/screens';
import type { Builder } from './geo';
import type { Env } from './furnish';
import type { Plat } from './platforms';
import { bake, canvasTex } from './tex';

/** Track 8, not on the open map yet: laid beside track 9, 3.8 m nearer to the player's side. */
const GAP8 = 3.8;
/** Adds track 8 to the tracks seen by everything built from here on and gives platform 7-8 its real, narrower shape. */
export function eighth(e: Env): (a: number) => number {
  const { tf } = e, raw = e.tr, far = (a: number) => { const T = raw(a).map(t => tf.s * t + (tf.s < 0 ? -3.84 : 0)).filter(t => t < -39.5 && t > -50.5); return T.length ? Math.max(...T) : -46.2; }, ref = (a: number) => far(a) + GAP8, eight = (a: number) => tf.d(ref(a)), cache = new Map<number, number[]>();
  const on = (a: number) => { const r = tf.s > 0 ? a : a; return Math.abs(r) < 200; };
  e.tr = a => { const k = Math.round(a * 2); let t = cache.get(k); if (!t) { t = raw(a); if (on(a)) { const x = eight(a); if (!t.some(y => Math.abs(y - x) < 1.6)) t = [...t, x].sort((p, q) => p - q); } cache.set(k, t); } return t; };
  for (const p of e.plats) {
    const m = (p.a0 + p.a1) / 2, x = eight(m); if (x < p.L(m) || x > p.R(m)) continue; const left = Math.abs(p.L(m) - x) < Math.abs(p.R(m) - x), L0 = p.L, R0 = p.R; // the edge nearest to track 8 moves in to it
    if (left) p.L = a => eight(a) + 1.65; else p.R = a => eight(a) - 1.65; p.mid = a => (p.L(a) + p.R(a)) / 2; p.line = p.mid; p.ref = left ? R0 : L0; p.w = p.R(m) - p.L(m);
  }
  return eight;
}
/** Which platform track a train uses, from where it comes and where it goes (es.wikipedia, "Estación de Atocha-Cercanías"). */
const viaFor = (d: Dep): number => { const n = d.stops[0]?.[1]; return d.line === 'C5' ? (n === '18003' ? 10 : 9) : n === '18001' ? 2 : n === '18101' ? 5 : n === '70002' ? 3 : n === '18003' ? 4 : 7; };
/** Track plates with the next train of each track: one texture, two columns of five. */
function screens(e: Env) {
  const { c } = e, code = codeOf(c.route, c.index), due = (c.due?.(c.index) ?? 30600) / 60, all = departures(code), line = c.line.replace('-', ''), until = (d: Dep) => (d.min - due + 1440) % 1440, k = e.q > 1 ? 1 : .5;
  return canvasTex(2048 * k, 1024 * k, g => { g.scale(k, k); for (let v = 1; v <= 10; v++) {
    const x = (v % 2 ? 0 : 1) * 512, y = ((v - 1) >> 1) * 200, d = all.filter(o => viaFor(o) === v && until(o) < 60).sort((p, q) => until(p) - until(q))[0]; viaPlate(g, x, y, 156, 200, String(v));
    if (v === e.via) { const C = Array.from({ length: c.count - c.index - 1 }, (_, i) => codeOf(c.route, c.index + 1 + i)); if (C.length) platform(g, x + 156, y, 356, 200, { when: hhmm(due), line, dest: C[C.length - 1], product: 'CERCANIAS', num: all.find(o => o.line === line && o.stops[0][1] === C[0])?.num ?? '', stops: C.map((s, i): [string, string] => [hhmm((c.due?.(c.index + 1 + i) ?? 0) / 60), s]) }); }
    else if (d) platform(g, x + 156, y, 356, 200, { when: hhmm(d.min), line: d.line, dest: d.dest, product: 'CERCANIAS', num: d.num, stops: d.stops.map(([t, s]): [string, string] => [hhmm(t), s]) }); else idle(g, x + 156, y, 356, 200, hhmm(due)); } void F; }, { repeat: false, aniso: 16 });
}
