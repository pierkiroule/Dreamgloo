import test from 'node:test';
import assert from 'node:assert/strict';
import {SHADOS} from '../src/shados.ts';
import {empty,createItem,makeGroup,ungroup,intersectItems,duplicateItems,simplifyTrace,defaultSwarm,replaceScope,itemsAt,validateProject,mapPoint,inversePoint,type Project,type Story,type Motion,type Shado,type Item,type KeyTrack,initialPose,readPose,applyPose,motionLayers,transformGesture} from '../src/model.ts';
import {pose,keyPose,phase,storyAt,cameraAt,projectPoint,unprojectPoint} from '../src/clock.ts';
import {renderScene,exportSvg,sceneBounds,thumbnail} from '../src/render.ts';
import {cameraGesture,DEFAULT_FRAME,fitCanvas,containsBox} from '../src/canvasView.ts';
import {alignContours,maskContours,pairRings} from '../src/morph.ts';
const two=():Project=>({...empty(),items:[createItem('s-butterfly',270,260),createItem('s-moon',530,260)]});
test('108 unique native silhouettes, with valid paths and no remote resources',()=>{
 assert.equal(SHADOS.length,108);assert.equal(new Set(SHADOS.map(c=>c.id)).size,108);assert.doesNotThrow(()=>validateProject(empty(),SHADOS));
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
 const {readFile}=await import('node:fs/promises');const logo=await readFile('public/brand/metashado-legacy.svg','utf8');assert.match(logo,/<circle[^>]*fill="#fffdf3"/);assert.match(logo,/fill-rule="evenodd"/);assert.doesNotMatch(logo,/<image|href=/);
});

