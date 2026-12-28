export const widgets = {
  revenue:['Total revenue','wallet',4,3],
  users:['Active users','users',4,3],
  orders:['Total orders','bag',4,3],
  trend:['Revenue overview','line',8,7],
  sources:['Traffic sources','pie',4,7],
  recent:['Recent orders','table',8,6],
  activity:['Weekly activity','bars',4,6],
  note:['Notes','note',4,4]
};
const metrics = {
  revenue:['$48,295','12.8%','var(--color-signal)',[13,14,20,16,19,29,25,26,34,32,28,31,43,39,41,48]],
  users:['24,892','8.2%','var(--color-signal)',[10,13,19,21,17,27,29,21,23,31,29,39,33,34,45,43]],
  orders:['1,482','3.1%','var(--color-signal)',[34,41,37,35,43,32,35,27,23,30,27,29,16,21,15,17]]
};
let sequence = 0;
// Monotone cubic segments keep the curve within each pair of data points.
function path(series,w,h,max) {
  const step = w/(series.length-1);
  const y = series.map(v => h-h*v/max);
  const slope = y.map((v,i) => {
    const a = v-y[i-1], b = y[i+1]-v;
    return a*b>0 ? 2*a*b/(a+b) : 0;
  });
  return y.slice(1).reduce((d,v,i) => d+' C'+[(i+.38)*step,y[i]+slope[i]/3,(i+.62)*step,v-slope[i+1]/3,(i+1)*step,v].join(' '),'M0 '+y[0]);
}
function graph(series, color, previous) {
  const id = 'gradient'+sequence++;
  const [w,h,max] = previous ? [750,220,60] : [145,56,56];
  const d = path(series,w,h,max);
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${color}" stop-opacity=".2"/><stop offset="1" stop-color="${color}" stop-opacity=".01"/></linearGradient></defs>
    <path d="${d} V${h} H0Z" fill="url(#${id})"/>
    ${previous ? `<path d="${path(previous,w,h,max)}" fill="none" stroke="var(--color-muted)" stroke-dasharray="5 6" stroke-width="1.8" vector-effect="non-scaling-stroke"/>`:''}
    <path d="${d}" fill="none" stroke-linecap="round" stroke="${color}" stroke-width="${previous?2.8:2.2}" vector-effect="non-scaling-stroke"/>
  </svg>`;
}
export function metric(type) {
  const [value,delta,color,data] = metrics[type];
  return `<div class="between"><strong>${value}</strong><small>${type==='orders'?'−':'+'}${delta} vs last month</small></div>${graph(data,color)}`;
}
function trend(body) {
  const current = [12,16,15,22,19,21,27,32,24,21,25,24,30,35,36,32,29,33,41,45,39,36,38,34,38,43,49,46,48,54];
  const prior = [6,9,10,14,12,16,13,18,16,12,15,19,17,22,25,19,18,23,26,24,28,25,21,24,28,32,28,30,35,33];
  body.insertAdjacentHTML('beforeend',`<div class="between"><div class="a-segments" role="group" aria-label="Revenue period">
    <button aria-pressed="true">30 days</button><button aria-pressed="false">7 days</button></div><output></output></div>
    <div class="timeline"><div></div><label class="a-field"><input type="range" min="0" aria-label="Inspect revenue by day"></label></div>
    <div class="between dates"><span>Current</span><span>Dashed · Previous</span></div>`);
  const slider=body.querySelector('input'), output=body.querySelector('output');
  function select(count){
    body.querySelector('.timeline div').innerHTML=graph(current.slice(-count),'var(--color-signal)',prior.slice(-count));
    slider.min=31-count;
    slider.max=slider.value=30;
    slider.oninput=()=>{
      const i=slider.value-1;
      output.textContent=`Jun ${i+1} · $${current[i]}k vs $${prior[i]}k`;
      slider.setAttribute('aria-valuetext',output.textContent);
    };
    slider.oninput();
  }
  body.querySelector('.a-segments').addEventListener('selection',e=>select(parseInt(e.detail)));
  slider.onpointermove=e=>{
    const rect=slider.getBoundingClientRect();
    slider.value=+slider.min+(30-slider.min)*(e.clientX-rect.left)/rect.width;
    slider.oninput();
  };
  select(30);
}
function sources() {
  const data = [['Direct',42],['Organic',28],['Social',18],['Referral',12]];
  return '<strong>32,480 visitors</strong><div class="tracks stack">'+data.map(([label,value]) =>
    `<label>${label}<b>${value}%</b><progress value="${value}" max="100"></progress></label>`).join('')+'</div>';
}
function recent() {
  const rows = [['Olivia Martin','Pro plan','Paid','$120.00'],['Jackson Lee','Starter plan','Pending','$49.00'],['Sophia Brown','Team plan','Paid','$249.00'],['Noah Davis','Pro plan','Paid','$120.00']];
  return `<div class="table-scroll"><table class="matrix"><thead><tr><th>Customer</th><th>Product</th><th>Status</th><th>Amount</th></tr></thead><tbody>${rows.map(row =>
    '<tr>'+row.map(value=>'<td>'+value+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`;
}
function activity() {
  const values=[54,71,48,88,68,100,78];
  return '<div class="meter" aria-hidden="true">'+values.map(v=>`<i class="on" style="height:${v}%"></i>`).join('')+'</div><div class="between">'+values.map((v,i)=>`<small>${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i]}<br>${v}</small>`).join('')+'</div><p>Sessions per day</p>';
}
export function render(body,node) {
  const type=node.content, [title]=widgets[type];
  body.className='grid-stack-item-content a-card '+(metrics[type]?'summary':type);
  body.tabIndex=0;
  body.setAttribute('role','group');
  body.innerHTML=`<div class="between"><h3>${title}</h3><button class="a-button ghost more" aria-haspopup="dialog" aria-label="${title} options">···</button></div>`;
  if(type==='trend')trend(body);
  else body.insertAdjacentHTML('beforeend',metrics[type]?metric(type):type==='sources'?sources():type==='recent'?recent():type==='activity'?activity():'<label class="a-field">Note text<textarea name="note" placeholder="Write a note…"></textarea></label>');
  if(type==='note')body.querySelector('textarea').value=node.note??'';
}
