// The Wasm module is stateless between calls. A reusable scratch buffer is
// shared by all grids. Never retain a view across a potential memory.grow().
import wasm from './wasm.js';
wasm.__wasm_call_ctors?.();
// Only the most recently queried/edited grid retains an index. Memory
// stays bounded regardless of how many dashboards are created or destroyed.
const indexSize = 1 << 21;
export const maxWidgets = 1_000_000;
let indexPtr = 0, owner;
const removal = {x:0,y:0,w:0,h:0};
const stride = 10;
const modes = ['top', 'float', 'compact', 'list'];
let capacity = 0, pointer = 0;

function read(count) {
  return new Int32Array(wasm.memory.buffer, pointer, count * stride);
}

function write(nodes,offset=0,length=nodes.length) {
  if (nodes.length > maxWidgets) throw new RangeError('Grid supports at most 1,000,000 widgets');
  const bytes = Math.max(1, length) * stride * 4;
  if (bytes > capacity) {
    const reserve = Math.min(bytes * 2,bytes + (1 << 20));
    const next = wasm.blood_alloc(reserve, 16);
    if (!next) throw new Error('Unable to allocate layout buffer');
    if (pointer) wasm.blood_free(pointer, capacity);
    pointer = next;
    capacity = reserve;
  }
  const data = read(length);
  for (let i = 0; i < length; i++) {
    const n = nodes[offset+i], p = i * stride;
    data[p] = n.x;
    data[p+1] = n.y;
    data[p+2] = n.w ?? 1;
    data[p+3] = n.h ?? 1;
    data[p+4] = n.minW;
    data[p+5] = n.minH;
    data[p+6] = n.maxW;
    data[p+7] = n.maxH;
    data[p+8] = !!n.locked;
    data[p+9] = !!n.autoPosition || n.x == null || n.y == null;
  }
  return data.length;
}

function rect(data, p = 0) {
  return {x:data[p], y:data[p+1], w:data[p+2], h:data[p+3]};
}

// Large, already packed virtual layouts need only a bounded input buffer.
// Leave the general transaction and automatic placement path unchanged.
let floorPtr;
function packedRows(nodes,column,floating) {
  if(!Number.isInteger(column)||column<1||column>256)return -1;
  floorPtr ||= wasm.blood_alloc(256*4,16);
  if(!floorPtr)return -1;
  new Int32Array(wasm.memory.buffer,floorPtr,column).fill(0);
  let rows=0;
  for(let offset=0;offset<nodes.length;offset+=4096){
    const count=write(nodes,offset,Math.min(4096,nodes.length-offset));
    const height=wasm.grid_validate_chunk(pointer,count,floorPtr,column,column,+floating);
    if(height<0)return -1;
    rows=Math.max(rows,height);
  }
  return rows;
}

export class GridStackEngine {
  constructor({column = 12, mode = 'top', maxRow = 0, nodes = []} = {}) {
    this.column = column;
    this.mode = mode;
    this.maxRow = maxRow;
    this.nodes = [];
    this.rows = 0;
    this.apply(nodes);
  }

  invalidate() {
    if (owner?.deref() === this) owner = null;
  }

  indexed(existingCount) {
    if (owner?.deref() === this) return true;
    if (this.rows * this.column > indexSize) return false;
    indexPtr ||= wasm.blood_alloc(indexSize,16);
    if (!indexPtr) return false;
    owner = null;
    const count = existingCount ?? write(this.nodes);
    this.cursor = wasm.grid_index(indexPtr,indexSize,pointer,count,this.column,this.rows);
    if (this.cursor < 0) return false;
    owner = new WeakRef(this);
    return true;
  }

  // The host updates node identity and the DOM immediately on success.
  patch(old, next, preview=false) {
    if ((this.mode !== 'top' && this.mode !== 'float') || (!old && this.nodes.length >= maxWidgets) ||
        this.settled !== this.mode ||
        (next && (next.w === 0 || !Number.isInteger(next.w ?? 1) || !Number.isInteger(next.h ?? 1))) ||
        (this.maxRow && this.rows > this.maxRow) || !this.indexed()) return false;
    write([next ?? removal]);
    const height = wasm.grid_patch(indexPtr,indexSize,pointer,stride,this.column,this.rows,
      this.maxRow,+(this.mode==='float'),this.cursor,old?.x,old?.y,old?.w,old?.h,+preview);
    if (height < 0) return false;
    if(preview)return true;
    this.rows = height;
    const data = read(1);
    this.cursor = data[9];
    if (next) {
      next.x = data[0]; next.y = data[1]; next.w = data[2]; next.h = data[3];
      if ('autoPosition' in next) delete next.autoPosition;
    }
    return true;
  }

