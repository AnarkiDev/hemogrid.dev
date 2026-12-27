import {chromium} from 'playwright';
import {serve} from '../scripts/serve.mjs';
import assert from 'node:assert/strict';
import {lookup,resolve4} from 'node:dns/promises';
import {mkdirSync} from 'node:fs';

export const live=process.env.HEMOGRID_LIVE==='1';
export const outputDir=process.env.BENCH_DIR??(live?'benchmarks/live':'benchmarks');
mkdirSync(outputDir,{recursive:true});
const production='https://hemogrid.dev';
const fixtureFiles={
  '/fixture.html':'web/fixture.html',
  '/baseline.js':'node_modules/gridstack/dist/gridstack-all.js',
  '/baseline.css':'node_modules/gridstack/dist/gridstack.min.css',
  '/initial.js':'.reference/initial/gridstack-all.js',
  '/initial.css':'.reference/initial/gridstack.css'
};

export async function run(test) {
  const server = live?null:await serve();
  const url = live?production:'http://127.0.0.1:'+server.address().port;
  let browser;
  try {
    const args=[];
    if(live){
      console.log('Production target',url);
      let ip=process.env.HEMOGRID_IP;
      if(!ip)try{await lookup('hemogrid.dev');}
      catch{[ip]=await resolve4('hemogrid.dev');}
      if(ip){
        console.log('Using DNS A record',ip,'with HTTPS verification');
        args.push('--host-resolver-rules=MAP hemogrid.dev '+ip);
      }
    }
    browser = await chromium.launch({args});
    const context = await browser.newContext({viewport:{width:1440,height:1000}});
    const page = await context.newPage();
    if(live){
      // Only supply unpublished test markup and reference bundles. Production
      // HTML, JS, CSS and Wasm always come from the public origin.
      for(const [path,file] of Object.entries(fixtureFiles)){
        await context.route(u=>u.origin===production && u.pathname===path,
          route=>route.fulfill({path:file,headers:{'Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp'}}));
      }
    }
    page.setDefaultTimeout(live?20000:5000);
    const errors = [];
    page.on('pageerror',e => { console.error(e); errors.push(e.message); });
    page.on('response',r => { if (!r.ok()) errors.push(r.status()+' '+r.url()); });
    const fixture = async baseline => {
      await page.goto(url+'/fixture.html'+(baseline?'?baseline':''));
      await page.waitForFunction(() => window.ready);
    };
    await test({browser,page,fixture,url});
    assert.deepEqual(errors,[]);
  } finally {
    await browser?.close();
    server?.close();
  }
}

export async function drag(page,selector,dx,dy,cancel=false) {
  const b = await page.locator(selector).first().boundingBox();
  assert.ok(b,selector);
  const x = b.x+b.width/2, y = b.y+b.height/2;
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.mouse.move(x+dx,y+dy,{steps:8});
  if (cancel) await page.keyboard.press('Escape');
  await page.mouse.up();
}
export function check(nodes,columns) {
  for (const [i,a] of nodes.entries()) {
    assert.ok(a.x>=0 && a.y>=0 && a.w>0 && a.h>0 && a.x+a.w<=columns,JSON.stringify(a));
    for (const b of nodes.slice(i+1)) {
      assert.ok(a.x+a.w<=b.x || b.x+b.w<=a.x || a.y+a.h<=b.y || b.y+b.h<=a.y,'collision '+JSON.stringify([a,b]));
    }
  }
}
