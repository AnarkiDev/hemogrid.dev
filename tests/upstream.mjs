import {createServer} from 'node:http';
import {readFile,mkdir,copyFile,readdir,writeFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {extname} from 'node:path';

const capture = process.argv.includes('--capture-log');
const baseline = process.argv.includes('--baseline');
console.log(baseline ? 'GridStack 14.1.2' : 'Hemogrid', capture ? 'with fixture console.log capture' : 'original fixtures');
const ref = '.reference/gridstack';
const dir = '.cache/upstream';
await mkdir(dir,{recursive:true});
for (const name of await readdir(ref+'/e2e')) {
  if (name.endsWith('.spec.ts')) await copyFile(ref+'/e2e/'+name,dir+'/'+name);
}
// Serve the reference fixtures with the locally built CSS and classic bundle.
const files = new Set(['/dist/gridstack.css','/dist/gridstack-all.js','/demo/demo.css',
  '/e2e/fixtures/gridstack-with-height.html','/spec/e2e/html/1017-items-no-x-y-for-autoPosition.html']);
const server = createServer(async (req,res)=>{
  const path = new URL(req.url,'http://localhost').pathname;
  if (!files.has(path)) { res.writeHead(404); res.end(); return; }
  let body = await readFile((path.startsWith('/dist/')?(baseline?'node_modules/gridstack':'.'):ref)+path);
  // This fixture logs drag events with console.log but only records errors
  // and warnings. Optional instrumentation does not change any assertions.
  if (capture && path.endsWith('gridstack-with-height.html')) {
    body = body.toString().replace('const consoleMessages = [];', `const consoleMessages = [];
      const log = console.log.bind(console);
      console.log = (...args) => { logMessage('log', args.join(' ')); log(...args); };`);
  }
  res.writeHead(200,{'Content-Type':{'.css':'text/css','.js':'text/javascript','.html':'text/html'}[extname(path)]});
  res.end(body);
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const config = {testDir:'.',outputDir:'./results',use:{baseURL:'http://127.0.0.1:'+server.address().port},
  timeout:15000,workers:3,reporter:'list'};
await writeFile(dir+'/playwright.config.cjs','module.exports = '+JSON.stringify(config));
if (baseline) {
  await mkdir(dir+'/dist',{recursive:true});
  for (const name of ['gridstack.css','gridstack-all.js']) await copyFile('node_modules/gridstack/dist/'+name,dir+'/dist/'+name);
}
const child = spawn(process.execPath,[process.cwd()+'/node_modules/@playwright/test/cli.js','test','--config',baseline?'playwright.config.cjs':dir+'/playwright.config.cjs', ...process.argv.slice(2).filter(a=>!['--capture-log','--baseline'].includes(a))],{cwd:baseline?dir:'.',stdio:'inherit'});
child.on('exit',code=>{server.close();process.exitCode=code??1;});
