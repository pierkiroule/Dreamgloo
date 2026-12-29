import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {empty,validateProject,group} from '../src/engine.ts';
import {insertVector,recolorVector,PALETTE} from '../src/vectorStickers.ts';
import {svgData,safeVectorData,svgWrap} from '../src/vectorSvg.ts';
import {animatedInstance,masterDuration,childrenAt} from '../src/loops.ts';
import {decomposeSelection,referenceBounds} from '../src/transform.ts';
test('native atomic sticker: internal parts persist but cannot be decomposed',()=>{
 const part=(x:number)=>({name:'Part',x,y:0,width:20,height:30,svg:svgWrap(20,30,'<rect x="0" y="0" width="20" height="30" fill="#cf6946"/>')});
 const p=insertVector(empty(),{name:'Robot',width:100,height:100,parts:[part(0),part(40)]});assert.equal(p.symbols[0].children.length,2);assert.equal(p.photos.length,2);assert.equal(p.history.length,1);assert.equal(p.symbols[0].children[1].x,0);
 assert.ok(referenceBounds(p,p.scene[0].ref));assert.equal(validateProject(JSON.parse(JSON.stringify(p))).photos.length,2);
 const d=decomposeSelection(p,[p.scene[0].id]);assert.equal(d.scene.length,1);assert.equal(d.changed,false);assert.equal(childrenAt(p,[p.scene[0].id]).length,0);assert.equal(p.symbols[0].atomic,true);
 assert.ok(atob(recolorVector(p.photos[0].data,PALETTE[4]).split(',')[1]).includes(PALETTE[4]));
});
test('reject SVG scripts, external references, event handlers',()=>{
 for(const bad of ['<script>alert(1)</script>','<image href="https://example.com"/>','<path onclick="alert(1)"/>','<path fill="url(https://example.com)"/>','<foreignObject/>'])assert.equal(safeVectorData(svgData(svgWrap(10,10,bad))),false);
});
test('all generated catalogue assets have valid SVG parts and original provenance',()=>{
 const library=JSON.parse(readFileSync('public/stickers-v3/catalog.json','utf8'));assert.equal(library.length,53);assert.deepEqual(library,JSON.parse(readFileSync('src/stickerCatalog.json','utf8')));
 for(const sticker of library){assert.equal(sticker.license,'Original');assert.ok(safeVectorData(svgData(readFileSync('public/stickers-v3/'+sticker.image,'utf8'))));const preview=readFileSync('public/stickers-v3/'+sticker.thumbnail,'utf8');assert.ok(preview.includes('<animateTransform'));assert.ok(!/<script|href=|url\(/i.test(preview.replace(/fill="url\(#ss-[a-z]+\)"/g,'')));const parts=sticker.parts.map((p:any)=>({...p,svg:readFileSync('public/stickers-v3/'+p.image,'utf8')}));assert.ok(parts.every((p:any)=>safeVectorData(svgData(p.svg))));const p=validateProject(insertVector(empty(),{name:sticker.name.fr,width:sticker.width,height:sticker.height,parts}));const animated=p.symbols[0].children.filter(n=>n.loops?.length);assert.ok(animated.length,sticker.id);for(const n of animated){const master=masterDuration(p);const start=animatedInstance(n,0,master),end=animatedInstance(n,master,master);assert.deepEqual(start,end);assert.ok([.23,.47,.91,1.37].some(t=>JSON.stringify(animatedInstance(n,t,master))!==JSON.stringify(start)),sticker.id);assert.equal(animatedInstance(n,1,master,0),n);}}
});
test('fixed poetic print palette permits only local paint references',()=>{
 const library=JSON.parse(readFileSync('public/stickers-v3/catalog.json','utf8'));
 assert.equal(library.filter((i:any)=>i.category==='dreams').length,8);
 for(const i of library){
  const art=readFileSync('public/stickers-v3/'+i.image,'utf8');
  assert.match(art,/<linearGradient id="ss-blue"/);
  assert.match(art,/<pattern id="ss-dark"/);
  assert.ok(safeVectorData(svgData(art)));
 }
 for(const bad of ['<path fill="url(#other)"/>','<path stroke="url(https://example.com/paint)"/>','<linearGradient href="https://example.com/paint"/>','<pattern style="background:url(https://example.com)"/>','<pattern onload="alert(1)"/>'])assert.equal(safeVectorData(svgData(svgWrap(10,10,bad))),false);
});
test('face logo morphs both moustaches in a seamless cycle with static fallback',()=>{
 const mark=readFileSync('public/brand/mark.svg','utf8'),still=readFileSync('public/icon.svg','utf8');
 const animations=[...mark.matchAll(/<animate attributeName="d"[^>]*values="([^"]+)"/g)];
 assert.equal(animations.length,2);
 for(const a of animations){const paths=a[1].split(';');assert.equal(paths[0],paths.at(-1));assert.equal(new Set(paths.map(p=>p.match(/[A-Z]/g)?.join(''))).size,1)}
 assert.ok(!still.includes('<animate'));
});
