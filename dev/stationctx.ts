import type { Quality, RouteId, StationCtx } from '../src/types';
import { Route } from '../src/world/route';
export async function makeStationCtx(id: string, i: number, quality: Quality): Promise<StationCtx> {
  const r = await Route.load(id), station = r.stations[i], o = r.at(station.s);
  return { station, line: r.line, route: id as RouteId, index: i, count: r.stations.length, stationNames: r.stations.map(s => s.name), frame: s => r.frame(s, o), tracksAt: s => r.tracksAt(s), groundAt: () => -.9, quality };
}
