import {resolve4} from 'node:dns/promises';
import {get} from 'node:https';
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {isIPv4} from 'node:net';

const domain='hemogrid.dev';
const host=process.env.HEMOGRID_IP || (await resolve4(domain))[0];
if(!isIPv4(host))throw Error('Use an IPv4 address for HEMOGRID_IP');
const files=['hemogrid.wasm','engine.js','gridstack.js','gridstack.css','lanes.js','viewport.js','boards.js','wasm.js','style.css','product.css','templates.css','ui.css','forms.css','performance.html','performance.js',
  'index.html','product.js','editor.html','widgets.js','demo.js','ui.js','archivo.woff2','agent.js','benchmark-motion.js'];
for(const file of files){
  const res=await new Promise((resolve,reject)=>{
    get({host,servername:domain,headers:{Host:domain},path:'/'+file},resolve).on('error',reject);
  });
  const chunks=[];
  for await(const chunk of res)chunks.push(chunk);
  const bytes=Buffer.concat(chunks);
  if(res.statusCode!==200 || !bytes.equals(readFileSync('web/'+file)))throw Error('Production '+file+' differs from checkout');
  if(file==='hemogrid.wasm')writeFileSync('.cache/live.wasm',bytes);
}
const revision=execFileSync('git',['log','-1','--format=%h','--',...files.map(f=>'web/'+f)],{encoding:'utf8'}).trim();
writeFileSync((process.env.BENCH_DIR??'benchmarks/live')+'/build.json',JSON.stringify({origin:'https://'+domain,revision,files},null,2)+'\n');
console.log('Verified',files.length,'production assets over HTTPS for engine',revision);
