import {useEffect,useRef,useState,type PointerEvent as ReactPointer} from 'react';
import {SHADOS} from './shados';
import {lookup,inversePoint,mapPoint,transformGesture,type Box,type Item,type Point,type Project,type InkMark} from './model';
import {cameraAt,unprojectPoint} from './clock';
import {cameraGesture,zoomAt} from './canvasView';
import {renderScene} from './render';
import {cyclicClock} from './smart';
export type Tool='move'|'draw'|'erase'|'hole'|'pivot'|'rotate';
type Props={p:Project;items:Item[];ghost?:Item;view:Box;root:boolean;playing:boolean;selected:string[];multi:boolean;tool:Tool;size:number;holeId:string|null;onView:(b:Box)=>void;onSelect:(ids:string[])=>void;onItems:(items:Item[])=>void;onMark:(id:string,m:InkMark)=>void;onEnter:(id:string)=>void;onStop:()=>void};
const client=(e:ReactPointer<SVGSVGElement>):Point=>({x:e.clientX,y:e.clientY});
function world(el:SVGSVGElement,p:Point):Point{const m=el.getScreenCTM();if(!m)return p;const pt=new DOMPoint(p.x,p.y).matrixTransform(m.inverse());return {x:pt.x,y:pt.y}}
function cameraBase(view:Box,el:SVGSVGElement,points:Map<number,Point>){const b=el.getBoundingClientRect();return {view,start:[...points.values()],center:{x:b.left+b.width/2,y:b.top+b.height/2},units:Math.max(view.w/Math.max(1,b.width),view.h/Math.max(1,b.height))}}
type Camera={points:Map<number,Point>;start:Point[];view:Box;center:Point;units:number;changed:boolean};
type Drag={id:number;client:Point;start:Point;owner:Item;items:Item[];latest:Item[];changed:boolean;hole?:Item;slot?:'holes'|'inlays'|'clips';angle?:number};
type Pinch={points:Map<number,Point>;start:Point[];owner:Item;items:Item[];latest:Item[]};
type Draw={id:number;client:Point;owner:Item;mark:InkMark};
export function Stage({p,items,ghost,view,root,playing,selected,multi,tool,size,holeId,onView,onSelect,onItems,onMark,onEnter,onStop}:Props){
 const svg=useRef<SVGSVGElement>(null),camera=useRef<Camera|null>(null),drag=useRef<Drag|null>(null),pinch=useRef<Pinch|null>(null),draw=useRef<Draw|null>(null),viewLive=useRef(view),viewChange=useRef(onView),lastTap=useRef<{id:string;t:number}|null>(null);
 const [preview,setPreview]=useState<Item[]|null>(null),[draft,setDraft]=useState<InkMark|null>(null),[time,setTime]=useState(0);
 viewLive.current=view;viewChange.current=onView;
 useEffect(()=>{setTime(0);if(!playing)return;let raf=0;const start=performance.now();const tick=(now:number)=>{setTime((now-start)/1000);raf=requestAnimationFrame(tick)};raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf)},[playing]);
 const cameraDuration=p.camera.slice(0,p.cameraLoop&&!p.cameraReverse?p.camera.length:-1).reduce((s,k)=>s+k.duration,0)*(p.cameraReverse?2:1);
 const cameraTime=p.cameraLoop||p.cameraReverse?cyclicClock(time,cameraDuration,p.loopSeconds):time;
 const displayed=root&&playing?cameraAt(p.camera,view,cameraTime,p.cameraLoop,p.cameraReverse):view;
 const cameraPoint=(n:Item,pt:Point)=>root?unprojectPoint(pt,viewLive.current,n.plane):pt;
 const setView=(b:Box)=>{viewLive.current=b;viewChange.current(b)};
 useEffect(()=>{const el=svg.current;if(!el)return;const wheel=(ev:WheelEvent)=>{ev.preventDefault();if(drag.current||draw.current||camera.current||pinch.current)return;const v=viewLive.current,b=cameraBase(v,el,new Map());const point={x:v.x+v.w/2+(ev.clientX-b.center.x)*b.units,y:v.y+v.h/2+(ev.clientY-b.center.y)*b.units};setView(zoomAt(v,point,Math.exp(Math.max(-600,Math.min(600,ev.deltaY))*.002)))};el.addEventListener('wheel',wheel,{passive:false});return()=>el.removeEventListener('wheel',wheel)},[]);
 function capture(e:ReactPointer<SVGSVGElement>){try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}}
 function down(e:ReactPointer<SVGSVGElement>){
  if(e.pointerType==='mouse'&&e.button!==0)return;
  const el=e.currentTarget,pt=world(el,client(e));
  if(pinch.current)return;
  if(camera.current){const c=camera.current;if(c.points.size<2){c.points.set(e.pointerId,client(e));Object.assign(c,cameraBase(viewLive.current,el,c.points));c.changed=true;capture(e)}return}
  // Two fingers on an object transform the object; a gesture begun on the backdrop is camera navigation.
  if(drag.current&&tool==='move'&&!drag.current.hole&&e.pointerType!=='mouse'){
   const d=drag.current,n=d.latest.find(a=>a.id===d.owner.id)??d.owner,points=new Map([[d.id,cameraPoint(n,world(el,d.client))],[e.pointerId,cameraPoint(n,pt)]]);
   pinch.current={points,start:[...points.values()],owner:n,items:d.latest,latest:d.latest};drag.current=null;capture(e);return;
  }
  // A second finger cancels the tentative object move/drawing and begins camera navigation.
  if(drag.current||draw.current){const old=drag.current??draw.current!;drag.current=null;draw.current=null;setPreview(null);setDraft(null);const points=new Map([[old.id,old.client],[e.pointerId,client(e)]]);camera.current={...cameraBase(viewLive.current,el,points),points,changed:true};capture(e);return}
  const owner=items.find(n=>n.id===selected.at(-1)),id=(e.target as Element).closest('[data-item]')?.getAttribute('data-item'),hit=items.find(n=>n.id===id);
  if(playing){onStop();return}
  if(owner&&(tool==='draw'||tool==='erase')){const c=lookup(p,SHADOS,owner.ref);if(c?.kind!=='shado')return;const local=inversePoint(owner,cameraPoint(owner,pt));const mark:InkMark={op:tool==='draw'?'add':'erase',points:[local],size};draw.current={id:e.pointerId,client:client(e),owner,mark};setDraft(mark);capture(e);return}
  if(owner&&tool==='pivot'){const q=inversePoint(owner,cameraPoint(owner,pt));onItems(items.map(n=>n.id===owner.id?{...n,pivot:q}:n));return}
  if(owner&&tool==='hole'&&holeId){const hole=[...owner.holes,...(owner.inlays??[]),...(owner.clips??[])].find(h=>h.id===holeId);if(hole){drag.current={id:e.pointerId,client:client(e),start:inversePoint(owner,cameraPoint(owner,pt)),owner,items,latest:items,changed:false,hole,slot:owner.inlays?.some(h=>h.id===holeId)?'inlays':owner.clips?.some(h=>h.id===holeId)?'clips':'holes'};capture(e);return}}
  if(owner&&tool==='rotate'){const point=cameraPoint(owner,pt),pivot=mapPoint(owner,owner.pivot);drag.current={id:e.pointerId,client:client(e),start:point,owner,items,latest:items,changed:false,angle:Math.atan2(point.y-pivot.y,point.x-pivot.x)};capture(e);return}
  if(!hit||(ghost&&hit.id!==owner?.id)){lastTap.current=null;const points=new Map([[e.pointerId,client(e)]]);camera.current={...cameraBase(viewLive.current,el,points),points,changed:false};capture(e);return}
  if(multi){onSelect(selected.includes(hit.id)?selected.filter(x=>x!==hit.id):[...selected,hit.id]);return}
  onSelect([hit.id]);drag.current={id:e.pointerId,client:client(e),start:cameraPoint(hit,pt),owner:hit,items,latest:items,changed:false};capture(e);
 }
 function move(e:ReactPointer<SVGSVGElement>){
  const q=pinch.current;if(q?.points.has(e.pointerId)){q.points.set(e.pointerId,cameraPoint(q.owner,world(e.currentTarget,client(e))));const n=transformGesture(q.owner,q.start,[...q.points.values()]);q.latest=q.items.map(a=>a.id===n.id?n:a);setPreview(q.latest);return}
  const c=camera.current;if(c?.points.has(e.pointerId)){c.points.set(e.pointerId,client(e));const end=[...c.points.values()];if(c.changed||end.some((p,i)=>Math.hypot(p.x-c.start[i].x,p.y-c.start[i].y)>3)){c.changed=true;setView(cameraGesture(c.view,c.start,end,c.center,c.units))}return}
  const pt=world(e.currentTarget,client(e)),d=draw.current;
  if(d?.id===e.pointerId){d.client=client(e);const point=inversePoint(d.owner,cameraPoint(d.owner,pt)),last=d.mark.points.at(-1)!;if(Math.hypot(point.x-last.x,point.y-last.y)>1&&d.mark.points.length<2000){d.mark={...d.mark,points:[...d.mark.points,point]};setDraft(d.mark)}return}
  const g=drag.current;if(g?.id!==e.pointerId)return;g.client=client(e);let pos=cameraPoint(g.owner,pt);if(g.hole)pos=inversePoint(g.owner,pos);if(g.angle!==undefined){const center=mapPoint(g.owner,g.owner.pivot),angle=Math.atan2(pos.y-center.y,pos.x-center.x);const next={...g.owner,rotation:g.owner.rotation+Math.atan2(Math.sin(angle-g.angle),Math.cos(angle-g.angle))*180/Math.PI},q=mapPoint(next,next.pivot);next.x+=center.x-q.x;next.y+=center.y-q.y;g.latest=g.items.map(n=>n.id===g.owner.id?next:n);g.changed=true;setPreview(g.latest);return}
  const dx=pos.x-g.start.x,dy=pos.y-g.start.y;if(!g.changed&&Math.hypot(dx,dy)<view.w*.0025)return;g.changed=true;
  g.latest=g.items.map(n=>n.id!==g.owner.id?n:g.hole?{...n,[g.slot??'holes']:(n[g.slot??'holes']??[]).map(h=>h.id===g.hole!.id?{...h,x:g.hole!.x+dx,y:g.hole!.y+dy}:h)}:{...n,x:g.owner.x+dx,y:g.owner.y+dy});setPreview(g.latest);
 }
 function up(e:ReactPointer<SVGSVGElement>){
  if(pinch.current?.points.has(e.pointerId)){const q=pinch.current;pinch.current=null;setPreview(null);lastTap.current=null;onItems(q.latest);return}
  const c=camera.current;if(c?.points.has(e.pointerId)){c.points.delete(e.pointerId);if(c.points.size){Object.assign(c,cameraBase(viewLive.current,e.currentTarget,c.points));return}camera.current=null;if(!c.changed&&!multi)onSelect([]);return}
  if(draw.current?.id===e.pointerId){const d=draw.current;draw.current=null;setDraft(null);onMark(d.owner.id,d.mark);return}
  const g=drag.current;if(g?.id!==e.pointerId)return;drag.current=null;setPreview(null);
  if(g.changed){lastTap.current=null;onItems(g.latest)}else if(!g.hole){const t=performance.now();if(lastTap.current?.id===g.owner.id&&t-lastTap.current.t<380){lastTap.current=null;onEnter(g.owner.id)}else lastTap.current={id:g.owner.id,t}}
 }
 function cancel(){pinch.current=null;camera.current=null;drag.current=null;draw.current=null;setPreview(null);setDraft(null)}
 const visible=preview??items;
 let displayP=p,displayItems=visible;
 if(draft&&draw.current){const owner=draw.current.owner,c=lookup(p,SHADOS,owner.ref);if(c?.kind==='shado'){const copy={...c,id:'preview-drawing',marks:[...(c.marks??[]),draft]};displayP={...p,components:[...p.components,copy]};displayItems=visible.map(n=>n.id===owner.id?{...n,ref:copy.id}:n)}}
 const html=renderScene(displayP,{items:displayItems,view:displayed,time,parallax:root,selected,editing:!playing,frame:root?p.frame:undefined});
 return <svg ref={svg} className="scene-svg" aria-label="Théâtre tactile" viewBox={`${displayed.x} ${displayed.y} ${displayed.w} ${displayed.h}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel} onLostPointerCapture={e=>{if(pinch.current?.points.has(e.pointerId)||camera.current?.points.has(e.pointerId)||drag.current?.id===e.pointerId||draw.current?.id===e.pointerId)cancel()}}><g dangerouslySetInnerHTML={{__html:html}}/>{ghost&&<g opacity=".22" pointerEvents="none" aria-hidden="true" dangerouslySetInnerHTML={{__html:renderScene(p,{items:[ghost],view:displayed,time:0,parallax:root,transparent:true,prefix:'ghost-pose'})}}/>}</svg>;
}
