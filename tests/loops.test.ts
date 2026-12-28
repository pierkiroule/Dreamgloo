import test from 'node:test';
import assert from 'node:assert/strict';
import {empty,instance,validateProject,type Project} from '../src/engine.ts';
import {animatedInstance,cycleCount,cycleDuration,phaseAt,oscillator,normalizeGesture,updateNodeLoops,nodeAt,validLoop,type GestureLoop} from '../src/loops.ts';
import {expandSymbolInstance} from '../src/transform.ts';

const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`);
const fixture=():Project=>{
 const child=instance('f',3,4),parent=instance('s');
 return {...empty(),photos:[{id:'p',name:'p',data:'data:image/png;base64,AA==',width:10,height:10}],fragments:[{id:'f',name:'f',photoId:'p',mask:{kind:'rect',points:[{x:0,y:0},{x:10,y:10}]}}],symbols:[{id:'s',name:'s',children:[child]}],scene:[parent]};
};
test('Every requested duration snaps to a divisor of master, including a changed master',()=>{
 for(let master=1;master<=60;master++)for(const requested of [.5,2,4,5,7,12,60]){
  const count=cycleCount(master,requested);near(cycleDuration(master,requested)*count,master);near(phaseAt(master,master,requested),0);
 }
});
test('Gesture mirrors the trajectory and has zero seam and turnaround speed',()=>{
 const samples=normalizeGesture([{t:0,x:10,y:5},{t:100,x:20,y:10},{t:200,x:50,y:15}]);
 const l:GestureLoop={kind:'gesture',id:'g',duration:4,enabled:true,samples};
 assert.ok(validLoop(l));
 const n={...instance('f',0,0),loops:[l]},at=(t:number)=>animatedInstance(n,t,12);
 near(at(1).x,at(3).x);near(at(2).x,40);near(at(0).x,at(4).x);
 assert.ok(Math.abs(at(.00001).x/.00001)<.02);
 assert.ok(Math.abs((at(2.00001).x-at(2).x)/.00001)<.02);
});
test('Oscillators and gesture overdubs are independent and repeat exactly at the master seam',()=>{
 const n={...instance('f'),loops:[oscillator('s',4,'sway'),oscillator('b',6,'breathe'),oscillator('v',2,'vibrate'),oscillator('t',5,'turn')]};
 const a=animatedInstance(n,1.3,12),b=animatedInstance(n,13.3,12);near(a.x,b.x);near(a.rotation,b.rotation);near(a.scale,b.scale);
 const c=animatedInstance({...n,loops:n.loops.map(l=>({...l,enabled:false}))},1,12);near(c.x,n.x);near(c.rotation,n.rotation);near(c.scale,n.scale);
});
test('Nested loops edit shared definitions without changing scene parent or IDs and round trip JSON',()=>{
 const p=fixture(),path=[p.scene[0].id,p.symbols[0].children[0].id],loop=oscillator('a',4,'sway');
 const next=updateNodeLoops(p,path,[loop]);assert.equal(next.scene,p.scene);assert.equal(nodeAt(next,path)?.loops?.[0].id,'a');assert.ok(!nodeAt(p,path)?.loops);
 assert.deepEqual(validateProject(JSON.parse(JSON.stringify(next))),next);
 const root=updateNodeLoops(next,[p.scene[0].id],[loop]);assert.equal(root.scene[0].loops?.[0].id,'a');assert.equal(root.symbols,next.symbols);
});
test('Reject malformed loops and master durations while accepting old projects',()=>{
 const p=fixture();assert.equal(validateProject(p),p);
 assert.throws(()=>validateProject({...p,loopDuration:61}));
 assert.throws(()=>validateProject({...p,scene:[{...p.scene[0],loops:[{...oscillator('a',4,'sway'),duration:0}]}]}));
 assert.equal(updateNodeLoops(p,['missing'],[oscillator('a',4,'sway')]),p);
});
test('Decomposition rebases child gesture offsets but protects a parent carrying loops',()=>{
 let p=fixture();const parent={...p.scene[0],rotation:90,scale:2};
 const l:GestureLoop={id:'a',kind:'gesture',duration:4,enabled:true,samples:[{t:0,x:0,y:0},{t:1,x:10,y:0}]};
 p=updateNodeLoops(p,[parent.id,p.symbols[0].children[0].id],[l]);
 const expanded=expandSymbolInstance(p,parent)![0],loop=expanded.loops![0] as GestureLoop;near(loop.samples[1].x,0);near(loop.samples[1].y,20);
 assert.equal(expandSymbolInstance(p,{...parent,loops:[l]}),null);
});
