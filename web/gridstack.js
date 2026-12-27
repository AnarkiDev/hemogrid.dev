import {GridViewport, VirtualNode, BlockNode, VirtualIds, mountedElement} from './viewport.js';
import {GridStackEngine,maxWidgets} from './engine.js';
export {GridStackEngine};

const grids = new Set();
// Keep the accessor on the prototype. Chromium can retain a CustomEvent's
// first property descriptor in a template cache for the lifetime of the page.
// A per-event getter closure would pin every shifted block after grid teardown.
class GroupedChangeEvent extends CustomEvent {
  #changed;
  #blocks;
  #detail;
  constructor(changed,blocks){
    super('change');
    this.#changed=changed;
    this.#blocks=blocks;
  }
  get detail(){
    if(!this.#detail){
      this.#detail=this.#changed.concat(...this.#blocks);
      this.#changed=this.#blocks=null;
    }
    return this.#detail;
  }
}
const fields = ['x','y','w','h','minW','minH','maxW','maxH','id','locked','noMove','noResize'];
const attrs = Object.fromEntries([...fields,'autoPosition'].map(key =>
  [key,'gs-' + key.replace(/[A-Z]/g, c => '-' + c.toLowerCase())]));
const attr = key => attrs[key];
const controls = fields.slice(4);
const rectKeys = ['x','y','w','h'];
const placementOnly = n => Object.keys(n).every(k => rectKeys.includes(k));
const geometry = ({x,y,w,h}) => ({x,y,w,h});
const same = (a,b) => a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h;
const withoutElement=({grid,subGrid,el,...item})=>item;
const withoutGrid=({grid,subGrid,...item})=>item;
const element = el => typeof el === 'string' ? document.querySelector(el) : el;
function fromDOM(el) {
  const n = {el};
  for (const k of fields.concat('autoPosition')) {
    const value = el.getAttribute(attr(k));
    if (value !== null) n[k] = k === 'id' ? value : fields.indexOf(k) >= 0 && fields.indexOf(k) < 8 ? +value : value !== 'false';
  }
  return n;
}
function position(el, n, grid, height = grid.getCellHeight()) {
  const width = 100 / grid.getColumn();
  for (const k of rectKeys) if (el.getAttribute(attrs[k]) !== String(n[k])) el.setAttribute(attrs[k],n[k]);
  const style = el.style;
  style.insetInlineStart = n.x * width + '%';
  style.top = n.y * height - (grid.viewport?.offset??0) + 'px';
  style.width = n.w * width + '%';
  style.height = n.h * height + 'px';
}

export class GridStack {
  static setupDragIn(selector, options = {}, widgets = [], root = document) {
    const elements = typeof selector === 'string' ? root.querySelectorAll(selector) : selector;
    elements.forEach((el,index) => {
      el.style.touchAction = 'none';
      el.onpointerdown = event => {
        if (event.button !== 0 || !event.isPrimary) return;
        event.preventDefault();
        const controller = new AbortController(), {signal} = controller;
        const widget = widgets[index] ?? {w:1,h:1,content:el.textContent};
        const box = el.getBoundingClientRect();
        const preview = new DropPreview(el,widget,event,box);
        const helper = el.cloneNode(true);
        helper.removeAttribute('id');
        Object.assign(helper.style,{position:'fixed',width:box.width+'px',height:box.height+'px',
          pointerEvents:'none',opacity:.65,zIndex:1000,margin:0});
        const finish = (commit = false) => {
          controller.abort();
          helper.remove();
          preview.clear();
          if (commit) preview.drop();
        };
        window.addEventListener('pointermove',e => {
          if (e.pointerId !== event.pointerId) return;
          if (!helper.isConnected) document.body.append(helper);
          helper.style.left = (e.clientX-preview.x)+'px';
          helper.style.top = (e.clientY-preview.y)+'px';
          preview.move(e);
        },{signal});
        window.addEventListener('pointerup',e => { if (e.pointerId === event.pointerId) finish(true); },{signal});
        window.addEventListener('pointercancel',() => finish(),{signal});
        window.addEventListener('blur',() => finish(),{signal});
        window.addEventListener('keydown',e => { if (e.key === 'Escape') finish(); },{signal});
      };
    });
  }

  static getGrids() { return [...grids]; }
  static init(options = {}, target = '.grid-stack') {
    const el = element(target);
    return el ? el.gridstack ?? new GridStack(el, options) : null;
  }
  static initAll(options, selector = '.grid-stack') {
    return [...document.querySelectorAll(selector)].map(el => GridStack.init(options, el));
  }
  static addGrid(parent, options = {}) {
    const el = document.createElement('div');
    parent.append(el);
    return GridStack.init(options, el);
  }
  static renderCB(content, node) { content.textContent = node.content ?? ''; }

