import {commitScene,instance,uid,type Photo,type Project,type Point} from './engine.ts';
export const PALETTE=['#292923','#f5e6ca','#e5b64b','#cf6946','#60958b','#ad747c','#886347','#8193b1'];
export type VectorPart={name:string; x:number;y:number;width:number;height:number;svg:string; color?:string};
export type VectorSticker={name:string;width:number;height:number;parts:VectorPart[]};
import {svgData,isVector,safeVectorData,svgWrap} from './vectorSvg.ts';
export {svgData,isVector,safeVectorData,svgWrap} from './vectorSvg.ts';
export function insertVector(p:Project,sticker:VectorSticker,position:Point={x:400,y:260},nodeId=uid()):Project{
 if(!sticker.parts.length||sticker.parts.length>100||sticker.width<=0||sticker.height<=0)throw Error('Sticker vide ou trop complexe.');
 const span=Math.max(sticker.width,sticker.height),children=[],photos=[...p.photos],fragments=[...p.fragments];
 for(const part of sticker.parts){
  const data=svgData(part.svg);if(!safeVectorData(data)||part.width<=0||part.height<=0)throw Error('SVG non autorisé.');
  const photo:Photo={id:uid(),name:part.name,data,width:part.width,height:part.height};
  const ref=uid();photos.push(photo);fragments.push({id:ref,photoId:photo.id,name:part.name,mask:{kind:'rect',points:[{x:0,y:0},{x:part.width,y:part.height}]}});
  children.push({...instance(ref,(part.x+part.width/2-sticker.width/2)*180/span,(part.y+part.height/2-sticker.height/2)*180/span),scale:Math.max(part.width,part.height)/span});
 }
 const symbol={id:uid(),name:sticker.name,children};
 return commitScene({...p,photos,fragments,symbols:[...p.symbols,symbol]},[...p.scene,{...instance(symbol.id,position.x,position.y),id:nodeId}],'vector-add');
}
export function recolorVector(data:string,color:string):string{
 if(!safeVectorData(data)||!/^#[0-9a-f]{6}$/i.test(color))return data;
 const svg=atob(data.slice(data.indexOf(',')+1));
 return svgData(svg.replace(/fill="(?!none")[^"]+"/g,`fill="${color}"`));
}
// Local posterisation and connected-region contour tracing. No image leaves the device.
export function tracePixels(rgba:Uint8ClampedArray,w:number,h:number,colors=6,removeBackground=true,minArea=10):VectorPart[]{
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w*h>256*256||rgba.length!==w*h*4)throw Error('Dimensions de vectorisation invalides.');
 const palette=PALETTE.slice(0,Math.max(2,Math.min(PALETTE.length,colors))),rgb=palette.map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)));
 const ids=new Int16Array(w*h).fill(-1);
 for(let i=0;i<ids.length;i++){if(rgba[i*4+3]<96)continue;let best=Infinity;for(let j=0;j<rgb.length;j++){const d=rgb[j].reduce((sum,v,k)=>sum+(v-rgba[i*4+k])**2,0);if(d<best){best=d;ids[i]=j}}}
 // Only remove edge-connected areas matching the most common corner color.
 if(removeBackground){const corners=[ids[0],ids[w-1],ids[(h-1)*w],ids[w*h-1]];const bg=corners.sort((a,b)=>corners.filter(c=>c===b).length-corners.filter(c=>c===a).length)[0];if(bg>=0){const queue:number[]=[];const add=(i:number)=>{if(ids[i]===bg){ids[i]=-1;queue.push(i)}};for(let x=0;x<w;x++){add(x);add((h-1)*w+x)}for(let y=0;y<h;y++){add(y*w);add(y*w+w-1)}for(let q=0;q<queue.length;q++){const i=queue[q],x=i%w,y=Math.floor(i/w);if(x)add(i-1);if(x<w-1)add(i+1);if(y)add(i-w);if(y<h-1)add(i+w)}}}
 const seen=new Uint8Array(w*h),regions:{area:number;part:VectorPart}[]=[];
 for(let start=0;start<ids.length;start++){const c=ids[start];if(c<0||seen[start])continue;const q=[start];seen[start]=1;let x0=w,y0=h,x1=0,y1=0;const edges=new Map<number,number[]>(),stride=w+1;
 const edge=(x:number,y:number,xx:number,yy:number)=>{const a=y*stride+x,b=yy*stride+xx;const list=edges.get(a)??[];list.push(b);edges.set(a,list)};
 const visit=(i:number)=>{if(!seen[i]){seen[i]=1;q.push(i)}};
 for(let k=0;k<q.length;k++){const i=q[k],x=i%w,y=Math.floor(i/w);x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x+1);y1=Math.max(y1,y+1);
 if(y&&ids[i-w]===c)visit(i-w);else edge(x,y,x+1,y);
 if(x<w-1&&ids[i+1]===c)visit(i+1);else edge(x+1,y,x+1,y+1);
 if(y<h-1&&ids[i+w]===c)visit(i+w);else edge(x+1,y+1,x,y+1);
 if(x&&ids[i-1]===c)visit(i-1);else edge(x,y+1,x,y);}
 if(q.length<minArea)continue;
 let d='';while(edges.size){const first=edges.keys().next().value!;let a=first;const pts:number[]=[first];do{const list=edges.get(a);if(!list?.length)break;const b=list.pop()!;if(!list.length)edges.delete(a);a=b;pts.push(a)}while(a!==first);if(a!==first||pts.length<4)continue;const xy=(n:number)=>[n%stride,Math.floor(n/stride)];const clean=pts.slice(0,-1).filter((n,j,all)=>{const [ax,ay]=xy(all[(j+all.length-1)%all.length]),[bx,by]=xy(n),[cx,cy]=xy(all[(j+1)%all.length]);return (bx-ax)*(cy-by)!==(by-ay)*(cx-bx)});if(clean.length>=3)d+=clean.map((n,j)=>(j?'L':'M')+xy(n).join(' ')).join('')+'Z';}
 if(!d)continue;const width=x1-x0,height=y1-y0;regions.push({area:q.length,part:{name:'Forme '+(regions.length+1),x:x0,y:y0,width,height,color:palette[c],svg:svgWrap(width,height,`<path fill="${palette[c]}" fill-rule="evenodd" d="${d}"/>`,x0,y0)}});
 }
 return regions.sort((a,b)=>b.area-a.area).slice(0,80).map(r=>r.part);
}
