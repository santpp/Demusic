// With Vite running, run node dev/check-routes.mjs. Uses the same Playwright setup as shot.mjs.
import { createRequire } from 'node:module';
const { chromium } = createRequire('/')(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const page = await browser.newPage();
  await page.route('**/route-test', r => r.fulfill({ contentType: 'text/html', body: '<body></body>' }));
  await page.goto('http://localhost:' + (process.env.PORT || 5173) + '/route-test');
  page.on('console', m => console.log(m.text()));
  await page.evaluate(async () => {
    const { Route } = await import('/src/world/route.ts'), { Sim } = await import('/src/sim/sim.ts');
    const { Railway } = await import('/src/world/railway.ts'), { TRAINS } = await import('/src/trains/index.ts');
    for (const line of ['MS', 'C8', 'C8B', 'C8S', 'C10', 'C7', 'L2']) for (const dir of ['F', 'R']) {
      const id = line + dir, r = await Route.load(id), length = 3 * 25.33;
      const sim = new Sim(r, line === 'L2' ? TRAINS.m6000 : TRAINS.s446, length, 0, 46800);
      const rail = new Railway(r, null, 'medium', sim);
      let count = 0;
      for (const [i, { st, stop }] of sim.stops.entries()) {
        if (!(stop >= 0 && stop <= r.length) || (i && sim.stops[i-1].stop >= stop)) throw Error(id + ' ' + st.name);
        if (line !== 'MS' || (dir === 'F' ? i < 14 : i >= 9)) continue;
        if (!st.plats.some(([a,b,l,h]) => Math.min(Math.abs(l), Math.abs(h)) < 3 && stop <= b && stop-length >= a))
          throw Error('Platform clearance at ' + id + ' ' + st.name);
        rail.build(Math.floor(stop/100)); count++;
      }
      if (line === 'MS' && count !== 9) throw Error('Missing Segovia stops');
      if (!count) rail.build(Math.floor(sim.s/100));
      rail.group.traverse(m => {
        if (m.isLineSegments && !m.geometry.attributes.position.array.every(Number.isFinite)) throw Error('Invalid wire on ' + id);
      });
      console.log(id, sim.stops.length, 'stops,', rail.group.children.length, 'track groups');
      rail.dispose();
    }
  });
} finally { await browser.close(); }
