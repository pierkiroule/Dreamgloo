import React,{useEffect,useRef,useState} from 'react';
import {LIBRARY_MIME,type LibraryItem} from './stickyLibrary';
import {type Instance,type Point,type Project} from './engine';
import {gestureTransform,selectionBounds,pickSceneNode,mapPoint,type Box} from './transform';
import {NodeView} from './SceneNode';
import {masterDuration} from './loops';
import {applyMatrix,invertMatrix,pivotMatrix,type Matrix} from './pivotGeometry';
import {cameraGesture,zoomAt,DEFAULT_FRAME} from './canvasView';
type Props={p:Project;selected:string[];onSelect:(ids:string[])=>void;onCommit:(scene:Instance[],action:string)=>void;multi:boolean;view?:Box;onViewChange?:(view:Box)=>void;exportFrame?:Box;placingPivot?:boolean;onFinishPivot?:()=>void;onEnter?:(id:string)=>void;onEmptyAdd?:()=>void;playing?:boolean;onStop?:()=>void;onLibraryDrop?:(item:LibraryItem,point:Point)=>void};
type Gesture={ids:string[];base:Instance[];latest:Instance[];points:Map<number,Point>;start:Point[];changed:boolean;wasMultiTouch?:boolean};
type CameraDrag={base:Box;points:Map<number,Point>;start:Point[];screenCenter:Point;unitsPerPixel:number;changed:boolean;wasMulti:boolean};
const screenPoint=(e:React.PointerEvent<SVGSVGElement>):Point=>({x:e.clientX,y:e.clientY});
function cameraBase(view:Box,el:SVGSVGElement,points:Map<number,Point>){const rect=el.getBoundingClientRect();return {base:view,start:[...points.values()],screenCenter:{x:rect.left+rect.width/2,y:rect.top+rect.height/2},unitsPerPixel:Math.max(view.w/Math.max(1,rect.width),view.h/Math.max(1,rect.height))}}
function at(svg:SVGSVGElement,x:number,y:number):Point{
 const m=svg.getScreenCTM();if(!m)return {x,y};const p=new DOMPoint(x,y).matrixTransform(m.inverse());return {x:p.x,y:p.y};
}
export function ComposerStage({p,selected,onSelect,onCommit,multi,view=DEFAULT_FRAME,onViewChange,exportFrame,placingPivot=false,onFinishPivot,onEnter,onEmptyAdd,playing=false,onStop,onLibraryDrop}:Props){
 const [preview,setPreview]=useState<Instance[]|null>(null),[time,setTime]=useState(0);
 const drag=useRef<Gesture|null>(null),pivotDrag=useRef<{id:number;nodeId:string;inverse:Matrix;base:Instance[];latest:Instance[]}|null>(null),lastTap=useRef<{id:string;time:number}|null>(null);
 const scene=preview??p.scene,master=masterDuration(p);
 const svgRef=useRef<SVGSVGElement>(null),viewLive=useRef(view),viewChange=useRef(onViewChange),camera=useRef<CameraDrag|null>(null);
 viewLive.current=view;viewChange.current=onViewChange;
 function changeView(next:Box){viewLive.current=next;viewChange.current?.(next)}
 useEffect(()=>{
  const el=svgRef.current;if(!el)return;
  const wheel=(e:WheelEvent)=>{if(!viewChange.current)return;e.preventDefault();if(drag.current||pivotDrag.current||camera.current)return;
   const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?400:1);
   const v=viewLive.current,b=cameraBase(v,el,new Map());const anchor={x:v.x+v.w/2+(e.clientX-b.screenCenter.x)*b.unitsPerPixel,y:v.y+v.h/2+(e.clientY-b.screenCenter.y)*b.unitsPerPixel};
   changeView(zoomAt(v,anchor,Math.exp(Math.max(-600,Math.min(600,delta))*.002)));
  };
  el.addEventListener('wheel',wheel,{passive:false});return()=>el.removeEventListener('wheel',wheel);
 },[]);
 function cameraMove(e:React.PointerEvent<SVGSVGElement>){
  const g=camera.current;if(!g||!g.points.has(e.pointerId))return false;
  g.points.set(e.pointerId,screenPoint(e));const end=[...g.points.values()];
  if(end.some((p,i)=>Math.hypot(p.x-g.start[i].x,p.y-g.start[i].y)>3)||g.changed){
   g.changed=true;lastTap.current=null;changeView(cameraGesture(g.base,g.start,end,g.screenCenter,g.unitsPerPixel));
  }
  return true;
 }
 useEffect(()=>{setTime(0);if(!playing)return;let raf=0;const start=performance.now();const tick=(now:number)=>{setTime(((now-start)/1000)%master);raf=requestAnimationFrame(tick)};raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf)},[playing,master]);
 function down(e:React.PointerEvent<SVGSVGElement>){
  if(e.pointerType==='mouse'&&e.button!==0)return;
  const el=e.currentTarget,pt=at(el,e.clientX,e.clientY);
  if(placingPivot&&selected.length===1){const n=p.scene.find(n=>n.id===selected[0]),m=n?pivotMatrix(p,[n.id]):null,inv=m?invertMatrix(m):null;if(!n||!inv||pivotDrag.current)return;
   const local=applyMatrix(inv,pt),latest=p.scene.map(v=>v.id===n.id?{...v,pivot:local}:v);pivotDrag.current={id:e.pointerId,nodeId:n.id,inverse:inv,base:p.scene,latest};setPreview(latest);try{el.setPointerCapture(e.pointerId)}catch{}return;
  }
  if(camera.current){const g=camera.current;if(g.points.size>=2)return;g.points.set(e.pointerId,screenPoint(e));Object.assign(g,cameraBase(viewLive.current,el,g.points));g.wasMulti=true;try{el.setPointerCapture(e.pointerId)}catch{}return}
  if(drag.current){const g=drag.current;g.wasMultiTouch=true;if(g.points.size>=2)return;g.base=g.latest;g.points.set(e.pointerId,pt);g.start=[...g.points.values()];try{el.setPointerCapture(e.pointerId)}catch{}return}
  const target=(e.target as Element).closest('[data-node-id]');const id=target?.getAttribute('data-node-id')??pickSceneNode(p,p.scene,pt,Math.min(28,Math.max(2,8/Math.max(.000001,Math.hypot(el.getScreenCTM()?.a??1,el.getScreenCTM()?.b??0)))));
  if(!id){
   lastTap.current=null;
   if(onViewChange){const points=new Map([[e.pointerId,screenPoint(e)]]);camera.current={...cameraBase(viewLive.current,el,points),points,changed:false,wasMulti:false};try{el.setPointerCapture(e.pointerId)}catch{}}
   else if(!multi&&!e.shiftKey)onSelect([]);
   return;
  }
  if(playing)onStop?.();
  if(multi||e.shiftKey){onSelect(selected.includes(id)?selected.filter(x=>x!==id):[...selected,id]);return}
  const ids=[id];onSelect(ids);
  drag.current={ids,base:p.scene,latest:p.scene,points:new Map([[e.pointerId,pt]]),start:[pt],changed:false};
  try{el.setPointerCapture(e.pointerId)}catch{}
 }
 function move(e:React.PointerEvent<SVGSVGElement>){
  if(cameraMove(e))return;
  const pivot=pivotDrag.current;if(pivot?.id===e.pointerId){const local=applyMatrix(pivot.inverse,at(e.currentTarget,e.clientX,e.clientY));pivot.latest=pivot.base.map(n=>n.id===pivot.nodeId?{...n,pivot:local}:n);setPreview(pivot.latest);return}
  const g=drag.current;if(!g||!g.points.has(e.pointerId))return;g.points.set(e.pointerId,at(e.currentTarget,e.clientX,e.clientY));
  const end=[...g.points.values()];if(!g.changed&&end.every((v,i)=>Math.hypot(v.x-g.start[i].x,v.y-g.start[i].y)<1.5))return;
  g.latest=gestureTransform(g.base,g.ids,g.start,end);g.changed=true;setPreview(g.latest);
 }
 function up(e:React.PointerEvent<SVGSVGElement>){
  const c=camera.current;if(c?.points.has(e.pointerId)){
   cameraMove(e);c.points.delete(e.pointerId);
   if(c.points.size){Object.assign(c,cameraBase(viewLive.current,e.currentTarget,c.points));return}
   camera.current=null;if(!c.changed&&!c.wasMulti&&!multi&&!playing&&!e.shiftKey)onSelect([]);return;
  }
  const pivot=pivotDrag.current;if(pivot?.id===e.pointerId){pivotDrag.current=null;const local=applyMatrix(pivot.inverse,at(e.currentTarget,e.clientX,e.clientY));setPreview(null);onCommit(pivot.base.map(n=>n.id===pivot.nodeId?{...n,pivot:local}:n),'pivot');onFinishPivot?.();return}
  const g=drag.current;if(!g||!g.points.has(e.pointerId))return;g.points.delete(e.pointerId);
  if(g.points.size){g.base=g.latest;g.start=[...g.points.values()];return}
  drag.current=null;setPreview(null);if(g.changed){lastTap.current=null;onCommit(g.latest,'gesture')}else if(!g.wasMultiTouch&&g.ids.length===1){const id=g.ids[0],now=performance.now();if(lastTap.current?.id===id&&now-lastTap.current.time<380){lastTap.current=null;onEnter?.(id)}else lastTap.current={id,time:now}}
 }
 function cancel(){drag.current=null;pivotDrag.current=null;camera.current=null;setPreview(null)}
 const box=playing?null:selectionBounds(p,scene,selected);const active=selected.length===1?scene.find(n=>n.id===selected[0]):undefined;const pivot=active&&!playing&&placingPivot?mapPoint(active,active.pivot??{x:0,y:0}):null;
 return <div className="stage simple-stage">
  <svg ref={svgRef} aria-label="Scène tactile" viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} onDragOver={e=>{if(e.dataTransfer.types.includes(LIBRARY_MIME)){e.preventDefault();e.dataTransfer.dropEffect='copy'}}} onDrop={e=>{if(!e.dataTransfer.types.includes(LIBRARY_MIME))return;e.preventDefault();try{const item=JSON.parse(e.dataTransfer.getData(LIBRARY_MIME)) as LibraryItem;if(!/^[a-z0-9-]+$/.test(item.id)||item.image!=='fragments/'+item.id+'.svg')return;onLibraryDrop?.(item,at(e.currentTarget,e.clientX,e.clientY))}catch{}}} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel} onLostPointerCapture={e=>{if(drag.current?.points.has(e.pointerId)||pivotDrag.current?.id===e.pointerId||camera.current?.points.has(e.pointerId))cancel()}}>
   {exportFrame&&<rect x={exportFrame.x} y={exportFrame.y} width={exportFrame.w} height={exportFrame.h} fill="#fffaf1" stroke="#ad9d85" strokeWidth="1.2" strokeDasharray="5 5" vectorEffect="non-scaling-stroke" pointerEvents="none"/>}
   {[...scene].sort((a,b)=>a.depth-b.depth).map(n=><g key={n.id} data-node-id={n.id}><NodeView p={p} node={n} animation={playing?{time}:undefined}/></g>)}
   {box&&<rect x={box.x-4} y={box.y-4} width={box.w+8} height={box.h+8} rx="6" fill="none" stroke="#297c72" strokeWidth="2.5" strokeDasharray="6 4" vectorEffect="non-scaling-stroke" pointerEvents="none"/>}
   {pivot&&<g transform={`translate(${pivot.x} ${pivot.y})`} pointerEvents="none"><circle r=".1" fill="none" stroke="#fffaf1" strokeWidth="25" vectorEffect="non-scaling-stroke"/><circle r=".1" fill="none" stroke="#c55c32" strokeWidth="18" vectorEffect="non-scaling-stroke"/><circle r=".1" fill="none" stroke="#fffaf1" strokeWidth="6" vectorEffect="non-scaling-stroke"/></g>}
  </svg>
  {!scene.length&&<div className="stage-empty"><button onClick={onEmptyAdd}><span aria-hidden="true">＋</span>Choisir un sticker</button></div>}
 </div>
}
