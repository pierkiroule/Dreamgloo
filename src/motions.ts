import type {Point} from './engine.ts';
export type MotionSample=Point&{t:number};
export type Preset='float'|'sway'|'orbit'|'breathe'|'spin'|'bounce';
export type MotionAsset={id:string;name:string}&({kind:'preset';preset:Preset}|{kind:'path';samples:MotionSample[]});
export type MotionPose=Point&{angle:number;zoom:number};
export const PRESETS:MotionAsset[]=[
 {id:'float',name:'Flotter',kind:'preset',preset:'float'},
 {id:'sway',name:'Balancer',kind:'preset',preset:'sway'},
 {id:'orbit',name:'Orbiter',kind:'preset',preset:'orbit'},
 {id:'breathe',name:'Respirer',kind:'preset',preset:'breathe'},
 {id:'spin',name:'Tourner',kind:'preset',preset:'spin'},
 {id:'bounce',name:'Rebondir',kind:'preset',preset:'bounce'}
];
export const MAX_MOTIONS=100;
export function validMotionAsset(m:MotionAsset):boolean{
 if(!m||typeof m.id!=='string'||!m.id||typeof m.name!=='string'||!m.name.trim()||m.name.length>80)return false;
 if(m.kind==='preset')return PRESETS.some(p=>p.kind==='preset'&&p.preset===m.preset);
 return m.kind==='path'&&Array.isArray(m.samples)&&m.samples.length>=2&&m.samples.length<=601&&m.samples[0]?.t===0&&m.samples[0]?.x===0&&m.samples[0]?.y===0&&m.samples.at(-1)?.t===1&&m.samples.every((q,i)=>q&&[q.t,q.x,q.y].every(Number.isFinite)&&q.t>=0&&q.t<=1&&Math.abs(q.x)<=1000&&Math.abs(q.y)<=1000&&(!i||q.t>m.samples[i-1].t));
}
export function validMotionLibrary(motions:MotionAsset[]|undefined):boolean{
 return motions===undefined||(Array.isArray(motions)&&motions.length<=MAX_MOTIONS&&motions.every(m=>validMotionAsset(m)&&m.kind==='path')&&new Set(motions.map(m=>m.id)).size===motions.length);
}
// All channels start at zero and return to it with a matching derivative.
export function presetPose(preset:Preset,phase:number):MotionPose{
 const s=Math.sin(2*Math.PI*phase),c=(1-Math.cos(2*Math.PI*phase))/2;
 switch(preset){
  case 'float':return {x:26*s,y:-20*c,angle:0,zoom:0};
  case 'sway':return {x:0,y:0,angle:30*s,zoom:0};
  case 'orbit':return {x:45*s,y:60*c,angle:0,zoom:0};
  case 'breathe':return {x:0,y:0,angle:0,zoom:.22*s};
  case 'spin':return {x:0,y:0,angle:360*c,zoom:0};
  case 'bounce':return {x:0,y:-55*c,angle:0,zoom:0};
 }
}
export function rotateVector(p:Point,degrees:number):Point{const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a);return {x:p.x*c-p.y*s,y:p.x*s+p.y*c}}
