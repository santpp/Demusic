import * as THREE from 'three';

/** Scanned surfaces from Poly Haven (CC0), evened out so that they repeat quietly: `<name>-c.webp` colour, `<name>-n.webp` normals. */
const NAMES = ['asphalt', 'paving', 'grass', 'earth', 'concrete', 'brick', 'plaster', 'tiles', 'stone'] as const;
export type Surface = typeof NAMES[number];
const img = new Map<string, HTMLImageElement>(); let once: Promise<void> | null = null;
export function loadPhotos() {
  return once ??= Promise.all(NAMES.flatMap(n => ['c', 'n'].map(async k => { try { const i = new Image(); i.src = `${import.meta.env.BASE_URL}tex/${n}-${k}.webp`; await i.decode(); img.set(n + k, i); } catch { /* the drawn surface is used instead */ } }))).then(() => {});
}
export const photo = (n: Surface) => img.get(n + 'c');
function canvas(i: HTMLImageElement, n: number) { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, n, n); return c; }
/** Colour and normals as pixels, for the ground's layers. */
export function pixels(k: number, n: number) {
  const c = img.get(NAMES[k] + 'c'), m = img.get(NAMES[k] + 'n'); if (!c || !m) return null; const px = (i: HTMLImageElement) => canvas(i, n).getContext('2d')!.getImageData(0, 0, n, n).data; return { c: px(c), n: px(m) };
}
/** A colour map and its normal map, `rep` copies to one unit of uv. */
export function pair(n: Surface, size: number, rep = 1): [THREE.CanvasTexture, THREE.Texture] | null {
  const c = img.get(n + 'c'), m = img.get(n + 'n'); if (!c || !m) return null;
  const mk = (i: HTMLImageElement, srgb: boolean) => { const t = new THREE.CanvasTexture(canvas(i, size)); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 8; return t; };
  return [mk(c, true), mk(m, false)];
}
/** Lays the grain of a grey scan over a drawing, turned and shifted by `r` so that neighbours differ. `s` is the size in canvas units of a whole scan. */
export function overlay(g: CanvasRenderingContext2D, n: Surface, x: number, y: number, w: number, h: number, s: number, r: () => number, k = 1) {
  const i = img.get(n + 'c'); if (!i) return false; const e = i.width, sw = Math.min(e, w / s * e), sh = Math.min(e, h / s * e); g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = k; g.drawImage(i, r() * (e - sw), r() * (e - sh), sw, sh, x, y, w, h); g.restore(); return true;
}
