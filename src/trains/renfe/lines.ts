// Station lists of the lines these trains run on, used by the cab route sheet and the diagrams above the doors.
import { cercanias, text } from './kit';

type Stop = [string, number]; // short name, km from the start of the modelled run
const LINES: Record<string, { c: string; stops: Stop[] }> = {
  'C-7': { c: '#c8102e', stops: [['Alcalá de Henares', 0], ['La Garena', 2.5], ['Soto del Henares', 6.9], ['Torrejón de Ardoz', 10.4], ['S. Fernando', 15.2], ['Coslada', 18.4], ['Vicálvaro', 22.3], ['Santa Eugenia', 24.4], ['Vallecas', 25.8], ['El Pozo', 28.5], ['Asamblea-Entrevías', 29.7], ['Atocha', 33], ['Recoletos', 35], ['Nuevos Ministerios', 37.7], ['Chamartín', 41.1], ['Ramón y Cajal', 43.4], ['Mirasierra', 45.7], ['Pitis', 47.3], ['Las Rozas', 62.7], ['Majadahonda', 65.7], ['El Barrial', 69.1], ['Pozuelo', 71.7], ['Aravaca', 72.9], ['Príncipe Pío', 79.6]] },
  'C-8a': { c: '#6f6e6d', stops: [['Chamartín', 0], ['Ramón y Cajal', 2.3], ['Mirasierra', 4.6], ['Pitis', 6.1], ['Pinar de Las Rozas', 21], ['Las Matas', 24.6], ['Torrelodones', 30.7], ['Galapagar', 34.6], ['Villalba', 38.4], ['San Yago', 40.7], ['Las Zorreras', 42.3], ['El Escorial', 50.9]] },
  /* the few trains that go on to Santa María */ 'C-8a+': { c: '#6f6e6d', stops: [['Chamartín', 0], ['Ramón y Cajal', 2.3], ['Mirasierra', 4.6], ['Pitis', 6.1], ['Pinar de Las Rozas', 21], ['Las Matas', 24.6], ['Torrelodones', 30.7], ['Galapagar', 34.6], ['Villalba', 38.4], ['San Yago', 40.7], ['Las Zorreras', 42.3], ['El Escorial', 50.9], ['Zarzalejo', 57.2], ['Robledo de Chavela', 65.6], ['Santa María', 72.3]] },
  'C-8b': { c: '#6f6e6d', stops: [['Chamartín', 0], ['Ramón y Cajal', 2.3], ['Mirasierra', 4.6], ['Pitis', 6.1], ['Pinar de Las Rozas', 21], ['Las Matas', 24.6], ['Torrelodones', 30.7], ['Galapagar', 34.6], ['Villalba', 38.4], ['Los Negrales', 40.4], ['Alpedrete', 43.1], ['Collado Mediano', 49.1], ['Los Molinos', 52.8], ['Cercedilla', 58.2]] },
  Regional: { c: '#5b5f66', stops: [['Chamartín', 0], ['Ramón y Cajal', 2.3], ['Mirasierra', 4.6], ['Pitis', 6.1], ['Pinar de Las Rozas', 21], ['Las Matas', 24.6], ['Torrelodones', 30.7], ['Galapagar', 34.6], ['Villalba', 38.4], ['Los Negrales', 40.4], ['Alpedrete', 43.1], ['Collado Mediano', 49.1], ['Los Molinos', 52.8], ['Cercedilla', 58.2], ['Tablada', 65.1], ['Gudillos', 68.4], ['San Rafael', 70.8], ['El Espinar', 74], ['Los Ángeles S. Rafael', 79.3], ['Otero-Herreros', 82.5], ['Ortigosa', 87.8], ['Navas de Riofrío', 91.4], ['Segovia', 101.3]] },
  'C-10': { c: '#7f9c12', stops: [['Villalba', 0], ['Galapagar', 3.8], ['Torrelodones', 7.6], ['Las Matas', 13.8], ['Pinar de Las Rozas', 17.4], ['Las Rozas', 20.7], ['Majadahonda', 23.8], ['El Barrial', 27.1], ['Pozuelo', 29.7], ['Aravaca', 30.9], ['Príncipe Pío', 37.6], ['Pirámides', 40.2], ['Delicias', 42], ['Méndez Álvaro', 43.3], ['Atocha', 44.9], ['Recoletos', 46.9], ['Nuevos Ministerios', 49.6], ['Chamartín', 53]] },
};
let far = false; /** Whether this C-8a runs on to Santa María: the line has the same name on both. */ export const toSantaMaria = (route: string) => { far = route.startsWith('C8S'); };
/** Stops in running order: the line is turned round when the destination is its first station. */
function run(line: string, dest: string) {
  const L = LINES[far && line === 'C-8a' ? 'C-8a+' : line]; if (!L) return null; const n = L.stops.length, end = L.stops[n - 1][1], back = dest.includes(L.stops[0][0]);
  return { c: L.c, stops: back ? [...L.stops].reverse().map(([t, k]) => [t, end - k] as Stop) : L.stops };
}
/** Diagram on the panel above each door. */
export function lineMap(g: CanvasRenderingContext2D, w: number, h: number, line: string, dest: string) {
  const r = run(line, dest), c = r?.c ?? '#c8102e'; g.fillStyle = '#f6f6f4'; g.fillRect(0, 0, w, h); cercanias(g, 34, 42, 24); text(g, line, 38, 92, 30, c, { w: 800, max: 66 }); if (!r) { text(g, dest, w / 2, h / 2, 40, '#222'); return; }
  const y = h - 20, x0 = 96, dx = (w - 96 - 84) / (r.stops.length - 1); g.strokeStyle = c; g.lineWidth = 7; g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + dx * (r.stops.length - 1), y); g.stroke();
  r.stops.forEach(([t], i) => { const x = x0 + i * dx; g.fillStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.stroke(); g.save(); g.translate(x + 2, y - 13); g.rotate(-.72); text(g, t, 0, 0, 12.5, '#1c1c1c', { a: 'left', w: 700, max: 112 }); g.restore(); });
}
/** Route sheet clipped to the desk: stops and distances, no invented times. */
export function routeSheet(g: CanvasRenderingContext2D, w: number, h: number, line: string, dest: string) {
  const r = run(line, dest); g.fillStyle = '#f4f3ec'; g.fillRect(0, 0, w, h); g.fillStyle = r?.c ?? '#c8102e'; g.fillRect(0, 0, w, 30); text(g, `HOJA DE RUTA  ${line}`, w / 2, 16, 17, '#fff', { w: 800, max: w - 12 }); if (!r) { text(g, dest, w / 2, 60, 18, '#222', { max: w - 12 }); return; }
  text(g, 'ESTACIÓN', 10, 42, 10, '#555', { a: 'left' }); text(g, 'KM', w - 10, 42, 10, '#555', { a: 'right' }); const d = Math.min(18, (h - 54) / r.stops.length);
  r.stops.forEach(([t, k], i) => { const y = 54 + i * d; if (i % 2) { g.fillStyle = '#e4e3da'; g.fillRect(4, y - d / 2, w - 8, d); } text(g, t, 10, y + .5, d * .8, '#1c1c1c', { a: 'left' }); text(g, k.toFixed(1).replace('.', ','), w - 10, y + .5, d * .8, '#1c1c1c', { a: 'right' }); });
}