test('all 108 library entries have a deterministic animated mode and 8 particle sets',()=>{
 assert.equal(SHADOS.filter(c=>c.particles).length,8);
 for(const c of SHADOS){assert.ok(c.natural);const n=createItem(c.id),p={...empty(),items:[n]};const still=renderScene(p,{view:p.frame,time:0});assert.equal(still,renderScene(p,{view:p.frame,time:1}));n.animated=true;assert.notEqual(renderScene(p,{view:p.frame,time:0}),renderScene(p,{view:p.frame,time:1}),c.name);assert.doesNotThrow(()=>validateProject(p,SHADOS))}
});
test('multi-contour extraction preserves holes and disconnected shapes, pairs unequal topology',()=>{
 const w=30,h=30,a=new Uint8Array(w*h),b=new Uint8Array(w*h);
 for(let y=2;y<20;y++)for(let x=2;x<20;x++)if(!(x>=7&&x<15&&y>=7&&y<15))a[y*w+x]=1;
 for(let y=22;y<27;y++)for(let x=22;x<27;x++)a[y*w+x]=1;
 for(let y=4;y<25;y++)for(let x=4;x<25;x++)b[y*w+x]=1;
 const x=maskContours(a,w,h),y=maskContours(b,w,h);assert.equal(x.length,3);assert.equal(y.length,1);const m=pairRings(x,y)!;assert.equal(m.rings!.length,3);assert.ok(m.rings!.every(r=>r.from.length===80&&r.to.length===80));
});
test('direct metamorphosis is reversible, finite or repeated; stored rings are rendered',()=>{
 const p=two(),r=makeGroup(p,[],p.items.map(n=>n.id),'story')!,c=r.project.components.at(-1) as Story;
 c.metamorph=true;c.mode='pingpong';c.steps[0].transition='morph';const ring=[{x:0,y:0},{x:30,y:0},{x:15,y:30}];c.steps[0].morph=pairRings([ring],[ring.map(a=>({x:a.x*2,y:a.y*2}))])!;
 assert.equal(storyAt(c,0).mix,0);assert.equal(storyAt(c,4).mix,1);assert.equal(storyAt(c,8).mix,0);assert.equal(storyAt(c,2).mix,.5);
 assert.equal(storyAt({...c,mode:'once'},48).mix,1);assert.equal(storyAt({...c,mode:'repeat',repeats:2},36).mix,1);
 assert.match(renderScene(r.project,{view:p.frame,time:2}),/d="M0 0 L/);assert.doesNotThrow(()=>validateProject(r.project,SHADOS));
});
test('ungroup preserves child coordinates under a rotated scaled mirrored parent and allows nested copies',()=>{
 const p=two(),r=makeGroup(p,[],p.items.map(n=>n.id),'group')!;const n=r.project.items[0];n.rotation=45;n.scale=1.5;n.flip=true;
 const children=itemsAt(r.project,[n.id]);const q=ungroup(r.project,[],n.id)!;
 for(let i=0;i<children.length;i++){const a={x:23,y:12},expected=mapPoint(n,mapPoint(children[i],a)),actual=mapPoint(q.project.items[i],a);assert.ok(Math.hypot(expected.x-actual.x,expected.y-actual.y)<1e-8)}
 assert.equal(q.project.items.length,2);
});
test('camera reverse retraces identical zoom positions',()=>{
 const a=DEFAULT_FRAME,b={x:1000,y:-250,w:400,h:260},keys=[{view:a,duration:4},{view:b,duration:4}];
 assert.deepEqual(cameraAt(keys,a,2,false,true),cameraAt(keys,a,6,false,true));assert.deepEqual(cameraAt(keys,a,8,false,true),a);
});

test('finger stroke simplification retains endpoints, corners and plain data',()=>{
 const points=Array.from({length:101},(_,i)=>({x:i,y:i<=50?0:i-50}));const a=simplifyTrace(points,1);
 assert.deepEqual(a,[points[0],points[50],points[100]]);assert.equal(points.length,101);
});
test('intersection stencil preserves local transformation including rotation and mirroring',()=>{
 const p=two();p.items[0].rotation=23;p.items[0].flip=true;p.items[0].scale=1.5;p.items[1].rotation=91;p.items[1].scale=.8;
 const r=intersectItems(p,[],p.items.map(n=>n.id))!,n=r.project.items[0],b=n.clips![0],v={x:22,y:13};
 const a=mapPoint(n,mapPoint(b,v)),expected=mapPoint(p.items[1],v);assert.ok(Math.hypot(a.x-expected.x,a.y-expected.y)<1e-8);
 assert.equal(r.project.items.length,1);assert.match(renderScene(r.project,{view:p.frame,time:0}),/<mask/);assert.doesNotThrow(()=>validateProject(r.project,SHADOS));
});
test('two postures preserve a pivot, reach a target and return exactly on the cyclic clock',()=>{
 const n:Item={...createItem('s-butterfly',75,95),pivot:{x:-20,y:12}};n.motion={kind:'pose',mode:'pingpong',duration:3,repeats:1,target:{x:12,y:-7,scale:1.4,rotation:90}};
 const b=pose(n,3);assert.ok(Math.abs(b.x-87)<1e-8&&Math.abs(b.y-88)<1e-8);assert.equal(b.rotation,90);assert.equal(b.scale,1.4);assert.deepEqual(pose(n,6),pose(n,0));
});
test('linked group updates all instances, copy-on-write still isolates',()=>{
 const p=two(),r=makeGroup(p,[],p.items.map(n=>n.id),'group')!,n=r.project.items[0],copy={...n,id:'linked-copy',x:700};const shared={...r.project,items:[n,copy]};
 const newItems=itemsAt(shared,[n.id]).map(n=>({...n,x:n.x+45}));const linked=replaceScope(shared,[n.id],newItems,true);
 assert.equal(linked.items[0].ref,linked.items[1].ref);assert.equal(itemsAt(linked,[copy.id])[0].x,newItems[0].x);
 const isolated=replaceScope(shared,[n.id],newItems);assert.notEqual(isolated.items[0].ref,isolated.items[1].ref);assert.doesNotThrow(()=>validateProject(linked,SHADOS));
});
test('multiplication makes linked instances with deterministic progressive phase offsets',()=>{
 const p=two(),r=duplicateItems(p,[],[p.items[0].id],4,90,.18);assert.equal(r.ids.length,4);const clones=r.project.items.slice(2);
 assert.ok(clones.every(n=>n.ref===p.items[0].ref&&n.motion?.kind==='sway'));assert.equal(clones[3].offset,.72);assert.equal(clones[3].x,p.items[0].x+360);
});
test('master clock snaps every cyclic period (including pingpong) while leaving linear stories untouched',()=>{
 assert.deepEqual(divisors(12),[12,6,4,3,2,1]);assert.equal(snapCycle(7,12),6);
 const m={kind:'pose' as const,duration:4,mode:'pingpong' as const,repeats:1,target:{x:20,y:0,rotation:0,scale:1}};
 assert.equal(syncedMotion(m,12).duration,3);assert.equal(syncedMotion({...m,mode:'once'},12).duration,4);
 const p=two();const story=makeGroup(p,[],p.items.map(n=>n.id),'story')!.project.components.at(-1) as Story;assert.equal(storyClock(story,5,12),5);assert.equal(storyClock({...story,loop:true},12,12)%8,0);
});
test('all cyclic root motions, swarms, library particles and staggered groups return at the master cycle',()=>{
 const p=two();p.loopSeconds=12;p.items[0].swarm={...defaultSwarm(),duration:7,path:'orbit'};p.items[0].animated=true;p.items[1].motion={kind:'pulse',duration:5,mode:'loop',repeats:1};
 p.items.push({...createItem('s-particles-rain'),animated:true});
 const group=makeGroup(p,[],[p.items[0].id,p.items[1].id],'group')!;const g=group.project.components.at(-1)!;if(g.kind==='group')g.stagger=.18;
 const a=renderScene(group.project,{view:p.frame,time:0}),b=renderScene(group.project,{view:p.frame,time:12});
 assert.equal(a,b);assert.equal(linearReason(group.project,SHADOS),null);assert.doesNotThrow(()=>validateProject(group.project,SHADOS));
});
test('non-cyclic camera and narrative are flagged instead of forced into a looping ending',()=>{
 const p=two();p.camera=[{view:p.frame,duration:4},{view:{...p.frame,x:100},duration:3}];p.loopSeconds=12;assert.match(linearReason(p,SHADOS)!,/caméra/);p.cameraReverse=true;assert.equal(linearReason(p,SHADOS),null);
});
import {divisors,snapCycle,syncedMotion,storyClock,linearReason} from '../src/smart.ts';

test('multi-pose editing is exact at saved frames and returns continuously',()=>{
 const n=createItem('s-butterfly',100,200);n.pivot={x:22,y:-12};
 const k:KeyTrack={frames:[initialPose(),{x:80,y:50,rotation:90,scale:2},{x:120,y:-35,rotation:180,scale:.5}],duration:8,mode:'pingpong',enabled:true};
 n.keyframes=k;
 assert.deepEqual(keyPose(n,k,2),applyPose(n,k.frames[1]));
 assert.deepEqual(keyPose(n,k,4),applyPose(n,k.frames[2]));
 assert.deepEqual(keyPose(n,k,6),applyPose(n,k.frames[1]));
 assert.deepEqual(keyPose(n,k,8),n);
 assert.deepEqual(readPose(n,applyPose(n,k.frames[1])),k.frames[1]);
 assert.deepEqual(keyPose(n,{...k,mode:'once'},100),applyPose(n,k.frames[2]));
 assert.deepEqual(keyPose(n,{...k,mode:'loop'},8),n);
 assert.ok(Math.abs(keyPose(n,k,8-.001).x-n.x)<.001);
});
test('stacked effects can be switched independently with no loss of keyframes',()=>{
 const n=createItem('s-moon');n.keyframes={frames:[initialPose(),{x:100,y:50,rotation:0,scale:1}],duration:4,mode:'pingpong',enabled:true};
 n.motions=[{enabled:true,motion:{kind:'float',duration:4,mode:'loop',repeats:1}},{enabled:true,motion:{kind:'turn',duration:4,mode:'loop',repeats:1}}];
 const both=pose(n,1);assert.equal(both.rotation,90);assert.equal(both.y,n.y+25-20);
 const one=pose({...n,motions:n.motions.map(l=>({...l,enabled:l.motion.kind!=='turn'}))},1);assert.equal(one.rotation,0);assert.equal(one.y,both.y);
 assert.deepEqual(pose(n,0,12),pose(n,12,12));
 const p={...empty(),items:[n]};assert.deepEqual(validateProject(JSON.parse(JSON.stringify(p)),SHADOS).items[0],n);
 assert.throws(()=>validateProject({...p,items:[{...n,keyframes:{...n.keyframes,frames:[{x:7,y:0,rotation:0,scale:1}]}}]},SHADOS));
});
test('two-touch object gesture anchors the midpoint, scales and rotates',()=>{
 const n=createItem('s-moon',100,100);n.rotation=15;n.flip=true;
 const start=[{x:90,y:100},{x:110,y:100}],end=[{x:150,y:80},{x:150,y:120}];
 const local=inversePoint(n,{x:100,y:100}),next=transformGesture(n,start,end);
 assert.equal(next.scale,2);assert.equal(next.rotation,105);
 const q=mapPoint(next,local);assert.ok(Math.hypot(q.x-150,q.y-100)<1e-8);
});
test('explicit empty layers disable legacy natural motion and multiplication restores a visible cascade',()=>{
 const n=createItem('s-butterfly');n.animated=true;n.motions=[];
 assert.deepEqual(pose(n,1,undefined,{kind:'float',duration:4,mode:'loop',repeats:1}),n);
 const p={...empty(),items:[{...n,animated:false}]},r=duplicateItems(p,[],[n.id],2,50,.18);
 assert.ok(r.project.items.every(a=>motionLayers(a).some(l=>l.enabled)));
});
test('animation stack and poses affect SVG output, including an emitter container',()=>{
 const n=createItem('s-butterfly');n.swarm=defaultSwarm();n.keyframes={frames:[initialPose(),{x:100,y:0,rotation:0,scale:1}],duration:4,mode:'pingpong',enabled:true};
 n.motions=[{enabled:true,motion:{kind:'turn',duration:4,mode:'loop',repeats:1}}];
 const p={...empty(),items:[n],loopSeconds:12 as const};
 const out=(time:number)=>renderScene(p,{view:p.frame,time});
 assert.notEqual(out(0),out(1));assert.equal(out(0),out(12));
 assert.match(out(1),/translate\(450 260\) rotate\(90\)/);
});
