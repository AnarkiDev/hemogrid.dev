import {build} from 'esbuild';
import {copyFile, readFile} from 'node:fs/promises';

// A classic script for existing GridStack pages that call init synchronously.
// The ESM version streams the separate Wasm file instead.
const binary = await readFile('web/hemogrid.wasm','base64');
await build({
  entryPoints:['web/gridstack.js'],
  bundle:true, minify:true, format:'iife', globalName:'Hemogrid',
  outfile:'dist/gridstack-all.js',
  footer:{js:'window.GridStack = Hemogrid.GridStack;'},
  plugins:[{
    name:'inline-blood',
    setup(build) {
      build.onLoad({filter:/\/wasm\.js$/}, () => ({
        contents:`const bytes = Uint8Array.from(atob("${binary}"), c=>c.charCodeAt(0));
          export default new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports;`
      }));
    }
  }]
});
await copyFile('web/gridstack.css','dist/gridstack.css');
