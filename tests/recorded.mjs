import {run} from './browser.mjs';
import {motion} from '../web/motion.js';
import assert from 'node:assert/strict';

await run(async({page,url})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(url+'/performance.html#motion');
  await page.waitForSelector('#traces tr');
  const section=page.locator('#motion');
  for(const width of [375,768,1440]){
    await page.setViewportSize({width,height:900});
    for(const workload of ['Uniform','Mixed','Repeated']){
      await section.getByRole('button',{name:workload,exact:true}).press('Space');
      const group=section.locator('.a-segments').last();
      const samples=motion.filter(r=>r.workload===workload);
      assert.equal(await group.locator('button:enabled').count(),samples.length);
      assert.equal(await group.locator('[aria-pressed=true]').textContent(),'5M');
      for(const sample of samples){
        const label=sample.previous?'Before':sample.size>=1000000?sample.size/1000000+'M':sample.size/1000+'k';
        const option=group.getByRole('button',{name:label,exact:true});
        await option.press('Enter');
        assert.equal(await option.getAttribute('aria-pressed'),'true');
        assert.equal(await group.locator('[aria-pressed=true]').count(),1);
        assert.ok((await section.locator('#sample').textContent()).startsWith(
          sample.size.toLocaleString('en-US')+' widgets · '+(sample.previous?'Previous':'Current')));
        const cells=await section.locator('#traces td').allTextContents();
        assert.deepEqual(cells,sample.rows.flatMap(r=>[
          r.action,r.fps.toFixed(1),...[r.p95,r.max,r.handler95,r.commit].map(v=>v.toFixed(2)),
          r.over25+' / '+r.intervals
        ]));
        assert.ok((await section.locator('#memory').textContent()).includes((sample.loaded.usedSize/1048576).toFixed(1)+' MiB'));
      }
    }
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    console.log('PASS',width,'all',motion.length,'motion results, keyboard selection, memory and frame times');
  }
  const download=await page.locator('#motion-download').evaluate(async el=>(await fetch(el.href)).json());
  assert.deepEqual(download,motion);
  const landings=await page.locator('a[href="landing.json"]').evaluate(async el=>(await fetch(el.href)).json());
  assert.equal(landings.results.length,9);
  assert.equal(landings.results.flatMap(r=>r.traces).length,54);
});
