import {fmt,playground,windowed} from './boards.js';
import {measurements} from './measurements.js';
import {benchmarkMotion} from './benchmark-motion.js';

const $ = id=>document.getElementById(id);
// Anarki Hemograph product template, with grid workloads and models.
function fit() {
  const h = document.querySelector("h1");
  if (!h?.offsetWidth) return;
  h.style.transform =
    "scaleX(" +
    (h.parentNode.clientWidth -
      2 * parseFloat(getComputedStyle(h.parentNode).paddingLeft)) /
      (h.offsetWidth * 1.014) +
    ")";
}
document.fonts.ready.then(fit);
window.addEventListener("resize", fit);
new ResizeObserver(fit).observe(document.querySelector('.hero'));
fit();
function group(id, names, select, icons = [], initial = 0) {
  const buttons = names.map((name, i) => {
    const b = document.createElement("button");
    b.textContent = name;
    if (icons[i])
      b.insertAdjacentHTML(
        "afterbegin",
        '<svg viewBox="0 0 22 22" aria-hidden="true">' + icons[i] + "</svg>",
      );
    b.onclick = () => {
      buttons.forEach((el) => el.setAttribute("aria-pressed", el === b));
      select(i);
    };
    $(id).append(b);
    return b;
  });
  buttons[initial].click();
}

const demo=playground($('plot'),$('actual'),$('capacity'));
group('types',['Mixed','Columns','Steps','Float'],demo.reset,[
  '<path d="M5 3v5m0 7v5M3 8h4v7H3zM12 1v3m0 8v5M10 4h4v8h-4zM19 6v4m0 6v5m-2-11h4v6h-4z"/>',
  '<path stroke-width="3" d="M3 20V10m6 10V3m6 17V8m5 12V5"/>',
  '<path d="M1 18h6v-7h7V5h7"/>',
  '<path d="M1 17L8 8l5 4 8-9"/>'
]);
for(const [label,action] of Object.entries({Add:demo.add,Remove:demo.remove,Compact:demo.compact,Reset:()=>demo.reset()})){
  const b=document.createElement('button');
  b.textContent=label;
  b.onclick=()=>{action(); $('ranges').children[1].disabled=$('actual').textContent==='0';};
  $('ranges').append(b);
}
$('types').addEventListener('click',()=>$('ranges').children[1].disabled=false);
const expand=$('expand');
expand.onclick=()=>{
  const large=$('charts').classList.toggle('large');
  expand.setAttribute('aria-expanded',large);
  expand.setAttribute('aria-label',large?'Collapse grid':'Expand grid');
  for(const el of document.querySelectorAll('header,.hero,#benchmarks,#engine,footer'))el.inert=large;
  expand.focus({preventScroll:true});
  if(!large)expand.scrollIntoView({block:'nearest',behavior:'instant'});
};
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape' || document.querySelector('.grid-moving'))return;
  if($('performance').open){
    $('performance').open=false;
    $('performance').querySelector('summary').focus();
  }else if($('charts').classList.contains('large'))expand.click();
},true);
document.addEventListener('pointerdown',e=>{
  if(!$('performance').contains(e.target))$('performance').open=false;
});

const {matrix,system}=measurements;
// Keep comparison figures inside their columns when the text is zoomed.
function fitScores(){
  for(const el of $('ratios').querySelectorAll('strong')){
    el.style.transform='scaleX('+Math.min(1,el.parentElement.clientWidth/el.offsetWidth)+')';
  }
}
new ResizeObserver(fitScores).observe($('ratios'));
const sizes=[...new Set(matrix.map(r=>r.size))];
const actions=['Move','Resize','Add at position','Remove one','Reverse by ID','Compact','Load','Serialize'];
let size=1000,operation='Move';
const motion=benchmarkMotion($('scores'));
function compare(){
  motion.settle();
  const item=matrix.find(r=>r.size===size && r.operation===operation);
  const {baseline,current,initial}=item??{};
  $('configuration').textContent=`${fmt(size)} widgets · ${operation} · ${item?'Recorded in Chromium · Lower time is better':'No recorded result at this size'}`;
  $('ratios').replaceChildren();
  for(const stat of ['median','p95']){
    const ratio=baseline?.[stat]/current?.[stat];
    const digits=Number.isFinite(ratio)?ratio.toFixed(2):null;
    const label=digits?digits+'×':'—';
    const caption=(stat==='median'?'Median':'95th percentile')+' · GridStack time ÷ Hemogrid time';
    const div=document.createElement('div');
    div.className='metric';
    div.setAttribute('role','img');
    div.setAttribute('aria-label',caption+', '+(digits?label:'not measured'));
    const number=digits?`<span data-ratio="${ratio}" data-final="${digits}">${digits}</span>×`:label;
    div.innerHTML=`<strong aria-hidden="true" class="${label.length>6?'wide':''}">${number}</strong>${caption}`;
    $('ratios').append(div);
  }
  fitScores();
  $('bars').replaceChildren();
  const max=Math.max(baseline?.median||0,current?.median||0,initial?.median||0);
  for(const [name,value] of [['GridStack 14.1.2',baseline],['Previous Hemogrid',initial],['Hemogrid',current]]){
    const digits=value?.median.toFixed(3);
    const text=digits?digits+' ms':'Not measured';
    const counter=digits?`<span data-ms="${value.median}" data-final="${digits}">${digits}</span> ms`:text;
    $('bars').insertAdjacentHTML('beforeend',`<div class="row" role="img" aria-label="${name}, ${text}"><b>${name}</b><span data-fps aria-hidden="true">${counter}</span></div>
      <div aria-hidden="true" class="track ${name==='Hemogrid'?'primary':''}"><div style="width:${value&&max?100*value.median/max:0}%"></div></div>`);
  }
  motion.reveal();
}
group('load',sizes.map(fmt),i=>{size=sizes[i];compare();},[],sizes.indexOf(size));
group('action',['Move','Resize','Add','Remove','Reorder','Compact','Load','Serialize'],i=>{operation=actions[i];compare();});
$('method').textContent=`Recorded on an ${system.cpu} in Chromium ${system.chromium}. Each case uses ${system.samples} samples after two warmups. Browser API tests include synchronous layout reads except for serialization. Bars show median time. Ratios above 1× favor Hemogrid. GridStack comparisons stop at 2,500 widgets. A dash means no paired measurement.`;
$('download').href=URL.createObjectURL(new Blob([JSON.stringify(measurements,null,2)],{type:'application/json'}));

const load=windowed($('stage'),$('reset'),({mounted,row,rows,elapsed})=>{
  $('live').textContent=`${mounted} mounted · Row ${row} of ${rows} · Local load + layout ${elapsed} ms`;
});
const counts=[1000,10000,50000,100000,1000000,5000000];
group('markets',counts.map(n=>n>=1000000?n/1000000+'M':fmt(n)),i=>load(counts[i]));
