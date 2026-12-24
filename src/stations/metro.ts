import * as THREE from 'three';
import type { StationCtx, StationModel } from '../types';
export function buildMetroStation(c: StationCtx): StationModel {
  return { group: new THREE.Group(), shell: [c.station.s - 50, c.station.s + 50], update() {}, dispose() {} };
}
