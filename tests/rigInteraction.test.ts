import test from 'node:test';
import assert from 'node:assert/strict';
import {empty,instance,type Project} from '../src/engine.ts';
import {mapPoint} from '../src/transform.ts';
import {applyMatrix,invertMatrix,rigMatrix,sceneBox,focusBox,jointGesture,jointDelta,uniformShift} from '../src/rigInteraction.ts';
import {pinPositions,type Pin} from '../src/rig.ts';
const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`);
const fixture=():Project=>{
 const child={...instance('f',12,-35),scale:.7,rotation:18,flipY:true},inner={...instance('s',0,0)},root={...instance('crop',320,160),scale:2.4,rotation:67,flipX:true};
 return {...empty(),photos:[{id:'p',name:'p',data:'data:image/png;base64,AA==',width:10,height:10}],fragments:[{id:'f',name:'f',photoId:'p',mask:{kind:'rect',points:[{x:0,y:0},{x:10,y:10}]}}],symbols:[{id:'s',name:'s',children:[child]},{id:'crop',name:'crop',children:[inner],crop:{kind:'rect',points:[{x:10,y:20},{x:110,y:80}]}}],scene:[root]};
};
test('Nested crop, rotation, scaling and mirrors: overlay point and inverse drag use the same local coordinates',()=>{
 const p=fixture(),root=p.scene[0],inner=p.symbols[1].children[0],child=p.symbols[0].children[0],path=[root.id,inner.id,child.id];
 const m=rigMatrix(p,path)!;assert.ok(m);const local={x:19,y:-14},q=mapPoint(child,local),r=mapPoint(inner,q),expected=mapPoint(root,{x:r.x-60,y:r.y-50}),actual=applyMatrix(m,local);
 near(actual.x,expected.x);near(actual.y,expected.y);
 const inverse=invertMatrix(m)!,target={x:local.x+50,y:local.y-25},world=applyMatrix(m,target),actualTarget=applyMatrix(inverse,world);near(actualTarget.x,target.x);near(actualTarget.y,target.y);
 const b=sceneBox(p,path)!;assert.ok(b.w>0&&b.h>0);const v=focusBox(b);near(v.w/v.h,800/520);
});
test('Joint drag follows the direction of the finger, including a half-turn, without changing length',()=>{
 const pins:Pin[]=[{id:'anchor',kind:'anchor',x:0,y:0},{id:'joint',kind:'joint',parentId:'anchor',x:30,y:0}];
 const n={...instance('f'),rig:{pins}},gesture=jointGesture(pins[1],pins)!;
 const d=jointDelta(gesture,{x:-30,y:30});let q=pinPositions(n,0,12,{pinId:'joint',...d})[1];near(q.x,0);near(q.y,30);
 const d2=jointDelta(gesture,{x:-60,y:0});q=pinPositions(n,0,12,{pinId:'joint',...d2})[1];near(q.x,-30);near(q.y,0);
 const d3=jointDelta(gesture,{x:-30,y:-30});q=pinPositions(n,0,12,{pinId:'joint',...d3})[1];near(q.x,0);near(q.y,-30);assert.ok(gesture.angle>Math.PI);
 const d4=jointDelta(gesture,{x:-30,y:0});assert.deepEqual(d4,d3);
});
test('A single point or uniform movement translates the whole object without triangular clipping',()=>{
 assert.deepEqual(uniformShift([{x:0,y:0}],[{x:40,y:20}]),{x:40,y:20});
 assert.deepEqual(uniformShift([{x:0,y:0},{x:20,y:10}],[{x:40,y:20},{x:60,y:30}]),{x:40,y:20});
 assert.equal(uniformShift([{x:0,y:0},{x:20,y:10}],[{x:0,y:0},{x:60,y:30}]),null);
});
