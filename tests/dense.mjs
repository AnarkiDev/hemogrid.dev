import {outputDir,run,drag} from './browser.mjs';
import {writeFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
const results=[];
await run(async ({page,fixture})=>{
  for (const size of [1000,10000,100000]) {
    await fixture(false);
    await page.evaluate(size=>{
      const host = document.createElement('main');
      host.style.cssText='width:980px;height:780px;overflow:auto';
      document.body.append(host);
      host.append(document.querySelector('#grid'));
      const grid = window.grid=GridStack.init({virtual:true,animate:false,column:12,margin:4,cellHeight:48});
      grid.load(Array.from({length:size},(_,i)=>({id:String(i),x:i%12,y:Math.floor(i/12),w:1,h:1,content:String(i)})));
      let start;
      window.addEventListener('pointerdown',()=>{start=performance.now();window.elapsed=null;},true);
      window.addEventListener('pointerup',()=>requestAnimationFrame(()=>{
        void grid.el.offsetHeight;
        window.elapsed=performance.now()-start;
      }),true);
    },size);
    const values=[];
    for (let i=0;i<12;i++){
      await drag(page,'[gs-id="0"] .grid-stack-item-content',i%2?-80:80,0);
      await page.waitForFunction(()=>window.elapsed!==null);
      const [x,y,t] = await page.evaluate(()=>[grid.engine.nodes[0].x,grid.engine.nodes[1].x,window.elapsed]);
      assert.deepEqual([x,y],i%2?[0,1]:[1,0]);
      if(i>=2) values.push(t);
    }
    const sorted=values.slice().sort((a,b)=>a-b);
    const row={size,median:(sorted[4]+sorted[5])/2,p95:sorted[9],values};
    console.log(size,'swap',row.median.toFixed(2),row.p95.toFixed(2));
    results.push(row);
  }
  writeFileSync(outputDir+'/dense.json',JSON.stringify(results,null,2)+'\n');
});
