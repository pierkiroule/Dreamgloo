import test from 'node:test';
import assert from 'node:assert/strict';
import {empty,instance,type Project} from '../src/engine.ts';
import {mapPoint} from '../src/transform.ts';
import {applyMatrix,invertMatrix,pivotMatrix,sceneBox,focusBox,beginPivotPlacement,movePivot} from '../src/pivotGeometry.ts';
const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`);
const fixture=():Project=>{
 const child={...instance('f',12,-35),scale:.7,rotation:18,flipY:true},inner={...instance('s',0,0)},root={...instance('crop',320,160),scale:2.4,rotation:67,flipX:true};
 return {...empty(),photos:[{id:'p',name:'p',data:'data:image/png;base64,AA==',width:10,height:10}],fragments:[{id:'f',name:'f',photoId:'p',mask:{kind:'rect',points:[{x:0,y:0},{x:10,y:10}]}}],symbols:[{id:'s',name:'s',children:[child]},{id:'crop',name:'crop',children:[inner],crop:{kind:'rect',points:[{x:10,y:20},{x:110,y:80}]}}],scene:[root]};
};
test('Nested crop, rotation, scaling and mirrors: overlay point and inverse drag use the same local coordinates',()=>{
 const p=fixture(),root=p.scene[0],inner=p.symbols[1].children[0],child=p.symbols[0].children[0],path=[root.id,inner.id,child.id];
 const m=pivotMatrix(p,path)!;assert.ok(m);const local={x:19,y:-14},q=mapPoint(child,local),r=mapPoint(inner,q),expected=mapPoint(root,{x:r.x-60,y:r.y-50}),actual=applyMatrix(m,local);
 near(actual.x,expected.x);near(actual.y,expected.y);
 const inverse=invertMatrix(m)!,target={x:local.x+50,y:local.y-25},world=applyMatrix(m,target),actualTarget=applyMatrix(inverse,world);near(actualTarget.x,target.x);near(actualTarget.y,target.y);
 const b=sceneBox(p,path)!;assert.ok(b.w>0&&b.h>0);const v=focusBox(b);near(v.w/v.h,800/520);
});
test('A pivot placed at an arbitrary scene coordinate round-trips through the nested local frame',()=>{
 const p=fixture(),path=[p.scene[0].id,p.symbols[1].children[0].id,p.symbols[0].children[0].id],m=pivotMatrix(p,path)!;
 const scene={x:75,y:230},local=applyMatrix(invertMatrix(m)!,scene),placed=applyMatrix(m,local);near(placed.x,scene.x);near(placed.y,scene.y);
});

test('Explicit tap places pivot at the pointer; direct dragging preserves the initial grip offset',()=>{
 const p={x:2,y:3},tap={x:80,y:91},placement=beginPivotPlacement(p,tap,true);assert.deepEqual(movePivot(placement,tap),tap);
 assert.deepEqual(movePivot(placement,{x:86,y:97}),{x:86,y:97});
 const drag=beginPivotPlacement(p,{x:4,y:6},false);assert.deepEqual(movePivot(drag,{x:14,y:16}),{x:12,y:13});
});
