import { createRequire } from 'node:module';
const { chromium } = createRequire('/')(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const p = await browser.newPage();
  await p.route('**/c9-check', (r) => r.fulfill({ contentType: 'text/html', body: '<body></body>' }));
  await p.goto('http://localhost:' + (process.env.PORT || 5173) + '/c9-check');
  p.on('console', (m) => console.log(m.text()));
  await p.evaluate(async () => {
    const { Route } = await import('/src/world/route.ts'),
      { Sim } = await import('/src/sim/sim.ts'),
      { TRAINS } = await import('/src/trains/index.ts'),
      { Railway } = await import('/src/world/railway.ts');
    const positions = [];
    let fail = false;
    for (const dir of ['F', 'R']) {
      const route = await Route.load('C9' + dir),
        sim = new Sim(route, TRAINS.s442, 36.6, 0, 46800, 2);
      const rail = new Railway(route, null, 'low', sim);
      const at = s => dir === 'F' ? s : route.length-s;
      const i = sim.stops.findIndex(t => t.st.name === 'Cercedilla');
      const { base, index } = route.stationSite(i);
      if (base.d.id !== 'C8BF' || base.stations[index].name !== 'Cercedilla') throw Error('Wrong station site');
      const { stop, side, st } = sim.stops[i];
      if (side !== (dir === 'F' ? -1 : 1) || stop - 36.6 < st.plats[0][0] || stop > st.plats[0][1])
        throw Error('Wrong platform or door side');
      const origin = base.frame(base.stations[index].s);
      for (let d = 0; d <= 340; d++) {
        const pos = route.at(at(d));
        if (dir === 'F') positions.push(pos);
        else if (positions[d].distanceTo(pos) > .01) throw Error('Inconsistent return path at ' + d);
        if (d <= 67) {
          const delta = pos.clone().sub(origin.p), a = delta.dot(origin.t);
          const edge = 8.32 - 1.45 * (Math.min(0, a + 4.4) / 32.6) ** 2;
          const clearance = edge - delta.dot(origin.r);
          if (Math.abs(clearance - 1.32) > .03 || Math.abs(delta.y) > .02) throw Error('Misaligned 442 at ' + d);
        }
      }
      if (!route.tunnel(at(11500)) || route.tunnel(at(11180)) || route.tunnel(at(11900))) throw Error('Tunnel');
      for (const s of [...sim.stops.map((t) => t.stop), ...[3520, 11210, 11500, 11885].map(at)]) {
        rail.rebase(route.at(s));
        rail.update(s, true);
        if (s === stop && !rail.group.getObjectByName('Cercedilla · Quitanieves')) throw Error('Missing plough');
        rail.group.traverse((m) => {
          if (m.geometry && !m.geometry.attributes.position.array.every(Number.isFinite)) throw Error('geometry ' + s);
        });
      }
      rail.dispose();
      sim.auto = true;
      for (let n = 0; n < 54000 && !sim.finished; n++) sim.step(0.1);
      console.log(dir, sim.finished, sim.s, sim.time - 46800, sim.stops.map((t) => t.state).join(','), sim.score);
      if (!sim.finished || sim.stops.some((t) => t.state === 'missed')) fail = true;
    }
    if (fail) throw Error('Incomplete trip');
  });
} finally {
  await browser.close();
}
