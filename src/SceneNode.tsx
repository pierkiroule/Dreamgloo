import React,{useId} from 'react';
import {bounds,maskPath,type Project,type Instance} from './engine';
import {referenceBounds} from './transform';
import {animatedInstance,masterDuration} from './loops';
function FragmentView({p,refId}:{p:Project;refId:string}){
 const clip=useId();const f=p.fragments.find(f=>f.id===refId);const photo=p.photos.find(a=>a.id===f?.photoId);
 if(!f||!photo)return null;
 const b=bounds(f.mask),s=180/Math.max(b.w,b.h);
 return <g transform={`scale(${s}) translate(${-b.x-b.w/2} ${-b.y-b.h/2})`}><defs><clipPath id={clip}><path d={maskPath(f.mask)} clipRule={f.mask.kind==='compound'?'evenodd':'nonzero'}/></clipPath></defs><image href={photo.data} width={photo.width} height={photo.height} clipPath={`url(#${clip})`}/></g>
}
type AnimationView={time:number;selection:string;draft?:{key:string;x:number;y:number}};
export function NodeView({p,node,depth=0,animation,path=[]}:{p:Project;node:Instance;depth?:number;animation?:AnimationView;path?:string[]}){
 const clip=useId();
 if(depth>32)return null;const def=p.symbols.find(s=>s.id===node.ref);
 const current=[...path,node.id],key=JSON.stringify(current);
 const pose=animation?animatedInstance(node,animation.time,masterDuration(p)):node;
 const draft=animation?.draft?.key===key?animation.draft:undefined;
 const children=def?.children.map(n=><NodeView key={n.id} p={p} node={n} depth={depth+1} animation={animation} path={current}/>);
 const b=def?.crop?bounds(def.crop):null;
 const selected=animation?.selection===key?referenceBounds(p,node.ref):null;
 return <g data-loop-path={animation?key:undefined} transform={`translate(${pose.x+(draft?.x??0)} ${pose.y+(draft?.y??0)}) rotate(${pose.rotation}) scale(${pose.scale*(pose.flipX?-1:1)} ${pose.scale*(pose.flipY?-1:1)})`} opacity={pose.opacity}>
  {def?def.crop&&b?<g transform={`translate(${-b.x-b.w/2} ${-b.y-b.h/2})`}><defs><clipPath id={clip}><path d={maskPath(def.crop)} clipRule={def.crop.kind==='compound'?'evenodd':'nonzero'}/></clipPath></defs><g clipPath={`url(#${clip})`}>{children}</g></g>:children:<FragmentView p={p} refId={node.ref}/>}
  {selected&&<rect x={selected.x} y={selected.y} width={selected.w} height={selected.h} fill="none" stroke="#c55c32" strokeDasharray="5 4" strokeWidth="2" vectorEffect="non-scaling-stroke" pointerEvents="none"/>}
 </g>
}
export const rootNode=(ref:string):Instance=>({id:'root-'+ref,ref,x:0,y:0,scale:1,rotation:0,opacity:1,depth:0});
export function Thumb({p,id}:{p:Project;id:string}){
 const b=referenceBounds(p,id),pad=b?Math.max(b.w,b.h)*.14:0;
 const view=b?`${b.x-pad} ${b.y-pad} ${b.w+2*pad} ${b.h+2*pad}`:'-180 -180 360 360';
 return <svg viewBox={view} aria-hidden="true"><NodeView p={p} node={rootNode(id)}/></svg>
}
