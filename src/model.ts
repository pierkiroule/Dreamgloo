export type Point={x:number;y:number};
export type Box={x:number;y:number;w:number;h:number};
export type Plane=0|1|2;
export type MotionKind='float'|'sway'|'pulse'|'turn'|'drift'|'gesture'|'pose';
export type PlayMode='loop'|'pingpong'|'once'|'repeat';
export type Motion={kind:MotionKind;duration:number;mode:PlayMode;repeats:number;trace?:Point[];target?:{x:number;y:number;rotation:number;scale:number}};
export type KeyPose={x:number;y:number;rotation:number;scale:number};
export type KeyTrack={frames:KeyPose[];duration:number;mode:'loop'|'pingpong'|'once';enabled:boolean};
export type MotionLayer={motion:Motion;enabled:boolean};
export const initialPose=():KeyPose=>({x:0,y:0,rotation:0,scale:1});
export function motionLayers(n:Item,natural?:Motion):MotionLayer[]{return n.motions??(n.motion?[{motion:n.motion,enabled:true}]:n.animated&&natural?[{motion:natural,enabled:true}]:[])}
export const readPose=(base:Item,n:Item):KeyPose=>({x:n.x-base.x,y:n.y-base.y,rotation:n.rotation-base.rotation,scale:n.scale/base.scale});
export const applyPose=(base:Item,k:KeyPose):Item=>({...base,x:base.x+k.x,y:base.y+k.y,rotation:base.rotation+k.rotation,scale:base.scale*k.scale});
export type ShapePath={d:string;stroke?:number};
export type Swarm={count:number;spread:number;size:number;duration:number;path:'float'|'orbit'|'fall'|'wave';stagger:number};
export type Item={id:string;ref:string;x:number;y:number;scale:number;rotation:number;plane:Plane;pivot:Point;flip?:boolean;motion?:Motion;motions?:MotionLayer[];keyframes?:KeyTrack;animated?:boolean;swarm?:Swarm;offset?:number;holes:Item[];inlays?:Item[];clips?:Item[]};
export type InkMark={op:'add'|'erase';points:Point[];size:number};
export type ParticleKind='birds'|'leaves'|'rain'|'dust'|'butterflies'|'fish'|'stars'|'petals';
export type Shado={id:string;name:string;kind:'shado';category:string;paths:ShapePath[];marks?:InkMark[];particles?:ParticleKind;natural?:Motion};
export type Group={id:string;name:string;kind:'group';items:Item[];stagger?:number};
export type Transition='cut'|'dissolve'|'reveal'|'morph';
export type Morph={from:Point[];to:Point[];rings?:{from:Point[];to:Point[]}[]};
export type StoryStep={item:Item;duration:number;transition:Transition;morph?:Morph};
export type Story={id:string;name:string;kind:'story';steps:StoryStep[];loop:boolean;metamorph?:boolean;mode?:PlayMode;repeats?:number;easing?:'smooth'|'pulse'|'elastic'};
export type Component=Shado|Group|Story;
export type Light='aube'|'lune'|'brume'|'ambre'|'nuit';
export type CameraKey={view:Box;duration:number};
export type Project={version:1;title:string;items:Item[];components:Component[];light:Light;frame:Box;camera:CameraKey[];cameraLoop:boolean;cameraReverse?:boolean;loopSeconds?:12|30|60};
export const uid=()=>crypto.randomUUID();
export const FRAME:Box={x:0,y:0,w:800,h:520};
export const empty=():Project=>({version:1,title:'Mon théâtre',items:[],components:[],light:'ambre',frame:{...FRAME},camera:[],cameraLoop:false});
export function createItem(ref:string,x=400,y=260):Item{return {id:uid(),ref,x,y,scale:1,rotation:0,plane:1,pivot:{x:0,y:0},holes:[]}}
const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<1e10;
export const validBox=(v:unknown):v is Box=>!!v&&typeof v==='object'&&[...(Object.values(v as Box))].every(finite)&&finite((v as Box).x)&&finite((v as Box).y)&&finite((v as Box).w)&&finite((v as Box).h)&&(v as Box).w>=80&&(v as Box).w<=80_000_000&&Math.abs((v as Box).h-(v as Box).w*520/800)<.00001*(v as Box).w;
const validPoint=(v:Point)=>!!v&&finite(v.x)&&finite(v.y);
const validPath=(v:ShapePath)=>!!v&&typeof v.d==='string'&&v.d.length<100000&&/^[MmLlHhVvCcSsQqTtAaZz0-9eE+.,\s-]+$/.test(v.d)&&(v.stroke===undefined||finite(v.stroke)&&v.stroke>0&&v.stroke<=200);
const validMotion=(m:Motion)=>!!m&&['float','sway','pulse','turn','drift','gesture','pose'].includes(m.kind)&&['loop','pingpong','once','repeat'].includes(m.mode)&&finite(m.duration)&&m.duration>=.5&&m.duration<=60&&Number.isInteger(m.repeats)&&m.repeats>=1&&m.repeats<=20&&(m.trace===undefined||Array.isArray(m.trace)&&m.trace.length<=500&&m.trace.every(validPoint))&&(m.target===undefined||validPoint(m.target)&&finite(m.target.rotation)&&finite(m.target.scale)&&m.target.scale>0&&m.target.scale<=400);
const validKey=(k:KeyPose)=>validPoint(k)&&finite(k.rotation)&&finite(k.scale)&&k.scale>=.0025&&k.scale<=400;
const validTrack=(k:KeyTrack)=>!!k&&typeof k.enabled==='boolean'&&finite(k.duration)&&k.duration>=.5&&k.duration<=60&&['loop','pingpong','once'].includes(k.mode)&&Array.isArray(k.frames)&&k.frames.length>=2&&k.frames.length<=24&&k.frames.every(validKey)&&k.frames[0].x===0&&k.frames[0].y===0&&k.frames[0].rotation===0&&k.frames[0].scale===1;
export function validateProject(raw:unknown,builtins:readonly Shado[]):Project{
 if(!raw||typeof raw!=='object')throw Error('Projet invalide.');
 const p=raw as Project;
 if(p.version!==1||typeof p.title!=='string'||!validBox(p.frame)||!['aube','lune','brume','ambre','nuit'].includes(p.light)||!Array.isArray(p.items)||!Array.isArray(p.components)||!Array.isArray(p.camera)||p.camera.length>50||!p.camera.every(k=>validBox(k.view)&&finite(k.duration)&&k.duration>=.5&&k.duration<=60)||typeof p.cameraLoop!=='boolean'||(p.cameraReverse!==undefined&&typeof p.cameraReverse!=='boolean')||(p.loopSeconds!==undefined&&![12,30,60].includes(p.loopSeconds)))throw Error('Format MetaShado invalide.');
 const all=new Map<string,Component>();for(const c of [...builtins,...p.components]){if(!c||typeof c.id!=='string'||typeof c.name!=='string'||all.has(c.id))throw Error('Composant invalide ou dupliqué.');all.set(c.id,c)}
 let budget=100000;
 function item(n:Item,active:Set<string>,depth:number):boolean{
  if(--budget<0)return false;
  if(!n||depth>32||typeof n.id!=='string'||typeof n.ref!=='string'||![n.x,n.y,n.scale,n.rotation].every(finite)||n.scale<=0||n.scale>20||![0,1,2].includes(n.plane)||!validPoint(n.pivot)||!Array.isArray(n.holes)||n.holes.length>200||(n.inlays!==undefined&&(!Array.isArray(n.inlays)||n.inlays.length>200))||(n.clips!==undefined&&(!Array.isArray(n.clips)||n.clips.length>30))||n.motion&&!validMotion(n.motion)||(n.keyframes!==undefined&&!validTrack(n.keyframes))||(n.motions!==undefined&&(!Array.isArray(n.motions)||n.motions.length>12||!n.motions.every(l=>l&&typeof l.enabled==='boolean'&&validMotion(l.motion))))||(n.animated!==undefined&&typeof n.animated!=='boolean')||(n.offset!==undefined&&(!finite(n.offset)||Math.abs(n.offset)>60))||(n.swarm!==undefined&&(!n.swarm||!Number.isInteger(n.swarm.count)||n.swarm.count<1||n.swarm.count>32||!finite(n.swarm.spread)||n.swarm.spread<40||n.swarm.spread>1000||!finite(n.swarm.size)||n.swarm.size<.05||n.swarm.size>1||!finite(n.swarm.duration)||n.swarm.duration<.5||n.swarm.duration>60||!['float','orbit','fall','wave'].includes(n.swarm.path)||!finite(n.swarm.stagger)||n.swarm.stagger<0||n.swarm.stagger>2)))return false;
  return component(n.ref,active,depth+1)&&n.holes.every(h=>item(h,active,depth+1))&&(n.inlays??[]).every(h=>item(h,active,depth+1))&&(n.clips??[]).every(h=>item(h,active,depth+1));
 }
 function component(id:string,active:Set<string>,depth:number):boolean{
  const c=all.get(id);if(!c||depth>32||active.has(id))return false;
  const next=new Set(active).add(id);
  if(c.kind==='shado')return (c.natural===undefined||validMotion(c.natural))&&(c.particles===undefined||['birds','leaves','rain','dust','butterflies','fish','stars','petals'].includes(c.particles))&&Array.isArray(c.paths)&&c.paths.length<=300&&c.paths.every(validPath)&&(c.marks===undefined||Array.isArray(c.marks)&&c.marks.length<=300&&c.marks.every(m=>['add','erase'].includes(m.op)&&finite(m.size)&&m.size>0&&Array.isArray(m.points)&&m.points.length<=2000&&m.points.every(validPoint)));
  if(c.kind==='group')return (c.stagger===undefined||finite(c.stagger)&&c.stagger>=0&&c.stagger<=2)&&Array.isArray(c.items)&&c.items.length<=1000&&c.items.every(n=>item(n,next,depth));
  if(c.kind==='story')return typeof c.loop==='boolean'&&(c.metamorph===undefined||typeof c.metamorph==='boolean')&&(c.easing===undefined||['smooth','pulse','elastic'].includes(c.easing))&&(c.mode===undefined||['loop','pingpong','once','repeat'].includes(c.mode))&&(c.repeats===undefined||Number.isInteger(c.repeats)&&c.repeats>=1&&c.repeats<=20)&&Array.isArray(c.steps)&&c.steps.length>0&&c.steps.length<=100&&(!c.metamorph||c.steps.length===2)&&c.steps.every(s=>finite(s.duration)&&s.duration>=.5&&s.duration<=60&&['cut','dissolve','reveal','morph'].includes(s.transition)&&(s.morph===undefined||(Array.isArray(s.morph.from)&&Array.isArray(s.morph.to)&&s.morph.from.length===s.morph.to.length&&s.morph.from.length>=3&&s.morph.from.length<=256&&s.morph.from.every(validPoint)&&s.morph.to.every(validPoint)&&(s.morph.rings===undefined||Array.isArray(s.morph.rings)&&s.morph.rings.length<=80&&s.morph.rings.every(r=>Array.isArray(r.from)&&Array.isArray(r.to)&&r.from.length===r.to.length&&r.from.length>=3&&r.from.length<=256&&r.from.every(validPoint)&&r.to.every(validPoint)))))&&item(s.item,next,depth));
  return false;
 }
 if(!p.items.every(n=>item(n,new Set(),0))||!p.components.every(c=>component(c.id,new Set(),0)))throw Error('Composants invalides ou circulaires.');
 return p;
}
export function lookup(p:Project,builtins:readonly Shado[],id:string):Component|undefined{return p.components.find(c=>c.id===id)??builtins.find(c=>c.id===id)}
// Scope navigation only enters groups. A library component is copied on write.
export function groupAt(p:Project,id:string){return p.components.find((c):c is Group=>c.kind==='group'&&c.id===id)}
export function itemsAt(p:Project,scope:string[]):Item[]{let items=p.items;for(const id of scope){const n=items.find(n=>n.id===id),c=n&&groupAt(p,n.ref);if(!c)return [];items=c.items}return items}
export function replaceScope(p:Project,scope:string[],items:Item[],linked=false):Project{
 if(linked&&scope.length){const parent=itemsAt(p,scope.slice(0,-1)).find(n=>n.id===scope.at(-1)),g=parent&&groupAt(p,parent.ref);if(g){const components=p.components.map(c=>c.id===g.id?{...g,items}:c),byId=new Map(components.map(c=>[c.id,c]));
 const touches=(n:Item,seen:Set<string>):boolean=>{if(n.ref===g.id)return true;for(const h of [...n.holes,...(n.inlays??[]),...(n.clips??[])])if(touches(h,seen))return true;if(seen.has(n.ref))return false;seen.add(n.ref);const c=byId.get(n.ref);return !!c&&(c.kind==='group'?c.items.some(a=>touches(a,seen)):c.kind==='story'?c.steps.some(a=>touches(a.item,seen)):false)};
 return {...p,components:components.map(c=>c.kind==='story'&&c.steps.some(s=>touches(s.item,new Set()))?{...c,steps:c.steps.map(s=>({...s,morph:undefined}))}:c)}}
}
 if(!scope.length)return {...p,items};
 const components=[...p.components];
 function update(nodes:Item[],level:number):Item[]{
  if(level===scope.length)return items;
  return nodes.map(n=>{if(n.id!==scope[level])return n;const c=groupAt(p,n.ref);if(!c)return n;const copy:Group={...c,id:uid(),items:update(c.items,level+1)};components.push(copy);return {...n,ref:copy.id}});
 }
 return {...p,items:update(p.items,0),components};
}
export function makeGroup(p:Project,scope:string[],ids:string[],kind:'group'|'story',linked=false): {project:Project;id:string}|null{
 const nodes=itemsAt(p,scope),chosen=ids.map(id=>nodes.find(n=>n.id===id)).filter((n):n is Item=>!!n);if(chosen.length<2)return null;
 const x=chosen.reduce((s,n)=>s+n.x,0)/chosen.length,y=chosen.reduce((s,n)=>s+n.y,0)/chosen.length;
 const local=chosen.map(n=>({...n,x:kind==='group'?n.x-x:0,y:kind==='group'?n.y-y:0}));
 const label=kind==='group'?'Groupe':'Histoire',count=new Set(p.components.filter(c=>c.kind===kind).map(c=>c.name)).size+1;
 const component:Component=kind==='group'?{id:uid(),kind,name:label+' '+count,items:local}:{id:uid(),kind,name:label+' '+count,steps:local.map(item=>({item,duration:4,transition:'dissolve'})),loop:false};
 const node=createItem(component.id,x,y);node.plane=chosen[0].plane;
 const last=nodes.map(n=>ids.includes(n.id)).lastIndexOf(true),merged=nodes.flatMap((n,i)=>i===last?[node]:ids.includes(n.id)?[]:[n]);
 return {project:replaceScope({...p,components:[...p.components,component]},scope,merged,linked),id:node.id};
}
export function mapPoint(n:Item,p:Point):Point{const a=n.rotation*Math.PI/180,x=p.x*n.scale*(n.flip?-1:1),y=p.y*n.scale;return {x:n.x+x*Math.cos(a)-y*Math.sin(a),y:n.y+x*Math.sin(a)+y*Math.cos(a)}}
export function inversePoint(n:Item,p:Point):Point{const a=-n.rotation*Math.PI/180,x=p.x-n.x,y=p.y-n.y;return {x:(x*Math.cos(a)-y*Math.sin(a))/n.scale*(n.flip?-1:1),y:(x*Math.sin(a)+y*Math.cos(a))/n.scale}}

