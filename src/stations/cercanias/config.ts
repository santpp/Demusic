import type { PlatformRect } from '../../types';
import { type RGB, rgb } from './geo';
import type { Bldg } from './arch';
import { type BridgeStyle, C } from './kit';

/*
 * Positions are in the station's reference frame: metres ahead of the platform centre and to the right of the
 * track used by C7F (or C10F for stations C-7 does not serve). Building and canopy footprints follow the
 * open map data (Overture / OpenStreetMap); materials and colours are from general knowledge.
 */
export interface Cfg {
  lines: string[]; h?: number; pave?: RGB; canopies?: { a: [number, number]; d: number; s: string; lift?: number }[];
  bridge?: { a: number; ext: [number, number]; style: BridgeStyle; col: RGB; lifts?: boolean; out?: boolean }[]; road?: { a: number; w: number }[]; sub?: { a: number; dir: 1 | -1 }[]; shelters?: { a: number; d: number }[];
  bldgs?: Bldg[]; over?: (Bldg & { stair: number })[]; crowd: number; accent: RGB; lamp?: 'post' | 'fernando' | 'own'; /* own: lamps and name boards come from the station's own file */ fence?: 'mesh' | 'rail' | 'wall' | 'own'; extra?: PlatformRect[]; infer?: [number, number]; bespoke?: string;
}
const EAST = ['C-2', 'C-7'], WEST = ['C-7', 'C-10'], NW = ['C-7', 'C-8'], SIERRA = ['C-8', 'C-10'], CORE = ['C-1', 'C-2', 'C-7', 'C-10'];
const granite = rgb(0xcfc8ba), cream = rgb(0xe9dfc8), brickT: RGB = [1, .95, .9], white = rgb(0xeeefec), tile = rgb(0xb0603f), slate = rgb(0x5d6670);
export const CFG: Record<string, Cfg> = {
  'Alcalá de Henares': { lines: EAST, crowd: 1.3, accent: C.wine, lamp: 'fernando', extra: [[-110, 180, -11.6, -1.65]], sub: [{ a: -20, dir: 1 }], bespoke: 'alcala' },
  'La Garena': { lines: EAST, crowd: .8, accent: rgb(0x2b7f8c), pave: rgb(0xd6d4cd), sub: [{ a: -31, dir: 1 }], bespoke: 'garena' },
  'Soto del Henares': { lines: EAST, crowd: .7, accent: rgb(0x4a5054), pave: rgb(0xd6d4cd), sub: [{ a: 47, dir: 1 }], bespoke: 'soto' },
  'Torrejón de Ardoz': { lines: EAST, crowd: 1.3, accent: rgb(0x8f1f33), bridge: [{ a: -56, out: true, ext: [-10, 26], style: 'truss', col: rgb(0xdfe1dd) }], sub: [{ a: 14, dir: -1 }], bespoke: 'torrejon' },
  'San Fernando de Henares': { lines: EAST, crowd: 1, accent: rgb(0x24493d), sub: [{ a: -38, dir: 1 }], bespoke: 'sanFernando' },
  Coslada: { lines: EAST, crowd: 1.2, accent: rgb(0x2f5f86), sub: [{ a: 61, dir: 1 }], bespoke: 'coslada' },
  Vicálvaro: { lines: EAST, crowd: 1.3, accent: rgb(0x4f7a63), sub: [{ a: -8, dir: 1 }], bespoke: 'vicalvaro' },
  'Santa Eugenia': { lines: EAST, crowd: 1.1, accent: rgb(0x9a4a2e), sub: [{ a: -42, dir: 1 }], bespoke: 'santaEugenia' },
  Vallecas: { lines: ['C-2', 'C-7', 'C-8'], crowd: 1.1, accent: C.steel, bespoke: 'vallecas', lamp: 'own', pave: rgb(0xa5a39c) },
  'El Pozo': { lines: EAST, crowd: 1, accent: rgb(0x6f7a80), lamp: 'own', bespoke: 'pozo' },
  'Asamblea de Madrid-Entrevías': { lines: EAST, crowd: 1.35, accent: C.red, extra: [[-105, 105, -11.7, -7.6], [-105, 105, 1.68, 5.72]], bespoke: 'asamblea', pave: rgb(0xb9b6ad) },
  Atocha: { lines: ['C-1', 'C-2', 'C-3', 'C-4', 'C-5', 'C-7', 'C-8', 'C-10'], crowd: 2.6, accent: C.dark, bespoke: 'atocha', infer: [-58, 13], pave: [1, 1, 1] },
  Recoletos: { lines: CORE, crowd: 1.5, accent: C.red, bespoke: 'recoletos', pave: rgb(0xdcdad3) },
  'Nuevos Ministerios': { lines: ['C-1', 'C-2', 'C-3', 'C-4', 'C-7', 'C-8', 'C-10'], crowd: 2.4, accent: C.red, bespoke: 'nm', extra: [[-99.5, 99.6, 25.3, 30.8]], pave: rgb(0xe4e0d6) },
  'Chamartín-Clara Campoamor': { lines: ['C-1', 'C-2', 'C-3', 'C-4', 'C-7', 'C-8', 'C-10'], crowd: 2.4, accent: C.steel, bespoke: 'chamartin', infer: [-92, 14], pave: rgb(0x9f6259), sub: [{ a: -50, dir: -1 }, { a: -26, dir: 1 }] },
  'Ramón y Cajal': { lines: NW, crowd: .9, accent: C.steel, bespoke: 'ramonycajal', lamp: 'own', fence: 'own', pave: rgb(0x6f6b69) },
  'Mirasierra-Paco de Lucía': { lines: NW, crowd: .9, accent: C.dark, pave: rgb(0xd6d4cd), canopies: [{ a: [-80, -19], d: 4, s: 'flat' }, { a: [-80, -19], d: -8, s: 'flat' }], over: [{ a: [-124, -84], d: [-28.5, 19.1], y0: 6.8, h: 12.2, floors: 1, wall: 'panel', tint: rgb(0xe3e4e1), win: 'curtain', roof: 'flat', trim: C.dark, sign: true, stair: 1 }], fence: 'wall', bespoke: 'mirasierra' },
  Pitis: { lines: NW, crowd: .8, accent: C.steel, bespoke: 'pitis', lamp: 'own', fence: 'own', pave: rgb(0x96695f) },
  'Las Rozas': { lines: WEST, crowd: .9, accent: C.red, lamp: 'post', canopies: [{ a: [-70, 11], d: 3, s: 'red' }, { a: [-70, 12], d: -7.6, s: 'red' }], bespoke: 'lasRozas' },
  Majadahonda: { lines: WEST, crowd: 1, accent: C.red, canopies: [{ a: [-60, 20], d: 3.8, s: 'red' }, { a: [-60, 20], d: -8, s: 'red' }], sub: [{ a: -76, dir: 1 }], bespoke: 'majadahonda' },
  'El Barrial-C.C. Pozuelo': { lines: WEST, crowd: .8, accent: rgb(0x9c2f28), bespoke: 'barrial', pave: rgb(0xc9c3b6) },
  Pozuelo: { lines: WEST, crowd: .9, accent: C.green, lamp: 'fernando', bespoke: 'pozuelo', pave: rgb(0xc4bcac), canopies: [{ a: [-48, 22], d: 4.6, s: 'wing' }, { a: [-26, 11], d: 17.5, s: 'norte' }], sub: [{ a: 21, dir: 1 }] },
  Aravaca: { lines: WEST, crowd: .9, accent: C.steel, bespoke: 'aravaca', pave: rgb(0xb9b5ac) },
  'Príncipe Pío': { lines: WEST, crowd: 2, accent: C.iron, bespoke: 'pio', extra: [[-85.6, 85.6, 1.6, 5.9], [-127, 85.7, 5.8, 13.8], [-158.6, 85.3, -8.6, -6.2], [-230.5, 85.1, -20.3, -17], [-230.6, 85.1, -23.9, -20.2]], lamp: 'own', pave: rgb(0xa2a4a5) },
  Villalba: { lines: SIERRA, extra: [[-81.4, 149.9, 6, 12.2]], crowd: 1.3, accent: rgb(0x46627a), bespoke: 'villalba', pave: rgb(0xc2bdb2), canopies: [{ a: [-33, 42], d: -5, s: 'wing' }, { a: [-33, 42], d: 9, s: 'wing' }] },
  'Galapagar-La Navata': { lines: SIERRA, crowd: .5, accent: C.green, canopies: [{ a: [-12, 14], d: 3.8, s: 'norte' }], shelters: [{ a: -4, d: -7 }, { a: 86, d: 3.8 }], bridge: [{ a: 57.5, ext: [-9, 6], style: 'truss', col: C.green }], bespoke: 'galapagar' },
  'San Yago': { lines: ['C-8a'], crowd: .4, accent: C.green, shelters: [{ a: 3, d: -7.5 }], bespoke: 'sanYago', lamp: 'post', fence: 'own', pave: rgb(0xb3aea2) },
  'Las Zorreras-Navalquejigo': { lines: ['C-8a'], crowd: .5, accent: C.iron, bespoke: 'lasZorreras', lamp: 'post', pave: rgb(0x9f9d97) },
  'El Escorial': { lines: ['C-8a'], crowd: .9, accent: C.iron, bespoke: 'escorial', lamp: 'own', fence: 'own', pave: rgb(0xc3bfb5) },
  Torrelodones: { lines: SIERRA, crowd: .6, accent: C.green, canopies: [{ a: [-20, 40], d: 3.5, s: 'wing' }, { a: [-20, 40], d: -8, s: 'wing' }], sub: [{ a: -1, dir: 1 }], bespoke: 'torrelodones' },
  'Las Matas': { lines: SIERRA, crowd: .6, accent: C.red, canopies: [{ a: [-45, 35], d: -3.7, s: 'red' }, { a: [-30, 50], d: -16.5, s: 'red' }], sub: [{ a: 36, dir: 1 }], bespoke: 'lasMatas' },
  'Pinar de Las Rozas': { lines: SIERRA, crowd: .7, accent: C.steel, bespoke: 'pinar', lamp: 'own', fence: 'rail', pave: rgb(0x9b9a95) },
  Pirámides: { lines: ['C-1', 'C-7', 'C-10'], crowd: 1, accent: C.red, bespoke: 'piramides', pave: rgb(0xc9c1b1) },
  Delicias: { lines: ['C-1', 'C-7', 'C-10'], crowd: 1.1, accent: C.steel, bespoke: 'delicias', fence: 'own', lamp: 'own', pave: rgb(0xc9c6bc) },
  'Méndez Álvaro': { lines: ['C-1', 'C-10'], crowd: 1.5, accent: rgb(0x767f84), fence: 'own', bespoke: 'mendez', pave: rgb(0xb9b7b1) },
};
const DEF: Cfg = { lines: ['C-7'], crowd: 1, accent: C.steel, canopies: [{ a: [-40, 40], d: 4, s: 'wing' }] };
export const cfgFor = (n: string) => CFG[n] ?? DEF;
/** Position of each route's own station origin in the reference frame: [ahead, right]. Reverse routes face the other way. */
const REF: Record<string, Partial<Record<string, [number, number]>>> = {
  'Alcalá de Henares': { C7R: [89.3, -13.24] }, 'La Garena': { C7R: [.6, -15.27] }, 'Soto del Henares': { C7R: [0, -4.8] }, 'Torrejón de Ardoz': { C7R: [.4, 11.76] }, 'San Fernando de Henares': { C7R: [-20.7, -4.42] }, Coslada: { C7R: [16.1, -15.39] }, Vicálvaro: { C7R: [.5, 6.99] }, 'Santa Eugenia': { C7R: [.4, 0] }, Vallecas: { C7R: [.4, 0] }, 'El Pozo': { C7R: [.5, -3.71] }, 'Asamblea de Madrid-Entrevías': { C7R: [.4, -6] },
  Atocha: { C10F: [-.2, 0], C7R: [-49, -3.84], C10R: [-49.3, -3.84] }, Recoletos: { C10F: [-.2, 0], C7R: [.1, -4.45], C10R: [-.2, -4.45] }, 'Nuevos Ministerios': { C10F: [-.3, 0], C7R: [.3, -4.67], C10R: [0, -4.67] }, 'Chamartín-Clara Campoamor': { C10F: [-4.1, -39.06], C7R: [13.9, -3.96], C10R: [13.9, -3.96] },
  'Ramón y Cajal': { C7R: [79.4, -3.62] }, 'Mirasierra-Paco de Lucía': { C7R: [-1.1, -3.84] }, Pitis: { C7R: [-62.9, -4.06] }, 'Las Rozas': { C10F: [.2, 0], C7R: [-.5, -3.8], C10R: [-.4, -3.8] }, Majadahonda: { C10F: [.2, 0], C7R: [11.9, -3.6], C10R: [12.1, -3.6] }, 'El Barrial-C.C. Pozuelo': { C10F: [.1, 0], C7R: [-2.8, -3.95], C10R: [-2.7, -3.95] }, Pozuelo: { C10F: [.2, 0], C7R: [.5, 9.53], C10R: [.6, 9.53] }, Aravaca: { C10F: [.2, 0], C7R: [.5, -3.51], C10R: [.7, -3.51] },
  'Príncipe Pío': { C10F: [-20.6, 14.71], C7R: [-20.4, 14.7], C10R: [-71.8, -26.28] }, Villalba: { C10R: [-1.4, -24.5], C8F: [-1.4, -14.06], C8R: [34.3, 3.9] }, 'Galapagar-La Navata': { C10R: [1.3, -3.77] }, Torrelodones: { C10R: [.4, -3.96] }, 'Las Matas': { C10R: [43.3, -20.36] }, 'Pinar de Las Rozas': { C10R: [16.6, -3.66], C8F: [16.5, -12.33], C8R: [16.3, -12.33] }, Pirámides: { C10R: [.2, -3.5] }, Delicias: { C10R: [-2.5, -3.6] }, 'Méndez Álvaro': { C10R: [.7, -3.98] },
  'San Yago': { C8F: [5.6, 0], C8R: [4.5, -3.17] }, 'Las Zorreras-Navalquejigo': { C8F: [39.35, 0], C8R: [39.2, -3.45] }, 'El Escorial': { C8F: [1.4, 0], C8R: [-46.85, -5.8] },
};
/** C-8a runs over tracks of the other lines, out of Madrid like C7F and then against C10F: the route whose frame it shares at a station. */
export function twin(name: string, route: string) {
  if (!route.startsWith('C8')) return route; const out = route === 'C8F', r = REF[name] ?? {};
  return 'C7R' in r && !('C10R' in r) || name.startsWith('Chamart') ? (out ? 'C7F' : 'C7R') : 'C10R' in r ? (out ? 'C10R' : 'C10F') : route;
}
/** The player runs against the direction the station was drawn in. */
export const against = (name: string, route: string) => twin(name, route).endsWith('R');
/** Converts reference-frame positions into the player's frame. */
export class Tf {
  readonly s: 1 | -1; private a0: number; private d0: number;
  constructor(name: string, route: string) { this.s = against(name, route) ? -1 : 1; const r = REF[name]?.[route] ?? REF[name]?.[twin(name, route)] ?? [0, 0]; this.a0 = r[0]; this.d0 = r[1]; }
  a = (a: number) => this.s * (a - this.a0); d = (d: number) => this.s * (d - this.d0);
  ra = (r: [number, number]): [number, number] => { const x = this.a(r[0]), y = this.a(r[1]); return x < y ? [x, y] : [y, x]; }; rd = (r: [number, number]): [number, number] => { const x = this.d(r[0]), y = this.d(r[1]); return x < y ? [x, y] : [y, x]; };
}
