import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {chromium} from 'playwright';
import {serve} from '../scripts/serve.mjs';

const live=process.argv.includes('--live');
const host='hemogrid.dev',origin='https://'+host;
const card='/hemogrid-grid-v2.png';
const agents=['Twitterbot/1.0','LinkedInBot/1.0','Slackbot-LinkExpanding 1.0','facebookexternalhit/1.1','Discordbot/2.0','WhatsApp/2.0'];
const curl=promisify(execFile);
const server=live?null:await serve();
let browser,decoder;

// The CDN can recompress a PNG after its first request. Verify every
// decoded channel when the compression differs from the original file.
async function samePixels(expected,actual){
  browser??=await chromium.launch();
  decoder??=await browser.newPage();
  return decoder.evaluate(async sources=>{
    const pixels=await Promise.all(sources.map(async src=>{
      const image=new Image();
      image.src='data:image/png;base64,'+src;
      await image.decode();
      const w=image.naturalWidth,h=image.naturalHeight;
      const ctx=new OffscreenCanvas(w,h).getContext('2d');
      ctx.drawImage(image,0,0);
      return ctx.getImageData(0,0,w,h).data;
    }));
    return pixels[0].length===pixels[1].length && pixels[0].every((v,i)=>v===pixels[1][i]);
  },[expected,actual].map(png=>png.toString('base64')));
}

async function check(path,type,agent){
  const filename=path==='/'?'/index.html':path;
  const expected=readFileSync('web'+filename);
  if(!live){
    const res=await fetch('http://127.0.0.1:'+server.address().port+path);
    assert.equal(res.status,200);
    assert.equal(res.headers.get('content-type').split(';')[0],type);
    assert.ok(Buffer.from(await res.arrayBuffer()).equals(expected));
    return expected;
  }
  // Start at the literal bare hostname. Require one hop to the HTTPS apex.
  const bare=path==='/';
  const ip=process.env.HEMOGRID_IP;
  const args=ip?['--resolve',host+':80:'+ip,'--resolve',host+':443:'+ip]:[];
  const {stdout}=await curl('curl',[...args,'-fsSL','--max-time','20','--max-redirs','1','--proto-redir','=https',
    '-A',agent,'-w','\n%{http_code}|%{url_effective}|%{num_redirects}|%{content_type}',bare?host:origin+path],{encoding:'buffer'});
  const split=stdout.lastIndexOf(10);
  const [code,url,redirects,mime]=stdout.subarray(split+1).toString().split('|');
  assert.equal(code,'200');
  assert.equal(url,origin+path);
  assert.equal(redirects,bare?'1':'0');
  assert.equal(mime.split(';')[0],type);
  const bytes=stdout.subarray(0,split);
  if(!bytes.equals(expected)){
    assert.ok(type==='image/png' && await samePixels(expected,bytes),agent+' received different content for '+path);
  }
  return bytes;
}

