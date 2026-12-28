import {rebaseLoops} from './loops.ts';
import {bounds,uid,type Instance,type Point,type Project} from './engine.ts';
export type Box={x:number;y:number;w:number;h:number};
const radians=(r:number)=>r*Math.PI/180;
export function mapPoint(n:Instance,p:Point):Point{
 const a=radians(n.rotation),x=p.x*n.scale*(n.flipX?-1:1),y=p.y*n.scale*(n.flipY?-1:1);
 return {x:n.x+x*Math.cos(a)-y*Math.sin(a),y:n.y+x*Math.sin(a)+y*Math.cos(a)};
}
function corners(b:Box):Point[]{return [{x:b.x,y:b.y},{x:b.x+b.w,y:b.y},{x:b.x+b.w,y:b.y+b.h},{x:b.x,y:b.y+b.h}]}
function refPoints(p:Project,id:string,depth=0):Point[]{
 if(depth>32)return [];
 const s=p.symbols.find(s=>s.id===id);
 if(s?.crop){const b=bounds(s.crop);return corners({x:-b.w/2,y:-b.h/2,w:b.w,h:b.h})}
 if(s)return s.children.flatMap(n=>refPoints(p,n.ref,depth+1).map(v=>mapPoint(n,v)));
 const f=p.fragments.find(f=>f.id===id);if(!f)return [];
 const b=bounds(f.mask),scale=180/Math.max(b.w,b.h);
 return corners({x:-b.w*scale/2,y:-b.h*scale/2,w:b.w*scale,h:b.h*scale});
}
export function selectionBounds(p:Project,scene:Instance[],ids:string[]):Box|null{
 const pts=scene.filter(n=>ids.includes(n.id)).flatMap(n=>refPoints(p,n.ref).map(v=>mapPoint(n,v)));
 if(!pts.length)return null;
 let x=Infinity,y=Infinity,x2=-Infinity,y2=-Infinity;for(const v of pts){x=Math.min(x,v.x);y=Math.min(y,v.y);x2=Math.max(x2,v.x);y2=Math.max(y2,v.y)}
 return {x,y,w:x2-x,h:y2-y};
}
export const center=(b:Box):Point=>({x:b.x+b.w/2,y:b.y+b.h/2});
export function transformSelection(scene:Instance[],ids:string[],from:Point,to:Point,scale=1,rotation=0):Instance[]{
 const chosen=scene.filter(n=>ids.includes(n.id));if(!chosen.length)return scene;
 const min=Math.max(...chosen.map(n=>.05/n.scale)),max=Math.min(...chosen.map(n=>20/n.scale));
 const k=min<=max?Math.min(max,Math.max(min,scale)):1;
 const a=radians(rotation),cos=Math.cos(a),sin=Math.sin(a);
 return scene.map(n=>{if(!ids.includes(n.id))return n;const x=(n.x-from.x)*k,y=(n.y-from.y)*k;return {...n,x:to.x+x*cos-y*sin,y:to.y+x*sin+y*cos,scale:n.scale*k,rotation:n.rotation+rotation}});
}
export function gestureTransform(scene:Instance[],ids:string[],start:Point[],end:Point[]):Instance[]{
 if(start.length<2||end.length<2)return transformSelection(scene,ids,start[0],end[0]);
 const midpoint=(p:Point[])=>({x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2});
 const v=(p:Point[])=>({x:p[1].x-p[0].x,y:p[1].y-p[0].y});
 const a=v(start),b=v(end),len=Math.hypot(a.x,a.y);
 if(len<.1)return transformSelection(scene,ids,midpoint(start),midpoint(end));
 const angle=Math.atan2(b.y,b.x)-Math.atan2(a.y,a.x);
 return transformSelection(scene,ids,midpoint(start),midpoint(end),Math.hypot(b.x,b.y)/len,Math.atan2(Math.sin(angle),Math.cos(angle))*180/Math.PI);
}
export function mirrorSelection(scene:Instance[],ids:string[],pivot:Point,axis:'x'|'y'):Instance[]{
 return scene.map(n=>!ids.includes(n.id)?n:{...n,x:axis==='x'?2*pivot.x-n.x:n.x,y:axis==='y'?2*pivot.y-n.y:n.y,rotation:-n.rotation,...(axis==='x'?{flipX:!n.flipX}:{flipY:!n.flipY})});
}
export function duplicateSelection(scene:Instance[],ids:string[]){
 const copies=scene.filter(n=>ids.includes(n.id)).map(n=>({...n,id:uid(),x:n.x+24,y:n.y+24}));
 return {scene:[...scene,...copies],ids:copies.map(n=>n.id)};
}

