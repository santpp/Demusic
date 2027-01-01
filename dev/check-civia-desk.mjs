// Run against the Vite server. The cab must work without the optional private panel.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, hasTouch: true });
  await page.route('**/private/cab465/**', r => r.abort());
  await page.goto('http://localhost:' + (process.env.PORT || 5173) + '/?line=C7&train=civia465&start=1&res=1080&q=low');
  await page.waitForFunction(() => window.game?.raf, null, { timeout: 180000 });
  const result = await page.evaluate(() => {
    const g = window.game;
    g.setView(1);
    g.pitch = g.gaze()[1];
    g.frame(.04);
    let pixels = 0;
    g.model.cab.traverse(o => {
      if (o.material?.isMeshBasicMaterial && o.material.map?.isCanvasTexture) {
        const { width, height } = o.material.map.image;
        pixels += width * height;
      }
    });
    const picks = {};
    for (const action of ['lever', 'reverser', 'doorsL', 'doorsClose', 'doorsR', 'emergency',
      'wipers', 'breaker', 'asfaAck', 'horn', 'cruise', 'dynamic', 'sand', 'cabLight', 'deskLight', 'rearm', 'asfa', 'vigilance', 'compressor', 'tail', 'panto', 'climate', 'announceDoors', 'parking', 'pedal', 'hornLow']) {
      const pt = g.spotAt(action);
      picks[action] = pt && g.pick(pt[0], pt[1], 'touch');
    }
    // Check displacement in cab space and exact return after releasing.
    const state = g.state(0);
    const travel = {};
    for (const action of ['horn', 'cruise', 'asfaAck', 'breaker', 'announce']) {
      const [x,y] = g.spotAt(action);
      let release;
      const buffers = [];
      g.model.cab.traverse(o => {
        if (o.isMesh && o.material.visible) {
          const attr = o.geometry.attributes.position;
          buffers.push([attr, attr.version, attr.array.slice()]);
        }
      });
      g.pick(x,y,'touch', end => { release = end; });
      if (!release) throw Error('Missing button travel for ' + action);
      g.model.update(.05,state);
      const [attr,,rest] = buffers.find(([a,v]) => a.version !== v);
      let depth = 0;
      for (let i=0; i<rest.length; i+=3) {
        depth = Math.max(depth, Math.hypot(...[0,1,2].map(j => attr.array[i+j]-rest[i+j])));
      }
      travel[action] = Math.round(depth*1000);
      release();
      for (let i=0; i<4; i++) g.model.update(.04,state);
      if (!rest.every((v,i) => v === attr.array[i])) throw Error('Stuck button ' + action);
    }
    return { pixels, picks, travel };
  });
  console.log(result);
  assert.deepEqual(result.travel, { horn: 7, cruise: 7, asfaAck: 7, breaker: 7, announce: 6 });
  assert(result.pixels > 0 && result.pixels < 800000);
  for (const [action, hit] of Object.entries(result.picks)) assert.equal(hit, action);
} finally {
  await browser.close();
}
