// Test the optional private GLB without copying it into public/ or a build.
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
const { chromium } = createRequire('/')(process.env.PLAYWRIGHT_MODULE || 'playwright');
const path = resolve(process.argv[2]);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const page = await browser.newPage();
  await page.route('**/442-test', r => r.fulfill({ contentType: 'text/html', body: '<body></body>' }));
  await page.goto('http://127.0.0.1:' + (process.env.PORT || 5173) + '/442-test');
  for (const available of [false, true]) {
    await page.route('**/private/UT442.glb', r => r.fulfill(available ? { path } : { status: 404 }));
    await page.evaluate(async available => {
      const { s442 } = await import('/src/trains/renfe/s442.ts');
      const { attach442 } = await import('/src/trains/pack/s442.ts');
      const train = s442.build('medium');
      if (await attach442(train) !== available) throw Error('Wrong model');
      train.setView(true);
      train.setView(false);
      train.setDoors(1,1);
      if (available) {
        for (const [i,name] of ['M','C'].entries()) {
          const root = train.cars[i].group.getObjectByName(name);
          if (!root.visible || !root.getObjectByName(name+'_BOGIE1')) throw Error(name);
          const right = root.getObjectByName(name+(i ? '_DOOR_B':'_DOOR_E'));
          const left = root.getObjectByName(name+(i ? '_DOOR_E':'_DOOR_B'));
          if (root.userData.vestibules) {
            if (!root.getObjectByName(name+'_body_saloon')) throw Error('Missing interior');
            for (const z of root.userData.vestibules) {
              const door = root.getObjectByName(name+'_vestibule_'+z+'_'+(i ? 0 : 1));
              if (!door || door.position.x <= 0) throw Error('Missing vestibule door');
            }
          }
          if (right.position.x <= 0 || left.position.x !== 0) throw Error('Door side');
        }
      }
      train.setDoors(1,0);
      train.dispose();
    },available);
  }
  console.log('442 GLB and fallback OK');
} finally {
  await browser.close();
}
