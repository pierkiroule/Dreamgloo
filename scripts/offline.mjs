import {readdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const files=['./','./index.html','./manifest.webmanifest','./icon.svg',...(await readdir('dist/brand')).map(x=>'./brand/'+x),...(await readdir('dist/assets')).map(x=>'./assets/'+x)];
const hash=createHash('sha256');for(const f of files.slice(1))hash.update(await readFile('dist/'+f.slice(2)));
await writeFile('dist/sw.js',`const CACHE='metamorpho-${hash.digest('hex').slice(0,16)}';const FILES=${JSON.stringify(files)};
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>(k.startsWith('metamorpho-')&&k!==CACHE)||k.startsWith('metashado-')||k.startsWith('dreamgloo-')||k.startsWith('sticky-library-')).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;e.respondWith(caches.open(CACHE).then(async c=>{if(e.request.mode==='navigate'){try{const r=await fetch(e.request);if(r.ok)return r}catch{}return (await c.match('./index.html'))||Response.error()}return (await c.match(e.request))||fetch(e.request)}))});
`);
