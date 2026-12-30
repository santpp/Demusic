// Lists every message of every route: node --experimental-strip-types tools/voz/frases.mjs > frases.json. Run it from the repository's root.
import fs from 'fs'; import * as A from './avisos.ts';
const NAMES = eval('(' + /const NAMES: Record<string, string> = (\{.*\});/.exec(fs.readFileSync('src/world/route.ts', 'utf8'))[1] + ')');
const NUM = { 1: 'uno', 2: 'dos', 3: 'tres', 4: 'cuatro', 5: 'cinco', 6: 'seis', 7: 'siete', 8: 'ocho', 9: 'nueve', 10: 'diez' }, spell = t => t.replace(/\d+/g, n => NUM[n]);
const out = {}; const put = (k, p) => { out[k] = p.map(([t, s]) => [spell(t), s]); };
for (const r of ['C7F', 'C7R', 'C10F', 'C10R', 'C8F', 'C8R', 'C8SF', 'C8SR', 'C8BF', 'C8BR', 'MSF', 'MSR', 'L2F', 'L2R']) {
  const d = JSON.parse(fs.readFileSync(`public/data/${r}.json`)), N = d.stations.map(s => NAMES[s.name] ?? s.name), metro = r[0] === 'L';
  N.forEach((n, i) => { if (i) put(`${n}@${d.line}${i === N.length - 1 ? '!' : ''}`, A.nextStop(n, d.line, i === N.length - 1, metro)); }); if (!metro) put(`Destino ${N[N.length - 1]}`, A.leaving(N[N.length - 1]));
}
put('Puertas', [['Atención, cierre de puertas.', 0]]); console.log(JSON.stringify(out));
