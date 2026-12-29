import {lookup,motionLayers,type Project,type Item,type Motion,type Story,type Swarm,type Shado,type Point} from './model.ts';
export function divisors(master:number){return Array.from({length:master},(_,i)=>i+1).filter(n=>master%n===0).map(n=>master/n)}
export function snapCycle(requested:number,master?:number,min=.5):number{
 if(!master)return requested;
 const options=divisors(master).filter(n=>n>=min);return options.reduce((best,n)=>Math.abs(n-requested)<Math.abs(best-requested)?n:best,options[0]??master);
}
export function cyclicClock(t:number,nominal:number,master?:number,min=.5):number{
 if(!master||nominal<=0)return t;
 return t*nominal/snapCycle(nominal,master,min);
}
export function syncedMotion(m:Motion,master?:number):Motion{
 if(!master||m.mode==='once'||m.mode==='repeat')return m;
 const factor=m.mode==='pingpong'?2:1;
 return {...m,duration:snapCycle(m.duration*factor,master,factor*.5)/factor};
}
export function storyClock(s:Story,t:number,master?:number){
 if(s.metamorph){const mode=s.mode??'pingpong';if(mode==='once'||mode==='repeat')return t;return cyclicClock(t,s.steps[0].duration*(mode==='pingpong'?2:1),master)}
 return s.loop?cyclicClock(t,s.steps.reduce((a,b)=>a+b.duration,0),master):t;
}
const fract=(x:number)=>x-Math.floor(x);
const rand=(i:number,j:number)=>fract(Math.sin((i+1)*127.1+j*311.7)*43758.5453);
export function swarmPose(s:Swarm,i:number,t:number,master?:number,staticMode=false):{x:number;y:number;scale:number;rotation:number;time:number}{
 const duration=snapCycle(s.duration,master),clock=staticMode?0:t+i*s.stagger,phase=fract(clock/duration+rand(i,1)),a=phase*2*Math.PI,b=rand(i,2)*Math.PI*2;
 let x=(rand(i,3)-.5)*s.spread,y=(rand(i,4)-.5)*s.spread*.65,scale=s.size*(.65+rand(i,5)*.7),rotation=0;
 if(s.path==='orbit'){const radius=s.spread*(.2+.28*rand(i,3));x=Math.cos(a)*radius;y=Math.sin(a)*radius*.65;rotation=10*Math.sin(a)}
 if(s.path==='float'){x+=Math.sin(a)*s.spread*.13;y+=Math.cos(a+b)*s.spread*.16;rotation=15*Math.sin(a+b)}
 if(s.path==='wave'){y+=Math.sin(a+i*.6)*s.spread*.16;x=(i/Math.max(1,s.count-1)-.5)*s.spread;rotation=16*Math.cos(a+i*.6)}
 if(s.path==='fall'){y=(phase-.5)*s.spread;x+=Math.sin(a)*s.spread*.07;scale*=Math.min(1,phase*8,(1-phase)*8);rotation=25*Math.sin(a+b)}
 return {x,y,scale,rotation,time:staticMode?0:clock};
}
// A root clock may synchronize cyclic children even when the story has a deliberate ending.
export function linearReason(p:Project,builtins:readonly Shado[]):string|null{
 if(p.camera.length>1&&!p.cameraLoop&&!p.cameraReverse)return 'La caméra a une fin.';
 const seen=new Set<string>();
 const walk=(n:Item):string|null=>{
  if(n.keyframes?.enabled&&n.keyframes.mode==='once')return 'Une suite de poses a une fin.';
  for(const l of motionLayers(n))if(l.enabled){if(l.motion.mode==='once'||l.motion.mode==='repeat')return 'Un mouvement a une fin.';if(l.motion.kind==='gesture'||l.motion.kind==='pose'&&l.motion.mode==='loop')return 'Un geste libre ou un changement de posture doit être vérifié.';}
  for(const h of [...n.holes,...(n.inlays??[]),...(n.clips??[])]){const r=walk(h);if(r)return r}
  const c=lookup(p,builtins,n.ref);if(!c||seen.has(c.id))return null;seen.add(c.id);
  if(c.kind==='story'){if(c.metamorph?(c.mode??'pingpong')!=='pingpong':!c.loop)return 'Une histoire a une fin ou un raccord à vérifier.';for(const s of c.steps){const r=walk(s.item);if(r)return r}}
  if(c.kind==='group')for(const h of c.items){const r=walk(h);if(r)return r}
  return null;
 };
 for(const n of p.items){const r=walk(n);if(r)return r}return null;
}
