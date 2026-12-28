import {execFile} from 'node:child_process';
import {createHash} from 'node:crypto';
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
  const [command,pinned,prompt]=await page.locator('#installation pre').allTextContents();
  assert.equal(command,'npm install https://hemogrid.dev');
  assert.equal(pinned,command+archive);
  assert.ok(prompt.split('\n').includes(command));
  assert.equal(prompt,await page.locator('#agent-body').textContent());
  for(const headers of [{'user-agent':'npm/11'},{'pacote-req-type':'tarball'}]){
    for(const method of ['GET','HEAD']){
      const response=await fetch(origin+'/?check=install',{headers,method,redirect:'manual'});
      assert.equal(response.status,302);
      assert.equal(new URL(response.headers.get('location'),origin).href,origin+'/latest.tgz');
      await response.body?.cancel();
    }
  }
  for(const agent of ['Mozilla/5.0','Twitterbot/1.0']){
    const home=await fetch(origin,{headers:{'user-agent':agent},redirect:'error'});
    assert.equal(home.status,200);
    assert.ok((await home.text()).includes('og:image'));
  }
  const expected=await readFile('web'+archive);
  for(const suffix of ['/latest.tgz',archive]){
    const response=await fetch(origin+suffix,{headers:{'user-agent':'npm/11'},redirect:'error'});
    assert.equal(response.status,200);
    assert.ok(Buffer.from(await response.arrayBuffer()).equals(expected),suffix+' must match the stable release');
  }
  console.log('PASS npm and pacote routing, browser, preview and both archive URLs');
  const [markup,setup,resize]=await page.locator('#integration pre').allTextContents();
  await writeFile(join(cwd,'package.json'),'{"name":"hemogrid-test","private":true,"type":"module"}');
  const source=origin;
  const config=join(cwd,'empty.npmrc');
  await writeFile(config,'');
  const {stdout}=await promisify(execFile)('npm',['install',source,'--ignore-scripts'],{cwd,env:{...process.env,npm_config_userconfig:config,
    npm_config_cache:join(cwd,'.npm'),npm_config_audit:'false',npm_config_fund:'false'}});
  console.log('npm install',source,stdout.trim());
  const lock=JSON.parse(await readFile(join(cwd,'package-lock.json'),'utf8'));
  const pkg=lock.packages['node_modules/hemogrid'];
  assert.equal(pkg.version,version);
  assert.equal(pkg.resolved,source);
  assert.equal(lock.packages[''].dependencies.hemogrid,source);
  // Some npm versions omit integrity for redirects. Check installed bytes independently.
  if(pkg.integrity) assert.equal(pkg.integrity,'sha512-'+createHash('sha512').update(expected).digest('base64'));
  for(const file of ['index.js','gridstack.css']){
    const {stdout}=await promisify(execFile)('tar',['-xOzf','web'+archive,'package/'+file],{encoding:'buffer'});
    assert.ok(stdout.equals(await readFile(join(cwd,'node_modules/hemogrid',file))),file);
  }
  const installed=JSON.parse(await readFile(join(cwd,'node_modules/hemogrid/package.json'),'utf8'));
  assert.equal(installed.name,name);
  assert.equal(installed.version,version);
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
