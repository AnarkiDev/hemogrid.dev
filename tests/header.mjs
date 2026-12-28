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

await run(async({page,url})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  // Exercise both clipboard outcomes without modifying the system clipboard.
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{
      if(window.deny) throw new DOMException('Denied','NotAllowedError');
      window.copied=text;
    }}});
  });
  await page.goto(url+'/docs.html');
  const prompt=await page.locator('#installation pre').last().textContent();
  assert.ok(prompt.includes(await page.locator('#installation pre').first().textContent()));
  const button=page.getByRole('button',{name:'Copy agent instructions',exact:true});
  for(const width of [1440,768,375]){
    await page.setViewportSize({width,height:900});
    for(const path of ['/','/editor.html','/performance.html','/docs.html']){
      await page.goto(url+path);
      await page.evaluate(()=>document.fonts.ready);
      const rect=await button.boundingBox();
      assert.ok(rect.width>=44 && rect.height>=44 && rect.x+rect.width<=width);
      assert.equal(await button.locator('.agent-label').isVisible(),width===1440 || width===768 && path==='/');
      if(width===375) await button.click();
      else {
        await page.locator('header a[href="editor.html"]').focus();
        await page.keyboard.press('Tab');
        assert.ok(await button.evaluate(el=>el.matches(':focus-visible') && getComputedStyle(el).outlineStyle==='solid'));
        await page.keyboard.press(width===1440?'Enter':'Space');
      }
      assert.equal(await page.evaluate(()=>window.copied),prompt);
      assert.equal(await button.locator('[role=status]').textContent(),'Copied');
      assert.deepEqual(await button.boundingBox(),rect);
      assert.equal(await page.locator('#agent').isVisible(),false);
    }
    await page.evaluate(()=>window.deny=true);
    await button.press('Enter');
    await page.waitForSelector('#agent[open]');
    assert.equal(await page.evaluate(()=>getSelection().toString()),prompt);
    await page.keyboard.press('Escape');
    assert.ok(await button.evaluate(el=>el===document.activeElement));
    console.log('PASS',width,'agent instructions match docs on all pages, selection fallback and focus return');
  }
  await page.evaluate(()=>window.deny=false);
  await button.click();
  await page.waitForSelector('#copy-agent [role=status]:empty',{state:'attached'});
});
