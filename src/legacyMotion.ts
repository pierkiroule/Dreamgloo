import type {Instance,Project} from './engine.ts';
import {validMotionAsset,type MotionAsset} from './motions.ts';
// An isolated mobile pin translated every vertex uniformly. Its exact trajectory is reusable as a rigid clip.
// Multi-point deformation has no rigid equivalent; retain its data unmodified, but do not render it.
function migrate(n:Instance):Instance{
 const pins=n.rig?.pins;if(pins?.length!==1||pins[0].kind!=='mobile'||!n.loops?.some(l=>l.kind==='pin'))return n;
 if(n.loops.some(l=>l.kind==='oscillator'&&(l.angle!==0||l.zoom!==0)||l.kind==='motion'&&l.motion.kind==='preset'&&['sway','spin','breathe'].includes(l.motion.preset)))return n;
 let changed=false;
 const loops=n.loops.map(l=>{
  if(l.kind!=='pin')return l;
  const samples=l.samples;
  const motion:MotionAsset={id:'recovered-'+l.id,name:'Geste récupéré',kind:'path',samples};
  if(!validMotionAsset(motion))return l;
  changed=true;return {id:l.id,kind:'motion' as const,motion,duration:l.duration,enabled:l.enabled,amplitude:1,orientation:0};
 });
 return changed?{...n,loops}:n;
}
export function recoverLegacyMotion(p:Project):Project{
 let changed=false;
 const map=(nodes:Instance[])=>{const out=nodes.map(migrate);if(out.some((n,i)=>n!==nodes[i])){changed=true;return out}return nodes};
 const scene=map(p.scene),symbols=p.symbols.map(s=>{const children=map(s.children);return children===s.children?s:{...s,children}}),history=p.history.map(h=>{const before=map(h.before),after=map(h.after);return before===h.before&&after===h.after?h:{...h,before,after}});
 return changed?{...p,scene,symbols,history}:p;
}