// Ungroup a static container without changing the children's world transforms.
export function ungroup(p:Project,scope:string[],id:string):{project:Project;ids:string[]}|null{
 const nodes=itemsAt(p,scope),n=nodes.find(a=>a.id===id),c=n&&groupAt(p,n.ref);
 if(!n||!c||n.swarm||n.motion||n.keyframes?.enabled||n.motions?.some(l=>l.enabled)||n.holes.length||n.inlays?.length||n.clips?.length)return null;
 const children=c.items.map(a=>{const q=mapPoint(n,a);return {...structuredClone(a),id:uid(),x:q.x,y:q.y,scale:a.scale*n.scale,rotation:n.rotation+(n.flip?-a.rotation:a.rotation),flip:!!n.flip!==!!a.flip,plane:n.plane}});
 if(children.some(a=>a.scale>20))return null;
 return {project:replaceScope(p,scope,nodes.flatMap(a=>a.id===id?children:[a])),ids:children.map(a=>a.id)};
}

export function simplifyTrace(points:Point[],tolerance:number):Point[]{
 if(points.length<=2)return points.map(p=>({...p}));
 const keep=new Uint8Array(points.length);keep[0]=keep[points.length-1]=1;const stack:[[number,number]]|[number,number][]=[[0,points.length-1]];
 while(stack.length){const [a,b]=stack.pop()!;const p=points[a],q=points[b],dx=q.x-p.x,dy=q.y-p.y,l=dx*dx+dy*dy;let best=tolerance*tolerance,k=-1;
 for(let i=a+1;i<b;i++){const r=points[i],u=l?Math.max(0,Math.min(1,((r.x-p.x)*dx+(r.y-p.y)*dy)/l)):0,d=(r.x-p.x-u*dx)**2+(r.y-p.y-u*dy)**2;if(d>best){best=d;k=i}}
 if(k>=0){keep[k]=1;stack.push([a,k],[k,b])}}
 return points.filter((_,i)=>keep[i]).map(p=>({...p}));
}
export const defaultSwarm=():Swarm=>({count:12,spread:360,size:.24,duration:6,path:'float',stagger:.18});
export function duplicateItems(p:Project,scope:string[],ids:string[],copies:number,spacing:number,offset:number,linked=false){
 const nodes=itemsAt(p,scope).map(n=>ids.includes(n.id)&&offset>0&&!motionLayers(n).some(l=>l.enabled)&&!n.keyframes?.enabled&&!n.animated?{...n,motion:{kind:'sway' as const,duration:4,mode:'loop' as const,repeats:1},motions:n.motions?[...motionLayers(n).filter(l=>l.motion.kind!=='sway'),{motion:{kind:'sway' as const,duration:4,mode:'loop' as const,repeats:1},enabled:true}]:undefined}:n),chosen=nodes.filter(n=>ids.includes(n.id));const added:Item[]=[];
 for(let i=1;i<=Math.max(1,Math.min(12,copies));i++)for(const n of chosen)added.push({...structuredClone(n),id:uid(),x:n.x+i*spacing,y:n.y,offset:Math.min(60,(n.offset??0)+i*offset)});
 return {project:replaceScope(p,scope,[...nodes,...added],linked),ids:added.map(n=>n.id)};
}

