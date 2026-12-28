import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {empty,validateProject,group} from '../src/engine.ts';
import {insertVector,recolorVector,PALETTE} from '../src/vectorStickers.ts';
import {svgData,safeVectorData,svgWrap} from '../src/vectorSvg.ts';
import {decomposeSelection,referenceBounds} from '../src/transform.ts';
test('native nested vector import, transforms, decomposition and persistence',()=>{
 const part=(x:number)=>({name:'Part',x,y:0,width:20,height:30,svg:svgWrap(20,30,'<rect x="0" y="0" width="20" height="30" fill="#cf6946"/>')});
 const p=insertVector(empty(),{name:'Robot',width:100,height:100,parts:[part(0),part(40)]});assert.equal(p.symbols[0].children.length,2);assert.equal(p.photos.length,2);assert.equal(p.history.length,1);assert.equal(p.symbols[0].children[1].x,0);
 assert.ok(referenceBounds(p,p.scene[0].ref));assert.equal(validateProject(JSON.parse(JSON.stringify(p))).photos.length,2);
 const d=decomposeSelection(p,[p.scene[0].id]);assert.equal(d.scene.length,2);assert.equal(group({...p,scene:d.scene},d.ids,'New').symbols.length,2);
 assert.ok(atob(recolorVector(p.photos[0].data,PALETTE[4]).split(',')[1]).includes(PALETTE[4]));
});
test('reject SVG scripts, external references, event handlers',()=>{
 for(const bad of ['<script>alert(1)</script>','<image href="https://example.com"/>','<path onclick="alert(1)"/>','<path fill="url(https://example.com)"/>','<foreignObject/>'])assert.equal(safeVectorData(svgData(svgWrap(10,10,bad))),false);
});
test('all generated catalogue assets have valid SVG parts and original provenance',()=>{
 const library=JSON.parse(readFileSync('public/stickers-v1/catalog.json','utf8'));assert.equal(library.length,30);assert.deepEqual(library,JSON.parse(readFileSync('src/stickerCatalog.json','utf8')));
 for(const sticker of library){assert.equal(sticker.license,'Original');assert.ok(safeVectorData(svgData(readFileSync('public/stickers-v1/'+sticker.thumbnail,'utf8'))));const parts=sticker.parts.map((p:any)=>({...p,svg:readFileSync('public/stickers-v1/'+p.image,'utf8')}));assert.ok(parts.every((p:any)=>safeVectorData(svgData(p.svg))));validateProject(insertVector(empty(),{name:sticker.name.fr,width:sticker.width,height:sticker.height,parts}));}
});
