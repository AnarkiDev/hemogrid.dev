import {run} from './browser.mjs';
import assert from 'node:assert/strict';

await run(async({page,fixture})=>{
  await fixture(false);
  const stats=await page.evaluate(async()=>{
    const {GridStackEngine}=await import('./engine.js');
    const host=document.createElement('main');
    host.style.cssText='height:420px;overflow:auto';
    document.body.append(host);
    host.append(document.querySelector('#grid'));
    const grid=GridStack.init({virtual:true,cellHeight:48,column:12,animate:false});
    const ref=new GridStackEngine({column:12});
    let seed=12345678;
    function random(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n;}
    let checks=0,fallback=0;
    const rect=({x,y,w,h})=>({x,y,w,h});
    for(let k=0;k<80;k++){
      let x=0,y=0;
      const nodes=Array.from({length:1200},(_,i)=>{
        const w=k%2 && i%5===0?2:1;
        if(x+w>12){x=0;y++;}
        const n={x,y,w,h:1,id:String(i)};
        x+=w;
        return n;
      });
      grid.removeAll().load(nodes);
      if(grid.save().length!==nodes.length || grid.engine.save().length!==nodes.length ||
         Object.hasOwn(grid.engine.nodes.at(-1),'el'))throw Error('Eager DOM');
      const lanes=grid.viewport.lanes;
      if(!lanes)throw Error('No packed index');
      for(let trial=0;trial<30;trial++){
        const items=grid.engine.nodes;
        const index=random(k%3===0?items.length:100);
        const n=items[index], target=rect(n);
        const resize=random(7)<4;
        if(resize){
          target.w=1+random(Math.min(5,12-n.x));target.h=1+random(4);
        }else{
          target.x=random(13-n.w);target.y=Math.max(0,n.y+random(9)-4);
        }
        const full=items.map(rect);
        Object.assign(full[index],target);
        if(!ref.apply(full,{active:index,origin:resize?null:n}))throw Error('Reference solve');
        const other=!resize&&lanes.exact(target);
        if(other){
          lanes.swap(n,other);
          Object.assign(other,rect(n));
          Object.assign(n,target);
        }else{
          const plan=lanes.propose(n,target);
          if(!plan){fallback++;continue;}
          for(const [item,r] of plan.changes)Object.assign(item,rect(r));
          lanes.commit(plan,[]);
        }
        if(grid.getRow()!==ref.rows)throw Error('Height '+[k,trial,grid.getRow(),ref.rows]);
        for(let i=0;i<items.length;i++){
          const a=items[i],b=full[i];
          if(a.x!==b.x||a.y!==b.y||a.w!==b.w||a.h!==b.h||lanes.exact(a)!==a)
            throw Error(JSON.stringify({k,trial,index,i,resize,target,a:rect(a),b}));
        }
        checks++;
      }
    }
    return {checks,fallback};
  });
  assert.ok(stats.checks>1500);
  console.log(stats,'packed transactions compared against the full Blood solver');
});
