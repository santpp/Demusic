import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH, args: ['--enable-unsafe-swiftshader']});
try {
  const page = await browser.newPage({viewport: {width: 960, height: 540}, hasTouch: true});
  page.setDefaultTimeout(120000);
  // Optional software-renderer shortcut. Keep game, camera, inputs and routes live.
  if (process.env.NO_DRAW) await page.addInitScript(() => {
    let current;
    Object.defineProperty(window, 'game', { get: () => current, set: value => {
      current = value;
      value.renderer.render = () => {};
      value.renderer.compileAsync = async o => o;
    }});
  });
  page.on('console', m => { if (m.type() === 'error') console.error(m.text().slice(0,120)); });
  const errors = [];
  page.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
  await page.goto('http://127.0.0.1:' + (process.env.PORT || 5173) + '/?line=C9&train=s442&q=low&auto=1');
  async function loaded(id, from) {
    await page.waitForFunction(id => window.game?.route?.d.id === id && document.querySelector('.hud'), id);
    assert.equal(await page.evaluate(() => game.route.stations[game.sim.from].name), from);
    console.log(id, from);
  }
  async function finish() {
    // Exercise the real end listener without spending an hour driving each leg.
    await page.evaluate(() => {
      const s = game.sim;
      s.next = s.stops.length;
      s.finished = true;
      s.s = s.stops.at(-1).stop;
      s.v = 0;
      game.onEvent({type:'end',stop:s.stops.at(-1)});
    });
    await page.locator('dialog.sum').waitFor();
    return page.locator('.onward button').evaluateAll(bs => bs.map(b => b.dataset.route));
  }
  await loaded('C9F', 'Cercedilla');
  assert.deepEqual(await finish(), ['C9R']);
  await page.locator('.outside').tap();
  await page.locator('.watching .departures').waitFor();
  assert.equal(await page.evaluate(() => game.cam), 1);
  const time = await page.evaluate(() => game.sim.time);
  await page.locator('.departures button').first().tap();
  assert.equal(await page.evaluate(() => game.cam), 2);
  await page.locator('.departures button').last().tap();
  assert.equal(await page.evaluate(() => game.sim.time), time);
  await page.locator('[data-route=C9R]').tap();
  await loaded('C9R', 'Cotos');
  const choices = await finish();
  assert.equal(choices[0], 'C9F');
  assert(choices.includes('C8BR'));
  const regional = choices.includes('MSR');
  await page.locator(regional ? '[data-route=MSR]' : '[data-route=C8BR]').tap();
  await loaded(regional ? 'MSR' : 'C8BR', 'Cercedilla');
  const madrid = await finish();
  assert(madrid.includes('C7R') && madrid.includes('C7F'));
  await page.locator('[data-route=C7R]').tap();
  await loaded('C7R', 'Chamartín-Clara Campoamor');
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
