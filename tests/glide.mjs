import {run,drag} from './browser.mjs';
import assert from 'node:assert/strict';

await run(async({page,url})=>{
  await page.goto(url+'/performance.html');
  const root='#scroll .grid-stack';
  const first=root+' [gs-id="1"]',second=root+' [gs-id="2"]';
  await page.waitForSelector(first+' .a-card');
  const box=await page.locator(first).boundingBox();
  const x=box.x+box.width/2,y=box.y+box.height/3;
  const settle=()=>page.locator(root).evaluate(async el=>{
    await Promise.allSettled(el.getAnimations({subtree:true}).map(a=>a.finished));
  });
  const neighbor=page.locator(second);
  const grabbed=page.locator(first);
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.mouse.move(x+box.width*.72,y,{steps:8});
  const mid=await neighbor.evaluate(async el=>{
    const a=el.getAnimations().find(a=>a.transitionProperty==='translate');
    if(!a)throw Error('Missing neighbor glide');
    await a.ready;
    await new Promise(requestAnimationFrame);
    return el.getBoundingClientRect().x;
  });
  assert.ok(mid>box.x && mid<box.x+box.width,'interpolated swap');
  const current=await grabbed.boundingBox();
  assert.ok(Math.abs(current.x-box.x-box.width*.72)<1);
  await page.mouse.up();
  const timing=await grabbed.evaluate(el=>{
    const style=getComputedStyle(el);
    const a=el.gridGlide;
    return [a.effect.getTiming().duration,parseFloat(style.getPropertyValue('--motion-standard')),
      a.effect.getTiming().easing,style.getPropertyValue('--motion-ease').trim()];
  });
  assert.equal(timing[0],timing[1]);
  assert.deepEqual(timing[2].match(/[.\d]+/g).map(Number),timing[3].match(/[.\d]+/g).map(Number));
  // Interrupt a landing, move again, then cancel. No second commit or drift.
  await page.mouse.move(x+box.width*.86,y);
  await page.mouse.down();
  await page.mouse.move(x+box.width*1.35,y,{steps:5});
  assert.ok(await grabbed.evaluate(el=>el.classList.contains('grid-moving')));
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await settle();
  assert.ok(Math.abs((await grabbed.boundingBox()).x-box.x-box.width)<1);
  assert.ok(Math.abs((await neighbor.boundingBox()).x-box.x)<1);
  await page.waitForFunction(()=>+document.querySelector('.metrics strong').textContent>0);
  assert.match(await page.textContent('#gesture-hint'),/Local drag/);
  await drag(page,first+' .ui-resizable-se',box.width*.8,10,true);
  await settle();
  assert.ok(Math.abs((await grabbed.boundingBox()).width-box.width)<1);
  assert.match(await page.textContent('#gesture-hint'),/Local resize/);
  await page.emulateMedia({reducedMotion:'reduce'});
  await drag(page,first+' .a-card',box.width*.75,0);
  assert.equal(await grabbed.getAttribute('gs-x'),'2');
  assert.equal(await page.locator(root).evaluate(el=>el.getAnimations({subtree:true}).length),0);
  await page.locator('#motion button').last().press('Enter');
  assert.match(await page.textContent('#sample'),/1,000,000 widgets · Previous/);
  await page.getByRole('button',{name:'Repeated',exact:true}).press('Space');
  assert.ok(await page.locator('#motion button').last().isEnabled());
  assert.equal(await page.locator('#traces tr').count(),3);
  assert.match(await page.textContent('#sample'),/5,000,000 widgets · Current/);
  console.log('PASS Anarki glide, interruption, cancellation, live FPS, reduced motion and keyboard benchmark selection');

  await page.setViewportSize({width:375,height:812});
  await page.evaluate(()=>{
    document.querySelector('#amount').value=1000000;
    document.querySelector('#shape').selectedIndex=1;
    document.querySelector('#amount').dispatchEvent(new Event('change'));
  });
  await page.locator('#jump').click();
  await page.waitForSelector(root+' [gs-id="1000000"]');
  assert.equal(await page.locator(root).evaluate(el=>!!el.gridstack.viewport.lanes),true);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),375);
  console.log('PASS mobile mixed-width million-widget jump');
});
