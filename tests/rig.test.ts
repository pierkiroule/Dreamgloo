import test from 'node:test';
import assert from 'node:assert/strict';
import {empty,instance,validateProject,type Project} from '../src/engine.ts';
import {nodeAt,animatedInstance,type PinLoop} from '../src/loops.ts';
import {detachReference,decomposeAt,groupAt} from '../src/fractal.ts';
const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`);
const fixture=():Project=>{
 const children=[instance('f',-45,0),instance('f',45,0),instance('f',0,40)];
 return {...empty(),photos:[{id:'p',name:'p',data:'data:image/png;base64,AA==',width:10,height:10}],fragments:[{id:'f',name:'f',photoId:'p',mask:{kind:'rect',points:[{x:0,y:0},{x:10,y:10}]}}],symbols:[{id:'s',name:'s',children}],scene:[instance('s'),instance('s')]};
};
test('Fractal detach isolates whole selected branch from linked copies and preserves path IDs',()=>{
 const p=fixture(),path=[p.scene[0].id,p.symbols[0].children[0].id],next=detachReference(p,path);
 assert.notEqual(next.scene[0].ref,p.scene[0].ref);assert.equal(next.scene[1].ref,p.scene[1].ref);
 assert.notEqual(nodeAt(next,path)?.ref,'f');assert.equal(nodeAt(next,[p.scene[1].id,path[1]])?.ref,'f');
 assert.equal(next.photos,p.photos);assert.doesNotThrow(()=>validateProject(next));
});
test('Group three units at nested level into reusable entity, then decompose at same level',()=>{
 const p=fixture(),scope=[p.scene[0].id],ids=p.symbols[0].children.map(n=>n.id),result=groupAt(p,scope,ids);
 assert.notEqual(result.project,p);assert.equal(result.project.symbols[0].children.length,1);assert.equal(result.project.symbols.at(-1)?.children.length,3);
 const nested=nodeAt(result.project,result.path)!;assert.equal(nested.ref,result.project.symbols.at(-1)?.id);
 const restored=decomposeAt(result.project,result.path);assert.equal(restored.symbols[0].children.length,3);assert.equal(restored.symbols.length,2);
 assert.doesNotThrow(()=>validateProject(restored));
});
const pinLoop:PinLoop={id:'pin-loop',pinId:'a',kind:'pin',duration:4,enabled:true,samples:[{t:0,x:0,y:0},{t:1,x:40,y:20}]};
test('An old isolated mobile pin is recovered as a reusable rigid movement',()=>{
 const p=fixture(),n={...p.scene[0],rig:{pins:[{id:'a',kind:'mobile' as const,x:0,y:0}]},loops:[pinLoop]};
 const recovered=validateProject({...p,scene:[n]});
 assert.equal(recovered.scene[0].loops?.[0].kind,'motion');assert.equal(recovered.scene[0].loops?.[0].id,pinLoop.id);
 const pose=animatedInstance(recovered.scene[0],2,12);near(pose.x,n.x+40);near(pose.y,n.y+20);
 assert.deepEqual(validateProject(JSON.parse(JSON.stringify(recovered))),recovered);
});
test('Multi-point legacy data is archived intact and does not affect rigid rendering',()=>{
 const p=fixture(),n={...p.scene[0],rig:{pins:[{id:'a',kind:'mobile' as const,x:0,y:0},{id:'b',kind:'anchor' as const,x:20,y:10}]},loops:[pinLoop]};
 const next=validateProject({...p,scene:[n]});assert.deepEqual(next.scene[0],n);
 const pose=animatedInstance(n,1,12);near(pose.x,n.x);near(pose.y,n.y);
 assert.throws(()=>validateProject({...p,scene:[{...n,rig:{pins:[{id:'b',kind:'anchor',x:20,y:10}]}}]}));
});
