import {run,drag,check} from './browser.mjs';
import assert from 'node:assert/strict';
import {measurements} from '../web/measurements.js';

await run(async({page,url})=>{
  for(const [width,height] of [[1440,1000],[768,1024],[375,812]]){
    await page.setViewportSize({width,height});
    for(const [name,path,ready] of [['home','/','#play .a-card'],['performance','/performance.html','tbody tr'],['editor','/editor.html','.summary']]){
      await page.goto(url+path);
      await page.waitForSelector(ready);
      await page.evaluate(()=>document.fonts.ready);
      await page.waitForTimeout(300);
      await page.screenshot({path:'verification/'+name+'-'+width+'.png',fullPage:true});
      const audit=await page.evaluate(()=>{
        const all=s=>[...document.querySelectorAll(s)];
        return {
          width:document.documentElement.scrollWidth,
          arch:document.fonts.check('16px Archivo'),
          headings:all('main h1.a-display').length,
          clipped:all('button,a,.grid-stack-item-content,.metric,#results .table-scroll').filter(el=>{
            const b=el.getBoundingClientRect();
            return b.width && (b.right>innerWidth+1 || b.left< -1 || el.scrollWidth>el.clientWidth+2 && el.clientWidth>0 || el.scrollHeight>el.clientHeight+2 && el.clientHeight>0);
          }).map(el=>el.tagName+' '+el.textContent.trim().slice(0,20))
        };
      });
      console.log(width,name,audit);
      assert.equal(audit.width,width);
      assert.equal(audit.headings,1);
      assert.ok(audit.arch);
      assert.deepEqual(audit.clipped,[]);
      if(name==='home'){
        const boxes=await page.locator('#play .a-card').evaluateAll(cards=>cards.map(el=>{
          const {x,y,width:w,height:h}=el.getBoundingClientRect();
          return {x,y,w,h};
        }));
        check(boxes,width);
      }
    }
  }
});

