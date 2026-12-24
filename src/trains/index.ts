import type { TrainDef, TrainId } from '../types';
import { civia465 } from './renfe/civia465';
import { s446 } from './renfe/s446';
import { m3400 } from './metro/m3400';
export const TRAINS: Record<TrainId, TrainDef> = { civia465, s446, m3400 };
