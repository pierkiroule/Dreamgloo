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
 const wash:Mark[]=[],ink:Mark[]=[];const u=clamp(o.progress??0,0,1),mid=Math.sin(Math.PI*u),effect=o.effect??'liquid',tick=o.live?o.time??0:0,style=o.style??'watercolor',base=(o.width??4.8)*(1+(o.energy??0)*.20),detail=o.detail!==false;
 for(let k=0;k<strokes.length;k++){const s=strokes[k];if(s.points.length<2)continue;const opacity=s.opacity??1,closed=!!s.closed,len=length(s);if(opacity<.003||len<.2)continue;
 const n=clamp(Math.ceil(len/(detail?8:15)),8,100),src=resample(s,n),phase=s.points[0].x*.007+s.points[0].y*.011;
 const pressure=(s.weight??1)*base,water=style==='dry'?0:washOf(s),isWet=style!=='dry',motion=o.live?mid:0,flow=(effect==='liquid'?7:effect==='confluence'?7:effect==='filament'?2:1.6)*motion*(isWet?1:.3)+(o.energy??0)*3.1;
 let pts=src.map((p,i)=>{const t=i/(closed?n:n-1),envelope=closed?1:Math.sin(Math.PI*t),ex=flow*envelope*noise(t*11+phase+tick*1.8),ey=flow*envelope*noise(t*10+phase+tick*1.8+3);return {x:p.x+ex,y:p.y+ey}});
 if(effect==='confluence'&&motion){const center=pts[Math.floor(pts.length/2)];pts=pts.map(p=>({x:lerp(p.x,center.x,motion*.075),y:lerp(p.y,center.y,motion*.075)}))}
 let alpha=opacity*(effect==='washout'?1-.65*motion:1),spread=1+(effect==='diffusion'?.65:effect==='bloom'?1:effect==='washout'?.4:.18)*motion;
 const pulse=effect==='breath'&&o.live?1+.24*Math.sin(tick*2.7)*mid:1, color=pigmentColor(pigmentOf(s)),inkColor=(s.wash??0)>.8?color:INK,rich=style==='watercolor'?1:.45;
 if(closed&&len>12){
 const shadowAlpha=clamp(opacity*(style==='dry'?1:style==='wet'?.94:.66)*(1-.12*mid),0,1);
 if(mid>.001&&detail&&style!=='dry'){wash.push({d:smoothPath(expanded(pts,1+mid*.045,.008,phase),true),fill:INK,opacity:opacity*mid*.19,kind:'wash'});wash.push({d:smoothPath(expanded(pts,1+mid*.12,.015,phase+2),true),fill:INK,opacity:opacity*mid*.065,kind:'wash'});}
 const emergence=effect==='washout'?1-.8*mid:1;
 if(effect==='filament'&&mid>.001){const count=Math.min(48,pts.length);for(let j=0;j<count;j++){const q=pts[Math.floor(j*pts.length/count)],a=hash(j+k*53)*TAU,r=1.2+hash(j+71)*2.5,dist=mid*(12+hash(j+19)*50),x=q.x+Math.cos(a)*dist,y=q.y+Math.sin(a)*dist;ink.push({d:'M'+f(x-r)+' '+f(y)+'a'+f(r)+' '+f(r)+' 0 1 0 '+f(r*2)+' 0a'+f(r)+' '+f(r)+' 0 1 0 '+f(-r*2)+' 0Z',fill:INK,opacity:mid*opacity*.75,kind:'grain'});}}
 ink.push({d:smoothPath(pts,true),fill:s.cutout?'#ffffff':INK,opacity:1,kind:'ink'});
 continue;
 }
 if(water>0){const strength=water*opacity*rich*(1+(o.energy??0)*.40),wide=Math.min(pressure*11,Math.max(pressure*3,len*.11))*spread*(.55+water);
  if(closed&&len>45){const edge=expanded(pts,1.025+(spread-1)*.045,.022,phase);wash.push({d:smoothPath(edge,true),fill:color,opacity:strength*.33,kind:'wash'});
   wash.push({d:smoothPath(expanded(pts,.955+(spread-1)*.027,.032,phase+3),true),fill:color,opacity:strength*.26,kind:'wash'});
   if(detail){const pool=expanded(pts,.66,.085,phase+8),c=pts[Math.floor(pts.length*.27)],mean=pts.reduce((a,p)=>({x:a.x+p.x/pts.length,y:a.y+p.y/pts.length}),{x:0,y:0});wash.push({d:smoothPath(pool.map(p=>({x:p.x+(c.x-mean.x)*.18,y:p.y+(c.y-mean.y)*.18})),true),fill:color,opacity:strength*.17,kind:'wash'});}
   if(detail)wash.push({d:smoothPath(edge,true),fill:'none',stroke:color,width:Math.max(.7,pressure*.45),opacity:strength*.25,kind:'wash'});
  }else if(len>18){wash.push({d:ribbon(pts,false,wide,phase,true),fill:color,opacity:strength*.26,kind:'wash'});if(detail)wash.push({d:ribbon(pts,false,wide*.61,phase+4,true),fill:color,opacity:strength*.30,kind:'wash'})}
  if(detail&&strength>.18){let d='';const count=Math.min(19,Math.ceil(len/24));for(let i=0;i<count;i++){const j=Math.min(pts.length-1,Math.floor(hash(i+phase*13)*pts.length)),p=pts[j],angle=hash(i+phase*7)*TAU,r=(.7+hash(i+17+phase)*1.5)*Math.max(1,pressure*.31),off=(hash(i+31+phase)-.5)*wide*.7,x=p.x+Math.cos(angle)*off,y=p.y+Math.sin(angle)*off;d+='M'+f(x-r)+' '+f(y)+'a'+f(r)+' '+f(r*.7)+' 0 1 0 '+f(r*2)+' 0a'+f(r)+' '+f(r*.7)+' 0 1 0 '+f(-r*2)+' 0Z'}wash.push({d,fill:color,opacity:strength*.28,kind:'grain'})}
 }
 if(closed&&s.paint?.length){const b=bounds([s]),clip=smoothPath(pts,true),span=Math.max(b.w,b.h);
 for(const [j,d] of s.paint.entries()){const x=b.x+d.u*b.w,y=b.y+d.v*b.h,r=d.r*span*(1+d.water*.45+(o.live?.08*Math.sin(tick*2+j):0)),color=pigmentColor(d.pigment);
 for(let layer=0;layer<3;layer++){const rad=r*(1-layer*.23),shape=Array.from({length:16},(_,i)=>{const a=i*TAU/16,k=rad*(1+.09*noise(i*.8+j));return{x:x+Math.cos(a)*k,y:y+Math.sin(a)*k}});wash.push({d:smoothPath(shape,true),clip,fill:color,opacity:clamp(d.strength*opacity*(.12+layer*.045),0,1),kind:'wash'});}
 if(detail&&d.grain>.05){let dots='';for(let i=0;i<9;i++){const a=hash(j*19+i)*TAU,k=Math.sqrt(hash(j*31+i+9))*r,px=x+Math.cos(a)*k,py=y+Math.sin(a)*k,rr=Math.max(.4,r*.025);dots+='M'+f(px-rr)+' '+f(py)+'a'+f(rr)+' '+f(rr)+' 0 1 0 '+f(rr*2)+' 0a'+f(rr)+' '+f(rr)+' 0 1 0 '+f(-rr*2)+' 0Z';}wash.push({d:dots,clip,fill:color,opacity:d.grain*d.strength*.22*opacity,kind:'grain'});}
 }}
 if(style==='wet'&&detail){ink.push({d:ribbon(pts,closed,pressure*(2.5+.7*motion),phase,true),fill:INK,opacity:alpha*.10,kind:'wash'})}
 const reveal=effect==='filament'&&o.live?1-.48*mid:1,drawn=reveal<1?pts.slice(0,Math.max(3,Math.floor(pts.length*reveal))):pts,loop=closed&&reveal===1;
 if(s.wash===1)alpha*=.57;
 if(!detail)ink.push({d:smoothPath(drawn,loop),fill:'none',stroke:inkColor,width:pressure*pulse,opacity:alpha,kind:'ink'});
 else {const wobble=style==='dry'?.3:1.1;const varying=drawn.map((p,i)=>({x:p.x+noise(i*.19+phase)*wobble,y:p.y+noise(i*.19+phase+2)*wobble}));ink.push({d:ribbon(varying,loop,pressure*pulse,phase,false),fill:inkColor,opacity:alpha*.93,kind:'ink'});}
 }
 if(effect==='confluence'&&mid>.02&&detail){const d=gestaltField(strokes,mid*(12+18*(o.energy??0)));if(d)return [...wash,...ink.map(m=>({...m,opacity:m.opacity*(1-mid)})),{d,fill:INK,opacity:mid,kind:'ink'}];}
 if(effect==='inversion'&&mid>.001){const closed=strokes.filter(s=>s.closed&&(s.opacity??1)>.1);if(closed.length){const b=bounds(closed),pad=Math.max(b.w,b.h)*.22+20,d='M'+xy({x:b.x-pad,y:b.y-pad})+'h'+f(b.w+2*pad)+'v'+f(b.h+2*pad)+'h-'+f(b.w+2*pad)+'Z'+closed.map(s=>smoothPath(s.points,true)).join('');return [...wash,...ink.map(m=>({...m,opacity:m.opacity*(1-mid)})),{d,fill:INK,opacity:mid,kind:'ink'}];}}
 if(effect==='cutout'&&mid>.001){const d=gestaltField(strokes,0,true);if(d)return [...wash,...ink.map(m=>({...m,opacity:m.opacity*(1-mid)})),{d,fill:INK,opacity:mid,kind:'ink'}];}
 return ink.filter(m=>m.opacity>.003).map(m=>({...m,fill:m.fill==='none'?'none':m.fill==='#ffffff'?'#ffffff':INK,stroke:m.stroke?INK:undefined,opacity:1}));
}
export function paperGrain(w=800,h=800){let d='';for(let i=0;i<480;i++){const x=hash(i+4)*w,y=hash(i+991)*h,r=.4+hash(i+81)*1.1;d+='M'+f(x)+' '+f(y)+'h'+f(r)}return d}
export function svgMark(m:Mark,i=0){const id='washclip-'+i+'-'+Math.abs(Math.round(m.d.split('').reduce((a,c)=>((a*31+c.charCodeAt(0))|0),0)));return (m.clip?'<defs><clipPath id="'+id+'"><path d="'+m.clip+'"/></clipPath></defs><g clip-path="url(#'+id+')">':'')+'<path d="'+m.d+'" fill="'+m.fill+'" fill-rule="evenodd" opacity="'+m.opacity.toFixed(3)+'"'+(m.stroke?' stroke="'+m.stroke+'" stroke-width="'+(m.width??1)+'" stroke-linecap="round" stroke-linejoin="round"':'')+'/>'+(m.clip?'</g>':'')}
export function paintMarks(ctx:CanvasRenderingContext2D,marks:Mark[]){ctx.lineJoin='round';ctx.lineCap='round';for(const m of marks){ctx.save();if(m.clip)ctx.clip(new Path2D(m.clip),'evenodd');const path=new Path2D(m.d);ctx.globalAlpha=m.opacity;if(m.fill!=='none'){ctx.fillStyle=m.fill;ctx.fill(path,'evenodd')}if(m.stroke){ctx.strokeStyle=m.stroke;ctx.lineWidth=m.width??1;ctx.stroke(path)}ctx.restore()}ctx.globalAlpha=1}
