import {type Instance,type Point,type Project} from './engine.ts';
import {referenceBounds,type Box} from './transform.ts';
const cache=new WeakMap<Project,Map<string,Box|null>>();
const size=(b:Box)=>Math.max(Math.hypot(b.x,b.y),Math.hypot(b.x+b.w,b.y),Math.hypot(b.x,b.y+b.h),Math.hypot(b.x+b.w,b.y+b.h));
const sampleRadius=(samples:Point[])=>2*Math.max(0,...samples.map(s=>Math.hypot(s.x,s.y)));
function envelope(n:Instance,b:Box):Box{
 let move=0,zoom=0,pinMove=0;
 const pinRadius=new Map<string,number>();
 for(const l of n.loops??[])if(l.enabled){
  if(l.kind==='gesture')move+=sampleRadius(l.samples);
  if(l.kind==='oscillator'){move+=Math.hypot(l.x,l.y);zoom+=Math.abs(l.zoom)}
  if(l.kind==='motion'){move+=(l.motion.kind==='path'?sampleRadius(l.motion.samples):100)*l.amplitude*n.scale;zoom+=.22*l.amplitude}
 }
 for(const q of n.rig?.pins??[]){
  let r=q.kind==='anchor'?0:(n.loops??[]).reduce((a,l)=>a+(l.kind==='pin'&&l.pinId===q.id&&l.enabled?sampleRadius(l.samples):0),0);
  if(q.kind==='joint'){const parent=n.rig?.pins.find(v=>v.id===q.parentId);if(parent)r+=(pinRadius.get(parent.id)??0)+2*Math.hypot(q.x-parent.x,q.y-parent.y)}
  pinRadius.set(q.id,r);pinMove=Math.max(pinMove,r);
 }
 const pivot=Math.hypot(n.pivot?.x??0,n.pivot?.y??0);
 const radius=(size(b)+pinMove+pivot)*n.scale*Math.exp(Math.min(5,zoom))+move+pivot*n.scale;
 return {x:n.x-radius,y:n.y-radius,w:2*radius,h:2*radius};
}
// Stable conservative bounds for moving descendants. Mesh topology never changes with time.
export function motionBounds(p:Project,ref:string,depth=0):Box|null{
 if(depth>32)return null;
 let map=cache.get(p);if(!map){map=new Map();cache.set(p,map)}
 if(map.has(ref))return map.get(ref)!;
 const def=p.symbols.find(s=>s.id===ref);
 const rest=referenceBounds(p,ref);
 if(!def||def.crop||!rest){map.set(ref,rest);return rest}
 let left=rest.x,top=rest.y,right=rest.x+rest.w,bottom=rest.y+rest.h;
 for(const n of def.children){const b=motionBounds(p,n.ref,depth+1);if(!b)continue;const a=envelope(n,b);left=Math.min(left,a.x);top=Math.min(top,a.y);right=Math.max(right,a.x+a.w);bottom=Math.max(bottom,a.y+a.h)}
 const b={x:left,y:top,w:right-left,h:bottom-top};map.set(ref,b);return b;
}
