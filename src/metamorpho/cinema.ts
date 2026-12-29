import {W,H,clamp,bounds,flattenFrame,atTime,defaultCinema,type Camera,type Cinema,type Frame,type Project,type Segment,type Stroke,type Motion,type Point} from './engine.ts';
import {PIGMENTS,type Mark} from './art.ts';
export const HOME:Camera={x:W/2,y:H/2,zoom:1};
export const MOTIONS:Record<Motion,string>={still:'Statique',breathe:'Respirer',float:'Flotter',flutter:'Battre des ailes',sway:'Onduler',spin:'Tourner',ripple:'Frémir'};
export const ATMOSPHERES={none:'Aucune',dust:'Poussière d’encre',petals:'Pétales au vent',stars:'Constellation',mist:'Brume de pigments'} as const;
export const CAMERA_MODES={fixed:'Fixe',auto:'Voyage automatique',manual:'Mes cadrages'} as const;
export const cinemaOf=(p:Project):Cinema=>p.cinema??defaultCinema;
const TAU=Math.PI*2;
const smooth=(t:number)=>t*t*(3-2*t);
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const hash=(n:number)=>{const a=Math.sin(n*127.1+311.7)*43758.5453;return a-Math.floor(a)};
export function naturalMotion(name:string,category:string):Motion{
 const n=(name+' '+category).toLowerCase();
 if(/papillon|oiseau|ailes|libellule|envol|colibri/.test(n))return'flutter';
 if(/nuage|lune|ballon|poisson|méduse|marée|plume|bulle|bateau/.test(n))return'float';
 if(/arbre|fleur|feuille|herbe|jardin|vent|tige/.test(n))return'sway';
 if(/soleil|spirale|roue|horloge|étoile|boussole/.test(n))return'spin';
 if(/eau|vague|rivière|flamme|mer/.test(n))return'ripple';
 return'breathe';
}
export function cameraView(c:Camera){const size=W/c.zoom;return{x:c.x-size/2,y:c.y-size/2,w:size,h:size}}
export function cameraBox(c:Camera){const b=cameraView(c);return `${b.x} ${b.y} ${b.w} ${b.h}`}
export function fitFrame(f:Frame):Camera{const strokes=flattenFrame(f);if(!strokes.length)return HOME;const b=bounds(strokes);return{x:b.x+b.w/2,y:b.y+b.h/2,zoom:clamp(W/(Math.max(b.w,b.h)*1.48+65),.03,4)}}
export function cameraAt(p:Project,segments:Segment[],time:number):Camera{
 const c=cinemaOf(p);if(c.camera==='fixed')return HOME;
 const state=atTime(p,segments,time),a=p.frames[state.index]??p.frames[0],b=p.frames[(state.index+1)%p.frames.length]??a;
 const pick=(f:Frame)=>c.camera==='manual'?f.camera??fitFrame(f):fitFrame(f);
 const from=pick(a),to=segments.length?pick(b):from,u=smooth(state.u),breath=c.camera==='auto'?1+.045*Math.sin(Math.PI*state.u):1;
 return{x:mix(from.x,to.x,u),y:mix(from.y,to.y,u),zoom:Math.exp(mix(Math.log(from.zoom),Math.log(to.zoom),u))*breath};
}
export function animateStrokes(strokes:Stroke[],t:number,c:Cinema,energy=0,total=0,loop=false):Stroke[]{
 const cycle=(period:number)=>loop&&total?TAU*t/total*Math.max(1,Math.round(total*c.speed/period)):TAU*t*c.speed/period;
 if(!c.living)return strokes;
 return strokes.map(s=>{if(!s.life?.length)return s;return {...s,points:s.points.map(p=>{let x=p.x,y=p.y;for(const l of s.life!){const gain=l.amount*c.intensity*(1+energy*c.reactivity*.75),phase=l.phase,dx=x-l.x,dy=y-l.y,w=Math.sin(cycle(4)+phase);switch(l.kind){
 case'breathe':x+=dx*.035*w*gain;y+=dy*.035*w*gain;break;
 case'float':x+=gain*13*Math.sin(cycle(7)+phase);y+=gain*18*Math.sin(cycle(4)+phase);break;
 case'flutter':x+=dx*.12*Math.sin(cycle(1.7)+phase)*gain;y+=gain*6*Math.sin(cycle(3));break;
 case'sway':x+=dy*.09*w*gain;break;
 case'spin':{const a=.15*w*gain;x=l.x+dx*Math.cos(a)-dy*Math.sin(a);y=l.y+dx*Math.sin(a)+dy*Math.cos(a);break}
 case'ripple':y+=gain*7*Math.sin(dx*.035+cycle(3)+phase);break;
 }}return{x,y}})}});
}
export function worldAt(p:Project,segments:Segment[],t:number,energy=0){const raw=atTime(p,segments,t),total=segments.reduce((n,s)=>n+s.duration,0)||4,c=cinemaOf(p);return{...raw,strokes:animateStrokes(raw.strokes,t,c,energy,total,p.loop),camera:cameraAt(p,segments,t)}}
const f=(n:number)=>n.toFixed(2);
export function atmosphereMarks(c:Cinema,t:number,energy=0,total=0,loop=false):Mark[]{
 if(c.atmosphere==='none')return[];const count=c.atmosphere==='mist'?7:Math.round(12+c.intensity*26),marks:Mark[]=[];
 for(let i=0;i<count;i++){const phase=hash(i+34)*TAU,period=loop&&total?TAU*Math.max(1,Math.round(total*c.speed/(7+hash(i)*9)))/total:TAU*c.speed/(7+hash(i)*9),a=t*period+phase,x=hash(i+1)*800+Math.sin(a)*35,y=hash(i+12)*800+Math.cos(a)*42,r=(c.atmosphere==='mist'?35+hash(i+72)*85:1.6+hash(i+72)*5.5)*(1+energy*c.reactivity*.8),color=PIGMENTS[i%3],opacity=(.12+.32*hash(i+40))*c.intensity*(.65+.35*Math.sin(a)**2);
 let d='';switch(c.atmosphere){case'mist':d=`M${f(x-r)} ${f(y)}c0 ${f(-r*.64)} ${f(r*2)} ${f(-r*.64)} ${f(r*2)} 0s${f(-r*2)} ${f(r*.64)} ${f(-r*2)} 0Z`;break;case'petals':d=`M${f(x-r)} ${f(y)}Q${f(x)} ${f(y-r*2)} ${f(x+r)} ${f(y)}Q${f(x)} ${f(y+r*.8)} ${f(x-r)} ${f(y)}Z`;break;case'stars':d=`M${f(x)} ${f(y-r*1.6)}L${f(x+r*.35)} ${f(y-r*.35)}L${f(x+r)} ${f(y)}L${f(x+r*.35)} ${f(y+r*.35)}L${f(x)} ${f(y+r*1.6)}L${f(x-r*.35)} ${f(y+r*.35)}L${f(x-r)} ${f(y)}L${f(x-r*.35)} ${f(y-r*.35)}Z`;break;default:d=`M${f(x-r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(r*2)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-r*2)} 0Z`}
 marks.push({d,fill:color,opacity:c.atmosphere==='mist'?opacity*.18:opacity,kind:'wash'});
 }return marks;
}
export function zoomCamera(c:Camera,scale:number,anchor:Point):Camera{const zoom=clamp(c.zoom*scale,.03,12),ratio=c.zoom/zoom;return{x:anchor.x+(c.x-anchor.x)*ratio,y:anchor.y+(c.y-anchor.y)*ratio,zoom}}
