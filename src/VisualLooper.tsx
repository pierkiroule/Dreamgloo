import React,{useEffect,useRef,useState} from 'react';
import {type Project,type Point,uid} from './engine';
import {NodeView} from './SceneNode';
import {childrenAt,nodeAt,masterDuration,cycleDuration,durationOptions,normalizeGesture,updateNodeLoops,type VisualLoop} from './loops';
import {MAX_PINS,nearestPin,removePin,updateRig,type PinKind,type Pin} from './rig';
import {referenceBounds} from './transform';
import {detachReference,decomposeAt,groupAt} from './fractal';
import {RigOverlay} from './RigOverlay';
import {applyMatrix,invertMatrix,rigMatrix,sceneBox,focusBox,insideBox,jointGesture,jointDelta,type Matrix,type JointGesture} from './rigInteraction';

const nameOf=(p:Project,ref:string)=>p.symbols.find(s=>s.id===ref)?.name??p.fragments.find(f=>f.id===ref)?.name??'Objet';
const seconds=(v:number)=>Number(v.toFixed(2)).toLocaleString('fr-FR')+' s';
const legacyNames={sway:'Balancer',breathe:'Respirer',vibrate:'Vibrer',turn:'Tourner'};
type Capture={id:number;path:string[];pinId:string;matrix:Matrix;screen:DOMMatrix;origin:Point;screenStart:Point;start:number;duration:number;points:{t:number;x:number;y:number}[];newPin?:Pin;placeOnly:boolean;moved:boolean;joint?:JointGesture};
export function VisualLooper({p,onChange,onCompose,onEdit,initialPath=[]}:{p:Project;onChange:(p:Project)=>void;onCompose:()=>void;onEdit:(path:string[])=>void;initialPath?:string[]}){
 const master=masterDuration(p),[scope,setScope]=useState<string[]>(nodeAt(p,initialPath)?initialPath.slice(0,-1):[]),[selected,setSelected]=useState<string[]>(nodeAt(p,initialPath)?initialPath:[]),[playing,setPlaying]=useState(false),[time,setTime]=useState(0),[placing,setPlacing]=useState(false),[duration,setDuration]=useState(4),[pinId,setPinId]=useState(''),[draft,setDraft]=useState<{key:string;pinId:string;x:number;y:number;newPin?:Pin}>(),[focus,setFocus]=useState(false),[note,setNote]=useState(''),[grouping,setGrouping]=useState(false),[members,setMembers]=useState<string[]>([]);
 const capture=useRef<Capture|null>(null),clock=useRef(0),tap=useRef({key:'',t:0});
 const node=nodeAt(p,selected),key=JSON.stringify(selected),def=p.symbols.find(s=>s.id===node?.ref),canEnter=!!def?.children.length;
 const pins=node?.rig?.pins??[],pin=pins.find(q=>q.id===pinId),track=node?.loops?.find(l=>l.kind==='pin'&&l.pinId===pinId);
 const focusPath=focus&&node?selected:scope,focusBounds=focusPath.length?sceneBox(p,focusPath):null,view=focusBounds?focusBox(focusBounds):{x:0,y:0,w:800,h:520};
 const overlayNode=node&&draft?.newPin?{...node,rig:{pins:[...pins,draft.newPin]}}:node;
 const cycle=cycleDuration(master,track?.duration??duration),options=durationOptions(master),scopeNodes=childrenAt(p,scope);
 useEffect(()=>{if(!playing)return;let raf=0;const start=performance.now()-clock.current*1000;const tick=(now:number)=>{clock.current=((now-start)/1000)%master;setTime(clock.current);raf=requestAnimationFrame(tick)};raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf)},[playing,master]);
 function stop(){setPlaying(false);clock.current=0;setTime(0)}
 function select(path:string[]){stop();setSelected(path);setPinId('');setPlacing(false);setFocus(false);setNote('')}
 function enter(path=selected){if(!childrenAt(p,path).length)return;setScope(path);select([]);setGrouping(false);setMembers([])}
 function goBack(){setScope(scope.slice(0,-1));select(scope);setGrouping(false);setMembers([])}
 function saveLoops(loops:VisualLoop[],path=selected){onChange(updateNodeLoops(p,path,loops))}
 function choose(path:string[]){if(grouping){const id=path.at(-1)!;setMembers(v=>v.includes(id)?v.filter(x=>x!==id):[...v,id]);return}select(path)}
 function tapPath(path:string[]){
  const k=JSON.stringify(path),now=performance.now();
  if(tap.current.key===k&&now-tap.current.t<380&&childrenAt(p,path).length){tap.current={key:'',t:0};enter(path)}
  else{tap.current={key:k,t:now};if(k!==key)choose(path)}
 }
 function startCapture(e:React.PointerEvent<SVGSVGElement>,path:string[],hit?:Pin,explicit=false){
  const n=nodeAt(p,path),m=rigMatrix(p,path),inv=m?invertMatrix(m):null,screen=e.currentTarget.getScreenCTM()?.inverse();if(!n||!inv||!screen)return;
  const local=(x:number,y:number)=>applyMatrix(inv,new DOMPoint(x,y).matrixTransform(screen)),pt=local(e.clientX,e.clientY),list=n.rig?.pins??[];
  let q=hit,newPin:Pin|undefined;
  if(!q){
   const b=referenceBounds(p,n.ref);if(!b||!insideBox(pt,b))return;
   if(list.length>=MAX_PINS){setNote('24 points maximum par objet.');return}
   // A close touch selects an existing handle rather than adding a second point under it.
   if(list.some(v=>Math.hypot(v.x-pt.x,v.y-pt.y)<Math.max(.01,Math.max(b.w,b.h)*.01))){setNote('Choisis un point un peu plus éloigné.');return}
   q=newPin={id:uid(),x:pt.x,y:pt.y,kind:'mobile'};
  }
  setPinId(q.id);
  if(q.kind==='anchor'){setNote('Point fixé. Appuie sur Mobile pour le libérer.');return}
  const track=n.loops?.find(l=>l.kind==='pin'&&l.pinId===q!.id);
  capture.current={id:e.pointerId,path,pinId:q.id,matrix:inv,screen,origin:pt,screenStart:{x:e.clientX,y:e.clientY},start:performance.now(),duration:cycleDuration(master,track?.duration??duration),points:[{t:0,x:0,y:0}],newPin,placeOnly:explicit,moved:false,joint:jointGesture(q,list)};
  setDraft({key:JSON.stringify(path),pinId:q.id,x:0,y:0,newPin});
  e.currentTarget.setPointerCapture(e.pointerId);
 }
 function pointerDown(e:React.PointerEvent<SVGSVGElement>){
  if(e.button!==0||capture.current)return;
  const target=e.target as Element,hit=target.closest('[data-rig-pin]')?.getAttribute('data-rig-pin');
  if(hit&&!playing&&node){const q=pins.find(v=>v.id===hit);if(q){setPlacing(false);setNote('');startCapture(e,selected,q)}return}
  if(placing&&!playing&&node){startCapture(e,selected,undefined,true);return}
  const el=target.closest('[data-loop-path]'),path=el?JSON.parse(el.getAttribute('data-loop-path')!) as string[]:[];
  if(path.length<=scope.length||!scope.every((id,i)=>id===path[i]))return;
  const next=path.slice(0,scope.length+1),n=nodeAt(p,next);
  if(grouping){choose(next);return}
  if(playing){choose(next);return}
  // Drag an untouched image directly; a tap merely selects it.
  if(n&&!n.rig?.pins.length){if(JSON.stringify(next)!==key){if(focus){select(next);return}select(next)}startCapture(e,next);return}
  tapPath(next)
 }
 function offset(g:Capture,e:React.PointerEvent<SVGSVGElement>):Point{
  const local=applyMatrix(g.matrix,new DOMPoint(e.clientX,e.clientY).matrixTransform(g.screen));
  const d={x:local.x-g.origin.x,y:local.y-g.origin.y};
  if(Math.hypot(e.clientX-g.screenStart.x,e.clientY-g.screenStart.y)>=4)g.moved=true;
  return g.joint?jointDelta(g.joint,d):d;
 }
 function pointerMove(e:React.PointerEvent<SVGSVGElement>){
  const g=capture.current;if(!g||g.id!==e.pointerId)return;
  const wasMoving=g.moved,d=offset(g,e),t=performance.now()-g.start;
  if(g.moved&&!wasMoving)setNote('● Enregistrement…');
  // Rendering follows every event; thinning samples must never freeze the handle.
  if(t-g.points.at(-1)!.t>=12){if(g.points.length>=600)g.points=g.points.filter((_,i)=>i===0||i%2===0);g.points.push({t,...d})}
  setDraft({key:JSON.stringify(g.path),pinId:g.pinId,...d,newPin:g.newPin});
 }
 function finish(e:React.PointerEvent<SVGSVGElement>,cancel=false){
  const g=capture.current;if(!g||g.id!==e.pointerId)return;
  capture.current=null;setDraft(undefined);
  if(cancel){if(g.newPin)setPinId('');return}
  const d=offset(g,e);g.points.push({t:Math.max(g.points.at(-1)!.t+1,performance.now()-g.start),...d});
  const target=nodeAt(p,g.path);if(!target)return;
  if(!g.moved){
   if(g.newPin&&g.placeOnly){onChange(updateRig(p,g.path,{pins:[...(target.rig?.pins??[]),g.newPin]}));setNote('Point posé. Tire-le pour l’animer.')}
   else if(g.newPin){setPinId('');tapPath(g.path)}
   return;
  }
  const samples=normalizeGesture(g.points);
  if(!samples.some(s=>Math.hypot(s.x,s.y)>1e-5)){setNote('Mouvement nul : réessaie en tirant dans la direction du point.');return}
  let next=g.newPin?updateRig(p,g.path,{pins:[...(target.rig?.pins??[]),g.newPin]}):p;
  const updated=nodeAt(next,g.path);if(!updated)return;
  const old=updated.loops?.find(l=>l.kind==='pin'&&l.pinId===g.pinId);
  const recorded=updateNodeLoops(next,g.path,[...(updated.loops??[]).filter(l=>l.kind!=='pin'||l.pinId!==g.pinId),{id:old?.id??uid(),kind:'pin',pinId:g.pinId,enabled:true,duration:g.duration,samples}]);
  if(recorded===next){setNote('Mouvement non enregistré.');return}
  onChange(recorded);setPlacing(false);clock.current=0;setTime(0);setPlaying(true);
  setNote('Mouvement enregistré. Modifier pour continuer.');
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
  <div className="stage loop-stage"><svg viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} aria-label="Scène animée" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={e=>finish(e)} onPointerCancel={e=>finish(e,true)} onLostPointerCapture={e=>finish(e,true)}>{[...p.scene].sort((a,b)=>a.depth-b.depth).map(n=><NodeView key={n.id} p={p} node={n} animation={{time,selection:key,editing:!playing,activePin:pinId,draft}}/>)}{!playing&&overlayNode&&!grouping&&<RigOverlay p={p} node={overlayNode} path={selected} activePin={pinId} draft={draft}/>}</svg></div>
  <div className="rig-crumb"><button disabled={!scope.length||!!draft} onClick={goBack} aria-label="Remonter d’un niveau">←</button><span>Scène{scope.map((_,i)=>{const n=nodeAt(p,scope.slice(0,i+1));return n?' / '+nameOf(p,n.ref):''})}</span>{node&&<button disabled={!!draft||playing} onClick={()=>setFocus(!focus)} aria-pressed={focus}>{focus?'Vue large':'Zoom'}</button>}{canEnter&&<button disabled={playing||grouping||!!draft} onClick={()=>enter()}>Entrer ↳</button>}</div>
  <div className="loop-objects">{scopeNodes.map(n=><button key={n.id} disabled={!!draft} className={(grouping?members.includes(n.id):selected.at(-1)===n.id)?'chosen':''} aria-pressed={grouping?members.includes(n.id):selected.at(-1)===n.id} onClick={()=>choose([...scope,n.id])}>{nameOf(p,n.ref)}{n.rig?.pins.length?' · '+n.rig.pins.length+' ●':''}</button>)}</div>
  {scopeNodes.length>1&&<div className="rig-group"><button disabled={playing||!!draft} className={grouping?'chosen':''} onClick={toggleGroup}>{grouping?'Annuler':'⧉ Grouper'}</button>{grouping&&<button className="primary" disabled={members.length<2} onClick={groupSelected}>Créer une invention ({members.length})</button>}</div>}
  {grouping?<p className="subtle">Choisis les éléments à réunir, puis crée leur nouvelle invention.</p>:node&&!playing?<div className="loop-panel rig-panel">
   <div className="rig-heading"><h2>{nameOf(p,node.ref)}</h2><button className={placing?'chosen':'primary'} disabled={!!draft} aria-pressed={placing} onClick={()=>{setPlacing(!placing);setNote(placing?'':'Touche l’image pour poser les points.')}}>{placing?'✓ Terminer':'＋ Point'}</button></div>
   <p className="subtle">{placing?'Pose tes points sur l’image.':pins.length?'Tire un point. La boucle se joue dès que tu relâches.':'Tire directement l’image pour l’animer.'}</p>
   <label className="loop-duration">Cycle du point <select value={cycle} disabled={!!draft} onChange={e=>changeDuration(+e.target.value)}>{Array.from(new Set([...options,cycle])).sort((a,b)=>b-a).map(d=><option key={d} value={d}>{seconds(d)}</option>)}</select></label>
   {pins.length>1&&<div className="rig-pin-list" aria-label="Points de l’objet">{pins.map((q,i)=><button key={q.id} disabled={!!draft} className={q.id===pinId?'chosen':''} aria-label={'Point '+(i+1)+' '+q.kind} onClick={()=>{setPinId(q.id);setPlacing(false)}}><span className={'pin-dot '+q.kind}/>{i+1}</button>)}</div>}
   {pin&&<div className="rig-pin-actions"><button disabled={!!draft} className={pin.kind==='anchor'?'chosen':''} onClick={()=>changeKind(pin.kind==='anchor'?'mobile':'anchor')}>{pin.kind==='anchor'?'Mobile':'Fixer'}</button><button disabled={!!draft} className={pin.kind==='joint'?'chosen':''} onClick={()=>changeKind(pin.kind==='joint'?'mobile':'joint')}>{pin.kind==='joint'?'Libérer':'Articuler'}</button>{track&&<button disabled={!!draft} onClick={()=>saveLoops((node.loops??[]).map(l=>l.id===track.id?{...l,enabled:!l.enabled}:l))}>{track.enabled?'Muet':'Activer'}</button>}<button disabled={!!draft} aria-label="Effacer le point et son mouvement" onClick={()=>{onChange(updateRig(p,selected,{pins:removePin(pins,pin.id)}));setPinId('')}}>×</button></div>}
   <details className="rig-details"><summary>Modifier la matière</summary><div className="rig-pin-actions"><button disabled={!!draft} onClick={detach}>Délier une copie</button><button disabled={!!draft} onClick={()=>onEdit(selected)}>{def&&!def.crop?'Redécouper':'Retoucher'}</button>{def&&<button disabled={!!draft} onClick={decompose}>{def.crop?'Restaurer la source':'Décomposer'}</button>}</div>{scope.length>0&&<p className="subtle">Les modifications sont partagées entre les copies liées. Délier isole la branche sélectionnée.</p>}</details>
   {legacy.length>0&&<details className="rig-details"><summary>Anciennes animations ({legacy.length})</summary>{legacy.map(l=><div className="loop-track" key={l.id}><strong>{l.kind==='gesture'?'Geste':l.kind==='oscillator'?legacyNames[l.preset]:l.kind==='motion'?l.motion.name:'Point'}</strong><button onClick={()=>saveLoops((node.loops??[]).map(x=>x.id===l.id?{...x,enabled:!x.enabled}:x))}>{l.enabled?'Muet':'Activer'}</button><button aria-label="Supprimer l’ancienne boucle" onClick={()=>saveLoops((node.loops??[]).filter(x=>x.id!==l.id))}>×</button></div>)}</details>}
  </div>:!playing?<p className="subtle">Touche ou tire une image. Double-tap pour entrer dans une invention.</p>:null}
  {note&&<p className="rig-status" role="status">{note}</p>}
  </>}
 </section>
}
