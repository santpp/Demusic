import type { Sim } from './sim';

/** How busy each station is, 1 = an ordinary suburban stop. Estimates, not Renfe counts. */
const BUSY: [string, number][] = [['Atocha', 4.6], ['Chamartín', 3], ['Nuevos Ministerios', 3.8], ['Méndez Álvaro', 2.6], ['Príncipe Pío', 2.6], ['Recoletos', 1.8], ['Alcalá de Henares', 2.4], ['Torrejón', 2], ['Coslada', 1.6], ['Vallecas', 1.4], ['Vicálvaro', 1.5], ['Villalba', 2.2], ['El Escorial', 1.4], ['San Yago', .5], ['Zorreras', .5], ['Zarzalejo', .5], ['Robledo', .4], ['Santa María', .5], ['Negrales', .6], ['Alpedrete', .7], ['Collado Mediano', .7], ['Molinos', .6], ['Segovia', .9], ['San Rafael', .45], ['El Espinar', .4], ['Tablada', .1], ['Gudillos', .08], ['Los Ángeles de', .15], ['Otero', .15], ['Ortigosa', .15], ['Navas de', .2], ['Cercedilla', 1.3], ['Pozuelo', 1.6], ['Las Rozas', 1.4], ['Majadahonda', 1.6], ['Aravaca', 1.4], ['Delicias', 1.2], ['Pirámides', 1.6], ['Sol', 3], ['Ventas', 2]];
/** People on the move through the day, 1 at the height of the rush. */
export function rush(clock: number, weekend = false) {
  const h = (clock / 3600) % 24, hill = (c: number, w: number) => Math.exp(-(((h - c) / w) ** 2));
  return weekend ? Math.min(.62, .16 + .34 * hill(13, 3) + .34 * hill(20, 2.6)) : Math.min(1, .16 + .84 * hill(8, 1.2) + .4 * hill(14.6, 1.6) + .66 * hill(18.8, 1.7));
}

/** Passengers aboard and at the doors. How long the train has to stand depends on them. */
export class Riders {
  aboard = 0; off = 0; on = 0; /** Left behind on a platform so far. */ left = 0; carried = 0; held = false; private wait = 0; private rnd: () => number;
  constructor(private sim: Sim, readonly seats: number, readonly weekend: boolean, private paths: number) {
    let a = 7919 + sim.next * 104729 + Math.round(sim.time); this.rnd = () => ((a = (a * 16807) % 2147483647) / 2147483647);
    this.aboard = Math.round(seats * .5 * rush(sim.time, weekend) * Math.min(1, sim.next / 4 + .1));
  }
  get exchanging() { return this.off + this.on > 0; }
  get full() { return this.aboard / this.seats; }
  /** Doors have started to open. */
  arrive(name: string, last: boolean) {
    const w = BUSY.find(b => name.includes(b[0]))?.[1] ?? 1, n = this.sim.stops.length, i = this.sim.next, r = rush(this.sim.time, this.weekend), v = .8 + .4 * this.rnd();
    this.off = last ? this.aboard : Math.min(this.aboard, Math.round(this.aboard * Math.min(.6, .05 + .1 * w + i / n * .12) * v)); this.on = last ? 0 : Math.max(0, Math.min(Math.round(58 * w * (.12 + r) * v * (1 - i / n * .7)), Math.round(this.seats * 1.9) - this.aboard + this.off)); this.wait = 0; this.held = false;
  }
  /** Doors fully open. The busiest door sets the pace, so a path passes far fewer than the one person a second it could. Those getting off go first. */
  flow(dt: number) {
    this.wait += this.paths * .36 * Math.max(.35, 1 - this.full * .4) * dt; let k = Math.floor(this.wait); this.wait -= k;
    const o = Math.min(k, this.off); this.off -= o; this.aboard -= o; k -= o; const b = Math.min(k, this.on); this.on -= b; this.aboard += b; this.carried += b;
  }
  /** Closing on people still boarding: someone holds the door now and then. */
  blocks() { if (this.held || this.on + this.off < 3 || this.rnd() > .55) return false; return (this.held = true); }
  /** The train leaves; whoever is still on the platform waits for the next one. */
  leave() { const n = this.on; this.left += n; this.on = this.off = 0; return n; }
}
