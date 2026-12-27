import {outputDir,run} from './browser.mjs';
import {cpus} from 'node:os';
import {existsSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const mixed=process.argv.includes('--mixed');
const before=process.argv.includes('--before');
const sustained=process.argv.includes('--sustained');
const diagnose=process.argv.includes('--diagnose');
const output=process.env.MOTION_FILE || outputDir+'/motion'+(diagnose?'-diagnostic':before?'-before':mixed?'-mixed':sustained?'-sustained':'')+'.json';
const sizes=process.env.SIZES?.split(',').map(Number)??(diagnose?[1000000]:before?[100000]:mixed?[100000,1000000]:sustained?[500000,1000000]:[100000,250000,500000,1000000]);
const repeats=Number(process.env.REPEATS??(diagnose?15:sustained?6:3));
if(sustained && (mixed||before||repeats%2))throw Error('Use an even number of sustained trials on a uniform grid');
const report={layout:mixed?'mixed, halfway down':sustained?'uniform, repeated round trips':'uniform, first row',cpu:cpus()[0].model,steps:36,repeats,results:[]};
await run(async({page,browser,url})=>{
  page.setDefaultTimeout(30000);
  report.chromium=browser.version();
  report.url=url;
  if(before){
    assert.ok(existsSync('.reference/pre-motion/gridstack.js'));
    await page.route('**/*',route=>{
      const path='.reference/pre-motion'+new URL(route.request().url()).pathname;
      return existsSync(path)?route.fulfill({path,headers:{'Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp'}}):route.continue();
    });
  }
  const session=await page.context().newCDPSession(page);
  async function memory(){
    await session.send('HeapProfiler.collectGarbage');
    const {usedSize,embedderHeapUsedSize,backingStorageSize}=await session.send('Runtime.getHeapUsage');
    const wasmBytes=await page.evaluate(async()=> (await import('./wasm.js')).default.memory.buffer.byteLength);
    const {nodes}=await session.send('Memory.getDOMCounters');
    return {wasmBytes,usedSize,embedderHeapUsedSize,backingStorageSize,nodes};
  }
  for(const size of sizes){
    await page.goto(url+'/performance.html');
    await page.waitForSelector('#scroll .a-card');
    report.isolated=await page.evaluate(()=>crossOriginIsolated);
    if(diagnose)await page.evaluate(()=>{
      window.longFrames=[];
      const observer=new PerformanceObserver(list=>{
        for(const entry of list.getEntries())window.longFrames.push({
          start:entry.startTime,duration:entry.duration,blocking:entry.blockingDuration,
          scripts:entry.scripts.map(s=>({url:s.sourceURL,fn:s.sourceFunctionName,duration:s.duration,layout:s.forcedStyleAndLayoutDuration}))
        });
      });
      observer.observe({type:'long-animation-frame'});
    });
    const rows=[];
    for(const action of diagnose?['drag']:['drag','reorder','resize']){
      const traces=[];
      for(let trial=0;trial<repeats;trial++){
        const info=await page.evaluate(async({size,action,mixed,reuse,reverse})=>{
          const root=document.querySelector('#scroll .grid-stack'),grid=root.gridstack;
          const amount=document.querySelector('#amount');
          amount.value=size;
          document.querySelector('#shape').selectedIndex=Number(mixed);
          if(+amount.value!==size)throw Error('Missing workload '+size);
          const start=performance.now();
          if(!reuse)amount.dispatchEvent(new Event('change'));
          const ms=reuse?null:performance.now()-start;
          const row=mixed?Math.floor(size/20):0;
          if(row){
            await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
            root.parentElement.scrollTop=grid.viewport.scrollForRow?.(row)??row*grid.getCellHeight();
            for(let attempt=0;attempt<30 && !grid.engine.nodes[row*10].el.isConnected;attempt++)
              await new Promise(resolve=>requestAnimationFrame(resolve));
          }
          const active=grid.engine.nodes[row*10].el;
          if(!active.firstChild)throw Error('Missing widget '+[row,active.gridstackNode.y,grid.getRow(),root.parentElement.scrollTop,root.children[0]?.getAttribute('gs-y')]);
          const rect=active.querySelector(action==='resize'?'.ui-resizable-se':'.grid-stack-item-content').getBoundingClientRect();
          const dx=action==='resize'?3:action==='drag'||mixed?6:4,dy=action==='resize'?1:action==='drag'?0:4;
          window.trace=null;
          const frames=[],positions=[],moves=[],handlers=[];
          let running=false,t0,up,commit;
          const frame=()=>{
            const time=performance.now();
            const r=active.getBoundingClientRect();
            frames.push(time-t0);
            positions.push(action==='resize'?r.width:r.x);
            if(running)requestAnimationFrame(frame);
            else window.trace={frames,positions,moves,handlers,commit,release:time-up,duration:time-t0,
              ...(window.longFrames?{start:t0,end:time}:{})};
          };
          const controller=new AbortController(), opts={capture:true,signal:controller.signal};
          window.addEventListener('pointerdown',()=>{
            t0=performance.now(); running=true;
            requestAnimationFrame(frame);
          },opts);
          window.addEventListener('pointerdown',()=>{
            window.addEventListener('pointerup',()=>{commit=performance.now()-up;},{once:true});
            window.addEventListener('pointermove',e=>{
              if(e.buttons)handlers.push(performance.now()-t0-moves.at(-1));
            },{signal:controller.signal});
          },{signal:controller.signal});
          window.addEventListener('pointermove',e=>{if(e.buttons)moves.push(performance.now()-t0);},opts);
          window.addEventListener('pointerup',()=>{up=performance.now();running=false;controller.abort();},opts);
          const sign=reverse?-1:1;
          return {row,x:rect.x+rect.width/2,y:rect.y+rect.height/2,dx,dy,
            mx:sign*dx*grid.cellWidth(),my:sign*dy*grid.getCellHeight(),ms,load:document.querySelector('#action').textContent};
        },{size,action,mixed,reuse:sustained && !!(trial||rows.length),reverse:sustained && trial%2===1});
        if(!rows.length&&!trial)report.memory=await memory();
        await page.mouse.move(info.x,info.y);
        await page.mouse.down();
        await page.mouse.move(info.x+info.mx,info.y+info.my,{steps:report.steps});
        await page.mouse.up();
        await page.waitForFunction(()=>window.trace);
        const trace=await page.evaluate(({size,action,dx,dy,row,mixed,reverse})=>{
          const grid=document.querySelector('#scroll .grid-stack').gridstack;
          const nodes=grid.engine.nodes;
          const n=nodes[row*10],other=nodes[mixed?(row+dy)*10+5:dy*grid.getColumn()+dx];
          const x=reverse?0:dx,y=reverse?0:dy;
          if(nodes.length!==size || (action==='resize'?n.w!==x+(mixed?2:1)||n.h!==y+1:n.x!==x||n.y!==row+y||other.x!==dx-x||other.y!==row+dy-y))throw Error('Invalid '+action);
          // Reuse the audit bitmap across trials so the harness doesn't
          // allocate a new multi-megabyte backing store on every drop.
          const cells=grid.getRow()*grid.getColumn();
          if(!window.audit || window.audit.length<cells)window.audit=new Uint8Array(cells+grid.getColumn()*4);
          const seen=window.audit.fill(0);
          for(let index=0;index<nodes.length;index++){
            const node=nodes[index];
            for(let y=node.y;y<node.y+node.h;y++)for(let x=node.x;x<node.x+node.w;x++){
              const i=y*grid.getColumn()+x;
              if(x<0||x>=grid.getColumn()||i<0||i>=cells||seen[i]++)throw Error('Bad cell '+i);
            }
          }
          return {...window.trace,mounted:grid.el.childElementCount};
        },{size,action,dx:info.dx,dy:info.dy,row:info.row,mixed,reverse:sustained && trial%2===1});
        assert.equal(trace.moves.length,report.steps);
        assert.ok(Number.isFinite(trace.commit));
        traces.push({...trace,reload:info.ms,load:info.load});
      }
      const gaps=traces.flatMap(t=>t.frames.slice(1).map((v,i)=>v-t.frames[i])).sort((a,b)=>a-b);
      const fps=gaps.length*1000/gaps.reduce((a,b)=>a+b,0);
      const changes=traces.map(t=>t.positions.slice(1).filter((x,i)=>Math.abs(x-t.positions[i])>.1).length);
      const work=traces.flatMap(t=>t.handlers).sort((a,b)=>a-b);
      const row={action,fps,handler95:work[Math.ceil(.95*work.length)-1],handlerMax:work.at(-1),p95:gaps[Math.ceil(.95*gaps.length)-1],max:gaps.at(-1),over25:gaps.filter(x=>x>25).length,changes,traces};
      rows.push(row);
      console.log(size,action,'fps',fps.toFixed(1),'p95',row.p95.toFixed(2),'worst',row.max.toFixed(2),'gaps >25',row.over25,'moving frames',changes,'handler95/max',row.handler95,row.handlerMax);
    }
    await page.click('#jump');
    await page.waitForSelector('[gs-id="'+size+'"]');
    await page.evaluate(()=>delete window.audit);
    const after=await memory();
    const result={size,loaded:report.memory,after,rows};
    if(diagnose){
      const frames=await page.evaluate(()=>window.longFrames);
      for(const trace of rows[0].traces)trace.longFrames=frames.filter(f=>f.start<trace.end&&f.start+f.duration>trace.start);
    }
    console.log(size,report.memory,after);
    report.results.push(result);
    delete report.memory;
    writeFileSync(output,JSON.stringify(report,null,2)+'\n');
  }
});
