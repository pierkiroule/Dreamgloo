import {clamp,resample,length,bounds,pigmentOf,washOf,type Point,type Stroke,type ArtStyle,type Effect,type Pigment} from './engine.ts';
export const INK='#000000';
export const PIGMENTS=['#C5C2BA','#92918C','#555653'] as const;
export const STYLES:Record<ArtStyle,string>={dry:'Ombre',wet:'Osmose',watercolor:'Brume'};
export const EFFECTS:Record<Effect,string>={liquid:'Morphose',diffusion:'Osmose',washout:'Émergence',confluence:'Confluence',bloom:'Éclosion',filament:'Constellation',breath:'Respiration',inversion:'Figure-fond',cutout:'Évidement'};
export type Mark={clip?:string;d:string;fill:string;opacity:number;stroke?:string;width?:number;kind:'wash'|'grain'|'ink'};
export type ArtOptions={style:ArtStyle;effect?:Effect;progress?:number;time?:number;live?:boolean;width?:number;detail?:boolean;energy?:number};
const TAU=Math.PI*2;
const smooth=(t:number)=>t*t*(3-2*t);
const f=(n:number)=>n.toFixed(2);
const xy=(p:Point)=>f(p.x)+' '+f(p.y);
const noise=(t:number)=>Math.sin(t*1.73)*.55+Math.sin(t*3.23+.6)*.3+Math.sin(t*.61+1.9)*.15;
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
export function pigmentColor(v:Pigment):string{
 const colors=[[197,194,186],[146,145,140],[85,86,83]],sum=v.reduce((s,n)=>s+n,0)||1;
 return '#'+[0,1,2].map(i=>Math.round(clamp(colors.reduce((s,c,k)=>s+c[i]*v[k]/sum,0),0,255)).toString(16).padStart(2,'0')).join('');
}
// Cubic splines with bounded controls; preserve centre-lines as the editable source.
export function smoothPath(pts:Point[],closed=false):string{
 if(!pts.length)return'';if(pts.length<3)return 'M'+xy(pts[0])+(pts.length===2?'L'+xy(pts[1]):'')+(closed?'Z':'');
 let d='M'+xy(pts[0]);const n=pts.length;
 for(let i=0;i<(closed?n:n-1);i++){const a=pts[i],b=pts[(i+1)%n],prev=pts[closed?(i+n-1)%n:Math.max(0,i-1)],next=pts[closed?(i+2)%n:Math.min(n-1,i+2)],span=Math.hypot(b.x-a.x,b.y-a.y),limit=(x:number,y:number)=>{const mag=Math.hypot(x,y),fac=mag?Math.min(.18,span*.28/mag):0;return{x:x*fac,y:y*fac}},u=limit(b.x-prev.x,b.y-prev.y),v=limit(next.x-a.x,next.y-a.y);d+='C'+xy({x:a.x+u.x,y:a.y+u.y})+' '+xy({x:b.x-v.x,y:b.y-v.y})+' '+xy(b)}
 return d+(closed?'Z':'');
}
function ribbon(pts:Point[],closed:boolean,width:number,phase:number,soft=false){const n=pts.length,left:Point[]=[],right:Point[]=[];for(let i=0;i<n;i++){const p=pts[i],a=pts[closed?(i+n-1)%n:Math.max(0,i-1)],b=pts[closed?(i+1)%n:Math.min(n-1,i+1)],dx=b.x-a.x,dy=b.y-a.y,norm=Math.hypot(dx,dy)||1,t=i/Math.max(1,n-1),taper=closed?1:.27+.73*Math.pow(Math.sin(Math.PI*t),.36),w=width*.5*taper*(1+noise(t*9+phase)*(soft?.42:.32));left.push({x:p.x-dy/norm*w,y:p.y+dx/norm*w});right.push({x:p.x+dy/norm*w,y:p.y-dx/norm*w})}
 if(closed)return smoothPath(left,true)+smoothPath(right.reverse(),true);
 return smoothPath([...left,...right.reverse()],true);
}
function expanded(pts:Point[],scale:number,rough:number,phase:number){let cx=0,cy=0;for(const p of pts){cx+=p.x;cy+=p.y}cx/=pts.length;cy/=pts.length;return pts.map((p,i)=>{const n=noise(i*.31+phase)*rough;return{x:cx+(p.x-cx)*(scale+n),y:cy+(p.y-cy)*(scale+noise(i*.31+phase+2)*rough)}})}
const hash=(n:number)=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};

