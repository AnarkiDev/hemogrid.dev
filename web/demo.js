import {GridStack} from './gridstack.js';
import {widgets,render} from './widgets.js';
import {keyboard} from './boards.js';
const $ = s => document.querySelector(s);
const names = ['Analytics dashboard','Sales dashboard','Custom dashboard'];
const presets = [
  [['revenue',0,0],['users',4,0],['orders',8,0],['trend',0,3],['sources',8,3],['recent',0,10],['activity',8,10]],
  [['orders',0,0],['revenue',4,0],['users',8,0],['activity',0,3],['recent',4,3],['sources',0,9],['trend',4,9]],
  []
];
function widget(content,x,y) {
  const [,,w,h] = widgets[content];
  return {id:crypto.randomUUID(),content,x,y,w,h,minW:w===8?4:2,minH:h===7?6:3};
}
function template(index) {
  return {index,margin:9,mode:'top',column:12,children:presets[index].map(args => widget(...args))};
}
const key = 'hemogrid-v1';
let state;
try { state = JSON.parse(localStorage.getItem(key)); } catch {}
state ??= template(0);
const undo = [], redo = [];
let syncing = false;
const grid = GridStack.init({cellHeight:64, renderCB:render, animate:true});
keyboard(grid);
window.grid = grid;
window.GridStack = GridStack;

function responsive() {
  const width = grid.el.clientWidth;
  return width < 670 ? 1 : width < 970 ? Math.min(6,state.column) : state.column;
}
function adapt() {
  syncing = true;
  grid.column(responsive());
  syncing = false;
  status();
}
function status() {
  for(const n of grid.engine.nodes){
    const body=n.el.gridstackContent;
    body.setAttribute('aria-label',widgets[n.content][0]+(n.locked?', locked':'')+', column '+(n.x+1)+', row '+(n.y+1));
    body.querySelector('.more').textContent=n.locked?'Locked ···':'···';
  }
  $('#undo').disabled = !undo.length;
  $('#redo').disabled = !redo.length;
  $('#presets span').textContent = names[state.index];
  $('#count').textContent = grid.engine.nodes.length+' widgets  /  '+grid.getColumn()+(grid.getColumn()===1?' column':' columns');
  $('#empty').hidden = grid.engine.nodes.length > 0;
  try {
    localStorage.setItem(key,JSON.stringify(state));
    $('#status').textContent = 'Saved locally';
  } catch { $('#status').textContent = 'Session only'; }
}
function restore(next) {
  syncing = true;
  state = structuredClone(next);
  grid.column(state.column).updateOptions({mode:state.mode,margin:state.margin});
  grid.load(state.children.map(n=>({locked:false,note:undefined,...n})));
  for (const n of grid.engine.nodes) {
    if (n.content === 'note') n.el.querySelector('textarea').value = n.note ?? '';
  }
  state.children = grid.save(true,false,undefined,state.column);
  adapt();
}
function remember() {
  undo.push(structuredClone(state));
  if (undo.length > 80) undo.shift();
  redo.length = 0;
}
function record() {
  if (syncing) return;
  const children = grid.save(true,false,undefined,state.column);
  const next = {...state,margin:grid.getMargin(),mode:grid.getMode(),children};
  if (JSON.stringify(next) === JSON.stringify(state)) return;
  remember();
  state = next;
  status();
}
restore(state);
new ResizeObserver(() => { if (!grid.drag && responsive() !== grid.getColumn()) adapt(); }).observe(grid.el);
grid.on('change added removed',record);
grid.el.addEventListener('change',e => {
  if (e.target.matches('textarea')) {
    e.target.closest('.grid-stack-item').gridstackNode.note = e.target.value;
    record();
  }
});
function history(from,to) {
  if (!from.length) return;
  to.push(state);
  restore(from.pop());
}
$('#undo').onclick = () => history(undo,redo);
$('#redo').onclick = () => history(redo,undo);

