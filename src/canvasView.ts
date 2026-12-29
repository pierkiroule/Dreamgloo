import type {Point} from './engine.ts';
import type {Box} from './transform.ts';

export const DEFAULT_FRAME:Box={x:0,y:0,w:800,h:520};
const ASPECT=800/520;
// Camera safety limits, not scene boundaries: prevent numerical overflow and
// microscopic/infinite SVG matrices. Objects retain their world coordinates.
export const MIN_VIEW_WIDTH=80,MAX_VIEW_WIDTH=80_000_000;
const LIMIT=1_000_000_000;
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
export function validCanvasFrame(value:unknown):value is Box{
 if(!value||typeof value!=='object')return false;
 const b=value as Box;
 return [b.x,b.y,b.w,b.h].every(Number.isFinite)&&Math.abs(b.x)<=LIMIT&&Math.abs(b.y)<=LIMIT&&b.w>=MIN_VIEW_WIDTH&&b.w<=MAX_VIEW_WIDTH&&Math.abs(b.h-b.w/ASPECT)<.00001*b.w;
}
const middle=(points:Point[]):Point=>({x:points.reduce((s,p)=>s+p.x,0)/points.length,y:points.reduce((s,p)=>s+p.y,0)/points.length});
const distance=(points:Point[])=>points.length===2?Math.hypot(points[0].x-points[1].x,points[0].y-points[1].y):0;
export function frameAt(center:Point,width:number):Box{
 const w=clamp(width,MIN_VIEW_WIDTH,MAX_VIEW_WIDTH),h=w/ASPECT;
 return {x:clamp(center.x-w/2,-LIMIT,LIMIT),y:clamp(center.y-h/2,-LIMIT,LIMIT),w,h};
}
export function zoomAt(view:Box,anchor:Point,factor:number):Box{
 if(!Number.isFinite(factor)||factor<=0)return view;
 const w=clamp(view.w*factor,MIN_VIEW_WIDTH,MAX_VIEW_WIDTH),ratio=w/view.w;
 const x=anchor.x+(view.x-anchor.x)*ratio,y=anchor.y+(view.y-anchor.y)*ratio;
 return frameAt({x:x+w/2,y:y+w/ASPECT/2},w);
}
/** Screen-space gesture with a frozen initial SVG matrix, not a moving viewBox.
 * The point under the finger(s) stays anchored during pan and pinch. */
export function cameraGesture(view:Box,start:Point[],end:Point[],screenCenter:Point,unitsPerPixel:number):Box{
 if(!start.length||start.length!==end.length||!Number.isFinite(unitsPerPixel)||unitsPerPixel<=0)return view;
 const a=middle(start),b=middle(end),d1=distance(start),d2=distance(end);
 const factor=d1>=4&&d2>=4?d1/d2:1;
 const w=clamp(view.w*factor,MIN_VIEW_WIDTH,MAX_VIEW_WIDTH),ratio=w/view.w;
 const anchor={x:view.x+view.w/2+(a.x-screenCenter.x)*unitsPerPixel,y:view.y+view.h/2+(a.y-screenCenter.y)*unitsPerPixel};
 return frameAt({x:anchor.x-(b.x-screenCenter.x)*unitsPerPixel*ratio,y:anchor.y-(b.y-screenCenter.y)*unitsPerPixel*ratio},w);
}
export function fitCanvas(bounds:Box|null|undefined,fallback:Box=DEFAULT_FRAME):Box{
 if(!bounds)return {...fallback};
 return frameAt({x:bounds.x+bounds.w/2,y:bounds.y+bounds.h/2},Math.max(180,bounds.w*1.25,bounds.h*ASPECT*1.25));
}
export function containsBox(outer:Box,inner:Box):boolean{
 return inner.x>=outer.x&&inner.y>=outer.y&&inner.x+inner.w<=outer.x+outer.w&&inner.y+inner.h<=outer.y+outer.h;
}
export function unionBoxes(a:Box,b:Box):Box{
 const x=Math.min(a.x,b.x),y=Math.min(a.y,b.y);
 return {x,y,w:Math.max(a.x+a.w,b.x+b.w)-x,h:Math.max(a.y+a.h,b.y+b.h)-y};
}
