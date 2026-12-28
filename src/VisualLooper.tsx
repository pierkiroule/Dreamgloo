import React,{useEffect,useRef,useState} from 'react';
import {type Project,uid} from './engine';
import {NodeView} from './SceneNode';
import {childrenAt,nodeAt,masterDuration,cycleDuration,durationOptions,normalizeGesture,oscillator,updateNodeLoops,type OscillatorKind,type VisualLoop} from './loops';

const labels:Record<OscillatorKind,string>={sway:'Balancer',breathe:'Respirer',vibrate:'Vibrer',turn:'Tourner'};
const nameOf=(p:Project,ref:string)=>p.symbols.find(s=>s.id===ref)?.name??p.fragments.find(f=>f.id===ref)?.name??'Objet';
const seconds=(v:number)=>Number(v.toFixed(2)).toLocaleString('fr-FR')+' s';
type Capture={id:number;path:string[];matrix:DOMMatrix;start:number;duration:number;points:{t:number;x:number;y:number}[]};
export function VisualLooper({p,onChange,onCompose}:{p:Project;onChange:(p:Project)=>void;onCompose:()=>void}){
 const master=masterDuration(p),[scope,setScope]=useState<string[]>([]),[selected,setSelected]=useState<string[]>([]),[playing,setPlaying]=useState(true),[time,setTime]=useState(0),[armed,setArmed]=useState(false),[duration,setDuration]=useState(4),[draft,setDraft]=useState<{key:string;x:number;y:number}>(),[note,setNote]=useState('');
 const capture=useRef<Capture|null>(null),clock=useRef(0),tap=useRef({key:'',t:0});
 const node=nodeAt(p,selected),key=JSON.stringify(selected),canEnter=!!node&&!!p.symbols.find(s=>s.id===node.ref)?.children.length;
 const cycle=cycleDuration(master,duration),options=durationOptions(master);
 useEffect(()=>{if(!playing||armed)return;let raf=0;const start=performance.now()-clock.current*1000;const tick=(now:number)=>{clock.current=((now-start)/1000)%master;setTime(clock.current);raf=requestAnimationFrame(tick)};raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf)},[playing,armed,master]);
 function jumpToZero(){clock.current=0;setTime(0)}
 function select(path:string[]){setSelected(path);setArmed(false);setNote('')}
 function enter(path=selected){if(!nodeAt(p,path)||!childrenAt(p,path).length)return;setScope(path);select([])}
 function goBack(){setScope(scope.slice(0,-1));select(scope)}
 function saveLoops(loops:VisualLoop[],path=selected){
  if(loops.length>100){setNote('Maximum 100 boucles par élément.');return}
  onChange(updateNodeLoops(p,path,loops));
 }
 function addOsc(preset:OscillatorKind){if(!node)return;saveLoops([...(node.loops??[]),oscillator(uid(),cycle,preset)]);setNote('');setPlaying(true)}
 function arm(){if(!node)return;setArmed(!armed);setPlaying(false);jumpToZero();setNote(armed?'':'Glisse l’objet sélectionné. Relâche pour créer sa boucle aller-retour.')}
 function pointerDown(e:React.PointerEvent<SVGSVGElement>){
  if(e.button!==0||capture.current)return;
  const target=(e.target as Element).closest('[data-loop-path]');
  const path=target?JSON.parse(target.getAttribute('data-loop-path')!) as string[]:[];
  if(armed&&node){
   if(path.slice(0,selected.length).join('/')!==selected.join('/'))return;
   const el=Array.from(e.currentTarget.querySelectorAll<SVGGElement>('[data-loop-path]')).find(el=>el.getAttribute('data-loop-path')===key);
   const matrix=(el?.parentElement as unknown as SVGGraphicsElement)?.getScreenCTM();if(!matrix)return;
   const inverse=matrix.inverse(),pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(inverse);
   capture.current={id:e.pointerId,path:selected,matrix:inverse,start:performance.now(),duration:cycle,points:[{t:0,x:pt.x,y:pt.y}]};e.currentTarget.setPointerCapture(e.pointerId);return;
  }
  if(path.length<=scope.length||!scope.every((id,i)=>id===path[i]))return;
  const next=path.slice(0,scope.length+1),nextKey=JSON.stringify(next),now=performance.now();
  if(tap.current.key===nextKey&&now-tap.current.t<380){tap.current={key:'',t:0};if(childrenAt(p,next).length)enter(next);else select(next)}
  else{tap.current={key:nextKey,t:now};select(next)}
 }
 function pointerMove(e:React.PointerEvent<SVGSVGElement>){
  const g=capture.current;if(!g||g.id!==e.pointerId)return;
  const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(g.matrix),t=performance.now()-g.start;
  if(t-g.points.at(-1)!.t<12)return;
  if(g.points.length>=600)return;
  g.points.push({t,x:pt.x,y:pt.y});
  setDraft({key:JSON.stringify(g.path),x:pt.x-g.points[0].x,y:pt.y-g.points[0].y});
 }
 function finish(e:React.PointerEvent<SVGSVGElement>,cancel=false){
  const g=capture.current;if(!g||g.id!==e.pointerId)return;
  capture.current=null;setDraft(undefined);setArmed(false);
  if(cancel){setNote('Geste annulé.');return}
  const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(g.matrix);
  g.points.push({t:Math.max(g.points.at(-1)!.t+1,performance.now()-g.start),x:pt.x,y:pt.y});
  const samples=normalizeGesture(g.points),target=nodeAt(p,g.path);
  if(!target||!samples.some(s=>Math.hypot(s.x,s.y)>1)){setNote('Geste trop court.');return}
  saveLoops([...(target.loops??[]),{id:uid(),kind:'gesture',enabled:true,duration:g.duration,samples}],g.path);
  jumpToZero();setPlaying(true);setNote('Geste enregistré. Il revient automatiquement à son point de départ.');
 }
 function changeLoop(id:string,patch:Partial<Pick<VisualLoop,'duration'|'enabled'>>){if(node)saveLoops((node.loops??[]).map(l=>l.id===id?{...l,...patch}:l))}
 const scopeNodes=childrenAt(p,scope);
 return <section className="visual-looper">
  <div className="heading compact"><h1>Donne vie à l’impossible.</h1><p>Cut. Stick. Loop. Forever.</p></div>
  {!p.scene.length?<><p>Compose ta première scène avant de l’animer.</p><button className="primary" onClick={onCompose}>Composer</button></>:<>
  <div className="loop-clock"><label>Cycle maître <strong>{master} s</strong><input type="range" min="1" max="60" step="1" value={master} disabled={armed} onChange={e=>{jumpToZero();onChange({...p,loopDuration:+e.target.value})}}/></label><button disabled={armed} className="primary" onClick={()=>setPlaying(!playing)}>{playing?'Ⅱ Pause':'▶ Loop'}</button><button disabled={armed} onClick={()=>{setPlaying(false);jumpToZero()}}>↶ Début</button></div>
  <div className="loop-progress"><div style={{width:(time/master*100)+'%'}}/></div>
  <div className="stage loop-stage"><svg viewBox="0 0 800 520" aria-label="Scène animée" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={e=>finish(e)} onPointerCancel={e=>finish(e,true)} onLostPointerCapture={e=>finish(e,true)}>{[...p.scene].sort((a,b)=>a.depth-b.depth).map(n=><NodeView key={n.id} p={p} node={n} animation={{time,selection:key,draft}}/>)}</svg></div>
  <div className="loop-level"><button disabled={!scope.length||armed} onClick={goBack}>← Remonter</button><span>Scène{scope.map((_,i)=>{const n=nodeAt(p,scope.slice(0,i+1));return n?' / '+nameOf(p,n.ref):''})}</span>{canEnter&&<button disabled={armed} onClick={()=>enter()}>Entrer ↳</button>}</div>
  <div className="loop-objects">{scopeNodes.map(n=><button key={n.id} disabled={armed} className={selected.at(-1)===n.id?'chosen':''} aria-pressed={selected.at(-1)===n.id} onClick={()=>select([...scope,n.id])}>{nameOf(p,n.ref)}{n.loops?.length?' · '+n.loops.length:''}</button>)}</div>
  {node?<div className="loop-panel"><h2>{nameOf(p,node.ref)}</h2>{scope.length>0&&<p className="subtle">Cette animation est partagée par toutes les copies de l’invention parente.</p>}
   <label className="loop-duration">Durée du cycle <select value={cycle} disabled={armed} onChange={e=>setDuration(+e.target.value)}>{Array.from(new Set([...options,cycle])).sort((a,b)=>b-a).map(d=><option key={d} value={d}>{seconds(d)} · {Math.round(master/d)}×</option>)}</select></label>
   <div className="loop-tools"><button className={armed?'rec active':'rec'} onClick={arm} disabled={!!draft}>{armed?'● Annuler REC':'● REC · Geste'}</button>{(Object.keys(labels) as OscillatorKind[]).map(k=><button disabled={armed} key={k} onClick={()=>addOsc(k)}>{labels[k]} +</button>)}</div>
   {note&&<p className="subtle" role="status">{note}</p>}
   <h3>Boucles ({node.loops?.length??0})</h3>
   {(node.loops??[]).map(l=><div className="loop-track" key={l.id}><strong>{l.kind==='gesture'?'Geste':labels[l.preset]}</strong><select aria-label="Durée de la boucle" disabled={armed} value={cycleDuration(master,l.duration)} onChange={e=>changeLoop(l.id,{duration:+e.target.value})}>{Array.from(new Set([...options,cycleDuration(master,l.duration)])).sort((a,b)=>b-a).map(d=><option key={d} value={d}>{seconds(d)}</option>)}</select><button disabled={armed} aria-pressed={l.enabled} className={l.enabled?'chosen':''} onClick={()=>changeLoop(l.id,{enabled:!l.enabled})}>{l.enabled?'Activée':'Muette'}</button><button disabled={armed} aria-label="Supprimer la boucle" onClick={()=>saveLoops((node.loops??[]).filter(x=>x.id!==l.id))}>×</button></div>)}
   {!node.loops?.length&&<p className="subtle">Enregistre un geste ou ajoute un oscillateur. Tu peux superposer plusieurs boucles.</p>}
  </div>:<p className="subtle">Touche un objet pour l’animer. Double-tap pour entrer dans une invention.</p>}
  </>}
 </section>
}
