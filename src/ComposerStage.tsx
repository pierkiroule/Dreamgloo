import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import {LIBRARY_MIME,type LibraryItem} from './stickyLibrary';
import Moveable from 'react-moveable';
import {type Instance,type Point,type Project} from './engine';
import {center,gestureTransform,selectionBounds,transformSelection,type Box} from './transform';
type Props={p:Project;selected:string[];onSelect:(ids:string[])=>void;onCommit:(scene:Instance[],action:string)=>void;renderNode:(n:Instance)=>React.ReactNode;multi:boolean;onLibraryDrop?:(item:LibraryItem,point:Point)=>void};
type Gesture={ids:string[];base:Instance[];initial:Instance[];latest:Instance[];points:Map<number,Point>;start:Point[];changed:boolean};
function at(svg:SVGSVGElement,x:number,y:number):Point{
 const m=svg.getScreenCTM();if(!m)return {x,y};const p=new DOMPoint(x,y).matrixTransform(m.inverse());return {x:p.x,y:p.y};
}
export function ComposerStage({p,selected,onSelect,onCommit,renderNode,multi,onLibraryDrop}:Props){
 const svg=useRef<SVGSVGElement>(null),stage=useRef<HTMLDivElement>(null),moveable=useRef<Moveable>(null);
 const [proxy,setProxy]=useState<HTMLDivElement|null>(null),[screen,setScreen]=useState<Box|null>(null),[preview,setPreview]=useState<Instance[]|null>(null),[touching,setTouching]=useState(false);
 const drag=useRef<Gesture|null>(null),handle=useRef<{base:Instance[];latest:Instance[];ids:string[];pivot:Point;changed:boolean}|null>(null);
 const scene=preview??p.scene;
 const box=selectionBounds(p,p.scene,selected);
 useLayoutEffect(()=>{
  const el=svg.current,container=stage.current;if(!el||!container)return;
  function refresh(){const m=el!.getScreenCTM(),r=container!.getBoundingClientRect();if(!m||!box){setScreen(null);return}
   const a=new DOMPoint(box.x,box.y).matrixTransform(m),b=new DOMPoint(box.x+box.w,box.y+box.h).matrixTransform(m);
   setScreen({x:a.x-r.left-container!.clientLeft,y:a.y-r.top-container!.clientTop,w:Math.max(1,b.x-a.x),h:Math.max(1,b.y-a.y)})}
  refresh();const observer=new ResizeObserver(refresh);observer.observe(container);return()=>observer.disconnect();
 },[box?.x,box?.y,box?.w,box?.h]);
 useLayoutEffect(()=>{if(!handle.current&&proxy){proxy.style.transform='';moveable.current?.updateRect()}},[screen,proxy,touching,p.scene]);
 useEffect(()=>()=>{drag.current=null;handle.current=null},[]);
 function down(e:React.PointerEvent<SVGSVGElement>){
  if(e.button!==0||handle.current)return;
  const el=e.currentTarget,pt=at(el,e.clientX,e.clientY);
  if(drag.current){const g=drag.current;if(g.points.size>=2)return;g.base=g.latest;g.points.set(e.pointerId,pt);g.start=[...g.points.values()];el.setPointerCapture(e.pointerId);return}
  const target=(e.target as Element).closest('[data-node-id]');const id=target?.getAttribute('data-node-id');
  if(!id){if(!multi&&!e.shiftKey)onSelect([]);return}
  if(multi||e.shiftKey){onSelect(selected.includes(id)?selected.filter(x=>x!==id):[...selected,id]);return}
  const ids=selected.includes(id)?selected:[id];onSelect(ids);
  drag.current={ids,base:p.scene,initial:p.scene,latest:p.scene,points:new Map([[e.pointerId,pt]]),start:[pt],changed:false};
  el.setPointerCapture(e.pointerId);setTouching(true);
 }
 function move(e:React.PointerEvent<SVGSVGElement>){
  const g=drag.current;if(!g||!g.points.has(e.pointerId))return;g.points.set(e.pointerId,at(e.currentTarget,e.clientX,e.clientY));
  const end=[...g.points.values()];if(!g.changed&&end.every((v,i)=>Math.hypot(v.x-g.start[i].x,v.y-g.start[i].y)<.7))return;
  g.latest=gestureTransform(g.base,g.ids,g.start,end);g.changed=true;setPreview(g.latest);
 }
 function up(e:React.PointerEvent<SVGSVGElement>){
  const g=drag.current;if(!g||!g.points.has(e.pointerId))return;g.points.delete(e.pointerId);
  if(g.points.size){g.base=g.latest;g.start=[...g.points.values()];return}
  drag.current=null;setTouching(false);setPreview(null);if(g.changed)onCommit(g.latest,'gesture');
 }
 function cancel(){drag.current=null;setPreview(null);setTouching(false)}
 function beginHandle(){if(!box||drag.current)return false;handle.current={base:p.scene,latest:p.scene,ids:selected,pivot:center(box),changed:false};return true}
 function handleMove(k:number,a:number,transform:string){const h=handle.current;if(!h)return;h.latest=transformSelection(h.base,h.ids,h.pivot,h.pivot,k,a);h.changed=true;if(proxy)proxy.style.transform=transform;setPreview(h.latest)}
 function endHandle(){const h=handle.current;handle.current=null;setPreview(null);if(proxy)proxy.style.transform='';if(h?.changed)onCommit(h.latest,'transform');else moveable.current?.updateRect()}
 const previewBox=touching?selectionBounds(p,scene,selected):null;
 return <div className="stage" ref={stage}>
  <svg ref={svg} aria-label="Scène tactile" viewBox="0 0 800 520" onDragOver={e=>{if(e.dataTransfer.types.includes(LIBRARY_MIME)){e.preventDefault();e.dataTransfer.dropEffect='copy'}}} onDrop={e=>{if(!e.dataTransfer.types.includes(LIBRARY_MIME))return;e.preventDefault();try{const item=JSON.parse(e.dataTransfer.getData(LIBRARY_MIME)) as LibraryItem;if(!/^[a-z0-9-]+$/.test(item.id)||item.image!=='fragments/'+item.id+'.webp')return;onLibraryDrop?.(item,at(e.currentTarget,e.clientX,e.clientY))}catch{}}} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel} onLostPointerCapture={e=>{if(drag.current?.points.has(e.pointerId))cancel()}}>
   {[...scene].sort((a,b)=>a.depth-b.depth).map(n=><g key={n.id} data-node-id={n.id}>{renderNode(n)}</g>)}
   {previewBox&&<rect x={previewBox.x} y={previewBox.y} width={previewBox.w} height={previewBox.h} fill="none" stroke="#a6773e" strokeWidth="1.5" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" pointerEvents="none"/>}
  </svg>
  {!scene.length&&<div className="empty">Dépose ton premier fragment depuis la collection.</div>}
  {screen&&<div ref={setProxy} className="transform-proxy" style={{left:screen.x,top:screen.y,width:screen.w,height:screen.h}}/>}
  {proxy&&screen&&!touching&&<Moveable ref={moveable} target={proxy} container={stage.current} origin={false} draggable={false} scalable rotatable keepRatio renderDirections={['nw','ne','sw','se']} rotationPosition="top" zoom={1.2}
   onScaleStart={e=>{if(!beginHandle())return false;e.set([1,1]);e.setFixedDirection([0,0])}}
   onScale={e=>{const k=Math.max(.05,e.scale[0]);handleMove(k,0,`scale(${k})`)}}
   onScaleEnd={endHandle}
   onRotateStart={e=>{if(!beginHandle())return false;e.set(0)}}
   onRotate={e=>handleMove(1,e.beforeDist,`rotate(${e.beforeDist}deg)`)}
   onRotateEnd={endHandle}/>}
 </div>
}
