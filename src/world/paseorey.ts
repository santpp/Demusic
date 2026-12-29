// Paseo del Rey above Príncipe Pío: the street runs level along the top of the masonry wall beside the tracks, after street photographs.
/** Station centre in world metres (east, north) and the unit vector along the line, southbound. */
const OX = -1688.3926, OY = -1975.5824, UX = .6862248, UY = -.7273896, RAIL = 586.4;
/** Elevation of the street above the rails of vía 1, by metres along the line, read off the 2 m terrain model of the IGN. */
const STREET = [[-260, 9.9], [-240, 10.2], [-200, 10.8], [-160, 11.7], [-120, 13.1], [-80, 14.6], [-40, 16.1], [0, 17.6], [40, 18.3], [80, 18.6], [140, 18.5]];
const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const paseoStreet = (a: number) => { for (let i = 1; i < STREET.length; i++) if (a < STREET[i][0] || i === STREET.length - 1) { const [x, y] = STREET[i - 1], [u, v] = STREET[i]; return y + (v - y) * Math.max(0, Math.min(1, (a - x) / (u - x))); } return 0; };
/** Top of the retaining wall above the rails. It runs out to the north, where the old slope begins. */
export const paseoWall = (a: number) => .5 + ((paseoStreet(a) - .3) - .5) * sm(-244, -204, a);
/** Line of the wall as mapped, metres right of the reference track; it steps out below the building on its edge. */
const LINE = [[-284.7, -39.6], [-71.5, -36.4], [-9, -36.8], [20, -37.4], [47, -38], [118, -37.4]];
export const paseoLine = (a: number) => { let i = 1; while (i < LINE.length - 1 && a > LINE[i][0]) i++; const [x, y] = LINE[i - 1], [u, v] = LINE[i]; return y + (v - y) * Math.max(0, Math.min(1, (a - x) / (u - x))); };
/** The elevation model smears the wall into a slope: lift the ground behind it to street level. In front of the wall the station cuts the rest away. */
export function paseoLevel(x: number, y: number, h: number) {
  h = approach(x, y, h); const e = x - OX, n = y - OY, a = e * UX + n * UY, d = n * UX - e * UY; if (a < -246 || a > 126 || d < 27 || d > 86) return h;
  const w = sm(-244, -204, a) * (1 - sm(100, 125, a)) * sm(27, 28.5, d) * (1 - sm(62, 85, d)), top = RAIL + paseoWall(a) - .1, to = top + (RAIL + paseoStreet(a) - top) * sm(40, 47, d);
  return h + Math.max(0, to - h) * w;
}
/** Height of tracks 2 to 7 above vía 1, taken from the red-banded wall between them in the photographs (3.9 m from platform to platform; the survey says 4.5). */
export const PIO_STOREY = 3.92;
/** Number of the track d metres right of the reference axis: 1 is the low one beside the street, 2 the first below Paseo del Rey. */
export const pioVia = (d: number) => (d < -22 ? 2 : d < -14 ? 3 : d < -10 ? 4 : d < -2 ? 6 : d < 5 ? 7 : 1);
/** How far the two levels have parted, 0..1, by metres along the line: the ramps lie north of the platforms. */
export const pioReach = (a: number) => sm(-374, -214, a);
/** The four routes through the station every 50 m from -1000 to 50 along the reference axis: metres right of it and rail height. Beyond that the values hold. */
const LOW = [-60.9, -51.7, -42.4, -33.1, -23.8, -14.5, -5.2, 3.9, 10.3, 12.4, 12.6, 12.7, 12.9, 13.1, 13.3, 13.6, 13.8, 14.1, 14.3, 14.7, 14.7, 14.9], OWN: Record<string, [number[], number[]]> = {
  C7F: [[-60.9, -51.7, -42.4, -33.1, -23.8, -14.5, -5.2, 3.9, 10.3, 12.2, 8.8, 2.5, -5.8, -7.3, -4.2, -1.2, 0, 0, 0, 0, 0, 0], [590.72, 590.59, 590.49, 590.44, 590.4, 590.37, 590.36, 590.34, 590.34, 590.33, 590.31, 590.28, 590.23, 590.18, 590.14, 590.22, 590.31, 590.36, 590.36, 590.34, 590.31, 590.3]],
  C10F: [LOW, [590.61, 590.52, 590.49, 590.47, 590.45, 590.44, 590.42, 590.37, 590.27, 590.08, 589.77, 589.33, 588.78, 588.15, 587.52, 586.97, 586.68, 586.66, 586.64, 586.62, 586.61, 586.57]],
  C7R: [LOW, [590.76, 590.63, 590.54, 590.48, 590.45, 590.43, 590.41, 590.36, 590.26, 590.07, 589.77, 589.34, 588.81, 588.22, 587.63, 587.1, 586.75, 586.62, 586.57, 586.57, 586.56, 586.54]],
  C10R: [[-64.9, -55.6, -46.3, -37, -27.7, -18.4, -9.2, -.2, 5.7, 5.5, .6, -5.3, -11.2, -17.3, -23, -25.8, -25.9, -26, -26.1, -26.2, -26.2, -26.3], [590.67, 590.56, 590.48, 590.43, 590.4, 590.38, 590.36, 590.36, 590.35, 590.34, 590.3, 590.22, 590.06, 589.87, 589.75, 589.95, 590.39, 590.69, 590.75, 590.73, 590.71, 590.68]],
};
const own = (route: string, k: 0 | 1, a: number) => { const t = (OWN[route] ?? OWN.C7F)[k], u = Math.max(0, Math.min(t.length - 1.001, (a + 1000) / 50)), i = u | 0; return t[i] + (t[i + 1] - t[i]) * (u - i); };
/** Position on the reference axes: metres along the line and to the right of it. */
export const pioAt = (x: number, z: number): [a: number, d: number] => { const e = x - OX, n = -z - OY; return [e * UX + n * UY, e * UY - n * UX]; };
/** The reference axes as [right x, right z] of the world. */
export const PIO_AXIS = [UY, UX] as const;
/** Boundary wall between vía 1 and the street beside it, metres right of the reference axis, as mapped. */
export const pioKerb = (a: number) => (a > -492 ? 16.7 : a > -501 ? 16.7 + (-492 - a) / 9 * 4 : 20.7 - (-501 - a) * .018);
/** Level of that street above the rails of vía 1: 4.2 m at the station, about the same as the rails where the tracks come together. */
export const pioStreet = (a: number) => -.9 + .6 * sm(-540, -492, a) + 4.5 * sm(-440, -225, a);
/** Rails of the player's track at the stop, metres above those of vía 1: every route has its own height there. */
export const pioRise = (route: string) => own(route, 1, (REFS[route] ?? [0])[0]) - RAIL;
let now = 'C7F';
/** The routes put the rails at different heights, so the ground beside them depends on the one in use. Set before the landscape is loaded. */
export function pioRoute(route: string, s: number): [number, number, number, number][] {
  now = route; const f = route.endsWith('R') ? -1 : 1, a0 = (REFS[route] ?? [0])[0], out: [number, number, number, number][] = [];
  for (let a = -600; a < 119; a += 12) { const D = own(route, 0, a + 6), k = pioKerb(a + 6), put = (l: number, r: number) => { const A = [f * (a - a0), f * (a + 12 - a0)].sort((x, y) => x - y), Z = [f * (l - D), f * (r - D)].sort((x, y) => x - y); out.push([s + A[0], s + A[1], Z[0], Z[1]]); }; if (a >= -206) { put(17.5, 27); continue; } put(k - .1, k + .1); if (a > -470) put(pioBare(a + 6), k); if (a > -224) put(k, 27); } // nothing generic on the wall or in the cutting
  { const D = own(route, 0, 50), A = [f * (80 - a0), f * (163 - a0)].sort((x, y) => x - y), Z = [f * (-33 - D), f * (61 - D)].sort((x, y) => x - y); out.push([s + A[0], s + A[1], Z[0], Z[1]]); } // the open hall over the Metro
  return out;
}
const REFS: Record<string, [number, number]> = { C10F: [-20.6, 14.71], C7R: [-20.4, 14.7], C10R: [-71.8, -26.28] };
/** Left edge of that cutting and of the bare strip beside it, clear of track 7. */
export const pioBare = (a: number) => (a < -440 ? 9.4 - (a + 470) / 30 * 2.8 : a < -400 ? 6.6 - (a + 440) / 40 * 3 : 3.6);
/** Landscape cut away for the cutting of vía 1 north of the platforms, as world offsets [x, z] from the station's origin. */
export const pioCut = (route: string): [number, number][] => { const [a0, d0] = REFS[route] ?? [0, 0]; return [[-470, 9.4], [-440, 6.6], [-400, 3.6], [-127, 3.6], [-127, 17], [-470, 17]].map(([a, d]) => [UX * (a - a0) + UY * (d - d0), -(UY * (a - a0) - UX * (d - d0))]); };
/** Shapes the ground to the approach: level under the fan of tracks, the street at its own height behind the boundary wall, the old slopes beyond. */
function approach(x: number, y: number, h: number) {
  const [a, d] = pioAt(x, -y); if (a < -950 || a > -196 || d < -90 || d > 110) return h;
  const Y = own(now, 1, a), c = own(now, 0, a), through = now === 'C10F' || now === 'C7R', y0 = own(now, 1, 0), r = pioReach(a), low = through ? Y : Y + (y0 - PIO_STOREY - Y) * r, up = through ? Y + (y0 + PIO_STOREY - Y) * r : Y, k = sm(-600, -480, a);
  const L = (c - 12) * (1 - k) - 37 * k, R = (c + 7) * (1 - k) + 45 * k, w = d < L ? 1 - sm(0, 13, L - d) : d > R ? 1 - sm(0, 30 + 22 * k, d - R) : 1, to = a > -480 && d > 11.5 ? low + pioStreet(a) : (d > 9 ? low : up) - 1;
  return h + (to - h) * w * sm(-950, -800, a) * (1 - sm(-208, -196, a) * (d < 9 ? 1 : 0)) * (1 - sm(-212, -150, a) * (d > 9 ? 1 : 0));
}
/** Rail height of a neighbouring track at Príncipe Pío: every track lies on the level of its own platforms. `y0` is the player's rail at the stop. */
export function pioTrack(route: string, x: number, y: number, h: number, y0: number, yOwn: number) {
  const e = x - OX, n = y - OY, a = e * UX + n * UY, d = e * UY - n * UX; if (a < -1000 || a > 300 || Math.abs(d) > 70) return h; if (a < -214) h = yOwn; if (a < -374) return h;
  const low = route === 'C10F' || route === 'C7R', via = d > 9, to = y0 + (via ? (low ? 0 : -PIO_STOREY) : low ? PIO_STOREY : 0);
  return h + (to - h) * pioReach(a) * (1 - (via ? sm(200, 300, a) : sm(90, 150, a)));
}
