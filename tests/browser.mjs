import {chromium} from 'playwright';
import {serve} from '../scripts/serve.mjs';
import assert from 'node:assert/strict';

export async function run(test) {
  const server = await serve();
  const url = 'http://127.0.0.1:'+server.address().port;
  let browser;
  try {
    browser = await chromium.launch();
    const context = await browser.newContext({viewport:{width:1440,height:1000}});
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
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
    server.close();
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