  constructor(el, options) {
    this.el = el;
    el.gridstack = this;
    grids.add(this);
    el.classList.add('grid-stack');
    this.opts = {column:12, cellHeight:'auto', margin:10, animate:true, ...options};
    if (options.float) this.opts.mode = 'float';
    if (options.row) this.opts.maxRow = this.opts.minRow = options.row;
    this.opts.handle ??= options.draggable?.handle;
    this.baseColumn = this.opts.column;
    this.engine = new GridStackEngine(this.opts);
    this.handlers = new Map();
    this.ids = new Set();
    this.layouts = new Map();
    this.abort = new AbortController();
    if (this.opts.virtual) this.viewport = new GridViewport(this,position);
    if (typeof this.opts.rtl === 'boolean') el.dir = this.opts.rtl ? 'rtl' : 'ltr';
    this.margin(this.opts.margin);
    const nodes = [...el.querySelectorAll(':scope > .grid-stack-item')].map(fromDOM);
    this.load(options.children ?? nodes);
    this.setAnimation(this.opts.animate);
    el.addEventListener('pointerdown', e => this.start(e), {signal:this.abort.signal});
    this.observer = new ResizeObserver(() => this.onResize());
    this.observer.observe(el);
    if (this.opts.columnOpts?.breakpointForWindow) window.addEventListener('resize',()=>this.onResize(),{signal:this.abort.signal});
    this.onResize();
  }

