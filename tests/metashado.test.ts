import test from 'node:test';
import assert from 'node:assert/strict';
import {SHADOS} from '../src/shados.ts';
import {empty,createItem,makeGroup,replaceScope,itemsAt,validateProject,mapPoint,inversePoint,type Project,type Story,type Motion,type Shado} from '../src/model.ts';
import {pose,phase,storyAt,cameraAt,projectPoint,unprojectPoint} from '../src/clock.ts';
import {renderScene,exportSvg,sceneBounds,thumbnail} from '../src/render.ts';
import {cameraGesture,DEFAULT_FRAME,fitCanvas,containsBox} from '../src/canvasView.ts';
import {alignContours} from '../src/morph.ts';
const two=():Project=>({...empty(),items:[createItem('s-butterfly',270,260),createItem('s-moon',530,260)]});
test('100 unique native silhouettes, with valid paths and no remote resources',()=>{
 assert.equal(SHADOS.length,100);assert.equal(new Set(SHADOS.map(c=>c.id)).size,100);assert.doesNotThrow(()=>validateProject(empty(),SHADOS));
 for(const c of SHADOS){const svg=thumbnail(c,empty());assert.match(svg,/<path/);assert.doesNotMatch(svg,/<script|href=|https?:[^"]*(?:png|jpeg)/)}
});
test('recursive grouping and copy-on-write preserve reusable original group',()=>{
 const p=two(),r=makeGroup(p,[],p.items.map(n=>n.id),'group')!;assert.equal(r.project.items.length,1);const original=r.project.items[0].ref;
 const child=itemsAt(r.project,[r.id]);assert.equal(child.length,2);
 const changed=replaceScope(r.project,[r.id],child.map(c=>({...c,x:c.x+15})));
 assert.notEqual(changed.items[0].ref,original);assert.equal(itemsAt(r.project,[r.id])[0].x,child[0].x);assert.equal(itemsAt(changed,[r.id])[0].x,child[0].x+15);
 assert.doesNotThrow(()=>validateProject(changed,SHADOS));
});
test('story preserves selection order and has a non-repeating ending',()=>{
 const p=two(),r=makeGroup(p,[],[p.items[1].id,p.items[0].id],'story')!;const c=r.project.components.at(-1) as Story;
 assert.equal(c.kind,'story');assert.equal(c.steps[0].item.ref,'s-moon');assert.equal(storyAt(c,100).step.item.ref,'s-butterfly');assert.ok(storyAt(c,100).local>90);
 assert.equal(storyAt({...c,loop:true},8).step.item.ref,'s-moon');
});
test('independent oscillators and pivot-preserving rotation',()=>{
 const x=createItem('s-moon');x.pivot={x:22,y:-12};x.motion={kind:'turn',duration:4,mode:'loop',repeats:1};
 const a=pose(x,1),p=mapPoint(x,x.pivot),q=mapPoint(a,a.pivot);assert.ok(Math.hypot(p.x-q.x,p.y-q.y)<1e-8);assert.deepEqual(pose(x,4),pose(x,0));
 const m:Motion={kind:'drift',duration:4,mode:'pingpong',repeats:3};assert.equal(phase(m,4),1);assert.equal(phase(m,8),0);assert.equal(phase({...m,mode:'repeat'},12),1);
});
test('animated negative stamp cuts a live mask; positive stamp is retained',()=>{
 const p=two(),n=p.items[0],h=createItem('s-star',0,0);h.scale=.45;h.motion={kind:'turn',duration:4,mode:'loop',repeats:1};n.holes=[h];n.inlays=[createItem('s-feather',120,0)];
 const a=renderScene(p,{view:p.frame,time:0}),b=renderScene(p,{view:p.frame,time:1});assert.match(a,/<mask id=/);assert.match(a,/fill="black"/);assert.notEqual(a,b);assert.equal(n.holes[0].rotation,0);assert.doesNotThrow(()=>validateProject(p,SHADOS));
});
test('pencil and erase are ordered, reversible operations on a custom shado',()=>{
 const c:Shado={id:'myshape',name:'Dessin',kind:'shado',category:'Personnel',paths:[],marks:[{op:'add',size:20,points:[{x:0,y:0},{x:30,y:0}]},{op:'erase',size:8,points:[{x:15,y:0}]}]};
 const p={...empty(),components:[c],items:[createItem(c.id)]};
 const out=exportSvg(p);assert.match(out,/stroke="white" stroke-width="20"/);assert.match(out,/stroke="black" stroke-width="8"/);assert.ok(out.indexOf('stroke="white"')<out.indexOf('stroke="black"'));assert.doesNotThrow(()=>validateProject(p,SHADOS));
});
test('three-depth parallax is invertible when touching objects',()=>{
 const a={x:724,y:150};for(const plane of [0,1,2]){const q=unprojectPoint(projectPoint(a,DEFAULT_FRAME,plane),DEFAULT_FRAME,plane);assert.ok(Math.hypot(a.x-q.x,a.y-q.y)<1e-8)}
 assert.ok(projectPoint(a,DEFAULT_FRAME,0).x<projectPoint(a,DEFAULT_FRAME,2).x);
});
test('camera travels continuously, freezes at the final view or returns in loop',()=>{
 const a=DEFAULT_FRAME,b={x:1000,y:-250,w:400,h:260},keys=[{view:a,duration:4},{view:b,duration:4}];
 assert.deepEqual(cameraAt(keys,a,0,false),a);const middle=cameraAt(keys,a,2,false);assert.ok(middle.w>400&&middle.w<800);assert.deepEqual(cameraAt(keys,a,10,false),b);assert.deepEqual(cameraAt(keys,a,8,true),a);
});
test('canvas pan and pinch do not modify object positions, distant bounds fit',()=>{
 const p=two(),before=JSON.stringify(p);const b=cameraGesture(DEFAULT_FRAME,[{x:100,y:100}],[{x:200,y:40}],{x:400,y:260},1);assert.deepEqual(b,{x:-100,y:60,w:800,h:520});assert.equal(JSON.stringify(p),before);p.items[1].x=10000;assert.ok(containsBox(fitCanvas(sceneBounds(p,p.items)),sceneBounds(p,p.items)!));
});
test('aligned morph contours have stable start orientation and a real interpolated polygon',()=>{
 const a=[{x:0,y:0},{x:3,y:0},{x:3,y:3},{x:0,y:3}],m=alignContours(a,[a[2],a[1],a[0],a[3]]);assert.deepEqual(m.from,m.to);
 const p=two(),r=makeGroup(p,[],p.items.map(n=>n.id),'story')!;const s=r.project.components.at(-1) as Story;s.steps[0].transition='morph';s.steps[0].morph=alignContours(a,a.map(v=>({x:v.x*2,y:v.y*2})));assert.match(renderScene(r.project,{view:p.frame,time:3.7}),/<polygon points=/);
});
test('project rejects invalid paths or cyclic components',()=>{
 const p=empty();p.components=[{id:'bad',name:'bad',kind:'shado',category:'x',paths:[{d:'<script>'}]}];assert.throws(()=>validateProject(p,SHADOS));
 p.components=[{id:'cycle',name:'cycle',kind:'group',items:[createItem('cycle')]}];assert.throws(()=>validateProject(p,SHADOS));
});
test('pivot coordinate roundtrip with scale, rotation, and mirroring',()=>{
 const n={...createItem('s-eye',12,-35),scale:2,rotation:73,flip:true},p={x:31,y:9},q=inversePoint(n,mapPoint(n,p));assert.ok(Math.hypot(q.x-p.x,q.y-p.y)<1e-8)
});
test('static export uses independently stored frame and contains no external media',()=>{
 const p=two();p.frame={x:420,y:30,w:400,h:260};const svg=exportSvg(p);assert.match(svg,/viewBox="420 30 400 260"/);assert.match(svg,/overflow="hidden"/);assert.doesNotMatch(svg,/<script|<image|href=/);
 assert.deepEqual(validateProject(JSON.parse(JSON.stringify(p)),SHADOS).frame,p.frame);
});
test('SVG logo has a white sun and an ajoured butterfly',async()=>{
 const {readFile}=await import('node:fs/promises');const logo=await readFile('public/icon.svg','utf8');assert.match(logo,/<circle[^>]*fill="#fffdf3"/);assert.match(logo,/fill-rule="evenodd"/);assert.doesNotMatch(logo,/<image|href=/);
});
