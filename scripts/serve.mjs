import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname} from 'node:path';
import {pathToFileURL} from 'node:url';

const root = new URL('../',import.meta.url);
const vendors = {
  '/initial.js':'../.reference/initial/gridstack-all.js',
  '/initial.css':'../.reference/initial/gridstack.css',
  '/baseline.js':'gridstack/dist/gridstack-all.js',
  '/baseline.css':'gridstack/dist/gridstack.min.css'
};
const types = {'.js':'text/javascript','.wasm':'application/wasm','.css':'text/css','.html':'text/html','.woff2':'font/woff2','.txt':'text/plain','.json':'application/json',
  '.ico':'image/x-icon','.svg':'image/svg+xml','.png':'image/png','.tgz':'application/gzip'};
export async function serve(port = 0) {
  const {version} = JSON.parse(await readFile(new URL('package.json',root),'utf8'));
  const server = http.createServer(async (req,res) => {
    try {
      let {pathname} = new URL(req.url,'http://localhost');
      // Mirror the production Cloudflare redirect for local npm installs.
      if (pathname === '/' && ['GET','HEAD'].includes(req.method) &&
          (req.headers['user-agent']?.startsWith('npm/') || req.headers['pacote-req-type']==='tarball')) {
        res.writeHead(302,{Location:'/latest.tgz','Cache-Control':'no-store'});
        return res.end();
      }
      if (pathname === '/latest.tgz') pathname = '/hemogrid-'+version+'.tgz';
      if (pathname === '/') pathname = '/index.html';
      if (!/^\/[\w.-]+$/.test(pathname) || !types[extname(pathname)]) throw Error();
      const path = ['/matrix.json','/landing.json'].includes(pathname) ? 'benchmarks/live'+pathname : vendors[pathname] ? 'node_modules/' + vendors[pathname] : 'web'+pathname;
      const body = await readFile(new URL(path, root));
      res.writeHead(200,{'Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'require-corp','Content-Type':types[extname(pathname)], 'Cache-Control':'no-store'});
      res.end(body);
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise((resolve,reject) => server.once('error',reject).listen(port,'127.0.0.1',resolve));
  return server;
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = await serve(Number(process.env.PORT ?? 4719));
  console.log('Hemogrid running at http://127.0.0.1:'+server.address().port);
}
