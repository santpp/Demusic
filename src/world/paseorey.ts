// Paseo del Rey above Príncipe Pío: the street runs level along the top of the masonry wall beside the tracks, after street photographs.
/** Station centre in world metres (east, north) and the unit vector along the line, southbound. */
const OX = -1688.3926, OY = -1975.5824, UX = .6862248, UY = -.7273896, RAIL = 599.2;
/** Elevation of the street above the rails, by metres along the line. */
const STREET = [[-260, 7.4], [-190, 9.2], [-89, 10.2], [-13, 10.7], [17, 11.1], [60, 12.6], [101, 14.4], [140, 17]];
const sm = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const paseoStreet = (a: number) => { for (let i = 1; i < STREET.length; i++) if (a < STREET[i][0] || i === STREET.length - 1) { const [x, y] = STREET[i - 1], [u, v] = STREET[i]; return y + (v - y) * Math.max(0, Math.min(1, (a - x) / (u - x))); } return 0; };
/** Top of the retaining wall above the rails. It runs out to the north, where the old slope begins. */
export const paseoWall = (a: number) => .5 + (Math.min(9.8, paseoStreet(a) - .3) - .5) * sm(-244, -204, a);
/** Line of the wall as mapped, metres right of the reference track; it steps out below the building on its edge. */
const LINE = [[-284.7, -39.6], [-71.5, -36.4], [-9, -36.8], [20, -37.4], [47, -38], [118, -37.4]];
export const paseoLine = (a: number) => { let i = 1; while (i < LINE.length - 1 && a > LINE[i][0]) i++; const [x, y] = LINE[i - 1], [u, v] = LINE[i]; return y + (v - y) * Math.max(0, Math.min(1, (a - x) / (u - x))); };
/** The elevation model smears the wall into a slope: lift the ground behind it to street level. In front of the wall the station cuts the rest away. */
export function paseoLevel(x: number, y: number, h: number) {
  const e = x - OX, n = y - OY, a = e * UX + n * UY, d = n * UX - e * UY; if (a < -246 || a > 126 || d < 27 || d > 86) return h;
  const w = sm(-244, -204, a) * (1 - sm(100, 125, a)) * sm(27, 28.5, d) * (1 - sm(62, 85, d)), top = RAIL + paseoWall(a) - .1, to = top + (RAIL + paseoStreet(a) - top) * sm(40, 47, d);
  return h + Math.max(0, to - h) * w;
}
/** Height of tracks 2 to 7 above vía 1, taken from the red-banded wall between them in the photographs (3.9 m from platform to platform; the survey says 4.5). */
export const PIO_STOREY = 3.92;
/** How far the two levels have parted, 0..1, by metres along the line: the ramps lie north of the platforms. */
export const pioReach = (a: number) => sm(-374, -214, a);
/** Rail height of a neighbouring track at Príncipe Pío: every track lies on the level of its own platforms. `y0` is the player's rail at the stop. */
export function pioTrack(route: string, x: number, y: number, h: number, y0: number) {
  const e = x - OX, n = y - OY, a = e * UX + n * UY, d = e * UY - n * UX; if (a < -374 || a > 300 || Math.abs(d) > 60) return h;
  const low = route === 'C10F' || route === 'C7R', via = d > 9, to = y0 + (via ? (low ? 0 : -PIO_STOREY) : low ? PIO_STOREY : 0);
  return h + (to - h) * pioReach(a) * (1 - (via ? sm(200, 300, a) : sm(90, 150, a)));
}
