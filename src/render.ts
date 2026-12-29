import {SHADOS} from './shados.ts';
import {lookup,mapPoint,type Box,type Point,type Project,type Item,type Component,type Shado,type InkMark,type Light} from './model.ts';
import {pose,storyAt,planeFactor} from './clock.ts';
import {unionBoxes} from './canvasView.ts';
import {syncedMotion,storyClock,swarmPose,cyclicClock} from './smart.ts';
const num=(v:number)=>Number.isFinite(v)?Number(v.toFixed(5)):0;
const esc=(x:string)=>x.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]!));
const corners=(b:Box):Point[]=>[{x:b.x,y:b.y},{x:b.x+b.w,y:b.y},{x:b.x,y:b.y+b.h},{x:b.x+b.w,y:b.y+b.h}];
const boxOf=(p:Point[]):Box=>{const x=Math.min(...p.map(v=>v.x)),y=Math.min(...p.map(v=>v.y));return {x,y,w:Math.max(...p.map(v=>v.x))-x,h:Math.max(...p.map(v=>v.y))-y}};
const add=(a:Box|null,b:Box)=>a?unionBoxes(a,b):b;
export function boundsOf(p:Project,c:Component,depth=0):Box{
 if(depth>32)return {x:-128,y:-128,w:256,h:256};
 if(c.kind==='shado'){
  let b:Box={x:-128,y:-128,w:256,h:256};
  for(const mark of c.marks??[])if(mark.op==='add'&&mark.points.length){const a=boxOf(mark.points),pad=mark.size/2;b=unionBoxes(b,{x:a.x-pad,y:a.y-pad,w:a.w+pad*2,h:a.h+pad*2})}return b;
 }
 let b:Box|null=null;for(const n of c.kind==='group'?c.items:c.steps.map(s=>s.item)){const def=lookup(p,SHADOS,n.ref);if(def)b=add(b,itemBounds(p,n,depth+1))}
 return b??{x:-128,y:-128,w:256,h:256};
}
export function itemBounds(p:Project,n:Item,depth=0):Box{
 if(depth>32)return {x:n.x-128,y:n.y-128,w:256,h:256};
 const c=lookup(p,SHADOS,n.ref);let b=(n.inlays??[]).reduce((a,h)=>unionBoxes(a,itemBounds(p,h,depth+1)),c?boundsOf(p,c,depth+1):{x:-128,y:-128,w:256,h:256});if(n.swarm){const z=n.swarm;const radius=Math.max(Math.abs(b.x),Math.abs(b.y),Math.abs(b.x+b.w),Math.abs(b.y+b.h))*z.size*1.35+z.spread*.8;b={x:-radius,y:-radius,w:radius*2,h:radius*2}}return boxOf(corners(b).map(v=>mapPoint(n,v)));
}
export function sceneBounds(p:Project,items:Item[]):Box|null{return items.reduce<Box|null>((b,n)=>add(b,itemBounds(p,n)),null)}
const themes:Record<Light,[string,string,string,string]>={ambre:['#71462b','#eec88c','#fff4d1','#211d1a'],aube:['#754c59','#efbba1','#fff0d6','#2a2630'],lune:['#182b46','#8f9dad','#e7eff0','#141f2b'],brume:['#647b7f','#dce1cc','#f6f5e1','#23343a'],nuit:['#111c31','#334a65','#c9d7e5','#0b111c']};
export const LIGHTS=Object.keys(themes) as Light[];
export function markPath(m:InkMark){const a=m.points;if(!a.length)return '';return a.length===1?`M${num(a[0].x)} ${num(a[0].y)}l.001 .001`:a.map((p,i)=>(i?'L':'M')+num(p.x)+' '+num(p.y)).join(' ')}
const marks=(m:InkMark[],ink:string)=>m.map(v=>`<path d="${markPath(v)}" fill="none" stroke="${v.op==='add'?ink:'black'}" stroke-width="${num(v.size)}" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
const shapePaths=(s:Shado,ink:string)=>`<g transform="translate(-128 -128)">${s.paths.map(a=>`<path d="${esc(a.d)}" ${a.stroke?`fill="none" stroke="${ink}" stroke-width="${num(a.stroke)}" stroke-linecap="round" stroke-linejoin="round"`:`fill="${ink}" fill-rule="evenodd"`}/>`).join('')}</g>`;
const tr=(n:Item)=>`translate(${num(n.x)} ${num(n.y)}) rotate(${num(n.rotation)}) scale(${num(n.scale*(n.flip?-1:1))} ${num(n.scale)})`;
const rect=(b:Box,attr:string)=>`<rect x="${num(b.x)}" y="${num(b.y)}" width="${num(b.w)}" height="${num(b.h)}" ${attr}/>`;
export type RenderOptions={view:Box;time:number;items?:Item[];parallax?:boolean;selected?:string[];editing?:boolean;prefix?:string;frame?:Box;transparent?:boolean};
export function renderScene(p:Project,{view,time,items=p.items,parallax=true,selected=[],editing=false,prefix='stage',frame,transparent=false}:RenderOptions):string{
 let serial=0,budget=1800;const master=p.loopSeconds;const id=()=>prefix+'-'+(++serial);
 const [top,bottom,sun,ink]=themes[p.light]??themes.ambre;
 function component(c:Component,clock:number,color:string,depth:number,animated=false):string{
  if(depth>32)return '';
  if(c.kind==='shado'){
   const shape=(ink:string)=>c.particles?particleMarkup(c,animated?cyclicClock(clock,6,master):0,ink):shapePaths(c,ink);
   if(!c.marks?.length)return shape(color);
   const b=boundsOf(p,c),m=id();return `<defs><mask id="${m}" maskUnits="userSpaceOnUse" x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}">${shape('white')}${marks(c.marks,'white')}</mask></defs>${rect(b,`fill="${color}" mask="url(#${m})"`)}`;
  }
  if(c.kind==='group')return [...c.items].sort((a,b)=>a.plane-b.plane).map((n,i)=>item(n,editing?0:clock+i*(c.stagger??0),color,depth+1)).join('');
  const state=storyAt(c,storyClock(c,clock,master)),frozen=state.transition==='morph'&&!!state.step.morph?.rings?.length,first=item(state.step.item,frozen?0:state.local,color,depth+1);
  if(!state.next||state.mix<=0)return first;
  const second=item(state.next.item,frozen?0:c.metamorph?clock:0,color,depth+1);
  if(state.mix>=1)return second;
  if(state.transition==='morph'&&state.step.morph?.rings?.length){const d=state.step.morph.rings.map(r=>r.from.map((v,i)=>(i?'L':'M')+num(v.x+(r.to[i].x-v.x)*state.mix)+' '+num(v.y+(r.to[i].y-v.y)*state.mix)).join(' ')+'Z').join(' ');return '<path d="'+d+'" fill="'+color+'" fill-rule="evenodd"/>'}
  if(state.transition==='morph'&&state.step.morph){const a=pose(state.step.item,state.local),b=pose(state.next.item,0),m=state.step.morph;const points=m.from.map((v,i)=>{const x=mapPoint(a,v),y=mapPoint(b,m.to[i]);return num(x.x+(y.x-x.x)*state.mix)+','+num(x.y+(y.y-x.y)*state.mix)}).join(' ');return `<polygon points="${points}" fill="${color}" fill-rule="evenodd"/>`}

  if(state.transition==='reveal'){const b=boundsOf(p,c),a=id(),z=id(),w=b.w*state.mix;return `<defs><clipPath id="${a}">${rect({...b,x:b.x+w,w:b.w-w},'')}</clipPath><clipPath id="${z}">${rect({...b,w},'')}</clipPath></defs><g clip-path="url(#${a})">${first}</g><g clip-path="url(#${z})">${second}</g>`}
  return `<g opacity="${num(1-state.mix)}">${first}</g><g opacity="${num(state.mix)}">${second}</g>`;
 }
 function item(n:Item,clock:number,color:string,depth:number):string{
  if(depth>32||--budget<0)return '';const c=lookup(p,SHADOS,n.ref);if(!c)return '';
  clock=editing?0:Math.max(0,clock+(n.offset??0));
  if(n.swarm){const swarm=n.swarm,source={...n,swarm:undefined,offset:undefined,x:0,y:0,rotation:0,scale:1,flip:false,motion:undefined,motions:[],keyframes:undefined};const posed=pose(n,clock,master,c.kind==='shado'&&!c.particles?c.natural:undefined);
   return '<g transform="'+tr(posed)+'">'+Array.from({length:swarm.count},(_,i)=>{if(budget<=0)return '';const v=swarmPose(swarm,i,clock,master,editing);return '<g transform="translate('+num(v.x)+' '+num(v.y)+') rotate('+num(v.rotation)+') scale('+num(v.scale)+')">'+item(source,v.time,color,depth+1)+'</g>'}).join('')+'</g>'}
  const a=pose(n,clock,master,c.kind==='shado'&&!c.particles?c.natural:undefined);let content=component(c,clock,color,depth+1,!!n.animated)+(n.inlays??[]).map(h=>item(h,clock,color,depth+1)).join('');
  if(n.holes.length){const b=(n.inlays??[]).reduce((a,h)=>unionBoxes(a,itemBounds(p,h)),boundsOf(p,c)),m=id();content=`<defs><mask id="${m}" maskUnits="userSpaceOnUse" x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}">${rect(b,'fill="white"')}${n.holes.map(h=>item(h,clock,'black',depth+1)).join('')}</mask></defs><g mask="url(#${m})">${content}</g>`}
  for(const clip of n.clips??[]){const b=(n.inlays??[]).reduce((a,h)=>unionBoxes(a,itemBounds(p,h)),boundsOf(p,c)),m=id();content=`<defs><mask id="${m}" maskUnits="userSpaceOnUse" x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}">${item(clip,clock,'white',depth+1)}</mask></defs><g mask="url(#${m})">${content}</g>`}
  return `<g transform="${tr(a)}">${content}</g>`;
 }
 // Painting remains in SVG coordinates; Three.js can consume the same scene graph later.
 const scene=[...items].sort((a,b)=>a.plane-b.plane).map(n=>{
  const factor=parallax?planeFactor(n.plane):1,cx=view.x+view.w/2,cy=view.y+view.h/2,projection=`translate(${num(cx*(1-factor))} ${num(cy*(1-factor))}) scale(${factor})`;
  const b=itemBounds(p,n),show=editing&&selected.includes(n.id);
  const c=n.plane===0&&parallax&&p.light==='brume'?'#455b5d':ink;
  const t=editing?0:time;
  const pivot=mapPoint(n,n.pivot);
  return `<g data-item="${esc(n.id)}" transform="${projection}">${editing?rect(b,'fill="transparent" pointer-events="all"'):''}${item(n,t,c,0)}${show?rect(b,'fill="none" stroke="#fff1d2" stroke-width="1.8" stroke-dasharray="5 5" vector-effect="non-scaling-stroke" pointer-events="none"')+`<circle cx="${num(pivot.x)}" cy="${num(pivot.y)}" r="${num(view.w*.005)}" fill="#edb86b" stroke="#302420" stroke-width="1" vector-effect="non-scaling-stroke" pointer-events="none"/>`:''}</g>`;
 }).join('');
 const g=prefix+'-sky',halo=prefix+'-halo';
 const bg=`<defs><linearGradient id="${g}" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient><radialGradient id="${halo}"><stop stop-color="${sun}" stop-opacity=".85"/><stop offset="1" stop-color="${sun}" stop-opacity="0"/></radialGradient></defs>${rect({x:view.x-view.w,y:view.y-view.h,w:view.w*3,h:view.h*3},`fill="url(#${g})" pointer-events="none"`)}<circle cx="${num(view.x+view.w*.62)}" cy="${num(view.y+view.h*.43)}" r="${num(view.w*.33)}" fill="url(#${halo})" pointer-events="none"/><circle cx="${num(view.x+view.w*.62)}" cy="${num(view.y+view.h*.43)}" r="${num(view.w*.105)}" fill="${sun}" pointer-events="none"/>`;
 return (transparent?'':bg)+scene+(editing&&frame?rect(frame,'fill="none" stroke="#fff4dd" stroke-dasharray="4 7" opacity=".55" vector-effect="non-scaling-stroke" pointer-events="none"'):'');
}
export function exportSvg(p:Project,time=0):string{
 const view=p.frame;return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1040" viewBox="${view.x} ${view.y} ${view.w} ${view.h}" overflow="hidden">${renderScene(p,{view,time,prefix:'export'})}</svg>`;
}
export function thumbnail(c:Component,p:Project):string{
 const b=boundsOf(p,c),w=Math.max(b.w,b.h)*1.12,x=b.x+b.w/2-w/2,y=b.y+b.h/2-w/2;
 // Preview without scenic light; use the same geometry/masks via a temporary scene.
 const q={...p,items:[{id:'thumb',ref:c.id,x:0,y:0,scale:1,rotation:0,plane:1 as const,pivot:{x:0,y:0},holes:[]}]};
 if(c.kind==='shado'&&c.particles&&!c.marks?.length)return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-140 -140 280 280">${particleMarkup(c,0,'#252824')}</svg>`;
 if(c.kind==='shado'&&!c.marks?.length)return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${w}">${shapePaths(c,'#252824')}</svg>`;
 const svg=renderScene(q,{view:{x,y,w,h:w},time:0,parallax:false,prefix:'thumb'});const body=svg.slice(svg.indexOf('<g data-item='));
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${w}">${body}</svg>`;
}

