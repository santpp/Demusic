import type { StationCtx, StationModel } from '../types';
import { build } from './metro/build';
export function buildMetroStation(c: StationCtx): StationModel { return build(c); }
