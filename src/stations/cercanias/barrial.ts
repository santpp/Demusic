import { type P3, type RGB, type UV, rgb, rng } from './geo';
import { K, lift, setFine, stairs } from './kit';
import type { Env } from './furnish';
import { coneT, lampT, rodT, west, westMats } from './west';
import { adifLogo, emblem, pill } from '../../world/screens';
import { alsasua, alsasuaMid, barrialYard } from '../../world/pozuelo';

/*
 * El Barrial-Centro Comercial Pozuelo, after street photographs of 2022 and 2025 and the open map. The line lies in a cutting; the hall
 * stands at street level south of it, two blocks of split-face concrete either side of a glazed front under a wide red ribbed roof that
 * leans out over the door. Covered car parks to both sides. Reference frame: C-7 towards Madrid (a ahead, d to the right is south).
 * No photograph shows the platforms, the footbridge or the back of the hall: those are estimates on the mapped outlines.
 */
const A2 = 2048, B2 = 1024, r2 = (x: number, y: number, w: number, h: number): UV => [(x + 1) / A2, (y + 1) / B2, (x + w - 1) / A2, (y + h - 1) / B2];
const V = { name: r2(0, 0, 1500, 132), pills: r2(1510, 0, 200, 90), cafe: r2(0, 140, 420, 120), park: r2(770, 140, 200, 260), post: r2(980, 140, 300, 400), post2: r2(1290, 140, 300, 400), pap: r2(1600, 140, 200, 120), news: r2(1600, 270, 120, 170), exit: r2(0, 270, 420, 80) };
function atlas(g: CanvasRenderingContext2D) {
  const RED = '#d5202c', disc = (x: number, y: number, r: number) => { g.fillStyle = RED; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(x - r * .4, y - r * .6, r * .8, r * .95, r * .16); g.fill(); g.fillStyle = RED; g.fillRect(x - r * .28, y - r * .42, r * .56, r * .3); g.strokeStyle = '#ffffff'; g.lineWidth = r * .1; g.beginPath(); g.moveTo(x - r * .2, y + r * .4); g.lineTo(x - r * .4, y + r * .66); g.moveTo(x + r * .2, y + r * .4); g.lineTo(x + r * .4, y + r * .66); g.stroke(); };
  g.fillStyle = '#c9c9c4'; g.fillRect(0, 0, A2, B2); g.textBaseline = 'middle';
  { const q = g.createLinearGradient(0, 0, 0, 132); q.addColorStop(0, '#e6e8ea'); q.addColorStop(1, '#cfd3d6'); g.fillStyle = q; g.fillRect(0, 0, 1500, 132); } g.fillStyle = '#2a2f36'; g.font = '600 82px "Arial Narrow", Arial, sans-serif'; g.textAlign = 'left'; g.fillText('El Barrial-Centro Comercial Pozuelo', 26, 70, 1250); disc(1340, 66, 42); emblem(g, 1436, 66, 42, RED, '#ffffff');
  g.fillStyle = '#3a4a46'; g.fillRect(1510, 0, 200, 90); pill(g, 'C7', 1522, 24, 42); pill(g, 'C10', 1612, 24, 42);
  g.fillStyle = '#a8653a'; g.fillRect(0, 140, 420, 120); const r = rng(3); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${r() < .5 ? '70,34,14' : '220,150,96'},.16)`; g.fillRect(0, 140 + r() * 120, 420, 1 + r() * 4); } g.fillStyle = '#fff'; g.font = '700 62px Arial, sans-serif'; g.fillText('Cafeter\u00eda', 124, 204, 280); g.fillRect(30, 182, 54, 34); g.fillRect(24, 224, 68, 7); g.lineWidth = 7; g.strokeStyle = '#fff'; g.beginPath(); g.arc(86, 197, 12, -1.5, 1.6); g.stroke();
  g.textAlign = 'center';
  g.fillStyle = '#2459a8'; g.fillRect(770, 140, 200, 260); g.fillStyle = '#fff'; g.font = '700 170px Arial, sans-serif'; g.fillText('P', 870, 244); g.font = '700 30px Arial, sans-serif'; g.fillText('RENFE', 870, 366);
  { const q = g.createLinearGradient(0, 140, 0, 540); q.addColorStop(0, '#232a5a'); q.addColorStop(1, '#4a3a86'); g.fillStyle = q; g.fillRect(980, 140, 300, 400); g.fillStyle = '#e8c23a'; g.beginPath(); g.arc(1130, 330, 60, 0, 7); g.fill(); g.fillStyle = '#e8ecf4'; g.font = '700 38px Arial, sans-serif'; g.fillText('Aparca', 1130, 196); g.fillText('y viaja', 1130, 240); g.fillStyle = '#6fc0b0'; g.fillRect(1010, 440, 240, 60); }
  g.fillStyle = '#e8e4da'; g.fillRect(1290, 140, 300, 400); g.fillStyle = '#b8202c'; g.fillRect(1290, 140, 300, 60); g.fillStyle = '#555'; for (let y = 222; y < 520; y += 14) g.fillRect(1310, y, 100 + r() * 150, 5); g.fillStyle = '#f0efe8'; g.fillRect(1600, 140, 200, 120); g.fillStyle = '#d8a02c'; g.fillRect(1720, 148, 72, 60); g.fillStyle = '#777'; for (let y = 152; y < 250; y += 12) g.fillRect(1610, y, 40 + r() * 60, 4);
  g.fillStyle = '#1f56a8'; g.fillRect(1600, 270, 120, 170); g.fillStyle = '#fff'; g.font = '700 80px Arial, sans-serif'; g.fillText('20', 1660, 350); g.fillStyle = '#c8202c'; g.fillRect(0, 270, 420, 80);
}
/** The owner's mark as it is stuck on the glass. */
const decal = (g: CanvasRenderingContext2D) => { g.clearRect(0, 0, 512, 400); const C = '#8fe0b2', h = 150; g.save(); g.beginPath(); g.rect(256 - 95, 0, 190, 172); g.clip(); adifLogo(g, 256 - h * .62, 14, h, C); g.restore(); g.fillStyle = C; g.textAlign = 'center'; g.font = '700 118px "Trebuchet MS", Arial, sans-serif'; g.fillText('adif', 256, 268); g.fillStyle = '#dbe6e0'; g.font = '700 23px Arial, sans-serif'; g.fillText('ADMINISTRADOR DE', 256, 316); g.fillText('INFRAESTRUCTURAS FERROVIARIAS', 256, 346, 440); };
const RED: RGB = [1, .6, .33], RIM = rgb(0xb0382a), WINE = rgb(0x7e1b2c), BLOCK = rgb(0xfff6ea), PALE = rgb(0xd9d2c4), DARK = rgb(0x2a2d30), WHITE = rgb(0xe6e7e4), GREY = rgb(0x9aa1a4), GLASS = rgb(0x33424a), BEIGE = rgb(0xe4dccb), TAR = rgb(0xa09c92), PAVE = rgb(0xdccfb8), LEAF = rgb(0x74914a), OLIVE = rgb(0x8c9150), H = .68;

export function* barrial(e: Env): Generator<void, void> {
  const { b, tf, q } = e, F = q > 1, r = rng(5); e.own = westMats(F, atlas, decal); setFine(b, true);
  yield;
  const w = west(e), { quad, beam, pipe, box, rbox, span, sw, add, face, wall, land, G, cut, car, plant, rail, sign, folk, DIR } = w, yard = barrialYard, Y = 3.42;
  yield;
  for (const p of e.plats) p.openL = p.openR = false; const ease = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
  /** Railings behind the platforms, and the wall that holds up the car parks. */
  yield;
  const fence = (d: number, x0: number, x1: number, y: (a: number) => number) => { for (const [k, R] of [[.12, .018], [.55, .018], [1.06, .028]] as const) { const n = Math.max(1, Math.ceil((x1 - x0) / 18)); for (let i = 0; i < n; i++) { const A = x0 + (x1 - x0) * i / n, B = x0 + (x1 - x0) * (i + 1) / n; b.pipe('paint', [w.T([d, y(A) + k, A]), w.T([d, y(B) + k, B])], R, { col: GREY, seg: 6, bend: true }); } } for (let a = x0; a <= x1 + .01; a += (x1 - x0) / Math.round((x1 - x0) / 2.4)) pipe([[d, y(a), a], [d, y(a) + 1.06, a]], .026, GREY, 6); if (q) for (let a = x0 + .15; a < x1; a += F ? .16 : .32) box('paint', d, y(a) + .13, a, .014, .9, .014, GREY, { skip: 'ud' }); };
  yield;
  fence(-11.6, -122, -98, () => H); fence(-11.6, 46, 116, () => H); fence(7.2, 62, 122, () => H); fence(7.2, -122, -95, () => H);
  // platform canopies on the mapped outlines: plain flat sheets on single posts
  yield;
  for (const [x0, x1, d0, d1, c] of [[-10, 36, 2.45, 6.4, 5.7], [-36, 35, -9.45, -5.78, -8.35]] as const) { const p = e.plats.find(v => Math.abs(v.mid(tf.a(0)) - tf.d((d0 + d1) / 2)) < 2.6); if (!p) continue; const y = 4.6, f = d0 > 0 ? 1 : -1;
    sw('corr', () => [[d0, y + .22], [d1, y + .22]], x0, x1, { col: rgb(0xb4b9b8), vs: 1 }); sw('panel', () => [[d1, y], [d0, y]], x0, x1, { col: WHITE, vs: .417 }); sw('paint', () => [[d1, y + .28], [d1, y - .08]], x0, x1, { col: RIM }); sw('paint', () => [[d0, y - .08], [d0, y + .28]], x0, x1, { col: RIM }); for (const a of [x0, x1]) beam('paint', [d0, y + .1, a], [d1, y + .1, a], .06, .36, RIM);
    for (let a = x0 + 4; a < x1; a += 7.5) { add('paint', rodT, c, H, a, { sc: [.11, y - H, .11], col: rgb(0xc6cbcc) }); add('paint', rodT, c, H, a, { sc: [.2, .03, .2], col: DARK }); beam('paint', [d0 + .3, y - .12, a], [d1 - .3, y - .12, a], .14, .2, rgb(0xc6cbcc)); box('paint', c - f * 1.9, y - .1, a + 3.7, .16, .07, 1.5, [1, 1, .97], { lit: 2.6 }); const A = tf.a(a), X = tf.d(c); p.busy.push({ a0: A - .4, a1: A + .4, d0: X - .3, d1: X + .3 }); } const A = tf.ra([x0, x1]); e.covers.push({ p, a0: A[0] + .5, a1: A[1] - .5, y: 4.35 }); }

  yield;
  yield* b.sp.rigidly(tf.a(0), function* () {
    const rt = (a: number) => Math.max(H + .1, yard(a)), gy = (d: number, a: number) => { const g = d > 26 ? G(56.5, a) + .03 : 0; return d > 26 ? yard(a) + (g - yard(a)) * ease((d - 26) / 30) : yard(a); };
    yield;
    for (const [x0, x1] of [[-95, -38.3], [-14.4, 62]] as const) for (let a = x0; a < x1 - .1; a += (x1 - x0) / 10) { const z = a + (x1 - x0) / 10; wall('wbk', [7.46, z], [7.46, a], -.5, [rt(z) + .22, rt(a) + .22], BLOCK, .625); quad('conc', [7.42, rt(a) + .22, a], [8.05, rt(a) + .22, a], [8.05, rt(z) + .22, z], [7.42, rt(z) + .22, z], { col: PALE }); if (q) rail([[7.7, rt(a) + .22, a], [7.7, rt(z) + .22, z]], 1, [.5, 1], 2.8, GREY); }
    yield;
    wall('wbk', [7.46, -95], [12, -95], -.5, yard(-95) + .2, BLOCK, .625); wall('wbk', [9.1, -38.3], [7.46, -38.3], -.5, yard(-38) + .22, BLOCK, .625); wall('wbk', [7.46, -14.4], [9.1, -14.4], -.5, yard(-14) + .22, BLOCK, .625);

    // north: Calle Alsasua along the top of a retaining wall behind the platform, falling to the east
    yield;
    const nw = -12.25, al = alsasua, cl = (d: number) => Math.max(-21.6, Math.min(nw - .3, d)); cut([-96.6, 99.4], [-21.2, -11.9]);
    yield;
    for (let a = -97; a < 99.5; a += 7) { const z = a + 7, y = (d: number, k: number) => al(k) + (G(-21.6, k) + .03 - al(k)) * ease((nw - d) / 9), strip = (m: string, f: (k: number) => number, g: (k: number) => number, col: RGB, k: number, o = 0) => { if (g(a) - f(a) < .05 && g(z) - f(z) < .05) return; quad(m, [f(a), y(f(a), a) + o, a], [g(a), y(g(a), a) + o, a], [g(z), y(g(z), z) + o, z], [f(z), y(f(z), z) + o, z], { col, uv: [f(a) * k, -z * k, g(a) * k, -a * k] }); };
      strip('wtar', k => cl(alsasuaMid(k) - 4), k => cl(alsasuaMid(k) + 4), rgb(0x55555a), .17); strip('wsl', () => -21.6, k => cl(alsasuaMid(k) - 4), PAVE, .8, .06); strip('wgr', k => cl(alsasuaMid(k) + 4), () => nw - .3, [1, 1, 1], .25, .02); if (a < 40) { const m = (k: number) => alsasuaMid(k); quad('wmk', [m(a) - .05, y(m(a), a) + .02, a], [m(a) + .05, y(m(a), a) + .02, a], [m(a + 2) + .05, y(m(a + 2), a + 2) + .02, a + 2], [m(a + 2) - .05, y(m(a + 2), a + 2) + .02, a + 2], { col: WHITE }); }
      const t0 = al(a) + .16, t1 = al(z) + .16; wall('conc', [nw + .02, a], [nw + .02, z], -1.2, [t0, t1], PALE, .3); quad('conc', [nw - .32, t0, a], [nw + .05, t0, a], [nw + .05, t1, z], [nw - .32, t1, z], { col: PALE }); if (q && a < 68) rail([[nw - .14, t0, a], [nw - .14, t1, z]], 1, [.35, .68, 1], 2.3, GREY); quad('conc', [-12.3, H - .02, a], [-11.7, H - .02, a], [-11.7, H - .02, z], [-12.3, H - .02, z], { col: PALE }); }
    yield;
    wall('conc', [-21, -97], [nw, -97], -1, [al(-97), al(-97) + .16], PALE, .3);
    // ---- hall: rear part between the car parks, floor at street level
    yield;
    const A0 = -37.6, A1 = -15.1, D0 = 9.1, D1 = 44.4, DG = 39.4, B0 = -32.1, B1 = -20.7, top = Y + 4.6, U = (d: number) => Y + 6.05 + (d - DG) * .1;
    yield;
    wall('wbk', [D1, A0], [D1, B0], Y - .5, top, BLOCK, .625); wall('wbk', [D1, B0], [DG - .4, B0], Y - .5, top, BLOCK, .625); wall('wbk', [D0, A0], [D1, A0], Y - .8, top, BLOCK, .625);
    yield;
    wall('paint', [D1, B1], [D1, A1], Y - .5, top, rgb(0xf2ecdf), .5); wall('paint', [DG - .4, B1], [D1, B1], Y - .5, top, rgb(0xf2ecdf), .5); wall('paint', [D1, A1], [D0, A1], Y - .8, top, rgb(0xf2ecdf), .5); wall('wbk', [D0, A1], [D0, A0], -.6, top, BLOCK, .625);
    yield;
    for (const [x0, x1] of [[A0, B0], [B1, A1]] as const) { quad('conc', [DG - .5, top, x0], [D1, top, x0], [D1, top, x1], [DG - .5, top, x1], { col: PALE }); if (F) for (const d of [D1 + .004]) span('paint', [d - .02, d + .006], [Y + 1.42, Y + 1.46], [x0, x1], rgb(0x9f978a)); }
    // recessed grooves two courses apart on the west block, vents, the station sign
    yield;
    if (q) { for (const y of [1.0, 1.42]) span('paint', [D1 - .01, D1 + .012], [Y + y, Y + y + .035], [A0, B0], rgb(0x857d72)); for (const [y, a] of [[2.55, -34.9], [.75, -35.4]]) { face('paint', 'S', D1 + .012, Y + y, a, .5, .24, { col: rgb(0x4c5154) }); for (let i = 0; i < 4; i++) span('paint', [D1 + .012, D1 + .03], [Y + y - .1 + i * .055, Y + y - .08 + i * .055], [a - .24, a + .24], GREY); } }
    yield;
    rbox('paint', D1 + .11, Y + 3.62, -35.05, .2, .72, 4.7, rgb(0x3a4a46), .02); sign(['S', D1 + .222, Y + 4.05, -35.05, 4.62, .5], V.name, .95); sign(['S', D1 + .222, Y + 3.71, -34.6, .52, .17], V.pills, .9); add('paint', rodT, D1 - 1, top, -36.7, { sc: [.17, .5, .17], col: DARK }); add('paint', rodT, D1 - 1, top + .5, -36.7, { sc: [.36, .16, .36], col: DARK });
    // glazed front: steel frames, dark red in 2022; two pairs of doors, a transom above them, tall panes to the soffit
    yield;
    const FR = WINE, bays = 4, tr = Y + 2.55; span('wbk', [DG - .4, DG + .02], [Y - .3, U(DG)], [B0, B0 + 1.15], BLOCK, { us: .625 }); const g0 = B0 + 1.15, gw = (B1 - g0) / bays;
    yield;
    face('room', 'S', DG - .5, (Y + U(DG)) / 2 - .1, (g0 + B1) / 2, B1 - g0, U(DG) - Y - .3, { col: [.36, .72, .36], uv: [0, U(DG) - Y - .3, B1 - g0, 0] });
    yield;
    for (let i = 0; i < bays; i++) { const a = g0 + gw * i, z = a + gw, m = (a + z) / 2; face('glass', 'S', DG - .04, (tr + U(DG)) / 2, m, gw, U(DG) - tr, { col: GLASS }); for (const x of i ? [a] : [a, B1]) span('paint', [DG - .12, DG + .1], [Y, U(DG)], [x - .09, x + .09], FR); const door = i === 0 || i === 1 || i === 2; if (door) for (const [u, v] of [[0, .3], [.3, .5], [.5, .7], [.7, 1]] as const) { const p = a + gw * u, s = a + gw * v, open = i < 2 && u === .5; if (!open) face('glass', 'S', DG - .03, Y + 1.3, (p + s) / 2, s - p, 2.4, { col: GLASS }); span('paint', [DG - .08, DG + .05], [Y, tr], [s - .04, s + .04], FR); span('paint', [DG - .08, DG + .05], [Y + .02, Y + .34], [p + (open ? s - p - .02 : 0), s], FR); if (v < 1 && !open) pipe([[DG + .1, Y + .8, s - .1], [DG + .1, Y + 1.5, s - .1]], .018, rgb(0xb9a86a), 8); } else { face('glass', 'S', DG - .03, Y + 1.3, m, gw, 2.5, { col: GLASS }); span('paint', [DG - .08, DG + .05], [Y, Y + .2], [a, z], FR); } }
    yield;
    for (const y of [tr, Y + 4.75, U(DG) - .14]) span('paint', [DG - .11, DG + .08], [y - .07, y + .07], [g0, B1], FR); face('wlg', 'S', DG + .03, Y + 3.62, g0 + gw * 1.5, gw * .86, gw * .67, { uv: [0, 0, 1, 1], lit: .5 }); sign(['S', DG + .02, Y + 2.95, g0 + gw * .5, .5, .3], V.pap, .3);
    yield;
    sign(['S', DG + .08, Y + 2.72, B0 + .6, .84, .3], V.cafe, .5, rgb(0x7a4524), .05); rbox('paint', DG + .1, Y + 4.25, B0 + .6, .12, .26, .62, rgb(0xd8d6cc), .02); rbox('paint', DG + .17, Y + 4.29, B0 + .75, .04, .18, .28, rgb(0xb02028), .01); rbox('paint', D1 - 2.2, Y + 3.5, B0 + .1, .24, .16, .18, DARK, .02); box('paint', D1 - 2.2, Y + 3.52, B0 + .2, .18, .1, .02, [1, .9, .7], { lit: 3 });
    yield;
    add('paint', K.bin, DG + .75, Y, B0 + .7, { col: GREY }); // newspaper stand
    yield;
    { const d = D1 - 1.3, a = B0 + .5; for (const x of [-.2, .2]) for (const z of [-.2, .2]) pipe([[d + x, Y, a + z], [d + x * .8, Y + .75, a + z * .8]], .012, GREY, 6); rbox('paint', d, Y + .72, a, .46, .55, .46, rgb(0xd9dcdc), .02); sign(['S', d + .24, Y + 1, a, .3, .42], V.news, .2); }
    // clerestory over the blocks, then the roof: ribbed soffit rising outwards, thin edge
    yield;
    for (const [x0, x1] of [[A0 + .7, B0 + .2], [B1 - .2, A1 - .7]] as const) { const d = D1 - 1.5, y = U(d); face('glass', 'S', d, (top + y) / 2, (x0 + x1) / 2, x1 - x0, y - top, { col: GLASS }); face('room', 'S', d - .3, (top + y) / 2, (x0 + x1) / 2, x1 - x0, y - top, { col: [.4, .5, .4], uv: [0, y - top + 1.6, x1 - x0, 1.6] }); const n = 4; for (let i = 0; i <= n; i++) span('paint', [d - .06, d + .06], [top, y], [x0 + (x1 - x0) * i / n - .05, x0 + (x1 - x0) * i / n + .05], RIM); const W = x0 < -30; for (const [a, dir] of [[W ? x0 : x1, W ? 'W' : 'E'], [W ? x1 : x0, W ? 'E' : 'W']] as const) { face('glass', dir, (d + DG - .4) / 2, (top + y) / 2 - .1, a, d - DG + .4, y - top - .2, { col: GLASS }); for (let i = 0; i <= 2; i++) { const D = DG - .4 + (d - DG + .4) * i / 2; span('paint', [D - .05, D + .05], [top, U(D)], [a - .05, a + .05], RIM); } } }
    yield;
    for (const [d0, a0, a1] of [[D0, A0, A1]] as const) { for (const [a, dir] of [[a0, 'W'], [a1, 'E']] as const) { face('win', dir, (d0 + DG) / 2, top + .55, a, DG - d0 - .6, 1.1, { col: rgb(0x39444c) }); for (let d = d0 + .3; d < DG; d += 2.4) span('paint', [d - .05, d + .05], [top, top + 1.3], [a - .06, a + .06], RIM); } face('win', 'N', d0, top + .4, (a0 + a1) / 2, a1 - a0, .8, { col: rgb(0x39444c) }); }
    yield;
    { const R0 = -41.6, R1 = -10.9, E0 = 7.6, E1 = 50.2, lo = (d: number) => (d > DG - 6 ? U(d) : U(DG - 6)), hi = (d: number) => lo(d) + (d > DG ? .22 + .55 * (E1 - d) / (E1 - DG) : .77); const D = [E0, DG - 6, DG, 45, E1]; for (let i = 0; i + 1 < D.length; i++) { const p = D[i], s = D[i + 1]; quad('wrb', [s, lo(s), R1], [s, lo(s), R0], [p, lo(p), R0], [p, lo(p), R1], { col: RED, uv: [0, p * .5, (R1 - R0) * .2, s * .5] as UV }); quad('paint', [p, hi(p), R0], [s, hi(s), R0], [s, hi(s), R1], [p, hi(p), R1], { col: rgb(0x8d5a4c) }); for (const [a, f] of [[R0, -1], [R1, 1]] as const) f > 0 ? quad('paint', [s, lo(s), a], [p, lo(p), a], [p, hi(p), a], [s, hi(s), a], { col: RIM }) : quad('paint', [p, lo(p), a], [s, lo(s), a], [s, hi(s), a], [p, hi(p), a], { col: RIM }); }
      face('paint', 'S', E1, (lo(E1) + hi(E1)) / 2, (R0 + R1) / 2, R1 - R0, hi(E1) - lo(E1), { col: RIM }); face('paint', 'N', E0, (lo(E0) + hi(E0)) / 2, (R0 + R1) / 2, R1 - R0, hi(E0) - lo(E0), { col: RIM }); for (const a of [-33, -28, -23]) for (const d of [42, 46]) box('paint', d, U(d) - .1, a, .24, .06, 1.2, [1, .98, .9], { lit: 2.4 }); }
    // step, paving, square, street furniture
    yield;
    cut([-95.4, 68.4], [7.3, 55.2]); cut([-45, 24], [55, 60.5]);
    yield;
    span('wsl', [DG - .4, D1 + 1.6], [Y - .4, Y], [B0, B1], PAVE, { us: .55 }); quad('wsl', [DG - .4, Y + .004, B0], [D1 + 1.6, Y + .004, B0], [D1 + 1.6, Y + .004, B1], [DG - .4, Y + .004, B1], { col: PAVE, uv: [0, 0, 3.7, 6.2] });
    yield;
    const sqr = (d: number, a: number) => { const y = Y - .13, g = G(60.8, a) + .03; return d < 47 ? y : y + (g - y) * ease((d - 47) / 13.8); }; land('wtar', -45.4, -9, 44.2, 60.9, sqr, BEIGE, .17, 3.4); land('wtar', -39.4, A0, 8, 44.2, (d, a) => gy(d, a), PALE, .17, 5); land('wtar', A1, -13.4, 8, 44.2, (d, a) => gy(d, a), PALE, .17, 5); land('wsl', A0 - .7, A1 + .7, 7.4, D0, () => H - .02, PAVE, .55, 6);
    yield;
    land('wsl', -9, 24.4, 55.2, 60.9, (d, a) => gy(56, a) + (G(60.8, a) + .12 - gy(56, a)) * ease((d - 55) / 6), rgb(0xc4bfb2), .8, 3.4); for (let a = -9; a < 24; a += 3) { const y = G(61, a); quad('conc', [60.9, G(60.8, a) + .12, a], [61.1, G(60.8, a) + .12, a], [61.1, G(60.8, a + 3) + .12, a + 3], [60.9, G(60.8, a + 3) + .12, a + 3], { col: PALE }); face('conc', 'S', 61.1, y, a + 1.5, 3, .3, { col: PALE }); }
    // lower step of the entrance slab, saw joints of the concrete square, a few planters and the tree at its west end
    yield;
    span('wsl', [D1 + 1.5, D1 + 1.95], [Y - .4, Y - .065], [B0 - .3, B1 + .3], PAVE, { us: .55 });
    yield;
    if (q) { const y = (d: number, a: number) => sqr(d, a) + .012, jn = (d0: number, a0: number, d1: number, a1: number) => quad('paint', [d0, y(d0, a0), a0], [d1, y(d1, a0), a0], [d1, y(d1, a1), a1], [d0, y(d0, a1), a1], { col: rgb(0x968e7e) }); for (let a = -45; a < -9.4; a += 4.4) for (let d = 46.2; d < 60; d += 3.4) { jn(d, a, d + .03, a + 4.4); jn(d, a, Math.min(60.8, d + 3.4), a + .03); } }
    yield;
    for (const [d, a] of [[56.6, -36.5], [56.6, -33.4], [57, -19.5], [57, -16.4]]) { const y = sqr(d, a); rbox('conc', d, y - .05, a, .9, .55, 1.9, PALE, .04); if (q) for (const z of [-.5, .1, .6]) plant('bush', d, y + .38, a + z, z > .5 ? OLIVE : LEAF, .42); }
    yield;
    plant('tree', 53.4, sqr(53.4, -43.2) - .1, -43.2, rgb(0xc2b04a), .95);
    yield;
    const lantern = (d: number, a: number, y: number, h = 5.2) => { add('paint', lampT, d, y - .1, a, { sc: [1, h, 1], col: rgb(0xb0b4b2) }); add('paint', coneT, d, y + h - .15, a, { sc: 1.05, col: rgb(0xd8c9a0), lit: 1.6 }); add('paint', rodT, d, y + h + .55, a, { sc: [.36, .07, .36], col: GREY }); };
    yield;
    for (const [d, a] of [[57.4, -10.2], [56.6, -1.5], [57.5, 14], [51, -43.6], [58, -40.8]]) lantern(d, a, d < 55 ? gy(d, a) : G(d, a));
    yield;
    { const y = sqr(49, -34); for (const z of [-.7, .7]) rbox('paint', 49.2, y, -34.6 + z, .1, 2.5, .1, rgb(0x4a5258), .02); sign(['S', 49.2, y + 1.55, -34.6, 1.32, 1.76], V.post, .8, rgb(0x4a5258), .1); face('wsg', 'N', 49.13, y + 1.55, -34.6, 1.32, 1.76, { uv: V.post2, lit: .6 }); pipe([[51.6, sqr(51.6, -31.4), -31.4], [51.6, sqr(51.6, -31.4) + 3, -31.4]], .035, GREY, 8); sign(['S', 51.65, sqr(51.6, -31.4) + 2.55, -31.4, .7, .9], V.park, .4, GREY, .03); }
    yield;
    sign(['S', D1 + .05, Y + 1.6, -17.9, 1, 1.4], V.post2, .6, rgb(0x5a6266), .06);
    yield;
    { const d = 55.6, a = -5.6, y = gy(55, a); rbox('paint', d, y + .12, a, 1.5, 1.5, 1.9, rgb(0x4a8a42), .06); rbox('paint', d, y + 1.6, a, 1.3, .22, 1.86, rgb(0x5a9a50), .08); rbox('paint', d, y, a, 1.3, .14, 1.7, DARK, .02); for (const z of [-.45, .45]) add('paint', rodT, d + .76, y + 1.15, a + z, { sc: [.03, .3, .16], col: DARK }); }
    yield;
    for (let i = 0; i < 4; i++) moto(57 + (i % 2) * .25, -.6 + i * .95, G(57, 0) + .08, i); for (const a of [-41.6, -40.7]) bike(48.6, a, sqr(48.6, a)); for (let i = 0; i < 4; i++) { const a = -42 + i * .9; pipe([[48.9, sqr(48.9, a), a + .35], [48.9, sqr(48.9, a) + .8, a + .35], [48.1, sqr(48.1, a) + .8, a + .35], [48.1, sqr(48.1, a), a + .35]], .022, GREY, 8); }
    // ---- covered car parks: dark flat sheets on white posts, four rows on either side
    yield;
    for (const [x0, x1] of [[-91.8, -39.6], [-13.3, 67.4]] as const) { land('wtar', x0 < -50 ? -95.6 : x0 - .9, x1 + 1, 7.5, 55.4, gy, TAR, .17, 5.2); const roof = (d: number, a: number) => gy(d, a) + 3.05;
      for (let k = 0; k < 4; k++) { const c = 14.6 + k * 11.1, W = 5.2, n = Math.round((x1 - x0) / 5.2); for (let i = 0; i < n; i++) { yield; const a = x0 + (x1 - x0) * i / n, z = x0 + (x1 - x0) * (i + 1) / n, y = roof(c, a), Z = roof(c, z); quad('corr', [c - W, y + .16, a], [c + W, y + .16, a], [c + W, Z + .16, z], [c - W, Z + .16, z], { col: rgb(0x54585a), uv: [0, 0, 10, 5] }); quad('corr', [c - W, Z, z], [c + W, Z, z], [c + W, y, a], [c - W, y, a], { col: rgb(0x3c4042), uv: [0, 0, 10, 5] }); for (const f of [-1, 1]) { const P: P3[] = [[c + f * W, y - .1, a], [c + f * W, Z - .1, z], [c + f * W, Z + .18, z], [c + f * W, y + .18, a]]; f > 0 ? quad('paint', P[0], P[1], P[2], P[3], { col: DARK }) : quad('paint', P[1], P[0], P[3], P[2], { col: DARK }); }
          rbox('paint', c, gy(c, a) - .1, a + .2, .15, 3.1, .15, WHITE, .02); beam('paint', [c - W + .2, y - .08, a + .2], [c + W - .2, y - .08, a + .2], .1, .16, rgb(0xc9ccca)); if (F) for (const f of [-1, 1]) beam('paint', [c, y - .8, a + .2], [c + f * 1.5, y - .12, a + .2], .06, .06, WHITE); if (i % 2) box('paint', c + 2.4, y - .16, a + 2.6, .16, .07, 1.3, [1, 1, .95], { lit: 2.4 }); }
        for (const [a, dir] of [[x0, 'W'], [x1, 'E']] as const) face('paint', dir, c, roof(c, a) + .04, a, W * 2, .28, { col: DARK });
        for (const f of [-1, 1]) for (let a = x0 + 1.8; a < x1 - 1; a += 2.6) { yield; const d = c + f * 2.5; quad('wmk', [d - 2.4, gy(d - 2.4, a - 1.3) + .03, a - 1.36], [d + 2.4, gy(d + 2.4, a - 1.3) + .03, a - 1.36], [d + 2.4, gy(d + 2.4, a - 1.3) + .03, a - 1.26], [d - 2.4, gy(d - 2.4, a - 1.3) + .03, a - 1.26], { col: WHITE }); if (r() < (q ? .55 : .82)) continue; car(d, gy(d, a) + .02, a, f > 0 ? -Math.PI / 2 : Math.PI / 2, (r() * 11) | 0, 1 + r() * .1, k > 1 && Math.abs(a + 26) < 40 ? q : Math.min(q, 1)); } }
      for (let a = x0; a < x1 - 1; a += (x1 - x0) / 8) { const z = a + (x1 - x0) / 8; if (a > 28 && a < 42) continue; rail([[55, gy(55, a), a], [55, gy(55, z), z]], 1.05, [.15, .45, .75, 1.05], 1.9, rgb(0xb4babc)); } }
    // ---- footbridge from the hall to the north platform
    yield;
    const ba = -17.8, by = 6.55, bd = -10.6; { const [d0, d1] = [bd - 1, D0]; span('conc', [d0, d1], [by - .42, by], [ba - 1.05, ba + 1.05], rgb(0xb9b7b0), { us: .3 }); span('paint', [d0, d1], [by - .02, by + .012], [ba - .95, ba + .95], rgb(0x8f8c85)); for (const f of [-1, 1]) { const a = ba + f * 1.05, x0 = f > 0 ? bd + 1.1 : d0; face('glass', f > 0 ? 'E' : 'W', (x0 + d1) / 2, by + .75, a, d1 - x0, 1.3, { col: rgb(0x9fc3cc) }); for (const y of [.1, 1.42, 2.55]) span('paint', [x0, d1], [by + y - .04, by + y + .04], [a - .05, a + .05], RIM); const n = Math.round((d1 - x0) / 2.4); for (let i = 0; i <= n; i++) { const d = x0 + (d1 - x0) * i / n; span('paint', [d - .05, d + .05], [by, by + 2.6], [a - .05, a + .05], RIM); } } span('paint', [d0 - .15, d1], [by + 2.58, by + 2.74], [ba - 1.3, ba + 1.3], rgb(0xb4b9ba)); face('glass', 'N', d0, by + 1.3, ba, 2.1, 2.4, { col: rgb(0x9fc3cc) }); for (const a of [-.8, .8]) rbox('conc', bd + .1, H, ba + a, .5, by - H - .4, .36, rgb(0xb9b7b0), .03); wall('panel', [D0 - .02, ba + 1.4], [D0 - .02, ba - 1.4], by - .5, by + 2.7, WHITE, .4); }
    yield;
    const f1 = stairs(b, tf.d(bd), tf.a(3.1), tf.s > 0 ? -1 : 1, H, 3.6, 2, { glass: true }), S1 = tf.s > 0 ? f1 - tf.a(0) : tf.a(0) - f1, S2 = ba + 1.05 + (by - 3.6) * 1.75; span('conc', [bd - 1, bd + 1], [3.35, 3.6], [S2, S1], rgb(0xb9b7b0), { us: .3 }); for (const f of [-1, 1]) rail([[bd + f, 3.6, S2], [bd + f, 3.6, S1]], 1, [.3, .65, .95], 1.6, GREY); for (const a of [S1 - .3, S2 + .3]) add('conc', rodT, bd, H, a, { sc: [.2, 2.7, .2], col: rgb(0xb9b7b0) }); stairs(b, tf.d(bd), tf.a(S2), tf.s > 0 ? -1 : 1, 3.6, by, 2, { glass: true });
    yield;
    lift(b, tf.d(bd), tf.a(ba - 2.25), H, by + 2.6, DIR.W as 'L' | 'R' | 'F' | 'B', RIM); const PN = e.plats.find(p => Math.abs(p.mid(tf.a(0)) - tf.d(-8.2)) < 2.5), PS = e.plats.find(p => Math.abs(p.mid(tf.a(0)) - tf.d(4.5)) < 2.5); if (PN) { const A = tf.ra([ba - 3.6, 3.4]), D = tf.rd([bd - 1.2, bd + 1.2]); PN.busy.push({ a0: A[0], a1: A[1], d0: D[0], d1: D[1] }); }
    // door from the south platform: the hall's own stairs are behind it
    yield;
    { const a = -26.4, d = D0 - .03; face('room', 'N', d - .02, H + 1.3, a, 3.4, 2.5, { col: [.4, .5, .4], uv: [0, 2.6, 3.4, .1] }); face('glass', 'N', d - .1, H + 1.3, a, 3.4, 2.5, { col: GLASS }); for (const z of [-1.7, -.85, 0, .85, 1.7]) span('paint', [d - .16, d], [H, H + 2.6], [a + z - .05, a + z + .05], WINE); span('paint', [d - .16, d], [H + 2.5, H + 2.66], [a - 1.75, a + 1.75], WINE); span('paint', [d - 1.8, d], [H + 2.9, H + 3.02], [a - 2.4, a + 2.4], RIM); if (PS) { const x = tf.a(a); e.solid.push({ a0: x - 3, a1: x + 3, d0: Math.min(tf.d(D0), tf.d(D0 + 3)), d1: Math.max(tf.d(D0), tf.d(D0 + 3)) }); } }
    // ---- planting: trees on the square, shrubs on the northern bank
    yield;
    for (const [d, a, k, c] of [[62.4, -45.6, 1.05, rgb(0xb9a43c)], [60, -49, .9, OLIVE], [58.6, 4.5, .9, LEAF], [58.8, 20, 1, LEAF], [59, 34, 1.05, OLIVE], [59.4, 48, .95, LEAF], [58.4, -60, 1, LEAF], [58.6, -74, 1.05, OLIVE], [-14.6, 82, 1, LEAF], [-14.8, 66, .9, OLIVE], [14, 84, 1.1, LEAF], [16, 101, 1, OLIVE], [15, -104, 1.05, LEAF]] as [number, number, number, RGB][]) plant('tree', d, G(d, a) - .1, a, c, k);
    yield;
    for (let i = 0; i < (q ? 24 : 8); i++) { const a = 46 + r() * 50, d = -13.2 - r() * 2; plant('bush', d, al(a) - .12, a, r() < .5 ? OLIVE : LEAF, .7 + r() * .9); } if (F) for (let i = 0; i < 70; i++) { const a = 40 + r() * 58, d = -12.9 - r() * 2.4; plant('tuft', d, al(a) - .08, a, rgb(0xc8ae74), .7 + r() * .9); }
    yield;
    if (q) for (const [d, a, h, to] of [[41.6, -28.6, 0, [58, -26]], [46, -22.6, 1.5], [48.4, -33.8, 2.4], [56.5, -20, 0, [42, -27]], [52, -36, -1.2], [58.6, 8, .4, [58.4, -8]], [42.4, -22.4, 3]] as [number, number, number, [number, number]?][]) folk(d, d < 46 ? Y : d > 55 && a > -9 ? G(d, a) + .1 : sqr(d, a), a, h, to);
  });
  /** Bicycle against a stand, wheels in the line of d. */
  yield;
  function bike(d: number, a: number, y: number) { const c = rgb(0x2c3438); for (const x of [-.52, .52]) for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6, u = t + Math.PI / 6; beam('paint', [d + x + Math.cos(t) * .33, y + .34 + Math.sin(t) * .33, a], [d + x + Math.cos(u) * .33, y + .34 + Math.sin(u) * .33, a], .03, .03, DARK); } pipe([[d - .52, y + .34, a], [d - .1, y + .32, a], [d + .32, y + .78, a], [d - .22, y + .82, a], [d - .1, y + .32, a]], .018, c, 6); pipe([[d - .52, y + .34, a], [d - .22, y + .8, a], [d - .24, y + .96, a]], .016, c, 6); pipe([[d + .52, y + .34, a], [d + .3, y + 1.02, a]], .018, c, 6); pipe([[d + .3, y + 1.02, a - .24], [d + .3, y + 1.02, a + .24]], .014, DARK, 6); rbox('paint', d - .25, y + .95, a, .24, .06, .12, DARK, .02); }
  /** Scooter or motorbike on its stand, nose to the street. */
  yield;
  function moto(d: number, a: number, y: number, k: number) { const c = [rgb(0x23272b), rgb(0x8a8f94), rgb(0xa02028), rgb(0x2c3a55)][k % 4]; for (const x of [-.64, .66]) for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6, u = t + Math.PI / 6; beam('paint', [d + x + Math.cos(t) * .24, y + .29 + Math.sin(t) * .24, a], [d + x + Math.cos(u) * .24, y + .29 + Math.sin(u) * .24, a], .11, .1, DARK); } rbox('paint', d - .3, y + .42, a, .86, .3, .3, c, .1); rbox('paint', d - .28, y + .72, a, .74, .12, .28, DARK, .05); rbox('paint', d + .12, y + .28, a, .5, .14, .32, c, .05); rbox('paint', d + .42, y + .34, a, .12, .56, .34, c, .05); pipe([[d + .66, y + .29, a], [d + .42, y + 1, a]], .035, GREY, 8); pipe([[d + .4, y + 1.02, a - .32], [d + .42, y + 1.05, a], [d + .4, y + 1.02, a + .32]], .018, DARK, 6); rbox('paint', d + .52, y + .84, a, .1, .16, .18, rgb(0xd8dcdc), .04); if (k % 2) rbox('paint', d - .72, y + .84, a, .32, .3, .36, DARK, .06); }
}