await run(async({page,url})=>{
  const press=key=>page.keyboard.press(key);
  const active=selector=>page.evaluate(sel=>document.activeElement.matches(sel),selector);
  const focusColor=async token=>assert.ok(await page.evaluate(token=>{
    const el=document.activeElement,css=getComputedStyle(el);
    const ref=document.createElement('span');
    ref.style.color='var('+token+')';
    el.append(ref);
    const color=getComputedStyle(ref).color;
    ref.remove();
    return el.matches(':focus-visible') && css.outlineStyle==='solid' &&
      parseFloat(css.outlineWidth)>=2 && css.outlineColor===color;
  },token),token+' focus on '+await page.evaluate(()=>document.activeElement.outerHTML.slice(0,125)));
  const still=async()=>{
    assert.ok(await page.evaluate(()=>getComputedStyle(document.documentElement).scrollBehavior!=='smooth'));
    assert.deepEqual(await page.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running')
      .map(a=>[a.transitionProperty||a.animationName,a.effect.target.className,a.effect.pseudoElement])),[]);
  };
  await page.emulateMedia({reducedMotion:'reduce'});
  for(const width of [1440,768,375]){
    await page.setViewportSize({width,height:950});
    await page.goto(url);
    await page.waitForSelector('#play .a-card');
    await press('Tab');
    assert.ok(await active('header a'));
    await focusColor('--color-signal');
    await page.focus('#types button');
    await press('Tab');
    await press('Space');
    assert.equal(await page.textContent('#types [aria-pressed=true]'),'Columns');
    await page.click('#types button');
    await page.focus('#expand');
    await press('Enter');
    assert.equal(await page.getAttribute('#expand','aria-expanded'),'true');
    await press('Tab');
    assert.ok(await active('.a-card.a-form-red'));
    await focusColor('--color-ink');
    await press('Tab');
    await focusColor('--color-signal');
    await press('Tab');
    assert.ok(await active('.a-card.a-form-white'));
    await focusColor('--color-ink');
    await press('Escape');
    assert.ok(await active('#expand'));
    assert.equal(await page.getAttribute('#expand','aria-expanded'),'false');
    await press('Tab');
    await press('Shift+ArrowLeft');
    assert.equal(await page.getAttribute('#play [gs-id="1"]','gs-w'),'1');
    await press('ArrowRight');
    assert.equal(await page.getAttribute('#play [gs-id="1"]','gs-x'),'1');
    await still();
    const before=+await page.textContent('#actual');
    await page.click('#ranges button:text-is("Add")');
    assert.equal(+await page.textContent('#actual'),before+1);
    await page.click('#ranges button:text-is("Remove")');
    assert.equal(+await page.textContent('#actual'),before);
    await page.click('#ranges button:text-is("Compact")');
    await page.click('#ranges button:text-is("Reset")');
    assert.equal(await page.getAttribute('#play [gs-id="1"]','gs-w'),'2');
    await page.focus('#action button');
    await press('Tab');
    await press('Enter');
    await focusColor('--color-ink');
    assert.equal(await page.textContent('#action [aria-pressed=true]'),'Resize');
    const resize=measurements.matrix.find(r=>r.size===1000 && r.operation==='Resize');
    assert.ok((await page.textContent('#bars')).includes(resize.current.median.toFixed(3)+' ms'));
    await page.click('#load button:last-child');
    assert.equal(await page.textContent('#ratios strong:first-child >> nth=0'),'—');
    await page.click('#action button:text-is("Reorder")');
    assert.match(await page.textContent('#configuration'),/No recorded/);
    await page.click('.method summary');
    const [download]=await Promise.all([page.waitForEvent('download'),page.click('#download')]);
    assert.equal(await download.failure(),null);
    const data=await import('node:fs/promises').then(async fs=>JSON.parse(await fs.readFile(await download.path(),'utf8')));
    assert.ok(data.matrix.length>100);
    const {results}=await page.locator('#raw').evaluate(async el=>(await fetch(el.href)).json());
    assert.equal(results.length,data.matrix.length);
    assert.equal(results[0].current.values.length,45);
    await page.click('#markets button:text-is("100,000")');
    await page.click('#reset');
    await page.waitForSelector('#stage [gs-id="100000"]');
    assert.ok(await page.locator('#stage .a-card').count()<500);
    await page.click('#reset');
    await page.waitForSelector('#stage [gs-id="1"]');
    await still();
    console.log('PASS',width,'grid controls, keyboard movement, focus on all surfaces, expansion, recorded comparisons, JSON and windowing');

    await page.goto(url+'/editor.html');
    await page.waitForSelector('.summary');
    assert.ok(await page.isDisabled('#undo'));
    await page.focus('#presets');
    await press('Tab');
    assert.ok(await active('#settings'));
    await press('Enter');
    await page.focus('#editor .a-select-trigger');
    await press('Enter');
    await still();
    await press('ArrowDown');
    await press('Escape');
    assert.equal(await page.inputValue('#columns'),'12');
    assert.ok(await page.isVisible('#editor'));
    await press('ArrowDown');
    await press('Enter');
    assert.equal(await page.inputValue('#columns'),'8');
    await press('Tab');
    await press('Space');
    await page.click('#editor [role=listbox]:popover-open [role=option]:text-is("Float")');
    assert.equal(await page.inputValue('#mode'),'float');
    await press('Escape');
    assert.ok(await active('#settings'));
    await page.click('[data-dialog=shortcuts]');
    await press('Enter');
    assert.ok(await active('[data-dialog=shortcuts]'));
    await page.click('#presets');
    await page.click('#menu button:text-is("Custom dashboard")');
    assert.ok(await page.isVisible('#empty'));
    await page.click('#undo');
    await page.click('.trend .a-segments button:last-child');
    const slider=page.locator('.trend input');
    await slider.press('ArrowLeft');
    assert.match(await page.textContent('.trend output'),/Jun 29/);
    await still();
    await page.goto(url+'/performance.html');
    await page.waitForSelector('#results tbody tr');
    for(const suite of ['solver','scenarios','interactions','matrix']){
      await page.click('[data-set="'+suite+'"]');
      const select=page.locator('#size-field [role=combobox]');
      await select.press('End');
      await select.press('Enter');
      assert.ok(await page.locator('#results tbody tr').count());
      assert.equal(await select.textContent(),await page.textContent('#size option:checked'));
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth));
    }
    await still();
    console.log('PASS',width,'disabled controls, dialogs and focus return, dropdown selection and cancellation, empty state, day inspector, four suites and reduced motion');
  }
  await page.setViewportSize({width:1440,height:1000});
  await page.goto(url);
  await page.waitForSelector('#play .a-card');
  await drag(page,'#play [gs-id="1"] .ui-resizable-se',-220,0);
  assert.equal(await page.getAttribute('#play [gs-id="1"]','gs-w'),'1');
  await drag(page,'#play [gs-id="1"] .a-card',220,0);
  assert.equal(await page.getAttribute('#play [gs-id="1"]','gs-x'),'1');
  console.log('PASS pointer resize and move on product page');
});

await run(async({page,url})=>{
  await page.route('**/hemogrid.wasm',route=>route.abort(),{times:1});
  await page.goto(url);
  await page.getByRole('button',{name:'Retry'}).click();
  await page.waitForSelector('#play .a-card');
  assert.equal(await page.locator('#loading').count(),0);
  await page.setViewportSize({width:720,height:700});
  for(const path of ['/','/performance.html','/editor.html']){
    await page.goto(url+path);
    await page.waitForSelector('.grid-stack-item-content');
    await page.evaluate(()=>document.body.style.zoom='2');
    await page.waitForTimeout(300);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth));
  }
  console.log('PASS failed WebAssembly load, retry and 200% CSS zoom smoke test');
});
