// Character of each Line 2 station. Documented: Goya (Goya engravings), Retiro (cartoon figures), Alsacia (abstract
// mural), Sevilla (2019 refit with a recovered ceramic advertisement), interchanges. Colours are otherwise a reading.
import { LINES } from './tex';
export type Mural = 'goya' | 'retiro' | 'alsacia' | 'sevilla' | 'opera' | 'ventas' | 'canal';
export interface Style {
  fam: 'vault' | 'box';
  wall: 'vitrex' | 'bevel' | 'panel' | 'stone'; wallC: number; accent: number;   // accent: skirting line, portals, seats
  band: number; bandText: number;                                                // name band above the panels
  vault: 'ribs' | 'smooth' | 'bevel'; vaultC: number; floor: number; warm: number;
  links: (keyof typeof LINES)[]; linkText?: string; mural?: Mural; muralAll?: boolean; stripe?: number;
}
const V: Style = { fam: 'vault', wall: 'vitrex', wallC: 0xf1ead8, accent: 0x1f3f86, band: 0x1b3a80, bandText: 0xffffff, vault: 'ribs', vaultC: 0xe9d9ae, floor: 0x8d8880, warm: 0xfff4e2, links: [] };
const B: Style = { fam: 'box', wall: 'panel', wallC: 0xffffff, accent: 0xffffff, band: 0x1b3a80, bandText: 0xffffff, vault: 'smooth', vaultC: 0xd9dcdc, floor: 0x9da0a1, warm: 0xf6faff, links: [] };
export const STYLES: Record<string, Style> = {
  'Las Rosas': { ...B, wallC: 0xd9577f, accent: 0xa82453, stripe: 0xf3c3d2 },
  'Avenida de Guadalajara': { ...B, wallC: 0x4c9d5b, accent: 0x22693a, stripe: 0xc6e2b4 },
  'Alsacia': { ...B, wallC: 0x3b7fc4, accent: 0x1c4f8c, stripe: 0xf0f3f5, mural: 'alsacia' },
  'La Almudena': { ...B, wallC: 0xe39a3b, accent: 0xb4631b, stripe: 0xf6e3bd },
  'La Elipa': { ...B, wallC: 0xc9d04a, accent: 0x7b8a1f, stripe: 0xf4f4e6 },
  'Ventas': { ...V, wallC: 0xf3e3c3, accent: 0xa33a26, band: 0xa33a26, vault: 'smooth', vaultC: 0xf1ece0, mural: 'ventas', links: ['5'] },
  'Manuel Becerra': { ...V, wallC: 0xf0f0ea, accent: 0x4b7f99, vault: 'ribs', vaultC: 0xe4e3d8, links: ['6'] },
  'Goya': { ...V, wallC: 0xefe4cd, accent: 0x5b3a26, band: 0x3b2a20, vault: 'smooth', vaultC: 0xefe9dc, floor: 0x86796c, mural: 'goya', muralAll: true, links: ['4'] },
  'Príncipe de Vergara': { ...V, wallC: 0xf4f5f3, accent: 0x2a5ea5, vault: 'smooth', vaultC: 0xeef0ef, floor: 0x9a9b9a, links: ['9'], warm: 0xf8fbff },
  'Retiro': { ...V, wallC: 0xf4efd9, accent: 0x2f6e3b, band: 0x2f6e3b, vault: 'smooth', vaultC: 0xf0ecdd, mural: 'retiro', muralAll: true },
  'Banco de España': { ...V, wall: 'stone', wallC: 0xe9e2d3, accent: 0x8a6d3b, vault: 'smooth', vaultC: 0xf3efe4, floor: 0x8b8379 },
  'Sevilla': { ...V, wallC: 0xfafaf8, accent: 0x2b2f36, vault: 'smooth', vaultC: 0xf6f7f6, floor: 0x7d7f82, mural: 'sevilla', warm: 0xfafcff },
  'Sol': { ...V, wallC: 0xf7f8f8, accent: 0xd5121e, vault: 'smooth', vaultC: 0xf2f4f4, floor: 0x8f9092, links: ['1', '3', 'C'], linkText: 'Cercanías', warm: 0xfafcff },
  'Ópera': { ...V, wallC: 0xf3ecdc, accent: 0x1b3a80, vault: 'ribs', vaultC: 0xe8d6a6, floor: 0x77716a, mural: 'opera', links: ['5', 'R'] },
  'Santo Domingo': { ...V, wallC: 0xe6ecef, accent: 0x2d6f94, vault: 'ribs', vaultC: 0xe3e4dc },
  'Noviciado': { ...V, wall: 'bevel', wallC: 0xf7f5ec, accent: 0x25508a, vault: 'bevel', vaultC: 0xf7f5ec, links: ['3', '10'], linkText: 'Plaza de España' },
  'San Bernardo': { ...V, wallC: 0xf2e9d2, accent: 0x7a4a2a, vault: 'ribs', vaultC: 0xe9dcb8, links: ['4'] },
  'Quevedo': { ...V, wall: 'bevel', wallC: 0xf9f8f3, accent: 0x9c1f2a, vault: 'smooth', vaultC: 0xf4f1e6 },
  'Canal': { ...V, wallC: 0xdfeaf0, accent: 0x1f7fae, vault: 'smooth', vaultC: 0xeff3f4, floor: 0x90979b, mural: 'canal', links: ['7'], warm: 0xf6faff },
  'Cuatro Caminos': { ...V, wallC: 0xf6f7f5, accent: 0x2f8fc2, vault: 'smooth', vaultC: 0xf0f2f1, floor: 0x94979a, links: ['1', '6'], warm: 0xf8fbff },
};
export const styleOf = (n: string): Style => STYLES[n] ?? V;
