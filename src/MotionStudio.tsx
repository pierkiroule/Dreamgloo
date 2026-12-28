import React,{useEffect,useMemo,useRef,useState} from 'react';
import {type Project,type Point,uid} from './engine';
import {NodeView} from './SceneNode';
import {childrenAt,nodeAt,masterDuration,cycleDuration,durationOptions,updateNodeLoops,updateNode,makeMotionLoop,motionPose,type MotionLoop} from './loops';
import {PRESETS,MAX_MOTIONS,validMotionAsset,type MotionAsset} from './motions';
import {applyMatrix,invertMatrix,rigMatrix,sceneBox,focusBox,type Matrix} from './rigInteraction';
import {referenceBounds} from './transform';
import {detachReference,decomposeAt,groupAt} from './fractal';
import {MotionDraw} from './MotionDraw';
const OldEditor=React.lazy(()=>import('./VisualLooper').then(m=>({default:m.VisualLooper})));
const nameOf=(p:Project,ref:string)=>p.symbols.find(s=>s.id===ref)?.name??p.fragments.find(f=>f.id===ref)?.name??'Objet';
const seconds=(v:number)=>Number(v.toFixed(2)).toLocaleString('fr-FR')+' s';
type Props={p:Project;onChange:(p:Project)=>void;onCompose:()=>void;onEdit:(path:string[])=>void;initialPath?:string[]};
type Drag={id:number;asset:MotionAsset;x:number;y:number;moved:boolean};
type PivotDrag={id:number;matrix:Matrix;screen:DOMMatrix;start:Point;base:Point;latest:Point};
type Adjustment={id:string;patch:Partial<Pick<MotionLoop,'amplitude'|'orientation'>>};
function MotionIcon({asset}:{asset:MotionAsset}){
 const preset=asset.kind==='preset'?asset.preset:null;
 if(preset==='sway')return <svg viewBox="0 0 80 38" aria-hidden="true"><path d="M14 9 Q40 46 66 9 M40 5 V26" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/><circle cx="40" cy="5" r="3" fill="currentColor"/></svg>;
 if(preset==='breathe')return <svg viewBox="0 0 80 38" aria-hidden="true"><circle cx="40" cy="19" r="8" stroke="currentColor" strokeWidth="2" fill="none"/><circle cx="40" cy="19" r="16" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" fill="none"/></svg>;
 if(preset==='spin')return <svg viewBox="0 0 80 38" aria-hidden="true"><path d="M52 7 A15 15 0 1 1 39 4 M46 3 L39 4 41 11" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/></svg>;
 const pts=Array.from({length:41},(_,i)=>motionPose(asset,i/(asset.kind==='path'?80:40))),xs=pts.map(q=>q.x),ys=pts.map(q=>q.y),minX=Math.min(...xs),minY=Math.min(...ys),w=Math.max(...xs)-minX,h=Math.max(...ys)-minY,k=Math.min(64/Math.max(1,w),26/Math.max(1,h));
 return <svg viewBox="0 0 80 38" aria-hidden="true"><polyline points={pts.map(q=>(40+(q.x-minX-w/2)*k)+','+(19+(q.y-minY-h/2)*k)).join(' ')} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
}
export function MotionStudio(props:Props){
 const {p,onChange,onCompose,onEdit,initialPath=[]}=props;
 const [scope,setScope]=useState<string[]>(nodeAt(p,initialPath)?initialPath.slice(0,-1):[]),[selected,setSelected]=useState<string[]>(nodeAt(p,initialPath)?initialPath:p.scene.length===1?[p.scene[0].id]:[]),[active,setActive]=useState(''),[playing,setPlaying]=useState(false),[time,setTime]=useState(0),[armed,setArmed]=useState<MotionAsset|null>(null),[dragGhost,setDragGhost]=useState<{asset:MotionAsset;x:number;y:number}|null>(null),[pivotDraft,setPivotDraft]=useState<Point>(),[draw,setDraw]=useState(false),[note,setNote]=useState(''),[focus,setFocus]=useState(false),[grouping,setGrouping]=useState(false),[members,setMembers]=useState<string[]>([]),[legacy,setLegacy]=useState(false),[adjust,setAdjust]=useState<Adjustment|null>(null);
 const drag=useRef<Drag|null>(null),pivotDrag=useRef<PivotDrag|null>(null),adjustRef=useRef<Adjustment|null>(null),clock=useRef(0),tap=useRef({key:'',t:0}),lastPointer=useRef(-Infinity);
 const master=masterDuration(p),node=nodeAt(p,selected),key=JSON.stringify(selected),def=p.symbols.find(s=>s.id===node?.ref),scopeNodes=childrenAt(p,scope),tracks=(node?.loops??[]).filter((l):l is MotionLoop=>l.kind==='motion'),track=tracks.find(l=>l.id===active)??tracks.at(-1);
 const assets=[...PRESETS,...(p.motions??[])],legacyTracks=(node?.loops??[]).filter(l=>l.kind!=='motion');
 const focusPath=focus&&node?selected:scope,focusBounds=focusPath.length?sceneBox(p,focusPath):null,view=focusBounds?focusBox(focusBounds):{x:0,y:0,w:800,h:520};
 const localBox=node?referenceBounds(p,node.ref):null,mat=rigMatrix(p,selected),pivot=node?.pivot??{x:0,y:0},visiblePivot=pivotDraft??pivot,worldPivot=mat?applyMatrix(mat,visiblePivot):null;
 const preview=useMemo(()=>adjust&&node?updateNodeLoops(p,selected,(node.loops??[]).map(l=>l.id===adjust.id&&l.kind==='motion'?{...l,...adjust.patch}:l)):p,[p,key,adjust]);
 const visibleTrack=track&&adjust?.id===track.id?{...track,...adjust.patch}:track;
 const hasOldRig=[...p.scene,...p.symbols.flatMap(s=>s.children)].some(n=>!!n.rig?.pins.length);
 useEffect(()=>{if(!playing||legacy)return;let raf=0;const start=performance.now()-clock.current*1000;const tick=(now:number)=>{clock.current=((now-start)/1000)%master;setTime(clock.current);raf=requestAnimationFrame(tick)};raf=requestAnimationFrame(tick);return()=>cancelAnimationFrame(raf)},[playing,master,legacy]);
 useEffect(()=>{if(!dragGhost)return;let raf=0;const y=dragGhost.y;const scroll=()=>{const edge=70;if(y<edge)window.scrollBy(0,-Math.max(3,(edge-y)/5));else if(y>window.innerHeight-edge)window.scrollBy(0,Math.max(3,(y-window.innerHeight+edge)/5));raf=requestAnimationFrame(scroll)};raf=requestAnimationFrame(scroll);return()=>cancelAnimationFrame(raf)},[dragGhost?.y]);
 function stop(){setPlaying(false);clock.current=0;setTime(0)}
 function play(){clock.current=0;setTime(0);setPlaying(true)}
 function choose(path:string[]){if(grouping){const id=path.at(-1)!;setMembers(v=>v.includes(id)?v.filter(x=>x!==id):[...v,id]);return}stop();setSelected(path);setActive('');setFocus(false);setNote('')}
 function enter(path=selected){if(!childrenAt(p,path).length)return;setScope(path);choose([]);setGrouping(false);setMembers([]);setArmed(null)}
 function back(){setScope(scope.slice(0,-1));choose(scope);setGrouping(false);setMembers([]);setArmed(null)}
 function targetPath(element:Element|null):string[]|null{
  if(element?.closest('[data-motion-pivot]')&&node)return selected;
  const raw=element?.closest('[data-loop-path]')?.getAttribute('data-loop-path');if(!raw)return null;
  try{const path=JSON.parse(raw) as string[];return path.length>scope.length&&scope.every((id,i)=>id===path[i])?path.slice(0,scope.length+1):null}catch{return null}
 }
 function apply(asset:MotionAsset,path:string[]){
  const n=nodeAt(p,path);if(!n)return;const l=makeMotionLoop(uid(),asset,cycleDuration(master,4)),next=updateNodeLoops(p,path,[...(n.loops??[]),l]);
  if(next===p){setNote('Impossible d’ajouter ce mouvement.');return}
  onChange(next);setSelected(path);setActive(l.id);setArmed(null);setGrouping(false);setMembers([]);setNote(asset.name+' ajouté.');play();
 }
 function tapAsset(asset:MotionAsset){if(node&&!grouping)apply(asset,selected);else{stop();setArmed(asset);setNote('Touche l’invention à animer.');setGrouping(false)}}
 function tileDown(e:React.PointerEvent<HTMLButtonElement>,asset:MotionAsset){if(e.button!==0||drag.current)return;drag.current={id:e.pointerId,asset,x:e.clientX,y:e.clientY,moved:false};e.currentTarget.setPointerCapture(e.pointerId)}
 function tileMove(e:React.PointerEvent<HTMLButtonElement>){const d=drag.current;if(!d||d.id!==e.pointerId)return;if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)>7){d.moved=true;stop();setArmed(null)}if(d.moved)setDragGhost({asset:d.asset,x:e.clientX,y:e.clientY})}
 function tileUp(e:React.PointerEvent<HTMLButtonElement>,cancel=false){const d=drag.current;if(!d||d.id!==e.pointerId)return;drag.current=null;lastPointer.current=performance.now();setDragGhost(null);if(cancel)return;if(!d.moved){tapAsset(d.asset);return}const path=targetPath(document.elementFromPoint(e.clientX,e.clientY));if(path)apply(d.asset,path);else setNote('Dépose le mouvement sur une image.')}
 function svgDown(e:React.PointerEvent<SVGSVGElement>){
  if(e.button!==0||pivotDrag.current)return;
  if((e.target as Element).closest('[data-motion-pivot]')&&node&&!playing&&mat){
   const inv=invertMatrix(mat),screen=e.currentTarget.getScreenCTM()?.inverse();if(!inv||!screen)return;
   const start=applyMatrix(inv,new DOMPoint(e.clientX,e.clientY).matrixTransform(screen));
   pivotDrag.current={id:e.pointerId,matrix:inv,screen,start,base:pivot,latest:pivot};setPivotDraft(pivot);e.currentTarget.setPointerCapture(e.pointerId);return
  }
  const path=targetPath(e.target as Element);if(!path)return;
  if(armed){apply(armed,path);return}
  const k=JSON.stringify(path),now=performance.now();
  if(!grouping&&tap.current.key===k&&now-tap.current.t<380&&childrenAt(p,path).length){tap.current={key:'',t:0};enter(path)}
  else{tap.current={key:k,t:now};choose(path)}
 }
 function pivotAt(e:React.PointerEvent<SVGSVGElement>,d:PivotDrag){const q=applyMatrix(d.matrix,new DOMPoint(e.clientX,e.clientY).matrixTransform(d.screen));return {x:d.base.x+q.x-d.start.x,y:d.base.y+q.y-d.start.y}}
 function svgMove(e:React.PointerEvent<SVGSVGElement>){const d=pivotDrag.current;if(!d||d.id!==e.pointerId)return;d.latest=pivotAt(e,d);setPivotDraft(d.latest)}
 function svgUp(e:React.PointerEvent<SVGSVGElement>,cancel=false){const d=pivotDrag.current;if(!d||d.id!==e.pointerId)return;pivotDrag.current=null;setPivotDraft(undefined);if(cancel)return;const q=pivotAt(e,d);if(Math.hypot(q.x-d.base.x,q.y-d.base.y)>.001)onChange(updateNode(p,selected,{pivot:q}))}
 function patchTrack(patch:Partial<Pick<MotionLoop,'amplitude'|'orientation'>>){if(!track)return;const a={id:track.id,patch:{...(adjustRef.current?.id===track.id?adjustRef.current.patch:{}),...patch}};adjustRef.current=a;setAdjust(a)}
 function commitAdjust(){const a=adjustRef.current;if(!a||!node)return;adjustRef.current=null;setAdjust(null);onChange(updateNodeLoops(p,selected,(node.loops??[]).map(l=>l.id===a.id&&l.kind==='motion'?{...l,...a.patch}:l)))}
 function changeDuration(value:number){if(!track||!node)return;onChange(updateNodeLoops(p,selected,(node.loops??[]).map(l=>l.id===track.id?{...l,duration:value}:l)))}
 function removeTrack(id:string){if(node){onChange(updateNodeLoops(p,selected,(node.loops??[]).filter(l=>l.id!==id)));setActive('')}}
 function group(){const r=groupAt(p,scope,members);if(r.project===p){setNote('Choisis au moins deux éléments du même niveau.');return}onChange(r.project);setGrouping(false);setMembers([]);choose(r.path)}
 function toggleGroup(){stop();setGrouping(!grouping);setMembers([]);setArmed(null)}
 const outline=localBox&&mat?[{x:localBox.x,y:localBox.y},{x:localBox.x+localBox.w,y:localBox.y},{x:localBox.x+localBox.w,y:localBox.y+localBox.h},{x:localBox.x,y:localBox.y+localBox.h}].map(q=>applyMatrix(mat,q).x+','+applyMatrix(mat,q).y).join(' '):'';
 if(legacy)return <><button onClick={()=>{setLegacy(false);stop()}}>← Mouvements et pivot</button><React.Suspense fallback={<p>Chargement…</p>}><OldEditor {...props} initialPath={selected}/></React.Suspense></>;
 return <section className="motion-studio">
 <div className="heading compact"><h1>Colle des mouvements.</h1></div>
 {!p.scene.length?<><p>Compose ta première scène avant de l’animer.</p><button className="primary" onClick={onCompose}>Composer</button></>:<>
 <div className="motion-play"><button className="primary" disabled={!!pivotDraft} onClick={()=>{if(playing)stop();else play()}}>{playing?'■ Modifier':'▶ Jouer'}</button><label>Scène <select aria-label="Cycle de la scène" value={master} onChange={e=>{stop();onChange({...p,loopDuration:+e.target.value})}}>{Array.from({length:60},(_,i)=><option key={i+1} value={i+1}>{i+1} s</option>)}</select></label><div className="loop-progress"><div style={{width:(time/master*100)+'%'}}/></div></div>
 <div className="stage motion-stage"><svg viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} aria-label="Scène des mouvements" onPointerDown={svgDown} onPointerMove={svgMove} onPointerUp={e=>svgUp(e)} onPointerCancel={e=>svgUp(e,true)} onLostPointerCapture={e=>svgUp(e,true)}>
 {[...preview.scene].sort((a,b)=>a.depth-b.depth).map(n=><NodeView key={n.id} p={preview} node={n} animation={{time,selection:key}}/>)}
 {!playing&&!grouping&&worldPivot&&<g><polygon points={outline} stroke="#c55c32" strokeWidth="1.5" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" fill="none" pointerEvents="none"/><g data-motion-pivot="true" className="motion-pivot" transform={`translate(${worldPivot.x} ${worldPivot.y})`}><circle r=".1" stroke="transparent" strokeWidth="44" vectorEffect="non-scaling-stroke" pointerEvents="all"/><circle r=".1" stroke="#fff9ed" strokeWidth="23" vectorEffect="non-scaling-stroke" pointerEvents="none"/><circle r=".1" stroke="#c55c32" strokeWidth="17" vectorEffect="non-scaling-stroke" pointerEvents="none"/><circle r=".1" stroke="#fff9ed" strokeWidth="6" vectorEffect="non-scaling-stroke" pointerEvents="none"/></g></g>}
 </svg>{armed&&<div className="motion-armed">Dépose « {armed.name} » sur une image <button onClick={()=>setArmed(null)}>×</button></div>}</div>
 <div className="motion-crumb"><button disabled={!scope.length||!!pivotDraft} onClick={back} aria-label="Remonter">←</button><span>Scène{scope.map((_,i)=>{const n=nodeAt(p,scope.slice(0,i+1));return n?' / '+nameOf(p,n.ref):''})}</span>{node&&<button disabled={playing||!!pivotDraft} onClick={()=>setFocus(!focus)}>{focus?'Vue large':'Zoom'}</button>}{def?.children.length? <button disabled={!!pivotDraft} onClick={()=>enter()}>Entrer ↳</button>:null}</div>
 <div className="loop-objects motion-objects">{scopeNodes.map(n=><button key={n.id} disabled={!!pivotDraft} className={(grouping?members.includes(n.id):selected.at(-1)===n.id)?'chosen':''} onClick={()=>{const path=[...scope,n.id];if(armed)apply(armed,path);else choose(path)}}>{nameOf(p,n.ref)}</button>)}</div>
 {grouping?<div className="toolbar"><button onClick={toggleGroup}>Annuler</button><button className="primary" disabled={members.length<2} onClick={group}>Créer une invention ({members.length})</button></div>:<>
 <div className="motion-library"><div className="motion-heading"><h2>Mouvements</h2><button disabled={(p.motions?.length??0)>=MAX_MOTIONS} onClick={()=>setDraw(!draw)}>{draw?'Fermer':'＋ Dessiner'}</button></div><p className="subtle">Glisse un mouvement sur une image, ou sélectionne l’image puis touche le mouvement.</p>
 {draw&&<MotionDraw count={p.motions?.length??0} onClose={()=>setDraw(false)} onSave={asset=>{if(validMotionAsset(asset)){onChange({...p,motions:[...(p.motions??[]),asset]});setDraw(false);setNote('Mouvement ajouté à ta bibliothèque.')}}}/>}
 <div className="motion-tiles">{assets.map(asset=><button key={asset.id} className={armed?.id===asset.id?'chosen':''} disabled={!!pivotDraft} onPointerDown={e=>tileDown(e,asset)} onPointerMove={tileMove} onPointerUp={e=>tileUp(e)} onPointerCancel={e=>tileUp(e,true)} onLostPointerCapture={e=>tileUp(e,true)} onClick={e=>{if(e.detail===0&&performance.now()-lastPointer.current>450)tapAsset(asset)}}><MotionIcon asset={asset}/><span>{asset.name}</span></button>)}</div>
 </div>
 {node&&<div className="motion-inspector"><div className="motion-heading"><h2>{nameOf(p,node.ref)}</h2>{!playing&&<button onClick={()=>onChange(updateNode(p,selected,{pivot:{x:0,y:0}}))}>Recentrer</button>}</div>{!playing&&<p className="subtle">Déplace le point orange pour choisir le pivot.</p>}
 {tracks.length>0&&<div className="motion-tracks">{tracks.map(l=><button key={l.id} className={track?.id===l.id?'chosen':''} onClick={()=>setActive(l.id)}>{l.motion.name}{!l.enabled?' · pause':''}</button>)}</div>}
 {visibleTrack&&<div className="motion-controls">
 <label>Amplitude <strong>{Math.round(visibleTrack.amplitude*100)} %</strong><input type="range" min="0" max="3" step=".05" value={visibleTrack.amplitude} onChange={e=>patchTrack({amplitude:+e.target.value})} onPointerUp={commitAdjust} onPointerCancel={commitAdjust} onKeyUp={commitAdjust} onBlur={commitAdjust}/></label>
 <label>Durée <select value={cycleDuration(master,visibleTrack.duration)} onChange={e=>changeDuration(+e.target.value)}>{Array.from(new Set([...durationOptions(master),cycleDuration(master,visibleTrack.duration)])).sort((a,b)=>b-a).map(d=><option key={d} value={d}>{seconds(d)}</option>)}</select></label>
 <label>Direction <strong>{visibleTrack.orientation}°</strong><input type="range" min="-180" max="180" step="5" value={visibleTrack.orientation} onChange={e=>patchTrack({orientation:+e.target.value})} onPointerUp={commitAdjust} onPointerCancel={commitAdjust} onKeyUp={commitAdjust} onBlur={commitAdjust}/></label>
 <div className="toolbar"><button onClick={()=>onChange(updateNodeLoops(p,selected,(node.loops??[]).map(l=>l.id===visibleTrack.id?{...l,enabled:!l.enabled}:l)))}>{visibleTrack.enabled?'Désactiver':'Activer'}</button><button onClick={()=>removeTrack(visibleTrack.id)}>Retirer</button></div></div>}
 </div>}
 </>}
 <details className="motion-advanced"><summary>Structure et outils avancés</summary><div className="toolbar">{scopeNodes.length>1&&!grouping&&<button onClick={toggleGroup}>Grouper</button>}{node&&<><button onClick={()=>{stop();onChange(detachReference(p,selected));setNote('Branche déliée.')}}>Délier</button><button onClick={()=>onEdit(selected)}>Retoucher</button>{def&&<button onClick={()=>{const next=decomposeAt(p,selected);if(next===p)setNote('Retire les mouvements du parent avant de décomposer.');else{onChange(next);choose([])}}}>Décomposer</button>}</>}{hasOldRig&&<button onClick={()=>{stop();setLegacy(true)}}>Ancien maillage</button>}</div>{legacyTracks.length>0&&<div>{legacyTracks.map(l=><div key={l.id} className="loop-track"><span>{l.kind==='pin'?'Point':l.kind==='oscillator'?l.preset:'Geste'}</span><button onClick={()=>onChange(updateNodeLoops(p,selected,(node!.loops??[]).map(x=>x.id===l.id?{...x,enabled:!x.enabled}:x)))}>{l.enabled?'Désactiver':'Activer'}</button><button onClick={()=>removeTrack(l.id)}>Retirer</button></div>)}</div>}</details>
 {note&&<p role="status" className="motion-note">{note}</p>}
 {dragGhost&&<div className="motion-ghost" style={{left:dragGhost.x,top:dragGhost.y}}><MotionIcon asset={dragGhost.asset}/>{dragGhost.asset.name}</div>}
 </>}</section>
}
