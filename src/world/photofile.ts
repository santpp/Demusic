// Layout of an aerial photo file: length, index, pictures. No drawing here, so the worker can use it too.
export interface Index { o: [number, number]; t: Record<string, { i: [number, number]; r: string; t: string }> }
export interface Sheet { at: number; buf: ArrayBuffer; h: Index }
export const bytes = (s: string) => { const b = atob(s), o = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o; };
export const read = (buf: ArrayBuffer): Sheet => { const n = new DataView(buf).getUint32(0, true); return { at: 4 + n, buf, h: JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as Index }; };
export const seenOf = (s: Sheet) => Object.fromEntries(Object.entries(s.h.t).map(([k, e]) => [k, { t: new Uint16Array(bytes(e.t).buffer), r: bytes(e.r) }]));
