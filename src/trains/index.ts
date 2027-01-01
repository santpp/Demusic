import type { TrainDef, TrainId } from '../types';
import { civia465 } from './renfe/civia465';
import { s446 } from './renfe/s446';
import { m3400 } from './metro/m3400';
import { m6000 } from './pack/m6000';
import { s442 } from './renfe/s442';
export const TRAINS: Record<TrainId, TrainDef> = { s442, civia465, s446, m3400, m6000 };
