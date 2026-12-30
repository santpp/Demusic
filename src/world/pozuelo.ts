// Ground around Aravaca and El Barrial, after street photographs: the elevation model (8 m grid) smears the walls, the underpass and the cutting.
type Place = { x: number; y: number; ux: number; uy: number; rail: number };
/** Station centres in world metres (east, north), unit vectors along the line towards Madrid and rail heights. */
const ARV: Place = { x: -7277.453, y: 952.347, ux: .9988, uy: .04899, rail: 642.09 }, BAR: Place = { x: -9106.6135, y: 2832.8895, ux: .977876, uy: -.209187, rail: 677.29 };
/** The same for Pozuelo, whose own file draws the walls round the yard. */
const POZ: Place = { x: -8465.66, y: 830.63, ux: .819138, uy: -.573596, rail: 649.47 };
const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const line = (T: number[][], x: number) => { if (x <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (x < T[i][0]) { const [a, p] = T[i - 1], [b, q] = T[i]; return p + (q - p) * (x - a) / (b - a); } return T[T.length - 1][1]; };
const local = (P: Place, x: number, y: number): [number, number] => { const e = x - P.x, n = y - P.y; return [e * P.ux + n * P.uy, e * P.uy - n * P.ux]; };
/** Calle de la Golondrina, metres above the rails by metres right of the track: it dips below the bridge and climbs to the south. */
export const golondrina = (d: number) => line([[-76, -4.6], [-33, -4.6], [-12, -5.3], [0, -5.4], [12, -5.4], [25, -5.2], [40, -4], [60, -1.4], [80, 1], [100, 3]], d);
/** Paved square and street in front of the main building. */
export const FORE = -1.6;
/** Ground beside the cutting at El Barrial, metres above the rails by metres along the line. */
export const barrialYard = (a: number) => line([[-150, 3], [-120, 3.6], [-95, 3.8], [-70, 3.7], [-40, 3.45], [-10, 3.3], [10, 2.6], [40, 1.5], [70, .5], [110, -.8], [150, -1.5]], a);
/** Calle Alsasua along the top of the cutting, north of the line. */
export const alsasua = (a: number) => line([[-150, 2.9], [-120, 3.5], [-100, 3.9], [-70, 4.2], [-20, 4.1], [0, 3.4], [20, 2.2], [40, 1.2], [60, .4], [80, -.3], [100, -.9], [120, -1.4], [150, -1.9]], a);
/** Its middle, metres right of the track. */
export const alsasuaMid = (a: number) => line([[-98, -15.4], [-14, -15.8], [26, -17.4], [36, -19], [73, -22.3], [240, -20.4]], a);
/** Light railway ML2 west of Aravaca: rail level by metres along the line, and the middle of its tracks right of it (straight axes). */
export const mlLevel = (a: number) => line([[-352, 9.2], [-340, 8.4], [-320, 7.4], [-300, 6.2], [-280, 5], [-260, 3.7], [-240, 2.4], [-220, 1.2], [-200, .2], [-180, -.6], [-160, -1.15], [-140, -1.5], [-120, -1.6]], a);
export const mlMid = (a: number) => line([[-352, 97], [-345, 85], [-336.9, 77.6], [-326.7, 72], [-314, 67.5], [-288, 60.5], [-268, 54], [-249, 49.6], [-232, 46.4], [-169, 39.6], [-113, 34]], a);
/** Middle of the two tracks of ML2 on its mapped course from the crossover to the tunnel at Berna: metres along, metres right (straight axes of Aravaca), rail level. The descent into the tunnel is estimated. */
export const ML2_MID: [number, number, number][] = [[-112.8, 30.8, -1.6], [-124.7, 32.1, -1.6], [-136.6, 33.4, -1.52], [-148.5, 34.8, -1.35], [-160.5, 36.2, -1.12], [-172.4, 37.6, -.8], [-184.3, 39, -.42], [-196.2, 40.4, .04], [-208.1, 41.8, .6], [-220.1, 43.2, 1.2], [-232, 44.6, 1.9], [-243.8, 46.3, 2.62], [-255.6, 48.5, 3.4], [-267.3, 51.3, 4.17], [-278.4, 54.5, 4.9], [-289.7, 58.5, 5.58], [-300.9, 62.9, 6.25], [-312, 67.2, 6.93], [-323.3, 71.8, 7.58], [-333.4, 77.2, 8.15], [-342.1, 84.7, 8.75], [-348.9, 93.9, 9.4], [-353.4, 105, 10.2], [-357.3, 116.4, 11], [-361.1, 127.7, 11.8], [-365, 139.1, 12.5], [-371.1, 150, 13.15], [-378.9, 159.1, 13.7], [-387.2, 167.7, 14.25], [-395.4, 176.5, 14.8], [-403, 185.7, 15.3], [-409.9, 195.6, 15.8], [-416.3, 205.7, 16.15], [-422.3, 215.5, 16.4], [-428.5, 225.8, 16.5], [-434.6, 236.1, 16.4], [-440.8, 246.4, 16.2], [-446.8, 256.8, 15.95], [-452.3, 267.4, 15.6], [-456.9, 278.5, 15.05], [-460.4, 289.5, 14.3], [-462.9, 301.2, 13.4], [-464.5, 313.1, 12.5], [-465.1, 325.1, 11.6], [-465.4, 336.6, 10.7], [-465.8, 348.6, 9.9], [-466.4, 360.4, 9.3], [-467, 372.3, 9], [-467.3, 384.3, 9], [-467.4, 396.3, 9], [-467.5, 408.3, 9], [-467.6, 420.3, 9], [-467.7, 432.6, 9], [-467.8, 450, 9]];
/** Origin and axes of those coordinates in world metres. */
export const ML2_AT = ARV;
/** Metres from the middle of the ML2 tracks beyond the station, rail level there and the piece it is on; null further than 24 m away. */
function ml2Near(x: number, y: number, far = 24): [number, number, number] | null { const [a, d] = local(ARV, x, y); if (a > -90 || a < -500 || d < 10 || d > 470) return null; let b = far * far, o: [number, number, number] | null = null; for (let i = 0; i + 1 < ML2_MID.length; i++) { const [a0, d0, h0] = ML2_MID[i], [a1, d1, h1] = ML2_MID[i + 1], u = a1 - a0, v = d1 - d0, t = Math.max(0, Math.min(1, ((a - a0) * u + (d - d0) * v) / (u * u + v * v))), q = (a - a0 - u * t) ** 2 + (d - d0 - v * t) ** 2; if (q < b) { b = q; o = [Math.sqrt(q), h0 + (h1 - h0) * t, i + t]; } } return o; }
/** True on the tracks of ML2 beyond the station, where no tree, lamp or car stands. */
export function ml2Clear(x: number, y: number) { const n = ml2Near(x, y, 6.2); return !!n && n[2] < 49.6; }
export function pozueloLevel(x: number, y: number, h: number) {
  { const [a, d] = local(ARV, x, y); if (a > -350 && a < -112) { const o = Math.abs(d - mlMid(a)); if (o < 17) h += (ARV.rail + mlLevel(a) - .15 - h) * sm(-350, -336, a) * (1 - sm(-126, -112, a)) * (1 - sm(8, 17, o)); } }
  { const n = ml2Near(x, y); if (n && n[2] > 19.5 && n[2] < 48.6) { const cut = n[2] > 40; h += (ARV.rail + n[1] - (n[2] > 40 ? .4 : .15) - h) * sm(19.5, 21, n[2]) * (cut ? 1 - sm(7, 9, n[0]) : 1 - sm(5, 13, n[0])); } }
  { const [a, d] = local(ARV, x, y); if (a > -130 && a < 150 && d > -84 && d < 112) {
    let v = h - ARV.rail; const lerp = (to: number, w: number) => { v += (to - v) * w; };
    // forecourt and light-rail stop, level with each other
    lerp(FORE, sm(-128, -108, a) * (1 - sm(46, 56, a)) * sm(8.5, 12, d) * (1 - sm(46, 62, d)));
    // grass slope below the north building
    lerp(d < -20 ? .9 + (d + 20) * .47 : .35, sm(-26, -8, a) * (1 - sm(50, 57, a)) * sm(-31, -28.5, d) * (1 - sm(-11, -9, d)));
    // the street and its corner
    const w0 = d < -30 ? sm(20, 60, a) : d > 34 ? sm(48, 62, a) : sm(54, 60, a), e = d > -14 ? 1 - sm(84, d > 40 ? 104 : 94, a) : 1 - sm(82, 136, a);
    lerp(golondrina(d), w0 * e * sm(-80, -62, d) * (1 - sm(88, 110, d))); return v + ARV.rail; } }
  { const [a, d] = local(BAR, x, y); if (a > -128 && a < 100 && d > 6 && d < 30) { const w = sm(-125, -100, a) * (1 - sm(74, 98, a)) * sm(7, 8.5, d) * (1 - sm(22, 30, d)); return h + (BAR.rail + barrialYard(a) - h) * w; } }
  { const [a, d] = local(BAR, x, y); if (a > -128 && a < 125 && d > -46 && d < -10) { const w = sm(-126, -104, a) * (1 - sm(98, 124, a)) * sm(-45, -31, d) * (1 - sm(-20.5, -16, d)); return h + (BAR.rail + alsasua(a) - h) * w; } }
  return h;
}
/** Zarzalejo, whose file draws the wall along the street and round the forecourt. */
const ZAR: Place = { x: -38809.798, y: 10979.209, ux: -.945885, uy: -.324502, rail: 979.93 };
/** Mapped walls and fences that the station files draw themselves, by their middle. */
export function pozueloFence(x: number, y: number) { { const [a, d] = local(POZ, x, y); if (a > -36 && a < 97 && d > 10 && d < 36) return true; } { const [a, d] = local(ZAR, x, y); if (a > -100 && a < 40 && d > 10 && d < 28.5) return true; } const [a, d] = local(ARV, x, y); if (a > -112 && a < 112 && d > -24 && d < 90) return true; const [A, D] = local(BAR, x, y); return A > -100 && A < 78 && D > 6 && D < 64; }
/** Kerbs where no car stands: the platform edge below Calle Alsasua, the square of El Barrial, the street that the Aravaca file draws. */
export function pozueloKerb(x: number, y: number) { const [a, d] = local(BAR, x, y); if ((a > -130 && a < 60 && d > -13 && d < -5) || (a > -46 && a < 8 && d > 58 && d < 74)) return true; const [A, D] = local(ARV, x, y); return (A > 60 && A < 86 && D > -36 && D < 40) || (A > -8 && A < 56 && D > -35 && D < -28); }
/** Stretches of street whose surface and markings the station files draw. */
export function pozueloStreet(x: number, y: number) { const [a, d] = local(ARV, x, y); if (a > 62 && a < 82 && d > -32 && d < 36.5) return true; const [A, D] = local(BAR, x, y); return A > -97 && A < 99 && D > -21.6 && D < -10; }
/** El Pozo: its square on the ground of a car park, and the two roofs that carry the contact line instead of masts. */
const EPO: Place = { x: 3703.386, y: -7101.299, ux: -.985958, uy: .166993, rail: 624.28 };
export function stationSquare(x: number, y: number) { const [a, d] = local(EPO, x, y); return a > -45 && a < 60 && d > -34 && d < -4; }
/** Ground laid by a station, where no wild grass grows. */
export function stationGround(x: number, y: number) { const [a, d] = local(EPO, x, y); return a > -50 && a < 60 && d > -34 && d < 19; }
/** Foot and top of a bracket held by a station roof at this place, if there is one. */
export function roofMast(x: number, y: number) { const [a, d] = local(EPO, x, y); return a > -41 && a < 23.2 && d > -12 && d < -5.4 ? [5.5, 6.9] : a > -49.4 && a < 41.8 && d > 1.8 && d < 9 ? [4.7, 7.3] : undefined; }
