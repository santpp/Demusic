import { addPlough } from '../world/mountain';
import { secondMetreTrack } from '../world/cercedilla';
import { crisp } from '../world/crisp';
import { fine } from '../world/texq';
import { codeOf, platOf } from '../world/screens';
import * as THREE from 'three';
import type { PlatformRect, StationCtx, StationModel } from '../types';
import { Builder, Space, rng } from './cercanias/geo';
import { type Uniforms, bake, lazily, makeMaterials, setRes } from './cercanias/tex';
import { Board, signAtlas, U } from './cercanias/signs';
import { cachedTracks, buildSlab, layout, type Plat } from './cercanias/platforms';
import { Tf, cfgFor } from './cercanias/config';
import { C, CANOPY, K, canopy, footbridge, setFine, shelter, signBox, subway } from './cercanias/kit';
import { building } from './cercanias/arch';
import { viaNo, type Env, arrivals, crowdSpots, furnish, lampPosts, seated } from './cercanias/furnish';
import { pioCut, pioRoute, pioVia } from '../world/paseorey';
import { BESPOKE, overBuilding, roadBridge } from './cercanias/bespoke';
import { Crowd } from './cercanias/people';
import { Standing } from '../trains/standing';
import { giSite } from './cercanias/gisite';

/** Areas the station's own buildings occupy, [s0, s1, d0, d1] in route metres: keep generic scenery out of them. */
export function cercaniasClear(name: string, route: string, s: number): [number, number, number, number][] {
  const cfg = cfgFor(name), tf = new Tf(name, route), out: [number, number, number, number][] = [];
  for (const x of [...(cfg.bldgs ?? []), ...(cfg.over ?? [])]) { const a = tf.ra(x.a), d = tf.rd(x.d); out.push([s + a[0] - 1, s + a[1] + 1, d[0] - 1, d[1] + 1]); }
  for (const [n, a, d] of [['Pitis', [-127, -1], [-40, -5]], ['Pitis', [-127, -110], [-54, -20]], ['Pitis', [-78, 6], [-11, 10]], ['Ramón y Cajal', [-42, 134], [-34, -5]], ['Ramón y Cajal', [-34, -20], [6, 12]], ['Ramón y Cajal', [-132, 104], [-150, -53]], ['Ramón y Cajal', [-60, 106], [-210, -150]], ['Méndez Álvaro', [22, 50], [-24, -9]], ['Méndez Álvaro', [37, 72], [-2, 40]], ['Méndez Álvaro', [-92, 40], [16, 56]], ['Méndez Álvaro', [-40, 26], [56, 150]], ['Méndez Álvaro', [156, 178], [20, 90]], ['Méndez Álvaro', [61, 89], [96, 138]], ['Aravaca', [-112, 62], [8.5, 50]], ['Aravaca', [-6, 62], [-31, -9.6]], ['Aravaca', [-335, -108], [16, 40]], ['El Barrial-C.C. Pozuelo', [-94, 70], [8.4, 54]], ['Pinar de Las Rozas', [-104, 64], [18, 49]], ['El Pozo', [-46, 62], [-32, -5]], ['El Pozo', [-50, 43], [3, 17]], ['Las Rozas', [-112, 78], [6, 39]], ['Las Rozas', [-52, 60], [-34, -9]], ['Las Rozas', [57, 124], [-20, -13]], ['Majadahonda', [-116, -78], [1.6, 36]], ['Majadahonda', [-98, 66], [-58, -9]], ['Las Matas', [-7, 59], [-52, -23]], ['Las Matas', [54, 141], [-59, -30]], ['Las Matas', [-49, -21], [3, 28]], ['Las Matas', [24, 52], [3, 12]], ['Torrelodones', [-10, 38], [-28.5, -14.8]], ['Torrelodones', [38, 50], [10, 18]], ['San Yago', [-3, 18], [5, 13]], ['Los Negrales', [-66, -44], [-19, -5]], ['Los Negrales', [-20, 76], [10, 62]], ['Alpedrete', [-78, -12], [2, 24]], ['Alpedrete', [-72, -54], [-22, -6]], ['Collado Mediano', [14, 106], [3, 23]], ['Collado Mediano', [-216, -144], [12, 44]], ['Los Molinos-Guadarrama', [-82, 18], [-42, -4]], ['Los Molinos-Guadarrama', [30, 104], [8, 42]], ['Cercedilla', [-225, 100], [2, 66]], ['Cercedilla', [-60, 50], [66, 104]], ['Zarzalejo', [-56, 38], [11, 29]], ['Zarzalejo', [-31, 16], [29, 43]], ['Zarzalejo', [47, 83], [33, 54]], ['Zarzalejo', [-122, -70], [29, 47]], ['Robledo de Chavela', [-108, -14], [-27, -10]], ['Robledo de Chavela', [-120, 58], [12, 27]], ['Santa María de la Alameda-Peguerinos', [-62, 94], [3.8, 27]], ['Santa María de la Alameda-Peguerinos', [46, 66], [27, 54]], ['Santa María de la Alameda-Peguerinos', [-4, 22], [-25, -13.8]], ['Las Zorreras-Navalquejigo', [-86, -33], [-35, -9]], ['Las Zorreras-Navalquejigo', [-33, 72], [-35, -8.5]], ['Las Zorreras-Navalquejigo', [22, 46], [16.5, 31]], ['El Escorial', [-152, 52], [7, 63]], ['El Escorial', [-166, 120], [-54, -27]], ['El Escorial', [-222, 113], [-27, -7]], ['Galapagar-La Navata', [2, 21], [6, 15]], ['Galapagar-La Navata', [-24, -13], [7, 17.5]], ['Galapagar-La Navata', [-11, 27], [7.5, 21]], ['Mirasierra-Paco de Lucía', [-125, -73], [1.5, 24]], ['Mirasierra-Paco de Lucía', [-125, -83], [-39, -5]], ['Mirasierra-Paco de Lucía', [-83, -18], [-11, 9]], ['Villalba', [-104, -30], [-57, -22]], ['Villalba', [-140, 170], [-25, 23]], ['Villalba', [-94, -50], [21, 36]], ['Pozuelo', [-34, 96], [11, 40]], ['Pozuelo', [-134, -34], [11, 40]], ['Pozuelo', [-4, 41], [-9.6, -2]], ['Príncipe Pío', [-196, 119], [25, 91]], ['Atocha', [-132, 145], [-68, 18]], ['Chamartín-Clara Campoamor', [-434, 270], [-130, 125]], ['Delicias', [-141, -66], [-15, 12]], ['Delicias', [-168, -140], [-15, 13]], ['Asamblea de Madrid-Entrevías', [-34, 30], [-21, 22]], ['Asamblea de Madrid-Entrevías', [-97, -34], [-25, 19]], ['Asamblea de Madrid-Entrevías', [-83, 97], [37, 49]], ['Asamblea de Madrid-Entrevías', [37, 112], [-188, -122]], ['Alcalá de Henares', [-80, 31], [-23.6, -6]], ['Alcalá de Henares', [-116, -76], [-19, -8]], ['Alcalá de Henares', [-116, -8], [40, 108]], ['Torrejón de Ardoz', [-104, 46], [24.5, 41]], ['Torrejón de Ardoz', [-64, -12], [-42, -5]], ['Coslada', [-39, 10], [-26, 18]], ['Coslada', [-34, 90], [16, 25]], ['Coslada', [-30, 73], [-36.5, -20]], ['Vicálvaro', [-47, 44], [19.5, 49.5]], ['Vicálvaro', [44, 66], [20, 36]], ['Vicálvaro', [-24, -8], [-16, -10]], ['Santa Eugenia', [-97, -60], [-41, -9]], ['Santa Eugenia', [-64, -22], [-18, -10]], ['San Fernando de Henares', [-97, -9], [-23.8, -11]], ['La Garena', [-71, 9], [11.8, 36]], ['La Garena', [-40, -3], [-34, -20]], ['La Garena', [-46, -16], [29, 38.5]], ['La Garena', [-37, -25], [-33, -20]], ['La Garena', [-38, -22], [38, 58]], ['Soto del Henares', [43, 105], [-32.6, -10.8]], ['Soto del Henares', [65, 81], [5.8, 14.5]]] as [string, [number, number], [number, number]][]) if (n === name) { const A = tf.ra(a), D = tf.rd(d); out.push([s + A[0], s + A[1], D[0], D[1]]); }
  if (name === 'Príncipe Pío') out.push(...pioRoute(route, s));
  return out;
}
/** Notices for curved platforms: a plate for the paving above, a board below. */
function gapTexture() {
  const c = document.createElement('canvas'), W = c.width = 1024, H = c.height = 512, g = c.getContext('2d')!, F = 192; g.textBaseline = 'middle';
  const man = (x: number, y: number, k: number, ink: string) => { g.fillStyle = ink; g.fillRect(x - 52 * k, y + 26 * k, 40 * k, 34 * k); g.fillRect(x + 22 * k, y + 26 * k, 40 * k, 34 * k); g.beginPath(); g.moveTo(x - 30 * k, y - 48 * k); g.lineTo(x - 4 * k, y - 48 * k); g.lineTo(x + 4 * k, y - 4 * k); g.lineTo(x + 34 * k, y + 8 * k); g.lineTo(x + 32 * k, y + 20 * k); g.lineTo(x - 26 * k, y + 14 * k); g.closePath(); g.fill(); };
  g.fillStyle = '#f7c200'; g.fillRect(0, 0, W, F); g.strokeStyle = '#16181a'; g.lineWidth = 8; g.strokeRect(10, 10, W - 20, F - 20); man(94, 92, 1.05, '#16181a'); man(W - 100, 92, 1.05, '#16181a'); g.textAlign = 'center'; g.fillStyle = '#16181a'; g.font = '800 66px Arial, sans-serif'; g.fillText('ESTACIÓN EN CURVA', W / 2, 74, 640); g.font = '700 38px Arial, sans-serif'; g.fillText('Cuidado con el hueco entre coche y andén', W / 2, 138, 650);
  g.fillStyle = '#23282d'; g.fillRect(0, F, W, H - F); g.fillStyle = '#ffc800'; g.beginPath(); g.moveTo(150, F + 34); g.lineTo(276, F + 262); g.lineTo(24, F + 262); g.closePath(); g.fill(); g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = '#111'; g.stroke(); man(148, F + 196, .92, '#111'); g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = '800 58px Arial, sans-serif'; g.fillText('Atención, estación en curva', 306, F + 72, 690); g.font = '500 40px Arial, sans-serif'; ['Al salir, tengan cuidado para no', 'introducir el pie entre coche y andén.'].forEach((t, i) => g.fillText(t, 306, F + 144 + i * 50, 690)); g.fillStyle = '#c9ced2'; g.font = 'italic 32px Arial, sans-serif'; g.fillText('Curved platform. Mind the gap when leaving the train.', 306, F + 262, 690);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/** Solid base below a station building whose floor is level with the platforms, with steps on the street side. */
function plinth(e: Env, a: [number, number], d: [number, number], h: number, doorSide: number) {
  const { b } = e, m = (a[0] + a[1]) / 2, D = (d[0] + d[1]) / 2; let lo = 0; for (const x of [a[0], m, a[1]]) for (const y of [d[0], D, d[1]]) lo = Math.min(lo, e.ground(y, x)); lo -= .7; b.rbox('stone', D, lo, m, d[1] - d[0] + .1, h - lo + .012, a[1] - a[0] + .1, { col: C.grey, r: .02 });
  const w = doorSide > 0 ? d[1] : d[0]; let g = 9; for (const x of [a[0] + 1, m, a[1] - 1]) g = Math.min(g, e.ground(w + doorSide * 1.6, x)); const n = Math.min(12, Math.ceil((h - g) / .17)), W = Math.min(9, a[1] - a[0] - 1); if (g > h - .06) return;
  for (let i = 0; i < n; i++) b.rbox('stone', w + doorSide * (.9 + i * .16), lo, m, 1.8 + i * .32, h - (i + 1) * (h - g) / (n + 1) - lo, W + i * .3, { col: C.grey, r: .015 });
}
/** Street side of the station building: the lit sign over the door and a totem on the pavement. */
function entrance(e: Env, a: [number, number], d: [number, number], h: number) {
  const right = d[0] + d[1] > 0, f = right ? 1 : -1, wall = right ? d[1] : d[0], m = (a[0] + a[1]) / 2, g = e.ground(wall + f, m), w = Math.min(5.6, (a[1] - a[0]) * .6), b = e.b; if (h - g < 4.2) return;
  signBox(b, wall + f * .28, Math.min(h - .3, g + 3.5), m, w, w * .265, right ? 'R' : 'L', U.facade, { lit: .9 });
  const D = wall + f * 4.6, A = m + w / 2 + 2.2, y = e.ground(D, A); b.box('paint', D, y - .3, A, .5, .5, 1.3, { col: C.dark }); b.box('paint', D, y + .2, A, .3, 3.9, 1.06, { col: [.9, .032, .05], lit: .25 }); for (const s of ['L', 'R'] as const) b.panel('sign', D + (s === 'R' ? .156 : -.156), y + 3.5, A, .98, .98, s, { uv: U.mark, lit: 1 }), b.panel('sign', D + (s === 'R' ? .156 : -.156), y + 1.5, A, .84, 1.29, s, { uv: U.zone, lit: .8 });
}
/** A station, built in small steps so that the picture never waits for it. */
export function* stationSteps(c: StationCtx): Generator<void, StationModel> {
  const q = c.quality === 'high' ? 2 : c.quality === 'medium' ? 1 : 0, st = c.station, cfg = cfgFor(st.name), tf = new Tf(st.name, c.route), S = st.s, r = rng(st.name.length * 977 + c.index * 31), h = cfg.h ?? .68; setRes(fine(2, 1, 1));
  yield;
  const sp = new Space(c), b = new Builder(sp, q), tr = cachedTracks(c), ug = !!cfg.bespoke && ['atocha', 'recoletos', 'nm', 'asamblea', 'piramides'].includes(cfg.bespoke);
  yield;
  const rects = st.plats.map(p => [p[0] - S, p[1] - S, p[2], p[3]] as PlatformRect), add = (a: [number, number], d: [number, number]) => { const m = (d[0] + d[1]) / 2; if (Math.abs(m) < 64 && !rects.some(p => Math.min(p[1], a[1]) - Math.max(p[0], a[0]) > 20 && m > p[2] - 1.2 && m < p[3] + 1.2)) rects.push([a[0], a[1], d[0], d[1]]); };
  if (cfg.reach) { const d = tf.d(cfg.reach.d), p = rects.find(p => d > p[2] && d < p[3]); if (p) [p[0], p[1]] = tf.ra(cfg.reach.a); }
  yield;
  for (const x of cfg.extra ?? []) add(tf.ra([x[0], x[1]]), tf.rd([x[2], x[3]]));
  yield;
  if (cfg.infer) { const T = tr(0), [lo, hi] = tf.rd(cfg.infer), m = st.plats[0]; for (let i = 0; i + 1 < T.length; i++) { const g = T[i + 1] - T[i]; if (g > 9 && g < 17 && T[i] > lo - 1 && T[i + 1] < hi + 1) add([m[0] - S, m[1] - S], [T[i] + 1.65, T[i + 1] - 1.65]); } }
  yield;
  const plats = layout(rects, tr, h, a => sp.bend(a)), e: Env = { b, c, cfg, tf, plats, tr, q, r, ug, ground: (d, a) => { const g = c.groundAt(S + a, d); return Number.isFinite(g) ? Math.max(-7, g) : -.9; }, yard: [], covers: [], clear: [], solid: [], floors: [], shell: null, via: Number(platOf(codeOf(c.route, c.index), c.line.replace('-', ''), codeOf(c.route, c.index + 1))) || 0, benches: [], wall: [] };
  yield;
  b.indoor = ug; const near = (d: number, a: number, tol = 2.6): Plat | undefined => { let best: Plat | undefined, bd = tol; for (const p of plats) { if (a < p.a0 - 2 || a > p.a1 + 2) continue; const x = Math.max(p.L(a) - d, d - p.R(a), 0); if (x < bd) { bd = x; best = p; } } return best; };
  // structure first, so that its lamps light everything built later
  yield;
  if (!ug) b.ambient = .16; if (cfg.bespoke) { const g = BESPOKE[cfg.bespoke](e); if (g) yield* g; } if (!ug) b.ambient = .16;
  yield;
  for (const x of cfg.canopies ?? []) { const [a0, a1] = tf.ra(x.a), p = near(tf.d(x.d), (a0 + a1) / 2); if (!p) continue; const s = CANOPY[x.s], up = (v: [number, number, number][]) => v.map(k => [k[0], k[1] + (x.lift ?? 0), k[2] + (x.lift ?? 0)] as [number, number, number]), z = x.lift ? { ...s, prof: up(s.prof), side: s.side && up(s.side) } : s; canopy(b, p, a0, a1, z, q); const lo = Math.min(...(p.island || !z.side ? z.prof : z.side).map(k => k[2])); e.covers.push({ p, a0: Math.max(a0, p.a0 + 1), a1: Math.min(a1, p.a1 - 1), y: lo + h - .68 }); }
  yield;
  for (const x of cfg.over ?? []) { overBuilding(e, x); b.ambient = .16; }
  yield;
  setFine(b, true);
  yield;
  for (const x of cfg.bldgs ?? []) { // straight buildings, turned to the track beside them; those on a platform have their floor level with it
    const a = tf.ra(x.a), d = tf.rd(x.d), m = (a[0] + a[1]) / 2, right = d[0] + d[1] > 0, side = right ? d[0] : d[1], on = plats.filter(p => Math.min(p.a1, a[1]) - Math.max(p.a0, a[0]) > 4 && Math.min(Math.abs(p.L(m) - side), Math.abs(p.R(m) - side)) < 5);
    sp.rigid(m, () => { building(b, { ...x, a, d, ...(on.length ? { y0: h, h: x.h + .3 } : {}) }); if (on.length) plinth(e, a, d, h, right ? 1 : -1); if (x.sign) entrance(e, a, d, x.h); });
    e.solid.push({ a0: a[0], a1: a[1], d0: d[0], d1: d[1], at: m }); if (x.sign) for (const p of on) e.wall.push({ p, a: m, w: 6.4 });
  }
  yield;
  for (const x of cfg.road ?? []) roadBridge(e, tf.a(x.a), x.w);
  yield;
  for (const x of cfg.bridge ?? []) {
    const a = tf.a(x.a), T = tr(a), L = x.bare ? [] : plats.filter(p => a > p.a0 + 4 && a < p.a1 - 4 && p.w > 2).map(p => { const f = p.f, inn = p.island || p.w > 3.7; return { p, h: p.h, d: p.island ? p.mid(a) : inn ? p.line(a) + f * .62 : p.line(a) - f * 1.6 }; }); if (!L.length && !x.bare) continue;
    const away = (a > 0 ? 1 : -1) as 1 | -1, k = footbridge(b, a, L, tf.rd(x.ext), x.style, x.col, T, x.lifts, x.out ? away : undefined); for (const l of L) l.p.busy.push({ a0: k.a0, a1: k.a1, d0: l.d - 1.1, d1: l.d + 1.1 });
  }
  yield;
  for (const x of cfg.sub ?? []) for (const p of plats) { const len = 5.2, a = tf.a(x.a); if (p.w < 3.6 || a - len / 2 < p.a0 + 2 || a + len / 2 > p.a1 - 2 || Math.abs(p.mid(a)) > 30) continue; const w = 1.7, dir = (x.dir * tf.s) as 1 | -1, d = p.island ? p.mid(a) : p.f < 0 ? Math.min(p.R(a) - .3 - w / 2, p.L(a) + 6) : Math.max(p.L(a) + .3 + w / 2, p.R(a) - 6), H = { a0: a - len / 2, a1: a + len / 2, d0: d - w / 2, d1: d + w / 2 }; if (p.busy.some(o => o.a1 > H.a0 - .2 && o.a0 < H.a1 + .2 && o.d1 > H.d0 && o.d0 < H.d1)) { const s = 3.4; H.a0 += s; H.a1 += s; } p.holes.push(H); subway(b, p, d, H.a0, H.a1, dir, w, !e.covers.some(v => v.p === p && a > v.a0 && a < v.a1), cfg.accent); }
  yield;
  for (const x of cfg.shelters ?? []) { const p = near(tf.d(x.d), tf.a(x.a)); if (p) shelter(b, p, tf.a(x.a), 4.2, cfg.accent); }
  yield;
  if (st.name.startsWith('Alcalá') && tf.s < 0) b.add('paint', K.buffer, 0, 0, 56, {});
  yield;
  for (const p of plats) lampPosts(e, p);
  yield;
  if (!ug) for (const p of plats) e.floors.push({ a0: p.a0 + .1, a1: p.a1 - .1, lo: a => p.L(a) + (p.snapL ? .3 : -.05), hi: a => p.R(a) - (p.snapR ? .3 : -.05) });
  yield;
  for (const p of plats) { buildSlab(b, p, { ramp: !ug, pave: ug ? 'gran' : 'pave', tint: cfg.pave ?? [.755, .72, .655] }, e.ground); yield; }
  yield;
  for (let i = 0; i < plats.length; i++) { furnish(e, plats[i], i); yield; }
  const spots = [...crowdSpots(e), ...seated(e, q > 1 ? 11 : q ? 7 : 3), ...arrivals(e, Math.round((q > 1 ? 26 : q ? 16 : 7) * (.3 + (c.rush ?? .6))))];
  yield;
  const u: Uniforms = { uNight: { value: 0 }, uTime: { value: 0 } }, atlas = lazily(() => signAtlas(c, cfg.lines, 2)), own = [...tr(0)].sort((x, y) => x - y), board = new Board(c, 1.5, String(e.num ? pioVia(-tf.s * tf.d(0)) : viaNo(own.reduce((m, t, i) => (Math.abs(t) < Math.abs(own[m]) ? i : m), 0), own, tf.s, e.via))), mats = lazily(() => makeMaterials(u, atlas, board.tex, q > 1)), gapTex = b.parts.has('gap') ? gapTexture() : null, gapMat = gapTex && bake(new THREE.MeshStandardMaterial({ map: gapTex, vertexColors: true, roughness: .5 }), u), group = new THREE.Group(); group.name = st.name;
  yield;
  if (st.name === 'Méndez Álvaro') { const L = cfg.lines.map(l => l.replace('-', '')); board['all'] = board['all'].filter(d => L.includes(d.line)); board['last'] = ''; } // the C-5 stops at its own platforms below
  yield;
  const noShadow = new Set(['glass', 'ao', 'sign', 'led', 'ads', 'edge', 'pave', 'gran', 'gap', 'vfl', 'vsg']); yield; const own2 = lazily(() => e.own?.(u)) ?? {}; yield; for (const m of yield* b.meshes(k => (k === 'gap' ? gapMat : own2[k] ?? mats.get(k)), k => !ug && !noShadow.has(k))) { if (m.name === 'ao') m.renderOrder = 1; if (m.name === 'glass') m.renderOrder = 3; if (/^(sign|led|vsg)$|sign|word|screen|tv/.test(m.name)) crisp(m); group.add(m); }
  yield;
  let disposePlough: (() => void) | undefined;
  if (st.name === 'Cercedilla') {
    const f = c.frame(S + tf.a(0));
    const point = (a: number) => f.p.clone().addScaledVector(f.t, tf.s * a).addScaledVector(f.r, tf.d(secondMetreTrack(a)));
    const direction = point(-46).sub(point(-44));
    disposePlough = addPlough(group, point(-45), Math.atan2(-direction.x, -direction.z));
  }
  const yard = e.yard.length ? new Standing(e.yard, sp, c.quality, u.uNight) : null; if (yard) group.add(yard.group);
  yield;
  const roofed = ug && b.inside ? (a: number) => b.inside!(a, 2) : ug, crowd = new Crowd(sp, spots, u, r, q, roofed), folk = e.folk?.length ? new Crowd(sp, e.folk, u, r, Math.min(q, 1), roofed) : null; for (const w of [crowd, folk]) if (w) { group.add(...w.meshes, ...w.blobs); if (ug) w.meshes.forEach(m => (m.castShadow = false)); }
  yield;
  if (!ug) group.userData.floors = e.floors.map(f => { const o = [0, 0, 0, 0, 0], P: [number, number][] = [], n = Math.max(1, Math.ceil((f.a1 - f.a0) / 2)); for (const [g, dir] of [[f.lo, 1], [f.hi, -1]] as const) for (let i = 0; i <= n; i++) { const a = dir > 0 ? f.a0 + (f.a1 - f.a0) * i / n : f.a1 - (f.a1 - f.a0) * i / n; sp.at(g(a), 0, a, o); P.push([o[0], o[2]]); } return P; });
  yield;
  if (st.name === 'Príncipe Pío') group.userData.floors.push(pioCut(c.route));
  yield;
  group.userData.gi = giSite(e, sp, !['recoletos', 'nm'].includes(cfg.bespoke ?? ''));
  yield;
  group.userData.clear = cercaniasClear(st.name, c.route, S); group.userData.stats = { tris: b.tris(), people: spots.length + (e.folk?.length ?? 0) };
  yield;
  return {
    group, shell: e.shell ? [S + e.shell[0], S + e.shell[1]] : null,
    update(dt, o) { u.uTime.value = (u.uTime.value + dt) % 3600; u.uNight.value = o.night; yard?.update(); const away = Math.abs(o.trainS - S) > 260; if (Math.abs(o.trainS - S) < 800) board.set(o.clock, o.eta); const doors = o.doors?.map(s => s - S) ?? []; crowd.update(dt, o.open, away, r, doors); folk?.update(dt, o.open, away, r, []); },
    dispose() { disposePlough?.(); yard?.dispose(); for (const m of group.children) (m as THREE.Mesh).geometry?.dispose(); crowd.dispose(); folk?.dispose(); mats.dispose(); atlas.dispose(); board.tex.dispose(); gapTex?.dispose(); gapMat?.dispose(); for (const m of Object.values(own2)) m.dispose(); group.clear(); },
  };
}

export function buildCercaniasStation(c: StationCtx): StationModel { const g = stationSteps(c); let s = g.next(); while (!s.done) s = g.next(); return s.value; }
