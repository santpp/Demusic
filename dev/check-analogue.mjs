import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try {
  const page = await browser.newPage({viewport:{width:1920,height:1080}});
  await page.route('**/cab-test',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}));
  await page.goto('http://127.0.0.1:'+(process.env.PORT || 5173)+'/cab-test');
  const results=await page.evaluate(async()=>{
    const {Game}=await import('/src/game.ts');
    const {TRAINS}=await import('/src/trains/index.ts');
    const {PerspectiveCamera}=await import('/node_modules/three/build/three.module.js');
    const results=[];
    for (const id of ['s442','s446','civia465']){
      const def=TRAINS[id],model=def.build('low');
      const camera=new PerspectiveCamera(56,16/9,.025,150);
      const g=Object.assign(Object.create(Game.prototype),{def,model,camera,spots:new Map(),hitAt:model.eye.clone(),cam:0});
      model.cars[0].group.updateMatrixWorld(true);
      g.setView(1);
      const [yaw,pitch]=g.gaze();
      camera.position.copy(model.eye);
      camera.rotation.set(pitch-.055,yaw,0,'YXZ');
      camera.fov=56/g.zoom;
      camera.updateProjectionMatrix();camera.updateMatrixWorld();
      let meshes=0,triangles=0,buttons=0;
      model.cab.traverse(o=>{
        if(o.userData.depress)buttons++;
        if(!o.isMesh||!o.material.visible)return;
        meshes++;
        triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.count??1);
      });
      const misses=[];
      for(const action of ['horn','reverser','lever','asfaAck','doorsL','doorsR','doorsClose','lights','breaker','panto','emergency','wipers','sand']){
        const pt=g.spotAt(action);
        const hit=pt&&g.pick(pt[0],pt[1],'touch');
        if(hit!==action)misses.push(action+'='+hit);
      }
      results.push({id,meshes,triangles,buttons,misses});
      model.dispose();
    }
    return results;
  });
  console.log(results);
  for(const r of results) assert.deepEqual(r.misses,[],r.id);
  for(const r of results)assert(r.buttons>0 && r.triangles>0);
} finally { await browser.close(); }
