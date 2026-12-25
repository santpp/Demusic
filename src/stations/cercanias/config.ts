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
  bldgs?: Bldg[]; over?: (Bldg & { stair: number })[]; crowd: number; accent: RGB; lamp?: 'post' | 'fernando' | 'own'; /* own: lamps and name boards come from the station's own file */ fence?: 'mesh' | 'rail' | 'wall'; extra?: PlatformRect[]; infer?: [number, number]; bespoke?: string;
}
const EAST = ['C-2', 'C-7'], WEST = ['C-7', 'C-10'], NW = ['C-7', 'C-8'], SIERRA = ['C-8', 'C-10'], CORE = ['C-1', 'C-2', 'C-7', 'C-10'];
const granite = rgb(0xcfc8ba), cream = rgb(0xe9dfc8), brickT: RGB = [1, .95, .9], white = rgb(0xeeefec), tile = rgb(0xb0603f), slate = rgb(0x5d6670);
export const CFG: Record<string, Cfg> = {
  'Alcalá de Henares': { lines: EAST, crowd: 1.3, accent: C.wine, lamp: 'fernando', extra: [[-110, 180, -11.6, -1.65]], sub: [{ a: -20, dir: 1 }], bespoke: 'alcala' },
  'La Garena': { lines: EAST, crowd: .8, accent: C.blue, pave: rgb(0xd6d4cd), canopies: [{ a: [-83, 85], d: -7, s: 'arch' }], sub: [{ a: -20, dir: 1 }, { a: 30, dir: -1 }], bldgs: [{ a: [-69, 7], d: [12.4, 30.4], h: 7, floors: 1, wall: 'corr', tint: rgb(0xc9ced0), win: 'curtain', roof: 'vault', roofCol: rgb(0xb4babc), rise: 2.2, trim: C.steel, sign: true }] },
  'Soto del Henares': { lines: EAST, crowd: .7, accent: C.blue, pave: rgb(0xd6d4cd), canopies: [{ a: [-40, 40], d: 4, s: 'flat' }, { a: [-40, 40], d: -9, s: 'flat' }], sub: [{ a: 62, dir: 1 }], bldgs: [{ a: [53, 97], d: [-24.5, -12.4], h: 6.7, floors: 1, wall: 'panel', tint: white, win: 'curtain', roof: 'flat', trim: C.steel, sign: true }] },
  'Torrejón de Ardoz': { lines: EAST, crowd: 1.3, accent: C.red, canopies: [{ a: [-62, 58], d: 5.8, s: 'red' }, { a: [-95, -30], d: 22, s: 'red' }], bridge: [{ a: -56, out: true, ext: [-10, 26], style: 'truss', col: C.steel }], bldgs: [{ a: [-47, -27], d: [-39.6, -16], h: 7.4, floors: 2, wall: 'brick', tint: brickT, trim: white, roof: 'flat', win: 'grid' }, { a: [-102, -54], d: [26, 41.8], h: 7, floors: 1, wall: 'panel', tint: white, win: 'curtain', roof: 'flat', trim: C.wine, sign: true }] },
  'San Fernando de Henares': { lines: EAST, crowd: 1, accent: C.steel, canopies: [{ a: [-70, 45], d: 3.8, s: 'wing' }, { a: [-32, 50], d: -10, s: 'wing' }], sub: [{ a: -12, dir: -1 }], bldgs: [{ a: [-93, -33], d: [-20.1, -12.2], h: 6, floors: 1, wall: 'brick', tint: brickT, trim: cream, roof: 'flat', win: 'band', sign: true }] },
  Coslada: { lines: EAST, crowd: 1.2, accent: C.steel, canopies: [{ a: [14, 78], d: 3.5, s: 'wing' }, { a: [14, 78], d: -10.5, s: 'wing' }], over: [{ a: [-38, 8], d: [-24.9, 15.8], y0: 6.7, h: 11, floors: 1, wall: 'corr', tint: rgb(0xb9c0c3), win: 'curtain', roof: 'flat', trim: C.dark, sign: true, stair: 1 }] },
  Vicálvaro: { lines: EAST, crowd: 1.3, accent: C.steel, canopies: [{ a: [-56, 63], d: 3.6, s: 'wing' }, { a: [-57, 62], d: 14.5, s: 'wing' }], bridge: [{ a: 66, out: true, ext: [2, 27], style: 'glass', col: C.steel }], bldgs: [{ a: [-39, 42], d: [21.2, 44], h: 5.9, floors: 1, wall: 'panel', tint: rgb(0xd8dad6), win: 'curtain', roof: 'flat', trim: C.dark, sign: true }] },
  'Santa Eugenia': { lines: EAST, crowd: 1.1, accent: C.steel, canopies: [{ a: [-120, -1], d: 5, s: 'wing' }, { a: [-62, -20], d: -8, s: 'wing' }], sub: [{ a: 16, dir: -1 }], bldgs: [{ a: [-94, -65], d: [-27.5, -10.8], h: 5.2, floors: 1, wall: 'brick', tint: brickT, trim: cream, roof: 'flat', win: 'band', sign: true }], bespoke: 'memorial' },
  Vallecas: { lines: ['C-2', 'C-7', 'C-8'], crowd: 1.1, accent: C.steel, bespoke: 'vallecas', lamp: 'own', pave: rgb(0xa5a39c) },
  'El Pozo': { lines: EAST, crowd: 1, accent: rgb(0x4d6d8c), canopies: [{ a: [-49, 41], d: 4, s: 'flat' }], sub: [{ a: 54, dir: 1 }], bespoke: 'pozo' },
  'Asamblea de Madrid-Entrevías': { lines: EAST, crowd: 1.1, accent: C.red, extra: [[-105, 105, -11.7, -7.6]], bespoke: 'asamblea', pave: rgb(0xd2cfc7) },
  Atocha: { lines: ['C-1', 'C-2', 'C-3', 'C-4', 'C-5', 'C-7', 'C-8', 'C-10'], crowd: 2.6, accent: C.dark, bespoke: 'atocha', infer: [-58, 13], pave: [1, 1, 1] },
  Recoletos: { lines: CORE, crowd: 1.5, accent: C.steel, bespoke: 'recoletos', pave: rgb(0xdcdad3) },
  'Nuevos Ministerios': { lines: ['C-1', 'C-2', 'C-3', 'C-4', 'C-7', 'C-8', 'C-10'], crowd: 2.4, accent: C.red, bespoke: 'nm', extra: [[-99.5, 99.6, 25.3, 30.8]], pave: rgb(0xe4e0d6) },
  'Chamartín-Clara Campoamor': { lines: ['C-1', 'C-2', 'C-3', 'C-4', 'C-7', 'C-8', 'C-10'], crowd: 2.4, accent: C.steel, bespoke: 'chamartin', infer: [-92, 14], pave: rgb(0x9f6259), sub: [{ a: -50, dir: -1 }, { a: -26, dir: 1 }] },
  'Ramón y Cajal': { lines: NW, crowd: .9, accent: C.steel, canopies: [{ a: [8, 70], d: 4, s: 'conc' }, { a: [8, 110], d: -9, s: 'conc' }], over: [{ a: [-42, -4], d: [-31, 9.1], y0: 6.7, h: 11.4, floors: 1, wall: 'conc', tint: rgb(0xc3bfb4), win: 'band', roof: 'flat', trim: rgb(0xa9a59b), sign: true, stair: 1 }] },
  'Mirasierra-Paco de Lucía': { lines: NW, crowd: .9, accent: C.dark, pave: rgb(0xd6d4cd), canopies: [{ a: [-80, -19], d: 4, s: 'flat' }, { a: [-80, -19], d: -8, s: 'flat' }], over: [{ a: [-124, -84], d: [-28.5, 19.1], y0: 6.8, h: 12.2, floors: 1, wall: 'panel', tint: rgb(0xe3e4e1), win: 'curtain', roof: 'flat', trim: C.dark, sign: true, stair: 1 }], fence: 'wall', bespoke: 'mirasierra' },
  Pitis: { lines: NW, crowd: .8, accent: C.steel, canopies: [{ a: [-76, 5], d: -8, s: 'wing' }, { a: [-77, 5], d: 5, s: 'wing' }], sub: [{ a: 16, dir: 1 }], bldgs: [{ a: [-99, -5], d: [-26.8, -13.9], h: 5, floors: 1, wall: 'panel', tint: rgb(0xdadbd7), win: 'band', roof: 'flat', trim: C.steel, sign: true }] },
  'Las Rozas': { lines: WEST, crowd: .9, accent: C.red, lamp: 'post', canopies: [{ a: [-70, 11], d: 3, s: 'red' }, { a: [-70, 12], d: -7.6, s: 'red' }], bridge: [{ a: 57, out: true, ext: [-8, 6], style: 'truss', col: rgb(0x7f878c) }], bldgs: [{ a: [-42, -15], d: [8.5, 23.6], h: 6.6, floors: 2, wall: 'plaster', tint: cream, trim: granite, roof: 'hip', roofCol: tile, win: 'grid', base: granite, quoin: true, sign: true }] },
  Majadahonda: { lines: WEST, crowd: 1, accent: C.red, canopies: [{ a: [-60, 20], d: 3.8, s: 'red' }, { a: [-60, 20], d: -8, s: 'red' }], sub: [{ a: 34, dir: 1 }], bldgs: [{ a: [-108, -85], d: [6.5, 23.4], h: 7.1, floors: 2, wall: 'brick', tint: brickT, trim: white, roof: 'flat', win: 'grid', sign: true }] },
  'El Barrial-C.C. Pozuelo': { lines: WEST, crowd: .8, accent: rgb(0x9c2f28), bespoke: 'barrial', pave: rgb(0xc9c3b6) },
  Pozuelo: { lines: WEST, crowd: .9, accent: C.green, lamp: 'fernando', bespoke: 'pozuelo', pave: rgb(0xc4bcac), canopies: [{ a: [-48, 22], d: 4.6, s: 'wing' }, { a: [-26, 11], d: 17.5, s: 'norte' }], sub: [{ a: 21, dir: 1 }] },
  Aravaca: { lines: WEST, crowd: .9, accent: C.steel, bespoke: 'aravaca', pave: rgb(0xb9b5ac) },
  'Príncipe Pío': { lines: WEST, crowd: 2, accent: C.iron, bespoke: 'pio', extra: [[-85.6, 85.6, 1.6, 5.9], [-127, 85.7, 5.8, 13.8], [-158.6, 85.3, -8.6, -6.2], [-230.5, 85.1, -20.3, -17], [-230.6, 85.1, -23.9, -20.2]], lamp: 'own', pave: rgb(0xa2a4a5) },
  Villalba: { lines: SIERRA, extra: [[-81.4, 149.9, 6, 12.2]], crowd: 1.3, accent: rgb(0x46627a), bespoke: 'villalba', pave: rgb(0xc2bdb2), canopies: [{ a: [-33, 42], d: -5, s: 'wing' }, { a: [-33, 42], d: 9, s: 'wing' }] },
  'Galapagar-La Navata': { lines: SIERRA, crowd: .5, accent: C.green, canopies: [{ a: [-12, 14], d: 3.8, s: 'norte' }], shelters: [{ a: -4, d: -7 }, { a: 58, d: 3.8 }], bridge: [{ a: 40, ext: [-9, 6], style: 'truss', col: C.green }], bldgs: [{ a: [3, 20], d: [6.2, 14.1], h: 4.5, floors: 1, wall: 'stone', tint: granite, trim: rgb(0xb5623f), roof: 'gable', roofCol: tile, win: 'arch', sign: true }, { a: [-23, -14], d: [7.5, 17], h: 2.9, floors: 1, wall: 'stone', tint: granite, trim: granite, roof: 'gable', roofCol: tile, win: 'none' }] },
  Torrelodones: { lines: SIERRA, crowd: .6, accent: C.green, canopies: [{ a: [-20, 40], d: 3.5, s: 'wing' }, { a: [-20, 40], d: -8, s: 'wing' }], sub: [{ a: 52, dir: 1 }], bldgs: [{ a: [-5, 37], d: [-26.2, -15], h: 5, floors: 1, wall: 'stone', tint: granite, trim: rgb(0xe3ddcf), roof: 'hip', roofCol: tile, win: 'arch', quoin: true, sign: true }] },
  'Las Matas': { lines: SIERRA, crowd: .6, accent: C.red, canopies: [{ a: [-45, 35], d: -3.7, s: 'red' }, { a: [-30, 50], d: -16.5, s: 'red' }], sub: [{ a: 48, dir: 1 }], bldgs: [{ a: [-1, 52], d: [-40, -23.7], h: 5.2, floors: 1, wall: 'brick', tint: brickT, trim: cream, roof: 'flat', win: 'band', sign: true }] },
  'Pinar de Las Rozas': { lines: SIERRA, crowd: .7, accent: C.steel, bespoke: 'pinar', lamp: 'own', fence: 'rail', pave: rgb(0x9b9a95) },
  Pirámides: { lines: ['C-1', 'C-7', 'C-10'], crowd: 1, accent: C.green, bespoke: 'piramides', pave: rgb(0xd3d0c8) },
  Delicias: { lines: ['C-1', 'C-7', 'C-10'], crowd: .9, accent: C.green, bespoke: 'delicias', canopies: [{ a: [-44, 40], d: 3.6, s: 'wing' }, { a: [-44, 40], d: -6.5, s: 'wing' }], fence: 'wall' },
  'Méndez Álvaro': { lines: ['C-1', 'C-5', 'C-7', 'C-10'], crowd: 1.5, accent: C.steel, canopies: [{ a: [-86, 30], d: 4, s: 'wing' }, { a: [-86, 30], d: -8.5, s: 'wing' }], over: [{ a: [38, 69], d: [-12, 36], y0: 6.8, h: 13.4, floors: 2, wall: 'brick', tint: brickT, win: 'band', roof: 'flat', trim: rgb(0xd5d2c8), sign: true, stair: -1 }], bldgs: [{ a: [23, 37], d: [-23, -12.4], h: 5.5, floors: 1, wall: 'brick', tint: brickT, win: 'band', roof: 'flat', trim: rgb(0xd5d2c8) }] },
};
const DEF: Cfg = { lines: ['C-7'], crowd: 1, accent: C.steel, canopies: [{ a: [-40, 40], d: 4, s: 'wing' }] };
export const cfgFor = (n: string) => CFG[n] ?? DEF;
/** Position of each route's own station origin in the reference frame: [ahead, right]. Reverse routes face the other way. */
const REF: Record<string, Partial<Record<string, [number, number]>>> = {
  'Alcalá de Henares': { C7R: [89.3, -13.24] }, 'La Garena': { C7R: [.6, -15.27] }, 'Soto del Henares': { C7R: [0, -4.8] }, 'Torrejón de Ardoz': { C7R: [.4, 11.76] }, 'San Fernando de Henares': { C7R: [-20.7, -4.42] }, Coslada: { C7R: [16.1, -15.39] }, Vicálvaro: { C7R: [.5, 6.99] }, 'Santa Eugenia': { C7R: [.4, 0] }, Vallecas: { C7R: [.4, 0] }, 'El Pozo': { C7R: [.5, -3.71] }, 'Asamblea de Madrid-Entrevías': { C7R: [.4, -6] },
  Atocha: { C10F: [-.2, 0], C7R: [-49, -3.84], C10R: [-49.3, -3.84] }, Recoletos: { C10F: [-.2, 0], C7R: [.1, -4.45], C10R: [-.2, -4.45] }, 'Nuevos Ministerios': { C10F: [-.3, 0], C7R: [.3, -4.67], C10R: [0, -4.67] }, 'Chamartín-Clara Campoamor': { C10F: [-4.1, -39.06], C7R: [13.9, -3.96], C10R: [-3.8, -23.65] },
  'Ramón y Cajal': { C7R: [79.4, -3.62] }, 'Mirasierra-Paco de Lucía': { C7R: [-1.1, -3.84] }, Pitis: { C7R: [-62.9, -4.06] }, 'Las Rozas': { C10F: [.2, 0], C7R: [-.5, -3.8], C10R: [-.4, -3.8] }, Majadahonda: { C10F: [.2, 0], C7R: [11.9, -3.6], C10R: [12.1, -3.6] }, 'El Barrial-C.C. Pozuelo': { C10F: [.1, 0], C7R: [-2.8, -3.95], C10R: [-2.7, -3.95] }, Pozuelo: { C10F: [.2, 0], C7R: [.5, 9.53], C10R: [.6, 9.53] }, Aravaca: { C10F: [.2, 0], C7R: [.5, -3.51], C10R: [.7, -3.51] },
  'Príncipe Pío': { C10F: [-20.6, 14.71], C7R: [-20.4, 14.7], C10R: [-71.8, -26.28] }, Villalba: { C10R: [-1.4, -24.5] }, 'Galapagar-La Navata': { C10R: [1.3, -3.77] }, Torrelodones: { C10R: [.4, -3.96] }, 'Las Matas': { C10R: [43.3, -20.36] }, 'Pinar de Las Rozas': { C10R: [16.6, -3.66] }, Pirámides: { C10R: [.2, -3.5] }, Delicias: { C10R: [-2.5, -3.6] }, 'Méndez Álvaro': { C10R: [.7, -3.98] },
};
/** Converts reference-frame positions into the player's frame. */
export class Tf {
  readonly s: 1 | -1; private a0: number; private d0: number;
  constructor(name: string, route: string) { this.s = route.endsWith('R') ? -1 : 1; const r = REF[name]?.[route] ?? [0, 0]; this.a0 = r[0]; this.d0 = r[1]; }
  a = (a: number) => this.s * (a - this.a0); d = (d: number) => this.s * (d - this.d0);
  ra = (r: [number, number]): [number, number] => { const x = this.a(r[0]), y = this.a(r[1]); return x < y ? [x, y] : [y, x]; }; rd = (r: [number, number]): [number, number] => { const x = this.d(r[0]), y = this.d(r[1]); return x < y ? [x, y] : [y, x]; };
}
