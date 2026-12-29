import test from 'node:test';
import assert from 'node:assert/strict';
import {artMarks,EFFECTS,paperGrain,pigmentColor,svgMark} from '../src/metamorpho/art.ts';
import {empty,frame,centered,plan,interpolate,validate,type Stroke,type Effect} from '../src/metamorpho/engine.ts';
import {LIBRARY} from '../src/metamorpho/library.ts';
const line:Stroke={points:[{x:80,y:100},{x:160,y:210},{x:260,y:80},{x:360,y:250}],pigment:[1,0,0],wash:.8,weight:1.2};
const closed={...line,closed:true};
test('pigments, wash and nib interpolate with the geometry',()=>{
 const b:Stroke={...line,pigment:[0,1,0],wash:.2,weight:.8};
 const m=interpolate(plan([line],[b]),.5)[0];
 assert.deepEqual(m.pigment,[.5,.5,0]);assert.ok(Math.abs(m.wash!-.5)<1e-8);assert.equal(m.weight,1);
});
test('three styles are distinct and deterministic',()=>{
 const marks=artMarks([closed],{style:'watercolor'});assert.deepEqual(marks,artMarks([closed],{style:'watercolor'}));
 assert.ok(marks.some(m=>m.kind==='ink'&&m.opacity<1&&m.fill==='#252724'));assert.ok(artMarks([closed],{style:'dry'}).every(m=>m.kind==='ink'));
 assert.notDeepEqual(marks,artMarks([closed],{style:'wet'}));assert.equal(paperGrain(),paperGrain());
 assert.equal(pigmentColor([1,0,0]),'#c5c2ba');
});
test('seven effects create distinct, deterministic marks and converge at endpoints',()=>{
 const opts={style:'watercolor' as const,live:true,time:1.23,progress:.5};
 const all=Object.keys(EFFECTS) as Effect[];
 assert.equal(new Set(all.map(effect=>JSON.stringify(artMarks([line,closed],{...opts,effect})))).size,all.length);
 const start=artMarks([line,closed],{...opts,progress:0});
 for(const effect of all){const m=artMarks([line,closed],{...opts,effect});assert.ok(m.every(v=>Number.isFinite(v.opacity)&&!/(NaN|Infinity)/.test(svgMark(v))));assert.deepEqual(artMarks([line,closed],{...opts,effect,progress:0}),start);}
});
test('catalogue and legacy documents keep valid painting metadata',()=>{
 const p={...empty(),frames:[frame('test',[centered('encre',[line])])],library:LIBRARY.map(e=>e.node)};
 assert.doesNotThrow(()=>validate(JSON.parse(JSON.stringify(p))));
 const {artStyle,effect,...legacy}=p;assert.doesNotThrow(()=>validate(legacy));
 assert.throws(()=>validate({...p,effect:'bad'}));assert.throws(()=>validate({...p,frames:[frame('bad',[centered('bad',[{...line,wash:2}])])]}));
});
test('VP8/WebM writer accepts a valid RIFF chunk and rejects other formats',async()=>{
 const {extractVp8,webm}=await import('../src/metamorpho/webm.ts');
 const data=new Uint8Array([82,73,70,70,16,0,0,0,87,69,66,80,86,80,56,32,4,0,0,0,1,2,3,4]);
 assert.deepEqual(extractVp8(data),new Uint8Array([1,2,3,4]));
 assert.throws(()=>extractVp8(new Uint8Array(24)));
 const blob=webm([extractVp8(data)],800,800,24);
 assert.equal(blob.type,'video/webm');assert.ok(blob.size>50);
 assert.deepEqual(new Uint8Array(await blob.arrayBuffer()).slice(0,4),new Uint8Array([0x1a,0x45,0xdf,0xa3]));
});
