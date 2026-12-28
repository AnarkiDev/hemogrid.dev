// Alternate the previous design and production to separate styling cost from
// machine and browser changes between releases.
import {run,outputDir,live} from './browser.mjs';
import {writeFileSync,readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {cpus} from 'node:os';
import assert from 'node:assert/strict';

assert.ok(live,'Run with npm run compare-design');
const previous='69fe3d3ac5726d6813a108c7e9d447879b49dcdf';
const {revision}=JSON.parse(readFileSync(outputDir+'/build.json'));
const types={html:'text/html',css:'text/css',js:'text/javascript',wasm:'application/wasm',woff2:'font/woff2',svg:'image/svg+xml',ico:'image/x-icon',png:'image/png',json:'application/json'};
const cache=new Map();
const rounds=4,steps=36;
const cases=[
  {name:'Home',path:'/',selector:'#play [gs-id="1"]',dx:2,dy:2,resize:-1},
  {name:'Editor',path:'/editor.html',selector:'.grid-stack-item[gs-x="0"][gs-y="0"]',dx:4,dy:3,resize:-1},
  {name:'Uniform 5M',path:'/performance.html',selector:'#scroll [gs-id="1"]',dx:4,dy:4,resize:3},
  {name:'Mixed 5M',path:'/performance.html',selector:'#scroll [gs-id="2500001"]',dx:6,dy:4,resize:3,mixed:true}
];
const sorted=values=>values.slice().sort((a,b)=>a-b);
const p95=values=>sorted(values)[Math.ceil(.95*values.length)-1];
const median=values=>(sorted(values)[Math.floor(values.length/2)]+sorted(values)[Math.floor((values.length-1)/2)])/2;
const rows=[];
await run(async({page,browser,url})=>{
  const reference=async route=>{
    const file=new URL(route.request().url()).pathname.slice(1)||'index.html';
    if(!/^[\w.-]+$/.test(file))throw Error(file);
    if(!cache.has(file))cache.set(file,execFileSync('git',['show',previous+':web/'+file]));
    await route.fulfill({body:cache.get(file),contentType:types[file.split('.').at(-1)]});
  };
  const filter=url+'/**';
  for(const screen of cases)for(const action of ['drag','reorder','resize']){
    const trials={previous:[],current:[]};
    for(let i=0;i<rounds;i++){
      for(const version of i%2?['current','previous']:['previous','current']){
        if(version==='previous')await page.route(filter,reference);
        await page.goto(url+screen.path);
        await page.waitForSelector('.grid-stack .a-card');
        await page.evaluate(()=>document.fonts.ready);
        assert.equal(await page.locator('html').getAttribute('data-anarki-ui'),version==='previous'?'0.5.0-draft-f9eae53ab3912321':'0.7.1');
        const load=screen.path!=='/performance.html'?null:await page.locator('#amount').evaluate(async(el,mixed)=>{
          el.value='5000000';
          document.querySelector('#shape').selectedIndex=Number(mixed);
          const start=performance.now();
          el.dispatchEvent(new Event('change'));
          const ms=performance.now()-start;
          const grid=document.querySelector('#scroll .grid-stack').gridstack;
          if(grid.engine.nodes.length!==5000000)throw Error('Incorrect size');
          if(mixed){
            await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
            grid.viewport.host.scrollTop=grid.viewport.scrollForRow(250000);
          }
          return ms;
        },!!screen.mixed);
        await page.waitForSelector(screen.selector+' .a-card');
        const hit=await page.locator(screen.selector).evaluate(async(el,{screen,action})=>{
          const n=el.gridstackNode,grid=n.grid;
          (grid.viewport?.host??el).scrollIntoView({block:'center',behavior:'instant'});
          await Promise.allSettled(grid.el.getAnimations({subtree:true}).map(a=>a.finished));
          await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
          const resize=action==='resize',box=el.getBoundingClientRect();
          const rect=el.querySelector(resize?'.ui-resizable-se':'.a-card').getBoundingClientRect();
          const dx=resize?screen.resize:screen.dx,dy=action==='reorder'?screen.dy:0;
          if(!el.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)))throw Error('Target obscured');
          const frames=[],handlers=[],errors=[];
          let start,move,release,commit,delta=0;
          const geometry=()=>[n.x,n.y,n.w,n.h],initial=geometry();
          const tick=()=>{
            const now=performance.now();
            const r=el.getBoundingClientRect();
            const x=resize?r.width-box.width:r.x-box.x;
            frames.push(now-start);
            if(!release){
              if(el.classList.contains('grid-moving'))errors.push(Math.abs(x-delta));
              requestAnimationFrame(tick);
            }else window.trace={frames,handlers,errors,commit,initial,final:geometry()};
          };
          window.addEventListener('pointerdown',e=>{
            start=performance.now();
            window.addEventListener('pointermove',ev=>{
              move=performance.now();
              delta=ev.clientX-e.clientX;
            },true);
            window.addEventListener('pointermove',()=>handlers.push(performance.now()-move));
            window.addEventListener('pointerup',()=>release=performance.now(),true);
            window.addEventListener('pointerup',()=>commit=performance.now()-release);
            requestAnimationFrame(tick);
          },{once:true});
          return {x:rect.x+rect.width/2,y:rect.y+rect.height/2,dx:dx*grid.cellWidth(),dy:dy*grid.getCellHeight()};
        },{screen,action});
        await page.mouse.move(hit.x,hit.y);
        await page.mouse.down();
        await page.mouse.move(hit.x+hit.dx,hit.y+hit.dy,{steps});
        await page.mouse.up();
        const trace=await (await page.waitForFunction(()=>window.trace)).jsonValue();
        assert.equal(trace.handlers.length,steps);
        assert.ok(trace.errors.length>0 && Number.isFinite(trace.commit));
        assert.notDeepEqual(trace.final,trace.initial,screen.name+' '+action);
        trials[version].push({...trace,load});
        if(screen.path==='/editor.html')await page.evaluate(()=>localStorage.removeItem('hemogrid-v1'));
        if(version==='previous')await page.unroute(filter,reference);
      }
      assert.deepEqual(trials.previous[i].final,trials.current[i].final);
    }
    for(const [version,samples] of Object.entries(trials)){
      const gaps=samples.flatMap(t=>t.frames.slice(1).map((v,i)=>v-t.frames[i]));
      const handlers=samples.flatMap(t=>t.handlers);
      const stats={screen:screen.name,action,version,intervals:gaps.length,
        fps:gaps.length*1000/gaps.reduce((a,b)=>a+b),p95:p95(gaps),max:Math.max(...gaps),
        over25:gaps.filter(t=>t>25).length,handler95:p95(handlers),commit:median(samples.map(t=>t.commit)),
        maxError:Math.max(...samples.flatMap(t=>t.errors))};
      console.log(screen.name,action,version,'fps',stats.fps.toFixed(2),'p95',stats.p95.toFixed(2),'pointer error',stats.maxError.toFixed(3));
      rows.push({...stats,samples});
    }
  }
  writeFileSync(outputDir+'/design-motion.json',JSON.stringify({previous,revision,url,rounds,steps,chromium:browser.version(),cpu:cpus()[0].model,rows},null,2)+'\n');
});
