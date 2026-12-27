import {run} from './browser.mjs';

await run(async ({page,url}) => {
  await page.goto(url+'/editor.html');
  await page.waitForSelector('.summary');
  await page.evaluate(()=>document.fonts.ready);
  for (const [label,width,height] of [['desktop',1440,1000],['tablet',800,920],['mobile',390,844]]) {
    await page.setViewportSize({width,height});
    await page.waitForTimeout(300);
    await page.screenshot({path:'.cache/'+label+'.png',fullPage:true});
  }
});

await run(async ({page,url})=>{
  await page.goto(url+'/performance.html');
  await page.waitForSelector('#results tbody tr');
  await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({path:'.cache/performance.png'});
  await page.click('#jump');
  await page.waitForSelector('[gs-id="100000"]');
  await page.click('[data-set="solver"]');
  await page.selectOption('#size','100000',{force:true});
  await page.selectOption('#metric','p95',{force:true});
  await page.click('[data-set="interactions"]');
  await page.selectOption('#amount','1000',{force:true});
  await page.selectOption('#shape','Mixed widths',{force:true});
  await page.click('#reload');
  await page.goto(url+'/performance.html');
  await page.setViewportSize({width:390,height:844});
  await page.reload();
  await page.waitForSelector('#results tbody tr');
  await page.screenshot({path:'.cache/performance-mobile.png'});
});
