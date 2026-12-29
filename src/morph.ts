import {lookup,type Item,type Morph,type Point,type Project} from './model.ts';
import {SHADOS} from './shados.ts';
function area(p:Point[]){return p.reduce((a,v,i)=>a+v.x*p[(i+1)%p.length].y-v.y*p[(i+1)%p.length].x,0)}
export function alignContours(a:Point[],b:Point[]):Morph{
 if(a.length!==b.length||a.length<3)throw Error('Contours incompatibles.');
 const to=area(a)*area(b)<0?[...b].reverse():b;
 let best=0,cost=Infinity;for(let shift=0;shift<to.length;shift++){let c=0;for(let i=0;i<a.length;i++){const p=a[i],q=to[(i+shift)%to.length];c+=(p.x-q.x)**2+(p.y-q.y)**2}if(c<cost){best=shift;cost=c}}
 return {from:a.map(p=>({...p})),to:a.map((_,i)=>({...to[(i+best)%to.length]}))};
}
export function prepareMorph(p:Project,a:Item,b:Item):Morph|null{
 const sample=(n:Item):Point[]|null=>{
  const c=lookup(p,SHADOS,n.ref);if(c?.kind!=='shado'||c.paths.length!==1||c.paths[0].stroke||c.marks?.length||n.holes.length||n.inlays?.length)return null;
  const d=c.paths[0].d;if((d.match(/[Mm]/g)||[]).length!==1||!/[zZ]\s*$/.test(d))return null;
  const el=document.createElementNS('http://www.w3.org/2000/svg','path');el.setAttribute('d',d);
  try{const length=el.getTotalLength();if(!Number.isFinite(length)||length<=0)return null;return Array.from({length:128},(_,i)=>{const pt=el.getPointAtLength(length*i/128);return {x:pt.x-128,y:pt.y-128}})}catch{return null}
 };
 const x=sample(a),y=sample(b);return x&&y?alignContours(x,y):null;
}
