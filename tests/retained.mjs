import {outputDir,run,drag} from './browser.mjs';
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

await run(async({page,url,browser})=>{
  const session=await page.context().newCDPSession(page);
  await page.goto(url+'/performance.html');
  await page.waitForSelector('#scroll .a-card');
  const results=[];
  async function snapshot(step){
    await page.evaluate(async()=>{
      await Promise.allSettled(document.getAnimations().map(a=>a.finished));
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    });
    await session.send('HeapProfiler.collectGarbage');
    const {usedSize,embedderHeapUsedSize}=await session.send('Runtime.getHeapUsage');
    const {nodes}=await session.send('Memory.getDOMCounters');
    results.push({step,usedSize,embedderHeapUsedSize,nodes});
    console.log(step,(usedSize/1048576).toFixed(2),'MiB',nodes,'DOM');
  }
  async function load(size){
    await page.locator('#amount').evaluate((el,n)=>{
      el.value=n;
      el.dispatchEvent(new Event('change'));
    },size);
    const grid=page.locator('#scroll .grid-stack');
    await grid.evaluate(el=>el.parentElement.scrollIntoView({block:'center',behavior:'instant'}));
    assert.equal(await grid.evaluate(el=>el.gridstack.engine.nodes.length),size);
  }
  await snapshot('Default 100k');
  await load(5000000);
  await snapshot('5M loaded');
  const probe='#scroll [gs-id="1"]';
  const unit=await page.locator(probe).evaluate(el=>el.gridstackNode.grid.cellWidth());
  for(let trial=1;trial<=4;trial++){
    if(trial>1)await load(5000000);
    await drag(page,probe+' .ui-resizable-se',unit*3,56);
    assert.equal(await page.getAttribute(probe,'gs-w'),'4');
    await snapshot('5M resize '+trial);
  }
  await page.click('#jump');
  await page.waitForSelector('#scroll [gs-id="5000000"]');
  await snapshot('5M end');
  await load(100000);
  await snapshot('Back to 100k');
  await page.evaluate(()=>document.querySelector('#scroll .grid-stack').gridstack.removeAll());
  await snapshot('Cleared');
  // A stale event closure used to keep ~102 MiB of records alive after clear.
  assert.ok(results.at(-1).usedSize<results[0].usedSize,'Widget records retained after clear');
  assert.ok(results.at(-2).usedSize<results[0].usedSize+8*1048576,'Stale blocks after shrinking');
  writeFileSync(outputDir+'/retained.json',JSON.stringify({url,chromium:browser.version(),results},null,2)+'\n');
});
