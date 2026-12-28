import {execFile} from 'node:child_process';
import {mkdtemp,readFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {promisify} from 'node:util';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {serve} from '../scripts/serve.mjs';
import {drag} from './browser.mjs';

const live=process.argv.includes('--live');
const cwd=await mkdtemp(join(tmpdir(),'hemogrid-consumer-'));
const server=live?null:await serve();
const origin=live?'https://hemogrid.dev':'http://127.0.0.1:'+server.address().port;
const {name,version}=JSON.parse(await readFile('package.json','utf8'));
const archive='/'+name+'-'+version+'.tgz';
const browser=await chromium.launch();
try{
  const page=await browser.newPage({reducedMotion:'reduce'});
  page.setDefaultTimeout(7500);
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  const response=await page.goto(origin+'/docs.html');
  assert.equal(response.status(),200);
  assert.ok((await response.body()).equals(await readFile('web/docs.html')));
  const command=await page.locator('#installation pre').first().textContent();
  assert.equal(command,'npm install https://hemogrid.dev'+archive);
  const [markup,setup,resize]=await page.locator('#integration pre').allTextContents();
  await writeFile(join(cwd,'package.json'),'{"name":"hemogrid-test","private":true,"type":"module"}');
  const source=origin+archive;
  const {stdout}=await promisify(execFile)('npm',['install',source],{cwd,env:{...process.env,
    npm_config_cache:join(cwd,'.npm'),npm_config_audit:'false',npm_config_fund:'false'}});
  console.log('npm install',source,stdout.trim());
  const lock=JSON.parse(await readFile(join(cwd,'package-lock.json'),'utf8'));
  const pkg=lock.packages['node_modules/hemogrid'];
  assert.equal(pkg.version,version);
  assert.equal(pkg.resolved,source);
  assert.equal(lock.packages[''].dependencies.hemogrid,source);
  const remote=await fetch(source);
  assert.ok(Buffer.from(await remote.arrayBuffer()).equals(await readFile('web'+archive)));
  assert.equal(Object.keys(lock.packages).length,2);
  // Bundle exactly the snippets the user can copy, with a tiny chart adapter.
  const adapter=`
    window.grid=grid;
    window.calls=0;
    const host=document.querySelector('#sales-chart');
    const salesChart={resize(){
      window.calls++;
      window.width=host.clientWidth;
      window.height=host.clientHeight;
    }};
  `;
  await writeFile(join(cwd,'main.js'),setup+'\n'+adapter+'\n'+resize+'\nwindow.stopWatching=stop;');
  const bundle=await build({absWorkingDir:cwd,entryPoints:['main.js'],outfile:'app.js',bundle:true,write:false});
  assert.equal(bundle.outputFiles.length,2);
  const asset=suffix=>bundle.outputFiles.find(f=>f.path.endsWith(suffix)).text;
  await page.goto('about:blank');
  await page.setContent('<!doctype html><style>'+asset('.css')+'</style>'+markup);
  await page.addScriptTag({content:asset('.js')});
  await page.waitForFunction(()=>window.width>0 && window.height>0);
  assert.equal(await page.evaluate(()=>grid.getGridItems().length),2);
  await page.evaluate(()=>window.initial=grid.save(false));
  const unit=await page.evaluate(()=>grid.cellWidth());
  const first='[gs-id="sales"]';
  await drag(page,first+' h3',unit*6,0);
  assert.equal(await page.getAttribute(first,'gs-x'),'6');
  await drag(page,first+' .ui-resizable-se',-unit,80);
  assert.equal(await page.getAttribute(first,'gs-w'),'5');
  await page.waitForFunction(()=>window.calls>1 && window.height>300);
  await page.evaluate(()=>{grid.load(window.initial,false);});
  assert.equal(await page.getAttribute(first,'gs-x'),'0');
  assert.equal(await page.locator('#sales-chart').count(),1);
  await page.setViewportSize({width:375,height:812});
  await page.waitForFunction(()=>grid.getColumn()===1);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),375);
  await page.evaluate(()=>{stopWatching();grid.destroy(false);});
  assert.equal(await page.locator('#dashboard').count(),1);
  assert.deepEqual(errors,[]);
  console.log('PASS isolated app, lockfile, CSS, embedded Wasm, chart drag, resize observer, restore, mobile stacking and teardown');
}finally{
  await browser.close();
  server?.close();
}
