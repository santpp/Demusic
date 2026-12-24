// Driver's cab of the 446: late-1980s desk with analogue dials, lamp rows and rotary switches.
import * as THREE from 'three';
import type { CabState, Quality } from '../../types';
import { Build, E, lin, st, text, uber, type Uni } from './kit';
import { CabKit, dialFace, driverSeat, wiper, wiperPose, type Cab } from './cabkit';
import { C, sideSurf } from './parts';
import { U446, cabWin446, geo446, nose446, prof446, screen446 } from './s446';

export function cab446(u: Uni, q: Quality): Cab {
  const K = new CabKit(u, q), { FRONT: F, ZB, BULK, FL } = geo446, o = K.o, P = prof446, DX = -.42;
  const wall = st(0xc9c6b8, .7, 0, E.cab), wall2 = st(0x8f8d83, .75, 0, E.cab), desk = st(0x55595a, .75, 0, E.cab), top = st(0x26282a, .85, 0, E.cab), face = st(0x3a3d3f, .65, 0, E.cab), black = st(0x141517, .6, 0, E.cab);
  // lining: nose, sides, roof, bulkhead, floor
  const vs = [...lin(P.vy(FL), P.vy(3.3), 9), ...lin(P.vy(3.3), P.len, 8)], hs = [screen446, cabWin446(-1), cabWin446(1)];
  const col = (v: number) => { const y = P.at(v)[1]; return y < 2.2 ? wall2 : wall; };
  const inner = (S: typeof nose446, out: 1 | -1) => (a: number, b: number): [number, number, number] => { const e = 2e-3, p = S(a, b), x = S(a + e, b), y = S(a, b + e), n = new THREE.Vector3(x[0] - p[0], x[1] - p[1], x[2] - p[2]).cross(new THREE.Vector3(y[0] - p[0], y[1] - p[1], y[2] - p[2])).normalize().multiplyScalar(-.07 * out); return [p[0] + n.x, p[1] + n.y, p[2] + n.z]; };
  o.patch(inner(nose446, -1), lin(-U446, U446, 30), vs, { holes: hs, out: -1, flip: true, style: (_u, v) => col(v) });
  for (const s of [-1, 1] as const) o.patch(inner(sideSurf(P, s), s > 0 ? -1 : 1), [ZB, BULK], vs, { out: s > 0 ? -1 : 1, flip: true, style: (_z, v) => col(v) });
  for (const h of hs) o.ring(nose446, h, { in: .025, off: -.055 }, { in: -.05, off: -.076 }, C.dark, 1, 3, 2);
  o.quad([-1.4, FL + .01, BULK], [1.4, FL + .01, BULK], [1.4, FL + .01, F], [-1.4, FL + .01, F], st(0x3b3e40, .9, 0, E.cab));
  // desk: shelf, tilted instrument panel, writing ledge, knee panel
  const yT = 2.3, zT = F + .44, tilt = .73, LEN = .42, cy = yT - Math.cos(tilt) * LEN / 2, cz = zT + Math.sin(tilt) * LEN / 2, yB = yT - Math.cos(tilt) * LEN, zB = zT + Math.sin(tilt) * LEN;
  o.box(-1.38, 1.9, F + .05, 1.38, yT, zT, top); o.rbox(0, yT + .004, zT - .02, 2.7, .035, .07, .015, black, 3, 0, 0, 0);
  K.panel(0, cy, cz, tilt, 0, () => { o.box(-1.36, -LEN / 2, -.12, 1.36, LEN / 2, 0, face); });
  o.rbox(0, yB - .03, zB + .13, 2.72, .06, .32, .025, desk, 2); o.box(-1.36, FL, zB - .1, 1.36, yB - .05, zB + .06, wall2); o.box(-1.36, FL, zB + .06, -1.02, yB - .06, zB + .28, face); o.box(.3, FL, zB + .06, 1.36, yB - .06, zB + .28, face);
  const A = K.atlas, W = (t: string, w = 110, h = 26, c?: string, bg?: string) => K.words(t, w, h, c, bg);
  K.panel(DX, cy, cz, tilt, 0, m => {
    const spd = dialFace(A, { px: 300, max: 120, step: 20, minor: 5, label: 'km/h', red: 100 }), man = dialFace(A, { max: 12, step: 2, minor: .5, label: 'bar', sub: 'T.F.A. / T.D.P.', num: .1 }), cyl = dialFace(A, { max: 6, step: 1, minor: .25, label: 'bar', sub: 'CILINDROS', num: .1 });
    const kv = dialFace(A, { max: 4, step: 1, minor: .2, label: 'kV', sub: 'LÍNEA', num: .11, red: 3.6 }), amp = dialFace(A, { max: 600, step: 200, minor: 50, label: 'A', sub: 'TRACCIÓN', num: .1 }), br = dialFace(A, { max: 600, step: 200, minor: 50, label: 'A', sub: 'FRENO', num: .1 });
    for (const [x, r] of [[0, .1], [-.185, .068], [-.335, .068], [.185, .068], [.335, .068], [.485, .068]] as [number, number][]) o.rbox(x, .02, .002, r * 2.35, r * 2.35, .012, .012, black, 2);
    K.dial(m, 0, .03, .1, spd, [{ val: s => s.speed / 120 }]); K.dial(m, -.185, .02, .066, cyl, [{ val: s => s.brakeCyl / 6 }, { val: s => s.brakeCyl * .97 / 6 }]);
    K.dial(m, -.335, .02, .066, man, [{ val: s => s.brakePipe / 12 }, { val: s => s.mainRes / 12 }]); K.dial(m, .185, .02, .066, kv, [{ val: s => s.lineVolts / 4000 }]);
    K.dial(m, .335, .02, .066, amp, [{ val: s => Math.max(0, s.effort) * .8 }]); K.dial(m, .485, .02, .066, br, [{ val: s => Math.max(0, -s.effort) * .8 }]);
    // indicator strip along the top edge
    const lamps: [string, number, number][] = [['PUERTAS', E.lLocked, 0x2fbf4a], ['IZQDA', E.lDoorL, 0xffa31a], ['DCHA', E.lDoorR, 0xffa31a], ['TRACCIÓN', E.lTrac, 0x35c14f], ['FRENO', E.lBrk, 0xffb020], ['EMERG', E.lEmg, 0xe6261a], ['DISY.', E.lOn, 0x2fbf4a], ['COMPR.', E.none, 0xd8d8d0], ['CONV.', E.lOn, 0x2fbf4a], ['PATINAJE', E.none, 0xd8a020], ['FAROS', E.lHead, 0x3f8fe0], ['H. MUERTO', E.none, 0xe04020]];
    lamps.forEach(([t, k, c], i) => { const x = -.4 + i * .083; o.rbox(x, .162, .004, .076, .046, .01, .004, black, 1); K.button(x, .172, .06, .018, k, c); K.label(x, .1495, .066, .016, W(t, 100, 24), E.dial, .0095); });
    // lower rows: push buttons and rotary switches
    const row: [string, number, number, 'lights' | 'cabLight' | 'wipers' | null][] = [['FAROS', E.lHead, 0xf4f0e2, 'lights'], ['CABINA', E.lCab, 0xf4f0e2, 'cabLight'], ['LIMPIAP.', E.lWip, 0xf4f0e2, 'wipers'], ['PANT. 1', E.lOn, 0x2fbf4a, null], ['DISYUNTOR', E.lOn, 0x2fbf4a, null], ['COMPRESOR', E.none, 0xe9e6da, null], ['CLIMA', E.lOn, 0xf0b030, null], ['ARENA', E.none, 0xe9e6da, null]];
    row.forEach(([t, k, c, a], i) => { const x = -.4 + i * .1; K.button(x, -.115, .046, .034, k, c, undefined, a ?? undefined, m); K.label(x, -.148, .08, .017, W(t, 110, 24), E.dial, .003); });
    for (let i = 0; i < 6; i++) { K.knob(-.38 + i * .1, -.184, .014, (i % 3 - 1) * .6); }
  });
  // left wing: door release and horn; right wing: ASFA, radio, emergency stop
  K.panel(-1.05, cy, cz, tilt, 0, m => {
    o.rbox(0, .02, .002, .4, .33, .012, .012, black, 2);
    K.button(-.1, .1, .11, .06, E.lDoorL, 0xffa31a, W('PUERTAS IZQ', 150, 60, '#1a1204', '#ffb648'), 'doorsL', m); K.button(.07, .1, .11, .06, E.lDoorR, 0xffa31a, W('PUERTAS DCH', 150, 60, '#1a1204', '#ffb648'), 'doorsR', m);
    K.button(-.1, .005, .11, .06, E.none, 0xdedbd0, W('BOCINA', 150, 60, '#15161a', '#e7e4d8'), 'horn', m); K.round(.03, .005, .016, E.lLocked, 0x2fbf4a); K.round(.1, .005, .016, E.lEmg, 0xe6261a); K.label(.03, -.03, .07, .017, W('CERRADAS'), E.dial, .009); K.label(.1, -.03, .06, .017, W('ALARMA'), E.dial, .009);
    for (let i = 0; i < 3; i++) K.knob(-.11 + i * .09, -.09, .018, .5 - i * .5);
  });
  K.panel(.42, cy, cz, tilt, -.12, m => {
    o.rbox(0, .02, .006, .34, .35, .03, .012, st(0x55585c, .6, 0, E.cab), 2); K.label(0, .165, .16, .028, W('ASFA', 200, 36, '#ffffff', '#1c1e21'), E.dial, .022);
    for (const [i, k, c] of [[0, E.lGreen, 0x22d04a], [1, E.lYellow, 0xffc21a], [2, E.lRed, 0xff2a18]] as [number, number, number][]) { K.round(-.1 + i * .1, .11, .026, k, c, .026); }
    ['CONEX', 'ALARMA', 'REARME', 'PARE', 'REC.', 'VL'].forEach((t, i) => { const x = -.1 + (i % 3) * .1, y = .035 - Math.floor(i / 3) * .072; K.button(x, y, .058, .034, [E.lOn, E.none, E.none, E.lRed, E.lYellow, E.lGreen][i], [0x3f8fe0, 0xe6b420, 0xe9e6da, 0xe6261a, 0xffc21a, 0x22d04a][i], W(t, 90, 44, '#101010', ['#9cc8ff', '#ffe07a', '#f0eee4', '#ff9a90', '#ffe07a', '#9bf0ac'][i])); });
    K.mushroom(m, 0, -.115, .036); K.label(.095, -.115, .1, .02, W('EMERGENCIA', 150, 28, '#ffffff', '#b01810'), E.dial, .023);
  });
  // retrofitted information display and radio telephone
  K.panel(.86, cy + .06, cz - .03, .5, -.3, m => {
    K.screen(m, 0, .02, .27, .17, 432, (g, w, h, s) => {
      g.fillStyle = '#06140c'; g.fillRect(0, 0, w, h); const G = '#7dffa8'; text(g, s.line, 14, 34, 38, G, { a: 'left', w: 800 }); text(g, s.clock, w - 14, 34, 38, G, { a: 'right', w: 700 }); g.fillStyle = '#2f7a4c'; g.fillRect(12, 60, w - 24, 3);
      text(g, 'PRÓXIMA', 14, 88, 22, '#4fc27a', { a: 'left' }); text(g, s.nextStation, 14, 126, 40, '#dcffe6', { a: 'left', w: 700, max: w - 28 }); text(g, s.distance >= 1000 ? `${(s.distance / 1000).toFixed(1)} km` : `${Math.max(0, Math.round(s.distance / 10) * 10)} m`, 14, 178, 40, G, { a: 'left', w: 700 });
      text(g, 'LÍM', w - 118, 178, 24, '#4fc27a', { a: 'right' }); text(g, String(Math.round(s.limit)), w - 14, 178, 50, s.speed > s.limit + 2 ? '#ff5a4a' : '#dcffe6', { a: 'right', w: 800 }); text(g, `Dest. ${s.destination}`, 14, 232, 26, '#4fc27a', { a: 'left', max: w - 28 });
    });
  });
  o.at(1.14, cy + .02, cz, () => { o.rbox(0, 0, 0, .13, .3, .09, .02, black, 2); o.rbox(-.02, .02, .06, .05, .24, .04, .018, st(0x222427, .4, 0, E.cab), 2); for (const y of [-.09, .13]) o.rbox(-.02, y, .055, .06, .055, .055, .02, st(0x222427, .4, 0, E.cab), 2); for (let i = 0; i < 9; i++) o.cbox(.035 - (i % 3) * .001 + (i % 3) * .013, .06 - Math.floor(i / 3) * .02, .047, .009, .013, .006, C.alu); }, -.5, -.25);
  o.tube([[1.12, cy - .14, cz + .08], [1.18, cy - .3, cz + .2], [1.06, cy - .34, cz + .22], [1.2, cy - .18, cz + .1]], .008, C.rubber, 5, 14);
  // master controller pedestal right of the driver: pull back to brake, push for power
  const lv = new THREE.Group(), LX = DX + .55, LZ = zB + .02, LY = yB + .03; lv.position.set(LX, LY - .06, LZ);
  o.rbox(LX, yB + .02, LZ + .02, .15, .09, .3, .03, black, 3); K.d.quad([LX + .025, yB + .067, LZ + .16], [LX + .07, yB + .067, LZ + .16], [LX + .07, yB + .067, LZ - .12], [LX + .025, yB + .067, LZ - .12], st(0xffffff, .5, 0, E.dial), A.add(48, 256, (g, w, h) => { g.fillStyle = '#15161a'; g.fillRect(0, 0, w, h); ['T4', 'T3', 'T2', 'T1', '0', 'F1', 'F2', 'F3', 'E'].forEach((t, i) => text(g, t, w / 2, 16 + i * 28, 20, i < 4 ? '#6fe08a' : i === 4 ? '#fff' : i === 8 ? '#ff5a48' : '#ffc04a', { w: 700 })); }));
  const lb = new Build(); lb.rod([-.02, .02, 0], [-.02, .22, 0], .012, C.steel, 8); lb.rbox(-.02, .25, 0, .13, .04, .045, .018, st(0x0f1011, .35, 0, E.cab), 3); lb.cyl(-.02, .272, 0, .016, .014, 'y', st(0xc22418, .4, 0, E.cab), 10); const lm = new THREE.Mesh(lb.geometry(), uber(u)); lv.add(lm); K.group.add(lv);
  K.hit(new THREE.Matrix4(), -.02, .2, 0, .2, .26, .2, 'lever', lv);
  // direct brake valve on the left, reverser
  o.cyl(DX - .5, yB + .03, zB + .08, .045, .08, 'y', black, 14); o.rod([DX - .5, yB + .08, zB + .08], [DX - .4, yB + .1, zB + .14], .013, C.steel, 8); o.cyl(DX - .39, yB + .105, zB + .145, .02, .05, 'y', black, 10);
  // timetable holder with working sheet
  { const r = A.add(180, 250, (g, w, h) => { g.fillStyle = '#f3f1e6'; g.fillRect(0, 0, w, h); text(g, 'LIBRO HORARIO', w / 2, 16, 15, '#222', { w: 800 }); for (let i = 0; i < 15; i++) { g.fillStyle = i % 2 ? '#e4e1d2' : '#f3f1e6'; g.fillRect(6, 30 + i * 14, w - 12, 14); text(g, ['Alcalá', 'La Garena', 'Torrejón', 'S. Fernando', 'Coslada', 'Vicálvaro', 'Sta. Eugenia', 'Vallecas', 'El Pozo', 'Asamblea', 'Atocha', 'Recoletos', 'N. Minist.', 'Chamartín', 'Fuencarral'][i], 12, 37 + i * 14, 11, '#222', { a: 'left' }); text(g, `8:${String(2 + i * 3).padStart(2, '0')}`, w - 12, 37 + i * 14, 11, '#222', { a: 'right' }); } });
    K.panel(DX - .04, yB + .04, zB + .1, 1.25, 0, () => { o.rbox(0, 0, -.004, .2, .26, .008, .003, black, 1); K.label(0, 0, .18, .24, r, E.cab, .002); }); }
  // overhead: blind, ventilation, speaker, cab lamp; side blind and clothes hook detail
  o.cyl(0, 3.03, F + .33, .03, 2.0, 'x', st(0xb8b5a6, .8, 0, E.cab), 10); o.box(-1.0, 2.965, F + .33, 0, 3.03, F + .334, st(0x9c9a8c, .9, 0, E.cab)); o.rbox(-.5, 2.96, F + .333, 1.0, .018, .018, .006, C.alu, 1);
  o.rbox(.45, 3.42, F + .95, .5, .1, .3, .03, wall2, 2); for (let i = 0; i < 6; i++) o.cbox(.45, 3.366, F + .84 + i * .04, .4, .006, .014, C.dark);
  o.rbox(-.45, 3.6, F + 1.25, .5, .05, .16, .02, st(0xffffff, .4, 0, E.cab), 2);
  // bulkhead equipment cupboards and seat
  o.box(.55, FL, BULK - .32, 1.3, 2.9, BULK - .04, wall); o.box(-1.3, FL, BULK - .16, -.55, 2.9, BULK - .04, wall); for (const x of [.74, 1.11]) o.cbox(x, 2.05, BULK - .325, .34, 1.5, .012, st(0xb5b2a4, .65, 0, E.cab));
  driverSeat(o, DX, FL, F + 1.62, st(0x2f3644, .85, 0, E.cab), .62);
  K.finish();
  const wipers = [[-.66, .5], [.36, .5]].map(([uu]) => { const g = new THREE.Group(); g.applyMatrix4(wiperPose(nose446, uu, P.vy(2.24))); const m = new THREE.Mesh(wiper(nose446, uu, 0, .55, .6, 0).geometry(), lm.material); g.add(m); g.userData = { rest: -1.42, sweep: 1.9 }; m.rotation.z = -1.42; return g; });
  return { group: K.group, wipers, update(dt: number, s: CabState) { K.tick(dt, s); lv.rotation.x += (-(s.emergency ? -1.15 : s.lever) * .5 - lv.rotation.x) * Math.min(1, dt * 10); } };
}
