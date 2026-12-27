import {fmt,windowed} from './boards.js';
import {motion} from './motion.js';
import {measurements} from './measurements.js';

const $=s=>document.querySelector(s);
const load=windowed($('#scroll'),$('#jump'),({mounted,row,rows,elapsed})=>{
  $('#mounted').textContent=mounted+' mounted';
  $('#row').textContent='Row '+row+' of '+rows;
  $('#action').textContent='Load + layout  '+elapsed+' ms';
});
const metrics=document.querySelectorAll('.metrics strong');
let frame,frames;
const surface=$('#scroll .grid-stack');
function resetMeter(){
  cancelAnimationFrame(frame);
  frames=[];
  for(const metric of metrics)metric.textContent='—';
}
for(const kind of ['drag','resize']){
  surface.addEventListener(kind+'start',()=>{
    resetMeter();
    const tick=()=>{frames.push(performance.now());frame=requestAnimationFrame(tick);};
    frame=requestAnimationFrame(tick);
  });
  surface.addEventListener(kind+'stop',()=>{
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>{
      if(!frames.length)return;
      frames.push(performance.now());
      const gaps=frames.slice(1).map((v,i)=>v-frames[i]).sort((a,b)=>a-b);
      metrics[2].textContent=fmt(frames.length);
      if(gaps.length<3){
        $('#gesture-hint').textContent='Drag a little longer to measure frame pacing.';
        return;
      }
      metrics[0].textContent=(1000*gaps.length/(frames.at(-1)-frames[0])).toFixed(1);
      metrics[1].textContent=gaps[Math.ceil(.95*gaps.length)-1].toFixed(1);
      $('#gesture-hint').textContent='Local '+kind+' · Animation frame callbacks during input through the first frame after release.';
    });
  });
}
function reload(){
  resetMeter();
  $('#gesture-hint').textContent='Drag a widget or resize it by the corner to measure frame pacing in this browser.';
  load(+$('#amount').value,$('#shape').selectedIndex===1);}
$('#load-grid').onsubmit=e=>{e.preventDefault();reload();};
$('#amount').onchange=$('#shape').onchange=reload;
reload();

const notes = {
  matrix:'Browser operations include the DOM and synchronous layout reads. Serialization and area queries run without layout reads. Each result uses 45 samples after two warmups. The ratio divides the GridStack time by the Hemogrid time. A dash indicates an unmeasured case.',
  scenarios:'Mixed RTL layouts, max-row rejection, serialization, collision chains and sparse grids. Results use 24 samples per engine. The ratio divides the GridStack time by the Hemogrid time.',
  solver:'Isolated Blood WebAssembly transactions include input copying. Times exclude DOM and rendering. The comparison uses the saved Hemogrid build before optimization. Each entry uses 20 measured samples. A dash indicates an unmeasured case.',
  interactions:'Playwright moves the mouse by 80 pixels in eight steps. Duration includes input pacing and ends at the first animation frame callback after release. Each result uses ten gestures. The windowed variant mounts only nearby rows. At 10,000 widgets the ratio compares fully mounted Hemogrid with windowed Hemogrid.'
};
let set='matrix';
const ms = n=>n==null?'—':n<.1?(n*1000).toFixed(2)+' µs':n.toFixed(2)+' ms';
function render(){
  const size=+$('#size').value, stat=$('#metric').value;
  const rows=measurements[set].filter(row=>row.size===size);
  const solver=set==='solver';
  const columns = ['current','initial','baseline'].filter(key=>rows.some(row=>row[key]));
  if(set==='interactions' && rows.some(r=>r.windowed)) columns.unshift('windowed');
  const label={current:'Hemogrid',initial:'Previous build',baseline:'GridStack 14.1.2',windowed:'Windowed'};
  const windowed = set==='interactions' && size>=10000;
  const ref = windowed?'current':solver?'initial':'baseline';
  $('#results thead').innerHTML='<tr><th>Operation</th>'+columns.map(c=>'<th>'+label[c]+'</th>').join('')+'<th>Ratio</th></tr>';
  $('#results tbody').innerHTML=rows.map(r=>{
    const ratio=r[ref]?.[stat]/r[windowed?'windowed':'current']?.[stat];
    const cells=columns.map(key=>'<td>'+ms(r[key]?.[stat])+'</td>').join('');
    return '<tr><td>'+r.operation+'</td>'+cells+'<td class="'+(ratio>1?'fast':ratio<1?'slow':'')+'">'+
      (Number.isFinite(ratio)?fmt(+ratio.toFixed(2))+'×':'—')+'</td></tr>';
  }).join('');
  $('#method').textContent=notes[set];
  $('#system').textContent=measurements.system.cpu+'  /  '+(solver?'Node '+measurements.node:'Chromium '+measurements.system.chromium);
}
function choose(next){
  set=next;
  document.querySelectorAll('[data-set]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.set===set)));
  const sizes=[...new Set(measurements[set].map(r=>r.size))];
  // ui.js snapshots the options on mount. Replace the entire field on a suite change.
  $('#size-field').innerHTML='<label class="a-field"><span class="a-select-label">Benchmark size</span><span class="a-select"><select name="size" id="size"></select></span></label>';
  $('#size').innerHTML=sizes.map(n=>'<option value="'+n+'">'+fmt(n)+' widgets</option>').join('');
  $('#size').value=set==='matrix'?500:set==='scenarios'?200:set==='solver'?1000:10000;
  $('#size').onchange=render;
  window.mountSelects();
  render();
}
document.querySelectorAll('#results .a-segments button').forEach((button,i)=>{
  button.dataset.set=['matrix','scenarios','solver','interactions'][i];
  button.onclick=()=>choose(button.dataset.set);
});
$('#metric').onchange=render;
choose(set);

function showMotion(index){
  const result=motion[index];
  const mib=bytes=>(bytes/1048576).toFixed(1)+' MiB';
  const {usedSize,embedderHeapUsedSize,wasmBytes,nodes}=result.loaded;
  $('#sample').textContent=fmt(result.size)+' widgets · '+(index===4?'Previous build':'Current build')+' · '+measurements.system.cpu;
  $('#traces').innerHTML=result.rows.map(row=>'<tr><td>'+row.action+'</td><td>'+row.fps.toFixed(1)+'</td>'+
    [row.p95,row.max,row.handler95].map(v=>'<td>'+v.toFixed(2)+' ms</td>').join('')+'</tr>').join('');
  $('#memory').textContent='After load · '+mib(usedSize)+' JS heap · '+mib(embedderHeapUsedSize)+' embedder heap · '+
    mib(wasmBytes)+' Wasm memory · '+fmt(nodes)+' DOM nodes across the page.';
}
const [workloads,counts]=document.querySelectorAll('#motion .a-segments');
const samples=[[0,1,2,3,4],[6,null,null,5,null],[8,7,null,null,null]];
function workload(i){
  counts.querySelectorAll('button').forEach((button,j)=>{
    const index=samples[i][j];
    button.disabled=index==null;
    button.setAttribute('aria-pressed',String(j===0));
    button.onclick=()=>showMotion(index);
  });
  showMotion(samples[i][0]);
}
workloads.querySelectorAll('button').forEach((button,i)=>button.onclick=()=>workload(i));
workload(0);
