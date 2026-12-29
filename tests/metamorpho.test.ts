import test from 'node:test';
import assert from 'node:assert/strict';
import {LIBRARY,sketch} from '../src/metamorpho/library.ts';
import {empty,frame,centered,groupNodes,flatten,flattenFrame,cloneNode,plan,interpolate,assignment,resample,freeze,timeline,atTime,eraseNode,warp,validate,inkPoints,pathD,type Stroke,type Project} from '../src/metamorpho/engine.ts';
const line=(x=0,y=0):Stroke=>({points:[{x,y},{x:x+100,y}]});
const flower=LIBRARY.find(e=>e.name==='Fleur')!.node;
const bird=LIBRARY.find(e=>e.name==='Oiseau')!.node;
const pair=():Project=>({...empty(),loop:false,frames:[frame('A',[{...cloneNode(flower),x:400,y:250}]),frame('B',[{...cloneNode(bird),x:400,y:250}])]});
test('all original library entries have finite center-lines and unique IDs',()=>{
 assert.equal(LIBRARY.length,93);assert.equal(new Set(LIBRARY.map(e=>e.id)).size,LIBRARY.length);
 for(const e of LIBRARY){const s=flatten(e.node);assert.ok(s.length);assert.ok(s.every(a=>a.points.length>=2&&a.points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y))));assert.doesNotThrow(()=>validate({...empty(),library:[e.node]}));}
});
test('minimum cost assignment avoids greedy conflict',()=>assert.deepEqual(assignment([[1,2],[1,100]]),[1,0]));
test('open stroke reversal is chosen automatically',()=>{const a=line(),b={points:[...a.points].reverse()},p=plan([a],[b]);assert.equal(p.length,1);assert.ok(p[0].a.every((q,i)=>Math.hypot(q.x-p[0].b[i].x,q.y-p[0].b[i].y)<1e-8))});
test('closed paths preserve their shape when shifted in starting point',()=>{const a=sketch('M 0 0 L 100 0 L 100 100 L 0 100 Z')[0], b={...a,points:[...a.points.slice(1),a.points[0]]};const p=plan([a],[b]);assert.ok(p[0].a.every((q,i)=>Math.hypot(q.x-p[0].b[i].x,q.y-p[0].b[i].y)<10))});
test('unequal path counts dissolve unmatched strokes without invalid geometry',()=>{const p=plan([line()],[line(),line(500,200)]);assert.equal(p.length,2);assert.equal(interpolate(p,0).length,1);assert.equal(interpolate(p,1).length,2);assert.ok(interpolate(p,.5).every(s=>s.points.every(q=>Number.isFinite(q.x))))});
test('guided points are honored and push bends only the intermediate path',()=>{const a=line(),b=line(0,100),g={a:0,b:0,at:.25,bt:.75,push:{x:0,y:50}};const p=plan([a],[b],[g]);assert.equal(p[0].a[24].x,25);assert.equal(p[0].b[24].x,75);assert.equal(interpolate(p,.5)[0].points[24].y,100);assert.equal(interpolate(p,0)[0].points[24].y,0);assert.ok(Math.abs(interpolate(p,1)[0].points[24].y-100)<1e-8)});
test('grouping keeps exact geometry; erasing and warp retain nested children',()=>{const a=centered('one',[line(10,30)]),b=centered('two',[line(100,300)]),g=groupNodes([a,b]);assert.deepEqual(flatten(g),[...flatten(a),...flatten(b)]);const w=warp(g,{x:10,y:30},{x:30,y:50});assert.equal(w.children.length,2);assert.notDeepEqual(flatten(w),flatten(g));const e=eraseNode(g,[{x:60,y:30}]);assert.equal(e.children.length,2);assert.ok(flatten(e).length>2)});
test('film endpoints are the original editables and freezing preserves total duration',()=>{const p=pair(),s=timeline(p);assert.deepEqual(atTime(p,s,0).strokes,flattenFrame(p.frames[0]));assert.deepEqual(atTime(p,s,2).strokes,flattenFrame(p.frames[1]));const q=freeze(p,s,1.5);assert.equal(q.project.frames.length,3);assert.equal(q.index,1);assert.equal(timeline(q.project).reduce((v,s)=>v+s.duration,0),2);assert.doesNotThrow(()=>validate(q.project));assert.deepEqual(atTime(q.project,timeline(q.project),1.5).strokes,flattenFrame(q.project.frames[1]))});
test('loop closes and ink rendering is deterministic with continuous motion',()=>{const p={...pair(),loop:true},s=timeline(p);assert.deepEqual(atTime(p,s,0).strokes,atTime(p,s,4).strokes);assert.deepEqual(inkPoints(line(),.01),inkPoints(line(),.01));assert.notDeepEqual(inkPoints(line(),.01),inkPoints(line(),.09));assert.ok(inkPoints(line(),.01).every((p,i)=>Math.hypot(p.x-inkPoints(line(),.01001)[i].x,p.y-inkPoints(line(),.01001)[i].y)<.001));assert.notDeepEqual(inkPoints(line(),.01),inkPoints(line(),.3));assert.match(pathD(line()),/^M/)});
test('project rejects malformed points and accepts round-trip JSON',()=>{const p=pair();assert.deepEqual(validate(JSON.parse(JSON.stringify(p))),p);assert.throws(()=>validate({...p,paper:'url(external)'}));assert.throws(()=>validate({...p,frames:[]}))});

test('nested opacity multiplies and survives project validation',()=>{const child={...centered('child',[line()]),opacity:.5};const parent={...groupNodes([child]),opacity:.4};assert.ok(Math.abs((flatten(parent)[0].opacity??1)-.2)<1e-8);assert.doesNotThrow(()=>validate({...empty(),library:[parent]}));});

test('new frames default to one second hold and one second morph',()=>{const f=frame();assert.equal(f.hold,1);assert.equal(f.duration,1)});
