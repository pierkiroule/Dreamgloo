import {readdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const files=['./','./index.html','./manifest.webmanifest','./icon.svg',...(await readdir('dist/assets')).map(x=>'./assets/'+x)];
const hash=createHash('sha256');for(const f of files.slice(1))hash.update(await readFile('dist/'+f.slice(2)));
await writeFile('dist/sw.js',`const CACHE='dreamgloo-${hash.digest('hex').slice(0,16)}';const FILES=${JSON.stringify(files)};
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('dreamgloo-')&&k!==CACHE).map(k=>caches.delete(k))))));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).catch(()=>e.request.mode==='navigate'?caches.match('./index.html'):Response.error())))});
`);
