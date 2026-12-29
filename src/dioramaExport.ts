import {bounds,maskPath,type Project,type Instance} from './engine.ts';
import {animatedInstance,masterDuration} from './loops.ts';
import {safeVectorData} from './vectorSvg.ts';
import {DEFAULT_FRAME,validCanvasFrame} from './canvasView.ts';
const format=(v:number)=>Number(v.toFixed(5)).toString();
/** Standalone animated SVG with embedded local media only, and the same master clock as the editor. */
export function renderDioramaSvg(p:Project,animated=true):string{
 const master=masterDuration(p),frames=Math.max(2,Math.ceil(master*16));let clipId=0;
 const transform=(type:string,values:string[])=>{
  const first=values[0];return {open:`<g transform="${type}(${first})">`,animation:animated&&values.some(v=>v!==first)?`<animateTransform attributeName="transform" type="${type}" dur="${master}s" repeatCount="indefinite" calcMode="linear" values="${values.join(';')}"/>`:''};
 };
 function node(n:Instance,depth:number,tempo:number):string{
  if(depth>32)return '';tempo=Math.min(8,tempo*(n.tempo??1));
  const hasMotion=animated&&tempo>0&&n.loops?.some(l=>l.enabled&&l.kind!=='pin');
  const poses=hasMotion?Array.from({length:frames+1},(_,i)=>animatedInstance(n,master*i/frames,master,tempo)):[n];
  let last=poses[0].rotation;const angles=poses.map((q,i)=>{if(i)last+=((q.rotation-last+180)%360+360)%360-180;return format(last)});
  const ts=[transform('translate',poses.map(q=>format(q.x)+' '+format(q.y))),transform('rotate',angles),transform('scale',poses.map(q=>format(q.scale*(q.flipX?-1:1))+' '+format(q.scale*(q.flipY?-1:1))))];
  const def=p.symbols.find(s=>s.id===n.ref);let content='';
  if(def){content=[...def.children].sort((a,b)=>a.depth-b.depth).map(c=>node(c,depth+1,tempo)).join('');if(def.crop){const b=bounds(def.crop),id='clip'+(++clipId);content=`<g transform="translate(${-b.x-b.w/2} ${-b.y-b.h/2})"><defs><clipPath id="${id}"><path d="${maskPath(def.crop)}" clip-rule="evenodd"/></clipPath></defs><g clip-path="url(#${id})">${content}</g></g>`}}
  else {const f=p.fragments.find(f=>f.id===n.ref),photo=p.photos.find(a=>a.id===f?.photoId);if(!f||!photo||!(safeVectorData(photo.data)||/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(photo.data)))return '';
   const b=bounds(f.mask),id='clip'+(++clipId);content=`<g transform="scale(${180/Math.max(b.w,b.h)}) translate(${-b.x-b.w/2} ${-b.y-b.h/2})"><defs><clipPath id="${id}"><path d="${maskPath(f.mask)}" clip-rule="evenodd"/></clipPath></defs><image href="${photo.data}" width="${photo.width}" height="${photo.height}" clip-path="url(#${id})"/></g>`;
  }
  return `<g opacity="${n.opacity}">${ts.map(t=>t.open+t.animation).join('')}${content}</g></g></g></g>`;
 }
 const frame=validCanvasFrame(p.exportFrame)?p.exportFrame:DEFAULT_FRAME;
 const [x,y,w,h]=[frame.x,frame.y,frame.w,frame.h].map(format);
 return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" overflow="hidden" viewBox="${x} ${y} ${w} ${h}"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fffaf1"/>${[...p.scene].sort((a,b)=>a.depth-b.depth).map(n=>node(n,0,1)).join('')}</svg>`;
}
