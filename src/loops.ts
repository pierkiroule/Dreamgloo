import {presetPose,rotateVector,validMotionAsset,type MotionAsset,type MotionPose} from './motions.ts';
import type {Instance,Point,Project} from './engine.ts';

export type LoopBase={id:string;duration:number;enabled:boolean};
export type GestureLoop=LoopBase&{kind:'gesture';samples:{t:number;x:number;y:number}[]};
export type OscillatorKind='sway'|'breathe'|'vibrate'|'turn';
export type OscillatorLoop=LoopBase&{kind:'oscillator';preset:OscillatorKind;x:number;y:number;angle:number;zoom:number};
export type PinLoop=LoopBase&{kind:'pin';pinId:string;samples:GestureLoop['samples']};
export type MotionLoop=LoopBase&{kind:'motion';motion:MotionAsset;amplitude:number;orientation:number};
export type VisualLoop=GestureLoop|OscillatorLoop|PinLoop|MotionLoop;
export const makeMotionLoop=(id:string,motion:MotionAsset,duration=4):MotionLoop=>({id,kind:'motion',motion,enabled:true,duration,amplitude:1,orientation:0});
export const masterDuration=(p:Project)=>p.loopDuration??12;
export const cycleCount=(master:number,duration:number)=>Math.max(1,Math.min(60,Math.round(master/duration)));
export const cycleDuration=(master:number,duration:number)=>master/cycleCount(master,duration);
export const phaseAt=(time:number,master:number,duration:number)=>{
 const n=cycleCount(master,duration),u=((time/master)%1+1)%1*n;
 return u-Math.floor(u);
};
export const durationOptions=(master:number)=>Array.from({length:Math.min(60,Math.floor(master*2))},(_,i)=>master/(i+1));
export const oscillator=(id:string,duration:number,preset:OscillatorKind):OscillatorLoop=>({
 id,duration,enabled:true,kind:'oscillator',preset,x:preset==='vibrate'?5:0,y:0,angle:preset==='sway'?15:preset==='turn'?360:0,zoom:preset==='breathe'?.12:0
});
export function validLoop(l:VisualLoop):boolean{
 const finite=(v:unknown)=>typeof v==='number'&&Number.isFinite(v);
 if(!l||typeof l.id!=='string'||!l.id||typeof l.enabled!=='boolean'||!finite(l.duration)||l.duration<.01||l.duration>60)return false;
 if(l.kind==='motion')return validMotionAsset(l.motion)&&finite(l.amplitude)&&l.amplitude>=0&&l.amplitude<=3&&finite(l.orientation)&&Math.abs(l.orientation)<=360;
 if(l.kind==='oscillator')return ['sway','breathe','vibrate','turn'].includes(l.preset)&&[l.x,l.y,l.angle,l.zoom].every(finite)&&Math.abs(l.zoom)<=5;
 return (l.kind==='gesture'||(l.kind==='pin'&&typeof l.pinId==='string'&&!!l.pinId))&&Array.isArray(l.samples)&&l.samples.length>=2&&l.samples.length<=1200&&l.samples[0]?.t===0&&l.samples[0]?.x===0&&l.samples[0]?.y===0&&l.samples.at(-1)?.t===1&&l.samples.every((s,i)=>s&&[s.t,s.x,s.y].every(finite)&&s.t>=0&&s.t<=1&&(!i||s.t>l.samples[i-1].t));
}
export function normalizeGesture(samples:{t:number;x:number;y:number}[]):GestureLoop['samples']{
 const clean=samples.filter((s,i)=>Number.isFinite(s.t)&&Number.isFinite(s.x)&&Number.isFinite(s.y)&&(!i||s.t>samples[i-1].t));
 if(clean.length<2)return [{t:0,x:0,y:0},{t:1,x:0,y:0}];
 const first=clean[0],last=clean.at(-1)!,span=last.t-first.t;
 const stride=Math.max(1,Math.ceil(clean.length/600));
 return clean.filter((_,i)=>i===0||i===clean.length-1||i%stride===0).map(s=>({t:(s.t-first.t)/span,x:s.x-first.x,y:s.y-first.y}));
}
// Cubic Hermite with one-sided zero velocities at the two endpoints.
function gesturePoint(samples:GestureLoop['samples'],u:number):Point{
 let i=0;while(i<samples.length-2&&samples[i+1].t<u)i++;
 const a=samples[i],b=samples[i+1],h=b.t-a.t,v=Math.max(0,Math.min(1,(u-a.t)/h));
 const tangent=(k:number,key:'x'|'y')=>{
  if(k===0||k===samples.length-1)return 0;
  const h0=samples[k].t-samples[k-1].t,h1=samples[k+1].t-samples[k].t,d0=(samples[k][key]-samples[k-1][key])/h0,d1=(samples[k+1][key]-samples[k][key])/h1;
  if(d0*d1<=0)return 0;const w1=2*h1+h0,w2=h1+2*h0;return (w1+w2)/(w1/d0+w2/d1);
 };
 const calc=(key:'x'|'y')=>(2*v**3-3*v**2+1)*a[key]+(v**3-2*v**2+v)*h*tangent(i,key)+(-2*v**3+3*v**2)*b[key]+(v**3-v**2)*h*tangent(i+1,key);
 return {x:calc('x'),y:calc('y')};
}
export function gestureOffset(l:GestureLoop|PinLoop,time:number,master:number):Point{const phase=phaseAt(time,master,l.duration);return gesturePoint(l.samples,phase<=.5?phase*2:(1-phase)*2)}
export function motionPose(motion:MotionAsset,phase:number):MotionPose{
 if(motion.kind==='preset')return presetPose(motion.preset,phase);
 const d=gesturePoint(motion.samples,phase<=.5?phase*2:(1-phase)*2);return {...d,angle:0,zoom:0};
}
export function animatedInstance(n:Instance,time:number,master:number,tempo=1):Instance{
 if(!n.loops?.length||tempo<=0)return n;
 let x=0,y=0,angle=0,zoom=0;
 const fx=n.flipX?-1:1,fy=n.flipY?-1:1;
 const vector=(p:Point,scale:number,rotation:number)=>rotateVector({x:p.x*scale*fx,y:p.y*scale*fy},rotation);
 for(const l of n.loops){if(!l.enabled||l.kind==='pin')continue;const phase=phaseAt(time,master,l.duration/tempo);
  if(l.kind==='gesture'){const d=gesturePoint(l.samples,phase<=.5?phase*2:(1-phase)*2);x+=d.x;y+=d.y}
  else if(l.kind==='motion'){
   const d=motionPose(l.motion,phase),v=vector(rotateVector({x:d.x*l.amplitude,y:d.y*l.amplitude},l.orientation),n.scale,n.rotation);
   x+=v.x;y+=v.y;angle+=d.angle*l.amplitude*fx*fy;zoom+=d.zoom*l.amplitude;
  }else {const wave=Math.sin(2*Math.PI*phase);x+=l.x*wave;y+=l.y*wave;angle+=l.angle*(l.preset==='turn'?phase:wave);zoom+=l.zoom*wave}
 }
 const rotation=n.rotation+angle,scale=n.scale*Math.exp(Math.max(-5,Math.min(5,zoom)));
 const pivot=n.pivot??{x:0,y:0},before=vector(pivot,n.scale,n.rotation),after=vector(pivot,scale,rotation);
 return {...n,x:n.x+x+before.x-after.x,y:n.y+y+before.y-after.y,rotation,scale};
}
export function rebaseLoops(loops:VisualLoop[]|undefined,map:(p:Point)=>Point,handedness:number):VisualLoop[]|undefined{
 return loops?.map(l=>l.kind==='pin'||l.kind==='motion'?l:l.kind==='gesture'?{...l,samples:l.samples.map(s=>({...s,...map(s)}))}:{...l,...map(l),angle:l.angle*handedness});
}
export function childrenAt(p:Project,path:string[]):Instance[]{
 let children=p.scene;
 for(const id of path){const node=children.find(n=>n.id===id);if(!node)return [];const def=p.symbols.find(s=>s.id===node.ref);children=def?.atomic?[]:def?.children??[];}
 return children;
}
export function nodeAt(p:Project,path:string[]){
 if(!path.length)return undefined;
 return childrenAt(p,path.slice(0,-1)).find(n=>n.id===path.at(-1));
}
export function updateNode(p:Project,path:string[],patch:Partial<Instance>):Project{
 const node=nodeAt(p,path);if(!node)return p;
 const update=(nodes:Instance[])=>nodes.map(n=>n.id===node.id?{...n,...patch}:n);
 if(path.length===1)return {...p,scene:update(p.scene)};
 const parent=nodeAt(p,path.slice(0,-1));if(!parent)return p;
 return {...p,symbols:p.symbols.map(s=>s.id===parent.ref?{...s,children:update(s.children)}:s)};
}

export function updateNodeLoops(p:Project,path:string[],loops:VisualLoop[]):Project{
 const node=nodeAt(p,path);if(!node||loops.length>100||!loops.every(validLoop)||new Set(loops.map(l=>l.id)).size!==loops.length||!loops.every(l=>l.kind!=='pin'||node.rig?.pins.some(q=>q.id===l.pinId&&q.kind!=='anchor')))return p;
 return updateNode(p,path,{loops});
}
