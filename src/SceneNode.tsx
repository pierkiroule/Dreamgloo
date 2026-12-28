import React,{useId} from 'react';
import {bounds,maskPath,type Project,type Instance} from './engine';
import {referenceBounds} from './transform';
import {animatedInstance,masterDuration} from './loops';
import {pinPositions} from './rig';
import {MeshWarp} from './MeshWarp';
import {motionBounds} from './motionBounds';
function FragmentView({p,refId}:{p:Project;refId:string}){
 const clip=useId();const f=p.fragments.find(f=>f.id===refId);const photo=p.photos.find(a=>a.id===f?.photoId);
 if(!f||!photo)return null;
 const b=bounds(f.mask),s=180/Math.max(b.w,b.h);
 return <g transform={`scale(${s}) translate(${-b.x-b.w/2} ${-b.y-b.h/2})`}><defs><clipPath id={clip}><path d={maskPath(f.mask)} clipRule={f.mask.kind==='compound'?'evenodd':'nonzero'}/></clipPath></defs><image href={photo.data} width={photo.width} height={photo.height} clipPath={`url(#${clip})`}/></g>
}
type AnimationView={time:number;selection:string;editing?:boolean;activePin?:string;draft?:{key:string;pinId:string;x:number;y:number}};
export function NodeView({p,node,depth=0,animation,path=[]}:{p:Project;node:Instance;depth?:number;animation?:AnimationView;path?:string[]}){
 const clip=useId();
 if(depth>32)return null;const def=p.symbols.find(s=>s.id===node.ref);
 const current=[...path,node.id],key=JSON.stringify(current),selected=!!animation?.editing&&animation.selection===key;
 const pose=animation?animatedInstance(node,animation.time,masterDuration(p)):node;
 const draft=animation?.draft?.key===key?animation.draft:undefined;
 const children=def?.children.map(n=><NodeView key={n.id} p={p} node={n} depth={depth+1} animation={animation} path={current}/>);
 const b=def?.crop?bounds(def.crop):null,pins=node.rig?.pins;
 const box=selected||(animation&&pins?.length)?referenceBounds(p,node.ref):null;
 const poses=animation&&pins?pinPositions(node,animation.time,masterDuration(p),draft):[];
 const content=def?def.crop&&b?<g transform={`translate(${-b.x-b.w/2} ${-b.y-b.h/2})`}><defs><clipPath id={clip}><path d={maskPath(def.crop)} clipRule={def.crop.kind==='compound'?'evenodd':'nonzero'}/></clipPath></defs><g clipPath={`url(#${clip})`}>{children}</g></g>:children:<FragmentView p={p} refId={node.ref}/>;
 return <g data-loop-path={animation?key:undefined} transform={`translate(${pose.x} ${pose.y}) rotate(${pose.rotation}) scale(${pose.scale*(pose.flipX?-1:1)} ${pose.scale*(pose.flipY?-1:1)})`} opacity={pose.opacity}>
  {animation&&pins?.length&&box?<MeshWarp box={box} cover={motionBounds(p,node.ref)??box} pins={pins} poses={poses}>{content}</MeshWarp>:content}
  {selected&&box&&<rect x={box.x} y={box.y} width={box.w} height={box.h} fill="none" stroke="#c55c32" strokeDasharray="5 4" strokeWidth="1.5" vectorEffect="non-scaling-stroke" pointerEvents="none"/>}
  {selected&&pins?.map((q,i)=>{const parent=pins.findIndex(v=>v.id===q.parentId);return parent>=0?<line key={q.id} x1={poses[parent].x} y1={poses[parent].y} x2={poses[i].x} y2={poses[i].y} stroke="#477c99" strokeWidth="2" vectorEffect="non-scaling-stroke" pointerEvents="none"/>:null})}
  {selected&&pins?.map((q,i)=><g key={q.id} data-rig-pin={q.id} className="rig-pin" transform={`translate(${poses[i].x} ${poses[i].y})`}><circle r="1" fill="transparent" stroke="transparent" strokeWidth="32" vectorEffect="non-scaling-stroke" pointerEvents="all"/><circle r="1" fill="none" stroke={animation?.activePin===q.id?'#252321':'#fffaf1'} strokeWidth={animation?.activePin===q.id?17:14} vectorEffect="non-scaling-stroke" pointerEvents="none"/><circle r="1" fill="none" stroke={q.kind==='anchor'?'#557b5a':q.kind==='joint'?'#477c99':'#d56b32'} strokeWidth="10" vectorEffect="non-scaling-stroke" pointerEvents="none"/></g>)}
 </g>
}
export const rootNode=(ref:string):Instance=>({id:'root-'+ref,ref,x:0,y:0,scale:1,rotation:0,opacity:1,depth:0});
export function Thumb({p,id}:{p:Project;id:string}){
 const b=referenceBounds(p,id),pad=b?Math.max(b.w,b.h)*.14:0;
 const view=b?`${b.x-pad} ${b.y-pad} ${b.w+2*pad} ${b.h+2*pad}`:'-180 -180 360 360';
 return <svg viewBox={view} aria-hidden="true"><NodeView p={p} node={rootNode(id)}/></svg>
}
