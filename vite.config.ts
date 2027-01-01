import { appendFileSync, existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { defineConfig, type Plugin } from 'vite';
/** Puts the map data of each 2 km square at the end of its photo file: one download instead of two, and half the files to host. */
const oneFile = (): Plugin => { let out = 'dist'; return { name: 'one-file', apply: 'build', configResolved(c) { out = c.build.outDir; }, closeBundle() {
  const P = `${out}/data/packs`; if (!existsSync(P)) return;
  for (const f of readdirSync(P)) { const o = `${out}/data/orto/${f.replace('.json', '.bin')}`; if (!existsSync(o)) continue; const z = gzipSync(readFileSync(`${P}/${f}`), { level: 9 }), t = Buffer.alloc(8); t.writeUInt32LE(z.length, 0); t.write('PACK', 4, 'latin1'); appendFileSync(o, Buffer.concat([z, t])); rmSync(`${P}/${f}`); }
} }; };
// Index departures once, without loading every line's geometry on the tablet.
const departures: Record<string, string[]> = {};
for (const file of readdirSync('public/data').filter(f => /^[A-Z0-9]+[FR]\.json$/.test(f))) {
  const { id, stations } = JSON.parse(readFileSync('public/data/' + file, 'utf8'));
  for (const { name } of stations.slice(0, -1)) (departures[name] ??= []).push(id);
}
export default defineConfig({ define: { __DEPARTURES__: JSON.stringify(departures) }, base: './', build: { target: 'es2022', chunkSizeWarningLimit: 1500 }, plugins: [oneFile()] });
