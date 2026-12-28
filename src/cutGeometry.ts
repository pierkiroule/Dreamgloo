import clipping,{type MultiPolygon,type Ring} from 'polygon-clipping';
import {getStroke} from 'perfect-freehand';
import wand from 'magic-wand-tool';
import {bounds,type Mask,type Point} from './engine.ts';
export const blankMask=():Mask=>({kind:'compound',points:[],polygons:[]});
const pair=(p:Point):[number,number]=>[p.x,p.y];
function close(r:Ring):Ring{
 if(r.length<3)return [];
 return r[0][0]===r.at(-1)![0]&&r[0][1]===r.at(-1)![1]?r:[...r,r[0]];
}
export function toMulti(mask:Mask):MultiPolygon{
 if(mask.kind==='compound')return (mask.polygons??[]).map(poly=>poly.map(r=>close(r.map(pair))).filter(r=>r.length>=4)).filter(p=>p.length>0);
 const b=bounds(mask);if(b.w<=0||b.h<=0)return [];
 let r:Ring;
 if(mask.kind==='rect')r=[[b.x,b.y],[b.x+b.w,b.y],[b.x+b.w,b.y+b.h],[b.x,b.y+b.h]];
 else if(mask.kind==='ellipse')r=Array.from({length:96},(_,i)=>{const a=i*2*Math.PI/96;return [b.x+b.w/2+b.w/2*Math.cos(a),b.y+b.h/2+b.h/2*Math.sin(a)]});
 else r=mask.points.map(pair);
 const ring=close(r);return ring.length>=4?[[ring]]:[];
}
export function fromMulti(p:MultiPolygon):Mask{
 return {kind:'compound',points:[],polygons:p.map(poly=>poly.map(r=>r.map(([x,y])=>({x,y}))))};
}
const imageRect=(w:number,h:number):MultiPolygon=>[[[[0,0],[w,0],[w,h],[0,h],[0,0]]]];
export function constrain(mask:Mask,w:number,h:number):Mask{
 const a=toMulti(mask);return a.length?fromMulti(clipping.intersection(a,imageRect(w,h))):blankMask();
}
export function combineMask(base:Mask,change:Mask,op:'add'|'erase'|'replace',w:number,h:number):Mask{
 const a=toMulti(base),b=toMulti(change);if(!b.length)return base;
 let result:MultiPolygon;
 if(op==='replace'||(!a.length&&op==='add'))result=b;
 else if(!a.length)return base;
 else result=op==='add'?clipping.union(a,b):clipping.difference(a,b);
 return result.length?fromMulti(clipping.intersection(result,imageRect(w,h))):blankMask();
}
export function brushMask(points:Point[],size:number):Mask{
 if(!points.length)return blankMask();
 const ring=getStroke(points.map(pair),{size,thinning:0,smoothing:.6,streamline:.35,simulatePressure:false,last:true});
 return fromMulti([[close(ring)]]);
}
export function invertMask(mask:Mask,w:number,h:number):Mask{
 const a=toMulti(mask);return fromMulti(a.length?clipping.difference(imageRect(w,h),a):imageRect(w,h));
}
type Raster={data:Uint8ClampedArray;width:number;height:number};
const area=(p:Point[])=>Math.abs(p.reduce((a,v,i)=>{const n=p[(i+1)%p.length];return a+v.x*n.y-v.y*n.x},0)/2);
export function colorSelection(r:Raster,seed:Point,tolerance:number,w:number,h:number):Mask{
 const x=Math.max(0,Math.min(r.width-1,Math.floor(seed.x/w*r.width))),y=Math.max(0,Math.min(r.height-1,Math.floor(seed.y/h*r.height)));
 if(r.data[(y*r.width+x)*4+3]<8)return blankMask();
 const raw=wand.floodFill({...r,bytes:4},x,y,tolerance);if(!raw)return blankMask();
 const contours=wand.simplifyContours(wand.traceContours(raw),.8,8).filter(c=>c.points.length>=4&&area(c.points)>=1);
 if(contours.length>512)throw Error('Zone trop complexe : réduis la tolérance ou utilise le lasso.');
 // XOR preserves holes and disconnected regions independently of contour orientation.
 let out:MultiPolygon=[];
 for(const c of contours){const ring=close(c.points.map(p=>[p.x*w/r.width,p.y*h/r.height]));if(ring.length<4)continue;out=out.length?clipping.xor(out,[[ring]]):[[ring]]}
 return fromMulti(out);
}
export function gradient(r:Raster):Float32Array{
 const {width:w,height:h,data}=r,g=new Float32Array(w*h),lum=(i:number)=>.299*data[4*i]+.587*data[4*i+1]+.114*data[4*i+2];
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;const dx=lum(i+1)-lum(i-1),dy=lum(i+w)-lum(i-w);g[i]=Math.hypot(dx,dy)}
 return g;
}
export function snapContour(points:Point[],g:Float32Array,rw:number,rh:number,w:number,h:number,radius=5):Point[]{
 return points.map(p=>{
  const px=p.x/w*rw,py=p.y/h*rh,x0=Math.round(px),y0=Math.round(py);
  let best=12,out=p;
  for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
   const x=x0+dx,y=y0+dy;if(x<1||y<1||x>=rw-1||y>=rh-1||dx*dx+dy*dy>radius*radius)continue;
   const score=g[y*rw+x]-6*Math.hypot(x-px,y-py);if(score>best){best=score;out={x:x*w/rw,y:y*h/rh}}
  }
  return out;
 });
}
export function smoothMask(mask:Mask,w:number,h:number):Mask{
 const a=toMulti(mask);if(!a.length)return mask;
 const smooth=(r:Ring):Ring=>{
  const p=r.slice(0,-1);if(p.length<3||p.length>8000)return r;
  const q:Ring=[];for(let i=0;i<p.length;i++){const u=p[i],v=p[(i+1)%p.length];q.push([.75*u[0]+.25*v[0],.75*u[1]+.25*v[1]],[.25*u[0]+.75*v[0],.25*u[1]+.75*v[1]])}return close(q);
 };
 return constrain(fromMulti(a.map(poly=>poly.map(smooth))),w,h);
}
/** Suggest a simple shape only when the user's closed trace closely fits it. */
export function regularizeMask(mask:Mask):Mask|null{
 const polys=toMulti(mask);if(polys.length!==1||polys[0].length!==1)return null;
 const ring=polys[0][0].slice(0,-1).map(([x,y])=>({x,y}));if(ring.length<4)return null;
 const b=bounds(mask);if(b.w<2||b.h<2)return null;
 const fill=area(ring)/(b.w*b.h),normalized=ring.map(p=>({x:(p.x-b.x)/b.w,y:(p.y-b.y)/b.h}));
 const rectError=normalized.reduce((s,p)=>s+Math.min(p.x,p.y,1-p.x,1-p.y),0)/ring.length;
 const ellipseError=normalized.reduce((s,p)=>s+Math.abs(Math.hypot((p.x-.5)*2,(p.y-.5)*2)-1),0)/ring.length;
 const points=[{x:b.x,y:b.y},{x:b.x+b.w,y:b.y+b.h}];
 if(fill>.83&&rectError<.08)return {kind:'rect',points};
 if(fill>.62&&fill<.9&&ellipseError<.18)return {kind:'ellipse',points};
 return null;
}
