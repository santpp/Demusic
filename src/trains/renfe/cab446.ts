// Driver's cab of the 446: late-1980s desk with analogue dials, lamp rows and rotary switches.
import * as THREE from 'three';
import type { CabAction, CabState, Quality } from '../../types';
import { Build, E, lin, st, text, uber, type Uni } from './kit';
import { CabKit, dialFace, lampSty, driverSeat, offset, shelf, wiper, wiperPose, type Cab } from './cabkit';
import { C, sideSurf } from './parts';
import { U446, cabWin446, geo446, nose446, prof446, screen446 } from './s446';

export function cab446(u: Uni, q: Quality): Cab {
  const K = new CabKit(u, q, q === 'low' ? .9 : q === 'medium' ? 1.2 : 1.5), { FRONT: F, ZB, BULK, FL } = geo446, o = K.o, P = prof446, DX = -.42;
  const wall = st(0xc9c6b8, .7, 0, E.cab), wall2 = st(0x8f8d83, .75, 0, E.cab), desk = st(0x55595a, .75, 0, E.cab), top = st(0x26282a, .85, 0, E.cab), face = st(0x3a3d3f, .65, 0, E.cab), black = st(0x141517, .6, 0, E.cab);
  // lining: nose, sides, roof, bulkhead, floor
  const vs = [...lin(P.vy(FL), P.vy(3.3), 12), ...lin(P.vy(3.3), P.len, q === 'high' ? 20 : 8)], hs = [screen446, cabWin446(-1), cabWin446(1)];
  const col = (v: number) => { const y = P.at(v)[1]; return y < 2.2 ? wall2 : wall; };
  const inner = (S: typeof nose446, out: 1 | -1) => offset(S, out, -.07);
  o.patch(inner(nose446, -1), lin(-U446, U446, q === 'high' ? 72 : 30), vs, { holes: hs, out: -1, flip: true, style: (_u, v) => col(v) });
  for (const s of [-1, 1] as const) o.patch(inner(sideSurf(P, s), s > 0 ? -1 : 1), [ZB - .12, BULK], vs, { out: s > 0 ? -1 : 1, flip: true, style: (_z, v) => col(v) });
  for (const h of hs) o.ring(nose446, h, { in: .025, off: -.055 }, { in: -.05, off: -.076 }, C.dark, -1, 5, 3);
  shelf(o, offset(nose446, -1, -.07), U446, P.vy(FL + .02), FL + .01, ZB, .02, st(0x3b3e40, .9, 0, E.cab), 24); o.quad([-1.41, FL + .01, BULK], [1.41, FL + .01, BULK], [1.41, FL + .01, ZB], [-1.41, FL + .01, ZB], st(0x3b3e40, .9, 0, E.cab));
  // desk: shelf, tilted instrument panel, writing ledge, knee panel
  const yT = 2.3, zT = F + .44, tilt = .73, LEN = .42, cy = yT - Math.cos(tilt) * LEN / 2, cz = zT + Math.sin(tilt) * LEN / 2, yB = yT - Math.cos(tilt) * LEN, zB = zT + Math.sin(tilt) * LEN;
  shelf(o, offset(nose446, -1, -.07), U446, P.vy(2.26), yT, zT, .06, top, q === 'high' ? 60 : 24); o.rbox(0, yT + .004, zT - .02, 2.44, .035, .07, .015, black, 3, 0, 0, 0);
  K.panel(0, cy, cz, tilt, 0, () => { o.box(-1.24, -LEN / 2, -.12, 1.24, LEN / 2, 0, face); });
  o.rbox(0, yB - .03, zB + .13, 2.72, .06, .32, .025, desk, 2); o.box(-1.36, FL, zB - .1, 1.36, yB - .05, zB + .06, wall2); o.box(-1.36, FL, zB + .06, -1.02, yB - .06, zB + .28, face); o.box(.3, FL, zB + .06, 1.36, yB - .06, zB + .28, face);
  const A = K.atlas;
  const el = (s: CabState) => s.sys.battery ? 1 : 0; // electric gauges fall to zero without the battery; air gauges are mechanical
  K.panel(DX, cy, cz, tilt, 0, m => {
    const spd = dialFace(A, { px: 300, max: 120, step: 20, minor: 5, label: 'km/h', red: 100 }), man = dialFace(A, { max: 12, step: 2, minor: .5, label: 'bar', sub: 'T.F.A. / T.D.P.', num: .1 }), cyl = dialFace(A, { max: 6, step: 1, minor: .25, label: 'bar', sub: 'CILINDROS', num: .1 });
    const kv = dialFace(A, { max: 4, step: 1, minor: .2, label: 'kV', sub: 'LÍNEA', num: .11, red: 3.6 }), amp = dialFace(A, { max: 600, step: 200, minor: 50, label: 'A', sub: 'TRACCIÓN', num: .1 }), br = dialFace(A, { max: 600, step: 200, minor: 50, label: 'A', sub: 'FRENO', num: .1 });
    for (const [x, r] of [[0, .1], [-.185, .068], [-.335, .068], [.185, .068], [.335, .068], [.485, .068]] as [number, number][]) {
      o.rbox(x,.02,.002,r*2.35,r*2.35,.012,.012,black,2);
      const trim = st(0x87847a,.42,.42,E.cab);
      o.geo(new THREE.TorusGeometry(r*1.1,.003,4,q === 'low' ? 20 : 36),trim,x,x===0?.03:.02,.011);
      for(const d of [-1,1]) for(const k of [-1,1])
        o.cyl(x+d*r*.94,.02+k*r*.95,.009,.004,.005,'z',trim,6);
    }
    K.dial(m, 0, .03, .1, spd, [{ val: s => el(s) * s.speed / 120 }]); K.dial(m, -.185, .02, .066, cyl, [{ val: s => s.brakeCyl / 6 }]);
    K.dial(m, -.335, .02, .066, man, [{ val: s => s.brakePipe / 12 }, { val: s => s.sys.mainRes / 12 }]); K.dial(m, .185, .02, .066, kv, [{ val: s => s.lineVolts / 4000 }]);
    K.dial(m, .335, .02, .066, amp, [{ val: s => s.lineVolts && s.sys.breaker ? Math.max(0, s.effort) * .8 : 0 }]); K.dial(m, .485, .02, .066, br, [{ val: s => el(s) && s.sys.dynamic && s.speed > 8 ? Math.max(0, -s.effort) * .8 : 0 }]);
    // indicator strip along the top edge: each lamp follows one system
    const lamps: [string, number, number][] = [['PUERTAS', E.lLocked, 0x2fbf4a], ['TRACCIÓN', E.lTrac, 0x35c14f], ['FRENO', E.lBrk, 0xffb020], ['F. ESTAC.', E.lPark, 0xe6261a], ['EMERG.', E.lEmg, 0xe6261a], ['H. MUERTO', E.lPedal, 0xe6261a], ['PANTÓGR.', E.lPan, 0x2fbf4a], ['DISYUNT.', E.lBrkr, 0x2fbf4a], ['COMPR.', E.lCompR, 0xf0ead8], ['PATINAJE', E.lSlip, 0xffa31a], ['FAROS', E.lHead, 0x3f8fe0], ['COLA', E.lTail, 0xe6261a]];
    lamps.forEach(([t, k, c], i) => { const x = -.4 + i * .083; o.rbox(x, .162, .004, .076, .046, .01, .004, black, 1); o.rbox(x, .172, .01, .06, .018, .01, .003, lampSty(k, c), 1); K.legend(t, x, .1495, .07, .016, '#e8e8e4', '#141517', E.dial, .0095); });
    const row: [string, CabAction, number, number][] = [['PANTÓGRAFO', 'panto', E.lPan, 0x2fbf4a], ['DISYUNTOR', 'breaker', E.lBrkr, 0x2fbf4a], ['COMPRESOR', 'compressor', E.lComp, 0xf0ead8], ['F. ESTAC.', 'parking', E.lPark, 0xe6261a], ['F. ELÉCTR.', 'dynamic', E.lDyn, 0x2fbf4a], ['VEL. FIJA', 'cruise', E.lCruise, 0x3f8fe0], ['ARENA', 'sand', E.lSand, 0xffb020]];
    row.forEach(([t, a, k, c], i) => K.cap(m, -.4 + i * .128, -.112, .078, .042, t, a, k, c));
  });
  // Ribbed knee grille, controller gate and demister rail.
  for(let i=0;i<16;i++) o.cbox(DX,yB-.14-i*.025,zB+.068,.91,.012,.018,top);
  for(let i=0;i<18;i++) o.cbox(-1.09+i*.126,yT+.024,zT-.025,.083,.005,.018,black);
  // left wing: doors, horns, dead-man button, light and wiper selectors
  K.panel(-1.05, cy, cz, tilt, 0, m => {
    o.rbox(0, .012, -.004, .4, .37, .012, .012, black, 2); const Y = '#e9b04a';
    K.push(m, -.127, .145, .112, .06, 'PUERTAS\nIZQDA', 'doorsL', { led: E.lDoorL, color: 0xff9a1a, cap: Y }); K.push(m, 0, .145, .112, .06, 'CERRAR\nPUERTAS', 'doorsClose', { led: E.lLocked }); K.push(m, .127, .145, .112, .06, 'PUERTAS\nDCHA', 'doorsR', { led: E.lDoorR, color: 0xff9a1a, cap: Y });
    K.push(m, -.127, .06, .112, .06, 'BOCINA\nAGUDA', 'horn'); K.push(m, 0, .06, .112, .06, 'BOCINA\nGRAVE', 'hornLow'); K.push(m, .127, .06, .112, .06, 'HOMBRE\nMUERTO', 'pedal', { led: E.lPedal, color: 0xff3020 });
    K.rotary(m, -.127, -.075, .024, 'FAROS', ['0', 'CR', 'LG'], y => y.head, 'lights'); K.rotary(m, 0, -.075, .024, 'LIMPIAPARABR.', ['0', '1', '2'], y => y.wipers, 'wipers'); K.rotary(m, .127, -.075, .024, 'LUZ SALÓN', ['0', '½', '1'], y => y.saloon, 'saloon');
  });
  // right wing: ASFA, vigilance, announcements, emergency stop
  K.panel(.47, cy + .022, cz + .026, tilt, -.12, m => {
    o.rbox(0, .02, -.012, .36, .38, .03, .012, st(0x33363a, .6, 0, E.cab), 2); K.legend('ASFA', 0, .19, .12, .024, '#ffffff', '#1c1e21', E.dial, .005);
    for (const [i, k, c] of [[0, E.lGreen, 0x22d04a], [1, E.lYellow, 0xffc21a], [2, E.lRed, 0xff2a18]] as [number, number, number][]) K.round(-.115 + i * .115, .145, .022, k, c, .02);
    K.push(m, -.115, .078, .1, .05, 'CONEXIÓN', 'asfa', { led: E.lAsfa }); K.push(m, 0, .078, .1, .05, 'RECONOC.', 'asfaAck', { led: E.lAck, color: 0xffc21a }); K.push(m, .115, .078, .1, .05, 'REARME', 'rearm', { led: E.lRearm, color: 0xff3020 });
    K.push(m, -.115, .004, .1, .05, 'VIGILANCIA', 'vigilance', { led: E.lVig }); K.push(m, 0, .004, .1, .05, 'AVISO\nPARADA', 'announce'); K.push(m, .115, .004, .1, .05, 'AVISO\nPUERTAS', 'announceDoors');
    K.mushroom(m, .0, -.095, .038); K.legend('EMERGENCIA', .115, -.095, .1, .02, '#ffffff', '#b01810', E.dial, .005);
  });
  // retrofitted information display and radio telephone
  K.panel(.93, cy + .06, cz - .03, .5, -.3, m => {
    K.screen(m, 0, .02, .27, .17, 432, (g, w, h, s) => {
      g.fillStyle = '#06140c'; g.fillRect(0, 0, w, h); const G = '#7dffa8'; text(g, s.line, 14, 34, 38, G, { a: 'left', w: 800 }); text(g, s.clock, w - 14, 34, 38, G, { a: 'right', w: 700 }); g.fillStyle = '#2f7a4c'; g.fillRect(12, 60, w - 24, 3);
      text(g, 'PRÓXIMA', 14, 88, 22, '#4fc27a', { a: 'left' }); text(g, s.nextStation, 14, 126, 40, '#dcffe6', { a: 'left', w: 700, max: w - 28 }); text(g, s.distance >= 1000 ? `${(s.distance / 1000).toFixed(1)} km` : `${Math.max(0, Math.round(s.distance / 10) * 10)} m`, 14, 178, 40, G, { a: 'left', w: 700 });
      text(g, 'LÍM', w - 118, 178, 24, '#4fc27a', { a: 'right' }); text(g, String(Math.round(s.limit)), w - 14, 178, 50, s.speed > s.limit + 2 ? '#ff5a4a' : '#dcffe6', { a: 'right', w: 800 }); text(g, `Dest. ${s.destination}`, 14, 232, 26, '#4fc27a', { a: 'left', max: w - 28 });
    });
  });
  o.at(1.2, cy + .02, cz, () => { o.rbox(0, 0, 0, .13, .3, .09, .02, black, 2); o.rbox(-.02, .02, .06, .05, .24, .04, .018, st(0x222427, .4, 0, E.cab), 2); for (const y of [-.09, .13]) o.rbox(-.02, y, .055, .06, .055, .055, .02, st(0x222427, .4, 0, E.cab), 2); for (let i = 0; i < 9; i++) o.cbox(.035 - (i % 3) * .001 + (i % 3) * .013, .06 - Math.floor(i / 3) * .02, .047, .009, .013, .006, C.alu); }, -.5, -.25);
  o.tube([[1.17, cy - .14, cz + .08], [1.2, cy - .3, cz + .2], [1.06, cy - .34, cz + .22], [1.2, cy - .18, cz + .1]], .008, C.rubber, 5, 14);
  K.hit(new THREE.Matrix4(), 1.17, cy + .04, cz + .05, .18, .32, .16, 'announce');
  // master controller pedestal right of the driver: pull back to brake, push for power
  const lv = new THREE.Group(), LX = DX + .56, LZ = zB + .02, LY = yB + .03; lv.position.set(LX, LY - .06, LZ);
  o.rbox(LX, yB + .02, LZ + .02, .15, .09, .3, .03, black, 3); K.d.quad([LX + .025, yB + .067, LZ + .16], [LX + .07, yB + .067, LZ + .16], [LX + .07, yB + .067, LZ - .12], [LX + .025, yB + .067, LZ - .12], st(0xffffff, .5, 0, E.dial), A.add(48, 256, (g, w, h) => { g.fillStyle = '#15161a'; g.fillRect(0, 0, w, h); ['T4', 'T3', 'T2', 'T1', '0', 'F1', 'F2', 'F3', 'E'].forEach((t, i) => text(g, t, w / 2, 16 + i * 28, 20, i < 4 ? '#6fe08a' : i === 4 ? '#fff' : i === 8 ? '#ff5a48' : '#ffc04a', { w: 700 })); }));
  for(let i=0;i<10;i++) o.cbox(LX-.057,yB+.067,LZ-.085+i*.024,.022,.005,.003,i===4?C.steel:wall2);
  const lb = new Build(); lb.rod([-.02, .02, 0], [-.02, .22, 0], .012, C.steel, 8); lb.rbox(-.02, .25, 0, .13, .04, .045, .018, st(0x0f1011, .35, 0, E.cab), 3); const lm = new THREE.Mesh(lb.geometry(), uber(u)); lv.add(lm); K.group.add(lv);
  K.hit(new THREE.Matrix4(), -.02, .25, 0, .17, .1, .12, 'lever', lv);
  // reverser: drum with a handle that swings to forward, neutral or reverse
  { const x = DX - .48, z = zB + .185, h = new Build(); o.cyl(x, yB + .012, z, .046, .03, 'y', black, 24); h.cyl(0, .022, 0, .034, .03, 'y', C.darkSteel, 20); h.rod([0, .025, 0], [0, .035, -.07], .011, C.steel, 8); h.rbox(0, .04, -.085, .034, .034, .05, .014, black, 2);
    K.mover(h, new THREE.Matrix4().makeTranslation(x, yB + .02, z), (m, s, k) => { m.rotation.y += (-.75 + (1 - s.sys.reverser) * .75 - m.rotation.y) * k; }); K.d.with(new THREE.Matrix4().makeTranslation(x, yB + .001, z).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2)), () => { for (const [t, a] of [['AD', -.75], ['0', 0], ['AT', .75]] as [string, number][]) K.legend(t, -Math.sin(a) * .108, Math.cos(a) * .108, .034, .022, '#f4f4f0', '#1a1c1e', E.dial, .002); K.legend('INVERSOR', 0, -.075, .1, .02, '#f4f4f0', '#1a1c1e', E.dial, .002); });
    K.hit(new THREE.Matrix4(), x, yB + .08, z - .02, .2, .16, .24, 'reverser'); }
  K.panel(-1.19, yB + .034, zB + .13, 1.35, .1, () => K.sheet(.17, .24));
  K.pedal(DX, FL + .1, F + 1.12);
  // overhead panel above the windscreen
  K.panel(DX, 3.33, F + 1.0, -.7, 0, m => {
    o.rbox(0, 0, -.06, .86, .17, .12, .02, st(0x3a3d3f, .65, 0, E.cab), 2); o.rbox(0, 0, -.001, .82, .14, .006, .008, black, 1);
    K.rotary(m, -.33, -.004, .024, 'BATERÍA', ['0', 'I'], y => y.battery ? 1 : 0, 'battery', 1.1);
    ([['LUZ CABINA', 'cabLight', E.lCab], ['LUZ PUPITRE', 'deskLight', E.lDesk], ['LUCES COLA', 'tail', E.lTail], ['CLIMA', 'climate', E.lClim]] as [string, CabAction, number][]).forEach(([t, a, k], i) => K.cap(m, -.165 + i * .165, .012, .08, .046, t, a, k, a === 'tail' ? 0xe6261a : 0xf0ead8));
  });
  for (const x of [-.36, .36]) o.box(DX + x - .02, 3.38, F + 1.0, DX + x + .02, 3.75, F + 1.04, wall2);
  // overhead: blind, ventilation, speaker, cab lamp; side blind and clothes hook detail
  o.cyl(0, 3.115, F + .7, .025, 2.0, 'x', st(0xb8b5a6, .8, 0, E.cab), 10); o.box(-1.0, 3.03, F + .7, 0, 3.1, F + .704, st(0x9c9a8c, .82, 0, E.cab)); o.rbox(-.5, 3.025, F + .703, 1.0, .018, .018, .006, C.alu, 1);
  o.rbox(.45, 3.42, F + .95, .5, .1, .3, .03, wall2, 2); for (let i = 0; i < 6; i++) o.cbox(.45, 3.366, F + .84 + i * .04, .4, .006, .014, C.dark);
  o.rbox(-.45, 3.6, F + 1.25, .5, .05, .16, .02, st(0xffffff, .4, 0, E.tube), 2);
  // bulkhead equipment cupboards and seat
  o.box(.55, FL, BULK - .32, 1.3, 2.9, BULK - .04, wall); o.box(-1.3, FL, BULK - .16, -.55, 2.9, BULK - .04, wall); for (const x of [.74, 1.11]) o.cbox(x, 2.05, BULK - .325, .34, 1.5, .012, st(0xb5b2a4, .65, 0, E.cab));
  driverSeat(o, DX, FL, F + 1.62, st(0x2f3644, .85, 0, E.cab), .62);
  K.finish();
  const wipers = [[-.66, .5], [.36, .5]].map(([uu]) => { const g = new THREE.Group(); g.applyMatrix4(wiperPose(nose446, uu, P.vy(2.24))); const m = new THREE.Mesh(wiper(nose446, uu, 0, .55, .6, 0).geometry(), lm.material); g.add(m); g.userData = { rest: -1.42, sweep: 1.9 }; m.rotation.z = -1.42; return g; });
  return { group: K.group, wipers, update(dt: number, s: CabState) { K.tick(dt, s); lv.rotation.x += (-(s.emergency ? -1.15 : s.lever) * .5 - lv.rotation.x) * Math.min(1, dt * 10); } };
}
