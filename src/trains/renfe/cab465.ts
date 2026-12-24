// Driver's cab of the Civia: central seat, wide wrap-around desk with three colour displays.
import * as THREE from 'three';
import type { CabAction, CabState, Quality } from '../../types';
import { CabKit, dialFace, lampSty, driverSeat, offset, shelf, wiper, wiperPose, type Cab } from './cabkit';
import { cabDoorWinCivia, civiaGeo, noseCivia, screenCivia, sideWinCivia } from './civia465';
import { Build, E, lin, st, text, uber, type Uni } from './kit';
import { C } from './parts';

export function cab465(u: Uni, q: Quality): Cab {
  const K = new CabKit(u, q), { FRONT: F, ZB, FL, P, U } = civiaGeo, o = K.o, hi = q !== 'low', XH = q === 'high';
  const wall = st(0xc9cdcf, .6, 0, E.cab), wall2 = st(0x6f757a, .75, 0, E.cab), desk = st(0x4a5257, .75, 0, E.cab), cowl = st(0x1d2022, .82, 0, E.cab), black = st(0x121416, .55, 0, E.cab), panel = st(0x2b2f33, .65, 0, E.cab), alu = st(0xaeb2b5, .35, .6, E.cab);
  const holes = [screenCivia, sideWinCivia(1), sideWinCivia(-1), cabDoorWinCivia(1), cabDoorWinCivia(-1)], IN = offset(noseCivia, -1, -.07);
  o.patch(IN, lin(-U + .02, U - .02, XH ? 110 : hi ? 56 : 28), [...lin(P.vy(FL), P.vy(3.3), XH ? 22 : 12), ...lin(P.vy(3.3), P.len, XH ? 22 : 9)], { holes, out: -1, flip: true, style: (a, v) => { const y = P.at(v)[1]; return y < 2.1 ? wall2 : wall; } });
  for (const h of holes) o.ring(noseCivia, h, { in: .02, off: -.05 }, { in: -.04, off: -.076 }, C.dark, -1, 6, 6);
  shelf(o, IN, U - .05, P.vy(FL + .02), FL, ZB, .02, st(0x3a3f44, .9, 0, E.cab), 30);
  // Laid out after the real desk: a dark binnacle curved round the driver, and a flat table with the lit buttons and the levers.
  shelf(o, IN, U, P.vy(2.2), 2.2, F + 1.3, .3, cowl, XH ? 80 : 30);
  if (hi) for (let i = 0; i < 26; i++) o.cbox(-.95 + i * .076, 2.204, F + .72, .05, .006, .014, C.dark); // demister slots
  const A = K.atlas, bez = st(0x101214, .5, 0, E.cab), blue = st(0x1f5fae, .5, 0, E.cab), R = 1.25, tilt = .4, HB = .35, screw = (x: number, y: number) => { if (hi) o.cyl(x, y, .002, .0045, .004, 'z', C.steel, 8); };
  /** One face of the binnacle, given by its place along the curve and its width. */
  const face = (arc: number, w: number, f: (m: THREE.Matrix4) => void) => { const a = arc / R; K.panel(Math.sin(a) * R, 2.265, F + 2.53 - Math.cos(a) * R, tilt, -a, m => { o.rbox(0, -.005, -.05, w + .035, HB + .01, .1, .012, panel, 3); o.rbox(0, HB / 2 + .012, -.03, w + .06, .034, .19, .016, cowl, 4); for (const x of [-1, 1]) for (const y of [-1, 1]) screw(x * (w / 2 - .008), y * (HB / 2 - .014)); f(m); }); };
  const keys = (n: number, x0: number, y0: number, dx: number, dy: number, w = .017) => { if (!hi) return; for (let i = 0; i < n; i++) { o.rbox(x0 + i * dx, y0 + i * dy, .012, w, w * .86, .012, .003, st(0x24282c, .45, 0, E.cab), 1); o.cbox(x0 + i * dx, y0 + i * dy, .0185, w * .5, w * .1, .001, st(0xcfd4d8, .5, 0, E.dial)); } };
  // train radio and the two electrical gauges
  face(-.64, .5, m => {
    o.rbox(-.075, 0, .004, .32, .25, .022, .008, st(0x2f3a4a, .5, 0, E.cab), 2); K.screen(m, -.075, .083, .2, .036, 420, (g, w, h, s) => { g.fillStyle = '#04170d'; g.fillRect(0, 0, w, h); text(g, `MOD:N ${s.line} ${s.clock}`, w / 2, h / 2 + 2, 42, '#46ff9a', { w: 700, max: w - 16 }); }, black, .008);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) { if (c === 5 && r > 0) continue; const red = c === 5; o.rbox(-.2 + c * .031, .032 - r * .032, .018, .024, .02, .012, .003, st(red ? 0xd8322a : c > 5 ? 0xe9d9c2 : 0xe6e8e6, .5, 0, E.cab), 1); if (hi && !red) K.legend(c < 5 ? String((r * 5 + c) % 10) : 'ABCDEFGHIJKL'[r * 3 + c - 6], -.2 + c * .031, .032 - r * .032, .015, .014, '#26323c', c > 5 ? '#e9d9c2' : '#e6e8e6', E.dial, .0245); } K.hit(m, -.075, 0, .02, .32, .25, .05, 'announce');
    const kv = dialFace(A, { px: 240, max: 4, step: 1, minor: .2, label: 'kV', sub: 'CATENARIA', num: .1 }), bt = dialFace(A, { px: 240, max: 120, step: 20, minor: 10, label: 'V', sub: 'BATERÍA', num: .085 }); o.rbox(.17, 0, .003, .125, .27, .016, .008, black, 2); K.dial(m, .17, .066, .048, kv, [{ val: s => s.lineVolts / 4000 }]); K.dial(m, .17, -.066, .048, bt, [{ val: s => s.sys.battery ? (s.sys.breaker ? .63 : .57) : 0 }]);
  });
  face(-.195, .36, m => { K.screen(m, 0, 0, .28, .262, 600, speedo, bez, .022); });
  // ASFA Digital: display above, its buttons and repeater lamps below
  face(.155, .32, m => {
    o.rbox(.0, .062, .003, .285, .196, .018, .006, blue, 2); K.screen(m, .012, .064, .165, .15, 460, asfaPanel, black, .005); for (const x of [-.13, .13]) for (const y of [-.025, .148]) screw(x, y); for (let i = 0; i < 3; i++) o.cyl(-.112, .125 - i * .05, .017, .0095, .014, 'z', C.dark, 14); o.rbox(.125, .085, .012, .022, .07, .012, .003, C.dark, 1);
    o.rbox(0, -.1, .003, .285, .1, .018, .006, blue, 2); ([[E.lGreen, 0x22d04a], [E.lYellow, 0xffc21a], [E.lRed, 0xff2a18]] as const).forEach(([k, c], i) => o.at(-.122, -.072 - i * .028, .01, () => o.cyl(0, 0, .004, .0085, .008, 'z', lampSty(k, c), 12)));
    ([['ALARMA', 'asfaAck', E.lAck, 0xffc21a], ['REARME', 'rearm', E.lRearm, 0xff3020], ['CONEX.', 'asfa', E.lAsfa, 0x3ee06a], ['VIGIL.', 'vigilance', E.lVig, 0x3ee06a]] as [string, CabAction, number, number][]).forEach(([t, a, k, c], i) => { const x = -.07 + i * .061; o.rbox(x, -.091, .016, .046, .046, .014, .006, st(0xe8e6de, .45, 0, E.cab), 2); K.legend(t, x, -.098, .04, .018, '#1a2230', '#e8e6de', E.dial, .0235); o.rbox(x, -.076, .0235, .026, .006, .003, .0015, lampSty(k, c), 1); K.hit(m, x, -.095, .02, .062, .09, .05, a); });
  });
  // power and brake buttons beside the train management display
  face(.595, .52, m => {
    ([['DISYUNTOR', 'breaker', E.lBrkr, 0xff3a2a], ['PANTÓGRAFO', 'panto', E.lPan, 0x2fd060], ['F. ESTAC.', 'parking', E.lPark, 0xff3a2a], ['COMPRESOR', 'compressor', E.lComp, 0x2fd060], ['LUZ COLA', 'tail', E.lTail, 0xff3a2a], ['CLIMA', 'climate', E.lClim, 0x2fd060], ['PRÓX. PARADA', 'announce', null, 0x2a62d8], ['AVISO CIERRE', 'announceDoors', null, 0xc9302a]] as [string, CabAction, number | null, number][]).forEach(([t, a, k, c], i) => K.ring(m, -.212 + (i % 2) * .076, .125 - (i >> 1) * .079, .0165, t, a, k, c));
    K.screen(m, .098, .0, .262, .222, 620, tcms, bez, .03); keys(9, -.012, .136, .0275, 0); keys(9, -.012, -.136, .0275, 0); keys(6, .247, .085, 0, -.034);
  });
  // air gauges and platform cameras on the return of the desk
  face(1.1, .5, m => {
    const man = dialFace(A, { px: 260, max: 12, step: 2, minor: .5, label: 'bar', sub: 'DEP. / TUB.', num: .1 }), cy = dialFace(A, { px: 260, max: 6, step: 1, minor: .25, label: 'bar', sub: 'CILINDRO', num: .1 }); K.dial(m, -.178, .077, .054, man, [{ val: s => s.sys.mainRes / 12 }, { val: s => s.brakePipe / 12 }]); K.dial(m, -.178, -.067, .054, cy, [{ val: s => s.brakeCyl / 6 }]);
    o.rbox(.075, 0, .003, .33, .31, .014, .008, st(0x8d9499, .5, .3, E.cab), 2); K.screen(m, .062, .008, .25, .2, 560, cctv, bez, .012); if (hi) for (let i = 0; i < 9; i++) { o.cyl(-.045 + i * .027, -.13, .014, .009, .012, 'z', st(0x3f8fd8, .45, 0, E.cab), 12); o.rbox(.22, .1 - i * .025, .014, .016, .016, .012, .003, st(0x24282c, .45, 0, E.cab), 1); }
  });
  // table
  const TY = 2.09; o.rbox(0, TY - .035, F + 1.6, 1.5, .07, .56, .02, desk, 3); for (const s of [-1, 1]) { o.rbox(s * .86, TY - .036, F + 1.77, .86, .07, .5, .02, desk, 3, 0, s * .45); o.rbox(s * 1.04, 1.62, F + 1.8, .42, .8, .6, .05, wall2, 2, 0, s * .4); } o.rbox(0, TY - .03, F + 1.885, 1.44, .062, .04, .018, st(0x23282b, .8, 0, E.cab), 3); o.box(-1.34, FL, F + 1.2, 1.34, 2.03, F + 1.3, wall2);
  const plate = (x: number, y: number, w: number, h: number) => { o.rbox(x, y, .0012, w, h, .0024, .001, st(0xd8dad8, .4, .2, E.cab), 1); }, FLAT = Math.PI / 2;
  K.panel(0, TY + .003, F + 1.6, FLAT, 0, m => {
    // two illuminated rows: repeaters above, push buttons below
    o.rbox(.0, .142, .004, .72, .098, .012, .005, st(0xaab0b2, .4, .35, E.cab), 2);
    ([[E.lDoorL, 0xff9a1a], [E.lLocked, 0x2fd060], [E.lDoorR, 0xff9a1a], [E.lPan, 0x2fd060], [E.lBrkr, 0x2fd060], [E.lComp, 0x2fd060], [E.lPark, 0xff3020], [E.lAck, 0xffc21a], [E.lSand, 0xf2f2ea]] as const).forEach(([k, c], i) => o.at(-.31 + i * .0775, .172, .008, () => { o.cyl(0, 0, .003, .014, .006, 'z', st(0xe6e5df, .4, 0, E.cab), 16); o.cyl(0, 0, .007, .0105, .007, 'z', lampSty(k, c), 16); }));
    o.at(0, 0, .009, () => K.d.at(0, 0, .009, () => ([['V. FIJA', 'cruise', E.lCruise, 0x4aa8ff], ['F. ELÉCTR.', 'dynamic', E.lDyn, 0x2fd060], ['ARENA', 'sand', E.lSand, 0xffb020], ['LUZ CABINA', 'cabLight', E.lCab, 0xf2f2ea], ['LUZ PUPITRE', 'deskLight', E.lDesk, 0xf2f2ea], ['P. IZQDA', 'doorsL', E.lDoorL, 0xffa42a], ['CERRAR P.', 'doorsClose', E.lLocked, 0x2fd060], ['P. DCHA', 'doorsR', E.lDoorR, 0xffa42a]] as [string, CabAction, number, number][]).forEach(([t, a, k, c], i) => K.ring(m, -.305 + i * .087, .134, .0135, t, a, k, c))));
    // left hand: selectors on engraved plates, horns
    plate(-.45, .095, .125, .085); K.rotary(m, -.45, .1, .019, 'FAROS', ['0', 'CR', 'LG'], y => y.head, 'lights'); plate(-.6, .045, .125, .085); K.rotary(m, -.6, .05, .019, 'LIMPIAPARABR.', ['0', '1', '2'], y => y.wipers, 'wipers'); plate(-.44, -.02, .125, .085); K.rotary(m, -.44, -.015, .019, 'LUZ SALÓN', ['0', '½', '1'], y => y.saloon, 'saloon');
    K.ring(m, -.33, -.105, .017, 'BOCINA\nAGUDA', 'horn', null, 0xf0efe8); K.ring(m, -.43, -.125, .017, 'BOCINA\nGRAVE', 'hornLow', null, 0xf0efe8); K.ring(m, -.56, -.1, .017, 'PUERTAS\nIZQDA', 'doorsL', E.lDoorL, 0xffa42a); K.ring(m, -.66, -.07, .017, 'CERRAR', 'doorsClose', E.lLocked, 0x2fd060);
    // right hand: dead-man button, doors, parking brake
    K.ring(m, .305, -.01, .018, 'HOMBRE\nMUERTO', 'pedal', E.lPedal, 0xff3020); K.ring(m, .53, -.13, .017, 'CERRAR', 'doorsClose', E.lLocked, 0x2fd060); K.ring(m, .63, -.105, .017, 'PUERTAS\nDCHA', 'doorsR', E.lDoorR, 0xffa42a); plate(.62, .02, .125, .085); K.rotary(m, .62, .025, .023, 'F. ESTACIONAM.', ['0', 'I'], y => y.parking ? 1 : 0, 'parking', 1.1);
  });
  K.panel(-.1, TY + .03, F + 1.71, 1.36, 0, () => { o.rbox(0, 0, -.014, .25, .27, .016, .006, black, 2); K.sheet(.21, .225); });
  K.panel(.8, TY + .002, F + 1.86, FLAT, -.5, m => K.mushroom(m, 0, 0, .032));
  // reverser: a short stick with a ball, pushed forward, upright or pulled back
  { const b = new Build(), at = new THREE.Matrix4().makeTranslation(.087, TY, F + 1.67); o.cyl(.087, TY + .004, F + 1.67, .034, .01, 'y', C.dark, 20); for (let i = 0; i < 3; i++) b.cyl(0, .012 + i * .009, 0, .024 - i * .005, .01, 'y', C.rubber, 14); b.cyl(0, .045, 0, .0055, .07, 'y', C.steel, 10); b.geo(new THREE.SphereGeometry(.019, 18, 12), st(0x111315, .35, 0, E.cab), 0, .088, 0); K.mover(b, at, (p, s, k) => { p.rotation.x += (-s.sys.reverser * .38 - p.rotation.x) * k; }); K.hit(at, 0, .06, 0, .1, .13, .11, 'reverser'); K.panel(.087, TY + .001, F + 1.735, FLAT, 0, () => K.legend('AD · 0 · AT', 0, 0, .075, .015, '#eceae2', '#3a4045', E.dial, .0015)); }
  // handset on its cradle at the left, with a coiled cord
  o.at(-.93, 2.13, F + 1.86, () => { o.rbox(0, 0, 0, .09, .05, .26, .02, black, 2); o.rbox(0, .05, 0, .045, .035, .23, .016, st(0x1c1e21, .4, 0, E.cab), 2); for (const z of [-.09, .09]) o.rbox(0, .035, z, .058, .05, .05, .018, st(0x1c1e21, .4, 0, E.cab), 2); }, .1, .6);
  if (hi) { const pts: V3[] = []; for (let i = 0; i <= 60; i++) { const t = i / 60; pts.push([-.86 + t * .1 + Math.cos(i * 1.6) * .012, 2.12 - Math.sin(t * Math.PI) * .01 + Math.sin(i * 1.6) * .012, F + 1.84 - t * .16]); } o.tube(pts, .0035, C.rubber, 4, 180); }
  K.pedal(0, FL + .1, F + 1.95);
  // combined traction and brake controller at the driver's right hand
  const lv = new THREE.Group(), LX = .43, LZ = F + 1.62; lv.position.set(LX, TY - .045, LZ); o.rbox(LX, TY + .002, LZ, .11, .012, .29, .005, black, 2); o.rbox(LX, TY + .008, LZ, .024, .004, .235, .0015, C.dark, 1);
  { const r = A.add(48, 256, (g, w, h) => { g.fillStyle = '#121416'; g.fillRect(0, 0, w, h); ['100', '75', '50', '25', '0', 'F1', 'F4', 'F7', 'E'].forEach((t, i) => text(g, t, w / 2, 16 + i * 28, 19, i < 4 ? '#6fe08a' : i === 4 ? '#fff' : i === 8 ? '#ff5a48' : '#ffc04a', { w: 700 })); }); K.d.quad([LX - .05, TY + .0092, LZ + .13], [LX - .016, TY + .0092, LZ + .13], [LX - .016, TY + .0092, LZ - .13], [LX - .05, TY + .0092, LZ - .13], st(0xffffff, .5, 0, E.dial), r); }
  const lb = new Build(); lb.cyl(0, .085, 0, .009, .12, 'y', C.steel, 12); lb.cyl(0, .125, 0, .02, .02, 'y', C.dark, 18, .024); lb.geo(new THREE.CapsuleGeometry(.0195, .085, 6, 18), st(0x0e1012, .42, 0, E.cab), 0, .19, 0); for (let i = 0; i < 5; i++) lb.cyl(0, .15 + i * .017, 0, .0208, .005, 'y', C.rubber, 18); const lm = new THREE.Mesh(lb.geometry(), uber(u)); lv.add(lm); K.group.add(lv); K.hit(new THREE.Matrix4(), 0, .17, 0, .1, .18, .1, 'lever', lv);
  // overhead panel: battery, cab radio and speaker grilles
  K.panel(0, 3.5, F + 1.66, -.72, 0, m => {
    o.rbox(0, 0, -.06, 1.3, .19, .12, .025, st(0x9da2a6, .7, 0, E.cab), 3); K.rotary(m, -.39, -.004, .027, 'BATERÍA', ['0', 'I'], y => y.battery ? 1 : 0, 'battery', 1.1); o.rbox(-.2, 0, .004, .2, .11, .02, .006, black, 2); K.screen(m, -.2, .02, .13, .034, 300, (g, w, h, s) => { g.fillStyle = '#0a1a26'; g.fillRect(0, 0, w, h); text(g, `${s.clock}  21 °C`, w / 2, h / 2 + 2, 40, '#8fdcff', { w: 700 }); }, black, .005); keys(6, -.27, -.03, .028, 0);
    ([['LUZ\nCABINA', 'cabLight', E.lCab, 0xf2f2ea], ['LUZ\nPUPITRE', 'deskLight', E.lDesk, 0xf2f2ea], ['LUCES\nDE COLA', 'tail', E.lTail, 0xff3020], ['CLIMA', 'climate', E.lClim, 0xffc21a]] as [string, CabAction, number, number][]).forEach(([t, a, k, c], i) => K.ring(m, .03 + i * .115, .02, .02, t, a, k, c));
    if (hi) for (const s of [-1, 1]) for (let i = 0; i < 24; i++) o.cbox(s * (.53 + (i % 6) * .018), -.045 + (i / 6 | 0) * .03, .001, .009, .009, .002, C.dark);
  }); for (const x of [-.5, .5]) o.box(x - .03, 3.6, F + 1.7, x + .03, 3.8, F + 1.76, wall);
  // overhead: roller blind in its cassette, ventilation nozzles, reading lamp, speaker, CCTV dome
  const by = 3.37, bz = F + 1.3; o.rbox(0, by, bz, 1.9, .075, .075, .03, st(0x4a4f53, .5, 0, E.cab), 3); o.box(-.9, by - .075, bz + .02, .9, by - .02, bz + .023, st(0x25282b, .85, 0, E.cab)); o.rbox(0, by - .08, bz + .0215, 1.82, .014, .014, .005, alu, 1); o.rod([.5, by - .08, bz + .03], [.5, by - .22, bz + .035], .002, C.dark, 4);
  o.rbox(0, 3.64, F + 2.3, 1.1, .1, .8, .04, wall, 3); for (const s of [-1, 1]) { o.geo(new THREE.TorusGeometry(.05, .012, 8, 22), black, s * .36, 3.59, F + 2.02, Math.PI / 2); o.cyl(s * .36, 3.59, F + 2.02, .045, .01, 'y', C.dark, 18); } o.rbox(0, 3.588, F + 2.25, .46, .012, .12, .005, st(0xffffff, .4, 0, E.tube), 1); for (let i = 0; i < 7; i++) o.cbox(0, 3.586, F + 2.5 + i * .02, .22, .004, .009, C.dark);
  // door release and rear bulkhead: glazed partition frame, extinguisher, coat hook, seat
  const z = ZB - .04; for (const [x0, x1, y0, y1] of [[-1.34, 1.34, FL, 2.0], [-1.34, 1.34, 3.02, 3.4], [-1.34, -1.26, 2, 3.02], [1.26, 1.34, 2, 3.02], [-.44, -.36, 2, 3.02], [.36, .44, 2, 3.02]]) o.box(x0, y0, z - .02, x1, y1, z + .02, wall);
  o.cyl(-1.05, 1.6, z - .12, .075, .42, 'y', st(0xc3201a, .35, 0, E.cab), 18); o.cyl(-1.05, 1.86, z - .12, .03, .09, 'y', C.dark, 12); o.rbox(.9, 1.75, z - .12, .5, .9, .2, .03, wall2, 2);
  driverSeat(o, 0, FL, F + 2.62, st(0x2b3145, .85, 0, E.cab), .62); for (const s of [-1, 1]) { const h = sideWinCivia(s), p = IN(s * (Math.abs(h.u0 + h.u1) / 2), P.vy(2.2)); o.rbox(p[0] - s * .03, p[1], p[2], .05, .03, .5, .012, wall2, 2); }
  K.finish();
  const wipers = [.8].map(uu => { const g = new THREE.Group(); g.applyMatrix4(wiperPose(noseCivia, uu, P.vy(2.22))); const m = new THREE.Mesh(wiper(noseCivia, uu, 0, .78, .8, 0).geometry(), lm.material); g.add(m); const r = -.22; g.userData = { rest: r, sweep: 1.5 }; m.rotation.z = r; return g; });
  return { group: K.group, wipers, update(dt: number, s: CabState) { K.tick(dt, s); lv.rotation.x += (-(s.emergency ? -1.2 : s.lever) * .42 - lv.rotation.x) * Math.min(1, dt * 10); } };
}
type V3 = [number, number, number];
const dist = (d: number) => d >= 1000 ? `${(d / 1000).toFixed(1).replace('.', ',')} km` : `${Math.max(0, Math.round(d / 10) * 10)} m`;

