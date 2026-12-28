import { Baker, type Light, type Site } from './gi.bake';
const go = self as unknown as { onmessage: (e: MessageEvent<{ id: number; site?: Site; light: Light }>) => void; postMessage(m: unknown, t?: Transferable[]): void };
let b: Baker | null = null;
const run = <T>(g: Generator<void, T>) => { let s = g.next(); while (!s.done) s = g.next(); return s.value; };
go.onmessage = e => { const { id, site, light } = e.data; try { if (site) { b = new Baker(site); run(b.prepare()); } const r = run(b!.light(light)); go.postMessage({ id, r, info: b!.info }, [r.a.buffer, r.b.buffer]); } catch (x) { go.postMessage({ id, error: String(x) }); } };
