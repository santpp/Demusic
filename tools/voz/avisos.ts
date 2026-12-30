// What the train says. The voice that reads it (voz.py) is a generic synthetic one, chosen for its clarity. It respects the original: it is not Renfe's announcer, nor an imitation of them.
// Only the order of the phrases and the pauses between them follow what is heard on board.

/** Names as they are said, where the route's name (route.ts, NAMES) is written another way. */
const SAID: Record<string, string> = { 'El Barrial-C.C. Pozuelo': 'El Barrial, Centro Comercial Pozuelo', 'Otero-Herreros': 'Otero de Herreros' };
export const said = (n: string) => SAID[n] ?? n.replace(/\s*-\s*/g, ', ');

/** Changes at a station: Cercanías lines, Metro lines, anything else. */
const RENFE: Record<string, { c?: number[]; m?: string; o?: string }> = {
  Coslada: { m: 'línea 7' }, 'Vicálvaro': { m: 'línea 9' }, Vallecas: { m: 'línea 1' }, Atocha: { c: [2, 3, 4, 5, 7, 10], m: 'línea 1', o: 'trenes de media y larga distancia' },
  'Nuevos Ministerios': { c: [2, 3, 4, 7, 8, 10], m: 'líneas 6, 8 y 10' }, 'Chamartín-Clara Campoamor': { c: [2, 3, 4, 7, 8, 10], m: 'líneas 1 y 10', o: 'trenes de media y larga distancia' },
  'Mirasierra-Paco de Lucía': { m: 'línea 9' }, Pitis: { m: 'línea 7' }, Aravaca: { o: 'línea 2 de Metro Ligero' }, 'Príncipe Pío': { c: [7, 10], m: 'líneas 6, 10 y Ramal' }, 'Pirámides': { m: 'línea 5' }, Delicias: { m: 'línea 3' }, 'Méndez Álvaro': { c: [5], m: 'línea 6' },
  Villalba: { c: [8, 10] }, Cercedilla: { c: [9] },
};
const METRO: Record<string, string> = { Sol: 'líneas 1 y 3 y con Cercanías Renfe', 'Ópera': 'línea 5 y Ramal', 'San Bernardo': 'línea 4', Canal: 'línea 7', 'Cuatro Caminos': 'líneas 1 y 6', Noviciado: 'líneas 3 y 10', 'Príncipe de Vergara': 'línea 9', Goya: 'línea 4', 'Manuel Becerra': 'línea 6', Ventas: 'línea 5' };

const list = (a: string[]) => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} y ${a[a.length - 1]}`;
/** The changes at a station, leaving out the line the train itself is on. */
function links(name: string, line: string) {
  const r = RENFE[name], own = Number(/^C-(\d+)/.exec(line)?.[1]), o: string[] = []; if (!r) return o;
  const c = (r.c ?? []).filter(n => n !== own).map(n => `C ${n}`); if (c.length) o.push(`${c.length > 1 ? 'líneas' : 'línea'} ${list(c)} de Cercanías`); if (r.m) o.push(`${r.m} de Metro`); if (r.o) o.push(r.o); return o;
}
/** One phrase and the silence that follows it, in seconds. */
export type Phrase = [string, number];
export function nextStop(name: string, line: string, last: boolean, metro: boolean): Phrase[] {
  if (metro) return [[`Próxima estación: ${said(name)}.`, .35], ...(METRO[name] ? [['Correspondencia con', .04] as Phrase, [`${METRO[name]}.`, .3] as Phrase] : []), ...(last ? [['Final de trayecto.', 0] as Phrase] : [])];
  const l = links(name, line); return [['Próxima parada:', .45], [`${said(name)}.`, .55], ...(l.length ? [['Correspondencia con', .04] as Phrase, ...l.map((x, i): Phrase => [`${i && i === l.length - 1 ? 'y ' : ''}${x}${i === l.length - 1 ? '.' : ','}`, i === l.length - 1 ? .5 : .16])] : []), ...(last ? [['Final de trayecto.', 0] as Phrase] : [])];
}
export const leaving = (dest: string): Phrase[] => [[`Tren con destino ${said(dest)}.`, 1.1]];
