import { codeOf, platOf } from '../world/screens';
import * as THREE from 'three';
import type { PlatformRect, StationCtx, StationModel } from '../types';
import { Builder, Space, rng } from './cercanias/geo';
import { type Uniforms, makeMaterials, setRes } from './cercanias/tex';
import { Board, signAtlas } from './cercanias/signs';
import { cachedTracks, buildSlab, layout, type Plat } from './cercanias/platforms';
import { Tf, cfgFor } from './cercanias/config';
import { CANOPY, K, canopy, footbridge, shelter, subway } from './cercanias/kit';
import { building } from './cercanias/arch';
import { viaNo, type Env, crowdSpots, furnish, lampPosts, seated } from './cercanias/furnish';
import { BESPOKE, overBuilding, roadBridge } from './cercanias/bespoke';
import { Crowd } from './cercanias/people';

/** Areas the station's own buildings occupy, [s0, s1, d0, d1] in route metres: keep generic scenery out of them. */
export function cercaniasClear(name: string, route: string, s: number): [number, number, number, number][] {
  const cfg = cfgFor(name), tf = new Tf(name, route), out: [number, number, number, number][] = [];
  for (const x of [...(cfg.bldgs ?? []), ...(cfg.over ?? [])]) { const a = tf.ra(x.a), d = tf.rd(x.d); out.push([s + a[0] - 1, s + a[1] + 1, d[0] - 1, d[1] + 1]); }
  for (const [n, a, d] of [['El Pozo', [-41, 23], [-29, -5]], ['Príncipe Pío', [-196, 119], [25, 91]], ['Atocha', [-132, 145], [-68, 18]], ['Chamartín-Clara Campoamor', [-434, 270], [-130, 125]], ['Delicias', [-137, -68], [-12, 11]]] as [string, [number, number], [number, number]][]) if (n === name) { const A = tf.ra(a), D = tf.rd(d); out.push([s + A[0], s + A[1], D[0], D[1]]); }
  return out;
}
export function buildCercaniasStation(c: StationCtx): StationModel {
  const q = c.quality === 'high' ? 2 : c.quality === 'medium' ? 1 : 0, st = c.station, cfg = cfgFor(st.name), tf = new Tf(st.name, c.route), S = st.s, r = rng(st.name.length * 977 + c.index * 31), h = cfg.h ?? .68; setRes(q > 1 ? 2 : 1);
  const sp = new Space(c), b = new Builder(sp, q), tr = cachedTracks(c), ug = !!cfg.bespoke && ['atocha', 'recoletos', 'nm', 'asamblea', 'piramides'].includes(cfg.bespoke);
  const rects = st.plats.map(p => [p[0] - S, p[1] - S, p[2], p[3]] as PlatformRect), add = (a: [number, number], d: [number, number]) => { const m = (d[0] + d[1]) / 2; if (Math.abs(m) < 64 && !rects.some(p => Math.min(p[1], a[1]) - Math.max(p[0], a[0]) > 20 && m > p[2] - 1.2 && m < p[3] + 1.2)) rects.push([a[0], a[1], d[0], d[1]]); };
  for (const x of cfg.extra ?? []) add(tf.ra([x[0], x[1]]), tf.rd([x[2], x[3]]));
  if (cfg.infer) { const T = tr(0), [lo, hi] = tf.rd(cfg.infer), m = st.plats[0]; for (let i = 0; i + 1 < T.length; i++) { const g = T[i + 1] - T[i]; if (g > 9 && g < 17 && T[i] > lo - 1 && T[i + 1] < hi + 1) add([m[0] - S, m[1] - S], [T[i] + 1.65, T[i + 1] - 1.65]); } }
  const plats = layout(rects, tr, h), e: Env = { b, c, cfg, tf, plats, tr, q, r, ug, ground: (d, a) => { const g = c.groundAt(S + a, d); return Number.isFinite(g) ? Math.max(-7, g) : -.9; }, covers: [], clear: [], solid: [], shell: null, via: Number(platOf(codeOf(c.route, c.index), c.line.replace('-', ''), codeOf(c.route, c.index + 1))) || 0, benches: [], wall: [] };
  b.indoor = ug; const near = (d: number, a: number, tol = 2.6): Plat | undefined => { let best: Plat | undefined, bd = tol; for (const p of plats) { if (a < p.a0 - 2 || a > p.a1 + 2) continue; const x = Math.max(p.L(a) - d, d - p.R(a), 0); if (x < bd) { bd = x; best = p; } } return best; };
  // structure first, so that its lamps light everything built later
  if (!ug) b.ambient = .16; if (cfg.bespoke) BESPOKE[cfg.bespoke](e); if (!ug) b.ambient = .16;
  for (const x of cfg.canopies ?? []) { const [a0, a1] = tf.ra(x.a), p = near(tf.d(x.d), (a0 + a1) / 2); if (!p) continue; const s = CANOPY[x.s], up = (v: [number, number, number][]) => v.map(k => [k[0], k[1] + (x.lift ?? 0), k[2] + (x.lift ?? 0)] as [number, number, number]), z = x.lift ? { ...s, prof: up(s.prof), side: s.side && up(s.side) } : s; canopy(b, p, a0, a1, z, q); const lo = Math.min(...(p.island || !z.side ? z.prof : z.side).map(k => k[2])); e.covers.push({ p, a0: Math.max(a0, p.a0 + 1), a1: Math.min(a1, p.a1 - 1), y: lo + h - .68 }); }
  for (const x of cfg.over ?? []) { overBuilding(e, x); b.ambient = .16; }
  for (const x of cfg.bldgs ?? []) { const a = tf.ra(x.a), d = tf.rd(x.d); building(b, { ...x, a, d }); e.solid.push({ a0: a[0], a1: a[1], d0: d[0], d1: d[1] }); if (x.sign) { const m = (a[0] + a[1]) / 2, side = d[0] + d[1] > 0 ? d[0] : d[1]; for (const p of plats) if (Math.min(Math.abs(p.L(m) - side), Math.abs(p.R(m) - side)) < 5) e.wall.push({ p, a: m, w: 6.4 }); } }
  for (const x of cfg.road ?? []) roadBridge(e, tf.a(x.a), x.w);
  for (const x of cfg.bridge ?? []) {
    const a = tf.a(x.a), T = tr(a), L = plats.filter(p => a > p.a0 + 4 && a < p.a1 - 4 && p.w > 2).map(p => { const f = p.f, inn = p.island || p.w > 3.7; return { p, h: p.h, d: p.island ? p.mid(a) : inn ? p.line(a) + f * .62 : p.line(a) - f * 1.6 }; }); if (!L.length) continue;
    const away = (a > 0 ? 1 : -1) as 1 | -1, k = footbridge(b, a, L, tf.rd(x.ext), x.style, x.col, T, x.lifts, x.out ? away : undefined); for (const l of L) l.p.busy.push({ a0: k.a0, a1: k.a1, d0: l.d - 1.1, d1: l.d + 1.1 });
  }
  for (const x of cfg.sub ?? []) for (const p of plats) { const len = 5.2, a = tf.a(x.a); if (p.w < 3.6 || a - len / 2 < p.a0 + 2 || a + len / 2 > p.a1 - 2 || Math.abs(p.mid(a)) > 30) continue; const w = 1.7, dir = (x.dir * tf.s) as 1 | -1, d = p.island ? p.mid(a) : p.f < 0 ? Math.min(p.R(a) - .3 - w / 2, p.L(a) + 6) : Math.max(p.L(a) + .3 + w / 2, p.R(a) - 6), H = { a0: a - len / 2, a1: a + len / 2, d0: d - w / 2, d1: d + w / 2 }; if (p.busy.some(o => o.a1 > H.a0 - .2 && o.a0 < H.a1 + .2 && o.d1 > H.d0 && o.d0 < H.d1)) { const s = 3.4; H.a0 += s; H.a1 += s; } p.holes.push(H); subway(b, p, d, H.a0, H.a1, dir, w, !e.covers.some(v => v.p === p && a > v.a0 && a < v.a1), cfg.accent); }
  for (const x of cfg.shelters ?? []) { const p = near(tf.d(x.d), tf.a(x.a)); if (p) shelter(b, p, tf.a(x.a), 4.2, cfg.accent); }
  if (st.name.startsWith('Alcalá') && tf.s < 0) b.add('paint', K.buffer, 0, 0, 56, {});
  for (const p of plats) lampPosts(e, p);
  for (const p of plats) buildSlab(b, p, { ramp: !ug, pave: ug ? 'gran' : 'pave', tint: cfg.pave ?? [.755, .72, .655] }, e.ground);
  plats.forEach((p, i) => furnish(e, p, i)); const spots = [...crowdSpots(e), ...seated(e, q > 1 ? 11 : q ? 7 : 3)];
  const u: Uniforms = { uNight: { value: 0 }, uTime: { value: 0 } }, atlas = signAtlas(c, cfg.lines, q > 1 ? 2 : q ? 1 : .5), own = [...tr(0)].sort((x, y) => x - y), board = new Board(c, q > 1 ? 1.5 : 1, String(viaNo(own.reduce((m, t, i) => (Math.abs(t) < Math.abs(own[m]) ? i : m), 0), own, tf.s, e.via))), mats = makeMaterials(u, atlas, board.tex, q > 1), group = new THREE.Group(); group.name = st.name;
  const noShadow = new Set(['glass', 'ao', 'sign', 'led', 'ads', 'edge', 'pave', 'gran']); for (const m of b.meshes(k => mats.get(k), k => !ug && !noShadow.has(k))) { if (m.name === 'ao') m.renderOrder = 1; if (m.name === 'glass') m.renderOrder = 3; group.add(m); }
  const crowd = new Crowd(sp, spots, u, r, q, ug); group.add(...crowd.meshes, ...crowd.blobs); if (ug) crowd.meshes.forEach(m => (m.castShadow = false));
  group.userData.clear = cercaniasClear(st.name, c.route, S); group.userData.stats = { tris: b.tris(), people: spots.length };
  return {
    group, shell: e.shell ? [S + e.shell[0], S + e.shell[1]] : null,
    update(dt, o) { u.uTime.value = (u.uTime.value + dt) % 3600; u.uNight.value = o.night; board.set(o.clock, o.eta); crowd.update(dt, o.open, Math.abs(o.trainS - S) > 260, r); },
    dispose() { for (const m of group.children) (m as THREE.Mesh).geometry?.dispose(); crowd.dispose(); mats.dispose(); atlas.dispose(); board.tex.dispose(); group.clear(); },
  };
}