  loadVirtual(nodes){
    if(nodes.length>=8192 && (this.mode==='top'||this.mode==='float') &&
       nodes.every(n=>Number.isInteger(n.x)&&Number.isInteger(n.y)&&Number.isInteger(n.w)&&
         Number.isInteger(n.h)&&!('autoPosition' in n)&&n.x>=0&&n.x<this.column&&
         n.y>=0&&n.y<=1000000&&n.w>0&&n.w<=this.column&&n.h>0&&n.h<=10000)){
      const rows=packedRows(nodes,this.column,this.mode==='float');
      if(rows>=0){
        if(this.maxRow>0&&rows>this.maxRow)return false;
        this.invalidate();
        this.settled=this.mode;
        this.nodes=nodes;
        this.rows=rows;
        return true;
      }
    }
    return this.apply(nodes);
  }

  // Mutate only after a successful solve. Dry runs use the very same path.
  apply(nodes, {active = -1, origin, column = this.column, previous = 0,
    scale = 3, mode = this.mode, dry = false, copy = false} = {}) {
    if (!modes.includes(mode)) throw new TypeError('Unknown layout mode: ' + mode);
    const count = write(nodes);
    const rows = wasm.grid_layout(pointer, count, column, this.maxRow,
      modes.indexOf(mode), active, previous, scale, origin?.x, origin?.y, origin?.w, origin?.h);
    if (rows < 0 || dry) return rows >= 0;
    const data = read(nodes.length);
    this.invalidate();
    for (let i=0; i<nodes.length; i++) {
      let n = nodes[i];
      const p = i*stride;
      if (n.x !== data[p] || n.y !== data[p+1] || n.w !== data[p+2] || n.h !== data[p+3]) {
        if (copy) n = nodes[i] = {...n};
        n.x = data[p]; n.y = data[p+1]; n.w = data[p+2]; n.h = data[p+3];
      }
      if ('autoPosition' in n) delete n.autoPosition;
    }
    this.settled = mode;
    this.nodes = nodes;
    this.column = column;
    this.rows = rows;
    // Large boards amortize the cell index while the solved records are
    // still in Wasm memory, avoiding a second marshaling pass on first edit.
    if (nodes.length >= 512) this.indexed(count);
    return true;
  }

  gesture(node, dx, dy, width, height, resize) {
    write([node]);
    wasm.grid_gesture(pointer, stride, this.column, dx, dy, width, height, +resize);
    return rect(read(1));
  }

  drop(node, left, top, width, height, rtl) {
    write([node]);
    wasm.grid_drop(pointer, stride, this.column, left, top, width, height, +rtl);
    return rect(read(1));
  }

  getRow() { return this.rows; }
  willItFit(node) {
    if (this.nodes.length >= maxWidgets) return false;
    return this.apply([...this.nodes,node],{active:this.nodes.length,dry:true});
  }
  isAreaEmpty(x, y, w=1, h=1) {
    if (this.indexed()) return !!wasm.grid_empty(indexPtr,indexSize,this.column,this.rows,x,y,w,h);
    return !this.collide(null, {x,y,w,h});
  }
  collide(skip, area = skip, skip2) { return this.collideAll(skip, area, skip2, true)[0]; }
  collideAll(skip, area = skip, skip2, first = false) {
    const count = write(this.nodes), hits = [];
    const a = this.nodes.indexOf(skip), b = this.nodes.indexOf(skip2);
    let start = 0;
    while (start < this.nodes.length) {
      const i = wasm.grid_collide(pointer, count, area.x, area.y, area.w ?? 1, area.h ?? 1, a, b, start);
      if (i < 0) break;
      hits.push(this.nodes[i]);
      if (first) break;
      start = i + 1;
    }
    return hits;
  }
  addNode(node) {
    if (this.patch(null,node)) { this.nodes.push(node); return node; }
    return this.apply([...this.nodes, node], {active:this.nodes.length}) ? node : undefined;
  }
  removeNode(node) {
    const index = this.nodes.indexOf(node);
    if (index >= 0) {
      if (this.patch(node,null)) this.nodes.splice(index,1);
      else this.apply(this.nodes.filter(n => n !== node));
    }
    return this;
  }
  moveNode(node, opts) {
    const active = this.nodes.indexOf(node);
    if (active < 0) return false;
    const next = {...node,...opts};
    if (this.patch(node,next)) { Object.assign(node,next); return true; }
    const nodes = this.nodes.slice();
    nodes[active] = next;
    if (!this.apply(nodes, {active})) return false;
    Object.assign(node, nodes[active]);
    nodes[active] = node;
    return true;
  }
  compact(mode = 'compact') { this.apply(this.nodes, {mode}); return this; }
  save() {
    // Rest copies own fields only, leaving the virtual element getter untouched.
    return this.nodes.map(({grid,subGrid,...item}) => {
      delete item.el;
      return item;
    });
  }
}

