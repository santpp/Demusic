import type { Route, RouteJson } from './route';

// Lateral offsets in the straight frame of the C-8b station building.
// Positive along points towards Segovia, so the 442 departs towards negative along.
export const firstMetreTrack = (a: number) => 7 - (Math.min(0, a + 4.4) / 32.6) ** 2 * 1.45;
export const secondMetreTrack = (a: number) => 12.8 - (Math.min(0, a + 3) / 32.9) ** 2 * 1.4;

/** Replace the schematic C-9 terminal with the tracks of the shared yard.
 * Distances on the rest of the mountain line stay unchanged in both directions. */
export function joinCercedilla(d: RouteJson, base: Route) {
  const centre = base.stations.find(s => s.name === 'Cercedilla')!.s;
  const frame = base.frame(centre);
  const length = (d.xyz.length / 3 - 1) * d.step, reverse = d.id === 'C9R';
  const at = (s: number) => reverse ? length - s : s;
  const station = d.stations.find(s => s.name === 'Cercedilla')!;
  d.tracks = d.tracks.filter(t => t.s[0] > station.s || t.s[1] < station.s);
  station.s = at(34);
  station.plats = [[station.s - 34, station.s + 34, ...(reverse ? [1.32, 4.48] as const : [-4.48, -1.32] as const)]];

  // Sample the mapped line from the buffer towards the mountain. Use the same
  // curve as the platform edge for the first 70 m, then ease onto the survey.
  const yard = base.d.tracks.filter(t => t.s[1] > centre - 300 && t.s[0] < centre + 250);
  const running = yard.find(t => t.g && t.s[0] < centre - 350 && t.s[1] > centre - 10)!;
  const p = running.p;
  let j = p.length - 3, start = 0;
  const span = () => Math.hypot(p[j] - p[j-3], p[j+1] - p[j-2]) / 100;
  const mix = (a: number, b: number, t: number) => {
    const u = Math.max(0, Math.min(1, t));
    return a + (b - a) * u * u * (3 - 2 * u);
  };
  for (let s = 0; s < 340; s += d.step) {
    while (j > 3 && start + span() < s) { start += span(); j -= 3; }
    const a = -3 - s, point = frame.p.clone().addScaledVector(frame.t, a).addScaledVector(frame.r, firstMetreTrack(a));
    const platform = [point.x * 100, -point.z * 100, point.y * 100];
    const i = at(s) / d.step * 3;
    for (let k = 0; k < 3; k++) {
      const survey = p[j+k] + (p[j+k-3] - p[j+k]) * (s - start) / span();
      const value = mix(platform[k], survey, (s - 70) / 40);
      d.xyz[i+k] = Math.round(mix(value, d.xyz[i+k], (s - 190) / 150));
    }
  }

  // The C-8b centreline becomes a neighbouring Iberian-gauge track.
  const range: [number, number] = reverse ? [length - 340, length] : [0, 340];
  const main: number[] = [];
  for (let a = -330; a <= 260; a += 5) {
    const v = base.at(centre + a);
    main.push(Math.round(v.x * 100), Math.round(-v.z * 100), Math.round(v.y * 100));
  }
  d.tracks.push({ s: range, p: main, t: 0, laid: 1 });
  for (const track of yard) if (track !== running) d.tracks.push({ ...track, s: range });
}
