import { type P3, rgb, rng } from './geo';
import { U } from './signs';
import type { Env } from './furnish';
import { type Word, area, nw, word } from './noroeste';
import { lattice, paving, roundClock, spray } from './sanyago';
import { DARK, GALV, GREY, LEAF, OLIVE, RED, WHITE, sierra, tiles } from './sierra';

/*
 * Los Negrales. One track and one platform on the left. The outlines of the hut, the warehouse and the platform follow the open map and the aerial
 * picture; shapes, colours and signs follow the user's photographs. Frame: C-8b towards Cercedilla (a ahead, d right).
 */
const WORDS: Word[] = [['Los Negrales', '#c3202b', '#ffffff', '700 62px Arial, sans-serif'], ['Salida / Exit', '#23282d', '#ffffff', '700 56px Arial, sans-serif'], ['1', '#c3202b', '#ffffff', '700 80px Arial, sans-serif']];
const SPRAY = ['#e6e3da', '#3d6fb0', '#c9504e', '#5fa39a', '#d9a441', '#6d5aa0', '#8b9299'];
const paint = (g: CanvasRenderingContext2D) => {
  tiles(g, 0, 768, 640, 120, ['LOS NEGRALES'], 11, 2);
  for (let i = 0; i < 2; i++) { const x = i * 1024, y = i ? 768 : 896, W = i ? 1024 : 1000, H = 126; g.fillStyle = i ? '#cfcabd' : '#dedad0'; g.fillRect(x, y, W, H); spray(g, x, y + 4, W, H - 6, 21 + i * 8, SPRAY); }
  g.fillStyle = '#4a4e50'; g.fillRect(1024, 900, 512, 120); for (let k = 0; k < 900; k++) { g.fillStyle = (k % 30 + (k / 30 | 0)) % 2 ? '#1e2122' : '#8f918c'; g.fillRect(1024 + (k % 30) * 17, 900 + (k / 30 | 0) * 4, 12, 3); }
};
export function* losNegrales(e: Env): Generator<void, void> {
  const { b, tf, q } = e, r = rng(41), w = nw(e, WORDS, paint), z = sierra(e, w), { F, G, front, sheet, cutq, edge, box, rbox, span, beam, rail, plant, car, folk, face } = w, { hole, arch, P } = z;
  yield; paving(e, 'tiles');
  const N = edge(-3, -1), cl = (a: number) => Math.max(-113, Math.min(113, a));
  yield* b.sp.rigidly(tf.a(0), function* () {
    // ---- the old hut: gable to the road, its long slope carried over an arched porch at the platform
    const g = Math.min(P, G(-9, -56) + .12), y1 = g + 3.5, A0 = -63, A1 = -48, BK = -15.9, FR = -9.9, PO = -7, m = (FR + BK) / 2, W: [string, typeof WHITE, number] = ['plaster', WHITE, .33], end = front([BK, A0], [PO, A0]), L = end.L, far = front([PO, A1], [BK, A1]), prof = (f: boolean): [number, number][] => { const P0: [number, number][] = [[0, y1], [(m - BK), y1 + 1.35], [L, y1 - 1.05]]; return f ? P0 : P0.map(([u, y]) => [L - u, y] as [number, number]).reverse(); };
    yield;
    const base = (f: typeof end, H: { u: number; w: number; k?: string }[]) => { let u = 0; for (const h of [...H.filter(x => x.k === 'open' || x.k === 'door'), { u: f.L, w: 0 }]) { f.box('plaster', u, h.u - h.w / 2, -1.4, g + 1.05, -.02, .03, rgb(0x6a6d6e), { us: .4, skip: 'f' }); u = h.u + h.w / 2; } }, RS = rgb(0x8a2a24);
    { const H = [hole(1.6, .9, g + 1.15, g + 2.15), hole(4.1, .9, g + 1.15, g + 2.15), hole(L - 1.45, 1.35, g + .02, g + 2.35, 'open')]; end.wall('plaster', -1.4, y1 - 1.05, WHITE, .33, H, { frame: RS, sill: null }); arch(end, H[2], 'plaster', WHITE, .33, null); base(end, H); for (const h of H.slice(0, 2)) z.shut(end, h, RS, false); z.gable(end, prof(true), A1 - A0, { wall: W, y0: y1 - 1.05, over: .55, col: rgb(0x9a5a42), trim: rgb(0x6d4a34), brackets: .9, rear: true }); end.sign(area(0, 768, 640, 120), m - BK, y1 - .35, 2.35, .45, .03, .55); end.box('paint', m - BK - .18, m - BK + .18, y1 + .3, y1 + .75, 0, .25, GREY, { r: .03 }); }
    yield;
    { const H = [hole(1.5, .9, g + 1.15, g + 2.15), hole(5.6, .9, g + 1.15, g + 2.15)]; far.wall('plaster', -1.4, y1 - 1.05, WHITE, .33, H, { frame: RS, sill: null }); base(far, []); for (const h of H) z.shut(far, h, RS, false); const bk = front([BK, A1], [BK, A0]); bk.wall('plaster', -1.4, y1, WHITE, .33, [3, 7.5, 12].map(u => hole(u, .9, g + 1.15, g + 2.15)), { frame: RS, sill: null }); base(bk, []); }
    { const f = front([PO, A0], [PO, A1]), H = [hole(1.5, 1.35, g + .02, g + 2.2, 'open'), hole(4.2, 1.35, g + .02, g + 2.2, 'open'), hole(9.2, 1, g + .04, g + 2.1, 'door', { col: RS }), hole(12.6, .9, g + 1.05, g + 2)]; f.wall('plaster', -1.4, y1 - 1.05, WHITE, .33, H, { frame: RS, sill: null }); for (const h of H.slice(0, 2)) arch(f, h, 'plaster', WHITE, .33, null); base(f, H); z.shut(f, H[3], RS, false);
      const i = front([FR, A0], [FR, A0 + 6.2]); i.wall('plaster', -1, y1, WHITE, .33, [hole(3, 1, g + .04, g + 2.1, 'door', { col: RS })], { frame: RS, sill: null }); front([PO, A0 + 6.2], [FR, A0 + 6.2]).wall('plaster', -1, y1, WHITE, .33); span('conc', [FR, N(-56) + .05], [-1.4, g - .02], [A0 - .9, A1], rgb(0xb0aca2), { us: .4 }); }
    roundClock(w, PO + .75, g + 2.75, -57.4, .3, GREY); beam('paint', [PO, g + 2.75, -57.4], [PO + .5, g + 2.75, -57.4], .05, .05, GREY);
    yield;
    // ---- forecourt and railing between it and the platform
    sheet('wtar', -76, -40, () => -30, () => BK + .1, (d, a) => G(d, a) + .03, rgb(0xa09a8e), .17); cutq(-75.6, -40.4, () => -29.6, () => BK - .1); sheet('wsl', A0 - .9, A1, () => FR, a => N(a) + .1, () => g - .01, rgb(0xb6b0a4), .8); cutq(A0 - .9, A1, () => FR + .2, a => N(a));
    for (let i = 0; i < 5; i++) if (i % (q ? 1 : 2) === 0) { const a = -73 + i * 6.3, d = -21 - (i % 2) * 5; car(d, G(d, a) + .03, a, i % 2 ? .1 : 1.5, i * 3 + 1, 1, i ? 1 : q); }
    rail(Array.from({ length: 7 }, (_, i): P3 => { const a = A0 - .9 + i * 2.6; return [N(cl(a)) + .12, P, a]; }), 1, [.14, .55, 1], 1.6, GALV);
    // ---- totem in perforated red sheet, lattice pole beside it
    { const d = -8.3, a = -67.5, y = G(d, a); rbox('paint', d, y - .2, a, 1.3, .3, 1, GREY, .03); box('corr', d, y + .1, a, .9, 7.6, .36, RED, { us: 1.4, lit: .12 }); for (const s of ['E', 'W'] as const) face('sign', s, d, y + 7.1, a + (s === 'E' ? .19 : -.19), .78, .78, { uv: U.mark, lit: 1 }); }
    yield;
    lattice(w, -21, -84, G(-21, -84) - .2, 11, .5, GALV, .3); box('paint', -21, G(-21, -84) + 10.4, -84, 1.9, .1, .1, GALV);
    // ---- trees and painted wall behind the platform
    const y = (a: number, d: number) => G(d, a); for (let a = -40, i = 0; a < 116; a += F ? 5.2 : 7.5, i++) { const d = N(cl(a)) - 3 - r() * 1.6; plant('tree', d, y(a, d) - .15, a, i % 3 ? LEAF : OLIVE, [1.05 + r() * .3, 1.35 + r() * .5, 1.05 + r() * .3]); if (q && i % 2) plant('bush', d + 1, y(a, d + 1) - .1, a + 2.4, OLIVE, 1 + r() * .5); }
    { const n = 11; for (let i = 0; i < n; i++) { const a = -30 + i * 7.2, a2 = a + 7.2, d = -10.4, f = front([d, a], [d, a2]), y0 = G(d, a + 3.6); f.box('conc', 0, f.L, y0 - .8, y0 + 1.75, -.18, 0, rgb(0xc9c4b8), { us: .3 }); f.sign(area(1024, 768, 1024, 126), f.L / 2, y0 + .08, 7.1, 1.62, .006, .12); } }
    yield;
    // ---- the warehouse across the track: render above, openwork windows, graffiti along the foot
    { const A: [number, number] = [12.4, 71], B: [number, number] = [12, -15.2], f = front(A, B), y0 = G(12, 28) - .6, top = Math.max(5.2, y0 + 6.4), LL = f.L; f.wall('plaster', y0, top, WHITE, .2); f.box('conc', -.1, LL + .1, top, top + .35, -.4, .1, rgb(0xb8b4aa), { us: .3 }); const n = 9, s = LL / n; for (let i = 0; i < n; i++) { f.sign(area(i % 2 ? 1024 : 0, i % 2 ? 768 : 896, i % 2 ? 1024 : 1000, 126), s * (i + .5), y0 + .7, s, 2.3, .012, .12); f.sign(area(1024, 900, 512, 120), s * (i + .5), y0 + 3.35, s * .62, 1.1, .012, .1); f.box('conc', s * i - .18, s * i + .18, y0, top, -.02, .1, rgb(0xd6d1c5), { us: .3 }); }
      const back = 54.4, e1 = front([back, 71], A), e2 = front(B, [back, -15.2]); for (const f2 of [e1, e2]) { f2.wall('plaster', y0, top, WHITE, .2); z.gable(f2, [[0, top], [f2.L / 2, top + 3], [f2.L, top]], f2 === e1 ? LL / 2 + .2 : LL / 2, { wall: ['plaster', WHITE, .2], m: 'corr', col: rgb(0xa9a7a0), k: .5, over: .25 }); } front([back, -15.2], [back, 71]).wall('plaster', y0, top, WHITE, .2); z.solid([-15.2, 71], [12, back]); }
    yield;
    // ---- telephone mast in its compound, car park with vans
    { const d = 15, a = -54, y0 = G(d, a); lattice(w, d, a, y0 - .3, 24, 1.3, WHITE, .5, 1.4); for (const [x, c, h] of [[-.7, 0, 21.4], [.6, .5, 21.4], [.1, -.7, 22.6]] as const) rbox('paint', d + x, y0 + h, a + c, .28, 1.8, .2, WHITE, .03); const f = front([10.2, -45], [10.2, -62]); f.box('conc', 0, f.L, G(10.2, -53) - .5, G(10.2, -53) + 1.8, -.16, 0, rgb(0xc9c4b8), { us: .3 }); for (const u of [4.3, 12.8]) f.sign(area(0, 896, 1000, 126), u, G(10.2, -53) + .05, 8.4, 1.65, .006, .12); for (let u = 0; u <= f.L; u += 3.4) f.box('paint', u - .05, u + .05, G(10.2, -53) + 1.6, G(10.2, -53) + 2.7, -.1, 0, rgb(0x2c6a45)); box('paint', 17.5, y0, -56, 2.2, 2, 1.4, rgb(0xd7d9d6)); }
    sheet('wtar', -90, -66, () => 11, () => 30, (d, a) => G(d, a) + .03, rgb(0x9b978e), .17); cutq(-89.6, -66.4, () => 11.4, () => 29.6); for (let i = 0; i < 7; i++) if (q || i % 3 === 0) { const a = -88 + i * 3.2; car(17, G(17, a) + .03, a, Math.PI / 2, i % 3 ? 4 : 0, i % 2 ? 1.3 : 1, F && i % 3 === 0 ? 2 : 0); }
    yield;
    // ---- platform: name boards, screen, help post, lamps
    for (const a of [-84, -34, 14, 62, 104]) z.board(N(cl(a)) + .3, a, 'S', word(0), 2.3, .43, RED); for (const a of [-44, 40]) z.board(N(cl(a)) + .3, a, 'S', word(1), 1.9, .36, DARK, 1.6);
    z.screen(N(-22) + .35, -22, 1, 0); { const d = N(-20) + .5; rbox('paint', d, P, -20.2, .16, 1.75, .42, RED, .03); box('paint', d + .085, P + 1.15, -20.2, .01, .4, .3, GREY); for (const a of [-17.6, -15.4]) for (const s of [0, 1]) { box('paint', d, P, a + s * .95, .42, .95, .05, DARK); box('paint', d - .1, P + .62, a + .48, .06, .34, .95, DARK); } }
    for (let a = -100; a <= 105; a += 20.5) z.cone(N(cl(a)) + .35, P, a);
    if (q) { folk(-20, G(-20, -44) + .05, -44, 1.2); folk(FR + 1.5, g + .01, -58, 1.2); }
   
  });
}
