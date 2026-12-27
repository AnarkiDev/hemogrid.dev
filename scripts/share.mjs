// Render the product itself into the 1200 × 630 Anarki social format.
// The layout below is only used during capture. No share page ships.
import {chromium} from 'playwright';
import {serve} from './serve.mjs';
import assert from 'node:assert/strict';

const server=await serve();
let browser;
try {
  browser=await chromium.launch();
  const page=await browser.newPage({viewport:{width:1200,height:630},reducedMotion:'reduce'});
  await page.goto('http://127.0.0.1:'+server.address().port);
  await page.waitForSelector('#play [gs-id="6"] .a-card');
  await page.addStyleTag({content:`
    .hg {overflow:hidden}
    .hg > header,footer,.tools,.caption,.jump,#engine,#benchmarks > * {display:none}
    .hero {padding:125px 100px 0}
    .hg h1 {font-size:150px}
    .intro {position:absolute;inset:294px 0 auto;justify-content:center;margin:0}
    .intro p {font:var(--type-metric);font-size:34px;line-height:42px}
    #charts {position:absolute;top:377px;left:106px;width:988px;padding:0;
      transform:rotate(-4.08deg);transform-origin:50% 75px}
    .hg #plot {margin:0;width:100%;height:300px;overflow:hidden}
    #play [gs-y="2"],#play [gs-y="3"] {display:none}
    #benchmarks {position:absolute;inset:auto 0 0;height:126px;margin:0;padding:0;
      clip-path:polygon(0 var(--shape-slope),100% 0,100% 100%,0 100%)}
  `});
  await page.evaluate(async()=>{
    await document.fonts.ready;
    if(!Array.from(document.fonts).some(f=>f.family==='Archivo'&&f.status==='loaded'))throw Error('Missing Archivo');
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  });
  assert.equal(await page.locator('#play .a-card:visible').count(),6);
  await page.screenshot({path:'web/hemogrid-share.png'});
} finally {
  await browser?.close();
  server.close();
}
