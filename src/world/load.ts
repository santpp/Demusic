/** Read a data file, trying again on a bad connection: a phone on a train drops requests. */
export async function loadJson<T>(path: string): Promise<T> {
  for (let i = 0; ; i++) {
    try { const r = await fetch(`${import.meta.env.BASE_URL}data/${path}`); if (!r.ok) throw new Error(`${path}: ${r.status}`); return await r.json() as T; }
    catch (e) { if (i === 3) throw e; await new Promise(f => setTimeout(f, 400 * 2 ** i)); }
  }
}
