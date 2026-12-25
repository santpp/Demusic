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
export function pozueloLevel(x: number, y: number, h: number) {
  { const [a, d] = local(ARV, x, y); if (a > -350 && a < -112) { const o = Math.abs(d - mlMid(a)); if (o < 17) h += (ARV.rail + mlLevel(a) - .32 - h) * sm(-350, -336, a) * (1 - sm(-126, -112, a)) * (1 - sm(8, 17, o)); } }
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
/** Mapped walls and fences that the station files draw themselves, by their middle. */
export function pozueloFence(x: number, y: number) { { const [a, d] = local(POZ, x, y); if (a > -36 && a < 97 && d > 10 && d < 36) return true; } const [a, d] = local(ARV, x, y); if (a > -112 && a < 112 && d > -24 && d < 90) return true; const [A, D] = local(BAR, x, y); return A > -100 && A < 78 && D > 6 && D < 64; }
/** Kerbs where no car stands: the platform edge below Calle Alsasua, the square of El Barrial, the street that the Aravaca file draws. */
export function pozueloKerb(x: number, y: number) { const [a, d] = local(BAR, x, y); if ((a > -130 && a < 60 && d > -13 && d < -5) || (a > -46 && a < 8 && d > 58 && d < 74)) return true; const [A, D] = local(ARV, x, y); return (A > 60 && A < 86 && D > -36 && D < 40) || (A > -8 && A < 56 && D > -35 && D < -28); }
/** Stretches of street whose surface and markings the station files draw. */
export function pozueloStreet(x: number, y: number) { const [a, d] = local(ARV, x, y); if (a > 62 && a < 82 && d > -32 && d < 36.5) return true; const [A, D] = local(BAR, x, y); return A > -97 && A < 99 && D > -21.6 && D < -10; }
/** El Pozo: its square on the ground of a car park, and the two roofs that carry the contact line instead of masts. */
const EPO: Place = { x: 3703.386, y: -7101.299, ux: -.985958, uy: .166993, rail: 622.84 };
export function stationSquare(x: number, y: number) { const [a, d] = local(EPO, x, y); return a > -45 && a < 60 && d > -34 && d < -4; }
/** Ground laid by a station, where no wild grass grows. */
export function stationGround(x: number, y: number) { const [a, d] = local(EPO, x, y); return a > -50 && a < 60 && d > -34 && d < 19; }
/** Foot and top of a bracket held by a station roof at this place, if there is one. */
export function roofMast(x: number, y: number) { const [a, d] = local(EPO, x, y); return a > -41 && a < 23.2 && d > -12 && d < -5.4 ? [5.5, 6.9] : a > -49.4 && a < 41.8 && d > 1.8 && d < 9 ? [4.7, 7.3] : undefined; }
