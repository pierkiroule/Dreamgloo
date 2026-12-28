import test from 'node:test';
import assert from 'node:assert/strict';
import {empty,instance,group,saveCroppedSymbol,validateProject,persistableProject,photoRelations,mapMask,validGraph,bounds,type Mask,type Project} from '../src/engine.ts';
import {referenceBounds,rasterFrame,rasterPoint,sourcePoint,expandSymbolInstance,decomposeSelection,mapPoint} from '../src/transform.ts';
const rect=(x:number,y:number,x2:number,y2:number):Mask=>({kind:'rect',points:[{x,y},{x:x2,y:y2}]});
const fixture=()=>{let p:Project={...empty(),photos:[{id:'p',name:'source',data:'data:image/png;base64,AA==',width:200,height:200}],fragments:[{id:'f',name:'part',photoId:'p',mask:rect(0,0,180,180)}]};p.scene=[instance('f',100,100),instance('f',200,100)];return group(p,p.scene.map(n=>n.id),'source')};
const close=(a:number,b:number)=>assert(Math.abs(a-b)<1e-8,`${a} != ${b}`);
test('cropped inventions are recursive vector masks with no new persisted photo and preserve provenance',()=>{
 const p=fixture(),source=p.symbols[0].id,q=saveCroppedSymbol(p,source,rect(-70,-50,20,40),'variation','v');
 const r=saveCroppedSymbol(q,'v',rect(-20,-20,20,20),'variation 2','v2');
 assert.equal(p.symbols.length,1);assert.equal(r.photos.length,1);assert.equal(r.fragments.length,1);assert.equal(r.symbols[1].children[0].ref,source);assert.equal(r.symbols[2].children[0].ref,'v');assert(validGraph(r));
 const links=photoRelations(r,'p');assert.equal(links.symbols.length,3);
 assert.deepEqual(referenceBounds(r,'v'),{x:-45,y:-45,w:90,h:90});assert.deepEqual(referenceBounds(r,'v2'),{x:-20,y:-20,w:40,h:40});
 assert.deepEqual(validateProject(JSON.parse(JSON.stringify(persistableProject(r)))),r);
});
test('retouching a crop preserves its reference and child ID, leaving the original definition unchanged',()=>{
 const p=fixture(),source=p.symbols[0].id,q=saveCroppedSymbol(p,source,rect(-20,-20,20,20),'first','v');
 q.scene=[instance('v')];const updated=saveCroppedSymbol(q,source,rect(-30,-20,20,20),'second','v');
 assert.equal(updated.scene[0].ref,'v');assert.equal(updated.symbols.length,2);assert.equal(updated.symbols[1].children[0].id,q.symbols[1].children[0].id);
 assert.equal(updated.symbols[0],p.symbols[0]);assert.equal(q.symbols[1].name,'first');
 assert.throws(()=>saveCroppedSymbol(q,'v',rect(0,0,10,10),'cycle','v'));
 assert.throws(()=>saveCroppedSymbol(q,source,rect(0,0,10,10),'replace source',source));
});
test('preview raster coordinates round trip to source coordinates including holes',()=>{
 const f=rasterFrame({x:-113.7,y:-22.3,w:223.4,h:44.5});
 assert(f.width<=1201&&f.height<=1201);
 const crop:Mask={kind:'compound',points:[],polygons:[[[{x:-80,y:-20},{x:50,y:-20},{x:50,y:10},{x:-80,y:10}],[{x:0,y:0},{x:5,y:0},{x:5,y:5},{x:0,y:5}]]]};
 const r=mapMask(mapMask(crop,p=>rasterPoint(f,p)),p=>sourcePoint(f,p));const a=bounds(crop),b=bounds(r);close(a.x,b.x);close(a.y,b.y);close(a.w,b.w);close(a.h,b.h);assert.equal(r.polygons![0].length,2);
});
test('decomposing preserves transformed positions and orientation including mirrors and nested references',()=>{
 const p=fixture(),s=p.symbols[0],child=s.children[0];child.rotation=32;child.flipY=true;child.scale=.8;
 const parent={...instance(s.id,40,90),rotation:57,scale:2,flipX:true};p.scene=[parent];
 const d=decomposeSelection(p,[parent.id]);assert(d.changed);assert.equal(d.scene.length,2);assert.notEqual(d.scene[0].id,child.id);assert.equal(d.scene[0].ref,child.ref);
 const v={x:11,y:-18},expected=mapPoint(parent,mapPoint(child,v)),actual=mapPoint(d.scene[0],v);close(expected.x,actual.x);close(expected.y,actual.y);assert.equal(p.scene[0],parent);
});
test('restoring source from a cropped derivative compensates the centering offset',()=>{
 const p=fixture(),s=p.symbols[0],q=saveCroppedSymbol(p,s.id,rect(20,10,60,30),'crop','v');
 const parent={...instance('v',100,200),rotation:90,scale:2};const [source]=expandSymbolInstance(q,parent)!;
 const expected=mapPoint(parent,{x:-40,y:-20});close(source.x,expected.x);close(source.y,expected.y);assert.equal(source.ref,s.id);
});
test('invalid crop data is rejected at import',()=>{
 const p=fixture(),s=p.symbols[0],q=saveCroppedSymbol(p,s.id,rect(0,0,10,10),'crop','v');
 assert.throws(()=>validateProject({...q,symbols:[s,{...q.symbols[1],crop:{kind:'compound',points:[],polygons:[]}}]}));
 assert.throws(()=>validateProject({...q,symbols:[s,{...q.symbols[1],children:[{...q.symbols[1].children[0],x:20}]}]}));
});
