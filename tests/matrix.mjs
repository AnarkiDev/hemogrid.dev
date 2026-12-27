import {outputDir,run} from './browser.mjs';
import {existsSync,writeFileSync} from 'node:fs';
import {cpus} from 'node:os';
import {strict as assert} from 'node:assert';

// Use only public browser APIs shared by GridStack and Hemogrid.
// Every cycle starts with a fresh grid. The clock stops before validation.
function cycle({size,extended,repeat}) {
  const times = {};
  const root = document.querySelector('#grid');
  const fail = msg => {throw new Error(msg+' at '+size);};
  const items = Array.from({length:size},(_,i)=>({id:'i'+i,x:i%10,y:Math.floor(i/10),w:1,h:1,content:'Widget '+i}));
  const reversed = items.map((n,i)=>({...n,id:'i'+(size-1-i),content:'Widget '+(size-1-i)}));
  const measure = (key,fn,count=1,layout=true)=>{
    const start = performance.now();
    for(let i=0;i<count;i++){
      fn(i);
      if(layout) void root.offsetHeight;
    }
    const value = (performance.now()-start)/count;
    (times[key]??=[]).push(value);
  };
  let grid;
  function verify(count,columns=12) {
    const nodes = grid.engine.nodes;
    if(grid.getColumn()!==columns || nodes.length!==count || root.children.length!==count) fail('Count or columns');
    const used = new Set(), ids = new Set();
    for(const n of nodes){
      if(n.x<0 || n.y<0 || n.w<1 || n.h<1 || n.x+n.w>columns || ids.has(n.id)) fail('Invalid widget '+n.id);
      if(n.el.gridstackNode!==n || !n.el.isConnected) fail('Stale DOM '+n.id);
      ids.add(n.id);
      for(let x=n.x;x<n.x+n.w;x++) for(let y=n.y;y<n.y+n.h;y++){
        const cell=y*columns+x;
        if(used.has(cell)) fail('Overlap at '+cell);
        used.add(cell);
      }
    }
  }
  for(let trial=0;trial<repeat;trial++){
    grid = GridStack.init({cellHeight:48,margin:4,column:12,animate:false},root);
    const data = items.map(n=>({...n}));
    measure('Load',()=>grid.load(data));
    verify(size);
    const last = root.querySelector('[gs-id="i'+(size-1)+'"]');
    const pos = () => last.gridstackNode;
    const steps = size<=100?10:size<=1000?4:2;
    measure('Move',i=>grid.update(last,{x:i%2?9:10,y:i%2?size/10-1:0}),steps-1);
    if(pos().x!==10 || pos().y!==0) fail('Move');
    grid.update(last,{x:9,y:size/10-1});
    void root.offsetHeight;
    measure('Resize',i=>grid.update(last,{w:i%2?1:2}),steps-1);
    if(pos().w!==2) fail('Resize');
    grid.update(last,{w:1});
    void root.offsetHeight;
    let added;
    measure('Add at position',()=>{added=grid.addWidget({id:'extra',x:10,y:0,w:1,h:1,content:'extra'});});
    if(added?.gridstackNode?.x!==10) fail('Explicit insertion');
    measure('Remove one',()=>grid.removeWidget(added));
    if(added.isConnected || grid.engine.nodes.length!==size) fail('Removal');
    measure('Auto-place',()=>{added=grid.addWidget({id:'extra',w:1,h:1,content:'extra'});});
    if(added?.gridstackNode?.x!==10 || added.gridstackNode.y!==0) fail('Auto placement');
    grid.removeWidget(added);
    verify(size);
    void root.offsetHeight;
    let empty=0;
    measure('Area queries ×256',()=>{
      for(let j=0;j<256;j++) empty+=+grid.isAreaEmpty(j%2?11:8,Math.floor(j/2)%(size/10),1,1);
    },1,false);
    if(empty!==128) fail('Area query count '+empty);
    if(extended) {
      const insert = Array.from({length:32},(_,i)=>({id:'add'+i,x:i%12,y:size/10+Math.floor(i/12),w:1,h:1}));
      const els=[];
      measure('Batch add 32',()=>{
        grid.batchUpdate();
        for(const n of insert) els.push(grid.addWidget(n));
        grid.batchUpdate(false);
      });
      verify(size+32);
      measure('Batch remove 32',()=>{
        grid.batchUpdate();
        for(const el of els) grid.removeWidget(el);
        grid.batchUpdate(false);
      });
      verify(size);
      const next = reversed.map(n=>({...n}));
      measure('Reverse by ID',()=>grid.load(next));
      verify(size);
      for(const n of grid.engine.nodes) {
        const index = size-1-Number(n.id.slice(1));
        if (n.x!==index%10 || n.y!==Math.floor(index/10)) fail('Reorder '+n.id);
      }
      measure('Compact',()=>grid.compact());
      verify(size);
      if(grid.getRow()!==Math.ceil(size/12)) fail('Compact height');
      measure('List reflow',()=>grid.compact('list'));
      verify(size);
      measure('Cell height',i=>grid.cellHeight(i%2?48:53),2);
      if(grid.getCellHeight()!==48) fail('Cell height');
      if(size<=500){
        measure('Narrow to 6',()=>grid.column(6));
        verify(size,6);
        measure('Restore to 12',()=>grid.column(12));
        verify(size);
      }
    }
    let saved;
    measure('Serialize',()=>{saved=JSON.stringify(grid.save());},Math.max(1,Math.ceil(500/size)),false);
    if(JSON.parse(saved).length!==size) fail('Save');
    measure('Remove all',()=>grid.removeAll());
    if(root.children.length || grid.engine.nodes.length) fail('Remove all');
    grid.destroy(false);
  }
  return times;
}

