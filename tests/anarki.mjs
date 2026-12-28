// Compare actual computed styles against the installed catalog in the same browser.
import {run} from './browser.mjs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';

const kit=resolve('node_modules/@anarkidev/design/kit/public');
const screens=[
  ['/','hemograph','.hero'],
  ['/performance.html','dashboard','main.wrap'],
  ['/editor.html','dashboard','main.wrap'],
  ['/docs.html','docs','main.wrap']
];
const typography=['fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','color'];
const properties=(page,selector,keys)=>page.locator(selector).first().evaluate((el,keys)=>{
  const style=getComputedStyle(el);
  return Object.fromEntries(keys.map(key=>[key,style[key]]));
},keys);

await run(async({page,url})=>{
  const reference=await page.context().newPage();
  await reference.route('**/*',route=>{
    const ref=new URL(route.request().url());
    // Compare the static layouts and kit controls without running template demo workloads.
    if(ref.hostname!=='kit.test' || (ref.pathname.endsWith('.js')&&ref.pathname!=='/ui.js'))return route.abort();
    return route.fulfill({path:kit+ref.pathname});
  });
  for(const tab of [page,reference])await tab.emulateMedia({reducedMotion:'reduce'});
  for(const width of [375,768,1440]){
    for(const tab of [page,reference])await tab.setViewportSize({width,height:900});
    for(const [path,template,gutter] of screens){
      await Promise.all([page.goto(url+path),reference.goto('http://kit.test/'+template+'.html')]);
      for(const tab of [page,reference])await tab.evaluate(()=>document.fonts.ready);
      for(const [selector,keys] of [['body',['backgroundColor','color']],['h1.a-display',typography],[gutter,['paddingLeft','paddingRight']]]){
        assert.deepEqual(await properties(page,selector,keys),await properties(reference,selector,keys),width+' '+path+' '+selector);
      }
      assert.equal(await page.locator('head script[src="ui.js"]').count(),1);
      assert.equal(await page.locator('main h1').count(),1);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
      const copy=page.getByRole('button',{name:'Copy agent instructions',exact:true});
      await copy.hover();
      assert.ok(await copy.evaluate(el=>{
        const css=getComputedStyle(el);
        const probe=document.createElement('span');
        probe.style.backgroundColor='var(--color-hover)';
        el.append(probe);
        const expected=getComputedStyle(probe).backgroundColor;
        probe.remove();
        return css.backgroundColor===expected && css.borderStyle==='none';
      }));
    }
    await reference.goto('http://kit.test/settings.html');
    await page.goto(url+'/performance.html');
    for(const tab of [page,reference])await tab.waitForSelector('.a-select-trigger');
    const control=['height','backgroundColor','borderStyle','paddingLeft',...typography];
    assert.deepEqual(await properties(page,'.a-select-trigger',control),await properties(reference,'.a-select-trigger',control));
    console.log('PASS',width,'Hemograph, Dashboard, Docs, Settings, Archivo, gutters, surfaces and hover');
  }
});
