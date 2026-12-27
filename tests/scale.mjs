import {run,drag} from './browser.mjs';
import assert from 'node:assert/strict';

await run(async({page,url,fixture})=>{
  await fixture(false);
  await page.evaluate(async()=>{
    const {GridStackEngine}=await import('./engine.js');
    const host=document.createElement('main');
    host.style.cssText='height:420px;overflow:auto';
    document.body.append(host);
    host.append(document.querySelector('#grid'));
    const grid=GridStack.init({virtual:true,cellHeight:48,column:12,animate:false});
    const ref=new GridStackEngine({column:12});
    const count=66000;
    let retained,ids;
    const rect=({x,y,w,h})=>({x,y,w,h});
    grid.loadGenerated(count,i=>({x:i%12,y:Math.floor(i/12),w:1,h:1,id:String(i)}));
    const lanes=grid.viewport.lanes;
    if(!lanes.grouped)throw Error('Missing grouped index');
    grid.el.addEventListener('change',event=>{retained??=event;});
    for(const [index,patch] of [[0,{w:4,h:2}],[12,{x:6,y:1}],[20,{x:9,y:2}],[3,{w:3,h:4}],
      [5,{x:3,y:4}],[0,{w:1,h:1}],[4,{w:4,h:3}],[59,{x:2,y:5}],[17,{x:1,y:0}]]){
      const items=grid.engine.nodes, n=items[index], target={...rect(n),...patch};
      const full=items.map(rect);
      Object.assign(full[index],target);
      if(!ref.apply(full,{active:index,origin:patch.x==null?null:n}))throw Error('Refused');
      const changed=[];
      const other=patch.x!=null && lanes.exact(target);
      if(other){
        lanes.swap(n,other);
        Object.assign(other,rect(n));
        Object.assign(n,target);
      }else{
        const plan=lanes.propose(n,target);
        if(!plan)throw Error('Missed proposal '+index);
        const expected=items.filter((a,i)=>Object.keys(rect(a)).some(k=>a[k]!==full[i][k]));
        for(const [item,r] of plan.changes){
          if(expected.includes(item))changed.push(item);
          Object.assign(item,rect(r));
        }
        lanes.commit(plan,changed);
        grid.emitChanges(changed,plan.blocks);
        ids??=new Set(expected);
        const all=new Set(changed.concat(...plan.blocks));
        if(expected.length!==all.size||expected.some(x=>!all.has(x)))throw Error('Incorrect change event '+index);
      }
      if(ref.rows!==grid.getRow())throw Error('Wrong height');
      for(let i=0;i<items.length;i++){
        const a=items[i], b=full[i];
        if(a.x!==b.x||a.y!==b.y||a.w!==b.w||a.h!==b.h||lanes.exact(a)!==a)throw Error('Block drift '+[index,i]);
      }
    }
    if(retained.detail.length!==ids.size || retained.detail.some(n=>!ids.has(n)))throw Error('Stale event');
    const last=grid.engine.nodes.at(-1), saved=grid.save().at(-1);
    if(last.y!==saved.y||Object.hasOwn(last,'el')||Object.keys(saved).length!==5)throw Error('Bad serialization');
    grid.removeAll();
    try{grid.loadGenerated(5000001,()=>{throw Error('Generated over limit');});throw Error('Missing limit');}
    catch(err){if(!(err instanceof RangeError))throw err;}
  });
  console.log('PASS grouped shifts, mixed edits, retained events, save, upper bound');
  await page.setViewportSize({width:375,height:812});
  await page.goto(url+'/performance.html');
  await page.waitForSelector('#scroll .a-card');
  await page.evaluate(()=>{
    document.querySelector('#amount').value=5000000;
    document.querySelector('#shape').selectedIndex=1;
    document.querySelector('#shape').dispatchEvent(new Event('change'));
  });
  await page.locator("#scroll").evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
  const end='#scroll [gs-id="5000000"]';
  await page.click('#jump');
  await page.waitForSelector(end);
  const probe='#scroll [gs-id="4999994"]';
  const unit=await page.locator(probe).evaluate(el=>{
    const {grid,x,y}=el.gridstackNode, rect=el.getBoundingClientRect();
    const cell=grid.getCellFromPixel({left:rect.left+3,top:rect.top+3});
    if(x!==cell.x||y!==cell.y||grid.getRow()!==1666667)throw Error('Bad logical coordinates '+JSON.stringify([x,y,cell]));
    return grid.cellWidth();
  });
  await drag(page,probe+' .a-card',unit,0);
  assert.equal(await page.getAttribute(probe,'gs-x'),'3');
  const top=await page.locator(probe).evaluate(el=>el.getBoundingClientRect().top);
  await drag(page,probe+' .ui-resizable-se',0,48);
  assert.equal(await page.getAttribute(probe,'gs-h'),'2');
  await page.locator(probe).evaluate(async el=>{
    await Promise.all(el.getAnimations().map(anim=>anim.finished));
  });
  assert.equal(await page.locator(probe).evaluate(el=>el.getBoundingClientRect().top),top);
  await page.click('#jump');
  await page.waitForSelector('#scroll [gs-id="1"]');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),375);
  console.log('PASS 5M mixed at 375px, last row, pixel mapping, end swap, resize, jump back');
});
