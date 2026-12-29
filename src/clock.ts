import {mapPoint,applyPose,motionLayers,type KeyTrack,type Item,type Motion,type Story,type CameraKey,type Box,type Point} from './model.ts';
export function phase(m:Motion,t:number):number{
 const q=Math.max(0,t)/m.duration;
 if(m.mode==='once')return Math.min(1,q);
 if(m.mode==='repeat'&&q>=m.repeats)return 1;
 if(m.mode==='pingpong'){const u=q%2;return u<=1?u:2-u}
 return q%1;
}
const smooth=(t:number)=>t*t*(3-2*t);
function singlePose(n:Item,t:number):Item{
 const m=n.motion;if(!m)return n;const pos=phase(m,t),w=Math.sin(pos*2*Math.PI),a=smooth(pos);
 let dx=0,dy=0,rotation=0,scale=1;
 if(m.kind==='float')dy=-20*w;
 if(m.kind==='sway')rotation=15*w;
 if(m.kind==='pulse')scale=1+.09*w;
 if(m.kind==='turn')rotation=360*pos;
 if(m.kind==='drift')dx=55*(m.mode==='once'||m.mode==='repeat'?a:Math.sin(pos*2*Math.PI));
 if(m.kind==='pose'&&m.target){const next={...n,rotation:n.rotation+m.target.rotation*a,scale:n.scale*(1+(m.target.scale-1)*a)};const start=mapPoint(n,n.pivot),end=mapPoint({...n,x:n.x+m.target.x,y:n.y+m.target.y,rotation:n.rotation+m.target.rotation,scale:n.scale*m.target.scale},n.pivot),at=mapPoint(next,n.pivot);return {...next,x:next.x+start.x+(end.x-start.x)*a-at.x,y:next.y+start.y+(end.y-start.y)*a-at.y}}
 if(m.kind==='gesture'&&m.trace?.length){const f=pos*(m.trace.length-1),i=Math.floor(f),p=m.trace[i],q=m.trace[Math.min(i+1,m.trace.length-1)];dx=p.x+(q.x-p.x)*(f-i);dy=p.y+(q.y-p.y)*(f-i)}
 const origin=mapPoint(n,n.pivot),next={...n,rotation:n.rotation+rotation,scale:n.scale*scale};
 const moved=mapPoint(next,n.pivot);return {...next,x:n.x+dx+origin.x-moved.x,y:n.y+dy+origin.y-moved.y};
}
// Keyframes describe relative transforms; all selected effects compose afterwards.
import {snapCycle,syncedMotion} from './smart.ts';
export function keyPose(n:Item,k:KeyTrack,t:number,master?:number):Item{
 if(!k.enabled||k.frames.length<2)return n;
 const duration=k.mode==='once'?k.duration:snapCycle(k.duration,master);
 let u=Math.max(0,t)/duration;
 if(k.mode==='once')u=Math.min(1,u);
 else if(k.mode==='pingpong'){u=(u%1)*2;if(u>1)u=2-u}
 else u=u%1;
 const frames=k.mode==='loop'?[...k.frames,k.frames[0]]:k.frames, f=u*(frames.length-1),i=Math.min(frames.length-2,Math.floor(f)),a=applyPose(n,frames[i]),b=applyPose(n,frames[i+1]),v=smooth(f-i),lerp=(x:number,y:number)=>x+(y-x)*v;
 if(v===0)return a;if(v===1)return b;
 const start=mapPoint(a,n.pivot),end=mapPoint(b,n.pivot),next={...n,rotation:lerp(a.rotation,b.rotation),scale:Math.exp(lerp(Math.log(a.scale),Math.log(b.scale)))},at=mapPoint(next,n.pivot);
 return {...next,x:next.x+lerp(start.x,end.x)-at.x,y:next.y+lerp(start.y,end.y)-at.y};
}
export function pose(n:Item,t:number,master?:number,natural?:Motion):Item{
 let result=n.keyframes?keyPose(n,n.keyframes,t,master):n;
 for(const layer of motionLayers(n,natural))if(layer.enabled){
 const changed=singlePose({...result,motion:syncedMotion(layer.motion,master)},t);
 result={...changed,motion:n.motion};
 }
 return result;
}
export const storyDuration=(s:Story)=>s.steps.reduce((a,b)=>a+b.duration,0);
export function storyAt(s:Story,t:number){
 if(s.metamorph&&s.steps.length===2){
  const [a,b]=s.steps,d=a.duration,q=Math.max(0,t)/d,mode=s.mode??'pingpong';
  let u=mode==='once'?Math.min(1,q):mode==='repeat'&&q>=2*(s.repeats??3)-1?1:q%2;
  if(mode==='loop')u=q%1;else if(u>1)u=2-u;
  const e=s.easing==='elastic'?Math.max(0,Math.min(1,smooth(u)+Math.sin(u*Math.PI*4)*Math.sin(u*Math.PI)*.17)):s.easing==='pulse'?Math.max(0,Math.min(1,smooth(u)+Math.sin(u*Math.PI*6)*Math.sin(u*Math.PI)*.15)):smooth(u);
  return {step:a,next:b,local:t,mix:a.transition==='cut'?(u>=.5?1:0):e,transition:a.transition};
 }
 const total=storyDuration(s),clock=s.loop?t%total:Math.max(0,t),steps=s.steps;
 let elapsed=0;
 for(let i=0;i<steps.length;i++){const step=steps[i],end=elapsed+step.duration;
  if(clock<end||i===steps.length-1){const next=steps[i+1]??(s.loop?steps[0]:undefined),local=next?Math.min(step.duration,Math.max(0,clock-elapsed)):Math.max(0,clock-elapsed);
   const span=Math.min(.85,step.duration*.3),mix=next&&step.transition!=='cut'?smooth(Math.max(0,(local-step.duration+span)/span)):0;
   return {step,next,local,mix,transition:step.transition};}
  elapsed=end;
 }
 return {step:steps[0],local:0,mix:0,transition:'cut' as const};
}
export function cameraAt(keys:CameraKey[],base:Box,time:number,loop:boolean,reverse=false):Box{
 if(!keys.length)return base;if(keys.length===1)return keys[0].view;
 const total=keys.slice(0,loop?keys.length:keys.length-1).reduce((s,k)=>s+k.duration,0);
 let t=loop?time%total:Math.min(time,total);
 if(reverse){const duration=keys.slice(0,-1).reduce((s,k)=>s+k.duration,0),q=time%(duration*2);return cameraAt(keys,base,q>duration?duration*2-q:q,false)}
 for(let i=0;i<keys.length-1+(loop?1:0);i++){const a=keys[i],b=keys[(i+1)%keys.length];if(t<=a.duration){if(t<=0)return {...a.view};if(t>=a.duration)return {...b.view};const u=smooth(t/a.duration),lerp=(x:number,y:number)=>x+(y-x)*u;
  const w=Math.exp(lerp(Math.log(a.view.w),Math.log(b.view.w))),h=w*520/800,cx=lerp(a.view.x+a.view.w/2,b.view.x+b.view.w/2),cy=lerp(a.view.y+a.view.h/2,b.view.y+b.view.h/2);return {x:cx-w/2,y:cy-h/2,w,h};}t-=a.duration}
 return keys.at(-1)!.view;
}
export const planeFactor=(plane:number)=>[.82,1,1.22][plane]??1;
export function projectPoint(p:Point,view:Box,plane:number):Point{const f=planeFactor(plane),x=view.x+view.w/2,y=view.y+view.h/2;return {x:x+(p.x-x)*f,y:y+(p.y-y)*f}}
export function unprojectPoint(p:Point,view:Box,plane:number):Point{const f=planeFactor(plane),x=view.x+view.w/2,y=view.y+view.h/2;return {x:x+(p.x-x)/f,y:y+(p.y-y)/f}}
