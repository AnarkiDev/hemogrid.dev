import {build} from 'esbuild';
import {copyFile,readFile} from 'node:fs/promises';

// Embed the compiled solver so both distributable builds work without a
// separate Wasm URL, loader or top-level await in the consuming application.
const binary=await readFile('web/hemogrid.wasm','base64');
const options={
  entryPoints:['web/gridstack.js'],
  bundle:true, minify:true,
  plugins:[{
    name:'inline-blood',
    setup(build) {
      build.onLoad({filter:/\/wasm\.js$/}, () => ({
        contents:`const bytes = Uint8Array.from(atob("${binary}"), c=>c.charCodeAt(0));
          export default new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports;`
      }));
    }
  }]
};
await build({...options,format:'iife',globalName:'Hemogrid',outfile:'dist/gridstack-all.js',
  footer:{js:'window.GridStack = Hemogrid.GridStack;'}});
await build({...options,format:'esm',outfile:'dist/index.js'});
await copyFile('web/gridstack.css','dist/gridstack.css');