const dialog = $('#editor'), panel = $('#panel');
function popup(button, entries) {
  modal(button.getAttribute('aria-label')||'Choose dashboard','<div class="stack" id="menu"></div>');
  for (const [symbol,label,action] of entries) {
    const item = document.createElement('button');
    item.textContent = label;
    item.className = 'a-button '+(symbol === 'trash'?'primary danger':'secondary');
    item.onclick = () => { dialog.close(); action(); };
    $('#menu').append(item);
  }
  $('#menu button').focus();
}
function modal(title,html) {
  $('#editor-title').textContent = title;
  panel.innerHTML = html;
  window.mountSelects();
  dialog.showModal();
}
$('#close').onclick = () => dialog.close();
dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
function replace(index) {
  remember();
  restore(template(index));
  dialog.close();
}
$('#presets').onclick = e => popup(e.currentTarget,names.map((name,i) =>
  [state.index===i?'check':'grid',name,() => { if (i!==state.index) replace(i); }]),true);

function add(n) {
  const el = grid.addWidget(n);
  el?.gridstackContent.focus();
}
$('#first').onclick = $('#add').onclick = () => {
  modal('Add widget','<div class="stack">'+Object.entries(widgets).map(([id,[title,symbol,w,h]]) =>
    `<button class="a-button secondary" data-type="${id}">${title}<small>${w} × ${h}</small></button>`).join('')+'</div>');
  panel.querySelectorAll('button').forEach(button => button.onclick = () => {
    dialog.close();
    add(widget(button.dataset.type));
  });
};
grid.el.onclick = e => {
  const button = e.target.closest('.more');
  if (!button) return;
  const el = button.closest('.grid-stack-item'), n = el.gridstackNode;
  popup(button,[
    [n.locked?'unlock':'lock',n.locked?'Unlock widget':'Lock widget',() => { grid.update(el,{locked:!n.locked}); record(); }],
    ['copy','Duplicate',() => add({...widget(n.content), w:n.w, h:n.h, note:n.note})],
    ['trash','Remove widget',() => grid.removeWidget(el)]
  ]);
};

$('#settings').onclick = () => {
  modal('Grid settings',`<form class="stack" id="settings-form">
    <label class="a-field"><span class="a-select-label">Columns</span><span class="a-select"><select id="columns" name="columns">${[12,8,6,4,1].map(n=>'<option>'+n+'</option>').join('')}</select></span></label>
    <label class="a-field"><span class="a-select-label">Layout mode</span><span class="a-select"><select id="mode" name="mode"><option value="top">Top gravity</option><option value="float">Float</option><option value="compact">Compact</option><option value="list">List</option></select></span></label>
    <label class="a-field"><span class="a-select-label">Widget gap</span><span class="a-select"><select id="gap" name="gap">${[8,12,18,24,32].map(n=>'<option value="'+n/2+'">'+n+' px</option>').join('')}</select></span></label>
    <div class="actions"><button type="button" class="a-button ghost" id="reset">Reset layout</button><button class="a-button primary" type="submit" id="apply">Apply</button></div></form>`);
  $('#columns').value = state.column;
  $('#mode').value = state.mode;
  $('#gap').value = state.margin;
  $('#reset').onclick = () => replace(state.index);
  panel.querySelectorAll('select').forEach(el=>el.refreshChoice?.());
  $('#settings-form').onsubmit = e => {
    e.preventDefault();
    remember();
    syncing = true;
    const newColumn = +$('#columns').value;
    grid.column(state.column);
    if (newColumn !== state.column) grid.layouts.clear();
    state.column = newColumn;
    grid.column(state.column).margin(+$('#gap').value).mode($('#mode').value);
    grid.layouts.clear();
    state = {...state,mode:grid.getMode(),margin:grid.getMargin(),children:grid.save(true,false,undefined,state.column)};
    adapt();
    dialog.close();
  };
};
$('#export').onclick = () => {
  const text = JSON.stringify({column:state.column,mode:state.mode,cellHeight:grid.getCellHeight(),margin:state.margin,children:state.children},null,2);
  modal('Export JSON',`<div class="codebox"><pre tabindex="0"></pre></div><div class="actions"><button id="copy" class="a-button secondary">Copy JSON</button><button id="download" class="a-button primary">Download</button></div>`);
  $('pre').textContent = text;
  $('#copy').onclick = async () => { try { await navigator.clipboard.writeText(text); $('#copy').textContent = 'Copied'; } catch { $('#copy').textContent = 'Retry copy'; } };
  $('#download').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text],{type:'application/json'}));
    a.download = 'hemogrid.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href),1000);
  };
};
document.addEventListener('keydown',e => {
  if (document.querySelector("dialog[open]") || e.target.matches('input,textarea,select') || grid.drag) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    $(e.shiftKey?'#redo':'#undo').click();
  }
});

