import {bounds,type Point,type Project} from './engine.ts';
import {mapPoint,center,referenceBounds,type Box} from './transform.ts';
import {nodeAt} from './loops.ts';
import type {Pin} from './rig.ts';
export type Matrix=[number,number,number,number,number,number];
const identity:Matrix=[1,0,0,1,0,0];
export function applyMatrix(m:Matrix,p:Point):Point{return {x:m[0]*p.x+m[2]*p.y+m[4],y:m[1]*p.x+m[3]*p.y+m[5]}}
export function multiply(a:Matrix,b:Matrix):Matrix{
 const p=applyMatrix(a,{x:b[4],y:b[5]});return [a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],p.x,p.y]
}
export function invertMatrix(m:Matrix):Matrix|null{
 const [a,b,c,d,e,f]=m,det=a*d-b*c;if(!Number.isFinite(det)||Math.abs(det)<1e-14)return null;
 return [d/det,-b/det,-c/det,a/det,(c*f-d*e)/det,(b*e-a*f)/det]
}
// Rest-pose path matrix (the editor always records at time zero). Includes all nested transforms and crop centering.
export function rigMatrix(p:Project,path:string[]):Matrix|null{
 if(!path.length)return null;
 let m=identity;
 for(let i=1;i<=path.length;i++){
  const n=nodeAt(p,path.slice(0,i));if(!n)return null;
  const o=mapPoint(n,{x:0,y:0}),x=mapPoint(n,{x:1,y:0}),y=mapPoint(n,{x:0,y:1});
  m=multiply(m,[x.x-o.x,x.y-o.y,y.x-o.x,y.y-o.y,o.x,o.y]);
  if(i<path.length){const s=p.symbols.find(s=>s.id===n.ref);if(s?.crop){const c=center(bounds(s.crop));m=multiply(m,[1,0,0,1,-c.x,-c.y])}}
 }
 return m;
}
export function sceneBox(p:Project,path:string[]):Box|null{
 const node=nodeAt(p,path),m=rigMatrix(p,path),b=node?referenceBounds(p,node.ref):null;if(!m||!b)return null;
 const a=[{x:b.x,y:b.y},{x:b.x+b.w,y:b.y},{x:b.x,y:b.y+b.h},{x:b.x+b.w,y:b.y+b.h}].map(q=>applyMatrix(m,q));
 const x=Math.min(...a.map(q=>q.x)),y=Math.min(...a.map(q=>q.y));return {x,y,w:Math.max(...a.map(q=>q.x))-x,h:Math.max(...a.map(q=>q.y))-y}
}
export function focusBox(b:Box):Box{
 const w=Math.max(150,b.w*1.65,b.h*1.65*800/520),h=w*520/800;
 return {x:b.x+b.w/2-w/2,y:b.y+b.h/2-h/2,w,h}
}
export function insideBox(p:Point,b:Box,tolerance=0){return p.x>=b.x-tolerance&&p.x<=b.x+b.w+tolerance&&p.y>=b.y-tolerance&&p.y<=b.y+b.h+tolerance}
export type JointGesture={bone:Point;angle:number;last:number};
export function jointGesture(pin:Pin,pins:Pin[]):JointGesture|undefined{
 if(pin.kind!=='joint')return;const parent=pins.find(q=>q.id===pin.parentId);if(!parent)return;
 const bone={x:pin.x-parent.x,y:pin.y-parent.y};return {bone,angle:0,last:Math.atan2(bone.y,bone.x)}
}
// Convert finger displacement to a tangent-encoded rotation, preserving old loop data and unwrapping across ±π.
export function jointDelta(g:JointGesture,offset:Point):Point{
 const x=g.bone.x+offset.x,y=g.bone.y+offset.y;
 if(Math.hypot(x,y)>Math.max(.00001,Math.hypot(g.bone.x,g.bone.y)*.025)){
  const a=Math.atan2(y,x);g.angle+=Math.atan2(Math.sin(a-g.last),Math.cos(a-g.last));g.last=a;
 }
 return {x:-g.bone.y*g.angle,y:g.bone.x*g.angle}
}
export function uniformShift(pins:Point[],poses:Point[]):Point|null{
 if(!pins.length||pins.length!==poses.length)return null;
 const x=poses[0].x-pins[0].x,y=poses[0].y-pins[0].y;
 return poses.every((q,i)=>Math.hypot(q.x-pins[i].x-x,q.y-pins[i].y-y)<1e-6)?{x,y}:null
}
