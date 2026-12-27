// The aerial photograph under the city: one file per 2 km square, with the ground of every tile, roof colours and the trees seen from above.
import * as THREE from 'three';
import { loadJson } from './load';
import { bytes, packOf, read, type Sheet } from './photofile';
export interface Shot { /** Ground, north up. */ map: THREE.Texture; /** Linear roof colour by building number; null where the photo had none. */ roof(i: number): THREE.Color | null; /** x, y, crown radius in metres. */ trees: Float32Array }
const sheets = new Map<string, Promise<Sheet | null>>();
/** A square's file; null where there is none, and the ground is painted from the map instead. */
export function sheet(x: number, y: number, keep = 14): Promise<Sheet | null> {
  const k = `${x}_${y}`, had = sheets.get(k); if (had) { sheets.delete(k); sheets.set(k, had); return had; }
  const p = (async () => { for (let i = 0; ; i++) try { const r = await fetch(`${import.meta.env.BASE_URL}data/orto/${k}.bin`); if (r.status === 404) return null; if (!r.ok) throw new Error(k); return read(await r.arrayBuffer()); } catch { if (i === 2) { sheets.delete(k); return null; } await new Promise(f => setTimeout(f, 500 * 2 ** i)); } })();
  sheets.set(k, p); while (sheets.size > keep) sheets.delete(sheets.keys().next().value!); return p;
}
/** Map data of a square. */
export async function square<T>(x: number, y: number): Promise<T> { const s = await sheet(x, y); return (s && await packOf<T>(s.buf)) ?? loadJson<T>(`packs/${x}_${y}.json`); }
async function picture(s: Sheet, [a, n]: [number, number], N: number) {
  const bm = await createImageBitmap(new Blob([new Uint8Array(s.buf, s.at + a, n)], { type: 'image/webp' }), { imageOrientation: 'flipY', resizeWidth: N, resizeHeight: N, resizeQuality: 'medium' });
  return bitmapTex(bm);
}
export function bitmapTex(bm: ImageBitmap) {
  const t = new THREE.Texture(bm); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; t.addEventListener('dispose', () => bm.close()); return t;
}
/** Ground of a whole square, for the far world. */
export const overview = (s: Sheet, N: number) => picture(s, s.h.o, N);
export async function shot(tx: number, ty: number, N: number): Promise<Shot | null> {
  const s = await sheet(tx >> 2, ty >> 2), e = s?.h.t[`${tx}_${ty}`]; if (!s || !e) return null;
  try {
    const map = await picture(s, e.i, N), R = bytes(e.r), T = new Uint16Array(bytes(e.t).buffer);
    return { map, trees: Float32Array.from(T, v => v / 100), roof: i => { const a = R[i * 3], b = R[i * 3 + 1], c = R[i * 3 + 2]; return a + b + c ? new THREE.Color(a / 255, b / 255, c / 255).convertSRGBToLinear() : null; } };
  } catch { return null; }
}
