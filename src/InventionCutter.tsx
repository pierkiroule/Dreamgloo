import React,{useEffect,useRef,useState} from 'react';
import {mapMask,bounds,type Fragment,type Mask,type Photo,type Project} from './engine';
import {rasterFrame,rasterPoint,referenceBounds,sourcePoint,type RasterFrame} from './transform';
import {NodeView,rootNode,Thumb} from './SceneNode';
import {SmartCutter} from './SmartCutter';
type Props={p:Project;sourceId:string;editId?:string;onSave:(sourceId:string,mask:Mask,name:string,id?:string)=>string;onAdd:(id:string)=>void};
function unionBounds(a:{x:number;y:number;w:number;h:number},b:{x:number;y:number;w:number;h:number}){
 const x=Math.min(a.x,b.x),y=Math.min(a.y,b.y);return {x,y,w:Math.max(a.x+a.w,b.x+b.w)-x,h:Math.max(a.y+a.h,b.y+b.h)-y};
}
export function InventionCutter({p,sourceId,editId,onSave,onAdd}:Props){
 // Immutable snapshot for the temporary preview. No pixel copy enters the project.
 const [snapshot]=useState(p);
 const [frame]=useState<RasterFrame|null>(()=>{const b=referenceBounds(snapshot,sourceId);if(!b)return null;const existing=snapshot.symbols.find(s=>s.id===editId)?.crop;return rasterFrame(existing?unionBounds(b,bounds(existing)):b)});
 const svg=useRef<SVGSVGElement>(null),[photo,setPhoto]=useState<Photo|null>(null),[error,setError]=useState('');
 const source=snapshot.symbols.find(s=>s.id===sourceId);
 useEffect(()=>{
  if(!svg.current||!frame||!source)return;
  let active=true;const clone=svg.current.cloneNode(true) as SVGSVGElement;clone.removeAttribute('class');clone.removeAttribute('aria-hidden');clone.removeAttribute('xmlns');
  clone.setAttribute('width',String(frame.width));clone.setAttribute('height',String(frame.height));
  const xml=new XMLSerializer().serializeToString(clone);
  const objectURL=URL.createObjectURL(new Blob([xml],{type:'image/svg+xml;charset=utf-8'}));
  const image=new Image();image.src=objectURL;
  image.decode().then(()=>{
   if(!active)return;const canvas=document.createElement('canvas');canvas.width=frame.width;canvas.height=frame.height;
   const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas indisponible.');
   ctx.drawImage(image,0,0);setPhoto({id:'preview-'+sourceId,name:source.name,width:frame.width,height:frame.height,data:canvas.toDataURL('image/png')});
  }).catch(e=>{if(active)setError('Impossible de préparer cette invention : '+String(e))}).finally(()=>URL.revokeObjectURL(objectURL));
  return()=>{active=false;URL.revokeObjectURL(objectURL)};
 },[snapshot,frame,sourceId,source]);
 if(!frame||!source)return <p>Cette invention ne contient pas de matière à découper.</p>;
 const fragments:Fragment[]=p.symbols.filter(s=>s.crop&&s.children[0]?.ref===sourceId).map(s=>({id:s.id,photoId:'preview-'+sourceId,name:s.name,mask:mapMask(s.crop!,v=>rasterPoint(frame,v))}));
 const initialFragment=fragments.find(f=>f.id===editId);
 return <><div className="invention-source"><Thumb p={snapshot} id={sourceId}/><div><strong>{source.name}</strong><p className="subtle">Gomme ou sélectionne cette invention. La nouvelle variation reste reliée à tous ses fragments d’origine.</p></div></div>
  <svg ref={svg} className="raster-source" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width={frame.width} height={frame.height} viewBox={`${frame.x} ${frame.y} ${frame.w} ${frame.h}`}><NodeView p={snapshot} node={rootNode(sourceId)}/></svg>
  {error?<p role="alert">{error}</p>:photo?<SmartCutter photo={photo} fragments={fragments} startFull variation initialFragment={initialFragment} onSave={(mask,name,id)=>onSave(sourceId,mapMask(mask,v=>sourcePoint(frame,v)),name,id)} onAdd={onAdd} renderThumb={id=><Thumb p={p} id={id}/>}/>:<p role="status">Préparation de l’invention…</p>}
 </>;
}
