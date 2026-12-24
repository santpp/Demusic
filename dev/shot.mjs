// node dev/shot.mjs out.png "train=civia465&cam=7,2.6,-22" [width height]   (needs `npx vite --port 5199` running)
import { createRequire } from 'module'; const { chromium } = createRequire('/')('playwright');
const [, , out, qs, w = 1000, h = 560] = process.argv, b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: +w, height: +h } }); p.on('console', m => ['error'].includes(m.type()) && console.log(m.text())); p.on('pageerror', e => console.log(String(e)));
await p.goto(`http://localhost:${process.env.PORT ?? 5199}/dev/viewer.html?${qs}`); await p.waitForFunction('window.info', null, { timeout: 90000 });
console.log(JSON.stringify(await p.evaluate('window.info'))); await p.screenshot({ path: out }); await b.close();
