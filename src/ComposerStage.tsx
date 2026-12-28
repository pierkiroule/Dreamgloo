import React,{useEffect,useRef,useState} from 'react';
import {LIBRARY_MIME,type LibraryItem} from './stickyLibrary';
import {type Instance,type Point,type Project} from './engine';
import {gestureTransform,selectionBounds,pickSceneNode} from './transform';
import {NodeView} from './SceneNode';
import {masterDuration} from './loops';
type Props={p:Project;selected:string[];onSelect:(ids:string[])=>void;onCommit:(scene:Instance[],action:string)=>void;multi:boolean;playing?:boolean;onStop?:()=>void;onLibraryDrop?:(item:LibraryItem,point:Point)=>void};
type Gesture={ids:string[];base:Instance[];latest:Instance[];points:Map<number,Point>;start:Point[];changed:boolean};
function at(svg:SVGSVGElement,x:number,y:number):Point{
 const m=svg.getScreenCTM();if(!m)return {x,y};const p=new DOMPoint(x,y).matrixTransform(m.inverse());return {x:p.x,y:p.y};
}
export function ComposerStage({p,selected,onSelect,onCommit,multi,playing=false,onStop,onLibraryDrop}:Props){
 const [preview,setPreview]=useState<Instance[]|null>(null),[time,setTime]=useState(0);
 const drag=useRef<Gesture|null>(null);
 const scene=preview??p.scene,master=masterDuration(p);
 useEffect(()=>{setTime(0);if(!playing)return;let raf=0;const start=performance.now();const tick=(now:number)=>{setTime(((now-start)/1000)%master);raf=requestAnimationFrame(tick)};raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf)},[playing,master]);
 function down(e:React.PointerEvent<SVGSVGElement>){
  if(e.pointerType==='mouse'&&e.button!==0)return;
  const el=e.currentTarget,pt=at(el,e.clientX,e.clientY);
  if(drag.current){const g=drag.current;if(g.points.size>=2)return;g.base=g.latest;g.points.set(e.pointerId,pt);g.start=[...g.points.values()];try{el.setPointerCapture(e.pointerId)}catch{}return}
  const target=(e.target as Element).closest('[data-node-id]');const id=target?.getAttribute('data-node-id')??pickSceneNode(p,p.scene,pt);
  if(playing)onStop?.();
  if(!id){if(!multi&&!e.shiftKey)onSelect([]);return}
  if(multi||e.shiftKey){onSelect(selected.includes(id)?selected.filter(x=>x!==id):[...selected,id]);return}
  const ids=[id];onSelect(ids);
  drag.current={ids,base:p.scene,latest:p.scene,points:new Map([[e.pointerId,pt]]),start:[pt],changed:false};
  try{el.setPointerCapture(e.pointerId)}catch{}
 }
 function move(e:React.PointerEvent<SVGSVGElement>){
  const g=drag.current;if(!g||!g.points.has(e.pointerId))return;g.points.set(e.pointerId,at(e.currentTarget,e.clientX,e.clientY));
  const end=[...g.points.values()];if(!g.changed&&end.every((v,i)=>Math.hypot(v.x-g.start[i].x,v.y-g.start[i].y)<1.5))return;
  g.latest=gestureTransform(g.base,g.ids,g.start,end);g.changed=true;setPreview(g.latest);
 }
 function up(e:React.PointerEvent<SVGSVGElement>){
  const g=drag.current;if(!g||!g.points.has(e.pointerId))return;g.points.delete(e.pointerId);
  if(g.points.size){g.base=g.latest;g.start=[...g.points.values()];return}
  drag.current=null;setPreview(null);if(g.changed)onCommit(g.latest,'gesture');
 }
 function cancel(){drag.current=null;setPreview(null)}
 const box=playing?null:selectionBounds(p,scene,selected);
 return <div className="stage simple-stage">
  <svg aria-label="Scène tactile" viewBox="0 0 800 520" onDragOver={e=>{if(e.dataTransfer.types.includes(LIBRARY_MIME)){e.preventDefault();e.dataTransfer.dropEffect='copy'}}} onDrop={e=>{if(!e.dataTransfer.types.includes(LIBRARY_MIME))return;e.preventDefault();try{const item=JSON.parse(e.dataTransfer.getData(LIBRARY_MIME)) as LibraryItem;if(!/^[a-z0-9-]+$/.test(item.id)||item.image!=='fragments/'+item.id+'.svg')return;onLibraryDrop?.(item,at(e.currentTarget,e.clientX,e.clientY))}catch{}}} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel} onLostPointerCapture={e=>{if(drag.current?.points.has(e.pointerId))cancel()}}>
   {[...scene].sort((a,b)=>a.depth-b.depth).map(n=><g key={n.id} data-node-id={n.id}><NodeView p={p} node={n} animation={playing?{time}:undefined}/></g>)}
   {box&&<rect x={box.x-4} y={box.y-4} width={box.w+8} height={box.h+8} rx="6" fill="none" stroke="#c55c32" strokeWidth="2" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" pointerEvents="none"/>}
  </svg>
  {!scene.length&&<div className="empty">Choisis un sticker juste en dessous.</div>}
 </div>
}
