import {run} from './browser.mjs';
import assert from 'node:assert/strict';

await run(async ({page,fixture})=>{
  await fixture(false);
  const counts = await page.evaluate(async ()=>{
    const {GridStackEngine} = await import('./engine.js');
    let seed = 0xabcdef;
    const random = n => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0) % n);
    const counts = {attempts:0, local:0};
    for (const mode of ['top','float']) {
      const grid = new GridStackEngine({mode,column:12,maxRow:100});
      const full = new GridStackEngine({mode,column:12,maxRow:100});
      const patch = grid.patch.bind(grid);
      grid.patch = (...args) => {
        counts.attempts++;
        const ok = patch(...args);
        counts.local += +ok;
        return ok;
      };
      for(let i=0;i<5000;i++) {
        const length = grid.nodes.length;
        const op = length<12 ? 0 : length>90 ? 1 : random(5);
        const j = random(length||1);
        const items = full.nodes.slice();
        let active = -1;
        if(op===0){
          const n = {w:random(3)+1,h:random(3)+1,locked:!random(15)};
          if (random(3)) Object.assign(n,{x:random(12),y:random(40)});
          active = length;
          items.push({...n});
          grid.addNode(n);
        } else if(op===1) {
          grid.removeNode(grid.nodes[j]);
          items.splice(j,1);
        } else {
          const opts = op===2 ? {w:random(5)+1,h:random(3)+1} : {x:random(12),y:random(45)};
          active = j;
          items[j] = {...items[j],...opts};
          grid.moveNode(grid.nodes[j],opts);
        }
        full.apply(items,{active});
        const geom = n => [n.x,n.y,n.w,n.h];
        const expected = full.nodes.map(geom), actual = grid.nodes.map(geom);
        if (grid.rows!==full.rows || JSON.stringify(expected)!==JSON.stringify(actual)) {
          throw Error(JSON.stringify({i,mode,op,j,expected,actual}));
        }
        for(let q=0;q<3;q++){
          const x=random(12), y=random(60), w=random(3)+1, h=random(3)+1;
          const empty = !expected.some(([a,b,c,d])=>a<x+w && b<y+h && x<a+c && y<b+d);
          if(grid.isAreaEmpty(x,y,w,h)!==empty) throw Error('Index mismatch at '+i);
        }
      }
    }
    return counts;
  });
  assert.ok(counts.local>500);
  console.log(counts,'10,000 incremental edits matched full solves, 30,000 queries matched linear checks');
});
