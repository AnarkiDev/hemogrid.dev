import {GridStack} from './gridstack.js';
import {keyboard} from './boards.js';
import {metric,widgets} from './widgets.js';

for(const box of document.querySelectorAll('.codebox')){
  const copy=box.querySelector('.ghost');
  const tabs=box.querySelector('.a-segments');
  const samples=box.querySelectorAll('pre');
  tabs.addEventListener('selection',()=>{
    const index=[...tabs.children].findIndex(tab=>tab.getAttribute('aria-pressed')==='true');
    samples.forEach((sample,i)=>sample.hidden=i!==index);
    copy.textContent='Copy';
  });
  copy.onclick=async()=>{
    const sample=box.querySelector('pre:not([hidden])');
    try{
      await navigator.clipboard.writeText(sample.textContent);
      copy.textContent='Copied';
    }catch{
      sample.focus();
      getSelection().selectAllChildren(sample);
      copy.textContent='Text selected';
    }
  };
}

const root=document.querySelector('#sample-grid');
const panels=['revenue','orders'].map((id,i)=>({id,x:i*6,y:0,w:6,h:3}));
const grid=GridStack.init({
  column:12,cellHeight:72,margin:4,handle:'h3',animate:'gesture',
  columnOpts:{breakpoints:[{w:640,c:1}]},
  children:panels,
  renderCB(body,{id}){
    body.classList.add('a-card','summary','stack');
    body.tabIndex=0;
    body.setAttribute('role','group');
    body.setAttribute('aria-label',widgets[id][0]);
    body.innerHTML='<h3>'+widgets[id][0]+'</h3>'+metric(id);
  }
},root);
keyboard(grid);
document.querySelector('#install .secondary').onclick=()=>{
  grid.column(12).load(panels).onResize();
};
