import React from 'react';
import {type Instance,type Point,type Project} from './engine';
import {referenceBounds} from './transform';
import {pinPositions} from './rig';
import {applyMatrix,rigMatrix} from './rigInteraction';
import {masterDuration} from './loops';
export function RigOverlay({p,node,path,activePin,draft}:{p:Project;node:Instance;path:string[];activePin:string;draft?:{pinId:string;x:number;y:number}}){
 const m=rigMatrix(p,path),box=referenceBounds(p,node.ref),pins=node.rig?.pins??[];
 if(!m||!box)return null;
 const points=pinPositions(node,0,masterDuration(p),draft).map(q=>applyMatrix(m,q));
 const boundary:Point[]=[{x:box.x,y:box.y},{x:box.x+box.w,y:box.y},{x:box.x+box.w,y:box.y+box.h},{x:box.x,y:box.y+box.h}].map(q=>applyMatrix(m,q));
 return <g className="rig-overlay" data-rig-overlay="true">
  <polygon points={boundary.map(q=>q.x+','+q.y).join(' ')} fill="none" stroke="#c55c32" strokeDasharray="5 4" strokeWidth="1.5" vectorEffect="non-scaling-stroke" pointerEvents="none"/>
  {pins.map((q,i)=>{const j=pins.findIndex(v=>v.id===q.parentId);return j>=0?<line key={q.id} x1={points[j].x} y1={points[j].y} x2={points[i].x} y2={points[i].y} stroke="#477c99" strokeWidth="2" vectorEffect="non-scaling-stroke" pointerEvents="none"/>:null})}
  {pins.map((q,i)=>({q,i})).sort((a,b)=>Number(a.q.id===activePin)-Number(b.q.id===activePin)).map(({q,i})=><g key={q.id} data-rig-pin={q.id} className="rig-pin" transform={`translate(${points[i].x} ${points[i].y})`}><circle r=".1" fill="transparent" stroke="transparent" strokeWidth="44" vectorEffect="non-scaling-stroke" pointerEvents="all"/><circle r=".1" fill="none" stroke={activePin===q.id?'#252321':'#fffaf1'} strokeWidth={activePin===q.id?21:18} vectorEffect="non-scaling-stroke" pointerEvents="none"/><circle r=".1" fill="none" stroke={q.kind==='anchor'?'#557b5a':q.kind==='joint'?'#477c99':'#d56b32'} strokeWidth="12" vectorEffect="non-scaling-stroke" pointerEvents="none"/>{q.kind==='anchor'&&<circle r=".1" fill="none" stroke="#fffaf1" strokeWidth="4" vectorEffect="non-scaling-stroke" pointerEvents="none"/>}</g>)}
 </g>
}
