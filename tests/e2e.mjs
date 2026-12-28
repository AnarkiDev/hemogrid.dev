import {run,drag,check} from './browser.mjs';
import assert from 'node:assert/strict';

await run(async ({page,fixture,url}) => {
  const state = () => page.evaluate(() => grid.save(false,false,undefined,grid.getColumn()));
  const wait = () => page.waitForTimeout(240);
  await fixture(false);
  await page.evaluate(() => {
    document.querySelector('#grid').innerHTML = '<div class="grid-stack-item" gs-id="a" gs-x="0" gs-y="0" gs-w="2" gs-h="2"><div class="grid-stack-item-content">A</div></div>';
    window.grid = GridStack.init({cellHeight:50,margin:4,animate:false});
    window.log = [];
    grid.on('dragstart dragstop resizestart resizestop change added removed',e=>log.push(e.type));
    grid.addWidget({id:'b',w:2,h:2,content:'B'});
  });
  assert.equal((await state())[1].x,2);
  const a = '[gs-id="a"] ';
  await drag(page,a+'.grid-stack-item-content',160,0);
  assert.deepEqual((await state()).map(n=>n.x),[2,0]);
  await drag(page,a+'.ui-resizable-se',80,50);
  let snapshot = await state();
  assert.equal(snapshot[0].w,3);
  assert.equal(snapshot[0].h,3);
  await drag(page,a+'.grid-stack-item-content',240,0,true);
  assert.deepEqual(await state(),snapshot);
  await drag(page,a+'.grid-stack-item-content',850,0);
  assert.deepEqual(await state(),snapshot);
  const log = await page.evaluate(()=>window.log);
  for (const event of ['dragstart','dragstop','resizestart','resizestop','change','added']) assert.ok(log.includes(event));
  console.log('PASS markup, auto placement, swap, resize, events, Escape and outside drop');
  const results = await page.evaluate(() => {
    const saved = grid.save();
    const empty = grid.isAreaEmpty(0,0,1,1);
    grid.removeAll().load(saved);
    const roundtrip = grid.save();
    grid.column(1);
    const stacked = grid.save(true,false,undefined,1);
    grid.column(12);
    const restored = grid.save();
    grid.update('[gs-id="a"]',{locked:true});
    grid.update('[gs-id="b"]',{x:2,y:0});
    return {empty,saved,roundtrip,stacked,restored};
  });
  assert.equal(results.empty,false);
  assert.deepEqual(results.roundtrip,results.saved);
  assert.deepEqual(results.restored,results.saved);
  check(results.stacked,1);
  snapshot = await state();
  check(snapshot,12);
  await drag(page,a+'.grid-stack-item-content',180,0);
  assert.deepEqual(await state(),snapshot);
  console.log('PASS save/load, column cache, collision queries and locked obstacles');
  assert.equal(await page.evaluate(()=>grid.removeAll().column(4).getColumn()),4);
  await page.evaluate(()=>grid.column(12));
  const fit = await page.evaluate(() => {
    grid.removeAll().updateOptions({maxRow:1});
    grid.addWidget({w:12});
    return [grid.willItFit({w:1}), !!grid.addWidget({w:1}),grid.getGridItems().length];
  });
  assert.deepEqual(fit,[false,false,1]);
  await page.evaluate(() => {
    grid.removeAll().updateOptions({maxRow:0}).batchUpdate();
    for(let i=0;i<100;i++) grid.addWidget({id:String(i),w:i%3+1,h:i%4+1});
    grid.batchUpdate(false).compact();
  });
  snapshot = await state();
  assert.equal(snapshot.length,100);
  check(snapshot,12);
  console.log('PASS transactional row limit, batch insert and compact');
  await page.evaluate(() => {
    grid.removeAll().addWidget({id:'transfer',x:0,y:0,w:2,h:1,content:'transfer'});
    window.other = GridStack.addGrid(document.body,{acceptWidgets:true,cellHeight:50,animate:false,minRow:3});
    other.el.style.marginTop='50px';
  });
  await drag(page,'[gs-id="transfer"] .grid-stack-item-content',160,110,true);
  assert.equal((await state()).length,1);
  await drag(page,'[gs-id="transfer"] .grid-stack-item-content',160,110);
  assert.equal((await state()).length,0);
  assert.equal(await page.evaluate(()=>other.save()[0].content),'transfer');
  console.log('PASS cross-grid cancellation and transfer');

  await page.goto(url+'/editor.html');
  await page.waitForSelector('.summary');
  await wait();
  const initial = await state();
  check(initial,12);
  await drag(page,'.summary',426,0);
  await wait();
  assert.equal((await state())[0].x,4);
  await page.click('#undo');
  assert.deepEqual(await state(),initial);
  await page.click('#redo');
  await page.reload();
  await page.waitForSelector('.summary');
  assert.equal((await state())[0].x,4);
  await page.click('#add');
  await page.click('[data-type="note"]');
  await page.fill('textarea','A saved note');
  await page.locator('textarea').blur();
  await page.click('#export');
  const exported = JSON.parse(await page.textContent('pre'));
  assert.equal(exported.children.length,8);
  assert.equal(exported.children.at(-1).note,'A saved note');
  await page.click('#close');
  await page.click('.note .more');
  await page.click('.danger');
  assert.equal((await state()).length,7);
  console.log('PASS demo drag, undo/redo, persistence, add, edit, export and remove');
  const desktop = await state();
  await page.setViewportSize({width:390,height:844});
  await page.waitForFunction(()=>grid.getColumn()===1);
  await wait();
  check(await state(),1);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.click('#add');
  await page.click('[data-type="note"]');
  await wait();
  const wide = await page.evaluate(()=>grid.save());
  assert.equal(wide.at(-1).w,4);
  assert.deepEqual(wide.slice(0,7).map(n=>n.w),desktop.map(n=>n.w));
  check(wide,12);
  await page.click('#undo');
  await wait();
  await page.setViewportSize({width:1440,height:1000});
  await page.waitForFunction(()=>grid.getColumn()===12);
  assert.deepEqual(await state(),desktop);
  await page.click('.summary .more >> nth=0');
  await page.click('#menu button >> nth=0');
  assert.equal((await state())[0].locked,true);
  await page.click('#undo');
  assert.ok(!(await state())[0].locked);
  await page.click('#settings');
  await page.selectOption('#mode','float',{force:true});
  await page.selectOption('#columns','8',{force:true});
  await page.click('#apply');
  assert.deepEqual(await page.evaluate(()=>[grid.getColumn(),grid.getMode()]),[8,'float']);
  check(await state(),8);
  console.log('PASS mobile stacking, desktop restoration and grid settings');
});

