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
    let fail = false;
    for (const dir of ['F', 'R']) {
      const route = await Route.load('C9' + dir),
        sim = new Sim(route, TRAINS.s442, 36.6, 0, 46800, 2);
      const rail = new Railway(route, null, 'low', sim);
      const at = s => dir === 'F' ? s : route.length-s;
      if (!route.tunnel(at(11500)) || route.tunnel(at(11180)) || route.tunnel(at(11900))) throw Error('Tunnel');
      for (const s of [...sim.stops.map((t) => t.stop), ...[3520, 11210, 11500, 11885].map(at)]) {
        rail.rebase(route.at(s));
        rail.update(s, true);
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