  on(names, callback) {
    for (const name of names.split(/\s+/)) {
      if (!this.handlers.has(name)) this.handlers.set(name, new Set());
      this.handlers.get(name).add(callback);
    }
    return this;
  }
  off(names, callback) {
    for (const name of names.split(/\s+/)) {
      if (callback) this.handlers.get(name)?.delete(callback);
      else this.handlers.delete(name);
    }
    return this;
  }
  offAll() { this.handlers.clear(); return this; }
  emit(name, ...args) {
    const event = new CustomEvent(name, {detail:args[0]});
    this.el.dispatchEvent(event);
    this.handlers.get(name)?.forEach(fn => fn(event, ...args));
  }
  // Whole blocks are immutable snapshots of membership. Materialize a large
  // change list only when a consumer actually reads it, including after dispatch.
  emitChanges(changed,blocks){
    if(!blocks?.length)return this.emit('change',changed);
    const event=new GroupedChangeEvent(changed,blocks);
    this.el.dispatchEvent(event);
    this.handlers.get('change')?.forEach(fn=>fn(event,event.detail));
  }
  batchUpdate(flag = true) {
    if (flag && !this.batch) {
      this.batch = this.engine.nodes.slice();
      this.batchIds = new Set(this.ids);
    }
    if (!flag && this.batch) {
      const nodes = this.batch;
      this.batch = null;
      this.batchIds = null;
      this.commit(nodes);
    }
    return this;
  }
  commit(nodes, opts = {}, {remove = true, trigger = true, cache = false} = {}) {
    const old = this.engine.nodes;
    if (this.batch) {
      this.batch = nodes;
      this.batchIds = new Set(nodes.filter(n=>n.id!=null).map(n=>String(n.id)));
      return true;
    }
    if (nodes.length === 0) {
      if (!this.engine.apply([],opts)) return false;
      this.opts.column = this.engine.column;
      this.viewport?.rebuild();
      this.layouts.clear();
      this.ids.clear();
      const whole = remove && old.length===this.el.childNodes.length && old.every(n=>n.el.parentNode===this.el);
      for (const n of old) {
        n.subGrid?.destroy(false);
        const el=mountedElement(n);
        if (el) {
          delete el.gridstackNode;
          if (remove && !whole) el.remove();
        }
      }
      if (whole && old.length) this.el.replaceChildren();
      this.draw();
      if (trigger && old.length) this.emit('removed',old);
      return true;
    }
    const previousColumn = this.getColumn();
    const key=n=>mountedElement(n)??(n instanceof VirtualNode && n.id!=null?String(n.id):n);
    const before = new Map(old.map(n => [key(n), geometry(n)]));
    const widths = this.layouts.size && !cache ? nodes.map(n => n.w ?? 1) : [];
    if (!this.engine.apply(nodes, opts)) return false;
    this.opts.column = this.engine.column;
    const added = [], changed = [], retained = new Set();
    this.ids.clear();
    for (const n of nodes) {
      if(n instanceof VirtualNode && !mountedElement(n)){
        retained.add(key(n));
        if(n.id!=null)this.ids.add(String(n.id));
        const prev=before.get(key(n));
        if(!prev)added.push(n);
        else if(!same(prev,n))changed.push(n);
        continue;
      }
      const fresh = !n.el;
      if (fresh) n.el = document.createElement('div');
      retained.add(n.el);
      if (n.id != null) this.ids.add(String(n.id));
      const prev = before.get(n.el);
      if (!prev) added.push(n);
      else if (!same(prev,n)) changed.push(n);
      const prior = n.el.gridstackNode;
      if (prior !== n) {
        if (prior && prior.content === n.content && prior.subGridOpts === n.subGridOpts &&
            controls.every(k=>prior[k]===n[k])) n.el.gridstackNode = n;
        else this.mount(n,fresh);
      }
    }
    if (!cache && this.layouts.size) this.syncLayouts(nodes, before, widths, opts.active);
    const removed = old.filter(n => !retained.has(key(n)));
    for (const n of removed) {
      n.subGrid?.destroy(false);
      const el=mountedElement(n);
      if(el){
        delete el.gridstackNode;
        if(remove)el.remove();
      }
    }
    this.viewport?.rebuild();
    this.draw(previousColumn === this.getColumn() ? changed.concat(added) : this.engine.nodes);
    if (trigger) {
      if (removed.length) this.emit('removed', removed);
      if (added.length) this.emit('added', added);
      if (changed.length) this.emit('change', changed);
    }
    return true;
  }
  // Narrow grids can temporarily hide the original width of a widget.
  // Keep wider layouts valid across edits, including additions and removal.
  syncLayouts(nodes, before, widths, active) {
    for (const [column, saved] of this.layouts) {
      if (column <= this.getColumn() || !nodes.length) {
        this.layouts.delete(column);
        continue;
      }
      const wide = nodes.map((node,i) => {
        const original = saved.get(node.el), last = before.get(node.el);
        if (!original || !last) return {...node,w:widths[i],autoPosition:true};
        const item = {...node,...original,h:node.h};
        if (i === active) {
          if (node.x !== last.x) item.x = Math.round(node.x * column / this.getColumn());
          if (node.w !== last.w) item.w = Math.round(node.w * column / this.getColumn());
          if (node.y !== last.y) item.y = Math.max(0, original.y + node.y - last.y);
        }
        return item;
      });
      const layout = new GridStackEngine({column,mode:this.getMode()});
      if (layout.apply(wide,{active})) this.layouts.set(column,new Map(wide.map(n=>[n.el,geometry(n)])));
      else this.layouts.delete(column);
    }
  }
  mount(n,fresh=false,entering=false) {
    const el = n.el, previous = el.gridstackNode;
    n.grid = this;
    el.gridstackNode = n;
    if (this.viewport && !entering && !el.firstChild) return;
    el.classList.add('grid-stack-item');
    let body = !fresh && el.querySelector(':scope > .grid-stack-item-content');
    if (!body) {
      body = document.createElement('div');
      body.className = 'grid-stack-item-content';
      if (el.firstChild) body.append(...el.childNodes);
      el.append(body);
    }
    if (entering || !previous || previous.content !== n.content) {
      if (n.content != null || this.opts.renderCB) (this.opts.renderCB ?? GridStack.renderCB)(body,n);
    }
    if (el.parentElement !== this.el && (!this.viewport || entering)) this.el.append(el);
    el.gridstackContent = body;
    if (n.subGridOpts && !n.subGrid) n.subGrid = GridStack.addGrid(body, n.subGridOpts);
    this.controls(n,fresh);
  }
  controls(n,fresh=false) {
    const el = n.el, o = this.opts;
    for (const k of controls) {
      if (n[k] == null || n[k] === false) { if (!fresh && el.hasAttribute(attr(k))) el.removeAttribute(attr(k)); }
      else el.setAttribute(attr(k), n[k]);
    }
    if (o.staticGrid || o.disableDrag || n.locked) el.setAttribute('gs-no-move','true');
    const handle = fresh ? null : el.querySelector(':scope > .ui-resizable-se');
    if (o.staticGrid || o.disableResize || n.noResize || n.locked) handle?.remove();
    else if (!handle) {
      const grip = document.createElement('div');
      grip.className = 'ui-resizable-handle ui-resizable-se';
      el.append(grip);
    }
  }
  draw(nodes = this.engine.nodes) {
    // Read automatic cell size once, before writing any styles.
    const height = this.getCellHeight(), rows = this.getRow(), cols = this.getColumn();
    if (this.drawnColumn !== cols) this.el.setAttribute('gs-column', cols);
    if (this.drawnRows !== rows) this.el.setAttribute('gs-current-row',rows);
    if (height !== this.drawnHeight || cols !== this.drawnColumn) nodes = this.engine.nodes;
    const logical = Math.max(this.opts.minRow ?? 0, rows) * height;
    const px = this.viewport?this.viewport.extent(logical):logical;
    if (this.drawnPixels !== px) this.el.style.height = px + 'px';
    this.drawnRows = rows;
    this.drawnColumn = cols;
    this.drawnHeight = height;
    this.drawnPixels = px;
    if (this.viewport) this.viewport.render(nodes,height);
    else for (const n of nodes) position(n.el, n, this, height);
  }

