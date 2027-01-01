import { mountainStation } from '../world/mountain';
import type { StationCtx, StationModel } from '../types';
import { buildCercaniasStation, stationSteps } from './cercanias';
import { buildMetroStation } from './metro';
export const buildStation = (c: StationCtx): StationModel => c.line === 'C-9' ? mountainStation(c) : (c.line === 'Línea 2' ? buildMetroStation(c) : buildCercaniasStation(c));
/** The same, a little at a time. */
export const stationInSteps = function* (c: StationCtx): Generator<void, StationModel> { if (c.line === 'C-9') return mountainStation(c); return c.line === 'Línea 2' ? buildMetroStation(c) : yield* stationSteps(c); };
