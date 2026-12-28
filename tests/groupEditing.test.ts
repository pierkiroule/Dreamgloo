import test from 'node:test';
import assert from 'node:assert/strict';
import {empty,instance,validateProject} from '../src/engine.ts';
import {insertVector} from '../src/vectorStickers.ts';
import {svgWrap} from '../src/vectorSvg.ts';
import {childrenAt,nodeAt,makeMotionLoop,animatedInstance} from '../src/loops.ts';
import {canEnter,makeGroup,replaceScope,ungroup,reorderDepth} from '../src/groupEditing.ts';
import {mapPoint} from '../src/transform.ts';
import {PRESETS} from '../src/motions.ts';
function sample(count=4){
 let p=empty();for(let i=0;i<count;i++)p=insertVector(p,{name:'Sticker '+i,width:100,height:100,parts:[{name:'Corps',x:0,y:0,width:100,height:100,svg:svgWrap(100,100,'<circle cx="50" cy="50" r="20" fill="#cf6946"/>'),animation:{duration:3,x:0,y:5,angle:0,zoom:0}}]},{x:i*80,y:200});
 return p;
}
test('groups at levels 1, 2 and 3 preserve native autonomous stickers',()=>{
 let p=sample();const r=makeGroup(p,[],p.scene.map(n=>n.id),'Groupe 1');p=r.project;const one=[r.id!];assert.equal(childrenAt(p,one).length,4);
 const s=makeGroup(p,one,childrenAt(p,one).map(n=>n.id),'Groupe 2');p=s.project;const two=[...one,s.id!];assert.equal(childrenAt(p,two).length,4);
 const t=makeGroup(p,two,childrenAt(p,two).slice(0,2).map(n=>n.id),'Groupe 3');p=t.project;const three=[...two,t.id!];assert.equal(childrenAt(p,three).length,2);
 const a=childrenAt(p,three)[0];assert.equal(canEnter(p,a),false);assert.equal(childrenAt(p,[...three,a.id]).length,0);assert.equal(ungroup(p,three,a.id).project,p);
 assert.ok(validateProject(JSON.parse(JSON.stringify(p))));assert.equal(p.history.length,7);
});
test('editing a duplicate nested group makes a new branch and permits undo',()=>{
 let p=sample(2);const g=makeGroup(p,[],p.scene.map(n=>n.id),'Groupe 1');p=g.project;
 const root=p.scene[0],copy={...instance(root.ref,500,200)};p={...p,scene:[root,copy]};
 const previous=childrenAt(p,[root.id]),edited=previous.map((n,i)=>i===0?{...n,x:n.x+45,pivot:{x:10,y:15}}:n);
 const q=replaceScope(p,[root.id],edited,'pivot');assert.notEqual(q.scene[0].ref,q.scene[1].ref);
 assert.equal(childrenAt(q,[root.id])[0].x,previous[0].x+45);assert.equal(childrenAt(q,[copy.id])[0].x,previous[0].x);
 const undo={...q,scene:q.history.at(-1)!.before};assert.equal(childrenAt(undo,[root.id])[0].x,previous[0].x);assert.ok(validateProject(undo));
});
test('ungroup preserves world placement, but a group with its own movement is protected',()=>{
 let p=sample(2);const orig=p.scene.map(n=>({x:n.x,y:n.y}));const g=makeGroup(p,[],p.scene.map(n=>n.id),'Groupe 1');p=g.project;const result=ungroup(p,[],g.id!);assert.deepEqual(result.project.scene.map(n=>({x:n.x,y:n.y})),orig);
 const moved={...p,scene:p.scene.map(n=>({...n,loops:[makeMotionLoop('motion',PRESETS[1])]}))};assert.equal(ungroup(moved,[],g.id!).project,moved);
 const n={...moved.scene[0],pivot:{x:35,y:20}};const pose=animatedInstance(n,1,12);const before=mapPoint(n,n.pivot),after=mapPoint(pose,n.pivot);assert.ok(Math.hypot(before.x-after.x,before.y-after.y)<1e-8);
});
test('depth reordering is level-local and moves selected objects one step',()=>{
 const p=sample(4),ids=p.scene.map(n=>n.id);assert.deepEqual(reorderDepth(p.scene,[ids[1]],'above').map(n=>n.id),[ids[0],ids[2],ids[1],ids[3]]);
 assert.deepEqual(reorderDepth(p.scene,[ids[1],ids[2]],'below').map(n=>n.id),[ids[1],ids[2],ids[0],ids[3]]);
 const g=makeGroup(p,[],[ids[0],ids[1]],'Groupe');const children=childrenAt(g.project,[g.id!]);const result=replaceScope(g.project,[g.id!],reorderDepth(children,[ids[0]],'above'),'above');assert.deepEqual(childrenAt(result,[g.id!]).map(n=>n.id),[ids[1],ids[0]]);assert.deepEqual(result.scene.map(n=>n.id),g.project.scene.map(n=>n.id));
});
