// What the train says: Renfe's own order of phrases, with the pauses measured in a recording made on board.

/** Names as they are said, where the timetable's name is longer. */
const SAID: Record<string, string> = { 'Atocha-Cercanías': 'Atocha', 'Madrid-Chamartín-Clara Campoamor': 'Chamartín, Clara Campoamor', 'Madrid-Príncipe Pío': 'Príncipe Pío', 'Villalba de Guadarrama': 'Villalba', 'Mirasierra - Paco de Lucía': 'Mirasierra, Paco de Lucía', 'Galapagar - La Navata': 'Galapagar, La Navata', 'El Barrial-Centro Comercial Pozuelo': 'El Barrial, Centro Comercial Pozuelo', 'Asamblea de Madrid-Entrevías': 'Asamblea de Madrid, Entrevías', 'Las Zorreras-Navalquejigo': 'Las Zorreras, Navalquejigo', 'Santa María de la Alameda-Peguerinos': 'Santa María de la Alameda, Peguerinos', 'Los Molinos-Guadarrama': 'Los Molinos, Guadarrama', 'Navas de Riofrío-La Losa': 'Navas de Riofrío, La Losa' };
export const said = (n: string) => SAID[n] ?? n.replace(/\s*-\s*/g, ', ');

/** Changes at a station: Cercanías lines, Metro lines, anything else. */
const RENFE: Record<string, { c?: number[]; m?: string; o?: string }> = {
  Coslada: { m: 'línea 7' }, 'Vicálvaro': { m: 'línea 9' }, Vallecas: { m: 'línea 1' }, 'Atocha-Cercanías': { c: [2, 3, 4, 5, 7, 10], m: 'línea 1', o: 'trenes de media y larga distancia' },
  'Nuevos Ministerios': { c: [2, 3, 4, 7, 8, 10], m: 'líneas 6, 8 y 10' }, 'Madrid-Chamartín-Clara Campoamor': { c: [2, 3, 4, 7, 8, 10], m: 'líneas 1 y 10', o: 'trenes de media y larga distancia' },
  'Mirasierra - Paco de Lucía': { m: 'línea 9' }, Pitis: { m: 'línea 7' }, Aravaca: { o: 'línea 2 de Metro Ligero' }, 'Madrid-Príncipe Pío': { c: [7, 10], m: 'líneas 6, 10 y Ramal' }, 'Pirámides': { m: 'línea 5' }, Delicias: { m: 'línea 3' }, 'Méndez Álvaro': { c: [5], m: 'línea 6' },
  'Villalba de Guadarrama': { c: [8, 10] }, Cercedilla: { c: [9] },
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
  if (metro) return [[`Próxima estación: ${said(name)}.`, .35], ...(METRO[name] ? [[`Correspondencia con ${METRO[name]}.`, .3] as Phrase] : []), ...(last ? [['Final de trayecto.', 0] as Phrase] : [])];
  const l = links(name, line); return [['Próxima parada:', .45], [`${said(name)}.`, .55], ...(l.length ? [[`Correspondencia con ${list(l)}.`, .5] as Phrase] : []), ...(last ? [['Final de trayecto.', 0] as Phrase] : [])];
}
export const leaving = (dest: string): Phrase[] => [[`Tren con destino ${said(dest)}.`, 1.1]];
