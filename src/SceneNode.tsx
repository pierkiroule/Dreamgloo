import React,{useId} from 'react';
import {bounds,maskPath,type Project,type Instance} from './engine';
import {referenceBounds} from './transform';
function FragmentView({p,refId}:{p:Project;refId:string}){
 const clip=useId();const f=p.fragments.find(f=>f.id===refId);const photo=p.photos.find(a=>a.id===f?.photoId);
 if(!f||!photo)return null;
 const b=bounds(f.mask),s=180/Math.max(b.w,b.h);
 return <g transform={`scale(${s}) translate(${-b.x-b.w/2} ${-b.y-b.h/2})`}><defs><clipPath id={clip}><path d={maskPath(f.mask)} clipRule={f.mask.kind==='compound'?'evenodd':'nonzero'}/></clipPath></defs><image href={photo.data} width={photo.width} height={photo.height} clipPath={`url(#${clip})`}/></g>
}
export function NodeView({p,node,depth=0}:{p:Project;node:Instance;depth?:number}){
 const clip=useId();
 if(depth>32)return null;const def=p.symbols.find(s=>s.id===node.ref);
 const children=def?.children.map(n=><NodeView key={n.id} p={p} node={n} depth={depth+1}/>);
 const b=def?.crop?bounds(def.crop):null;
 return <g transform={`translate(${node.x} ${node.y}) rotate(${node.rotation}) scale(${node.scale*(node.flipX?-1:1)} ${node.scale*(node.flipY?-1:1)})`} opacity={node.opacity}>
  {def?def.crop&&b?<g transform={`translate(${-b.x-b.w/2} ${-b.y-b.h/2})`}><defs><clipPath id={clip}><path d={maskPath(def.crop)} clipRule={def.crop.kind==='compound'?'evenodd':'nonzero'}/></clipPath></defs><g clipPath={`url(#${clip})`}>{children}</g></g>:children:<FragmentView p={p} refId={node.ref}/>}
 </g>
}
export const rootNode=(ref:string):Instance=>({id:'root-'+ref,ref,x:0,y:0,scale:1,rotation:0,opacity:1,depth:0});
export function Thumb({p,id}:{p:Project;id:string}){
 const b=referenceBounds(p,id),pad=b?Math.max(b.w,b.h)*.14:0;
 const view=b?`${b.x-pad} ${b.y-pad} ${b.w+2*pad} ${b.h+2*pad}`:'-180 -180 360 360';
 return <svg viewBox={view} aria-hidden="true"><NodeView p={p} node={rootNode(id)}/></svg>
}
