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
  bridge?: { a: number; ext: [number, number]; style: BridgeStyle; col: RGB; lifts?: boolean; out?: boolean; /** Passes over the platforms without stairs to them. */ bare?: boolean }[]; road?: { a: number; w: number }[]; sub?: { a: number; dir: 1 | -1 }[]; /** True ends of the platform at d. */ reach?: { d: number; a: [number, number] }; shelters?: { a: number; d: number }[];
  bldgs?: Bldg[]; over?: (Bldg & { stair: number })[]; crowd: number; accent: RGB; lamp?: 'post' | 'fernando' | 'own'; /* own: lamps and name boards come from the station's own file */ fence?: 'mesh' | 'rail' | 'wall' | 'own'; extra?: PlatformRect[]; infer?: [number, number]; bespoke?: string;
}
const EAST = ['C-2', 'C-7'], WEST = ['C-7', 'C-10'], NW = ['C-7', 'C-8'], SIERRA = ['C-8', 'C-10'], CORE = ['C-1', 'C-2', 'C-7', 'C-10'];
const granite = rgb(0xcfc8ba), cream = rgb(0xe9dfc8), brickT: RGB = [1, .95, .9], white = rgb(0xeeefec), tile = rgb(0xb0603f), slate = rgb(0x5d6670);
const RURAL = { lines: ['R'], accent: C.iron, lamp: 'post' as const, pave: rgb(0xaba79d) };
export const CFG: Record<string, Cfg> = {
  'Alcalá de Henares': { lines: EAST, crowd: 1.3, accent: C.wine, lamp: 'fernando', extra: [[-110, 180, -11.6, -1.65]], sub: [{ a: -36, dir: 1 }], bespoke: 'alcala' },
  'La Garena': { lines: EAST, crowd: .8, accent: rgb(0x8f989b), pave: rgb(0xd6d4cd), sub: [{ a: -31, dir: 1 }], bespoke: 'garena' },
  'Soto del Henares': { lines: EAST, crowd: .7, accent: rgb(0x8b9499), pave: rgb(0xb7b7b6), sub: [{ a: 47, dir: 1 }], bespoke: 'soto' },
  'Torrejón de Ardoz': { lines: EAST, crowd: 1.3, accent: rgb(0x4b5155), pave: rgb(0xcdbeb4), bridge: [{ a: -56, bare: true, ext: [-10, 25.1], style: 'truss', col: rgb(0xb9bdba) }], sub: [{ a: 14, dir: -1 }], bespoke: 'torrejon' },
  'San Fernando de Henares': { lines: EAST, crowd: 1, accent: rgb(0x24493d), sub: [{ a: -38, dir: 1 }], bespoke: 'sanFernando' },
  Coslada: { lines: EAST, crowd: 1.2, accent: rgb(0x8d979c), pave: rgb(0xb0867b), sub: [{ a: 61, dir: 1 }], bespoke: 'coslada' },
  Vicálvaro: { lines: EAST, crowd: 1.3, accent: rgb(0x7f878b), pave: rgb(0xb4afa8), sub: [{ a: -8, dir: 1 }], bespoke: 'vicalvaro' },
  'Santa Eugenia': { lines: EAST, crowd: 1.1, accent: rgb(0x5a6063), pave: rgb(0xa6a6a5), sub: [{ a: -42, dir: 1 }], bespoke: 'santaEugenia' },
  Vallecas: { lines: ['C-2', 'C-7', 'C-8'], crowd: 1.1, accent: C.steel, bespoke: 'vallecas', lamp: 'own', pave: rgb(0xa5a39c) },
  'El Pozo': { lines: EAST, crowd: 1, accent: rgb(0x6f7a80), lamp: 'own', bespoke: 'pozo' },
  'Asamblea de Madrid-Entrevías': { lines: EAST, crowd: 1.35, accent: C.red, extra: [[-105, 105, -11.7, -7.6], [-105, 105, 1.68, 5.72]], bespoke: 'asamblea', pave: rgb(0xb9b6ad) },
  Atocha: { lines: ['C-1', 'C-2', 'C-3', 'C-4', 'C-5', 'C-7', 'C-8', 'C-10'], crowd: 2.6, accent: C.dark, bespoke: 'atocha', infer: [-58, 13], pave: [1, 1, 1] },
  Recoletos: { lines: CORE, crowd: 1.5, accent: C.red, bespoke: 'recoletos', pave: rgb(0xdcdad3) },
  'Nuevos Ministerios': { lines: ['C-1', 'C-2', 'C-3', 'C-4', 'C-7', 'C-8', 'C-10'], crowd: 2.4, accent: C.red, bespoke: 'nm', extra: [[-99.5, 99.6, 25.3, 30.8]], pave: rgb(0xe4e0d6) },
  'Chamartín-Clara Campoamor': { lines: ['C-1', 'C-2', 'C-3', 'C-4', 'C-7', 'C-8', 'C-10'], crowd: 2.4, accent: C.steel, bespoke: 'chamartin', infer: [-92, 14], pave: rgb(0x9f6259), sub: [{ a: -50, dir: -1 }, { a: -26, dir: 1 }] },
  'Ramón y Cajal': { lines: NW, crowd: .9, accent: C.steel, bespoke: 'ramonycajal', lamp: 'own', fence: 'own', pave: rgb(0x6f6b69) },
  'Mirasierra-Paco de Lucía': { lines: NW, crowd: .9, accent: C.dark, pave: rgb(0xc4c2bc), fence: 'own', bespoke: 'mirasierra' },
  Pitis: { lines: NW, crowd: .8, accent: C.steel, bespoke: 'pitis', lamp: 'own', fence: 'own', pave: rgb(0x96695f) },
  'Las Rozas': { lines: WEST, crowd: .9, accent: C.red, lamp: 'post', canopies: [{ a: [-70, 11], d: 3, s: 'red' }, { a: [-70, 12], d: -7.6, s: 'red' }], bespoke: 'lasRozas' },
  Majadahonda: { lines: WEST, crowd: 1, accent: rgb(0x4d5559), pave: rgb(0xa9988b), sub: [{ a: -76, dir: 1 }], bespoke: 'majadahonda' },
  'El Barrial-C.C. Pozuelo': { lines: WEST, crowd: .8, accent: rgb(0x9c2f28), bespoke: 'barrial', pave: rgb(0xc9c3b6) },
  Pozuelo: { lines: WEST, crowd: .9, accent: C.green, lamp: 'fernando', bespoke: 'pozuelo', pave: rgb(0xc4bcac), canopies: [{ a: [-48, 22], d: 4.6, s: 'wing' }, { a: [-26, 11], d: 17.5, s: 'norte' }], sub: [{ a: 21, dir: 1 }] },
  Aravaca: { lines: WEST, crowd: .9, accent: C.steel, bespoke: 'aravaca', pave: rgb(0xb9b5ac) },
  'Príncipe Pío': { lines: WEST, crowd: 2, accent: C.iron, bespoke: 'pio', extra: [[-85.6, 85.6, 1.6, 5.9], [-127, 85.7, 5.8, 13.8], [-158.6, 85.3, -8.6, -6.2], [-230.5, 85.1, -20.3, -17], [-230.6, 85.1, -23.9, -20.2]], lamp: 'own', pave: rgb(0xa2a4a5) },
  Villalba: { lines: SIERRA, extra: [[-81.4, 149.9, 6, 12.2]], crowd: 1.3, accent: rgb(0x46627a), bespoke: 'villalba', pave: rgb(0xc2bdb2), canopies: [{ a: [-33, 42], d: -5, s: 'wing' }, { a: [-33, 42], d: 9, s: 'wing' }] },
  'Galapagar-La Navata': { lines: SIERRA, crowd: .5, accent: C.green, canopies: [{ a: [-12, 14], d: 3.8, s: 'norte' }], shelters: [{ a: -4, d: -7 }, { a: 86, d: 3.8 }], bridge: [{ a: 57.5, ext: [-9, 6], style: 'truss', col: C.green }], bespoke: 'galapagar' },
  'San Yago': { lines: ['C-8a'], crowd: .4, accent: C.green, shelters: [{ a: 3, d: -7.5 }], bespoke: 'sanYago', lamp: 'post', fence: 'own', pave: rgb(0xb3aea2) },
  'Los Negrales': { lines: ['C-8b'], crowd: .3, accent: rgb(0xc3202b), bespoke: 'losNegrales', lamp: 'own', fence: 'own', pave: rgb(0xb9a78c) },
  Alpedrete: { lines: ['C-8b'], crowd: .3, accent: rgb(0x1f4a3c), bespoke: 'alpedrete', lamp: 'own', fence: 'own', pave: rgb(0xa9a59b) },
  'Collado Mediano': { lines: ['C-8b'], crowd: .35, accent: rgb(0x2a5a44), bespoke: 'collado', lamp: 'own', pave: rgb(0xbdb6a6) },
  'Los Molinos-Guadarrama': { lines: ['C-8b'], crowd: .35, accent: rgb(0x1f5a3c), bespoke: 'losMolinos', lamp: 'own', fence: 'own', pave: rgb(0xa7a49b) },
  Cercedilla: { lines: ['C-8b', 'C-9'], crowd: .6, accent: rgb(0x6d2a24), bespoke: 'cercedilla', lamp: 'own', fence: 'own', pave: rgb(0xa9a49a) },
  'Las Zorreras-Navalquejigo': { lines: ['C-8a'], crowd: .5, accent: C.iron, bespoke: 'lasZorreras', lamp: 'post', pave: rgb(0x9f9d97) },
  'El Escorial': { lines: ['C-8a'], crowd: .9, accent: C.iron, bespoke: 'escorial', lamp: 'own', fence: 'own', pave: rgb(0xc3bfb5) },
  // Cercedilla to Segovia: platforms as mapped; the rest waits for photographs
  Tablada: { ...RURAL, crowd: .1 }, Gudillos: { ...RURAL, crowd: .08 }, 'San Rafael': { ...RURAL, crowd: .3 }, 'El Espinar': { ...RURAL, crowd: .3 }, 'Los Ángeles de San Rafael': { ...RURAL, crowd: .12 }, 'Otero-Herreros': { ...RURAL, crowd: .12 }, 'Ortigosa del Monte': { ...RURAL, crowd: .12 }, 'Navas de Riofrío-La Losa': { ...RURAL, crowd: .15 }, Segovia: { lines: ['R'], crowd: .7, accent: C.iron, pave: rgb(0xb5b0a6) },
  Zarzalejo: { lines: ['C-8a'], crowd: .4, accent: rgb(0x2b8a72), bespoke: 'zarzalejo', lamp: 'own', fence: 'own', pave: rgb(0xc3c0b6) },
  'Robledo de Chavela': { lines: ['C-8a'], crowd: .3, accent: rgb(0x1f6a42), bespoke: 'robledo', reach: { d: 2.7, a: [-109, 99] }, lamp: 'own', fence: 'own', pave: rgb(0xbfb0a2) },
  'Santa María de la Alameda-Peguerinos': { lines: ['C-8a'], crowd: .25, accent: rgb(0x2c6145), bespoke: 'santaMaria', lamp: 'own', fence: 'own', pave: rgb(0xa89a8c) },
  Torrelodones: { lines: SIERRA, crowd: .6, accent: C.green, sub: [{ a: -1, dir: 1 }], bespoke: 'torrelodones' },
  'Las Matas': { lines: SIERRA, crowd: .6, accent: rgb(0xe4e4e0), pave: rgb(0x977973), sub: [{ a: 36, dir: 1 }], bespoke: 'lasMatas' },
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
  'Los Negrales': { C8R: [1.19, 0] }, Alpedrete: { C8R: [.97, 0] }, 'Collado Mediano': { C8R: [0, 0] }, 'Los Molinos-Guadarrama': { C8R: [-.76, 0] }, Cercedilla: { C8R: [-1.52, 0] },
  Zarzalejo: { C8R: [-4.47, -4.18] }, 'Robledo de Chavela': { C8R: [-82.47, -4.25] }, 'Santa María de la Alameda-Peguerinos': { C8R: [-2.27, -9.06] },
};
/** C-8b, and C-8a to Santa María, have the same track as C-8a as far as Villalba or El Escorial; the stations beyond are drawn in its own frame. The Regional to Segovia runs over the C-8b. */
const trunk = (r: string) => r.replace(/C8[BS]|MS/, 'C8');
/** C-8a runs over tracks of the other lines, out of Madrid like C7F and then against C10F: the route whose frame it shares at a station. */
export function twin(name: string, route0: string) {
  const route = trunk(route0);
  if (!route.startsWith('C8')) return route; const out = route === 'C8F', r = REF[name] ?? {};
  return 'C7R' in r && !('C10R' in r) || name.startsWith('Chamart') ? (out ? 'C7F' : 'C7R') : 'C10R' in r ? (out ? 'C10R' : 'C10F') : route;
}
/** The player runs against the direction the station was drawn in. */
export const against = (name: string, route: string) => twin(name, route).endsWith('R');
/** Converts reference-frame positions into the player's frame. */
export class Tf {
  readonly s: 1 | -1; private a0: number; private d0: number;
  constructor(name: string, route: string) { this.s = against(name, route) ? -1 : 1; const r = REF[name]?.[trunk(route)] ?? REF[name]?.[twin(name, route)] ?? [0, 0]; this.a0 = r[0]; this.d0 = r[1]; }
  a = (a: number) => this.s * (a - this.a0); d = (d: number) => this.s * (d - this.d0);
  ra = (r: [number, number]): [number, number] => { const x = this.a(r[0]), y = this.a(r[1]); return x < y ? [x, y] : [y, x]; }; rd = (r: [number, number]): [number, number] => { const x = this.d(r[0]), y = this.d(r[1]); return x < y ? [x, y] : [y, x]; };
}
