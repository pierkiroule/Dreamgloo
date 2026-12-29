export type Point={x:number;y:number};
export type Box={x:number;y:number;w:number;h:number};
export type Plane=0|1|2;
export type MotionKind='float'|'sway'|'pulse'|'turn'|'drift'|'gesture';
export type PlayMode='loop'|'pingpong'|'once'|'repeat';
export type Motion={kind:MotionKind;duration:number;mode:PlayMode;repeats:number;trace?:Point[]};
export type ShapePath={d:string;stroke?:number};
export type Item={id:string;ref:string;x:number;y:number;scale:number;rotation:number;plane:Plane;pivot:Point;flip?:boolean;motion?:Motion;holes:Item[];inlays?:Item[]};
export type InkMark={op:'add'|'erase';points:Point[];size:number};
export type Shado={id:string;name:string;kind:'shado';category:string;paths:ShapePath[];marks?:InkMark[]};
export type Group={id:string;name:string;kind:'group';items:Item[]};
export type Transition='cut'|'dissolve'|'reveal'|'morph';
export type Morph={from:Point[];to:Point[]};
export type StoryStep={item:Item;duration:number;transition:Transition;morph?:Morph};
export type Story={id:string;name:string;kind:'story';steps:StoryStep[];loop:boolean};
export type Component=Shado|Group|Story;
export type Light='aube'|'lune'|'brume'|'ambre'|'nuit';
export type CameraKey={view:Box;duration:number};
export type Project={version:1;title:string;items:Item[];components:Component[];light:Light;frame:Box;camera:CameraKey[];cameraLoop:boolean};
export const uid=()=>crypto.randomUUID();
export const FRAME:Box={x:0,y:0,w:800,h:520};
export const empty=():Project=>({version:1,title:'Mon théâtre',items:[],components:[],light:'ambre',frame:{...FRAME},camera:[],cameraLoop:false});
export function createItem(ref:string,x=400,y=260):Item{return {id:uid(),ref,x,y,scale:1,rotation:0,plane:1,pivot:{x:0,y:0},holes:[]}}
const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<1e10;
export const validBox=(v:unknown):v is Box=>!!v&&typeof v==='object'&&[...(Object.values(v as Box))].every(finite)&&finite((v as Box).x)&&finite((v as Box).y)&&finite((v as Box).w)&&finite((v as Box).h)&&(v as Box).w>=80&&(v as Box).w<=80_000_000&&Math.abs((v as Box).h-(v as Box).w*520/800)<.00001*(v as Box).w;
const validPoint=(v:Point)=>!!v&&finite(v.x)&&finite(v.y);
const validPath=(v:ShapePath)=>!!v&&typeof v.d==='string'&&v.d.length<100000&&/^[MmLlHhVvCcSsQqTtAaZz0-9eE+.,\s-]+$/.test(v.d)&&(v.stroke===undefined||finite(v.stroke)&&v.stroke>0&&v.stroke<=200);
const validMotion=(m:Motion)=>!!m&&['float','sway','pulse','turn','drift','gesture'].includes(m.kind)&&['loop','pingpong','once','repeat'].includes(m.mode)&&finite(m.duration)&&m.duration>=.5&&m.duration<=60&&Number.isInteger(m.repeats)&&m.repeats>=1&&m.repeats<=20&&(m.trace===undefined||Array.isArray(m.trace)&&m.trace.length<=500&&m.trace.every(validPoint));
export function validateProject(raw:unknown,builtins:readonly Shado[]):Project{
 if(!raw||typeof raw!=='object')throw Error('Projet invalide.');
 const p=raw as Project;
 if(p.version!==1||typeof p.title!=='string'||!validBox(p.frame)||!['aube','lune','brume','ambre','nuit'].includes(p.light)||!Array.isArray(p.items)||!Array.isArray(p.components)||!Array.isArray(p.camera)||p.camera.length>50||!p.camera.every(k=>validBox(k.view)&&finite(k.duration)&&k.duration>=.5&&k.duration<=60)||typeof p.cameraLoop!=='boolean')throw Error('Format MetaShado invalide.');
 const all=new Map<string,Component>();for(const c of [...builtins,...p.components]){if(!c||typeof c.id!=='string'||typeof c.name!=='string'||all.has(c.id))throw Error('Composant invalide ou dupliqué.');all.set(c.id,c)}
 function item(n:Item,active:Set<string>,depth:number):boolean{
  if(!n||depth>32||typeof n.id!=='string'||typeof n.ref!=='string'||![n.x,n.y,n.scale,n.rotation].every(finite)||n.scale<=0||n.scale>20||![0,1,2].includes(n.plane)||!validPoint(n.pivot)||!Array.isArray(n.holes)||n.holes.length>200||(n.inlays!==undefined&&(!Array.isArray(n.inlays)||n.inlays.length>200))||n.motion&&!validMotion(n.motion))return false;
  return component(n.ref,active,depth+1)&&n.holes.every(h=>item(h,active,depth+1))&&(n.inlays??[]).every(h=>item(h,active,depth+1));
 }
 function component(id:string,active:Set<string>,depth:number):boolean{
  const c=all.get(id);if(!c||depth>32||active.has(id))return false;
  const next=new Set(active).add(id);
  if(c.kind==='shado')return Array.isArray(c.paths)&&c.paths.length<=300&&c.paths.every(validPath)&&(c.marks===undefined||Array.isArray(c.marks)&&c.marks.length<=300&&c.marks.every(m=>['add','erase'].includes(m.op)&&finite(m.size)&&m.size>0&&Array.isArray(m.points)&&m.points.length<=2000&&m.points.every(validPoint)));
  if(c.kind==='group')return Array.isArray(c.items)&&c.items.length<=1000&&c.items.every(n=>item(n,next,depth));
  if(c.kind==='story')return typeof c.loop==='boolean'&&Array.isArray(c.steps)&&c.steps.length>0&&c.steps.length<=100&&c.steps.every(s=>finite(s.duration)&&s.duration>=.5&&s.duration<=60&&['cut','dissolve','reveal','morph'].includes(s.transition)&&(s.morph===undefined||(Array.isArray(s.morph.from)&&Array.isArray(s.morph.to)&&s.morph.from.length===s.morph.to.length&&s.morph.from.length>=3&&s.morph.from.length<=256&&s.morph.from.every(validPoint)&&s.morph.to.every(validPoint)))&&item(s.item,next,depth));
  return false;
 }
 if(!p.items.every(n=>item(n,new Set(),0))||!p.components.every(c=>component(c.id,new Set(),0)))throw Error('Composants invalides ou circulaires.');
 return p;
}
export function lookup(p:Project,builtins:readonly Shado[],id:string):Component|undefined{return p.components.find(c=>c.id===id)??builtins.find(c=>c.id===id)}
// Scope navigation only enters groups. A library component is copied on write.
export function groupAt(p:Project,id:string){return p.components.find((c):c is Group=>c.kind==='group'&&c.id===id)}
export function itemsAt(p:Project,scope:string[]):Item[]{let items=p.items;for(const id of scope){const n=items.find(n=>n.id===id),c=n&&groupAt(p,n.ref);if(!c)return [];items=c.items}return items}
export function replaceScope(p:Project,scope:string[],items:Item[]):Project{
 if(!scope.length)return {...p,items};
 const components=[...p.components];
 function update(nodes:Item[],level:number):Item[]{
  if(level===scope.length)return items;
  return nodes.map(n=>{if(n.id!==scope[level])return n;const c=groupAt(p,n.ref);if(!c)return n;const copy:Group={...c,id:uid(),items:update(c.items,level+1)};components.push(copy);return {...n,ref:copy.id}});
 }
 return {...p,items:update(p.items,0),components};
}
export function makeGroup(p:Project,scope:string[],ids:string[],kind:'group'|'story'): {project:Project;id:string}|null{
 const nodes=itemsAt(p,scope),chosen=ids.map(id=>nodes.find(n=>n.id===id)).filter((n):n is Item=>!!n);if(chosen.length<2)return null;
 const x=chosen.reduce((s,n)=>s+n.x,0)/chosen.length,y=chosen.reduce((s,n)=>s+n.y,0)/chosen.length;
 const local=chosen.map(n=>({...n,x:kind==='group'?n.x-x:0,y:kind==='group'?n.y-y:0}));
 const label=kind==='group'?'Groupe':'Histoire',count=new Set(p.components.filter(c=>c.kind===kind).map(c=>c.name)).size+1;
 const component:Component=kind==='group'?{id:uid(),kind,name:label+' '+count,items:local}:{id:uid(),kind,name:label+' '+count,steps:local.map(item=>({item,duration:4,transition:'dissolve'})),loop:false};
 const node=createItem(component.id,x,y);node.plane=chosen[0].plane;
 return {project:replaceScope({...p,components:[...p.components,component]},scope,[...nodes.filter(n=>!ids.includes(n.id)),node]),id:node.id};
}
export function mapPoint(n:Item,p:Point):Point{const a=n.rotation*Math.PI/180,x=p.x*n.scale*(n.flip?-1:1),y=p.y*n.scale;return {x:n.x+x*Math.cos(a)-y*Math.sin(a),y:n.y+x*Math.sin(a)+y*Math.cos(a)}}
export function inversePoint(n:Item,p:Point):Point{const a=-n.rotation*Math.PI/180,x=p.x-n.x,y=p.y-n.y;return {x:(x*Math.cos(a)-y*Math.sin(a))/n.scale*(n.flip?-1:1),y:(x*Math.sin(a)+y*Math.cos(a))/n.scale}}
