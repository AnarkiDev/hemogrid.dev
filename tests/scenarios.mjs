import {outputDir,run} from './browser.mjs';
import {writeFileSync} from 'node:fs';
import {cpus} from 'node:os';

function scenarios({size,repeats}) {
  const values = {};
  const root = document.querySelector('#grid');
  const mount = options => GridStack.init({column:12,cellHeight:48,margin:4,animate:false,...options},root);
  const check = (condition,key) => {if(!condition) throw Error(key+' failed with '+size+' widgets');};
  function measure(label,action){
    void root.offsetHeight;
    const t = performance.now();
    const result = action();
    void root.offsetHeight;
    (values[label]??=[]).push(performance.now()-t);
    return result;
  }
  function finish(grid) {
    grid.removeAll();
    grid.destroy(false);
    root.replaceChildren();
    root.removeAttribute('style');
    root.removeAttribute('dir');
    root.className='grid-stack';
  }
  for(let trial=0;trial<repeats;trial++) {
    // All rows full, alternating heights and unequal width partitions.
    const items=[];
    let y=0;
    for(let row=0;row<size/4;row++){
      const h=1+row%3;
      let x=0;
      for(const w of (row%2?[2,3,4,3]:[5,2,1,4])) {
        items.push({id:String(items.length+1),x,y,w,h,content:'Card '+items.length,locked:items.length%17===0});
        x+=w;
      }
      y+=h;
    }
    const grid=mount({rtl:true,maxRow:y});
    measure('RTL mixed load',()=>grid.load(items));
    check(grid.engine.nodes.length===size && grid.getRow()===y,'Mixed grid height');
    const first=root.querySelector('[gs-id="1"]');
    check(Math.abs(first.getBoundingClientRect().right-root.getBoundingClientRect().right)<1,'RTL alignment');
    const fits=measure('Reject over capacity',()=>grid.willItFit({w:1,h:1,autoPosition:true}));
    check(!fits && grid.getRow()===y,'Max rows');
    const serialized=JSON.stringify(grid.save());
    measure('Reload serialized state',()=>grid.load(JSON.parse(serialized)));
    check(grid.engine.nodes.length===size && grid.getRow()===y,'Restored geometry');
    finish(grid);

    const chain=mount({});
    chain.load(Array.from({length:size},(_,i)=>({id:String(i),x:0,y:i,w:12,h:1})));
    const head=root.querySelector('[gs-id="0"]');
    measure('Resize through stack',()=>chain.update(head,{h:2}));
    check(chain.getRow()===size+1 && head.gridstackNode.h===2,'Push');
    const tail=root.querySelector('[gs-id="'+(size-1)+'"]');
    check(tail.gridstackNode.y===size,'Pushed tail');
    measure('Remove stack head',()=>chain.removeWidget(head));
    check(chain.getRow()===size-1 && tail.gridstackNode.y===size-2,'Pack after removal');
    finish(chain);

    const floating=mount({mode:'float'});
    const spaced=Array.from({length:size},(_,i)=>({id:String(i),x:i%12,y:Math.floor(i/12)*4,w:1,h:1}));
    measure('Sparse float load',()=>floating.load(spaced));
    check(floating.getRow()===Math.floor((size-1)/12)*4+1,'Sparse height');
    measure('Enable gravity',()=>floating.mode('top'));
    check(floating.getRow()===Math.ceil(size/12),'Gravity');
    finish(floating);
  }
  return values;
}
await run(async ({page,browser,fixture})=>{
  const results=[];
  for(const size of [20,100,200]) {
    const rows = {};
    for(let round=0;round<4;round++){
      for(const baseline of [round%2===0,round%2!==0]) {
        const name = baseline?'baseline':'current';
        await fixture(baseline);
        const timing = await page.evaluate(scenarios,{size,repeats:8});
        for (const [label,values] of Object.entries(timing)){
          const row = rows[label]??={operation:label,size,baseline:[],current:[]};
          row[name].push(...values.slice(2));
        }
      }
    }
    for (const row of Object.values(rows)) {
      for (const key of ['current','baseline']) {
        const values=row[key], sorted=values.slice().sort((a,b)=>a-b);
        row[key]={values,median:(sorted[11]+sorted[12])/2,p95:sorted[22]};
      }
      console.log(size,row.operation,row.current.median.toFixed(3),row.baseline.median.toFixed(3));
      results.push(row);
    }
  }
  writeFileSync(outputDir+'/scenarios.json',JSON.stringify({cpu:cpus()[0].model,chromium:browser.version(),results},null,2)+'\n');
});
