import test from 'node:test';
import assert from 'node:assert/strict';
import {empty,instance,validateProject,type Project} from '../src/engine.ts';
import {affineTriangle,buildMesh,deformMesh,pinPositions,removePin,updateRig,validRig,type Pin} from '../src/rig.ts';
import {nodeAt,updateNodeLoops,type PinLoop} from '../src/loops.ts';
import {detachReference,decomposeAt,groupAt} from '../src/fractal.ts';
import {motionBounds} from '../src/motionBounds.ts';
const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`);
const fixture=():Project=>{
 const children=[instance('f',-45,0),instance('f',45,0),instance('f',0,40)];
 return {...empty(),photos:[{id:'p',name:'p',data:'data:image/png;base64,AA==',width:10,height:10}],fragments:[{id:'f',name:'f',photoId:'p',mask:{kind:'rect',points:[{x:0,y:0},{x:10,y:10}]}}],symbols:[{id:'s',name:'s',children}],scene:[instance('s'),instance('s')]};
};
const pinLoop=(id:string,pinId:string):PinLoop=>({id,pinId,kind:'pin',duration:4,enabled:true,samples:[{t:0,x:0,y:0},{t:1,x:40,y:20}]});
const box={x:-50,y:-40,w:100,h:80};

test('Delaunay covers the mesh, pins are exact vertices, and an affine map maps all corners',()=>{
 const pins:Pin[]=[{id:'a',kind:'anchor',x:-20,y:0},{id:'b',kind:'mobile',x:20,y:0},{id:'c',kind:'mobile',x:0,y:20}];
 const mesh=buildMesh(box,pins),poses=[pins[0],{x:40,y:10},pins[2]],target=deformMesh(mesh,pins,poses);
 assert.ok(mesh.triangles.length>0);assert.ok(mesh.triangles.some(t=>t.includes(1)));
 near(target[0].x,-20);near(target[1].x,40);near(target[1].y,10);
 const area=mesh.triangles.reduce((sum,[a,b,c])=>{const [p,q,r]=[mesh.vertices[a],mesh.vertices[b],mesh.vertices[c]];return sum+Math.abs((q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x))/2},0);
 near(area,105*85);
 const src=[{x:0,y:0},{x:1,y:0},{x:0,y:1}] as const,dst=[{x:3,y:4},{x:5,y:5},{x:4,y:7}] as const;
 assert.deepEqual(affineTriangle([...src],[...dst]),[2,1,1,3,3,4]);
});
test('One mobile point moves the whole mesh without changing its shape',()=>{
 const pins:Pin[]=[{id:'a',kind:'mobile',x:0,y:0}],mesh=buildMesh(box,pins),poses=[{x:13,y:-7}];
 deformMesh(mesh,pins,poses).forEach((q,i)=>{near(q.x,mesh.vertices[i].x+13);near(q.y,mesh.vertices[i].y-7)});
});
test('Fixed anchor stays exact, articulation preserves bone length, all points close at master seam',()=>{
 const pins:Pin[]=[{id:'a',kind:'anchor',x:0,y:0},{id:'b',kind:'joint',parentId:'a',x:30,y:0}];
 const n={...instance('f'),rig:{pins},loops:[pinLoop('l','b')]};
 assert.ok(validRig(n));const posed=pinPositions(n,2,12);near(posed[0].x,0);near(Math.hypot(posed[1].x,posed[1].y),30);assert.ok(posed[1].y>0);
 const start=pinPositions(n,0,12),end=pinPositions(n,12,12);assert.deepEqual(start,end);
 assert.deepEqual(removePin(pins,'a'),[{id:'b',kind:'mobile',x:30,y:0}]);
});
test('Pin data is JSON compatible; dangling and anchored motion references are rejected',()=>{
 const p=fixture(),path=[p.scene[0].id],rig={pins:[{id:'a',kind:'mobile' as const,x:0,y:0}]};
 const next=updateNodeLoops(updateRig(p,path,rig),path,[pinLoop('l','a')]);
 assert.deepEqual(validateProject(JSON.parse(JSON.stringify(next))),next);
 assert.equal(updateNodeLoops(p,path,[pinLoop('l','a')]),p);
 assert.throws(()=>validateProject({...next,scene:[{...next.scene[0],rig:{pins:[{...rig.pins[0],kind:'anchor'}]}},next.scene[1]]}));
 assert.equal(nodeAt(updateRig(next,path,{pins:[]}),path)?.loops?.length,0);
});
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
test('Parent mesh cover accounts for moving descendants using stable bounds',()=>{
 const p=fixture(),path=[p.scene[0].id,p.symbols[0].children[0].id],q=updateNodeLoops(p,path,[{id:'g',kind:'gesture',duration:4,enabled:true,samples:[{t:0,x:0,y:0},{t:1,x:500,y:0}]}]);
 const bounds=motionBounds(q,'s')!;assert.ok(bounds.w>1000);assert.equal(motionBounds(q,'s'),bounds);
});
