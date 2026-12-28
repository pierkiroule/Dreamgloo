import type {Instance,Point,Project} from './engine.ts';
import {gestureOffset,nodeAt,updateNode} from './loops.ts';
import type {Box} from './transform.ts';

export type PinKind='mobile'|'anchor'|'joint';
export type Pin=Point&{id:string;kind:PinKind;parentId?:string};
export type Rig={pins:Pin[]};
export type Triangle=[number,number,number];
export type Mesh={vertices:Point[];triangles:Triangle[];weights:number[][]};
export const MAX_PINS=24;
const dist2=(a:Point,b:Point)=>(a.x-b.x)**2+(a.y-b.y)**2;
export function validRig(n:Instance):boolean{
 const pins=n.rig?.pins;
 if(n.rig!==undefined&&(!Array.isArray(pins)||pins.length>MAX_PINS||!pins.every((p,i)=>p&&typeof p.id==='string'&&p.id.length>0&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&['mobile','anchor','joint'].includes(p.kind)&&!pins.slice(0,i).some(q=>q.id===p.id||dist2(q,p)<1e-8)&&(p.kind==='joint'?pins.slice(0,i).some(q=>q.id===p.parentId):p.parentId===undefined))))return false;
 return (n.loops??[]).every(l=>l.kind!=='pin'||!!pins?.some(p=>p.id===l.pinId&&p.kind!=='anchor'));
}
export function updateRig(p:Project,path:string[],rig:Rig):Project{
 const n=nodeAt(p,path);if(!n)return p;
 const loops=(n.loops??[]).filter(l=>l.kind!=='pin'||rig.pins.some(q=>q.id===l.pinId&&q.kind!=='anchor'));
 const patch={...n,rig,loops};return validRig(patch)?updateNode(p,path,patch):p;
}
export function removePin(pins:Pin[],id:string):Pin[]{
 return pins.filter(q=>q.id!==id).map(q=>q.parentId===id?{id:q.id,x:q.x,y:q.y,kind:'mobile'}:q);
}
export function nearestPin(pins:Pin[],at:Point):Pin|undefined{
 return pins.reduce<Pin|undefined>((best,q)=>!best||dist2(q,at)<dist2(best,at)?q:best,undefined);
}
// Pin positions are always in the original object's local coordinates.
export function pinPositions(n:Instance,time:number,master:number,draft?:{pinId:string;x:number;y:number}):Point[]{
 const pins=n.rig?.pins??[],result:Point[]=[];
 for(const p of pins){
  let x=p.x,y=p.y;
  if(p.kind!=='anchor'){
   if(draft?.pinId===p.id){x+=draft.x;y+=draft.y}
   else for(const l of n.loops??[]){if(l.kind==='pin'&&l.pinId===p.id&&l.enabled){const d=gestureOffset(l,time,master);x+=d.x;y+=d.y}}
   if(p.kind==='joint'){
    const i=pins.findIndex(q=>q.id===p.parentId),base=pins[i],parent=result[i];
    if(base&&parent){const dx=p.x-base.x,dy=p.y-base.y,len=Math.hypot(dx,dy);
     // Tangential drag rotates the bone continuously, without a singularity at its pivot.
     const angle=(-(x-p.x)*dy+(y-p.y)*dx)/(len*len),c=Math.cos(angle),s=Math.sin(angle);
     x=parent.x+dx*c-dy*s;y=parent.y+dx*s+dy*c}
   }
  }
  result.push({x,y});
 }
 return result;
}
const cross=(a:Point,b:Point,c:Point)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
function circumcircle(a:Point,b:Point,c:Point,p:Point){
 const ax=a.x-p.x,ay=a.y-p.y,bx=b.x-p.x,by=b.y-p.y,cx=c.x-p.x,cy=c.y-p.y;
 const det=(ax*ax+ay*ay)*(bx*cy-cx*by)-(bx*bx+by*by)*(ax*cy-cx*ay)+(cx*cx+cy*cy)*(ax*by-bx*ay);
 return cross(a,b,c)>0?det>1e-8:det< -1e-8;
}
// Bowyer-Watson triangulation on normalized coordinates for stable tolerances.
export function triangulate(points:Point[]):Triangle[]{
 if(points.length<3)return [];
 const xs=points.map(p=>p.x),ys=points.map(p=>p.y),ox=Math.min(...xs),oy=Math.min(...ys),span=Math.max(1,Math.max(...xs)-ox,Math.max(...ys)-oy);
 const p=[...points.map(q=>({x:(q.x-ox)/span,y:(q.y-oy)/span})),{x:-16,y:-8},{x:17,y:-8},{x:.5,y:18}];
 const count=points.length;let triangles:Triangle[]=[[count,count+1,count+2]];
 for(let i=0;i<count;i++){
  const bad=triangles.filter(([a,b,c])=>circumcircle(p[a],p[b],p[c],p[i]));
  const edges=new Map<string,{a:number;b:number;count:number}>();
  for(const [a,b,c] of bad)for(const [u,v] of [[a,b],[b,c],[c,a]]){const key=[Math.min(u,v),Math.max(u,v)].join(':');const prev=edges.get(key);edges.set(key,{a:u,b:v,count:(prev?.count??0)+1})}
  triangles=triangles.filter(t=>!bad.includes(t));
  for(const e of edges.values())if(e.count===1&&Math.abs(cross(p[e.a],p[e.b],p[i]))>1e-12)triangles.push([e.a,e.b,i]);
 }
 return triangles.filter(t=>t.every(i=>i<count));
}
export function buildMesh(box:Box,pins:Pin[],cover:Box=box):Mesh{
 const pad=Math.max(1,Math.max(box.w,box.h)*.025);
 const x=Math.min(box.x,...pins.map(p=>p.x))-pad,y=Math.min(box.y,...pins.map(p=>p.y))-pad;
 const right=Math.max(box.x+box.w,...pins.map(p=>p.x))+pad,bottom=Math.max(box.y+box.h,...pins.map(p=>p.y))+pad;
 const mx=(x+right)/2,my=(y+bottom)/2;
 const vertices:Point[]=[...pins.map(({x,y})=>({x,y})),{x,y},{x:mx,y},{x:right,y},{x:right,y:my},{x:right,y:bottom},{x:mx,y:bottom},{x,y:bottom},{x,y:my}];
 const cx=Math.min(x,cover.x-pad),cy=Math.min(y,cover.y-pad),cr=Math.max(right,cover.x+cover.w+pad),cb=Math.max(bottom,cover.y+cover.h+pad);
 if(cx<x||cy<y||cr>right||cb>bottom){const extra=[{x:cx,y:cy},{x:cr,y:cy},{x:cr,y:cb},{x:cx,y:cb}];for(const q of extra)if(!vertices.some(v=>dist2(v,q)<1e-8))vertices.push(q)}
 const weights=vertices.map((q,i)=>{
  if(i<pins.length)return pins.map((_,j)=>i===j?1:0);
  const w=pins.map(p=>1/Math.max(1e-8,dist2(q,p)));const sum=w.reduce((a,b)=>a+b,0);return w.map(v=>v/sum);
 });
 return {vertices,triangles:triangulate(vertices),weights};
}
export function deformMesh(mesh:Mesh,pins:Pin[],poses:Point[]):Point[]{
 return mesh.vertices.map((q,i)=>mesh.weights[i].reduce((r,w,j)=>({x:r.x+w*(poses[j].x-pins[j].x),y:r.y+w*(poses[j].y-pins[j].y)}),{...q}));
}
// SVG matrix [a b c d e f], exact mapping of each source triangle to the target.
export function affineTriangle(src:[Point,Point,Point],dst:[Point,Point,Point]):number[]|null{
 const [p,q,r]=src,[u,v,w]=dst,dx=q.x-p.x,dy=q.y-p.y,ex=r.x-p.x,ey=r.y-p.y,det=dx*ey-dy*ex;
 if(Math.abs(det)<1e-10)return null;
 const a=((v.x-u.x)*ey-(w.x-u.x)*dy)/det,c=((w.x-u.x)*dx-(v.x-u.x)*ex)/det;
 const b=((v.y-u.y)*ey-(w.y-u.y)*dy)/det,d=((w.y-u.y)*dx-(v.y-u.y)*ex)/det;
 const m=[a,b,c,d,u.x-a*p.x-c*p.y,u.y-b*p.x-d*p.y];return m.every(Number.isFinite)?m:null;
}
