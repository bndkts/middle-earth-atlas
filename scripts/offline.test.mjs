import assert from 'node:assert/strict';
import {test} from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');

test('the atlas registers a root-scoped service worker',()=>{
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  assert.match(html,/src="\/src\/offline\.js"/);
  const client=fs.readFileSync(path.join(root,'src/offline.js'),'utf8');
  assert.match(client,/serviceWorker\.register\('\/service-worker\.js'/);
});

test('the service worker precaches the complete interactive shell',()=>{
  const worker=fs.readFileSync(path.join(root,'service-worker.js'),'utf8');
  for(const asset of ['/', '/offline.html', '/src/data.js?v=atlas-3', '/src/chapters.js', '/src/reading.js', '/src/tiles.js?v=atlas-5', '/src/app.js?v=atlas-11', '/src/details.mjs?v=atlas-8', '/src/styles.css?v=atlas-10', '/src/map.css?v=atlas-11', '/src/images.js?v=atlas-1', '/assets/texture.png']){
    assert.ok(worker.includes(JSON.stringify(asset)),asset);
  }
  assert.match(worker,/const CACHE=CACHE_PREFIX\+'2027-01-atlas-13'/);
  assert.match(worker,/request\.method !== 'GET'/);
  assert.match(worker,/url\.origin !== self\.location\.origin/);
  assert.match(worker,/SKIP_WAITING/);
});

test('every versioned script the page loads is precached under the same URL',()=>{
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  const worker=fs.readFileSync(path.join(root,'service-worker.js'),'utf8');
  const scripts=[...html.matchAll(/<script[^>]+src="(\/src\/[^"]+\?v=[^"]+)"/g)].map(m=>m[1]);
  assert.ok(scripts.includes('/src/tiles.js?v=atlas-5'));
  for(const src of scripts) assert.ok(worker.includes(JSON.stringify(src)),src);
});

test('offline links to Moria resolve to the cached map even with a query or missing slash',async()=>{
  const c=vm.createContext({
    self:{addEventListener(){}},fetch:async()=>{throw new Error('offline');},
    caches:{open:async()=>({match:key=>typeof key==='string'?key:undefined})}
  });
  vm.runInContext(fs.readFileSync(path.join(root,'service-worker.js'),'utf8'),c);
  for(const path of ['/maps/moria','/maps/moria/?ref=atlas#bridge','/maps/moria/index.html']){
    const url=new URL(path,'https://atlas.bag-end.eu');
    assert.equal(await c.navigation({url:url.href},url),'/maps/moria/');
  }
  assert.equal(await c.navigation({},{pathname:'/maps/moria/unknown'}),'/offline.html');
});

test('offline root artifacts are included in the production image',()=>{
  const docker=fs.readFileSync(path.join(root,'Dockerfile'),'utf8');
  for(const file of ['service-worker.js','offline.html','site.webmanifest']) assert.ok(docker.includes(file),file);
  const nginx=fs.readFileSync(path.join(root,'nginx.conf'),'utf8');
  assert.match(nginx,/location = \/service-worker\.js/);
});
