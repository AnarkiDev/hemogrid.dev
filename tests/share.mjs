import {strict as assert} from 'node:assert';
import {readFileSync} from 'node:fs';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {chromium} from 'playwright';
import {serve} from '../scripts/serve.mjs';

const live=process.argv.includes('--live');
const host='hemogrid.dev',origin='https://'+host;
const card='/hemogrid-share.png';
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

try{
  for(const agent of live?agents:['Local']){
    const png=await check(card,'image/png',agent);
    assert.equal(png.readUInt32BE(0),0x89504e47);
    assert.equal(png.readUInt32BE(16),1200);
    assert.equal(png.readUInt32BE(20),630);
    for(const path of ['/','/editor.html','/performance.html','/docs.html']){
      const html=await check(path,'text/html',agent);
      const head=html.subarray(0,4096).toString().split(/<script|<body|<\/head>/)[0];
      const tags=new Map();
      for(const [,key,value] of head.matchAll(/<meta (?:name|property)="([^"]+)" content="([^"]+)"/g)){
        assert.ok(!tags.has(key),'Duplicate '+key);
        tags.set(key,value);
      }
      assert.ok(head.includes('<link rel="canonical" href="'+origin+path+'">'));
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
    console.log('PASS',agent,'homepage, editor, performance lab, docs and 1200 × 630 PNG');
  }
}finally{await browser?.close();server?.close();}
