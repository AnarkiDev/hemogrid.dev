import {outputDir,run,drag,check} from './browser.mjs';
import {writeFile,mkdir} from 'node:fs/promises';
import {cpus,arch,platform} from 'node:os';
import assert from 'node:assert/strict';

const samples = 20, warmups = 3;
const results = {};
function record(name,implementation,times) {
  const values = times.slice(warmups).map(x=>+x.toFixed(3));
  assert.equal(values.length,samples);
  const sorted = values.slice().sort((a,b)=>a-b);
  const median = (sorted[samples/2-1]+sorted[samples/2])/2;
  results[name] ??= {};
  results[name][implementation] = {median:+median.toFixed(3),p95:sorted[Math.ceil(samples*.95)-1],values};
  console.log(implementation,name,median.toFixed(2),'ms median');
}
await run(async ({browser,page,fixture})=>{
  for (const baseline of [true,false]) {
    const label = baseline ? 'GridStack 14.1.2' : 'Hemogrid';
    await fixture(baseline);
    await page.evaluate(()=>{
      window.grid = GridStack.init({cellHeight:48,margin:4,animate:false,column:12,alwaysShowResizeHandle:true});
      // Leave two columns free to permit a one-cell move or resize.
      window.data = count => Array.from({length:count},(_,i)=>({
        id:'id'+i,x:i%10,y:Math.floor(i/10),w:1,h:1,content:'Widget '+i
      }));
      window.rectangles = () => grid.engine.nodes.map(({x,y,w,h})=>({x,y,w,h}));
    });
    for (const size of [100,500]) {
      const measurements = await page.evaluate(({size,repeats})=>{
        const times = {};
        const measure = (key,fn,count=1) => {
          const start = performance.now();
          for (let j=0;j<count;j++) fn();
          // Include synchronous layout for both implementations.
          void grid.el.lastElementChild?.getBoundingClientRect();
          void grid.el.offsetHeight;
          (times[key] ??= []).push((performance.now()-start)/count);
        };
        const verify = () => {
          const used = new Set();
          if (grid.engine.nodes.length !== size) throw Error('Widget count');
          for (const n of grid.engine.nodes) {
            if (n.x<0 || n.y<0 || n.w<1 || n.h<1 || n.x+n.w>grid.getColumn()) throw Error('Out of bounds');
            for(let x=n.x;x<n.x+n.w;x++) for(let y=n.y;y<n.y+n.h;y++){
              const cell = y*grid.getColumn()+x;
              if (used.has(cell)) throw Error('Collision');
              used.add(cell);
            }
          }
        };
        for(let i=0;i<repeats;i++){
          const items = data(size);
          measure('Load',()=>grid.load(items));
          verify();
          const el = grid.el.querySelector('[gs-id="id9"]');
          measure('Update',()=>grid.update(el,{x:10,w:2}));
          if (el.gridstackNode.x!==10 || el.gridstackNode.w!==2) throw Error('Update did not apply');
          verify();
          measure('Compact',()=>grid.compact());
          verify();
          measure('12 → 6 columns',()=>grid.column(6));
          verify();
          measure('6 → 12 columns',()=>grid.column(12));
          verify();
          let saved;
          measure('Save JSON',()=>{ saved = JSON.stringify(grid.save()); },20);
          if (JSON.parse(saved).length !== size) throw Error('Save count');
          measure('Remove all',()=>grid.removeAll());
          if (grid.getGridItems().length) throw Error('Items remain');
        }
        return times;
      },{size,repeats:samples+warmups});
      for (const [key,times] of Object.entries(measurements)) record(key+' · '+size,label,times);
    }
    await page.evaluate(()=>{
      // Measure from real pointerdown through the first frame callback after release.
      window.addEventListener('pointerdown',()=>{ window.t0 = performance.now(); },true);
      window.addEventListener('pointerup',()=>requestAnimationFrame(()=>{
        void grid.el.offsetHeight;
        window.duration = performance.now()-window.t0;
      }),true);
    });
    for (const resize of [false,true]) {
      const times = [];
      for(let i=0;i<samples+warmups;i++) {
        await page.evaluate(()=>{ grid.removeAll(); grid.load(data(100)); window.duration = null; });
        await drag(page,'[gs-id="id9"] '+(resize?'.ui-resizable-se':'.grid-stack-item-content'),80,0);
        await page.waitForFunction(()=>window.duration !== null);
        const {duration,nodes,x,w} = await page.evaluate(()=>{
          const {x,w} = document.querySelector('[gs-id="id9"]').gridstackNode;
          return {duration:window.duration,nodes:rectangles(),x,w};
        });
        assert.deepEqual([x,w],resize?[9,2]:[10,1],label+' gesture output');
        check(nodes,12);
        times.push(duration);
      }
      record((resize?'Resize':'Drag')+' · 100',label,times);
    }
  }
  const system = [cpus()[0].model,platform(),arch(),'Chromium '+browser.version()].join(' / ');
  await mkdir('benchmarks',{recursive:true});
  await writeFile(outputDir+'/results.json',JSON.stringify({system,samples,warmups,results},null,2)+'\n');
  const rows = Object.entries(results).map(([name,values])=>{
    const a=values.Hemogrid,b=values['GridStack 14.1.2'];
    return '| '+name+' | '+[a.median,a.p95,b.median,b.p95].map(n=>n.toFixed(2)).join(' | ')+' |';
  });
  const md = [
    '# Browser benchmarks','',system,'',
    'All values are milliseconds. Lower is faster. Each row uses '+samples+' measured runs after '+warmups+' warmups.','',
    '| Operation · widgets | Blood median | Blood p95 | GridStack 14.1.2 median | GridStack p95 |',
    '|---|---:|---:|---:|---:|',...rows,'',
    '## Method','',
    'Run `npm run build && npm run bench`. Headless Chromium uses a 1440 × 1000 viewport, a 960 px grid, 12 columns, 48 px cells, 4 px margins and animations off. The baseline uses the published GridStack browser bundle. Hemogrid uses the streaming WebAssembly module and its DOM adapter. Both load before timing.','',
    'Each browser cycle loads explicit 1 × 1 widgets in ten columns, moves and widens one widget, compacts, changes column count twice, serializes the layout and removes all widgets. Timings include DOM changes and a forced layout read. Save JSON averages 20 serializations per sample for timer resolution. Validation runs outside timed sections.','',
    'Drag and resize use separate 100-widget grids. Playwright moves a real mouse by 80 px in eight steps. Duration starts at pointerdown and ends at the first animation frame callback after release, including input pacing and layout. The runner checks final geometry and rejects overlaps. These gesture timings include browser and automation scheduling. They do not measure solver time in isolation.','',
    'The baseline runs first. These are local observations from one browser and machine. Short operations are subject to timer resolution and p95 is sensitive to scheduling. Raw samples are in [results.json](results.json).',''
  ].join('\n');
  await writeFile(outputDir+'/README.md',md);
});