async function identity(){
  const agent='Mozilla/5.0';
  const manifest=JSON.parse(await check('/manifest.json','application/json',agent));
  assert.equal(manifest.name,'Hemogrid');
  assert.equal(manifest.start_url,'/');
  assert.equal(manifest.scope,'/');
  assert.equal(manifest.theme_color,manifest.background_color);
  assert.deepEqual(manifest.icons.map(i=>[i.sizes,i.purpose]),[['192x192',undefined],['512x512',undefined],['512x512','maskable']]);
  const svg=await check('/hemogrid.svg','image/svg+xml',agent);
  assert.ok(!svg.toString().includes('<rect'));
  const images=[['/hemogrid-16.png',16],['/hemogrid-32.png',32],['/hemogrid-touch.png',180],['/hemogrid-square.png',1080]];
  for(const icon of manifest.icons){
    const url=new URL(icon.src,origin+'/manifest.json');
    assert.equal(url.origin,origin);
    assert.equal(icon.type,'image/png');
    images.push([url.pathname,parseInt(icon.sizes)]);
  }
  browser??=await chromium.launch();
  decoder??=await browser.newPage();
  for(const [path,size] of images){
    const png=await check(path,'image/png',agent);
    assert.equal(png.readUInt32BE(0),0x89504e47);
    assert.equal(png.readUInt32BE(16),size);
    assert.equal(png.readUInt32BE(20),size);
    if(size===1080)continue;
    const pixels=await decoder.evaluate(async source=>{
      const img=new Image();
      img.src='data:image/png;base64,'+source;
      await img.decode();
      const n=img.width;
      const ctx=new OffscreenCanvas(n,n).getContext('2d');
      ctx.drawImage(img,0,0);
      const data=ctx.getImageData(0,0,n,n).data;
      let radius=0,minAlpha=255;
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){
        const i=(y*n+x)*4;
        minAlpha=Math.min(minAlpha,data[i+3]);
        if(data[i]!==data[0])radius=Math.max(radius,Math.hypot(x+.5-n/2,y+.5-n/2)/n);
      }
      return {minAlpha,radius,middle:[...ctx.getImageData(n/2,n/2,1,1).data]};
    },png.toString('base64'));
    assert.equal(pixels.minAlpha,size<=32?0:255);
    assert.ok(pixels.radius>0);
    if(path.endsWith('maskable.png'))assert.ok(pixels.radius<=.4);
    if(size<=32){
      const [r,g,b,a]=pixels.middle;
      assert.equal(a,255);
      const linear=v=>v<11?v/3294.6:((v/255+.055)/1.055)**2.4;
      const l=.2126*linear(r)+.7152*linear(g)+.0722*linear(b);
      assert.ok(1.05/(l+.05)>=3 && (l+.05)/(.05+linear(12))>=3);
    }
  }
  console.log('PASS icons, light and dark contrast, maskable safe area, manifest and square thumbnail');
}

try{
  await identity();
  for(const agent of live?agents:['Local']){
    const png=await check(card,'image/png',agent);
    assert.equal(png.readUInt32BE(0),0x89504e47);
    assert.equal(png.readUInt32BE(16),1200);
    assert.equal(png.readUInt32BE(20),630);
    const titles=new Set(),descriptions=new Set();
    for(const path of ['/','/editor.html','/performance.html','/docs.html']){
      const html=await check(path,'text/html',agent);
      const head=html.subarray(0,4096).toString().split(/<script|<body|<\/head>/)[0];
      const tags=new Map();
      for(const [,key,value] of head.matchAll(/<meta (?:name|property)="([^"]+)" content="([^"]+)"/g)){
        assert.ok(!tags.has(key),'Duplicate '+key);
        tags.set(key,value);
      }
      assert.ok(head.includes('<link rel="canonical" href="'+origin+path+'">'));
      assert.equal(tags.get('theme-color'),'#0c0c0c');
      assert.match(tags.get('og:image:alt'),/Hemogrid.*six.*widgets/);
      assert.equal(head.match(/<title>(.+?)<\/title>/)[1],tags.get('og:title'));
      titles.add(tags.get('og:title'));
      descriptions.add(tags.get('description'));
      for(const file of ['manifest.json','hemogrid.svg','hemogrid-16.png','hemogrid-32.png','hemogrid-touch.png']){
        assert.ok(head.includes('href="/'+file+'"'));
      }
      assert.ok(head.includes('href="'+origin+'/hemogrid-square.png"'));
      assert.equal(tags.get('og:type'),'website');
      assert.equal(tags.get('og:url'),origin+path);
      assert.equal(tags.get('og:site_name'),'Hemogrid');
      assert.equal(tags.get('og:image'),origin+card);
      assert.equal(tags.get('og:image:type'),'image/png');
      assert.equal(tags.get('og:image:width'),'1200');
      assert.equal(tags.get('og:image:height'),'630');
      assert.equal(tags.get('twitter:card'),'summary_large_image');
      assert.equal(tags.get('description'),tags.get('og:description'));
      for(const key of ['title','description','image','image:alt']){
        assert.ok(tags.get('og:'+key));
        assert.equal(tags.get('og:'+key),tags.get('twitter:'+key));
      }
    }
    assert.equal(titles.size,4);
    assert.equal(descriptions.size,4);
    console.log('PASS',agent,'homepage, editor, performance lab, docs and 1200 × 630 PNG');
  }
}finally{await browser?.close();server?.close();}