/** Speed screen: yellow figures on a half circle, red digital readout, effort bar and driving mode, as on the real train. */
function speedo(g: CanvasRenderingContext2D, w: number, h: number, s: CabState) {
  g.fillStyle = '#020303'; g.fillRect(0, 0, w, h); const cx = w / 2, cy = h * .56, R = w * .39, M = 150, a = (v: number) => (-205 + 230 * v / M) * Math.PI / 180, y = s.sys, over = s.speed > s.limit + 2;
  for (let v = 0; v <= M; v += 10) { const t = a(v); text(g, String(v), cx + Math.cos(t) * R, cy + Math.sin(t) * R, 34, '#f4e500', { w: 700 }); }
  for (let v = 0; v <= M; v += 2) { const t = a(v), on = v <= s.speed + .5; g.strokeStyle = on ? over ? '#ff3b28' : '#f4e500' : '#4a4710'; g.lineWidth = on ? 6 : 3; g.beginPath(); g.moveTo(cx + Math.cos(t) * R * .8, cy + Math.sin(t) * R * .8); g.lineTo(cx + Math.cos(t) * R * .69, cy + Math.sin(t) * R * .69); g.stroke(); }
  const hook = (v: number, c: string) => { const t = a(Math.min(M, v)); g.fillStyle = c; g.beginPath(); g.moveTo(cx + Math.cos(t) * R * .81, cy + Math.sin(t) * R * .81); g.lineTo(cx + Math.cos(t - .05) * R * .89, cy + Math.sin(t - .05) * R * .89); g.lineTo(cx + Math.cos(t + .05) * R * .89, cy + Math.sin(t + .05) * R * .89); g.fill(); }; hook(s.limit, '#ff3b28'); if (s.target < s.limit) hook(s.target, '#ffffff'); if (y.cruise !== null) hook(y.cruise, '#48b4ff');
  g.strokeStyle = '#e02318'; g.lineWidth = 5; g.strokeRect(cx - 62, cy - 86, 124, 78); text(g, String(Math.round(s.speed)), cx, cy - 45, 66, over ? '#ff5a46' : '#ff3024', { w: 800 }); text(g, 'Km/h', cx, cy + 22, 36, '#28a0ff', { w: 700 });
  g.strokeRect(cx - 105, cy + 52, 210, 34); g.fillStyle = s.effort >= 0 ? '#35d062' : '#ffb02e'; g.fillRect(cx, cy + 58, 98 * s.effort, 22); g.fillStyle = '#fff'; g.fillRect(cx - 1.5, cy + 54, 3, 30); g.fillStyle = '#7fd0ff'; g.fillRect(cx + 98 * s.lever - 3, cy + 48, 6, 42);
  text(g, 'MODO COND', cx, cy + 116, 34, '#28a0ff', { w: 700 }); text(g, y.reverser > 0 ? 'ADELANTE' : y.reverser < 0 ? 'ATRÁS' : 'NEUTRO', 16, h - 24, 26, y.reverser > 0 ? '#35d062' : '#ffb02e', { a: 'left', w: 700 }); text(g, y.cruise !== null ? `V. FIJA ${Math.round(y.cruise)}` : s.clock, w - 16, h - 24, 26, y.cruise !== null ? '#48b4ff' : '#c9d2d8', { a: 'right', w: 700 });
  g.fillStyle = '#e8e8e4'; g.fillRect(12, 12, 34, 34); g.fillStyle = '#101214'; g.fillRect(18, 28, 22, 12); if (y.vigilanceAlert) { g.fillStyle = '#c4170f'; g.fillRect(0, h - 64, w, 64); text(g, 'HOMBRE MUERTO', w / 2, h - 30, 42, '#fff', { w: 800 }); }
}
/** ASFA Digital display: last signal, speed under control, next stop. */
function asfaPanel(g: CanvasRenderingContext2D, w: number, h: number, s: CabState) {
  const y = s.sys; g.fillStyle = y.asfa ? '#efe9de' : '#77736b'; g.fillRect(0, 0, w, h); if (!y.asfa) { text(g, 'ASFA DESCONECTADO', w / 2, h / 2, 34, '#1b1b1b', { w: 700, max: w - 30 }); return; } const K = '#17181a';
  g.fillStyle = '#d8d1c3'; g.beginPath(); g.roundRect(20, 22, 82, 218, 12); g.fill(); g.strokeStyle = '#8f8a80'; g.lineWidth = 3; g.stroke(); (['green', 'red', 'yellow'] as const).forEach((c, i) => { g.beginPath(); g.arc(61, 62 + i * 69, 28, 0, 7); if (s.aspect === c) { g.fillStyle = { green: '#1fd11a', red: '#ff1410', yellow: '#ffdf10' }[c]; g.fill(); } g.stroke(); });
  text(g, 'LÍMITE', 128, 40, 24, K, { a: 'left' }); text(g, String(Math.round(s.limit)), 128, 100, 92, s.speed > s.limit + 2 ? '#d01810' : K, { a: 'left', w: 800 }); if (s.target < s.limit) { g.fillStyle = '#ffdf10'; g.fillRect(300, 56, 142, 78); text(g, `▼ ${Math.round(s.target)}`, 371, 97, 52, K, { w: 800 }); }
  g.fillStyle = K; g.fillRect(128, 158, w - 148, 3); text(g, 'T120  CONV', 128, 190, 32, K, { a: 'left', w: 700 }); text(g, y.asfaAlert ? 'RECONOZCA LA SEÑAL' : y.tripped ? 'FRENO · REARME' : '', 128, 226, 28, '#c01810', { a: 'left', w: 800, max: w - 148 });
  g.fillStyle = K; g.fillRect(20, 256, w - 40, 3); text(g, 'PRÓXIMA', 20, 286, 24, '#4b4d50', { a: 'left' }); text(g, dist(s.distance), w - 20, 286, 32, K, { a: 'right', w: 800 }); text(g, s.nextStation, 20, 334, 44, K, { a: 'left', w: 800, max: w - 40 }); text(g, `${s.line}  ${s.destination}`, 20, 384, 26, '#4b4d50', { a: 'left', max: w - 40 });
}
/** Train management display: black screen, red menu bars, the unit in outline. */
function tcms(g: CanvasRenderingContext2D, w: number, h: number, s: CabState) {
  g.fillStyle = '#050607'; g.fillRect(0, 0, w, h); const y = s.sys, red = '#e0352a', box = (x: number, Y: number, W: number, H: number, c: string, t: string, f = 20) => { g.fillStyle = c; g.fillRect(x, Y, W, H); text(g, t, x + W / 2, Y + H / 2 + 1, f, '#fff', { w: 700, max: W - 10 }); };
  g.strokeStyle = red; g.lineWidth = 3; g.strokeRect(6, 6, w - 12, 44); text(g, 'ESTADO DEL TREN', 18, 29, 24, '#fff', { a: 'left', w: 700 }); text(g, `465-018   ${s.clock}`, w - 18, 29, 22, '#dfe6ea', { a: 'right' });
  ([['Puerta abierta', '#ff9a1a'], ['Puerta cerrada', '#2fc45c'], ['Pantógrafo', '#46b4ff']] as const).forEach(([t, c], i) => { g.fillStyle = c; g.fillRect(18, 66 + i * 26, 22, 15); text(g, t, 50, 74 + i * 26, 19, '#c9d2d8', { a: 'left' }); });
  const say: [string, string] = s.emergency || y.tripped ? ['FRENO DE EMERGENCIA', '#c4170f'] : !y.panto ? ['PANTÓGRAFO BAJADO', '#b06a00'] : y.pantoUp < .98 ? ['SUBIENDO PANTÓGRAFO', '#b06a00'] : !y.breaker ? ['DISYUNTOR ABIERTO', '#b06a00'] : !s.doorsLocked ? ['PUERTAS ABIERTAS', '#b06a00'] : y.parking ? ['FRENO ESTACIONAMIENTO', '#b06a00'] : y.reverser === 0 ? ['INVERSOR EN NEUTRO', '#b06a00'] : ['TREN DISPUESTO', '#0f8a37'];
  box(w - 330, 64, 312, 34, say[1], say[0]); box(w - 330, 106, 312, 30, s.doorsLocked ? '#0f8a37' : '#c4170f', s.doorsLocked ? 'PUERTAS ENCLAVADAS' : 'PUERTAS SIN ENCLAVAR', 18);
  const cw = (w - 60) / 5; for (let i = 0; i < 5; i++) { const x = 30 + i * cw; g.strokeStyle = red; g.lineWidth = 4; g.beginPath(); g.roundRect(x + 2, 206, cw - 4, 64, i === 0 ? [34, 4, 4, 16] : i === 4 ? [4, 34, 16, 4] : 5); g.stroke(); if (i === 0 || i === 4) { g.fillStyle = '#46b4ff'; g.beginPath(); g.moveTo(i ? x + cw - 10 : x + 10, 240); g.lineTo(i ? x + cw - 28 : x + 28, 214); g.lineTo(i ? x + cw - 28 : x + 28, 240); g.fill(); }
    for (const e of i === 2 ? [.5] : [.32, .72]) for (const k of [0, 1] as const) { g.fillStyle = s.doors[k] > .02 ? '#ff9a1a' : '#2fc45c'; g.fillRect(x + cw * e - 9, k ? 264 : 199, 18, 13); } text(g, `A${[1, 4, 3, 4, 2][i]}`, x + cw / 2, 239, 22, '#fff', { w: 700 }); if (i === 1 || i === 3) { const e = i === 1 ? y.pantoUp : 0, X = x + cw / 2; g.strokeStyle = e > .97 ? '#46b4ff' : '#7a848c'; g.lineWidth = 3; g.beginPath(); g.moveTo(X, 194); g.lineTo(X + 18 - 4 * e, 188 - 14 * e); g.lineTo(X - 4, 185 - 26 * e); g.stroke(); } }
  const row = (i: number, l: string, v: string, f: number, c: string) => { const X = 20 + (i % 2) * (w / 2), Y = 318 + (i >> 1) * 66; text(g, l, X, Y, 19, '#aeb8be', { a: 'left' }); text(g, v, X + w / 2 - 36, Y, 23, '#fff', { a: 'right', w: 700 }); g.fillStyle = '#23292d'; g.fillRect(X, Y + 16, w / 2 - 36, 15); g.fillStyle = c; g.fillRect(X, Y + 16, (w / 2 - 36) * THREE.MathUtils.clamp(f, 0, 1), 15); };
  row(0, 'Tensión línea', `${(s.lineVolts / 1000).toFixed(2)} kV`, s.lineVolts / 4000, '#46b4ff'); row(1, 'Depósito principal', `${y.mainRes.toFixed(1)} bar`, y.mainRes / 10, '#2fc45c'); row(2, 'Tubería de freno', `${s.brakePipe.toFixed(1)} bar`, s.brakePipe / 6, '#2fc45c'); row(3, 'Cilindros', `${s.brakeCyl.toFixed(1)} bar`, s.brakeCyl / 5, '#ffb02e');
  ['TREN', 'PUERTAS', 'FRENO', 'TRACC.', 'CLIMA', 'AVERÍAS'].forEach((t, i) => { const W = (w - 24) / 6; g.strokeStyle = i ? '#5b646b' : red; g.lineWidth = 2; g.strokeRect(12 + i * W + 3, h - 56, W - 6, 42); text(g, t, 12 + (i + .5) * W, h - 34, 17, i ? '#c9d2d8' : '#fff', { w: 700, max: W - 12 }); });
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
