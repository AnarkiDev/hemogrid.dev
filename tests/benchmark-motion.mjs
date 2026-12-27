import {run} from './browser.mjs';
import assert from 'node:assert/strict';
import {measurements} from '../web/measurements.js';

await run(async({page,url})=>{
  const scores=page.locator('#scores');
  const enter=()=>scores.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  const finished=()=>page.waitForFunction(()=>{
    const scores=document.getElementById('scores');
    return !scores.getAnimations({subtree:true}).length && !scores.querySelector('.impact') &&
      [...scores.querySelectorAll('[data-final]')].every(el=>el.textContent===el.dataset.final);
  },null,{timeout:7500});
  const mid=()=>page.waitForFunction(()=>{
    const el=document.querySelector('[data-ms]');
    return +el.textContent>0 && +el.textContent<Number(el.dataset.final);
  });
  for (const [width,height] of [[1440,1000],[768,1024],[375,812]]) {
    await page.setViewportSize({width,height});
    await page.goto(url);
    await page.waitForSelector('#scores [data-ratio]');
    await page.evaluate(()=>document.fonts.ready);
    await enter();
    await mid();
    const sample=await scores.evaluate(el=>{
      const ratio=el.querySelector('[data-ratio]');
      const times=[...el.querySelectorAll('[data-ms]')];
      const bars=[...el.querySelectorAll('.track div')];
      const progress=bars[0].getAnimations()[0].effect.getComputedTiming().progress;
      return {
        running:+ratio.textContent>0 && +ratio.textContent<+ratio.dataset.final,
        sync:Math.abs(+times[0].textContent-progress*Number(times[0].dataset.ms)),
        pending:times.slice(1).every(t=>+t.textContent===0),
        durations:bars.map(b=>b.getAnimations()[0].effect.getTiming().duration),
        accessible:el.querySelector('.row').getAttribute('aria-label')
      };
    });
    assert.ok(sample.running && sample.pending && sample.sync<.001,JSON.stringify(sample));
    assert.deepEqual(sample.durations,[550,810,1240]);
    const move=measurements.matrix.find(r=>r.size===1000 && r.operation==='Move');
    assert.equal(sample.accessible,'GridStack 14.1.2, '+move.baseline.median.toFixed(3)+' ms');
    await page.waitForSelector('#ratios .impact i',{state:'attached'});
    await page.screenshot({path:'verification/benchmark-motion-'+width+'.png'});
    await page.waitForSelector('#bars .primary .impact i',{state:'attached'});
    await finished();
    assert.deepEqual(await scores.locator('[data-ms]').allTextContents(),
      [move.baseline,move.initial,move.current].map(v=>v.median.toFixed(3)));
    assert.ok(await scores.evaluate(el=>document.documentElement.scrollWidth===innerWidth &&
      [...el.querySelectorAll('.metric strong')].every(v=>v.getBoundingClientRect().right<=innerWidth)));
    // A keyboard change replays at the short speed. Interrupt it twice.
    await page.locator('#action button:text-is("Resize")').press('Enter');
    await enter();
    await mid();
    assert.equal(await scores.locator('.track div').first().evaluate(el=>el.getAnimations()[0].effect.getTiming().duration),240);
    await page.locator('#action button:text-is("Load")').press('Space');
    await page.locator('#action button:text-is("Resize")').press('Enter');
    await page.emulateMedia({reducedMotion:'reduce'});
    await finished();
    const resize=measurements.matrix.find(r=>r.size===1000 && r.operation==='Resize');
    assert.equal(await scores.locator('[data-ms]').last().textContent(),resize.current.median.toFixed(3));
    await page.locator('#load button:last-child').click();
    assert.equal(await scores.locator('[data-ratio]').count(),0);
    assert.equal(await scores.locator('[data-ms]').count(),1);
    assert.match(await scores.textContent(),/Not measured/);
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
    await page.waitForFunction(()=>document.getElementById('scores').getBoundingClientRect().top>=innerHeight);
    await enter();
    await mid();
    await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
    await finished();
    console.log('PASS',width,'synchronized counters, stagger, impacts, replay, keyboard, interrupted and missing results, reduced motion');
  }
});
