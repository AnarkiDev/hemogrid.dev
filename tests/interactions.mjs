import {outputDir,run,drag} from './browser.mjs';
import {existsSync,writeFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import {cpus} from 'node:os';

const quick = process.argv.includes('--quick');
const labels = existsSync('.reference/initial/gridstack-all.js') ? ['baseline','initial','current'] : ['baseline','current'];
const sizes = quick ? [100,10000] : [100,1000,10000,100000];
labels.push('windowed');
const results = [];
const samples = quick ? 2 : 10;
const summary = values => {
  const sorted = values.slice().sort((a,b)=>a-b);
  return {median:(sorted[Math.floor(sorted.length/2)]+sorted[Math.floor((sorted.length-1)/2)])/2,
    p95:sorted[Math.ceil(.95*sorted.length)-1],values};
};

await run(async ({page,browser,url})=>{
  for (const [index,size] of sizes.entries()) for(let i=0;i<labels.length;i++) {
    const name=labels[(index+i)%labels.length];
    if (name==='windowed' && size<10000) continue;
    if (size>1000 && name!=='windowed' && !(name==='current' && size===10000 && !quick)) continue;
    await page.goto(url+'/fixture.html?'+name);
    await page.waitForFunction(()=>window.ready);
    await page.evaluate(({size,virtual})=>{
      const host = document.createElement('main');
      host.style.cssText='width:980px;height:780px;overflow:auto';
      document.body.append(host);
      host.append(document.querySelector('#grid'));
      const grid = window.grid = GridStack.init({virtual,cellHeight:48,margin:4,column:12,animate:false,alwaysShowResizeHandle:true});
      const items = Array.from({length:size-1},(_,i)=>({id:'i'+i,x:i%9,y:Math.floor(i/9),w:1,h:1,content:'Widget '+i}));
      grid.load([...items,{id:'probe',x:10,y:0,w:1,h:1,content:'Probe'}]);
      let start, moves, last, intervals;
      window.addEventListener('pointerdown',()=>{
        start=last=performance.now();
        intervals=[];
        moves=0;
        window.trace=null;
      },true);
      window.addEventListener('pointermove',e=>{
        if(!e.buttons) return;
        const now=performance.now();
        intervals.push(now-last);
        last=now;
        moves++;
      },true);
      window.addEventListener('pointerup',()=>{
        const release=performance.now();
        requestAnimationFrame(()=>{
          void grid.el.offsetHeight;
          const end=performance.now();
          window.trace={duration:end-start,release:end-release,intervals,moves};
        });
      },true);
    },{size,virtual:name==='windowed'});
    for(const resize of [false,true]) {
      const values=[];
      for(let trial=0;trial<samples+2;trial++) {
        const dx = trial%2 ? -80 : 80;
        await drag(page,'[gs-id="probe"] '+(resize?'.ui-resizable-se':'.grid-stack-item-content'),dx,0);
        await page.waitForFunction(()=>window.trace);
        const result = await page.evaluate(()=>{
          const probe = document.querySelector('[gs-id="probe"]').gridstackNode;
          const {x,y,w,h} = probe;
          const check = grid.engine.nodes.every(n=>n===probe || n.x+n.w<=9);
          return {x,y,w,h,check,count:grid.engine.nodes.length,...window.trace};
        });
        assert.deepEqual([result.count,result.x,result.y,result.w,result.h,result.check],
          [size,!resize && dx>0?11:10,0,resize && dx>0?2:1,1,true],name+' gesture');
        if (trial>=2) values.push(result);
      }
      const intervals = values.flatMap(r=>r.intervals.slice(1));
      const row={name,size,operation:resize?'Resize':'Drag',duration:summary(values.map(r=>r.duration)),
        release:summary(values.map(r=>r.release)),spacing:summary(intervals),over25:intervals.filter(x=>x>25).length};
      results.push(row);
      console.log(name,size,row.operation,'median',row.duration.median.toFixed(2),'release p95',row.release.p95.toFixed(2),'gaps >25ms',row.over25);
    }
  }
  if(!quick) writeFileSync(outputDir+'/interactions.json',JSON.stringify({cpu:cpus()[0].model,chromium:browser.version(),samples,results},null,2)+'\n');
});
