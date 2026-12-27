import {run,outputDir} from './browser.mjs';
import {writeFileSync} from 'node:fs';
import {cpus} from 'node:os';
import assert from 'node:assert/strict';

// Release 28% short of a cell boundary to exercise the easing animation.
// Alternate directions on one loaded grid, including at a rebased scroll offset.
await run(async({page,url,browser})=>{
  const report={url,chromium:browser.version(),cpu:cpus()[0].model,steps:24,results:[]};
  for(const [size,mixed] of [[1000000,false],[5000000,false],[5000000,true]]){
    await page.goto(url+'/performance.html');
    await page.waitForSelector('#scroll .a-card');
    const selector=await page.evaluate(async({size,mixed})=>{
      const amount=document.querySelector('#amount');
      amount.value=size;
      document.querySelector('#shape').selectedIndex=Number(mixed);
      amount.dispatchEvent(new Event('change'));
      const grid=document.querySelector('#scroll .grid-stack').gridstack;
      if(grid.engine.nodes.length!==size)throw Error('Missing widgets');
      const host=grid.viewport.host;
      host.scrollIntoView({block:'center',behavior:'instant'});
      const row=mixed?size/20:0;
      host.scrollTop=grid.viewport.scrollForRow(row);
      return '#scroll [gs-id="'+(row*10+1)+'"]';
    },{size,mixed});
    await page.waitForSelector(selector+' .a-card');
    for(const action of ['drag','reorder','resize']){
      const traces=[];
      for(let trial=0;trial<6;trial++){
        const sign=trial%2===0?1:-1;
        const probe=await page.locator(selector).evaluate((el,{action,sign,mixed})=>{
          const resize=action==='resize';
          const n=el.gridstackNode,grid=n.grid;
          const unit=grid.cellWidth(),height=grid.getCellHeight();
          const dx=sign*(resize?3:mixed?6:4),dy=sign*(resize?1:action==='drag'?0:4);
          const box=el.getBoundingClientRect();
          const hit=el.querySelector(resize?'.ui-resizable-se':'.a-card').getBoundingClientRect();
          const target=resize?[n.w+dx,n.h+dy]:[n.x+dx,n.y+dy];
          const start=performance.now(),frames=[];
          window.settled=null;
          const sample=()=>{
            const b=el.getBoundingClientRect();
            frames.push([performance.now()-start,sign*(resize?b.width-box.width:b.left-box.left),
              sign*(resize?b.height-box.height:b.top-box.top),b.top-box.top]);
          };
          window.addEventListener('pointerdown',()=>window.addEventListener('pointerup',()=>{
            sample();
            const timing=el.gridGlide?.effect.getTiming();
            const tick=()=>{
              sample();
              if(el.gridGlide)requestAnimationFrame(tick);
              else{
                const actual=resize?[n.w,n.h]:[n.x,n.y];
                window.settled={frames,duration:timing?.duration,actual,target};
              }
            };
            requestAnimationFrame(tick);
          },{once:true}),{once:true});
          return {x:hit.left+hit.width/2,y:hit.top+hit.height/2,
            mx:(dx-sign*.28)*unit,my:dy?(dy-sign*.28)*height:0,
            width:Math.abs(dx)*unit,height:Math.abs(dy)*height};
        },{action,sign,mixed});
        await page.mouse.move(probe.x,probe.y);
        await page.mouse.down();
        await page.mouse.move(probe.x+probe.mx,probe.y+probe.my,{steps:report.steps});
        await page.mouse.up();
        const trace=await (await page.waitForFunction(()=>window.settled)).jsonValue();
        assert.deepEqual(trace.actual,trace.target);
        assert.equal(trace.duration,200);
        const {frames}=trace;
        const end=frames.at(-1);
        assert.ok(Math.abs(end[1]-probe.width)<1&&Math.abs(end[2]-probe.height)<1,JSON.stringify({probe,end}));
        assert.ok(frames.length>=4);
        const reverse=Math.max(0,...frames.slice(1).flatMap((f,i)=>[frames[i][1]-f[1],frames[i][2]-f[2]]));
        const drift=action==='resize'?Math.max(...frames.map(f=>Math.abs(f[3]))):0;
        assert.ok(reverse<=1 && drift<=1,JSON.stringify({action,reverse,drift,frames}));
        traces.push({...trace,reverse,drift});
      }
      const gaps=traces.flatMap(t=>t.frames.slice(1).map((f,i)=>f[0]-t.frames[i][0])).sort((a,b)=>a-b);
      const stats={size,mixed,action,p95:gaps[Math.ceil(.95*gaps.length)-1],max:gaps.at(-1),
        over25:gaps.filter(g=>g>25).length,intervals:gaps.length,reverse:Math.max(...traces.map(t=>t.reverse)),
        drift:Math.max(...traces.map(t=>t.drift))};
      console.log(size,mixed?'mixed':'uniform',action,'landing p95/max',stats.p95.toFixed(2),stats.max.toFixed(2),'backward px',stats.reverse,'drift px',stats.drift);
      report.results.push({...stats,traces});
      writeFileSync(outputDir+'/landing.json',JSON.stringify(report,null,2)+'\n');
    }
  }
});
