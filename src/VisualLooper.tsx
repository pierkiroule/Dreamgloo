import React,{useEffect,useRef,useState} from 'react';
import {type Project,uid} from './engine';
import {NodeView} from './SceneNode';
import {childrenAt,nodeAt,masterDuration,cycleDuration,durationOptions,normalizeGesture,updateNodeLoops,type VisualLoop} from './loops';
import {MAX_PINS,nearestPin,removePin,updateRig,type PinKind} from './rig';
import {referenceBounds} from './transform';
import {detachReference,decomposeAt,groupAt} from './fractal';

const nameOf=(p:Project,ref:string)=>p.symbols.find(s=>s.id===ref)?.name??p.fragments.find(f=>f.id===ref)?.name??'Objet';
const seconds=(v:number)=>Number(v.toFixed(2)).toLocaleString('fr-FR')+' s';
const legacyNames={sway:'Balancer',breathe:'Respirer',vibrate:'Vibrer',turn:'Tourner'};
type Capture={id:number;path:string[];pinId:string;matrix:DOMMatrix;start:number;duration:number;points:{t:number;x:number;y:number}[]};
export function VisualLooper({p,onChange,onCompose,onEdit,initialPath=[]}:{p:Project;onChange:(p:Project)=>void;onCompose:()=>void;onEdit:(path:string[])=>void;initialPath?:string[]}){
 const master=masterDuration(p),[scope,setScope]=useState<string[]>(initialPath.slice(0,-1)),[selected,setSelected]=useState<string[]>(initialPath),[playing,setPlaying]=useState(false),[time,setTime]=useState(0),[placing,setPlacing]=useState(false),[duration,setDuration]=useState(4),[pinId,setPinId]=useState(''),[draft,setDraft]=useState<{key:string;pinId:string;x:number;y:number}>(),[note,setNote]=useState(''),[grouping,setGrouping]=useState(false),[members,setMembers]=useState<string[]>([]);
 const capture=useRef<Capture|null>(null),clock=useRef(0),tap=useRef({key:'',t:0});
 const node=nodeAt(p,selected),key=JSON.stringify(selected),def=p.symbols.find(s=>s.id===node?.ref),canEnter=!!def?.children.length;
 const pins=node?.rig?.pins??[],pin=pins.find(q=>q.id===pinId),track=node?.loops?.find(l=>l.kind==='pin'&&l.pinId===pinId);
 const cycle=cycleDuration(master,track?.duration??duration),options=durationOptions(master),scopeNodes=childrenAt(p,scope);
 useEffect(()=>{if(!playing)return;let raf=0;const start=performance.now()-clock.current*1000;const tick=(now:number)=>{clock.current=((now-start)/1000)%master;setTime(clock.current);raf=requestAnimationFrame(tick)};raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf)},[playing,master]);
 function stop(){setPlaying(false);clock.current=0;setTime(0)}
 function select(path:string[]){stop();setSelected(path);setPinId('');setPlacing(false);setNote('')}
 function enter(path=selected){if(!childrenAt(p,path).length)return;setScope(path);select([]);setGrouping(false);setMembers([])}
 function goBack(){setScope(scope.slice(0,-1));select(scope);setGrouping(false);setMembers([])}
 function saveLoops(loops:VisualLoop[],path=selected){onChange(updateNodeLoops(p,path,loops))}
 function matrixFor(svg:SVGSVGElement){
  const el=Array.from(svg.querySelectorAll<SVGGElement>('[data-loop-path]')).find(el=>el.getAttribute('data-loop-path')===key);
  return el?.getScreenCTM()?.inverse();
 }
 function choose(path:string[]){if(grouping){const id=path.at(-1)!;setMembers(v=>v.includes(id)?v.filter(x=>x!==id):[...v,id]);return}select(path)}
 function pointerDown(e:React.PointerEvent<SVGSVGElement>){
  if(e.button!==0||capture.current)return;
  const target=e.target as Element,hit=target.closest('[data-rig-pin]')?.getAttribute('data-rig-pin');
  if(hit&&!playing&&node){
   setPinId(hit);setPlacing(false);setNote('');
   const selectedPin=pins.find(q=>q.id===hit);if(!selectedPin||selectedPin.kind==='anchor')return;
   const matrix=matrixFor(e.currentTarget);if(!matrix)return;
   const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix),l=node.loops?.find(l=>l.kind==='pin'&&l.pinId===hit);
   capture.current={id:e.pointerId,path:selected,pinId:hit,matrix,start:performance.now(),duration:cycleDuration(master,l?.duration??duration),points:[{t:0,x:pt.x,y:pt.y}]};e.currentTarget.setPointerCapture(e.pointerId);return;
  }
  if(placing&&!playing&&node){
   const matrix=matrixFor(e.currentTarget),box=referenceBounds(p,node.ref);if(!matrix||!box)return;
   const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix);
   if(pt.x<box.x||pt.x>box.x+box.w||pt.y<box.y||pt.y>box.y+box.h){setNote('Pose le point dans le cadre de l’objet.');return}
   if(pins.length>=MAX_PINS){setNote('24 points maximum par objet.');return}
   if(pins.some(q=>Math.hypot(q.x-pt.x,q.y-pt.y)<Math.max(.01,Math.max(box.w,box.h)*.01))){setNote('Choisis un point un peu plus éloigné.');return}
   const id=uid();onChange(updateRig(p,selected,{pins:[...pins,{id,x:pt.x,y:pt.y,kind:'mobile'}]}));setPinId(id);setNote('Tire ce point pour enregistrer son mouvement.');return;
  }
  const el=target.closest('[data-loop-path]'),path=el?JSON.parse(el.getAttribute('data-loop-path')!) as string[]:[];
  if(path.length<=scope.length||!scope.every((id,i)=>id===path[i]))return;
  const next=path.slice(0,scope.length+1),k=JSON.stringify(next),now=performance.now();
  if(!grouping&&tap.current.key===k&&now-tap.current.t<380&&childrenAt(p,next).length){tap.current={key:'',t:0};enter(next)}
  else{tap.current={key:k,t:now};choose(next)}
 }
 function pointerMove(e:React.PointerEvent<SVGSVGElement>){
  const g=capture.current;if(!g||g.id!==e.pointerId)return;
  const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(g.matrix),t=performance.now()-g.start;
  if(t-g.points.at(-1)!.t<12||g.points.length>=600)return;
  g.points.push({t,x:pt.x,y:pt.y});
  setDraft({key:JSON.stringify(g.path),pinId:g.pinId,x:pt.x-g.points[0].x,y:pt.y-g.points[0].y});
 }
 function finish(e:React.PointerEvent<SVGSVGElement>,cancel=false){
  const g=capture.current;if(!g||g.id!==e.pointerId)return;
  capture.current=null;setDraft(undefined);
  if(cancel)return;
  const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(g.matrix);
  g.points.push({t:Math.max(g.points.at(-1)!.t+1,performance.now()-g.start),x:pt.x,y:pt.y});
  const samples=normalizeGesture(g.points),target=nodeAt(p,g.path);
  if(!target||!samples.some(s=>Math.hypot(s.x,s.y)>.8))return;
  const old=target.loops?.find(l=>l.kind==='pin'&&l.pinId===g.pinId);
  saveLoops([...(target.loops??[]).filter(l=>l.kind!=='pin'||l.pinId!==g.pinId),{id:old?.id??uid(),kind:'pin',pinId:g.pinId,enabled:true,duration:g.duration,samples}],g.path);
  setNote('Mouvement enregistré. Appuie sur Jouer pour le voir.');
 }
 function changeKind(kind:PinKind){if(!pin)return;
  const previous=pins.slice(0,pins.findIndex(q=>q.id===pin.id)),parent=kind==='joint'?nearestPin(previous,pin):undefined;
  if(kind==='joint'&&!parent){setNote('Pose d’abord un point auquel articuler celui-ci.');return}
  if(kind==='anchor'&&track&&!confirm('Fixer ce point et supprimer son mouvement ?'))return;
  onChange(updateRig(p,selected,{pins:pins.map(q=>q.id===pin.id?{id:q.id,x:q.x,y:q.y,kind,...(parent?{parentId:parent.id}:{})}:q)}));setNote('');
 }
 function changeDuration(value:number){setDuration(value);if(node&&track)saveLoops((node.loops??[]).map(l=>l.id===track.id?{...l,duration:value}:l))}
 function toggleGroup(){stop();setPlacing(false);setGrouping(!grouping);setMembers([]);setPinId('');setNote('')}
 function groupSelected(){const result=groupAt(p,scope,members);if(result.project===p){setNote('Ce niveau ne permet pas de grouper ces éléments.');return}onChange(result.project);setGrouping(false);setMembers([]);select(result.path)}
 function detach(){const next=detachReference(p,selected);if(next!==p){onChange(next);setNote('Copie indépendante créée. Tu peux modifier cette branche sans changer les autres.')}else setNote('Impossible de délier cet élément.')}
 function decompose(){const next=decomposeAt(p,selected);if(next===p){setNote('Cette structure porte des points, des boucles ou un masque parent : conserve-la, ou retire les points du parent avant de décomposer.');return}onChange(next);select([]);setNote('Éléments décomposés à ce niveau. L’original reste dans la collection.')}
 const legacy=node?.loops?.filter(l=>l.kind!=='pin')??[];
 return <section className="visual-looper rig-workspace">
  <div className="heading compact"><h1>Donne vie à tes images.</h1></div>
  {!p.scene.length?<><p>Compose ta première scène avant de l’animer.</p><button className="primary" onClick={onCompose}>Composer</button></>:<>
  <div className="rig-play"><button disabled={!!draft} className="primary" onClick={()=>{if(playing)stop();else{setPlacing(false);setGrouping(false);setPlaying(true)}}}>{playing?'■ Modifier':'▶ Jouer'}</button><label>Scène <select aria-label="Cycle maître" value={master} disabled={!!draft} onChange={e=>{stop();onChange({...p,loopDuration:+e.target.value})}}>{Array.from({length:60},(_,i)=><option key={i+1} value={i+1}>{i+1} s</option>)}</select></label><div className="loop-progress"><div style={{width:(time/master*100)+'%'}}/></div></div>
  <div className="stage loop-stage"><svg viewBox="0 0 800 520" aria-label="Scène animée" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={e=>finish(e)} onPointerCancel={e=>finish(e,true)} onLostPointerCapture={e=>finish(e,true)}>{[...p.scene].sort((a,b)=>a.depth-b.depth).map(n=><NodeView key={n.id} p={p} node={n} animation={{time,selection:key,editing:!playing,activePin:pinId,draft}}/>)}</svg></div>
  <div className="rig-crumb"><button disabled={!scope.length||!!draft} onClick={goBack} aria-label="Remonter d’un niveau">←</button><span>Scène{scope.map((_,i)=>{const n=nodeAt(p,scope.slice(0,i+1));return n?' / '+nameOf(p,n.ref):''})}</span>{canEnter&&<button disabled={playing||grouping||!!draft} onClick={()=>enter()}>Entrer ↳</button>}</div>
  <div className="loop-objects">{scopeNodes.map(n=><button key={n.id} disabled={!!draft} className={(grouping?members.includes(n.id):selected.at(-1)===n.id)?'chosen':''} aria-pressed={grouping?members.includes(n.id):selected.at(-1)===n.id} onClick={()=>choose([...scope,n.id])}>{nameOf(p,n.ref)}{n.rig?.pins.length?' · '+n.rig.pins.length+' ●':''}</button>)}</div>
  {scopeNodes.length>1&&<div className="rig-group"><button disabled={playing||!!draft} className={grouping?'chosen':''} onClick={toggleGroup}>{grouping?'Annuler':'⧉ Grouper'}</button>{grouping&&<button className="primary" disabled={members.length<2} onClick={groupSelected}>Créer une invention ({members.length})</button>}</div>}
  {grouping?<p className="subtle">Choisis les éléments à réunir, puis crée leur nouvelle invention.</p>:node&&!playing?<div className="loop-panel rig-panel">
   <div className="rig-heading"><h2>{nameOf(p,node.ref)}</h2><button className={placing?'chosen':'primary'} disabled={!!draft} aria-pressed={placing} onClick={()=>{setPlacing(!placing);setNote(placing?'':'Touche l’image pour poser les points.')}}>{placing?'✓ Terminer':'＋ Points'}</button></div>
   <p className="subtle">{placing?'Pose tes points sur l’image.':pins.length?'Tire un point pour animer la matière.':'Pose un point, puis tire-le pour enregistrer son mouvement.'}</p>
   <label className="loop-duration">Cycle du point <select value={cycle} disabled={!!draft} onChange={e=>changeDuration(+e.target.value)}>{Array.from(new Set([...options,cycle])).sort((a,b)=>b-a).map(d=><option key={d} value={d}>{seconds(d)}</option>)}</select></label>
   {pins.length>0&&<div className="rig-pin-list" aria-label="Points de l’objet">{pins.map((q,i)=><button key={q.id} disabled={!!draft} className={q.id===pinId?'chosen':''} aria-label={'Point '+(i+1)+' '+q.kind} onClick={()=>{setPinId(q.id);setPlacing(false)}}><span className={'pin-dot '+q.kind}/>{i+1}</button>)}</div>}
   {pin&&<div className="rig-pin-actions"><button disabled={!!draft} className={pin.kind==='mobile'?'chosen':''} onClick={()=>changeKind('mobile')}>Mobile</button><button disabled={!!draft} className={pin.kind==='anchor'?'chosen':''} onClick={()=>changeKind('anchor')}>Ancre</button><button disabled={!!draft} className={pin.kind==='joint'?'chosen':''} onClick={()=>changeKind('joint')}>Articulation</button>{track&&<button disabled={!!draft} onClick={()=>saveLoops((node.loops??[]).map(l=>l.id===track.id?{...l,enabled:!l.enabled}:l))}>{track.enabled?'Muet':'Activer'}</button>}<button disabled={!!draft} aria-label="Effacer le point et son mouvement" onClick={()=>{onChange(updateRig(p,selected,{pins:removePin(pins,pin.id)}));setPinId('')}}>×</button></div>}
   <details className="rig-details"><summary>Modifier la matière</summary><div className="rig-pin-actions"><button disabled={!!draft} onClick={detach}>Délier une copie</button><button disabled={!!draft} onClick={()=>onEdit(selected)}>{def&&!def.crop?'Redécouper':'Retoucher'}</button>{def&&<button disabled={!!draft} onClick={decompose}>{def.crop?'Restaurer la source':'Décomposer'}</button>}</div>{scope.length>0&&<p className="subtle">Les modifications sont partagées entre les copies liées. Délier isole la branche sélectionnée.</p>}</details>
   {legacy.length>0&&<details className="rig-details"><summary>Anciennes animations ({legacy.length})</summary>{legacy.map(l=><div className="loop-track" key={l.id}><strong>{l.kind==='gesture'?'Geste':l.kind==='oscillator'?legacyNames[l.preset]:'Point'}</strong><button onClick={()=>saveLoops((node.loops??[]).map(x=>x.id===l.id?{...x,enabled:!x.enabled}:x))}>{l.enabled?'Muet':'Activer'}</button><button aria-label="Supprimer l’ancienne boucle" onClick={()=>saveLoops((node.loops??[]).filter(x=>x.id!==l.id))}>×</button></div>)}</details>}
  </div>:!playing?<p className="subtle">Touche une image. Double-tap pour entrer dans une invention.</p>:null}
  {note&&<p className="rig-status" role="status">{note}</p>}
  </>}
 </section>
}