/** Signed Euclidean distance to polygon, negative inside. */
export function signedDistance(p:Point,poly:Point[]):number{
 let inside=false,d=Infinity;
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
 const a=poly[j],b=poly[i],dx=b.x-a.x,dy=b.y-a.y,t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);
 d=Math.min(d,Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy));
 if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside;
 }return inside?-d:d;
}
export function smoothUnion(a:number,b:number,k:number){if(k<=0)return Math.min(a,b);const h=clamp(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)}
/** Bounded raster SDF, extracted as interpolated marching-triangle polygons. */
export function gestaltField(strokes:Stroke[],radius:number,cut=false):string{
 const polys=strokes.filter(s=>s.closed&&s.points.length>2&&(s.opacity??1)>.05).slice(0,32).map(s=>({p:resample(s,32),alpha:s.opacity??1}));
 if(!polys.length)return '';
 const b=bounds(strokes.filter(s=>s.closed)),pad=radius+8,x0=b.x-pad,y0=b.y-pad,w=b.w+2*pad,h=b.h+2*pad,step=Math.max(2,Math.max(w,h)/72),nx=Math.ceil(w/step),ny=Math.ceil(h/step);
 const values=new Float32Array((nx+1)*(ny+1));
 for(let y=0;y<=ny;y++)for(let x=0;x<=nx;x++){
 const p={x:x0+x*step,y:y0+y*step};let d=1e9;
 for(let i=0;i<polys.length;i++){const q=polys[i],v=signedDistance(p,q.p)+(1-q.alpha)*radius;d=cut&&i>0?Math.max(d,-v):smoothUnion(d,v,radius);}
 values[y*(nx+1)+x]=d;
 }
 let path='';const triangle=(p:Point[],v:number[])=>{const out:Point[]=[];for(let i=0;i<3;i++){const j=(i+1)%3;if(v[i]<=0)out.push(p[i]);if((v[i]<=0)!==(v[j]<=0)){const t=v[i]/(v[i]-v[j]);out.push({x:lerp(p[i].x,p[j].x,t),y:lerp(p[i].y,p[j].y,t)})}}if(out.length>=3)path+='M'+out.map(xy).join('L')+'Z'};
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const i=y*(nx+1)+x,j=i+nx+1,a={x:x0+x*step,y:y0+y*step},b={x:a.x+step,y:a.y},c={x:b.x,y:a.y+step},d={x:a.x,y:c.y};triangle([a,b,c],[values[i],values[i+1],values[j+1]]);triangle([a,c,d],[values[i],values[j+1],values[j]])}
 return path;
}

export function artMarks(strokes:Stroke[],o:ArtOptions):Mark[]{
 const u=clamp(o.progress??0,0,1),mid=Math.sin(Math.PI*u),tick=o.live?o.time??0:0;
 return strokes.flatMap(s=>{
 if(s.points.length<2||length(s)<.2||(s.opacity??1)<.003)return [];
 const n=clamp(Math.ceil(length(s)/7),8,160),phase=s.points[0].x*.007+s.points[0].y*.011;
 const amplitude=(o.live?1.1+mid*3:0)+(o.energy??0)*2;
 const pts=resample(s,n).map((p,i)=>{const a=i/(n-1)*TAU;return {x:p.x+amplitude*Math.sin(a*2+phase+tick*2),y:p.y+amplitude*Math.cos(a*3+phase+tick*2)}});
 return [{d:smoothPath(pts,!!s.closed),fill:'none',stroke:INK,width:Math.max(.5,(o.width??3.2)*(s.weight??1)),opacity:1,kind:'ink' as const}];
 });
}
export function paperGrain(w=800,h=800){let d='';for(let i=0;i<480;i++){const x=hash(i+4)*w,y=hash(i+991)*h,r=.4+hash(i+81)*1.1;d+='M'+f(x)+' '+f(y)+'h'+f(r)}return d}
export function svgMark(m:Mark,i=0){const id='washclip-'+i+'-'+Math.abs(Math.round(m.d.split('').reduce((a,c)=>((a*31+c.charCodeAt(0))|0),0)));return (m.clip?'<defs><clipPath id="'+id+'"><path d="'+m.clip+'"/></clipPath></defs><g clip-path="url(#'+id+')">':'')+'<path d="'+m.d+'" fill="'+m.fill+'" fill-rule="evenodd" opacity="'+m.opacity.toFixed(3)+'"'+(m.stroke?' stroke="'+m.stroke+'" stroke-width="'+(m.width??1)+'" stroke-linecap="round" stroke-linejoin="round"':'')+'/>'+(m.clip?'</g>':'')}
export function paintMarks(ctx:CanvasRenderingContext2D,marks:Mark[]){ctx.lineJoin='round';ctx.lineCap='round';for(const m of marks){ctx.save();if(m.clip)ctx.clip(new Path2D(m.clip),'evenodd');const path=new Path2D(m.d);ctx.globalAlpha=m.opacity;if(m.fill!=='none'){ctx.fillStyle=m.fill;ctx.fill(path,'evenodd')}if(m.stroke){ctx.strokeStyle=m.stroke;ctx.lineWidth=m.width??1;ctx.stroke(path)}ctx.restore()}ctx.globalAlpha=1}
