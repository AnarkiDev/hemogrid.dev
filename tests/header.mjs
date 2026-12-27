import {run} from './browser.mjs';
import assert from 'node:assert/strict';

await run(async({page,url})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  for(const [width,height] of [[1735,1315],[1440,1000],[1600,900],[768,1024],[375,812]]){
    await page.setViewportSize({width,height});
    await page.goto(url+'/');
    await page.waitForSelector('#play .a-card');
    await page.evaluate(()=>document.fonts.ready);
    const header=page.locator('body > header');
    const initial=await header.boundingBox();
    const pinned=async()=>{
      assert.deepEqual(await header.boundingBox(),initial);
      assert.ok(await header.evaluate(el=>[...el.querySelectorAll('a')].every(a=>{
        const r=a.getBoundingClientRect();
        return a.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      })));
    };
    await page.locator('.intro .jump').press('Enter');
    await page.waitForFunction(()=>location.hash==='#benchmarks' && scrollY>0);
    await pinned();
    assert.ok((await page.locator('#benchmarks').boundingBox()).y>=initial.height-1);
    await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));
    await pinned();
    await page.locator('#expand').evaluate(el=>el.scrollIntoView({block:'center'}));
    await page.locator('#expand').press('Enter');
    assert.ok(await page.evaluate(()=>document.querySelector('#charts.large').contains(document.elementFromPoint(16,16))));
    await page.keyboard.press('Escape');
    await pinned();
    assert.ok(await page.locator('#expand').evaluate(el=>{
      const r=el.getBoundingClientRect();
      return el===document.activeElement && el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }));
    console.log('PASS',width,'sticky header, anchor offset, link hit tests, expansion and Escape');
  }
});
