import test from 'node:test';
import assert from 'node:assert/strict';
import {empty,instance,group,validateProject} from '../src/engine.ts';
import {center,duplicateSelection,gestureTransform,mapPoint,mirrorSelection,selectionBounds,transformSelection,pickSceneNode} from '../src/transform.ts';
const close=(a:number,b:number)=>assert(Math.abs(a-b)<1e-8,`${a} != ${b}`);
const p0=()=>({...empty(),photos:[{id:'p',name:'photo',data:'data:image/png;base64,AA==',width:1000,height:1000}],fragments:[{id:'f',name:'cut',photoId:'p',mask:{kind:'rect' as const,points:[{x:100,y:100},{x:200,y:300}]}}]});
test('selection bounds use clipped fragment rather than full source and follow nested transforms',()=>{
 let p=p0();const a=instance('f',100,200);p.scene=[a];assert.deepEqual(selectionBounds(p,p.scene,[a.id]),{x:55,y:110,w:90,h:180});
 p=group(p,[a.id],'nested');p.scene[0].rotation=90;const b=selectionBounds(p,p.scene,[p.scene[0].id])!;
 close(b.x,10);close(b.y,155);close(b.w,180);close(b.h,90);
});
test('two fingers translate, scale and rotate selected group, leaving unselected nodes alone',()=>{
 const a=instance('f',20,10),b=instance('f',100,100);
 const out=gestureTransform([a,b],[a.id],[{x:0,y:0},{x:20,y:0}],[{x:30,y:20},{x:30,y:60}]);
 close(out[0].x,10);close(out[0].y,60);close(out[0].scale,2);close(out[0].rotation,90);assert.equal(out[1],b);
});
test('single finger translates group; scale handle is centered',()=>{
 const a=instance('f',10,20),b=instance('f',30,20),ids=[a.id,b.id];
 const moved=gestureTransform([a,b],ids,[{x:1,y:2}],[{x:11,y:7}]);assert.equal(moved[0].x,20);assert.equal(moved[1].y,25);
 const out=transformSelection([a,b],ids,{x:20,y:20},{x:20,y:20},2);
 assert.equal(out[0].x,0);assert.equal(out[1].x,40);assert.equal(out[0].scale,2);
});
test('horizontal and vertical mirrors reflect world coordinates even after rotation and existing flips',()=>{
 const a={...instance('f',10,20),scale:2,rotation:33,flipY:true},pivot={x:30,y:40},v={x:4,y:9};
 const before=mapPoint(a,v);
 for(const axis of ['x','y'] as const){const [after]=mirrorSelection([a],[a.id],pivot,axis),q=mapPoint(after,v);close(q.x,axis==='x'?60-before.x:before.x);close(q.y,axis==='y'?80-before.y:before.y)}
});
test('duplicates retain symbol identity and mirror flags, and have fresh instance IDs',()=>{
 let p=p0();p.scene=[instance('f')];p=group(p,[p.scene[0].id],'composite');const original=p.scene[0];original.flipX=true;
 const copy=duplicateSelection(p.scene,[original.id]);assert.equal(copy.scene.length,2);assert.notEqual(copy.ids[0],original.id);assert.equal(copy.scene[1].ref,original.ref);assert.equal(copy.scene[1].flipX,true);assert.equal(copy.scene[1].x-original.x,24);
 assert.deepEqual(validateProject(JSON.parse(JSON.stringify({...p,scene:copy.scene}))).scene,copy.scene);
});
test('scale is bounded and old projects remain valid without mirror flags',()=>{
 const p=p0(),a=instance('f',20,20);p.scene=[a];assert.equal(validateProject(p),p);
 const pivot=center(selectionBounds(p,p.scene,[a.id])!);
 assert.equal(transformSelection(p.scene,[a.id],pivot,pivot,1000)[0].scale,20);
 assert.equal(transformSelection(p.scene,[a.id],pivot,pivot,0)[0].scale,.05);
 assert.throws(()=>validateProject({...p,scene:[{...a,flipX:'true'}]}));
});

test('tap fallback selects visually topmost sticker and respects depth and empty space',()=>{
 const p=p0(),a=instance('f',100,100),b=instance('f',100,100);assert.equal(pickSceneNode(p,[a,b],{x:100,y:100}),b.id);assert.equal(pickSceneNode(p,[{...a,depth:2},b],{x:100,y:100}),a.id);assert.equal(pickSceneNode(p,[a],{x:500,y:500}),undefined);
});
test('small and nested stickers remain selectable in a forgiving touch area',()=>{
 let p=p0();const a=instance('f',220,220);a.scale=.1;p.scene=[a];assert.equal(pickSceneNode(p,p.scene,{x:230,y:220}),a.id);p=group(p,[a.id],'nested');assert.equal(pickSceneNode(p,p.scene,{x:230,y:220}),p.scene[0].id);
});