const quick = process.argv.includes('--quick');
const labels = existsSync('.reference/initial/gridstack-all.js') ? ['baseline','initial','current'] : ['baseline','current'];
const sizes = quick ? [10,100,500,1000] : [10,50,100,250,500,1000,2500,5000,10000];
const results = [];
await run(async ({browser,page,url})=>{
  const pages = {};
  for(const name of labels){
    const p = pages[name] = name==='current'?page:await page.context().newPage();
    await p.goto(url+'/fixture.html?'+name);
    await p.waitForFunction(()=>window.ready);
    assert.ok(await p.evaluate(()=>crossOriginIsolated));
  }
  const system = {cpu:cpus()[0].model,chromium:browser.version(),samples:quick?1:45};
  for (const size of sizes){
    const group = {}, extended = size<=1000;
    for(let round=0;round<(quick?1:9);round++){
      for(let i=0;i<labels.length;i++){
        const name = labels[(i+round)%labels.length];
        // Keep the 5k and 10k cases as absolute capacity tests. Running
        // repeated multi-second baseline operations can stall Chromium.
        if (size>2500 && name!=='current') continue;
        const p = pages[name];
        await p.bringToFront();
        const samples = await p.evaluate(cycle,{size,extended,repeat:quick?1:round===0?7:5});
        for (const [operation,times] of Object.entries(samples)){
          const stats = group[operation] ??= {};
          (stats[name]??=[]).push(...times.slice(!quick && round===0?2:0));
        }
      }
    }
    for (const [operation,grouped] of Object.entries(group)){
      const row = {size,operation};
      for(const [name,values] of Object.entries(grouped)){
        assert.equal(values.length,system.samples);
        const sorted = values.slice().sort((a,b)=>a-b);
        row[name]={median:sorted[Math.floor(sorted.length/2)],p95:sorted[Math.ceil(.95*sorted.length)-1],values};
      }
      results.push(row);
    }
    console.log(size,'widgets', Object.fromEntries(Object.entries(group).map(([k,v])=>[k,Object.values(v).map(a=>+a.slice().sort((a,b)=>a-b)[Math.floor(a.length/2)].toFixed(3))])));
    if (!quick) writeFileSync(outputDir+'/matrix.json',JSON.stringify({system,results},null,2)+'\n');
  }
});
