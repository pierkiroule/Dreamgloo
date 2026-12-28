import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {empty,validateProject,group} from '../src/engine.ts';
import {tracePixels,insertVector,recolorVector,PALETTE} from '../src/vectorizer.ts';
import {svgData,safeVectorData,svgWrap} from '../src/vectorSvg.ts';
import {decomposeSelection,referenceBounds} from '../src/transform.ts';
const pixel=(w:number,h:number,fn:(x:number,y:number)=>number[])=>new Uint8ClampedArray(Array.from({length:w*h},(_,i)=>fn(i%w,Math.floor(i/w))).flat());
test('background removal preserves enclosed regions and transparent source',()=>{
 const a=pixel(10,10,(x,y)=>x>=2&&x<8&&y>=2&&y<8?[207,105,70,255]:[245,230,202,255]);
 const parts=tracePixels(a,10,10,6,true,2);assert.equal(parts.length,1);assert.deepEqual([parts[0].x,parts[0].y,parts[0].width,parts[0].height],[2,2,6,6]);assert.equal(parts[0].color,PALETTE[3]);assert.ok(parts[0].svg.includes('fill-rule="evenodd"'));
 assert.equal(tracePixels(a,10,10,6,false,2).length,2);
});
test('separate same-color regions are separate stickers and holes retain evenodd',()=>{
 const a=pixel(12,12,(x,y)=>x>=1&&x<=4&&y>=1&&y<=4||x>=7&&x<=10&&y>=7&&y<=10?[41,41,35,255]:[0,0,0,0]);
 assert.equal(tracePixels(a,12,12,4,true,2).length,2);
 const ring=pixel(8,8,(x,y)=>x===1||x===6||y===1||y===6?[41,41,35,255]:[0,0,0,0]);assert.ok(tracePixels(ring,8,8,4,true,2).every(p=>safeVectorData(svgData(p.svg))));
});
test('native nested vector import, transforms, decomposition and persistence',()=>{
 const part=(x:number)=>({name:'Part',x,y:0,width:20,height:30,svg:svgWrap(20,30,'<rect x="0" y="0" width="20" height="30" fill="#cf6946"/>')});
 const p=insertVector(empty(),{name:'Robot',width:100,height:100,parts:[part(0),part(40)]});assert.equal(p.symbols[0].children.length,2);assert.equal(p.photos.length,2);assert.equal(p.history.length,1);assert.equal(p.symbols[0].children[1].x,0);
 assert.ok(referenceBounds(p,p.scene[0].ref));assert.equal(validateProject(JSON.parse(JSON.stringify(p))).photos.length,2);
 const d=decomposeSelection(p,[p.scene[0].id]);assert.equal(d.scene.length,2);assert.equal(group({...p,scene:d.scene},d.ids,'New').symbols.length,2);
 assert.ok(atob(recolorVector(p.photos[0].data,PALETTE[4]).split(',')[1]).includes(PALETTE[4]));
});
test('reject SVG scripts, external references, event handlers and invalid regions',()=>{
 for(const bad of ['<script>alert(1)</script>','<image href="https://example.com"/>','<path onclick="alert(1)"/>','<path fill="url(https://example.com)"/>','<foreignObject/>'])assert.equal(safeVectorData(svgData(svgWrap(10,10,bad))),false);
 assert.throws(()=>tracePixels(new Uint8ClampedArray(4),1000,1000));
});
test('all generated catalogue assets have valid SVG parts and original provenance',()=>{
 const library=JSON.parse(readFileSync('public/stickers-v1/catalog.json','utf8'));assert.equal(library.length,30);assert.deepEqual(library,JSON.parse(readFileSync('src/stickerCatalog.json','utf8')));
 for(const sticker of library){assert.equal(sticker.license,'Original');assert.ok(safeVectorData(svgData(readFileSync('public/stickers-v1/'+sticker.thumbnail,'utf8'))));const parts=sticker.parts.map((p:any)=>({...p,svg:readFileSync('public/stickers-v1/'+p.image,'utf8')}));assert.ok(parts.every((p:any)=>safeVectorData(svgData(p.svg))));validateProject(insertVector(empty(),{name:sticker.name.fr,width:sticker.width,height:sticker.height,parts}));}
});
