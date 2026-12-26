import { bake } from './distance.bake';
const go = self as unknown as { onmessage: (e: MessageEvent<{ id: number; x: number; y: number; url: string; trees: number }>) => void; postMessage(m: unknown, t?: Transferable[]): void };
go.onmessage = async e => {
  const { id, x, y, url, trees } = e.data;
  try { const r = await fetch(url); if (!r.ok) throw new Error(url); const g = bake(x, y, await r.json(), trees); let s = g.next(); while (!s.done) s = g.next(); const b = s.value; go.postMessage({ id, b }, b ? [b.p.buffer, b.n.buffer, b.c.buffer, b.i.buffer] : []); } catch { go.postMessage({ id, b: undefined }); }
};
