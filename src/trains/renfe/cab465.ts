// Driver's cab of the Civia: central seat, wide wrap-around desk with three colour displays.
import * as THREE from 'three';
import type { CabAction, CabState, Quality } from '../../types';
import { CabKit, dialFace, driverSeat, offset, shelf, wiper, wiperPose, type Cab } from './cabkit';
import { cabDoorWinCivia, civiaGeo, noseCivia, screenCivia, sideWinCivia } from './civia465';
import { Build, E, lin, st, text, uber, type Uni } from './kit';
import { C } from './parts';

export function cab465(u: Uni, q: Quality): Cab {
  const K = new CabKit(u, q), { FRONT: F, ZB, FL, P, U } = civiaGeo, o = K.o, hi = q !== 'low', XH = q === 'high';
  const wall = st(0xb9bdbf, .7, 0, E.cab), wall2 = st(0x6f757a, .75, 0, E.cab), desk = st(0x3d4246, .7, 0, E.cab), cowl = st(0x1d2022, .82, 0, E.cab), black = st(0x121416, .55, 0, E.cab), panel = st(0x2b2f33, .65, 0, E.cab), alu = st(0xaeb2b5, .35, .6, E.cab);
  const holes = [screenCivia, sideWinCivia(1), sideWinCivia(-1), cabDoorWinCivia(1), cabDoorWinCivia(-1)], IN = offset(noseCivia, -1, -.07);
  o.patch(IN, lin(-U + .02, U - .02, XH ? 110 : hi ? 56 : 28), [...lin(P.vy(FL), P.vy(3.3), XH ? 22 : 12), ...lin(P.vy(3.3), P.len, XH ? 22 : 9)], { holes, out: -1, flip: true, style: (a, v) => { const y = P.at(v)[1]; return y < 2.18 ? wall2 : Math.abs(a) < 1.75 && y < 3.42 ? st(0x5c6165, .75, 0, E.cab) : wall; } });
  for (const h of holes) o.ring(noseCivia, h, { in: .02, off: -.05 }, { in: -.04, off: -.076 }, C.dark, -1, 6, 6);
  shelf(o, IN, U - .05, P.vy(FL + .02), FL, ZB, .02, st(0x3a3f44, .9, 0, E.cab), 30);
  // cowl under the windscreen, then a raised binnacle that never climbs above the sight line
  shelf(o, IN, U, P.vy(2.26), 2.27, F + 1.24, .3, cowl, XH ? 80 : 30);
  const BZ = F + 1.2;
  o.prismX([[BZ - .2, 2.26], [BZ + .02, 2.26], [BZ + .035, 2.455], [BZ + .0, 2.47], [BZ - .1, 2.42]], -.62, .62, cowl, true);
  if (hi) for (let i = 0; i < 26; i++) o.cbox(-.95 + i * .076, 2.274, F + .62, .05, .006, .014, C.dark); // demister slots
  // desk body: centre section plus two wings swept towards the driver
  o.rbox(0, 2.05, F + 1.55, 1.5, .07, .46, .03, desk, 3); for (const s of [-1, 1]) { o.rbox(s * .98, 2.05, F + 1.72, .78, .07, .62, .03, desk, 3, 0, s * .32); o.rbox(s * 1.12, 1.62, F + 1.7, .42, .82, .6, .05, wall2, 2, 0, s * .32); }
  o.box(-1.34, FL, F + 1.2, 1.34, 2.03, F + 1.3, wall2); o.rbox(0, 1.98, F + 1.79, 1.42, .05, .03, .014, alu, 3, 0, 0, 0);
  const A = K.atlas;
  const tilt = .5, py = 2.3, pz = F + 1.29;
  // three displays
  const bez = st(0x1a1c1f, .45, 0, E.cab);
  const row = (m: THREE.Matrix4, b: [string, CabAction, number, number?, string?][]) => b.forEach(([t, a, k, c, cap], i) => K.push(m, (i - 1) * .118, -.128, .102, .062, t, a, { led: k, color: c, cap }));
  K.panel(0, py, pz, tilt, 0, m => { o.rbox(0, 0, -.03, .42, .4, .06, .025, panel, 3); K.screen(m, 0, .062, .3, .225, 640, dmi, bez, .02); row(m, [['VELOCIDAD\nFIJA', 'cruise', E.lCruise, 0x4aa8ff], ['FRENO\nELÉCTRICO', 'dynamic', E.lDyn], ['ARENA', 'sand', E.lSand, 0xffb020]]); });
  K.panel(-.42, py, pz + .035, tilt, .22, m => { o.rbox(0, 0, -.03, .41, .4, .06, .025, panel, 3); K.screen(m, 0, .062, .28, .21, 560, cctv, bez, .02); row(m, [['PUERTAS\nIZQDA', 'doorsL', E.lDoorL, 0xff9a1a, '#e9b04a'], ['CERRAR\nPUERTAS', 'doorsClose', E.lLocked], ['PUERTAS\nDCHA', 'doorsR', E.lDoorR, 0xff9a1a, '#e9b04a']]); });
  K.panel(.42, py, pz + .035, tilt, -.22, m => { o.rbox(0, 0, -.03, .41, .4, .06, .025, panel, 3); K.screen(m, 0, .062, .28, .21, 560, tcms, bez, .02); row(m, [['PANTÓ-\nGRAFO', 'panto', E.lPan], ['DISYUNTOR', 'breaker', E.lBrkr], ['COMPRESOR', 'compressor', E.lComp]]); });
  // left wing: air gauges, reverser, selectors, horns, parking brake
  K.panel(-.82, py + .02, pz + .19, tilt + .08, .5, m => {
    o.rbox(0, 0, -.03, .46, .45, .06, .025, panel, 3); const man = dialFace(A, { px: 240, max: 12, step: 2, minor: .5, label: 'bar', sub: 'DEP. / TUB.', num: .1 }), cy = dialFace(A, { px: 240, max: 6, step: 1, minor: .25, label: 'bar', sub: 'CILINDRO', num: .1 });
    K.dial(m, -.145, .14, .06, man, [{ val: s => s.sys.mainRes / 12 }, { val: s => s.brakePipe / 12 }]); K.dial(m, -.01, .14, .06, cy, [{ val: s => s.brakeCyl / 6 }]);
    K.rotary(m, .14, .13, .027, 'INVERSOR', ['AT', '0', 'AD'], y => y.reverser + 1, 'reverser');
    K.rotary(m, -.145, -.015, .025, 'FAROS', ['0', 'CR', 'LG'], y => y.head, 'lights'); K.rotary(m, -.005, -.015, .025, 'LIMPIAPARABR.', ['0', '1', '2'], y => y.wipers, 'wipers'); K.rotary(m, .14, -.015, .025, 'LUZ SALÓN', ['0', '½', '1'], y => y.saloon, 'saloon');
    K.push(m, -.142, -.145, .125, .075, 'BOCINA\nAGUDA', 'horn'); K.push(m, 0, -.145, .125, .075, 'BOCINA\nGRAVE', 'hornLow'); K.push(m, .142, -.145, .125, .075, 'FRENO\nESTACION.', 'parking', { led: E.lPark, color: 0xff3020 });
  });
  // right wing: ASFA Digital, vigilance, emergency stop, public address
  K.panel(.82, py + .02, pz + .19, tilt + .08, -.5, m => {
    o.rbox(0, 0, -.03, .46, .45, .06, .025, panel, 3); o.rbox(-.08, .1, -.003, .28, .23, .022, .008, st(0x43484d, .55, 0, E.cab), 2); K.legend('ASFA DIGITAL', -.08, .198, .15, .02, '#fff', '#22262a', E.dial, .0095);
    ([[E.lGreen, 0x22d04a], [E.lYellow, 0xffc21a], [E.lRed, 0xff2a18]] as const).forEach(([k, c], i) => K.round(-.17 + i * .09, .155, .02, k, c, .026));
    K.push(m, -.17, .09, .08, .052, 'CONEXIÓN', 'asfa', { led: E.lAsfa }); K.push(m, -.08, .09, .08, .052, 'RECONOC.', 'asfaAck', { led: E.lAck, color: 0xffc21a }); K.push(m, .01, .09, .08, .052, 'REARME', 'rearm', { led: E.lRearm, color: 0xff3020 });
    K.push(m, -.147, .022, .125, .052, 'VIGILANCIA', 'vigilance', { led: E.lVig }); K.push(m, -.012, .022, .125, .052, 'HOMBRE MUERTO', 'pedal', { led: E.lPedal, color: 0xff3020 });
    K.mushroom(m, .15, .1, .042); K.legend('EMERGENCIA', .15, .02, .12, .02, '#fff', '#b01810', E.dial, .003);
    o.rbox(0, -.125, .004, .42, .14, .018, .01, black, 2); K.legend('MEGAFONÍA', -.13, -.068, .12, .016, '#e8e8e4', '#121416', E.dial, .0135);
    K.screen(m, -.13, -.13, .13, .08, 260, (g, w, h, s) => { g.fillStyle = '#0c2a16'; g.fillRect(0, 0, w, h); text(g, s.line, 10, 28, 30, '#8dffb0', { a: 'left', w: 800 }); text(g, s.clock, w - 10, 28, 30, '#d8ffe4', { a: 'right', w: 700 }); text(g, 'Aviso parada:', 10, 74, 21, '#8dffb0', { a: 'left' }); text(g, s.nextStation, 10, 118, 30, '#d8ffe4', { a: 'left', w: 700, max: w - 20 }); }, black, .006);
    const pa = m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, .012)); for (const [t, a, x] of [['PRÓXIMA\nPARADA', 'announce', .01], ['CIERRE\nPUERTAS', 'announceDoors', .135]] as [string, CabAction, number][]) o.at(0, 0, .012, () => K.d.at(0, 0, .012, () => K.push(pa, x, -.128, .112, .075, t, a)));
  });
  // radio handset on its cradle, coiled cord, notepad with working timetable
  o.at(1.2, 2.2, F + 1.86, () => { o.rbox(0, 0, 0, .09, .05, .26, .02, black, 2); o.rbox(0, .05, 0, .045, .035, .23, .016, st(0x1c1e21, .4, 0, E.cab), 2); for (const z of [-.09, .09]) o.rbox(0, .035, z, .058, .05, .05, .018, st(0x1c1e21, .4, 0, E.cab), 2); }, .25, -.5);
  K.hit(new THREE.Matrix4(), 1.2, 2.23, F + 1.86, .2, .16, .32, 'announce');
  if (hi) { const pts: V3[] = []; for (let i = 0; i <= 60; i++) { const t = i / 60; pts.push([1.16 - t * .12 + Math.cos(i * 1.6) * .012, 2.14 - Math.sin(t * Math.PI) * .03 + Math.sin(i * 1.6) * .012, F + 1.8 - t * .22]); } o.tube(pts, .0035, C.rubber, 4, 180); }
  K.panel(-.42, 2.123, F + 1.62, 1.3, .1, () => K.sheet(.17, .235));
  K.pedal(0, FL + .1, F + 1.95);
  // combined traction and brake controller at the driver's right hand
  const lv = new THREE.Group(), LX = .165, LZ = F + 1.64; lv.position.set(LX, 2.045, LZ); o.rbox(LX, 2.095, LZ, .15, .05, .3, .022, black, 3); o.rbox(LX, 2.122, LZ, .022, .008, .24, .003, C.dark, 1);
  { const r = A.add(48, 256, (g, w, h) => { g.fillStyle = '#121416'; g.fillRect(0, 0, w, h); ['100', '75', '50', '25', '0', 'F1', 'F4', 'F7', 'E'].forEach((t, i) => text(g, t, w / 2, 16 + i * 28, 19, i < 4 ? '#6fe08a' : i === 4 ? '#fff' : i === 8 ? '#ff5a48' : '#ffc04a', { w: 700 })); }); K.d.quad([LX + .025, 2.1215, LZ + .13], [LX + .068, 2.1215, LZ + .13], [LX + .068, 2.1215, LZ - .13], [LX + .025, 2.1215, LZ - .13], st(0xffffff, .5, 0, E.dial), r); }
  const lb = new Build(); lb.cyl(0, .1, 0, .013, .16, 'y', C.steel, 12); lb.geo(new THREE.CapsuleGeometry(.026, .07, 6, 16), st(0x111315, .4, 0, E.cab), -.012, .2, 0, 0, 0, Math.PI / 2); const lm = new THREE.Mesh(lb.geometry(), uber(u)); lv.add(lm); K.group.add(lv); K.hit(new THREE.Matrix4(), 0, .195, 0, .13, .075, .09, 'lever', lv);
  K.panel(0, 3.5, F + 1.66, -.72, 0, m => {
    o.rbox(0, 0, -.06, .98, .19, .12, .025, panel, 3); K.rotary(m, -.39, -.004, .027, 'BATERÍA', ['0', 'I'], y => y.battery ? 1 : 0, 'battery', 1.1);
    ([['LUZ\nCABINA', 'cabLight', E.lCab], ['LUZ\nPUPITRE', 'deskLight', E.lDesk], ['LUCES\nDE COLA', 'tail', E.lTail], ['CLIMA', 'climate', E.lClim]] as [string, CabAction, number][]).forEach(([t, a, k], i) => K.push(m, -.205 + i * .19, 0, .135, .085, t, a, { led: k, color: a === 'tail' ? 0xff3020 : undefined }));
  }); for (const x of [-.4, .4]) o.box(x - .03, 3.6, F + 1.7, x + .03, 3.8, F + 1.76, wall);
  // overhead: roller blind in its cassette, ventilation nozzles, reading lamp, speaker, CCTV dome
  const by = 3.37, bz = F + 1.3; o.rbox(0, by, bz, 1.9, .075, .075, .03, st(0x4a4f53, .5, 0, E.cab), 3); o.box(-.9, by - .075, bz + .02, .9, by - .02, bz + .023, st(0x25282b, .85, 0, E.cab)); o.rbox(0, by - .08, bz + .0215, 1.82, .014, .014, .005, alu, 1); o.rod([.5, by - .08, bz + .03], [.5, by - .22, bz + .035], .002, C.dark, 4);
  o.rbox(0, 3.64, F + 2.3, 1.1, .1, .8, .04, wall, 3); for (const s of [-1, 1]) { o.geo(new THREE.TorusGeometry(.05, .012, 8, 22), black, s * .36, 3.59, F + 2.02, Math.PI / 2); o.cyl(s * .36, 3.59, F + 2.02, .045, .01, 'y', C.dark, 18); } o.rbox(0, 3.588, F + 2.25, .46, .012, .12, .005, st(0xffffff, .4, 0, E.tube), 1); for (let i = 0; i < 7; i++) o.cbox(0, 3.586, F + 2.5 + i * .02, .22, .004, .009, C.dark);
  // door release and rear bulkhead: glazed partition frame, extinguisher, coat hook, seat
  const z = ZB - .04; for (const [x0, x1, y0, y1] of [[-1.34, 1.34, FL, 2.0], [-1.34, 1.34, 3.02, 3.4], [-1.34, -1.26, 2, 3.02], [1.26, 1.34, 2, 3.02], [-.44, -.36, 2, 3.02], [.36, .44, 2, 3.02]]) o.box(x0, y0, z - .02, x1, y1, z + .02, wall);
  o.cyl(-1.05, 1.6, z - .12, .075, .42, 'y', st(0xc3201a, .35, 0, E.cab), 18); o.cyl(-1.05, 1.86, z - .12, .03, .09, 'y', C.dark, 12); o.rbox(.9, 1.75, z - .12, .5, .9, .2, .03, wall2, 2);
  driverSeat(o, 0, FL, F + 2.62, st(0x2b3145, .85, 0, E.cab), .62); for (const s of [-1, 1]) { const h = sideWinCivia(s), p = IN(s * (Math.abs(h.u0 + h.u1) / 2), P.vy(2.2)); o.rbox(p[0] - s * .03, p[1], p[2], .05, .03, .5, .012, wall2, 2); }
  K.finish();
  const wipers = [-.86, .86].map((uu, i) => { const g = new THREE.Group(); g.applyMatrix4(wiperPose(noseCivia, uu, P.vy(2.22))); const m = new THREE.Mesh(wiper(noseCivia, uu, 0, .7, .72, 0).geometry(), lm.material); g.add(m); const r = i ? -.1 : .1; g.userData = { rest: r, sweep: i ? 1.3 : -1.3 }; m.rotation.z = r; return g; });
  return { group: K.group, wipers, update(dt: number, s: CabState) { K.tick(dt, s); lv.rotation.x += (-(s.emergency ? -1.2 : s.lever) * .42 - lv.rotation.x) * Math.min(1, dt * 10); } };
}
type V3 = [number, number, number];
const dist = (d: number) => d >= 1000 ? `${(d / 1000).toFixed(1).replace('.', ',')} km` : `${Math.max(0, Math.round(d / 10) * 10)} m`;