export function referenceBounds(p:Project,ref:string):Box|null{
 const root:Instance={id:'root',ref,x:0,y:0,scale:1,rotation:0,opacity:1,depth:0};
 return selectionBounds(p,[root],[root.id]);
}
export type RasterFrame={x:number;y:number;w:number;h:number;width:number;height:number;units:number};
export function rasterFrame(b:Box,maxPixels=1200):RasterFrame{
 const pad=Math.max(b.w,b.h)*.025,units=Math.max(b.w+2*pad,b.h+2*pad)/maxPixels;
 if(!Number.isFinite(units)||units<=0)throw Error('Invention vide.');
 const width=Math.max(1,Math.ceil((b.w+2*pad)/units)),height=Math.max(1,Math.ceil((b.h+2*pad)/units));
 return {x:b.x-pad,y:b.y-pad,w:width*units,h:height*units,width,height,units};
}
export const sourcePoint=(f:RasterFrame,p:Point):Point=>({x:f.x+p.x*f.units,y:f.y+p.y*f.units});
export const rasterPoint=(f:RasterFrame,p:Point):Point=>({x:(p.x-f.x)/f.units,y:(p.y-f.y)/f.units});
export function expandSymbolInstance(p:Project,parent:Instance):Instance[]|null{
 const s=p.symbols.find(s=>s.id===parent.ref);if(!s||s.atomic||parent.loops?.some(l=>l.kind!=='pin'))return null;
 const offset=s.crop?center(bounds(s.crop)):{x:0,y:0};
 const handedness=(parent.flipX?-1:1)*(parent.flipY?-1:1);
 return [...s.children].sort((a,b)=>a.depth-b.depth).map(n=>{const pos=mapPoint(parent,{x:n.x-offset.x,y:n.y-offset.y});
  const vector=(v:Point)=>{const a=mapPoint(parent,v);return {x:a.x-parent.x,y:a.y-parent.y}};
  return {...n,id:uid(),...pos,loops:rebaseLoops(n.loops,vector,handedness),scale:parent.scale*n.scale,rotation:parent.rotation+handedness*n.rotation,opacity:parent.opacity*n.opacity,depth:parent.depth,tempo:Math.min(8,(parent.tempo??1)*(n.tempo??1)),flipX:!!parent.flipX!==!!n.flipX,flipY:!!parent.flipY!==!!n.flipY};
 });
}
export function decomposeSelection(p:Project,ids:string[]){
 const selected:string[]=[];let changed=false;
 const scene=p.scene.flatMap(n=>{if(!ids.includes(n.id))return [n];const parts=expandSymbolInstance(p,n);if(!parts){selected.push(n.id);return [n]}changed=true;selected.push(...parts.map(x=>x.id));return parts});
 return {scene,ids:selected,changed};
}

// A transparent SVG region or a tiny sticker must still be selectable by touch.
// Prefer actual painted DOM targets; this fallback uses expanded bounds in paint order.
export function pickSceneNode(p:Project,scene:Instance[],point:Point,tolerance=12):string|undefined{
 const ordered=[...scene].sort((a,b)=>a.depth-b.depth).reverse();
 return ordered.find(n=>{const b=selectionBounds(p,[n],[n.id]);return b&&point.x>=b.x-tolerance&&point.x<=b.x+b.w+tolerance&&point.y>=b.y-tolerance&&point.y<=b.y+b.h+tolerance})?.id;
}
