import {outputDir,run,drag} from './browser.mjs';
import {writeFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import {cpus} from 'node:os';

const results=[];
await run(async ({page,fixture,browser})=>{
  for (const size of [1000,10000,50000,100000]){
    await fixture(false);
    const stats = await page.evaluate(async size=>{
      const host = document.createElement('main');
      host.style.cssText='width:980px;height:780px;overflow:auto';
      document.body.append(host);
      const root = document.querySelector('#grid');
      host.append(root);
      const grid = window.grid = GridStack.init({virtual:true,cellHeight:48,margin:4,column:12,animate:false});
      const data = Array.from({length:size},(_,i)=>({id:'i'+i,x:i%10,y:Math.floor(i/10),w:1,h:1,content:'Widget '+i}));
      const result = {size};
      const time = fn=>{
        const start=performance.now();
        fn();
        void root.offsetHeight;
        return performance.now()-start;
      };
      result.load = time(()=>grid.load(data));
      const first=grid.engine.nodes[0].el, last=grid.engine.nodes.at(-1).el;
      if (!first.isConnected || last.isConnected || grid.engine.nodes.length!==size) throw Error('Wrong initial window');
      first.querySelector('.grid-stack-item-content').textContent='Edited';
      result.maxMounted=0;
      const paint=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      await paint();
      const jumps=[];
      for(let k=0;k<24;k++){
        const fraction=k===23?1:(k*13%23)/23;
        const start=performance.now();
        host.scrollTop=fraction*(host.scrollHeight-host.clientHeight);
        await paint();
        jumps.push(performance.now()-start);
        const row=Math.floor(host.scrollTop/48);
        const probe=grid.engine.nodes[row*10];
        if (!probe.el.isConnected || Math.abs(probe.el.offsetTop-row*48)>1) throw Error('Missing scroll row '+row);
        if(root.children.length>400) throw Error('Window grew beyond 400 widgets');
        result.maxMounted=Math.max(result.maxMounted,root.children.length);
      }
      result.jumpFrames=jumps;
      if(first.isConnected || !last.isConnected) throw Error('Incorrect final render');
      const edits = [];
      for(let i=0;i<32;i++) edits.push(time(()=>grid.update(last,{w:i%2?1:2})));
      result.edits=edits;
      if(last.gridstackNode.w!==1) throw Error('Resize');
      host.scrollTop=0;
      await paint();
      if(grid.engine.nodes[0].el!==first || first.textContent!=='Edited') throw Error('Lost identity');
      let saved;
      result.save = time(()=>{saved=grid.save();});
      if(saved.length!==size || saved[0].content!=='Edited' || saved.at(-1).content!=='Widget '+(size-1)) throw Error('Save');
      return result;
    },size);
    await drag(page,'[gs-id="i9"] .grid-stack-item-content',80,0);
    assert.equal(await page.evaluate(()=>grid.engine.nodes[9].x),10);
    await drag(page,'[gs-id="i9"] .ui-resizable-se',80,0);
    assert.equal(await page.evaluate(()=>grid.engine.nodes[9].w),2);
    const teardown = await page.evaluate(()=>{
      const begin=performance.now();
      grid.removeAll();
      void grid.el.offsetHeight;
      if (grid.el.children.length || grid.engine.nodes.length) throw Error('Failed to clear');
      return performance.now()-begin;
    });
    results.push({...stats,teardown});
    console.log(size,'load',stats.load.toFixed(2),'ms, peak sampled DOM',stats.maxMounted,'edits p50',stats.edits.slice().sort((a,b)=>a-b)[16].toFixed(3));
  }
  writeFileSync(outputDir+'/windowed.json',JSON.stringify({cpu:cpus()[0].model,chromium:browser.version(),results},null,2)+'\n');
});