/** Driving display: speed dial with limit hook, target, effort bar, next stop. */
function dmi(g: CanvasRenderingContext2D, w: number, h: number, s: CabState) {
  g.fillStyle = '#050b14'; g.fillRect(0, 0, w, h); const cx = 236, cy = 236, R = 176, M = 140, a = (v: number) => (-225 + 270 * v / M) * Math.PI / 180, arc = (v0: number, v1: number, c: string, lw: number, r = R + 14) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.arc(cx, cy, r, a(v0), a(v1)); g.stroke(); };
  arc(0, Math.min(M, s.limit), '#6f7a86', 10); if (s.target < s.limit) arc(s.target, s.limit, '#e8c23a', 10); if (s.speed > s.limit) arc(s.limit, Math.min(M, s.speed), '#ff3b28', 16); { const t = a(Math.min(M, s.limit)); g.strokeStyle = '#ff4a36'; g.lineWidth = 9; g.beginPath(); g.moveTo(cx + Math.cos(t) * (R - 12), cy + Math.sin(t) * (R - 12)); g.lineTo(cx + Math.cos(t) * (R + 20), cy + Math.sin(t) * (R + 20)); g.stroke(); }
  g.strokeStyle = '#e8edf2'; for (let v = 0; v <= M; v += 5) { const t = a(v), l = v % 20 ? v % 10 ? 9 : 15 : 24; g.lineWidth = v % 20 ? 2.5 : 4.5; g.beginPath(); g.moveTo(cx + Math.cos(t) * R, cy + Math.sin(t) * R); g.lineTo(cx + Math.cos(t) * (R - l), cy + Math.sin(t) * (R - l)); g.stroke(); if (v % 20 === 0) text(g, String(v), cx + Math.cos(t) * (R - 46), cy + Math.sin(t) * (R - 46), 27, '#e8edf2'); }
  const t = a(Math.min(M + 3, s.speed)), c = s.speed > s.limit + 2 ? '#ff5a46' : '#f4f6f8'; g.strokeStyle = c; g.lineCap = 'round'; g.lineWidth = 9; g.beginPath(); g.moveTo(cx + Math.cos(t) * 56, cy + Math.sin(t) * 56); g.lineTo(cx + Math.cos(t) * (R - 30), cy + Math.sin(t) * (R - 30)); g.stroke(); g.lineCap = 'butt'; g.fillStyle = c; g.beginPath(); g.arc(cx, cy, 60, 0, 7); g.fill(); text(g, String(Math.round(s.speed)), cx, cy + 2, 62, '#07101c', { w: 800 }); text(g, 'km/h', cx, cy + 84, 20, '#93a3b3');
  g.fillStyle = '#0d1a2b'; g.fillRect(456, 12, w - 468, 96); text(g, 'LÍMITE', 468, 32, 17, '#8fb0d0', { a: 'left' }); text(g, String(Math.round(s.limit)), 468, 76, 54, '#ffffff', { a: 'left', w: 800 }); if (s.target < s.limit) { text(g, `▼${Math.round(s.target)}`, w - 22, 34, 28, '#ffd24a', { a: 'right', w: 800 }); }
  g.fillStyle = '#0d1a2b'; g.fillRect(456, 118, w - 468, 212); text(g, 'ESFUERZO', 468, 138, 16, '#8fb0d0', { a: 'left' }); const y0 = 236, H = 78; g.fillStyle = '#1c2c40'; g.fillRect(500, y0 - H, 40, H * 2); g.fillStyle = s.effort >= 0 ? '#3fd06a' : '#ffb02e'; g.fillRect(500, s.effort >= 0 ? y0 - H * s.effort : y0, 40, H * Math.abs(s.effort)); g.fillStyle = '#fff'; g.fillRect(492, y0 - 1, 56, 3); g.fillStyle = '#7fd0ff'; g.fillRect(488, y0 - H * s.lever - 3, 64, 6); text(g, `${Math.round(s.effort * 100)}%`, 612, y0, 28, '#fff', { a: 'right', w: 700, max: 60 }); 
  const y = s.sys; if (y.asfa) { g.fillStyle = { green: '#28d05a', yellow: '#ffc928', red: '#ff3b28' }[s.aspect]; g.beginPath(); g.arc(594, 298, 17, 0, 7); g.fill(); text(g, 'ASFA', 594, 270, 14, '#8fb0d0'); }
  text(g, y.reverser > 0 ? 'ADELANTE' : y.reverser < 0 ? 'ATRÁS' : 'NEUTRO', 12, 22, 18, y.reverser > 0 ? '#9fe8b6' : '#ffd24a', { a: 'left', w: 700 }); if (y.cruise !== null) { g.fillStyle = '#1c5fa8'; g.beginPath(); g.roundRect(cx - 62, 330, 124, 22, 5); g.fill(); text(g, `FIJA ${Math.round(y.cruise)}`, cx, 342, 18, '#fff', { w: 700 }); }
  g.fillStyle = '#0b2540'; g.fillRect(0, h - 128, w, 128); text(g, 'Próxima', 20, h - 102, 20, '#8fc0ee', { a: 'left' }); text(g, s.nextStation, 20, h - 62, 42, '#fff', { a: 'left', w: 700, max: 400 }); text(g, dist(s.distance), w - 20, h - 62, 42, '#ffe08a', { a: 'right', w: 700 }); text(g, `${s.line}  ${s.destination}`, 20, h - 20, 20, '#8fc0ee', { a: 'left', max: 400 }); text(g, s.clock, w - 20, h - 20, 22, '#d6e8fa', { a: 'right', w: 700 });
  const al = y.vigilanceAlert ? 'HOMBRE MUERTO: PULSE' : y.asfaAlert ? 'ASFA: RECONOZCA LA SEÑAL' : ''; if (al) { g.fillStyle = y.vigilanceAlert ? '#c4170f' : '#e8b51e'; g.fillRect(0, h - 128, w, 44); text(g, al, w / 2, h - 105, 28, y.vigilanceAlert ? '#fff' : '#1a1400', { w: 800 }); }
}
/** Train management display. */
function tcms(g: CanvasRenderingContext2D, w: number, h: number, s: CabState) {
  g.fillStyle = '#0c1420'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b3554'; g.fillRect(0, 0, w, 44); text(g, 'ESTADO DEL TREN', 14, 23, 22, '#fff', { a: 'left', w: 700 }); text(g, `465-031   ${s.clock}`, w - 14, 23, 20, '#cfe2f5', { a: 'right' });
  const y = s.sys, cw = (w - 40) / 5; for (let i = 0; i < 5; i++) { const x = 20 + i * cw; g.fillStyle = '#dfe6ec'; g.beginPath(); g.roundRect(x + 2, 98, cw - 4, 54, i === 0 ? [26, 4, 4, 6] : i === 4 ? [4, 26, 6, 4] : 4); g.fill(); g.fillStyle = '#22303f'; g.fillRect(x + 12, 108, cw - 24, 14); for (const e of [.3, .72]) for (const k of [0, 1]) { const d = s.doors[k as 0 | 1]; g.fillStyle = d > .02 ? '#ffb02e' : '#2fc45c'; g.fillRect(x + cw * e - 8, k ? 156 : 82, 16, 12); } text(g, `C${i + 1}`, x + cw / 2, 138, 16, '#22303f', { w: 700 }); if (i === 1 || i === 3) { const u = i === 1 ? y.pantoUp : 0, X = x + cw / 2; g.strokeStyle = u > .97 ? '#4be07a' : u > .02 ? '#ffb02e' : '#6d7a88'; g.lineWidth = 3; g.beginPath(); g.moveTo(X, 96); g.lineTo(X + 18 - 4 * u, 90 - 12 * u); g.lineTo(X - 4, 87 - 21 * u); g.stroke(); } }
  const row = (i: number, l: string, v: string, f: number, c: string) => { const y = 206 + i * 38; text(g, l, 20, y, 19, '#9fb6cc', { a: 'left' }); g.fillStyle = '#1b2a3c'; g.fillRect(190, y - 11, 220, 22); g.fillStyle = c; g.fillRect(190, y - 11, 220 * THREE.MathUtils.clamp(f, 0, 1), 22); text(g, v, w - 20, y, 21, '#fff', { a: 'right', w: 700 }); };
  row(0, 'Tensión línea', `${(s.lineVolts / 1000).toFixed(2)} kV`, s.lineVolts / 4000, '#3d9be8'); row(1, 'Depósito ppal.', `${y.mainRes.toFixed(1)} bar`, y.mainRes / 10, '#46c4a4'); row(2, 'Tubería freno', `${s.brakePipe.toFixed(1)} bar`, s.brakePipe / 6, '#46c4a4'); row(3, 'Cilindro', `${s.brakeCyl.toFixed(1)} bar`, s.brakeCyl / 5, '#ffb02e');
  const say: [string, string] = s.emergency || y.tripped ? ['FRENO DE EMERGENCIA', '#b3160f'] : !y.panto ? ['PANTÓGRAFO BAJADO', '#8a5a08'] : y.pantoUp < .98 ? ['SUBIENDO PANTÓGRAFO', '#8a5a08'] : !y.breaker ? ['DISYUNTOR ABIERTO', '#8a5a08'] : !s.doorsLocked ? ['PUERTAS ABIERTAS', '#8a5a08'] : y.parking ? ['FRENO DE ESTACIONAMIENTO', '#8a5a08'] : y.reverser === 0 ? ['INVERSOR EN NEUTRO', '#8a5a08'] : ['PUERTAS CERRADAS · TREN DISPUESTO', '#125a2c'];
  g.fillStyle = say[1]; g.fillRect(14, h - 58, w - 28, 44); text(g, say[0], w / 2, h - 35, 22, '#fff', { w: 700, max: w - 50 });
}
/** Four platform cameras, live only while the train stands or creeps into a station. */
function cctv(g: CanvasRenderingContext2D, w: number, h: number, s: CabState) {
  g.fillStyle = '#05070a'; g.fillRect(0, 0, w, h);
  if (s.doors[0] < .02 && s.doors[1] < .02 && (s.speed > 25 || s.distance > 60)) { text(g, 'CCTV ANDÉN', w / 2, h * .42, 34, '#7f98ab', { w: 700 }); text(g, 'En espera: se activa en estación', w / 2, h * .55, 21, '#5d7384'); text(g, s.clock, w - 16, h - 20, 20, '#7f98ab', { a: 'right' }); return; }
  const W = w / 2 - 6, H = h / 2 - 18;
  for (let i = 0; i < 4; i++) {
    const x = 4 + (i % 2) * (w / 2), y = 4 + (i >> 1) * (h / 2 - 12), r = i % 2, d = s.doors[r as 0 | 1], l = g.createLinearGradient(0, y, 0, y + H), k = 1 - .5 * s.night; g.save(); g.beginPath(); g.rect(x, y, W, H); g.clip(); const c = (v: number) => `rgb(${v * k * .93 | 0},${v * k | 0},${v * k * 1.02 | 0})`; l.addColorStop(0, c(120)); l.addColorStop(.42, c(150)); l.addColorStop(.44, c(92)); l.addColorStop(1, c(66)); g.fillStyle = l; g.fillRect(x, y, W, H);
    const m = (px: number) => r ? x + W - px : x + px, P = (p: [number, number][], f: string) => { g.fillStyle = f; g.beginPath(); p.forEach(([a, b], j) => j ? g.lineTo(m(a * W), y + b * H) : g.moveTo(m(a * W), y + b * H)); g.closePath(); g.fill(); };
    P([[0, 0], [.52, .36], [.52, .56], [0, 1]], c(205)); P([[0, .2], [.52, .41], [.52, .47], [0, .52]], c(28)); P([[0, .62], [.52, .5], [.52, .515], [0, .68]], '#b3261f'); P([[.56, .56], [.6, .56], [.42, 1], [.2, 1]], c(215)); for (const e of [.12, .3, .42]) { const y0 = .06 + e * .72, y1 = 1 - e * .85; P([[e, y0], [e + .07 * (1 - e), y0 + .04], [e + .07 * (1 - e), y1 - .05], [e, y1]], d > .1 ? '#ffe9b0' : c(168)); }
    g.restore(); text(g, `CAM ${i + 1}`, x + 8, y + 16, 15, '#e6ffe8', { a: 'left' });
  }
  text(g, `${s.clock}   LADO ${s.doors[1] > .02 ? 'DCHO' : s.doors[0] > .02 ? 'IZQDO' : '—'}`, w / 2, h - 13, 18, '#9fd8a8');
}
