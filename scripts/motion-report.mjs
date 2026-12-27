import {readFileSync,writeFileSync} from 'node:fs';
const read=name=>JSON.parse(readFileSync('benchmarks/'+name+'.json','utf8'));
const current=read('motion'),before=read('motion-before');
const mixed=read('motion-mixed'),sustained=read('motion-sustained');
const compare=[...current.results].reverse().concat(before.results);
if(compare.map(r=>r.size).join()!=='1000000,500000,250000,100000,100000')throw Error('Missing workload');
if(sustained.results.map(r=>r.size).join()!=='500000,1000000')throw Error('Missing repeated workload');
if(mixed.results.map(r=>r.size).join()!=='100000,1000000')throw Error('Missing mixed workload');
const groups=[['Before',before],['Uniform',current],['Mixed',mixed],['Repeated',sustained]];
const lines=[
  '# Pointer motion and memory',
  '',
  'Measured on '+current.cpu+' in headless Chromium '+current.chromium+' at 1440 × 1000. These timings describe this machine and workload. The comparison uses the previous Hemogrid build at 100,000 widgets. The original GridStack comparison is in the [earlier study](STUDY.md).',
  '',
  '## Frame pacing',
  '',
  'Times are milliseconds. Input p95 measures synchronous pointermove handling. Gap p95 and worst gap measure the interval between consecutive animation callbacks. Late counts intervals over 25 ms. Moving counts visible changes in left position or width greater than 0.1 CSS pixels between samples for each trial. Release is the longest time from pointerup to the next callback.',
  '',
  '| Layout | Widgets | Action | FPS | Input p95 | Gap p95 | Worst gap | Late | Moving | Release |',
  '| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | --- | ---: |'
];
const num=n=>n.toLocaleString('en-US');
const table=(...row)=>lines.push('| '+row.join(' | ')+' |');
for(const [name,data] of groups)for(const r of data.results)for(const row of r.rows){
  table(name,num(r.size),row.action,row.fps.toFixed(1),row.handler95.toFixed(2),row.p95.toFixed(2),row.max.toFixed(2),row.over25,row.changes.join(' / '),Math.max(...row.traces.map(t=>t.release)).toFixed(2));
}
lines.push('','## Load and memory','','Pairs show the first requested load and the final resize followed by a jump to the last widget. Each snapshot follows forced garbage collection. A fresh page per size initially loads the default 100k grid. The median reload includes clearing, generating records, layout and a synchronous browser layout read. Mixed samples scroll to the middle after timing reload.','',
  '| Layout | Widgets | Reload ms | DOM nodes | JS MiB | Embedder MiB | Wasm MiB |',
  '| --- | ---: | ---: | ---: | ---: | ---: | ---: |');
for(const [name,data] of groups)for(const r of data.results){
  const pair=(prop,fmt=n=>(n/1048576).toFixed(2))=>[r.loaded,r.after].map(m=>fmt(m[prop])).join(' → ');
  const reload=r.rows.flatMap(row=>row.traces.map(t=>t.reload)).filter(ms=>ms!=null).sort((a,b)=>a-b);
  table(name,num(r.size),reload[Math.floor(reload.length/2)].toFixed(1),pair('nodes',num),pair('usedSize'),pair('embedderHeapUsedSize'),pair('wasmBytes'));
}
lines.push('',
  'DOM counts cover the page, including retained detached elements. Chromium DevTools reports V8 used heap and an estimate of embedder heap separately. Wasm is allocated linear memory capacity. These measures exclude parts of the browser and GPU, can overlap and should not be summed as process memory. They do not measure peak allocations or a full traversal of every row.',
  '',
  '## Method',
  '',
  '- Playwright sends mouse down, 36 sequential moves and mouse up on the live page. Uniform, mixed and previous-build trials reload the layout before each of three trials per action. Repeated trials load only once and perform three round trips per action on the same board, including shrinking and reversing both swaps. The harness verifies the entire board between gestures. The script checks every input count, final geometry, swap identity, board bounds and occupied cells. The last widget must mount at the bottom.',
  '- Uniform trials start on row one. Mixed trials start halfway down and every fifth widget spans two columns. Both use a 12-column virtual grid. Drag crosses six columns in a row. Reorder crosses four rows and four columns, or six columns on mixed grids. Resize uses the southeast handle to grow by three columns and one row.',
  '- FPS divides the number of callback intervals by their combined elapsed time, from the first requestAnimationFrame callback after press through the first after release. Callback cadence can exceed 60 on short runs. It cannot prove hardware presentation rate or input-to-photon latency. A high average can hide a stalled frame or a resize edge that jumps by whole cells.',
  '- The release measurement excludes the rest of the 200 ms easing. The separate glide test checks the actual neighbor transition, Anarki timing, interruption, cancellation, live readings and reduced motion.',
  '',
  '## Scaling limits',
  '',
  'Hemogrid validates packed input in 4,096-record chunks, creates widget elements on demand and solves only the affected rows when the remaining column stacks can move together. Exact occupied swaps use the local index. The original resize path updated every affected record on release. The production study covers grouped updates. Distant irregular edits, locks and unsupported layouts can require a full solve. Accessing every element or traversing every row increases retained memory.',
  '',
  'Run `npm run build`, `npm run motion`, `npm run motion -- --mixed`, `npm run motion -- --sustained` and `npm run motion-report` in order. Run `npm run glide` and `npm run lanes` for regression checks. The archived before run used the local pre-change snapshot with `--before`.',
  '',
  '[Harness](../tests/motion.mjs) · [Before traces](motion-before.json) · [Uniform traces](motion.json) · [Mixed traces](motion-mixed.json) · [Repeated traces](motion-sustained.json)',
  '');
writeFileSync('benchmarks/MOTION.md',lines.join('\n'));