await run(async ({page,url})=>{
  // Start directly on the glyphs. Starting in the middle of a card can
  // miss native text selection because the pointer lands on empty space.
  for(const [path,selector,cancel] of [
    ['/','#play [gs-id="1"] strong',false],
    ['/performance.html','#scroll [gs-id="1"] .a-card',false],
    ['/editor.html','.summary h3',true]
  ]){
    await page.goto(url+path);
    const label=page.locator(selector).first();
    const {x,y}=await label.evaluate(async el=>{
      await document.fonts.ready;
      el.scrollIntoView({block:'center',behavior:'instant'});
      const range=document.createRange();
      range.selectNodeContents(el);
      const rect=range.getBoundingClientRect();
      return {x:rect.left+1,y:rect.top+rect.height/2};
    });
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x+1,y);
    await page.mouse.move(x+86,y+30,{steps:10});
    assert.ok(await label.evaluate(el=>!!el.closest('.grid-moving')),path);
    assert.equal(await page.evaluate(()=>getSelection().toString()),'',path);
    if(cancel)await page.keyboard.press('Escape');
    await page.mouse.up();
    assert.equal(await page.evaluate(()=>getSelection().toString()),'',path);
    assert.ok(await label.evaluate(el=>{
      const card=el.closest('.grid-stack-item-content');
      return !el.closest('.grid-moving') && (card.tabIndex<0 || card===document.activeElement);
    }),path);
  }
  // The cancelled press must leave the same widget selectable once locked.
  await page.locator('.summary .more').first().click();
  await page.click('#menu button:first-child');
  const title=page.locator('.summary h3').first();
  await title.dblclick();
  assert.ok((await page.evaluate(()=>getSelection().toString())).trim());
  await page.click('#add');
  await page.click('[data-type="note"]');
  const note=page.locator('textarea');
  await note.fill('Editable note');
  await note.dblclick({position:{x:24,y:16}});
  assert.ok(await note.evaluate(el=>el.selectionEnd>el.selectionStart));
  console.log('PASS dragging widget labels without text selection, focus, cancellation, locked text and note editing');
});