  localEdit(old, next) {
    if (this.batch || this.drag || this.layouts.size || !this.engine.patch(old,next)) return false;
    if (old && next) {
      if (!same(old,next)) {
        this.viewport?.track(old,false);
        Object.assign(old,geometry(next));
        this.viewport?.track(old,true);
        this.draw([old]);
        this.emit('change',[old]);
      }
    } else if (next) {
      this.engine.nodes.push(next);
      if (next.id != null) this.ids.add(String(next.id));
      this.mount(next);
      this.viewport?.track(next,true);
      this.draw([next]);
      this.emit('added',[next]);
    } else {
      this.viewport?.track(old,false);
      this.engine.nodes.splice(this.engine.nodes.indexOf(old),1);
      if (old.id != null) this.ids.delete(String(old.id));
      old.subGrid?.destroy(false);
      delete old.el.gridstackNode;
      old.el.remove();
      this.draw([]);
      this.emit('removed',[old]);
    }
    return true;
  }

  // Build virtual records directly into their final storage. No second
  // million-object input array. A failed validation leaves the grid empty.
  loadGenerated(count,make) {
    if(!this.viewport || this.engine.nodes.length || this.batch)throw new Error('Expected an empty virtual grid');
    if(!Number.isInteger(count)||count<0||count>maxWidgets)throw new RangeError('Grid supports at most 5,000,000 widgets');
    const nodes=new Array(count), ids=count>=8192?new VirtualIds(count):new Set();
    const Record=count>=65536 && this.getMode()==='top'?BlockNode:VirtualNode;
    for(let i=0;i<count;i++){
      const item=make(i);
      if(item.el||item.subGridOpts)throw new TypeError('Use load() for elements or nested grids');
      if(item.id!=null){
        const id=String(item.id);
        if(ids.has(id))throw new TypeError('Duplicate widget id '+id);
        ids.add(id);
      }
      nodes[i]=new Record(this,item);
    }
    if(!this.engine.loadVirtual(nodes))return this;
    this.ids=ids;
    this.viewport.rebuild();
    this.draw();
    if(count)this.emit('added',nodes.slice());
    return this;
  }
  load(items, addRemove = true) {
    const current = this.batch ?? this.engine.nodes;
    if (this.viewport && !this.batch && !current.length && addRemove && items.length &&
        !items.some(n=>n.el || n.subGridOpts)) {
      return this.loadGenerated(items.length,i=>items[i]);
    }
    const existing = new Map(current.filter(n => n.id != null).map(n => [String(n.id), n]));
    const nodes = [], seen = new Set();
    for (const item of items) {
      const id = item.id == null ? null : String(item.id);
      if (id !== null && seen.has(id)) throw new TypeError('Duplicate widget id ' + id);
      seen.add(id);
      const old = existing.get(id);
      if (old || addRemove) {
        const merged={...old,...item};
        nodes.push(this.viewport && !merged.el && !merged.subGridOpts ? new VirtualNode(this,merged) : merged);
      }
    }
    if (!addRemove) nodes.push(...current.filter(n => n.id == null || !seen.has(String(n.id))));
    if (addRemove) this.layouts.clear();
    this.commit(nodes);
    return this;
  }
  save(saveContent = true, saveGridOpt = false, callback, column) {
    const savedColumn = column ?? Math.max(this.getColumn(), ...this.layouts.keys());
    const cache = savedColumn === this.getColumn() ? null : this.layouts.get(savedColumn);
    // Expose the projected layout during a drag without copying the board on
    // pointermove. Cancelling discards the projection without an inverse solve.
    const preview = cache ? null : this.drag?.preview();
    const pending = preview && new Map(preview.changes);
    for (const {lane,stop,dy} of preview?.tails??[]) {
      if (!dy) continue;
      for (let i=stop;i<lane.length;i++) {
        const n=lane[i];
        pending.set(n,{...geometry(n),y:n.y+dy});
      }
    }
    const children = this.engine.nodes.map(n => {
      const el=mountedElement(n);
      const {subGrid}=n;
      const item=el?withoutElement(n):withoutGrid(n);
      if (pending?.has(n)) Object.assign(item,geometry(pending.get(n)));
      if (cache?.has(el)) Object.assign(item, cache.get(el));
      if (!saveContent) delete item.content;
      else if (!subGrid && !this.opts.renderCB) {
        if (el?.gridstackContent) item.content = el.gridstackContent.textContent;
      }
      if (subGrid) item.subGridOpts = subGrid.save(saveContent,true,callback);
      callback?.(n,item);
      return item;
    });
    return saveGridOpt ? {...this.opts, column:cache?savedColumn:this.getColumn(), children} : children;
  }
  addWidget(widget = {}) {
    const nodes = this.batch ?? this.engine.nodes;
    const n = {...widget, el:widget.el ?? document.createElement('div')};
    const ids = this.batchIds ?? this.ids;
    if (n.id != null && ids.has(String(n.id))) throw new TypeError('Duplicate widget id ' + n.id);
    if (this.batch) {
      if (n.id != null) ids.add(String(n.id));
      nodes.push(n);
      return n.el;
    }
    if (this.localEdit(null,n)) return n.el;
    return this.commit([...nodes,n], {active:nodes.length}) ? n.el : undefined;
  }
  makeWidget(target, opts = {}) {
    const el = element(target);
    return el.gridstackNode ? el : this.addWidget({...fromDOM(el),...opts,el});
  }
  update(target, opts) {
    const el = element(target), old = el?.gridstackNode;
    if(!el)return this;
    if (old?.grid === this && placementOnly(opts) && this.localEdit(old,{...old,...opts})) return this;
    const nodes = (this.batch ?? this.engine.nodes).slice();
    const active = nodes.findIndex(n => mountedElement(n) === el);
    if (active >= 0) {
      nodes[active] = {...nodes[active],...opts};
      this.commit(nodes,{active});
    }
    return this;
  }
  rotate(target) {
    const n = element(target).gridstackNode;
    return this.update(n.el,{w:n.h,h:n.w,minW:n.minH,minH:n.minW,maxW:n.maxH,maxH:n.maxW});
  }
  removeWidget(target, remove = true, trigger = true) {
    const el = element(target);
    if(!el)return this;
    if (this.batch) {
      const index = this.batch.findIndex(n=>mountedElement(n)===el);
      if (index >= 0) {
        const [item] = this.batch.splice(index,1);
        if (item.id != null) this.batchIds.delete(String(item.id));
      }
      return this;
    }
    if (remove && trigger && el?.gridstackNode?.grid === this && this.localEdit(el.gridstackNode,null)) return this;
    this.commit((this.batch ?? this.engine.nodes).filter(n => mountedElement(n) !== el), {}, {remove,trigger});
    return this;
  }
  removeAll(remove = true, trigger = true) { this.commit([],{}, {remove,trigger}); return this; }
  getGridItems() { return this.engine.nodes.map(n => n.el); }
  getColumn() { return this.engine.column; }
  getRow() { return this.engine.getRow(); }
  getMode() { return this.engine.mode; }
  getMargin() { return this.opts.margin; }
  isAreaEmpty(...args) { return this.engine.isAreaEmpty(...args); }
  willItFit(node) { return this.engine.willItFit(node); }
  cellWidth() { return this.el.offsetWidth / this.getColumn(); }
  getCellHeight() { return parseFloat(this.opts.cellHeight) || this.cellWidth(); }
  getCellFromPixel({left,top}, docRelative = false) {
    const b = this.el.getBoundingClientRect();
    const x = left - (docRelative ? scrollX : 0);
    return {x:Math.floor((this.rtl ? b.right-x : x-b.left) * this.getColumn() / b.width),
      y:Math.floor((top - b.top - (docRelative ? scrollY : 0) + (this.viewport?.offset??0)) / this.getCellHeight())};
  }
  get rtl() { return getComputedStyle(this.el).direction === 'rtl'; }
  cellHeight(value = 'auto') {
    this.opts.cellHeight = value;
    this.el.classList.remove('grid-stack-animate');
    if (this.viewport) this.draw();
    else {
      const height = this.getCellHeight();
      for (const n of this.engine.nodes) {
        n.el.style.top = n.y * height + 'px';
        n.el.style.height = n.h * height + 'px';
      }
      this.drawnHeight = height;
      this.draw([]);
    }
    void this.el.offsetHeight;
    return this.setAnimation();
  }
  margin(value) {
    this.opts.margin = Math.max(0,parseFloat(value) || 0);
    this.el.style.setProperty('--gap', this.opts.margin + 'px');
    return this;
  }
  compact(mode = 'compact') { this.commit(this.engine.nodes.slice(), {mode}); return this; }
  mode(value) {
    this.opts.mode = this.engine.mode = value;
    this.opts.float = value === 'float';
    this.commit(this.engine.nodes.slice());
    return this;
  }
  float(value) { return this.mode(value ? 'float' : 'top'); }
  column(column, layout = 'moveScale') {
    if (column === this.getColumn()) return this;
    const previous = this.getColumn();
    this.layouts.set(previous, new Map(this.engine.nodes.map(n => [n.el, geometry(n)])));
    const cache = this.layouts.get(column);
    const nodes = this.engine.nodes.map(n => ({...n, ...cache?.get(n.el)}));
    const scale = {moveScale:3, move:1, scale:2, none:0, compact:0, list:0}[layout] ?? 3;
    const mode = ['compact','list'].includes(layout) ? layout : this.getMode();
    if (this.commit(nodes,{column, previous:cache ? 0 : previous, scale, mode},{cache:true})) this.layouts.delete(column);
    return this;
  }
  onResize(width = this.el.clientWidth) {
    if (!width || this.drag) return this;
    const rules = this.opts.columnOpts;
    if (rules) {
      const size = rules.breakpointForWindow ? innerWidth : width;
      const bp = rules.breakpoints?.slice().sort((a,b) => a.w-b.w).find(b => size <= b.w);
      const count = rules.columnWidth ? Math.max(1,Math.min(rules.columnMax ?? this.baseColumn, Math.round(size/rules.columnWidth))) : this.baseColumn;
      this.column(bp?.c ?? count, bp?.layout ?? rules.layout);
    }
    if (this.opts.cellHeight === 'auto') this.draw();
    return this;
  }
  movable(el, value) { return this.update(el, {noMove:!value}); }
  resizable(el, value) { return this.update(el, {noResize:!value}); }
  setAnimation(enabled = this.opts.animate) { this.opts.animate = enabled; this.el.classList.toggle('grid-stack-animate',!!enabled); this.el.classList.toggle('grid-pointer-only',enabled==='gesture'); return this; }
  setStatic(value) { return this.updateOptions({staticGrid:value}); }
  enableMove(value) { return this.updateOptions({disableDrag:!value}); }
  enableResize(value) { return this.updateOptions({disableResize:!value}); }
  disable() { this.updateOptions({disableDrag:true, disableResize:true}); this.emit('disable'); return this; }
  enable() { this.updateOptions({disableDrag:false, disableResize:false}); this.emit('enable'); return this; }
  updateOptions(options) {
    Object.assign(this.opts,options);
    if (options.column) this.column(this.baseColumn = options.column);
    if (options.mode) this.mode(options.mode);
    else if (options.float != null) this.float(options.float);
    if (options.maxRow != null) this.engine.maxRow = options.maxRow;
    this.margin(this.opts.margin).setAnimation();
    this.engine.nodes.forEach(n => { if (!this.viewport || mountedElement(n)?.firstChild) this.controls(n); });
    this.draw();
    return this;
  }
  destroy(remove = true) {
    this.cancelDrag();
    this.abort.abort();
    this.observer.disconnect();
    this.viewport?.destroy();
    this.offAll().removeAll(remove,false);
    grids.delete(this);
    delete this.el.gridstack;
    if (remove) this.el.remove();
  }

