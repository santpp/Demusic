import { appendFileSync, existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { defineConfig, type Plugin } from 'vite';
/** Puts the map data of each 2 km square at the end of its photo file: one download instead of two, and half the files to host. */
const oneFile = (): Plugin => { let out = 'dist'; return { name: 'one-file', apply: 'build', configResolved(c) { out = c.build.outDir; }, closeBundle() {
  const P = `${out}/data/packs`; if (!existsSync(P)) return;
  for (const f of readdirSync(P)) { const o = `${out}/data/orto/${f.replace('.json', '.bin')}`; if (!existsSync(o)) continue; const z = gzipSync(readFileSync(`${P}/${f}`), { level: 9 }), t = Buffer.alloc(8); t.writeUInt32LE(z.length, 0); t.write('PACK', 4, 'latin1'); appendFileSync(o, Buffer.concat([z, t])); rmSync(`${P}/${f}`); }
} }; };
export default defineConfig({ base: './', build: { target: 'es2022', chunkSizeWarningLimit: 1500 }, plugins: [oneFile()] });
