// Forecourt of Delicias: the elevation model (8 m grid) smears the cutting into the square in front of the station building.
const X = 702.447, Y = -4465.843, UX = .85296, UY = -.52198, RAIL = 598.59;
const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Height of the square before the doors, metres above the rails. */
export const SQUARE = 12.2;
export function deliciasLevel(x: number, y: number, h: number) {
  const e = x - X, n = y - Y, a = e * UX + n * UY, d = e * UY - n * UX; if (a < -190 || a > -120 || d < -24 || d > 32) return h;
  return h + (RAIL + SQUARE - .6 - h) * sm(-190, -166, a) * (1 - sm(-132, -122, a)) * sm(-22, -9, d) * (1 - sm(17, 28, d));
}
/** Beside the walls of the covered part: a car parked at the kerb there would stick through them. */
export function deliciasKerb(x: number, y: number) { const e = x - X, n = y - Y, a = e * UX + n * UY, d = e * UY - n * UX; return a > -143 && a < -65 && d > -12.6 && d < 10.8; }
