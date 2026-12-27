import { bake, type Seen } from './distance.bake';
import { packOf, read, seenOf } from './photofile';
interface Ask { id: number; x: number; y: number; url: string; photo: string; size: number; trees: number }
const go = self as unknown as { onmessage: (e: MessageEvent<Ask>) => void; postMessage(m: unknown, t?: Transferable[]): void };
go.onmessage = async e => {
  const { id, x, y, url, photo, size, trees } = e.data;
  try {
    const o = await fetch(photo).then(r => (r.ok ? r.arrayBuffer() : null)).catch(() => null); let d: Parameters<typeof bake>[2] | null = o && await packOf(o); if (!d) { const r = await fetch(url); if (!r.ok) throw new Error(url); d = await r.json() as Parameters<typeof bake>[2]; } let bm: ImageBitmap | null = null, seen: Seen | undefined;
    if (o) try { const s = read(o); bm = await createImageBitmap(new Blob([new Uint8Array(o, s.at + s.h.o[0], s.h.o[1])], { type: 'image/webp' }), { imageOrientation: 'flipY', resizeWidth: size, resizeHeight: size, resizeQuality: 'medium' }); seen = seenOf(s); } catch { bm = null; }
    const g = bake(x, y, d, trees, seen); let s = g.next(); while (!s.done) s = g.next(); const b = s.value; go.postMessage({ id, b, bm }, [...(b ? [b.p.buffer, b.n.buffer, b.c.buffer, b.i.buffer] : []), ...(bm ? [bm] : [])]);
  } catch { go.postMessage({ id, b: undefined }); }
};