// The particles use a seeded layout and continuous periodic trajectories (no random frame state).
export function particleMarkup(c:Shado,t:number,ink:string):string{
 const kind=c.particles,amount=kind==='dust'?36:kind==='rain'?25:kind==='stars'?16:14;
 const unit=(i:number,j:number)=>{const a=Math.sin((i+1)*127.1+j*311.7)*43758.5453;return a-Math.floor(a)};
 const d=esc(c.paths[0]?.d??'');return Array.from({length:amount},(_,i)=>{
 const a=unit(i,1)*Math.PI*2+t*Math.PI/3,b=unit(i,2)*Math.PI*2;
 let x=(unit(i,3)-.5)*168+Math.sin(a)*24,y=(unit(i,4)-.5)*170+Math.cos(a+b)*27,fade=1;
 const flow=(unit(i,4)+t/6)%1;
 if(kind==='rain'||kind==='leaves'||kind==='petals'){y=-110+220*flow;fade=Math.min(1,flow*10,(1-flow)*10);x+=kind==='rain'?0:Math.sin(a)*15}
 if(kind==='stars'){x=-108+216*flow;y=(unit(i,2)-.5)*140+flow*45;fade=Math.min(1,flow*10,(1-flow)*10)}
 const scale=fade*(.65+unit(i,5)*1.1)*(kind==='butterflies'?.72+.28*Math.cos(a*3):1);
 const rot=kind==='leaves'||kind==='petals'?45*Math.sin(a+b):kind==='birds'||kind==='fish'?10*Math.sin(a):0;
 return `<path d="${d}" fill="${ink}" fill-rule="evenodd" transform="translate(${num(x)} ${num(y)}) rotate(${num(rot)}) scale(${num(scale)})"/>`;
 }).join('');
}
