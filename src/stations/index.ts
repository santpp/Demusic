import type { StationCtx, StationModel } from '../types';
import { buildCercaniasStation, stationSteps } from './cercanias';
import { buildMetroStation } from './metro';
export const buildStation = (c: StationCtx): StationModel => (c.line === 'Línea 2' ? buildMetroStation(c) : buildCercaniasStation(c));
/** The same, a little at a time. */
export const stationInSteps = function* (c: StationCtx): Generator<void, StationModel> { return c.line === 'Línea 2' ? buildMetroStation(c) : yield* stationSteps(c); };
