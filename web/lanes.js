import {GridStackEngine} from './engine.js';

// The far end of a packed board is often a set of independent vertical
// stacks. Store one ordered list of references per starting column. A binary
// search works even after a resize moves thousands of rows together.
function lower(items,y) {
  let lo=0,hi=items.length;
  while(lo<hi){
    const mid=(lo+hi)>>>1;
    if(items[mid].y<y)lo=mid+1; else hi=mid;
  }
  return lo;
}
function span(lane,start){
  const first=lower(lane,start);
  return first && lane[first-1].y+lane[first-1].h>start ? first-1 : first;
}
// A lane keeps the fast flat index for binary search. Only whole groups
// after the solved section may share a displacement. Keep group membership
// immutable so earlier change events can still expose the right widgets.
function partition(lane,from,to){
  for(let i=from;i<to;i+=512){
    const block={dy:0,items:lane.slice(i,Math.min(i+512,to))};
    for(const n of block.items)n.bindBlock(block);
  }
}
function bounds(lane,start,stop){
  const first=lane[start],last=lane[stop-1];
  const left=first.rowBlock.items.indexOf(first);
  const right=last.rowBlock.items.length-1-last.rowBlock.items.indexOf(last);
  return [start-left,stop+right];
}
export class PackedLanes {
  static build(grid){
    if(grid.getMode()!=='top'||grid.engine.nodes.length<512||grid.layouts.size)return null;
    const lanes=Array.from({length:grid.getColumn()},()=>[]);
    for(const n of grid.engine.nodes){
      if(n.locked||n.h!==1)return null;
      const lane=lanes[n.x];
      if(n.y!==lane.length || lane.length && n.w!==lane[0].w)return null;
      lane.push(n);
    }
    const grouped=grid.engine.nodes.every(n=>typeof n.bindBlock==='function');
    if(grouped)for(const lane of lanes)partition(lane,0,lane.length);
    return new PackedLanes(grid,lanes,grouped);
  }
  constructor(grid,lanes,grouped){
    this.grouped=grouped;
    this.grid=grid;
    this.lanes=lanes;
    this.widths=lanes.map(l=>l[0]?.w??0);
    this.solver=new GridStackEngine({column:grid.getColumn()});
    this.irregularStart=Infinity;
    this.irregularEnd=0;
  }
  collect(next,start,end){
    for(const lane of this.lanes){
      for(let i=span(lane,start);i<lane.length&&lane[i].y<end;i++)next.add(lane[i].el);
    }
  }
  exact(r) {
    const lane=this.lanes[r.x];
    const other=lane[lower(lane,r.y)];
    if(other && other.y===r.y && other.w===r.w && other.h===r.h)return other;
  }

  // Solve the touched rows, including one sentinel below the last
  // irregular row in every lane. The sentinel and all its successors have
  // the same footprint and no lateral dependencies. Once the sentinel
  // clears every irregular rectangle, the entire suffix shifts by its dy.
  // Never extrapolate when this proof fails.
  propose(node,target) {
    // Include the entire irregular head. Cutting through a spanning
    // rectangle could discard the only support of a different column.
    const top=Math.min(node.y,target.y);
    const lo=top<=this.irregularEnd+1?Math.min(top,this.irregularStart):top;
    const viewportRows=Math.ceil(this.grid.viewport.host.clientHeight/this.grid.getCellHeight());
    const end=Math.max(this.irregularEnd,node.y+node.h,target.y+target.h)+viewportRows+2;
    if(end-lo>256)return null;
    const input=[],original=[],tails=[],sections=[];
    let active=-1;
    for(const lane of this.lanes){
      const start=Math.max(0,lower(lane,lo)-1);
      const stop=Math.min(lane.length,lower(lane,end)+1);
      sections.push({lane,start,stop,items:[]});
      for(let i=start;i<stop;i++){
        const n=lane[i];
        if(n===node)active=input.length;
        original.push(n);
        input.push(n===node ? {...target} : {x:n.x,y:n.y,w:n.w,h:n.h,locked:n.y<lo});
      }
      if(stop<lane.length)tails.push({lane,stop,index:input.length-1});
    }
    if(active<0 || !this.solver.apply(input,{active}))return null;
    const changes=[];
    let rows=this.solver.rows, barrier=0;
    for(let i=0; i < input.length; i++){
      const n=original[i], r=input[i];
      if(r.w!==this.widths[r.x] || r.h!==1)barrier=Math.max(barrier,r.y+r.h);
      if(r.y!==n.y || n===node)changes.push([n,r]);
      sections[r.x].items.push(i);
    }
    for(const part of sections)part.items.sort((a,b)=>input[a].y-input[b].y);
    for(const t of tails){
      const r=input[t.index];
      if(sections[r.x].items.at(-1)!==t.index || r.y<barrier || r.w!==this.widths[r.x] || r.h!==1)return null;
      t.dy=r.y-original[t.index].y;
      rows=Math.max(rows,t.lane.at(-1).y+t.dy+1);
    }
    if(rows>2000000||this.grid.engine.maxRow && rows>this.grid.engine.maxRow)return null;
    for(const part of sections)part.items=part.items.map(i=>original[i]);
    return {changes,rows,tails,barrier,sections,lo};
  }
  commit(plan,changed) {
    plan.blocks=[];
    for(const {lane,stop,dy} of plan.tails){
      if(!dy)continue;
      for(let i=stop;i<lane.length;){
        const item=lane[i];
        const block=this.grouped && item.rowBlock;
        if(block && block.items[0]===item){
          block.dy+=dy;
          plan.blocks.push(block.items);
          i+=block.items.length;
          continue;
        }
        item.y+=dy;
        changed.push(item);
        i++;
      }
    }
    // Capture all boundaries before re-binding nodes moved across lanes.
    const rebuild=[];
    for(const {lane,start,stop,items} of plan.sections){
      if(items.length===stop-start && items.every((n,i)=>lane[start+i]===n))continue;
      if(this.grouped){
        const [from,to]=start<stop?bounds(lane,start,stop):[start,stop];
        rebuild.push([lane,from,to+items.length-(stop-start)]);
      }
      if(items.length===stop-start){
        for(let i=0;i<items.length;i++)lane[start+i]=items[i];
      }else lane.splice(start,stop-start,...items);
    }
    for(const args of rebuild)partition(...args);
    if(plan.lo<=this.irregularStart){
      this.irregularEnd=plan.barrier;
      this.irregularStart=plan.barrier?plan.lo:Infinity;
    }else this.irregularEnd=Math.max(this.irregularEnd,plan.barrier);
    this.grid.engine.rows=plan.rows;
    this.grid.engine.invalidate();
  }
  swap(a,b){
    const first=this.lanes[a.x],second=this.lanes[b.x];
    const i=lower(first,a.y),j=lower(second,b.y);
    if(this.grouped){
      const left=a.rowBlock,right=b.rowBlock;
      const ai=left.items.indexOf(a),bi=right.items.indexOf(b);
      left.items=left.items.slice();
      if(left!==right)right.items=right.items.slice();
      left.items[ai]=b;
      right.items[bi]=a;
      a.bindBlock(right);
      b.bindBlock(left);
    }
    first[i]=b;
    second[j]=a;
  }
}
