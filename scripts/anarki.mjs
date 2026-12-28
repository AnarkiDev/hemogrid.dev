import {readFile,copyFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
import assert from 'node:assert/strict';

const require=createRequire(import.meta.url);
const kit=dirname(require.resolve('@anarkidev/design/package.json'));
const {version}=require('@anarkidev/design/package.json');
assert.equal(version,'0.7.1');
assert.equal(require('../package-lock.json').packages['node_modules/@anarkidev/design'].version,version);
const files=['ui.css','forms.css','ui.js','templates.css','hemograph/product.css','archivo.woff2','archivo-license.txt'];
for(const file of files){
  const source=join(kit,'kit/public',file);
  const target='web/'+file.split('/').at(-1);
  if(process.argv.includes('--sync'))await copyFile(source,target);
  assert.ok((await readFile(source)).equals(await readFile(target)),target+' differs from Anarki '+version);
}
console.log('Anarki',version,'styles, controls, Archivo and license match the installed kit');
