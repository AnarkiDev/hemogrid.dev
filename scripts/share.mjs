// Capture public demo content in a fresh context. No editor or saved user data.
import {chromium} from 'playwright';
import {writeFile} from 'node:fs/promises';
import {serve} from './serve.mjs';
import assert from 'node:assert/strict';

async function icons(page){
  const {path,ink,signal}=await page.evaluate(()=>{
    const css=getComputedStyle(document.documentElement);
    return {
      path:document.querySelector('header a svg path').getAttribute('d'),
      ink:css.getPropertyValue('--color-canvas').trim(),
      signal:css.getPropertyValue('--color-signal').trim()
    };
  });
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path fill="'+signal+'" d="'+path+'"/></svg>\n';
  for(const name of ['hemogrid','favicon'])await writeFile('web/'+name+'.svg',svg);
  const manifest={
    name:'Hemogrid',short_name:'Hemogrid',start_url:'/',scope:'/',display:'browser',
    theme_color:ink,background_color:ink,
    icons:[192,512].map(size=>({src:'hemogrid-'+size+'.png',sizes:size+'x'+size,type:'image/png'}))
  };
  manifest.icons.push({src:'hemogrid-maskable.png',sizes:'512x512',type:'image/png',purpose:'maskable'});
  await writeFile('web/manifest.json',JSON.stringify(manifest,null,2)+'\n');
  const frames=[];
  for(const [name,size,scale] of [[16,16,1],[32,32,1],[48,48,1],['touch',180,.8],[192,192,.8],[512,512,.8],['maskable',512,.625]]){
    const data=await page.evaluate(({size,scale,ink,signal,path})=>{
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=size;
      const ctx=canvas.getContext('2d');
      if(scale<1){
        ctx.fillStyle=ink;
        ctx.fillRect(0,0,size,size);
      }
      const inset=size*(1-scale)/2;
      ctx.translate(inset,inset);
      ctx.scale(size*scale/16,size*scale/16);
      ctx.fillStyle=signal;
      ctx.fill(new Path2D(path));
      return canvas.toDataURL().split(',')[1];
    },{size,scale,path,ink,signal});
    const png=Buffer.from(data,'base64');
    if(size!==48)await writeFile('web/hemogrid-'+name+'.png',png);
    if(size<=48)frames.push({size,png});
  }
  const directory=Buffer.alloc(6+16*frames.length);
  directory.writeUInt16LE(1,2);
  directory.writeUInt16LE(frames.length,4);
  let offset=directory.length;
  frames.forEach(({size,png},i)=>{
    const pos=6+16*i;
    directory[pos]=directory[pos+1]=size;
    directory.writeUInt16LE(1,pos+4);
    directory.writeUInt16LE(32,pos+6);
    directory.writeUInt32LE(png.length,pos+8);
    directory.writeUInt32LE(offset,pos+12);
    offset+=png.length;
  });
  await writeFile('web/favicon.ico',Buffer.concat([directory,...frames.map(f=>f.png)]));
}

const server=await serve();
let browser;
try {
  browser=await chromium.launch();
  const page=await browser.newPage({viewport:{width:1200,height:630},reducedMotion:'reduce'});
  await page.goto('http://127.0.0.1:'+server.address().port);
  await page.waitForSelector('#play [gs-id="6"] .a-card');
  await icons(page);
  await page.addStyleTag({content:`
    .hg {overflow:hidden}
    .hg > header,footer,.tools,.caption,.jump,#engine,#benchmarks > * {display:none}
    .hero {padding:calc(2 * var(--space-16)) calc(2 * var(--space-12)) 0}
    .hero > svg {position:absolute;inset:var(--space-12) 0 auto;margin:auto;height:var(--space-12);width:auto;color:var(--color-signal)}
    .intro {justify-content:center;margin-top:var(--space-5)}
    .intro p {font:var(--type-metric)}
    #charts {position:absolute;top:60%;left:9%;width:82%;padding:0;
      transform:rotate(-4.08deg);transform-origin:center 25%}
    .hg #plot {margin:0;width:100%;height:48vh;overflow:hidden}
    #play [gs-y="2"],#play [gs-y="3"] {display:none}
    #benchmarks {position:absolute;inset:auto 0 0;height:20%;margin:0;padding:0;
      clip-path:polygon(0 var(--shape-slope),100% 0,100% 100%,0 100%)}
    @media (aspect-ratio:1/1){
      .hero {padding-top:calc(4 * var(--space-16))}
      .hero > svg {top:calc(2 * var(--space-16));height:var(--space-16)}
      .intro {margin-top:var(--space-12)}
      #charts {top:54%}
      .hg #plot {height:45vh}
      #benchmarks {height:19%}
    }
  `});
  await page.evaluate(()=>{
    document.querySelector('.hero').prepend(document.querySelector('header a svg').cloneNode(true));
    const caption=document.querySelector('.intro p');
    caption.replaceChildren('Grid engine built with ',caption.querySelector('a'));
  });
  for(const [width,height,file] of [[1200,630,'grid-v2'],[1080,1080,'square']]){
    await page.setViewportSize({width,height});
    await page.evaluate(async()=>{
      await document.fonts.ready;
      if(!Array.from(document.fonts).some(f=>f.family==='Archivo'&&f.status==='loaded'))throw Error('Missing Archivo');
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    });
    assert.equal(await page.locator('#play .a-card:visible').count(),6);
    assert.ok(await page.locator('.intro p').evaluate(el=>el.clientHeight<parseFloat(getComputedStyle(el).lineHeight)*1.5));
    await page.screenshot({path:'web/hemogrid-'+file+'.png'});
  }
} finally {
  await browser?.close();
  server.close();
}
