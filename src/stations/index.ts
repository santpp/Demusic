import type { StationCtx, StationModel } from '../types';
import { buildCercaniasStation } from './cercanias';
import { buildMetroStation } from './metro';
export const buildStation = (c: StationCtx): StationModel => (c.line === 'Línea 2' ? buildMetroStation(c) : buildCercaniasStation(c));