  start(event) {
    if (this.drag || event.button !== 0 || !event.isPrimary || event.target.closest('button,input,select,a,textarea,[contenteditable]')) return;
    const el = event.target.closest('.grid-stack-item'), n = el?.gridstackNode;
    if (!n || n.grid !== this || n.locked || this.opts.staticGrid) return;
    const resize = !!event.target.closest('.ui-resizable-se');
    if (resize ? this.opts.disableResize || n.noResize : this.opts.disableDrag || n.noMove) return;
    if (!resize && this.opts.handle && !event.target.closest(this.opts.handle)) return;

    const controller = new AbortController(), {signal} = controller;
    const nodes = this.engine.nodes, rows = this.getRow(), viewport=this.viewport;
    const box = this.el.getBoundingClientRect();
    const scale = box.width / this.el.offsetWidth, rtl = this.rtl;
    const scaleY = box.height / this.el.offsetHeight || 1;
    const unitX = this.cellWidth(), unitY = this.getCellHeight();
    const startBox=el.getBoundingClientRect();
    const preview = new DropPreview(el,n,event,startBox,this);
    const kind = resize ? 'resize' : 'drag';
    const ghost = document.createElement('div');
    ghost.className = 'grid-stack-placeholder';
    const scroller=viewport?.host??this.el.parentElement;
    const startScroll=scrollY+scroller.scrollTop+(viewport?.offset??0);
    const sign=rtl?-1:1;
    const offsetX=sign*(rtl?startBox.right-box.right: startBox.left-box.left)/scale-n.x*unitX;
    const offsetY=(startBox.top-box.top)/scaleY-n.y*unitY+(viewport?.offset??0);
    const style=getComputedStyle(this.el);
    const pauseLayout=this.opts.animate===true;
    const duration=this.opts.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches ?
      parseFloat(style.getPropertyValue('--motion-standard')) || 200 : 0;
    const easing=style.getPropertyValue('--motion-ease').trim()||'ease';
    let moving=false, previous, solution, active, resolver;
    const displaced=new Set(), touched=new Set();

    // All proposals start at the drag origin. Never repeatedly displace a
    // neighbor when the pointer rocks back and forth across a cell boundary.
    const solve=target=>{
      if(same(n,target))return {changes:[],rows};
      if(viewport && !this.layouts.size && this.getMode()==='top' && this.engine.settled==='top'){
        if(!resize){
          const other=viewport.exact(target);
          if(other)return {changes:[[n,target],[other,geometry(n)]],swap:other,rows};
        }
        const plan=viewport.lanes?.propose(n,target);
        if(plan)return plan;
      }
      if(!this.layouts.size && this.engine.patch(n,{...n,...target},true))
        return {changes:[[n,target]],isolated:true};
      active??=nodes.indexOf(n);
      // A detached solver keeps cancellation transactional and avoids
      // mutating the scroll index until the drop is accepted.
      resolver??=new GridStackEngine({column:this.getColumn(),mode:this.getMode(),maxRow:this.engine.maxRow});
      const next=nodes.slice();
      next[active]={...n,...target};
      if(!resolver.apply(next,{active,origin:resize?null:n,copy:true}))return null;
      const changes=[];
      for(let i=0;i<next.length;i++){
        if(next[i]!==nodes[i]&&!same(nodes[i],next[i]))changes.push([nodes[i],geometry(next[i])]);
      }
      return {changes,rows:resolver.rows};
    };
    const show=plan=>{
      const reset=new Set(displaced);
      let dest=n;
      for(const [item,r] of plan.changes){
        if(item===n){dest=r;continue;}
        const other=mountedElement(item);
        if(!other?.isConnected)continue;
        reset.delete(other);
        if(duration&&!touched.has(other))other.classList.add('grid-displaced');
        displaced.add(other);
        touched.add(other);
        other.style.translate=sign*(r.x-item.x)*unitX+'px '+(r.y-item.y)*unitY+'px';
      }
      for(const other of reset){
        other.style.translate='0px 0px';
        displaced.delete(other);
      }
      position(ghost,dest,this,unitY);
    };
    const move=e=>{
      if(e.pointerId!==event.pointerId)return;
      const dx=sign*(e.clientX-event.clientX)/scale;
      const dy=(e.clientY-event.clientY+scrollY+scroller.scrollTop+(viewport?.offset??0)-startScroll)/scaleY;
      if(!moving){
        if(Math.hypot(dx,dy)<3)return;
        moving=true;
        this.emit(kind+'start',el);
        // An inherited user-select change on body forces style updates on
        // every mounted widget. Cancel native selection for this drag only.
        document.addEventListener('selectstart',e=>e.preventDefault(),{signal});
        if(pauseLayout)this.el.classList.add('grid-gesture');
        el.gridGlide?.cancel();
        el.classList.add('grid-moving');
        this.el.append(ghost);
      }
      // Follow the pointer in CSS pixels. Only the landing marker snaps.
      if(resize){
        const w=Math.min(this.getColumn()-n.x,n.maxW||Infinity);
        const h=Math.min(10000,n.maxH||Infinity);
        el.style.width=Math.min(w*unitX, Math.max((n.minW||1)*unitX,startBox.width/scale+dx))+'px';
        el.style.height=Math.min(h*unitY,Math.max((n.minH||1)*unitY,startBox.height/scaleY+dy))+'px';
      }else{
        // Hit-test before writing the transform to avoid a synchronous style flush.
        const over=preview.move(e);
        el.style.transform='translate3d('+sign*(dx+offsetX)+'px,'+(dy+offsetY)+'px,0)';
        if(over!==this){ghost.remove();return;}
        if(!ghost.isConnected)this.el.append(ghost);
      }
      const target=this.engine.gesture(n,dx,dy,unitX,unitY,resize);
      if(previous&&same(previous,target))return;
      previous=target;
      const plan=solve(target);
      if(plan){
        solution=plan;
        show(plan);
      }else if(!solution)position(ghost,n,this,unitY);
      this.emit(kind,el);
    };
    const finish=(e,cancel=false)=>{
      if(e&&e.pointerId!==event.pointerId)return;
      controller.abort();
      this.drag=null;
      if(!moving)return;
      const transfer=!cancel&&preview.grid;
      const accept=!cancel&&!transfer&&(resize||this.el.contains(document.elementFromPoint(e.clientX,e.clientY)));
      const plan=accept?solution:null;
      // Capture the current interpolated positions, including any neighbors
      // still travelling back to their origins. Batch reads before writes.
      const movingEls=[el,...touched];
      const rects=duration?movingEls.map(item=>item.getBoundingClientRect()):[];
      ghost.remove();
      preview.clear();
      if(pauseLayout)this.el.classList.replace('grid-gesture','grid-settling');
      el.style.transform='';
      el.classList.remove('grid-moving');
      for(const other of movingEls){
        other.gridGlide?.cancel();
        other.classList.remove('grid-displaced');
        other.style.translate='';
      }
      const changed=[];
      if(plan?.changes.length){
        const before=this.layouts.size?new Map(nodes.map(item=>[item.el,geometry(item)])):null;
        if(plan.isolated){
          if(!this.engine.patch(n,{...n,...plan.changes[0][1]}))throw Error('Stale pointer transaction');
          plan.rows=this.engine.rows;
        }
        if(plan.swap&&viewport.lanes)viewport.lanes.swap(n,plan.swap);
        else if(!plan.tails)viewport?.useBands();
        for(const [item,r] of plan.changes){
          if(same(item,r))continue;
          if(viewport&&!viewport.lanes)viewport.track(item,false);
          Object.assign(item,geometry(r));
          if(viewport&&!viewport.lanes)viewport.track(item,true);
          changed.push(item);
        }
        if(plan.tails)viewport.lanes.commit(plan,changed);
        else if(!plan.swap&&!plan.isolated)this.engine.invalidate();
        this.engine.rows=plan.rows;
        if(before)this.syncLayouts(nodes,before,[],active);
      }
      if(plan?.swap&&viewport && changed.every(item=>mountedElement(item)?.isConnected)) {
        for(const item of changed)position(item.el,item,this,unitY);
      }else this.draw(changed.length ? (viewport?this.engine.nodes:changed) : [n]);
      if(transfer&&preview.drop())this.removeWidget(el);
      if(duration){
        const ends=movingEls.map(item=>item.getBoundingClientRect());
        for(let i=0;i<ends.length;i++){
          const item=movingEls[i],from=rects[i],to=ends[i];
          if(!to.width||!to.height)continue;
          const x=(from.left-to.left)/scale,y=(from.top-to.top)/scaleY;
          if(Math.abs(x)+Math.abs(y)+Math.abs(from.width-to.width)+Math.abs(from.height-to.height)<.5)continue;
          const start={transform:'translate3d('+x+'px,'+y+'px,0)'};
          const end={transform:'translate3d(0,0,0)'};
          if(resize&&item===el){
            start.width=from.width/scale+'px';start.height=from.height/scaleY+'px';
            end.width=to.width/scale+'px';end.height=to.height/scaleY+'px';
            if(rtl)start.transform='none';
          }
          const glide=item.gridGlide=item.animate([start,end],{duration,easing});
          glide.onfinish=glide.oncancel=()=>{
            if(item.gridGlide===glide)delete item.gridGlide;
          };
        }
      }
      if(pauseLayout)this.el.classList.remove('grid-settling');
      if(changed.length)this.emitChanges(changed,plan.blocks);
      this.emit(kind+'stop',el);
    };
    this.drag = {cancel:() => finish(null,true),preview:()=>ghost.isConnected?solution:null};
    window.addEventListener('pointermove',move,{signal});
    window.addEventListener('pointerup',e => finish(e),{signal});
    window.addEventListener('pointercancel',e => finish(e,true),{signal});
    window.addEventListener('blur',this.drag.cancel,{signal});
    window.addEventListener('keydown',e => { if (e.key === 'Escape') this.cancelDrag(); },{signal});
  }
  cancelDrag() { this.drag?.cancel(); return this; }
}

