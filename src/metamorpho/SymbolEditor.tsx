import {useState,useRef,type PointerEvent} from 'react';
import {type Stroke,type Point,bounds} from './engine';
export function readSvg(source:string):Stroke[]{
 if(source.length>500000)throw Error('SVG trop volumineux (500 Ko maximum).');
 const doc=new DOMParser().parseFromString(source,'image/svg+xml'),root=doc.documentElement;
 if(root.localName!=='svg'||doc.querySelector('parsererror'))throw Error('Code SVG invalide.');
 const ns='http://www.w3.org/2000/svg',host=document.createElementNS(ns,'svg');
 host.style.cssText='position:fixed;left:-10000px;top:0;width:300px;height:300px;pointer-events:none';
 const allowed=new Set(['svg','g','path','line','polyline','polygon','rect','circle','ellipse']);
 const attrs=['d','x','y','x1','y1','x2','y2','cx','cy','r','rx','ry','width','height','points','transform','viewBox'];
 function copy(el:Element):SVGElement|null{if(!allowed.has(el.localName))return null;const out=document.createElementNS(ns,el.localName);for(const a of attrs){const v=el.getAttribute(a);if(v!==null)out.setAttribute(a,v)}for(const c of Array.from(el.children)){const n=copy(c);if(n)out.append(n)}return out}
 const clean=copy(root)!;host.append(clean);document.body.append(host);
 try{const result:Stroke[]=[];const base=host.getScreenCTM()?.inverse();for(const el of Array.from(clean.querySelectorAll('path,line,polyline,polygon,rect,circle,ellipse')).slice(0,200)){
 const parts=el.localName==='path'?(el.getAttribute('d')??'').match(/[Mm][^Mm]*/g)??[]:[null];
 for(const part of parts){let geom=el as SVGGeometryElement;if(part!==null){geom=document.createElementNS(ns,'path');geom.setAttribute('d',part);el.parentNode!.insertBefore(geom,el);const t=el.getAttribute('transform');if(t)geom.setAttribute('transform',t)}
 try{const len=geom.getTotalLength(),matrix=geom.getScreenCTM();if(!Number.isFinite(len)||len<.01||!matrix||!base)continue;const n=Math.min(250,Math.max(8,Math.ceil(len/2))),points:Point[]=[];for(let i=0;i<=n;i++){const p=geom.getPointAtLength(len*i/n).matrixTransform(matrix).matrixTransform(base);points.push({x:p.x,y:p.y})}result.push({points,closed:part!==null?/[zZ]\s*$/.test(part):['circle','ellipse','rect','polygon'].includes(el.localName)})}finally{if(part!==null)geom.remove()}
 }}
 if(!result.length)throw Error('Aucun tracé vectoriel compatible.');const b=bounds(result),scale=180/Math.max(b.w,b.h,1);return result.map(s=>({...s,points:s.points.map(p=>({x:(p.x-b.x)*scale,y:(p.y-b.y)*scale}))}));
 }finally{host.remove()}
}
export function SymbolEditor({onSave}:{onSave:(name:string,strokes:Stroke[])=>void}){
 const [mode,setMode]=useState<'file'|'code'|'draw'>('file'),[name,setName]=useState(''),[code,setCode]=useState(''),[strokes,setStrokes]=useState<Stroke[]>([]),[error,setError]=useState(''),[eraser,setEraser]=useState(false),[history,setHistory]=useState<Stroke[][]>([]);const active=useRef(false);
 function parse(s:string){try{setStrokes(readSvg(s));setError('')}catch(e){setStrokes([]);setError(String(e))}}
 function point(e:PointerEvent<SVGSVGElement>){const m=e.currentTarget.getScreenCTM();const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m!.inverse());return {x:p.x,y:p.y}}
 function down(e:PointerEvent<SVGSVGElement>){e.currentTarget.setPointerCapture(e.pointerId);active.current=true;setHistory(h=>[...h,strokes]);const p=point(e);if(eraser)setStrokes(s=>s.filter(t=>!t.points.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<12)));else setStrokes(s=>[...s,{points:[p,p]}])}
 function move(e:PointerEvent<SVGSVGElement>){if(!active.current)return;const p=point(e);setStrokes(s=>eraser?s.filter(t=>!t.points.some(q=>Math.hypot(q.x-p.x,q.y-p.y)<12)):s.map((t,i)=>i===s.length-1?{...t,points:[...t.points,p]}:t))}
 const b=bounds(strokes);return <div className="symbol-editor"><div className="mo-library-tabs">{(['file','code','draw'] as const).map(m=><button key={m} aria-pressed={mode===m} onClick={()=>{setMode(m);setStrokes([]);setError('');setHistory([])}}>{m==='file'?'Fichier SVG':m==='code'?'Code SVG':'Dessiner'}</button>)}</div>
 <input className="mo-search" placeholder="Nom du symbole" value={name} onChange={e=>setName(e.target.value)}/>
 {mode==='file'&&<input type="file" accept=".svg,image/svg+xml" onChange={async e=>{const f=e.target.files?.[0];if(f){setName(f.name.replace(/\.svg$/i,''));parse(await f.text())}}}/>}
 {mode==='code'&&<><textarea rows={5} value={code} placeholder="<svg>…</svg>" onChange={e=>{setCode(e.target.value);parse(e.target.value)}}/></>}
 {mode==='draw'&&<div className="mo-library-tabs"><button aria-pressed={!eraser} onClick={()=>setEraser(false)}>Crayon</button><button aria-pressed={eraser} onClick={()=>setEraser(true)}>Gomme</button><button disabled={!history.length} onClick={()=>{setStrokes(history.at(-1)??[]);setHistory(h=>h.slice(0,-1))}}>Annuler</button><button onClick={()=>{setHistory(h=>[...h,strokes]);setStrokes([])}}>Effacer</button></div>}
 <svg style={{width:'100%',height:240,background:'white',border:'1px solid #bbb',borderRadius:12,touchAction:'none'}} viewBox={mode==='draw'?'0 0 300 240':strokes.length?`${b.x-12} ${b.y-12} ${b.w+24} ${b.h+24}`:'0 0 300 240'} onPointerDown={mode==='draw'?down:undefined} onPointerMove={mode==='draw'?move:undefined} onPointerUp={()=>{active.current=false}} onPointerCancel={()=>{active.current=false}}>{strokes.map((s,i)=><polyline key={i} points={s.points.map(p=>p.x+','+p.y).join(' ')} fill="none" stroke="black" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>)}</svg>
 {error&&<p role="alert">{error}</p>}<button disabled={!strokes.length||!!error} onClick={()=>onSave(name.trim()||'Mon dessin',strokes)}>Enregistrer dans Mes symboles</button></div>
}
