import React,{useId} from 'react';
import {bounds,maskPath,type Project,type Instance} from './engine';
import {referenceBounds} from './transform';
import {animatedInstance,masterDuration} from './loops';
import {pinPositions,type Pin} from './rig';
import {MeshWarp} from './MeshWarp';
import {motionBounds} from './motionBounds';
function FragmentView({p,refId}:{p:Project;refId:string}){
 const clip=useId();const f=p.fragments.find(f=>f.id===refId);const photo=p.photos.find(a=>a.id===f?.photoId);
 if(!f||!photo)return null;
 const b=bounds(f.mask),s=180/Math.max(b.w,b.h);
 return <g transform={`scale(${s}) translate(${-b.x-b.w/2} ${-b.y-b.h/2})`}><defs><clipPath id={clip}><path d={maskPath(f.mask)} clipRule={f.mask.kind==='compound'?'evenodd':'nonzero'}/></clipPath></defs><image href={photo.data} width={photo.width} height={photo.height} clipPath={`url(#${clip})`}/></g>
}
type AnimationView={time:number;selection:string;editing?:boolean;activePin?:string;draft?:{key:string;pinId:string;x:number;y:number;newPin?:Pin}};
export function NodeView({p,node,depth=0,animation,path=[]}:{p:Project;node:Instance;depth?:number;animation?:AnimationView;path?:string[]}){
 const clip=useId();
 if(depth>32)return null;const def=p.symbols.find(s=>s.id===node.ref);
 const current=[...path,node.id],key=JSON.stringify(current);
 const pose=animation?animatedInstance(node,animation.time,masterDuration(p)):node;
 const draft=animation?.draft?.key===key?animation.draft:undefined;
 const children=def?.children.map(n=><NodeView key={n.id} p={p} node={n} depth={depth+1} animation={animation} path={current}/>);
 const b=def?.crop?bounds(def.crop):null,effective=draft?.newPin?{...node,rig:{pins:[...(node.rig?.pins??[]),draft.newPin]}}:node,pins=effective.rig?.pins;
 const box=animation&&pins?.length?referenceBounds(p,node.ref):null;
 const poses=animation&&pins?pinPositions(effective,animation.time,masterDuration(p),draft):[];
 const content=def?def.crop&&b?<g transform={`translate(${-b.x-b.w/2} ${-b.y-b.h/2})`}><defs><clipPath id={clip}><path d={maskPath(def.crop)} clipRule={def.crop.kind==='compound'?'evenodd':'nonzero'}/></clipPath></defs><g clipPath={`url(#${clip})`}>{children}</g></g>:children:<FragmentView p={p} refId={node.ref}/>;
 return <g data-loop-path={animation?key:undefined} transform={`translate(${pose.x} ${pose.y}) rotate(${pose.rotation}) scale(${pose.scale*(pose.flipX?-1:1)} ${pose.scale*(pose.flipY?-1:1)})`} opacity={pose.opacity}>
  {animation&&pins?.length&&box?<MeshWarp box={box} cover={motionBounds(p,node.ref)??box} pins={pins} poses={poses}>{content}</MeshWarp>:content}

 </g>
}
export const rootNode=(ref:string):Instance=>({id:'root-'+ref,ref,x:0,y:0,scale:1,rotation:0,opacity:1,depth:0});
export function Thumb({p,id}:{p:Project;id:string}){
 const b=referenceBounds(p,id),pad=b?Math.max(b.w,b.h)*.14:0;
 const view=b?`${b.x-pad} ${b.y-pad} ${b.w+2*pad} ${b.h+2*pad}`:'-180 -180 360 360';
 return <svg viewBox={view} aria-hidden="true"><NodeView p={p} node={rootNode(id)}/></svg>
}