// Shared preview for toolbar clones and transfers between two grids.
// The grab offset stays in viewport pixels even across transformed parents.
class DropPreview {
  constructor(el, widget, event, box, source) {
    this.el = el;
    this.source = source;
    this.widget = widget;
    this.x = event.clientX - box.left;
    this.y = event.clientY - box.top;
    this.ghost = document.createElement('div');
    this.ghost.className = 'grid-stack-placeholder';
  }
  clear() { this.ghost.remove(); }
  move(event) {
    const hit = document.elementFromPoint(event.clientX,event.clientY);
    const grid = hit?.closest('.grid-stack')?.gridstack;
    this.grid = null;
    const accept = grid?.opts.acceptWidgets;
    if (!accept || grid === this.source || grid.opts.staticGrid || this.el.contains(grid.el) ||
        !(typeof accept === 'function' ? accept(this.el) : accept === true || this.el.matches(accept)) ||
        grid.engine.nodes.some(n => n.id != null && n.id === this.widget.id)) {
      this.clear();
      return grid;
    }
    const box = grid.el.getBoundingClientRect();
    const scaleY = box.height / grid.el.offsetHeight || 1;
    const pos = grid.engine.drop(this.widget, event.clientX-this.x-box.left, event.clientY-this.y-box.top+(grid.viewport?.offset??0)*scaleY,
      box.width / grid.getColumn(), grid.getCellHeight()*scaleY, grid.rtl);
    const {grid:source,el,subGrid,...item} = this.widget;
    this.item = {...item,...pos};
    if (!grid.willItFit(this.item)) { this.clear(); return grid; }
    this.grid = grid;
    if (this.ghost.parentElement !== grid.el) grid.el.append(this.ghost);
    position(this.ghost, pos, grid);
    return grid;
  }
  drop() {
    const added = this.grid?.addWidget(this.item);
    if (added) this.grid.emit('dropped',this.source ? this.widget : undefined,added.gridstackNode);
    return added;
  }
}
