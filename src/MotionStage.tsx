import React,{useEffect,useMemo,useState} from 'react';
import {type Point,type Project} from './engine';
import {NodeView} from './SceneNode';
import type {Box} from './transform';
type Pointer=(e:React.PointerEvent<SVGSVGElement>)=>void;
type Props={p:Project;playing:boolean;run:number;master:number;view:Box;outline:string;pivot:Point|null;placing:boolean;grouping:boolean;onDown:Pointer;onMove:Pointer;onUp:Pointer;onCancel:Pointer;children?:React.ReactNode};
// Keep the animation clock in the canvas. Cards, navigation and sliders no longer render at frame rate.
export function MotionStage({p,playing,run,master,view,outline,pivot,placing,grouping,onDown,onMove,onUp,onCancel,children}:Props){
 const [time,setTime]=useState(0);
 useEffect(()=>{setTime(0);if(!playing)return;let raf=0;const start=performance.now();const tick=(now:number)=>{setTime(((now-start)/1000)%master);raf=requestAnimationFrame(tick)};raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf)},[playing,run,master]);
 const scene=useMemo(()=>[...p.scene].sort((a,b)=>a.depth-b.depth),[p.scene]);
 return <div className={'stage motion-stage'+(placing?' placing-pivot':'')}><svg viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} aria-label="Scène des mouvements" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onCancel} onLostPointerCapture={onCancel}>
 {scene.map(n=><NodeView key={n.id} p={p} node={n} animation={{time:playing?time:0}}/>)}
 {!playing&&!grouping&&pivot&&<g><polygon points={outline} stroke="#c55c32" strokeWidth="1.5" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" fill="none" pointerEvents="none"/><g data-motion-pivot="true" className="motion-pivot" transform={`translate(${pivot.x} ${pivot.y})`}><circle r=".1" fill="none" stroke="transparent" strokeWidth="46" vectorEffect="non-scaling-stroke" pointerEvents={placing?'all':'none'}/><circle r=".1" fill="none" stroke="#fff9ed" strokeWidth="23" vectorEffect="non-scaling-stroke" pointerEvents="none"/><circle r=".1" fill="none" stroke="#c55c32" strokeWidth="17" vectorEffect="non-scaling-stroke" pointerEvents="none"/><circle r=".1" fill="none" stroke="#fff9ed" strokeWidth="6" vectorEffect="non-scaling-stroke" pointerEvents="none"/></g></g>}
 </svg>{children}{playing&&<div className="motion-stage-progress" aria-hidden="true"><div style={{width:time/master*100+'%'}}/></div>}</div>
}
