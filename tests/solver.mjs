import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import {cpus} from 'node:os';

function solver(path) {
  const wasm = new WebAssembly.Instance(new WebAssembly.Module(readFileSync(path))).exports;
  wasm.__wasm_call_ctors?.();
  const ptr = wasm.blood_alloc(4000000,16);
  return (data,mode=0,columns=12,previous=0,active=-1,maxRow=0) => {
    const view = () => new Int32Array(wasm.memory.buffer,ptr,data.length);
    view().set(data);
    const rows = wasm.grid_layout(ptr,data.length,columns,maxRow,mode,active,previous,3,0,0,0,0);
    return {rows,output:view(),bytes:wasm.memory.buffer.byteLength};
  };
}

const old = '.reference/initial/hemogrid.wasm';
const previous = existsSync(old) ? solver(old) : null;
const current = solver(process.env.SOLVER_WASM || 'web/hemogrid.wasm');
let seed = 41;
function random(n) {
  seed = (Math.imul(seed,1664525)+1013904223)>>>0;
  return Math.floor(seed*n/4294967296);
}
function input(size,kind) {
  const data = new Int32Array(size*10);
  for (let i=0;i<size;i++) {
    let x = i%12, y = Math.floor(i/12), w = 1,h = 1, locked = false, auto = false;
    if (kind==='mixed' || kind==='random') {
      w = random(5)+1; h = random(4)+1;
      x = random(12); y = random(size);
      auto = random(5)===0; locked = random(17)===0;
    }
    if (kind==='sparse') y *= 100;
    if (kind==='pile') x = y = 0;
    if (kind==='auto' || kind==='mosaic') {
      x = y = 0; auto = true;
      if (kind==='mosaic') { w = 1+random(4); h = 1+random(3); }
    }
    if (kind==='chain') { x = 0; y = i; if(i===0) h=2; }
    if (kind==='locked') locked = i%9===0;
    if (kind==='random') {
      data.set([x,y,w,h,random(3),random(3),random(6),random(5),+locked,+auto],10*i);
    } else data.set([x,y,w,h,0,0,0,0,+locked,+auto],10*i);
  }
  return data;
}
function verify(result, count, columns) {
  const {rows,output} = result;
  assert.ok(rows>0);
  const used = new Set();
  for(let i=0;i<count*10;i+=10) {
    const x=output[i],y=output[i+1],w=output[i+2],h=output[i+3];
    assert.ok(x>=0 && y>=0 && w>0 && h>0 && x+w<=columns && y+h<=rows);
    for(let row=y;row<y+h;row++) for(let col=x;col<x+w;col++){
      const index=row*columns+col;
      assert.ok(!used.has(index),'overlap at '+index);
      used.add(index);
    }
  }
}

if (process.argv.includes('--diff')) {
  assert.ok(previous,'Preserve the previous module at '+old);
  for(let trial=0;trial<5000;trial++){
    const data = input(random(80)+1,'random');
    const args = [data,random(4),random(28)+1,random(3)?0:12,random(data.length/10+1)-1,random(3)?0:random(70)+1];
    const a=previous(...args),b=current(...args);
    assert.equal(b.rows,a.rows,'row mismatch trial '+trial);
    assert.deepEqual(b.output,a.output,'geometry mismatch trial '+trial);
  }
  console.log('5,000 deterministic transactions matched the previous Wasm output byte-for-byte');
  process.exit();
}

const quick = process.argv.includes('--quick');
const results=[];
for (const n of quick?[100,500,1000]:[10,100,500,1000,2500,5000,10000,25000,50000,100000]) {
  const row = {n};
  for (const kind of ['dense','sparse','locked','auto','mosaic','mixed','compact','list','chain','pile','collapse']) {
    if (n>10000 && ['mixed','mosaic'].includes(kind)) continue;
    const data = input(n,kind);
    const args = [data,kind==='compact'?2:kind==='list'?3:0,kind==='collapse'?1:12,kind==='collapse'?12:0];
    const result={kind,n};
    for(const [name,fn] of [['initial',previous],['current',current]]) {
      if (!fn || name==='initial' && (n>1000 || (['pile','collapse'].includes(kind) && n>500))) continue;
      const out = fn(...args);
      verify(out,n,args[2]);
      if (name==='initial') result.reference=out.output.slice();
      else if(result.reference) assert.deepEqual(out.output,result.reference);
      const start = performance.now();
      fn(...args);
      const loops = Math.min(500,Math.max(1,Math.floor((quick?.4:1)/Math.max(.001,performance.now()-start))));
      const values=[];
      for(let r=0;r<(quick?4:23);r++) {
        const begin = performance.now();
        for(let i=0;i<loops;i++) fn(...args);
        if(r>= (quick?1:3)) values.push((performance.now()-begin)/loops);
      }
      const sorted = values.slice().sort((a,b)=>a-b);
      const mid = Math.floor(sorted.length/2);
      result[name]={median:(sorted[mid]+sorted[Math.floor((sorted.length-1)/2)])/2,p95:sorted[Math.ceil(.95*sorted.length)-1],loops,values,bytes:out.bytes};
      row[kind]=+result[name].median.toFixed(3);
    }
    delete result.reference;
    results.push(result);
  }
  console.log(row);
}
if (!quick) writeFileSync((process.env.BENCH_DIR??(process.env.HEMOGRID_LIVE==='1'?'benchmarks/live':'benchmarks'))+'/solver.json',JSON.stringify({cpu:cpus()[0].model,node:process.version,results},null,2)+'\n');
