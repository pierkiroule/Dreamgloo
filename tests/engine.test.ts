import test from 'node:test';
import assert from 'node:assert/strict';
import {empty,instance,group,validGraph,validateProject,bounds,maskPath,commitScene} from '../src/engine.ts';
const fixture=()=>({...empty(),photos:[{id:'p',name:'test',data:'data:image/png;base64,AA==',width:100,height:100}],fragments:[{id:'f',name:'test',photoId:'p',mask:{kind:'rect' as const,points:[{x:10,y:15},{x:70,y:85}]}}]});
test('manual cut geometry',()=>{const m=fixture().fragments[0].mask;assert.deepEqual(bounds(m),{x:10,y:15,w:60,h:70});assert.equal(maskPath(m),'M10 15h60v70h-60Z')});
test('nested symbols retain distinct instances, offsets and references',()=>{const p=fixture();p.scene=[instance('f',100,100),instance('f',200,200)];const g=group(p,p.scene.map(n=>n.id),'pair');assert.equal(g.scene.length,1);assert.equal(g.symbols[0].children[0].x,-50);const h=group(g,g.scene.map(n=>n.id),'nested');assert.equal(h.symbols.length,2);assert.equal(h.symbols[1].children[0].ref,g.symbols[0].id);assert(validGraph(h));assert.deepEqual(validateProject(JSON.parse(JSON.stringify(h))),h)});
test('cycle and missing reference rejected',()=>{const p=fixture();p.symbols=[{id:'s',name:'cycle',children:[instance('s')]}];assert(!validGraph(p));assert.throws(()=>validateProject(p));p.symbols=[];p.scene=[instance('missing')];assert.throws(()=>validateProject(p))});
test('operation records previous and new state',()=>{const p=fixture();const q=commitScene(p,[instance('f')],'add');assert.deepEqual(q.history[0].before,[]);assert.deepEqual(q.history[0].after,q.scene);assert.equal(p.scene.length,0)});
test('untrusted external image references rejected',()=>{const p=fixture();p.photos[0].data='https://example.com/image.jpg';assert.throws(()=>validateProject(p))});
