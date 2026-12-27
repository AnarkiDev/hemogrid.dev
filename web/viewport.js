import {PackedLanes} from './lanes.js';
// Accessing .el is still synchronous, even for an item never scrolled into
// view. Once exposed, the element is stable, including across detach/attach.
export class VirtualNode {
  constructor(grid,item){
    this.grid=grid;
    Object.assign(this,item);
  }
  get el(){
    const el=document.createElement('div');
    el.gridstackNode=this;
    this.el=el;
    return el;
  }
  set el(value){
    Object.defineProperty(this,'el',{value,enumerable:true,writable:true,configurable:true});
  }
}
export const mountedElement = n=>Object.hasOwn(n,'el') ? n.el : undefined;

// Keep y enumerable for object spread, save/load, and application callbacks.
// The index can shift a block without rewriting each widget in that block.
export class BlockNode extends VirtualNode {
  #base;
  #block;
  static row={
    enumerable:true, configurable:true,
    get(){return this.#base+(this.#block?.dy??0);},
    set(y){this.#base=y-(this.#block?.dy??0);}
  };
  constructor(grid,item){
    super(grid);
    Object.defineProperty(this,'y',BlockNode.row);
    Object.assign(this,item);
  }
  get rowBlock(){return this.#block;}
  bindBlock(block){
    const y=this.y;
    this.#block=block;
    this.#base=y-block.dy;
  }
}

// Store node references, not elements. Each band is only as big as the
// widgets intersecting those rows. Looking up an exact swap is local too.
const band = 8;
export class GridViewport {
  constructor(grid, position) {
    this.grid = grid;
    this.host = grid.el.parentElement;
    this.position = position;
    this.visible = new Set();
    this.bands = new Map();
    this.offset=0;
    const refresh = () => {
      if (this.frame) return;
      this.frame = requestAnimationFrame(()=>{
        this.frame = 0;
        this.render([],grid.getCellHeight());
      });
    };
    this.host.addEventListener('scroll',refresh,{passive:true,signal:grid.abort.signal});
    this.observer = new ResizeObserver(refresh);
    this.observer.observe(this.host);
  }
  // Keep the CSS scroll extent below browser layout limits. Rebase only
  // vertical coordinates, leaving visible cell sizes and pointer deltas 1:1.
  extent(px) {
    const physical=Math.min(px,16000000);
    const extra=px-physical;
    if(extra!==this.extra){
      this.anchor=null;
      if(this.physical===physical && this.host.scrollTop>0){
        // Resizing a widget changes the extent below it. Preserve the
        // logical top pixel, even when the browser rounds scrollTop.
        const range=physical-this.host.clientHeight;
        const top=Math.min(range+extra,this.host.scrollTop+this.offset);
        this.host.scrollTop=top*range/(range+extra);
        const scroll=this.host.scrollTop;
        this.anchor={scroll,offset:top-scroll};
      }
    }
    this.extra=extra;
    this.physical=physical;
    if(!this.extra)this.offset=0;
    return physical;
  }
  scrollForRow(row){
    const max=this.physical-this.host.clientHeight;
    return row*this.grid.getCellHeight()*(this.extra?max/(max+this.extra):1);
  }
  useBands(){
    if(!this.lanes)return;
    this.lanes=null;
    for(const n of this.grid.engine.nodes)this.track(n,true);
  }
  track(node, add) {
    this.useBands();
    const start = Math.floor(node.y/band);
    const last = Math.floor((node.y+node.h-1)/band);
    for(let i=start;i<=last;i++) {
      let bucket = this.bands.get(i);
      if (add) {
        if (!bucket) this.bands.set(i,bucket=new Set());
        bucket.add(node);
      } else if (bucket) {
        bucket.delete(node);
        if (!bucket.size) this.bands.delete(i);
      }
    }
  }
  exact(r) {
    if(this.lanes)return this.lanes.exact(r);
    const bucket=this.bands.get(Math.floor(r.y/band));
    if(bucket)for(const n of bucket){
      if(n.x===r.x && n.y===r.y && n.w===r.w && n.h===r.h && !n.locked)return n;
    }
  }
  rebuild() {
    this.bands.clear();
    this.lanes=PackedLanes.build(this.grid);
    if(this.lanes)return;
    for(const n of this.grid.engine.nodes) this.track(n,true);
  }
  render(changes,height) {
    if (!height) return;
    const {grid,host} = this;
    const scroll=host.scrollTop;
    if(this.anchor?.scroll!==scroll)this.anchor=null;
    const offset=this.anchor?.offset??(this.extra?Math.round(this.extra*scroll/(this.physical-host.clientHeight)):0);
    const rebased=offset!==this.offset;
    this.offset=offset;
    const top = scroll+offset;
    const start = Math.floor(Math.max(0,top/height-2)/band);
    const end = Math.floor(((top+host.clientHeight)/height+2)/band);
    const next = new Set();
    if(this.lanes)this.lanes.collect(next,start*band,(end+1)*band);
    else for (let i=start;i<=end;i++) {
      const bucket = this.bands.get(i);
      if (bucket) for(const n of bucket) next.add(n.el);
    }
    for (const el of this.visible) {
      if (next.has(el)) continue;
      if (el.gridstackNode && (el.classList.contains('grid-moving') || el.contains(document.activeElement))) next.add(el);
      else el.remove();
    }
    const full = rebased || changes === grid.engine.nodes;
    for(const el of next) {
      const n = el.gridstackNode;
      if (!n) continue;
      if (!this.visible.has(el) || el.parentNode!==grid.el) {
        if (!el.firstChild) grid.mount(n,true,true);
        else grid.el.append(el);
        this.position(el,n,grid,height);
      } else if (full) this.position(el,n,grid,height);
    }
    if (!full) for (const n of changes) {
      const el=mountedElement(n);
      if (next.has(el) && this.visible.has(el)) this.position(el,n,grid,height);
    }
    this.visible = next;
  }
  destroy() {
    cancelAnimationFrame(this.frame);
    this.observer.disconnect();
    this.visible.clear();
    this.bands.clear();
  }
}

// Numeric IDs are common in large dashboards. Keep canonical decimal IDs
// in a bitset and retain string equality for everything else (including "01").
export class VirtualIds {
  constructor(count){
    this.bits=new Uint8Array(Math.ceil((count+1)/8));
    this.other=new Set();
  }
  number(id){
    const n=Number(id);
    return Number.isInteger(n)&&n>=0&&n<this.bits.length*8&&String(n)===id?n:-1;
  }
  has(id){
    const n=this.number(id);
    return n<0?this.other.has(id):!!(this.bits[n>>3]&(1<<(n&7)));
  }
  add(id){
    const n=this.number(id);
    if(n<0)this.other.add(id);
    else this.bits[n>>3]|=1<<(n&7);
  }
  delete(id){
    const n=this.number(id);
    if(n<0)this.other.delete(id);
    else this.bits[n>>3]&=~(1<<(n&7));
  }
  clear(){this.bits.fill(0);this.other.clear();}
  *[Symbol.iterator](){
    for(let i=0;i<this.bits.length;i++)if(this.bits[i]){
      for(let j=0;j<8;j++)if(this.bits[i]&(1<<j))yield String(i*8+j);
    }
    yield* this.other;
  }
}
