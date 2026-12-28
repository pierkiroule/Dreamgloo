import test from 'node:test';
import assert from 'node:assert/strict';
import {empty,instance,validateProject,type Project} from '../src/engine.ts';
import {animatedInstance,makeMotionLoop,motionPose,updateNodeLoops,cycleDuration,rebaseLoops} from '../src/loops.ts';
import {PRESETS,validMotionAsset,type MotionAsset} from '../src/motions.ts';
import {mapPoint,expandSymbolInstance} from '../src/transform.ts';
const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`);
const preset=(id:string)=>PRESETS.find(m=>m.id===id)!;
const fixture=():Project=>({...empty(),photos:[{id:'p',name:'p',data:'data:image/png;base64,AA==',width:10,height:10}],fragments:[{id:'f',name:'f',photoId:'p',mask:{kind:'rect',points:[{x:0,y:0},{x:10,y:10}]}}],scene:[instance('f'),instance('f')]});
const path:MotionAsset={id:'drawn',name:'Trait',kind:'path',samples:[{x:0,y:0,t:0},{x:40,y:20,t:1}]};
test('Every preset has a seamless master loop even with fractional amplitude',()=>{
 for(const a of PRESETS)for(const amplitude of [.25,1,1.35,3]){
  const n={...instance('f'),pivot:{x:12,y:-7},loops:[{...makeMotionLoop('a',a,4),amplitude}]};
  const start=animatedInstance(n,0,12),end=animatedInstance(n,12,12);
  near(start.x,end.x);near(start.y,end.y);near(start.rotation,end.rotation);near(start.scale,end.scale);
  const a1=animatedInstance(n,.73,12),a2=animatedInstance(n,12.73,12);near(a1.x,a2.x);near(a1.y,a2.y);near(a1.rotation,a2.rotation);near(a1.scale,a2.scale);
 }
});
test('A displaced local pivot stays exactly fixed during combined rotation and scaling, including mirrored instances',()=>{
 for(const flipX of [true,false])for(const flipY of [true,false]){
  const n={...instance('f',100,80),rotation:38,scale:2.4,flipX,flipY,pivot:{x:-40,y:12},loops:[makeMotionLoop('a',preset('sway')),makeMotionLoop('b',preset('breathe'))]};
  const pose=animatedInstance(n,1,12),a=mapPoint(n,n.pivot),b=mapPoint(pose,n.pivot);
  near(a.x,b.x);near(a.y,b.y);assert.notEqual(pose.scale,n.scale);
 }
});
test('A reusable path translates in the local orientation of each target and respects amplitude',()=>{
 const l={...makeMotionLoop('a',path),amplitude:2,orientation:90},n={...instance('f',10,20),scale:2,rotation:90,loops:[l]};
 const pose=animatedInstance(n,2,12);near(pose.x,10-160);near(pose.y,20-80);
 const other=animatedInstance({...n,rotation:0,scale:1,flipX:true},2,12);near(other.x,50);near(other.y,100);
});
test('Custom movement snapshots and pivot survive project serialization; legacy project remains valid',()=>{
 const p=fixture(),l=makeMotionLoop('l',path),next=updateNodeLoops({...p,motions:[path]},[p.scene[0].id],[l]);
 const saved={...next,scene:[{...next.scene[0],pivot:{x:10,y:20}},next.scene[1]]};
 assert.deepEqual(validateProject(JSON.parse(JSON.stringify(saved))),saved);
 assert.equal(validateProject(p),p);
 assert.equal(validMotionAsset({...path,samples:[{t:0,x:0,y:0},{t:1,x:Infinity,y:0}]}),false);
 assert.throws(()=>validateProject({...saved,motions:[path,path]}));
 assert.throws(()=>validateProject({...saved,scene:[{...saved.scene[0],pivot:{x:NaN,y:0}},saved.scene[1]]}));
 assert.throws(()=>validateProject({...saved,scene:[{...saved.scene[0],loops:[{...l,amplitude:99}]},saved.scene[1]]}));
});
test('Paths return smoothly to origin and respect master cycle snapping',()=>{
 const l=makeMotionLoop('a',path,5),n={...instance('f',0,0),loops:[l]},c=cycleDuration(12,5);
 near(c,6);near(animatedInstance(n,3,12).x,40);near(animatedInstance(n,6,12).x,0);near(animatedInstance(n,12,12).y,0);
 near(motionPose(path,.25).x,motionPose(path,.75).x);
});
test('Local motion data stays unchanged under decomposition while the new instance transform carries the parent',()=>{
 const l=makeMotionLoop('a',path),p=fixture(),child={...instance('f',5,9),scale:.8,rotation:25,pivot:{x:3,y:7},loops:[l]},parent={...instance('s',100,80),rotation:62,scale:1.8,flipX:true};
 const q={...p,symbols:[{id:'s',name:'s',children:[child]}],scene:[parent]},out=expandSymbolInstance(q,parent)![0];
 assert.deepEqual(out.pivot,child.pivot);assert.deepEqual(rebaseLoops([l],v=>({x:-v.y,y:v.x}),-1),[l]);
 const local=mapPoint(animatedInstance(child,1,12),{x:14,y:16}),expected=mapPoint(parent,local),actual=mapPoint(animatedInstance(out,1,12),{x:14,y:16});near(expected.x,actual.x);near(expected.y,actual.y);
});
