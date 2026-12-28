import {execFileSync} from 'node:child_process';
import {copyFile,mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';

const {name,version}=JSON.parse(await readFile('package.json','utf8'));
const dir='dist/package';
await mkdir(dir,{recursive:true});
const files=['index.js','gridstack.css','README.md','LICENSE'];
for(const path of ['dist/index.js','dist/gridstack.css','package/README.md','LICENSE']){
  await copyFile(path,dir+'/'+path.split('/').at(-1));
}
await writeFile(dir+'/package.json',JSON.stringify({
  name,version,type:'module',license:'MIT',homepage:'https://hemogrid.dev/docs.html',
  description:'Draggable, resizable browser grids with the Blood WebAssembly layout engine.',
  main:'./index.js',exports:{'.':'./index.js','./gridstack.css':'./gridstack.css'},
  sideEffects:['./gridstack.css'],files
},null,2)+'\n');
const [pkg]=JSON.parse(execFileSync('npm',['pack','--json','--ignore-scripts','--pack-destination',resolve('dist')],{
  cwd:dir,encoding:'utf8',env:{...process.env,npm_config_cache:resolve('.cache/npm')}
}));
const path='web/'+pkg.filename;
const archive=await readFile('dist/'+pkg.filename);
const prior=await readFile(path).catch(e=>{if(e.code!=='ENOENT')throw e;});
if(prior&&!prior.equals(archive))throw Error('Release already exists. Bump the package version before replacing '+path);
if(!prior)await writeFile(path,archive);
console.log(path,pkg.size,'bytes',pkg.integrity);
