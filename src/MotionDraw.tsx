import React,{useRef,useState} from 'react';
import {uid} from './engine';
import {normalizeGesture} from './loops';
import type {MotionAsset,MotionSample} from './motions';
export function MotionDraw({count,onSave,onClose}:{count:number;onSave:(asset:MotionAsset)=>void;onClose:()=>void}){
 const [samples,setSamples]=useState<MotionSample[]>([]),[name,setName]=useState(''),ref=useRef<{id:number;start:number;points:MotionSample[]}|null>(null);
 function point(e:React.PointerEvent<SVGSVGElement>,start:number):MotionSample{
  const m=e.currentTarget.getScreenCTM()?.inverse(),p=m?new DOMPoint(e.clientX,e.clientY).matrixTransform(m):new DOMPoint(0,0);
  return {x:Math.max(0,Math.min(280,p.x)),y:Math.max(0,Math.min(140,p.y)),t:Math.max(0,performance.now()-start)}
 }
 function down(e:React.PointerEvent<SVGSVGElement>){if(e.button!==0||ref.current)return;const start=performance.now(),q=point(e,start);q.t=0;ref.current={id:e.pointerId,start,points:[q]};setSamples([q]);e.currentTarget.setPointerCapture(e.pointerId)}
 function move(e:React.PointerEvent<SVGSVGElement>){const g=ref.current;if(!g||g.id!==e.pointerId)return;const q=point(e,g.start);if(q.t-g.points.at(-1)!.t<10)return;if(g.points.length>=600)g.points=g.points.filter((_,i)=>i===0||i%2===0);g.points.push(q);setSamples([...g.points])}
 function finish(e:React.PointerEvent<SVGSVGElement>,cancel=false){const g=ref.current;if(!g||g.id!==e.pointerId)return;ref.current=null;if(cancel){setSamples([]);return}const q=point(e,g.start);q.t=Math.max(q.t,g.points.at(-1)!.t+1);setSamples([...g.points,q])}
 const usable=samples.length>1&&samples.some(q=>Math.hypot(q.x-samples[0].x,q.y-samples[0].y)>4);
 function save(){if(!usable)return;const path=normalizeGesture(samples).map(s=>({...s,x:s.x*.7,y:s.y*.7}));onSave({id:uid(),name:name.trim().slice(0,80)||'Mouvement '+(count+1),kind:'path',samples:path})}
 return <div className="motion-draw"><div className="motion-heading"><strong>Dessine un mouvement</strong><button onClick={onClose} aria-label="Fermer">×</button></div><svg viewBox="0 0 280 140" aria-label="Zone de dessin du mouvement" onPointerDown={down} onPointerMove={move} onPointerUp={e=>finish(e)} onPointerCancel={e=>finish(e,true)} onLostPointerCapture={e=>finish(e,true)}>
 <rect x="1" y="1" width="278" height="138" rx="8" fill="#fffcf4" stroke="#ded5c5" strokeDasharray="4 4"/>
 {samples.length>0&&<><polyline points={samples.map(q=>q.x+','+q.y).join(' ')} stroke="#c55c32" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/><circle cx={samples[0].x} cy={samples[0].y} r="4" fill="#557b5a"/></>}
 {!samples.length&&<text x="140" y="72" textAnchor="middle" fill="#8d8072" fontSize="12">Trace une trajectoire avec ton doigt</text>}
 </svg><div className="motion-draw-save"><input aria-label="Nom du mouvement" placeholder="Nom (facultatif)" maxLength={80} value={name} onChange={e=>setName(e.target.value)}/><button disabled={!usable} className="primary" onClick={save}>Garder</button></div><p className="subtle">Le geste revient à son départ automatiquement.</p></div>
}
