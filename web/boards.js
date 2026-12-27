import {GridStack} from './gridstack.js';

export const fmt = n=>n.toLocaleString('en-US');
const space = n=>parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--space-'+n));

export function keyboard(grid) {
  grid.el.addEventListener('keydown',e=>{
    if (!e.target.matches('.grid-stack-item-content') || grid.drag || e.altKey || e.ctrlKey || e.metaKey) return;
    const step = {ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if (!step) return;
    e.preventDefault();
    const [dx,dy] = step, el=e.target.parentElement, n=el.gridstackNode;
    if (n.locked) return;
    grid.setAnimation(true);
    grid.update(el,e.shiftKey ? {w:Math.max(1,n.w+dx),h:Math.max(1,n.h+dy)} :
      {x:Math.max(0,Math.min(grid.getColumn()-n.w,n.x+dx)),y:Math.max(0,n.y+dy)});
    e.target.scrollIntoView({block:'nearest',behavior:'instant'});
  });
}

export function playground(host, count, columns) {
  const grid=GridStack.init({column:6,animate:'gesture',margin:space(1),renderCB(body,n){
    body.classList.add('a-card');
    const surface = ['red',null,'white',null,null,'red',null,null,'white',null,null,'red'][(+n.id-1)%12];
    if (surface) body.classList.add('a-form-'+surface);
    body.tabIndex=0;
    body.setAttribute('role','group');
    body.innerHTML='<strong>'+n.id.padStart(2,'0')+'</strong><small></small>';
  }},host.firstElementChild);
  keyboard(grid);
  let mode=0, serial=0;
  function refresh(){
    count.textContent=grid.engine.nodes.length;
    columns.textContent=grid.getColumn();
    for(const n of grid.engine.nodes){
      const body=n.el.gridstackContent;
      body.lastElementChild.textContent=n.w+' × '+n.h;
      body.setAttribute('aria-label',`Widget ${n.id}, column ${n.x+1}, row ${n.y+1}, ${n.w} by ${n.h}`);
    }
  }
  grid.on('added removed change',refresh);
  function reset(next=mode){
    mode=next;
    const narrow=host.clientWidth<540, cols=narrow?4:6;
    const items=[];
    function tile(x,y,w=1,h=1){items.push({x,y,w,h,id:String(items.length+1)});}
    if(mode===0){
      tile(0,0,2,2); tile(2,0,narrow?1:2); tile(narrow?3:4,0,1,2);
      tile(2,1);
      if(!narrow){tile(3,1); tile(5,0,1,2);}
      tile(0,2); tile(1,2,2,2); tile(3,2,narrow?1:2); tile(0,3);
      if(!narrow)tile(5,2,1,2);
      tile(3,3,narrow?1:2);
    }else if(mode===1){
      for(let x=0;x<cols;x++){
        const h=[1,3,2,1,2,3][x];
        tile(x,0,1,h); tile(x,h,1,4-h);
      }
    }else if(mode===2){
      for(let x=0;x<cols;x++)tile(x,0,1,1+Math.floor(x*4/cols));
    }else{
      for(let x=0;x<cols;x++){tile(x,x%2);tile(x,2+(x+1)%2);}
    }
    serial=items.length;
    grid.setAnimation('gesture').removeAll().column(cols).mode(mode===3?'float':'top').cellHeight(host.clientHeight/4).load(items);
    host.scrollTop=0;
    refresh();
  }
  new ResizeObserver(()=>{
    const cols=host.clientWidth<540?4:6;
    if(grid.getColumn()!==cols)grid.column(cols);
    grid.cellHeight(host.clientHeight/4);
    refresh();
  }).observe(host);
  return {reset,compact:()=>grid.setAnimation(true).compact(),add(){
    const el=grid.addWidget({id:String(++serial),w:1,h:1});
    el.gridstackContent.focus({preventScroll:true});
    host.scrollTop=el.offsetTop+el.offsetHeight-host.clientHeight;
  },remove(){
    const n=grid.engine.nodes.at(-1);
    if(n)grid.removeWidget(n.el);
  }};
}

// Keep the same windowing and timing boundaries in the lab and product demo.
export function windowed(host,jump,report){
  const cell=space(12)+space(2);
  const grid=GridStack.init({virtual:true,animate:'gesture',column:host.clientWidth<620?4:12,cellHeight:cell,margin:space(1),
    renderCB(body,n){
      body.textContent=fmt(+n.id);
      body.classList.add('a-card');
      if(+n.id%13===1)body.classList.add('a-form-red');
    }
  },host.firstElementChild);
  let elapsed=0;
  function update(){
    report({mounted:fmt(grid.el.childElementCount),row:fmt(1+Math.floor((host.scrollTop+grid.viewport.offset)/cell)),
      rows:fmt(grid.getRow()),elapsed});
    jump.textContent=host.scrollTop>host.scrollHeight/2?'Jump to start':'Jump to end';
  }
  jump.onclick=()=>host.scrollTop=host.scrollTop>host.scrollHeight/2?0:host.scrollHeight;
  host.addEventListener('scroll',()=>requestAnimationFrame(update));
  grid.on('dragstop resizestop',update);
  new ResizeObserver(update).observe(host);
  return (count,mixed=false)=>{
    grid.removeAll();
    host.scrollTop=0;
    grid.column(host.clientWidth<620?4:12);
    const repeat=grid.getColumn()===4?3:5;
    let x=0,y=0;
    const start=performance.now();
    grid.loadGenerated(count,i=>{
      const w=mixed && i%repeat===0?2:1;
      if(x+w>grid.getColumn()){x=0;y++;}
      const n={id:String(i+1),x,y,w,h:1};
      x+=w;
      return n;
    });

    void host.scrollHeight;
    elapsed=(performance.now()-start).toFixed(1);
    update();
  };
}
