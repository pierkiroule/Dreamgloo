import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {commitScene,empty,instance,persistableProject,uid,type Instance,type Project} from './engine';
import {center,selectionBounds,duplicateSelection,mirrorSelection,transformSelection,mapPoint,type Box} from './transform';
import {masterDuration,makeMotionLoop,cycleDuration,childrenAt,nodeAt} from './loops';
import {PRESETS,type MotionAsset} from './motions';
import {load,save} from './storage';
import {StickyLibrary} from './StickyLibrary';
import {StudioSheet} from './StudioSheet';
import {libraryBase,type LibraryItem} from './stickyLibrary';
import {insertVector} from './vectorStickers';
import {Thumb} from './SceneNode';
import {renderDioramaSvg} from './dioramaExport';
import {canEnter,replaceScope,makeGroup,ungroup,reorderDepth} from './groupEditing';
import {DEFAULT_FRAME,fitCanvas,containsBox,unionBoxes,zoomAt,frameAt} from './canvasView';
import './style.css';
const ComposerStage=React.lazy(()=>import('./ComposerStage').then(m=>({default:m.ComposerStage})));
const ROOT_VIEW:Box=DEFAULT_FRAME;
const reducedMotion=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const nameOf=(p:Project,ref:string)=>p.symbols.find(s=>s.id===ref)?.name??p.fragments.find(f=>f.id===ref)?.name??'Sticker';
function download(data:string,type:string,name:string){const url=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
function App(){
 const [p,setP]=useState<Project>(empty),[ready,setReady]=useState(false),[status,setStatus]=useState('Chargement…'),[message,setMessage]=useState('');
 const [selected,setSelected]=useState<string[]>([]),[playing,setPlaying]=useState(false),[showLibrary,setShowLibrary]=useState(false),[multi,setMulti]=useState(false),[adding,setAdding]=useState(false);
 const [showExport,setShowExport]=useState(false),[showProject,setShowProject]=useState(false),[showObjects,setShowObjects]=useState(false),[panel,setPanel]=useState<'motion'|'more'|null>(null);
 const [scope,setScope]=useState<string[]>([]),[view,setView]=useState<Box>(ROOT_VIEW),[placingPivot,setPlacingPivot]=useState(false);
 const queue=useRef(Promise.resolve()),version=useRef(0),busy=useRef(false),views=useRef(new Map<string,Box>());
 useEffect(()=>{load().then(project=>{setP(project);const f=project.exportFrame??ROOT_VIEW,b=selectionBounds(project,project.scene,project.scene.map(n=>n.id));setView(b&&!containsBox(f,b)?fitCanvas(unionBoxes(f,b),f):f);setReady(true);setStatus('Local');setPlaying(project.scene.length>0&&!reducedMotion())}).catch(e=>{setStatus('Stockage indisponible');setMessage(String(e))})},[]);
 useEffect(()=>{if(!ready)return;const v=++version.current;setStatus('Sauvegarde…');queue.current=queue.current.catch(()=>{}).then(()=>save(p)).then(()=>{if(v===version.current)setStatus('Enregistré sur cet appareil')}).catch(e=>{setStatus('Échec sauvegarde');setMessage(String(e))})},[p,ready]);
 const nodes=childrenAt(p,scope),scopeProject={...p,scene:nodes},exportFrame=p.exportFrame??ROOT_VIEW;
 function edit(scene:Instance[],action:string){setP(old=>replaceScope(old,scope,scene,action))}
 function navigateScope(path:string[],selectId?:string,requestedView?:Box){views.current.set(scope.join('/'),view);setPlaying(false);setPlacingPivot(false);setMulti(false);setSelected(selectId?[selectId]:[]);setScope(path);setPanel(null);const children=childrenAt(p,path),box=selectionBounds(p,children,children.map(n=>n.id));setView(requestedView??views.current.get(path.join('/'))??(path.length?fitCanvas(box,{x:-400,y:-260,w:800,h:520}):exportFrame));setMessage('')}
 function fitView(){setView(fitCanvas(selectionBounds(p,nodes,nodes.map(n=>n.id)),scope.length?{x:-400,y:-260,w:800,h:520}:exportFrame))}
 function adjustZoom(factor:number){setView(v=>zoomAt(v,center(v),factor))}
 function openExport(){setPlacingPivot(false);setPlaying(false);setShowExport(true)}
 function setExportFrame(frame:Box){setP(old=>({...old,exportFrame:frame}));navigateScope([],undefined,frame);setShowExport(false);setMessage('Cadre d’export mis à jour.')}
 function showFrame(){navigateScope([],undefined,exportFrame);setShowExport(false)}
 function fitExport(){const b=selectionBounds(p,p.scene,p.scene.map(n=>n.id));setExportFrame(fitCanvas(b,exportFrame))}

 function enterGroup(id:string){const n=nodes.find(n=>n.id===id);if(!canEnter(p,n))return;navigateScope([...scope,id])}
 function groupSelection(){setPlaying(false);setPlacingPivot(false);if(!multi&&selected.length<2){setMulti(true);setPanel(null);setMessage('');return}if(selected.length<2){setMulti(false);setMessage('');return}const count=new Set(p.symbols.filter(s=>!s.atomic&&s.name.startsWith('Groupe ')).map(s=>s.name)).size;const result=makeGroup(p,scope,selected,'Groupe '+(count+1));if(!result.id){setMessage('Impossible de grouper ces éléments.');return}setP(result.project);setSelected([result.id]);setMulti(false);setPanel(null);setMessage('')}
 function ungroupSelected(){if(selected.length!==1)return;setPlaying(false);const result=ungroup(p,scope,selected[0]);if(result.project===p){setMessage('Retire le mouvement du groupe avant de le dégrouper.');return}setP(result.project);setSelected(result.ids);setMulti(false);setMessage('Groupe dissocié. Les stickers conservent leurs animations.')}
 function openStickers(){setPlacingPivot(false);setPlaying(false);setShowLibrary(true);setMessage('')}
 function openProject(){setPlacingPivot(false);setPlaying(false);setShowProject(true)}
 async function addSticker(i:LibraryItem,position?:{x:number;y:number}){
  if(busy.current)return;busy.current=true;setAdding(true);
  try{if(!/^[a-z0-9-]+$/.test(i.id)||!i.parts?.length||i.parts.length>100)throw Error('Sticker invalide.');
   const parts=await Promise.all(i.parts.map(async(part,index)=>{if(part.image!=='fragments/'+i.id+'-'+index+'.svg')throw Error('Source invalide');const r=await fetch(libraryBase()+part.image);if(!r.ok)throw Error('Sticker indisponible hors ligne.');return {...part,svg:await r.text()}}));
   const nodeId=uid(),sticker={name:i.name.fr,width:i.width,height:i.height,parts};
   insertVector(empty(),sticker,undefined,nodeId);
   const targetScope=[...scope],targetView=view;const step=Math.min(55,targetView.w*.09),targetPoint=position??{x:targetView.x+targetView.w/2+((nodes.length%5)-2)*step,y:targetView.y+targetView.h/2+((nodes.length%3)-1)*step*.76};
   setP(old=>{const target=targetScope.length&&canEnter(old,nodeAt(old,targetScope))?targetScope:[];const oldNodes=childrenAt(old,target);const at=targetPoint;const added=insertVector(old,sticker,at,nodeId);const n=added.scene.at(-1)!;return replaceScope(old,target,[...oldNodes,n],'add-sticker',{...added,scene:old.scene,history:old.history})});
   if(!position&&(targetView.w<300||targetView.w>2200))setView(frameAt(targetPoint,800));setSelected([nodeId]);setMulti(false);setPlacingPivot(false);setPlaying(!reducedMotion());setShowLibrary(false);setPanel(null);setMessage('');
  }catch(e){setMessage(String(e))}finally{busy.current=false;setAdding(false)}
 }
 function select(ids:string[]){setPlaying(false);setPlacingPivot(false);setSelected(ids);if(!ids.length)setPanel(null)}
 function transform(scale:number,rotation:number){setPlaying(false);const b=selectionBounds(p,nodes,selected);if(b){const n=selected.length===1?nodes.find(n=>n.id===selected[0]):undefined;const pivot=n?mapPoint(n,n.pivot??{x:0,y:0}):center(b);edit(transformSelection(nodes,selected,pivot,pivot,scale,rotation),'transform')}}
 function tempo(value:number){edit(nodes.map(n=>selected.includes(n.id)?{...n,tempo:value}:n),'sticker-tempo');setPlaying(true)}
 function stageMotion(asset:MotionAsset){edit(nodes.map(n=>selected.includes(n.id)?{...n,loops:[makeMotionLoop(uid(),asset,cycleDuration(masterDuration(p),4))]}:n),'stage-motion');setPlaying(true)}
 function duplicate(){setPlaying(false);const d=duplicateSelection(nodes,selected);edit(d.scene,'duplicate');setSelected(d.ids);setMulti(false)}
 function remove(){setPlaying(false);edit(nodes.filter(n=>!selected.includes(n.id)),'remove');setSelected([]);setPanel(null)}
 function order(dir:'above'|'below'){setPlaying(false);edit(reorderDepth(nodes,selected,dir),dir)}
 function play(){setPlacingPivot(false);setPanel(null);setMulti(false);setPlaying(v=>!v)}
 function togglePivot(){setPlaying(false);setMulti(false);setPanel(null);setPlacingPivot(v=>!v)}
 function undo(){const last=p.history.at(-1);if(!last)return;setPlaying(false);setPlacingPivot(false);setSelected([]);setScope([]);setView(scope.length?(views.current.get('')??exportFrame):view);setMulti(false);setP(old=>({...old,scene:last.before,history:old.history.slice(0,-1)}))}
 async function reset(){if(!confirm('Effacer ce diorama et les créations locales ?'))return;setReady(false);setPlaying(false);try{const fresh=empty();await queue.current.catch(()=>{});await save(fresh);try{localStorage.removeItem('sticky-library-favorites');localStorage.removeItem('sticky-svg-favorites-v1')}catch{}setP(fresh);setSelected([]);setScope([]);views.current.clear();setView(ROOT_VIEW);setPlacingPivot(false);setShowLibrary(false);setShowProject(false);setShowExport(false);setShowObjects(false);setPanel(null);setMessage('Atelier vide.')}catch(e){setMessage(String(e))}finally{setReady(true)}}
 const active=nodes.find(n=>n.id===selected.at(-1)),isGroup=canEnter(p,active);
 return <div className="studio-app">
 <header className="studio-header">
  <button className="studio-brand" onClick={()=>navigateScope([])} aria-label="StickyStache, revenir à la scène"><picture><source media="(prefers-reduced-motion: reduce)" srcSet={import.meta.env.BASE_URL+'brand/icon-192.png'}/><img src={import.meta.env.BASE_URL+'brand/mark.svg'} alt=""/></picture><span>Sticky<span>Stache</span></span></button>
  <div className="studio-header-tools"><button className="export-button" disabled={!p.scene.length} onClick={openExport}><span aria-hidden="true">↗</span> Exporter</button><button aria-label="Options du projet" onClick={openProject}>⋯</button></div>
 </header>
 {!ready?<main className="studio-loading" role="status">{status}</main>:<main className="studio-main">
  <div className="studio-level" aria-label="Niveau du diorama">{scope.length>0?<><button className="level-back" onClick={()=>navigateScope(scope.slice(0,-1),scope.at(-1))}>← Retour</button><button className="level-name" onClick={()=>navigateScope([])} title="Revenir à la scène">{nameOf(p,nodeAt(p,scope)?.ref??'')} <b>Niv. {scope.length}</b></button></>:<span className="level-name">Mon diorama <b>Niv. 0</b></span>}{multi&&<span className="selection-count">{selected.length} choisi{selected.length===1?'':'s'}</span>}{nodes.length>0&&<button className="level-objects" onClick={()=>{setPlaying(false);setShowObjects(true)}} aria-label="Sélectionner dans la liste des objets">▤ Objets · {nodes.length}</button>}</div>
  <div className="studio-canvas">
   <React.Suspense fallback={<div className="stage loading-stage">Préparation de l’atelier…</div>}><ComposerStage key={scope.join('/')} p={scopeProject} view={view} onViewChange={setView} exportFrame={scope.length?undefined:exportFrame} placingPivot={placingPivot} onFinishPivot={()=>setPlacingPivot(false)} onEnter={enterGroup} onEmptyAdd={openStickers} selected={selected} onSelect={select} onCommit={edit} multi={multi} playing={playing} onStop={()=>setPlaying(false)} onLibraryDrop={(item,pt)=>void addSticker(item,pt)}/></React.Suspense>
   {!placingPivot&&<div className="canvas-nav" aria-label="Navigation de la toile"><button onClick={()=>adjustZoom(.75)} aria-label="Zoom avant" title="Zoom avant">+</button><button onClick={()=>adjustZoom(1/.75)} aria-label="Zoom arrière" title="Zoom arrière">−</button><button onClick={fitView} aria-label="Tout voir" title="Tout voir">⛶</button></div>}
   {placingPivot&&<div className="canvas-instruction">Touche où placer le pivot <button onClick={()=>setPlacingPivot(false)} aria-label="Annuler le placement">×</button></div>}
   {multi&&<div className="canvas-instruction">Touche les stickers à grouper <button onClick={()=>{setMulti(false);setSelected([])}} aria-label="Annuler le groupement">×</button></div>}
   {message&&<div className="studio-notice" role="status">{message}<button aria-label="Fermer le message" onClick={()=>setMessage('')}>×</button></div>}
  </div>

  {!playing&&active&&!multi&&!placingPivot&&<section className="studio-context" aria-label="Modifier la sélection">
   <div className="context-title"><strong>{nameOf(p,active.ref)}</strong>{isGroup&&<button className="enter-button" onClick={()=>enterGroup(active.id)}>Entrer ↳</button>}<button aria-label="Désélectionner" onClick={()=>select([])}>×</button></div>
   <div className="context-strip"><button aria-label="Réduire" onClick={()=>transform(.8,0)}><span aria-hidden="true">−</span><small>Petit</small></button><button aria-label="Agrandir" onClick={()=>transform(1.25,0)}><span aria-hidden="true">＋</span><small>Grand</small></button><button aria-label="Tourner" onClick={()=>transform(1,15)}><span aria-hidden="true">↻</span><small>Tourner</small></button><button className={panel==='motion'?'chosen':''} aria-pressed={panel==='motion'} onClick={()=>setPanel(v=>v==='motion'?null:'motion')}><span aria-hidden="true">≈</span><small>Anime</small></button><button className={panel==='more'?'chosen':''} aria-pressed={panel==='more'} onClick={()=>setPanel(v=>v==='more'?null:'more')}><span aria-hidden="true">⋯</span><small>Plus</small></button></div>

  </section>}
  {placingPivot&&active&&!playing&&<div className="context-options option-row"><button onClick={()=>{edit(nodes.map(n=>selected.includes(n.id)?{...n,pivot:{x:0,y:0}}:n),'pivot-center');setPlacingPivot(false)}}>Centrer le pivot</button><button onClick={()=>setPlacingPivot(false)}>Annuler</button></div>}
  {multi&&!playing&&<div className="group-confirm"><button onClick={()=>{setMulti(false);setSelected([])}}>Annuler</button><button className="primary" disabled={selected.length<2} onClick={groupSelection}>Grouper ({selected.length})</button></div>}
 </main>}
 <div className="studio-dock" aria-label="Commandes de l’atelier"><button className="dock-add" disabled={!ready||adding} onClick={openStickers}><span aria-hidden="true">＋</span><small>{adding?'Ajout…':'Stickers'}</small></button><button className="dock-play" aria-label={playing?'Arrêter':'Jouer'} disabled={!ready||!nodes.length} onClick={play}><span aria-hidden="true">{playing?'■':'▶'}</span><small>{playing?'Stop':'Jouer'}</small></button><button className="dock-group" aria-pressed={multi} disabled={!ready||nodes.length<2} onClick={()=>{if(multi&&selected.length<2){setMulti(false);setSelected([])}else groupSelection()}}><span aria-hidden="true">▣</span><small>Grouper</small></button><button className="dock-undo" aria-label="Annuler la dernière action" disabled={!ready||!p.history.length} onClick={undo}><span aria-hidden="true">↶</span><small>Annuler</small></button></div>
 {showObjects&&<StudioSheet title="Objets et groupes" onClose={()=>setShowObjects(false)}><div className="object-picker">{[...nodes].sort((a,b)=>b.depth-a.depth).map(n=><button key={n.id} aria-pressed={selected.includes(n.id)} className={selected.includes(n.id)?'chosen':''} onClick={()=>{select(multi?(selected.includes(n.id)?selected.filter(x=>x!==n.id):[...selected,n.id]):[n.id]);if(!multi){const box=selectionBounds(p,[n],[n.id]);if(box&&!containsBox(view,box))setView(fitCanvas(box));setShowObjects(false)}}}><Thumb p={p} id={n.ref}/><span>{nameOf(p,n.ref)}</span>{canEnter(p,n)&&<b>Groupe</b>}</button>)}</div>{multi&&<button className="primary" onClick={()=>setShowObjects(false)}>Terminé ({selected.length})</button>}</StudioSheet>}
   {panel==='motion'&&active&&<StudioSheet title="Anime ton sticker" onClose={()=>setPanel(null)}><div className="context-options"><div className="option-row">{([[0,'Figé'],[.5,'Lent'],[1,'Normal'],[2,'Rapide']] as const).map(([v,label])=><button key={v} aria-pressed={(active.tempo??1)===v} className={(active.tempo??1)===v?'chosen':''} onClick={()=>{tempo(v);setPanel(null)}}>{label}</button>)}</div><div className="option-row motion-presets">{PRESETS.map(m=><button key={m.id} onClick={()=>{stageMotion(m);setPanel(null)}}>{m.name}</button>)}<button onClick={()=>{edit(nodes.map(n=>selected.includes(n.id)?{...n,loops:[]}:n),'clear-stage-motion');setPlaying(true);setPanel(null)}}>Aucun mouvement ajouté</button></div></div></StudioSheet>}
   {panel==='more'&&active&&<StudioSheet title="Outils" onClose={()=>setPanel(null)}><div className="context-options"><div className="option-row"><button onClick={()=>{duplicate();setPanel(null)}}>Dupliquer</button><button onClick={remove}>Supprimer</button><button onClick={()=>{order('above');setPanel(null)}}>Dessus ↑</button><button onClick={()=>{order('below');setPanel(null)}}>Dessous ↓</button><button onClick={togglePivot}>◎ Pivot</button><button onClick={()=>{setPlaying(false);const b=selectionBounds(p,nodes,selected);if(b)edit(mirrorSelection(nodes,selected,center(b),'x'),'mirror');setPanel(null)}}>Miroir</button>{isGroup&&<button onClick={()=>{ungroupSelected();setPanel(null)}}>Dégrouper</button>}<button onClick={()=>{transform(1,-15);setPanel(null)}}>Tourner ↶</button></div></div></StudioSheet>}
 {showLibrary&&<StudioSheet title="Choisis un sticker" onClose={()=>setShowLibrary(false)}><StickyLibrary compact busy={adding} onAdd={i=>void addSticker(i)}/>{adding&&<p role="status">Ajout du sticker…</p>}{message&&<p role="alert">{message}</p>}</StudioSheet>}
 {showExport&&<StudioSheet title="Exporter le diorama" onClose={()=>setShowExport(false)}><div className="project-options"><p className="project-status">Le cadre clair délimite l’image exportée (800 × 520).</p><button disabled={scope.length>0} onClick={()=>setExportFrame(view)}>Cadrer cette vue</button><button onClick={fitExport}>Cadrer toute la scène</button><button onClick={showFrame}>Voir le cadre actuel</button><button className="primary" onClick={()=>download(renderDioramaSvg(p),'image/svg+xml','stickystache-diorama.svg')}>Exporter l’animation SVG</button><button onClick={()=>download(renderDioramaSvg(p,false),'image/svg+xml','stickystache-image.svg')}>Exporter l’image SVG</button></div></StudioSheet>}
 {showProject&&<StudioSheet title="Mon diorama" onClose={()=>setShowProject(false)}><p className="project-status">{status}</p><div className="project-options"><button disabled={!p.scene.length} onClick={()=>{setShowProject(false);openExport()}}>Cadrage et export SVG</button><button onClick={()=>download(JSON.stringify(persistableProject(p)),'application/json','stickystache-projet.json')}>Sauvegarde JSON</button><button onClick={()=>{if(confirm(scope.length?'Vider ce groupe ?':'Vider la scène ?')){setPlaying(false);edit([],'clear');setSelected([]);setShowProject(false)}}}>Vider ce niveau</button><button onClick={()=>void reset()}>Réinitialiser l’atelier</button></div></StudioSheet>}
 </div>
}
createRoot(document.getElementById('root')!).render(<App/>);
if(import.meta.env.PROD&&'serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(console.warn);
