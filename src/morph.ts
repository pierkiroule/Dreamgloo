import {lookup,mapPoint,type Item,type Morph,type Point,type Project} from './model.ts';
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
  const c=lookup(p,SHADOS,n.ref);if(c?.kind!=='shado'||c.paths.length!==1||c.paths[0].stroke||c.marks?.length||n.holes.length||n.inlays?.length||n.clips?.length||n.swarm||n.animated||n.motion||n.keyframes?.enabled||n.motions?.some(l=>l.enabled))return null;
  const d=c.paths[0].d;if((d.match(/[Mm]/g)||[]).length!==1||!/[zZ]\s*$/.test(d))return null;
  const el=document.createElementNS('http://www.w3.org/2000/svg','path');el.setAttribute('d',d);
  try{const length=el.getTotalLength();if(!Number.isFinite(length)||length<=0)return null;return Array.from({length:128},(_,i)=>{const pt=el.getPointAtLength(length*i/128);return {x:pt.x-128,y:pt.y-128}})}catch{return null}
 };
 const x=sample(a),y=sample(b);return x&&y?alignContours(x,y):null;
}

// Extract directed pixel-boundary rings, including holes and detached fragments.
export function maskContours(mask:Uint8Array,w:number,h:number):Point[][]{
 const edges=new Map<number,number[]>(),stride=w+1,at=(x:number,y:number)=>x>=0&&y>=0&&x<w&&y<h&&!!mask[y*w+x];
 const add=(a:number,b:number)=>{const list=edges.get(a)??[];list.push(b);edges.set(a,list)};
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(at(x,y)){
  const a=y*stride+x,b=a+1,c=b+stride,d=a+stride;
  if(!at(x,y-1))add(a,b);if(!at(x+1,y))add(b,c);if(!at(x,y+1))add(c,d);if(!at(x-1,y))add(d,a);
 }
 const rings:Point[][]=[];while(edges.size){const start=edges.keys().next().value!,ring:Point[]=[];let current=start;
  for(let guard=0;guard<w*h*4;guard++){let list=edges.get(current);if(!list?.length)break;ring.push({x:current%stride,y:Math.floor(current/stride)});const next=list.pop()!;if(!list.length)edges.delete(current);current=next;if(current===start)break}
  if(current===start&&ring.length>=4&&Math.abs(area(ring))>=4)rings.push(ring);
 }return rings.sort((a,b)=>Math.abs(area(b))-Math.abs(area(a))).slice(0,40);
}
function center(a:Point[]):Point{return {x:a.reduce((s,p)=>s+p.x,0)/a.length,y:a.reduce((s,p)=>s+p.y,0)/a.length}}
export function sampleRing(r:Point[],count=80):Point[]{
 const lens=[0];for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length];lens.push(lens[i]+Math.hypot(a.x-b.x,a.y-b.y))}
 const len=lens.at(-1)!;let j=0;return Array.from({length:count},(_,i)=>{const d=i*len/count;while(j<r.length-1&&lens[j+1]<d)j++;const a=r[j],b=r[(j+1)%r.length],u=(d-lens[j])/(lens[j+1]-lens[j]||1);return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u}});
}
export function pairRings(from:Point[][],to:Point[][]):Morph|null{
 if(!from.length||!to.length)return null;
 const pairs:Morph[]=[];const remaining=[...to];
 for(const a of from){const ac=center(a);let best=-1,cost=Infinity;for(let i=0;i<remaining.length;i++){const b=remaining[i];if(Math.sign(area(a))!==Math.sign(area(b)))continue;const bc=center(b),dist=Math.hypot(ac.x-bc.x,ac.y-bc.y),s=Math.abs(Math.log(Math.abs(area(a)/area(b))));const score=dist+35*s;if(score<cost){best=i;cost=score}}
  const x=sampleRing(a),y=best<0?x.map(()=>({...ac})):sampleRing(remaining.splice(best,1)[0]);pairs.push(alignContours(x,y));
 }
 for(const b of remaining){const bc=center(b),y=sampleRing(b);pairs.push({from:y.map(()=>({...bc})),to:y})}
 return {...pairs[0],rings:pairs.map(({from,to})=>({from,to}))};
}
import {itemBounds,renderScene} from './render.ts';
import {unionBoxes} from './canvasView.ts';
export async function prepareFullMorph(p:Project,a:Item,b:Item):Promise<Morph|null>{
 const exact=prepareMorph(p,a,b);
 if(exact){const ring=alignContours(exact.from.map(v=>mapPoint(a,v)),exact.to.map(v=>mapPoint(b,v)));return {...ring,rings:[ring]}}
 const box=unionBoxes(itemBounds(p,a),itemBounds(p,b)),side=Math.max(box.w,box.h)*1.08+4;
 const view={x:box.x+box.w/2-side/2,y:box.y+box.h/2-side/2,w:side,h:side},res=192;
 async function extract(n:Item){
  const inner=renderScene(p,{view,items:[n],time:0,parallax:false,transparent:true,prefix:'morph'});
  const data='<svg xmlns="http://www.w3.org/2000/svg" width="'+res+'" height="'+res+'" viewBox="'+view.x+' '+view.y+' '+side+' '+side+'">'+inner+'</svg>';
  const url=URL.createObjectURL(new Blob([data],{type:'image/svg+xml'}));try{
   const img=new Image();await new Promise<void>((ok,fail)=>{img.onload=()=>ok();img.onerror=()=>fail(Error('Silhouette illisible'));img.src=url});
   const canvas=document.createElement('canvas');canvas.width=canvas.height=res;const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('Canvas indisponible');ctx.drawImage(img,0,0);const rgba=ctx.getImageData(0,0,res,res).data;
   const mask=new Uint8Array(res*res);for(let i=0;i<mask.length;i++)mask[i]=rgba[4*i+3]>100?1:0;
   return maskContours(mask,res,res).map(r=>r.map((v,i)=>{const a=r[(i+r.length-1)%r.length],b=r[(i+1)%r.length];return {x:view.x+(a.x+2*v.x+b.x)*.25*side/res,y:view.y+(a.y+2*v.y+b.y)*.25*side/res}}));
  }finally{URL.revokeObjectURL(url)}
 }
 const [x,y]=await Promise.all([extract(a),extract(b)]);return pairRings(x,y);
}