// The second silhouette becomes a reversible intersection stencil of the first.
export function intersectItems(p:Project,scope:string[],ids:string[],linked=false){
 const nodes=itemsAt(p,scope),a=nodes.find(n=>n.id===ids[0]),b=nodes.find(n=>n.id===ids[1]);if(!a||!b||a.id===b.id)return null;
 const q=inversePoint(a,b),scale=b.scale/a.scale;if(scale>20||scale<=0||a.swarm)return null;
 const clip:Item={...structuredClone(b),id:uid(),x:q.x,y:q.y,scale,rotation:(a.flip?-1:1)*(b.rotation-a.rotation),flip:!!a.flip!==!!b.flip};
 return {project:replaceScope(p,scope,nodes.filter(n=>n.id!==b.id).map(n=>n.id===a.id?{...a,clips:[...(a.clips??[]),clip]}:n),linked),id:a.id};
}

// Absolute touch midpoint stays attached to the same point on the silhouette.
export function transformGesture(n:Item,start:Point[],end:Point[]):Item{
 if(start.length!==2||end.length!==2)return n;
 const a=start[0],b=start[1],c=end[0],d=end[1],dx=b.x-a.x,dy=b.y-a.y,ex=d.x-c.x,ey=d.y-c.y,dist=Math.hypot(dx,dy);
 if(dist<1e-6)return n;
 const center={x:(a.x+b.x)/2,y:(a.y+b.y)/2},target={x:(c.x+d.x)/2,y:(c.y+d.y)/2},local=inversePoint(n,center);
 const angle=Math.atan2(ey,ex)-Math.atan2(dy,dx),next={...n,rotation:n.rotation+Math.atan2(Math.sin(angle),Math.cos(angle))*180/Math.PI,scale:Math.max(.05,Math.min(20,n.scale*Math.hypot(ex,ey)/dist))},q=mapPoint(next,local);
 return {...next,x:next.x+target.x-q.x,y:next.y+target.y-q.y};
}
