import {run,drag} from './browser.mjs';
import assert from 'node:assert/strict';

await run(async({page,url})=>{
  // Exercise copy without writing anything to the user's system clipboard.
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copied=text;}}});
  });
  await page.emulateMedia({reducedMotion:'reduce'});
  for(const [width,height] of [[1440,1000],[768,1024],[375,812]]){
    await page.setViewportSize({width,height});
    await page.goto(url+'/');
    await page.locator('header a[href="docs.html"]').click();
    await page.waitForSelector('#sample-grid svg');
    await page.evaluate(()=>document.fonts.ready);
    await page.screenshot({path:'verification/docs-'+width+'.png',fullPage:true});
    const layout=await page.evaluate(()=>({
      width:document.documentElement.scrollWidth,
      fonts:document.fonts.check('16px Archivo'),
      clipped:[...document.querySelectorAll('button,a,.grid-stack-item-content,pre')].filter(el=>
        el.clientWidth && (el.getBoundingClientRect().right>innerWidth+1 || el.scrollWidth>el.clientWidth+1)
      ).map(el=>el.textContent.slice(0,40))
    }));
    assert.deepEqual(layout,{width,fonts:true,clipped:[]});
    const install=page.locator('#installation');
    const copy=install.locator('.ghost');
    await copy.press('Enter');
    const command=await page.evaluate(()=>window.copied);
    assert.equal(command,'npm install https://hemogrid.dev');
    await install.getByRole('button',{name:'Pinned'}).click();
    await copy.click();
    assert.match(await page.evaluate(()=>window.copied),/^npm install https:\/\/hemogrid\.dev\/hemogrid-[\d.]+\.tgz$/);
    await install.getByRole('button',{name:'Agent'}).press('Space');
    assert.equal(await copy.textContent(),'Copy');
    await copy.press('Enter');
    assert.ok(await copy.evaluate(el=>el.matches(':focus-visible')&&getComputedStyle(el).outlineStyle==='solid'));
    const prompt=await page.evaluate(()=>window.copied);
    assert.ok(prompt.includes(command)&&prompt.includes('every chart panel')&&prompt.includes('hemogrid/gridstack.css'));
    const example=page.locator('#integration');
    for(const label of ['JS','Resize','HTML']){
      await example.getByRole('button',{name:label,exact:true}).press('Enter');
      await example.locator('.ghost').click();
      const sample=example.locator('pre:visible');
      assert.equal(await sample.textContent(),await page.evaluate(()=>window.copied));
      assert.ok(await sample.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    }
    await page.locator('#help summary').first().press('Enter');
    assert.equal(await page.locator('#help details[open]').count(),1);
    const first='#sample-grid [gs-id="revenue"]';
    const panel=page.locator(first+' .a-card');
    const grid=page.locator('#sample-grid');
    await grid.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    assert.equal(await grid.evaluate(el=>el.gridstack.getColumn()),width===1440?12:1);
    await panel.press('Shift+ArrowDown');
    assert.equal(await page.getAttribute(first,'gs-h'),'4');
    const reset=page.locator('#install .secondary');
    await reset.click();
    assert.equal(await page.getAttribute(first,'gs-h'),'3');
    if(width===1440){
      const dx=await grid.evaluate(el=>el.gridstack.cellWidth()*6);
      await drag(page,first+' h3',dx,0);
      assert.equal(await page.getAttribute(first,'gs-x'),'6');
      await reset.press('Enter');
      assert.equal(await page.getAttribute(first,'gs-x'),'0');
    }
    assert.equal(await page.evaluate(()=>document.getAnimations().length),0);
    console.log('PASS',width,'docs navigation, copy, keyboard, chart controls, snippets and reduced motion');
  }
});
