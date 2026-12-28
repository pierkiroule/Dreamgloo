import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {commitScene,empty,instance,persistableProject,uid,type Instance,type Project} from './engine';
import {center,selectionBounds,duplicateSelection,mirrorSelection,transformSelection,mapPoint,type Box} from './transform';
import {masterDuration,makeMotionLoop,cycleDuration,childrenAt,nodeAt} from './loops';
import {PRESETS,type MotionAsset} from './motions';
import {load,save} from './storage';
import {StickyLibrary} from './StickyLibrary';
import {libraryBase,type LibraryItem} from './stickyLibrary';
import {insertVector} from './vectorStickers';
import {Thumb} from './SceneNode';
import {renderDioramaSvg} from './dioramaExport';
import {canEnter,replaceScope,makeGroup,ungroup,reorderDepth} from './groupEditing';
import {focusBox} from './pivotGeometry';
import './style.css';
const ComposerStage=React.lazy(()=>import('./ComposerStage').then(m=>({default:m.ComposerStage})));
const ROOT_VIEW:Box={x:0,y:0,w:800,h:520};
const reducedMotion=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const nameOf=(p:Project,ref:string)=>p.symbols.find(s=>s.id===ref)?.name??p.fragments.find(f=>f.id===ref)?.name??'Sticker';
function download(data:string,type:string,name:string){const url=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
function App(){
 const [p,setP]=useState<Project>(empty),[ready,setReady]=useState(false),[status,setStatus]=useState('Chargement…'),[message,setMessage]=useState('');
 const [tab,setTab]=useState<'Atelier'|'Stickers'|'Projet'>('Atelier'),[selected,setSelected]=useState<string[]>([]),[playing,setPlaying]=useState(false),[showLibrary,setShowLibrary]=useState(false),[multi,setMulti]=useState(false),[adding,setAdding]=useState(false);
 const [scope,setScope]=useState<string[]>([]),[view,setView]=useState<Box>(ROOT_VIEW),[placingPivot,setPlacingPivot]=useState(false);
 const queue=useRef(Promise.resolve()),version=useRef(0),busy=useRef(false);
 useEffect(()=>{load().then(project=>{setP(project);setReady(true);setStatus('Local');setPlaying(project.scene.length>0&&!reducedMotion())}).catch(e=>{setStatus('Stockage indisponible');setMessage(String(e))})},[]);
 useEffect(()=>{if(!ready)return;const v=++version.current;setStatus('Sauvegarde…');queue.current=queue.current.catch(()=>{}).then(()=>save(p)).then(()=>{if(v===version.current)setStatus('Enregistré sur cet appareil')}).catch(e=>{setStatus('Échec sauvegarde');setMessage(String(e))})},[p,ready]);
 const nodes=childrenAt(p,scope),scopeProject={...p,scene:nodes};
 function edit(scene:Instance[],action:string){setP(old=>replaceScope(old,scope,scene,action))}
 function navigateScope(path:string[],selectId?:string){setPlaying(false);setPlacingPivot(false);setMulti(false);setSelected(selectId?[selectId]:[]);setScope(path);const children=childrenAt(p,path),box=selectionBounds(p,children,children.map(n=>n.id));setView(path.length?(box?focusBox(box):{x:-400,y:-260,w:800,h:520}):ROOT_VIEW);setMessage('')}
 function enterGroup(id:string){const n=nodes.find(n=>n.id===id);if(!canEnter(p,n))return;navigateScope([...scope,id])}
 function groupSelection(){setPlaying(false);setPlacingPivot(false);if(!multi&&selected.length<2){setMulti(true);setMessage('Choisis au moins deux stickers ou groupes.');return}if(selected.length<2){setMulti(false);setMessage('');return}const count=new Set(p.symbols.filter(s=>!s.atomic&&s.name.startsWith('Groupe ')).map(s=>s.name)).size;const result=makeGroup(p,scope,selected,'Groupe '+(count+1));if(!result.id){setMessage('Impossible de grouper ces éléments.');return}setP(result.project);setSelected([result.id]);setMulti(false);setMessage('Groupe créé au niveau '+(scope.length+1)+'.')}
 function ungroupSelected(){if(selected.length!==1)return;setPlaying(false);const result=ungroup(p,scope,selected[0]);if(result.project===p){setMessage('Retire le mouvement du groupe avant de le dégrouper.');return}setP(result.project);setSelected(result.ids);setMulti(false);setMessage('Groupe dissocié. Les stickers conservent leurs animations.')}
 function goTo(next:typeof tab){setTab(next);setMessage('');if(next!=='Atelier'){setPlaying(false);setPlacingPivot(false)}}
 async function addSticker(i:LibraryItem,position?:{x:number;y:number}){
  if(busy.current)return;busy.current=true;setAdding(true);
  try{if(!/^[a-z0-9-]+$/.test(i.id)||!i.parts?.length||i.parts.length>100)throw Error('Sticker invalide.');
   const parts=await Promise.all(i.parts.map(async(part,index)=>{if(part.image!=='fragments/'+i.id+'-'+index+'.svg')throw Error('Source invalide');const r=await fetch(libraryBase()+part.image);if(!r.ok)throw Error('Sticker indisponible hors ligne.');return {...part,svg:await r.text()}}));
   const nodeId=uid(),sticker={name:i.name.fr,width:i.width,height:i.height,parts};
   insertVector(empty(),sticker,undefined,nodeId);
   const targetScope=[...scope],targetView=view;
   setP(old=>{const target=targetScope.length&&canEnter(old,nodeAt(old,targetScope))?targetScope:[];const oldNodes=childrenAt(old,target);const at=position??{x:targetView.x+targetView.w/2+((oldNodes.length%5)-2)*55,y:targetView.y+targetView.h/2+((oldNodes.length%3)-1)*42};const added=insertVector(old,sticker,at,nodeId);const n=added.scene.at(-1)!;return replaceScope(old,target,[...oldNodes,n],'add-sticker',{...added,scene:old.scene,history:old.history})});
   setSelected([nodeId]);setMulti(false);setPlacingPivot(false);setPlaying(!reducedMotion());setShowLibrary(false);setTab('Atelier');setMessage('');
  }catch(e){setMessage(String(e))}finally{busy.current=false;setAdding(false)}
 }
 function select(ids:string[]){setPlaying(false);setPlacingPivot(false);setSelected(ids)}
 function transform(scale:number,rotation:number){setPlaying(false);const b=selectionBounds(p,nodes,selected);if(b){const n=selected.length===1?nodes.find(n=>n.id===selected[0]):undefined;const pivot=n?mapPoint(n,n.pivot??{x:0,y:0}):center(b);edit(transformSelection(nodes,selected,pivot,pivot,scale,rotation),'transform')}}
 function tempo(value:number){edit(nodes.map(n=>selected.includes(n.id)?{...n,tempo:value}:n),'sticker-tempo');setPlaying(true)}
 function stageMotion(asset:MotionAsset){edit(nodes.map(n=>selected.includes(n.id)?{...n,loops:[makeMotionLoop(uid(),asset,cycleDuration(masterDuration(p),4))]}:n),'stage-motion');setPlaying(true)}
 function undo(){const last=p.history.at(-1);if(!last)return;setPlaying(false);setPlacingPivot(false);setSelected([]);setScope([]);setView(ROOT_VIEW);setMulti(false);setP(old=>({...old,scene:last.before,history:old.history.slice(0,-1)}))}
 async function reset(){if(!confirm('Effacer ce diorama et les créations locales ?'))return;setReady(false);setPlaying(false);try{const fresh=empty();await queue.current.catch(()=>{});await save(fresh);try{localStorage.removeItem('sticky-library-favorites');localStorage.removeItem('sticky-svg-favorites-v1')}catch{}setP(fresh);setSelected([]);setScope([]);setView(ROOT_VIEW);setPlacingPivot(false);setShowLibrary(false);setTab('Atelier');setMessage('Atelier vide.')}catch(e){setMessage(String(e))}finally{setReady(true)}}
 const active=nodes.find(n=>n.id===selected.at(-1)),isGroup=canEnter(p,active);
 return <div className="app"><header><button className="sticky-brand" onClick={()=>goTo('Atelier')} aria-label="StickyStache, atelier"><img src={import.meta.env.BASE_URL+'brand/icon-192.png'} alt=""/><span>Sticky<span>Stache</span></span></button><div className="local">{status}</div></header>
 <nav aria-label="Navigation principale">{(['Atelier','Stickers','Projet'] as const).map(t=><button key={t} className={tab===t?'active':''} aria-current={tab===t?'page':undefined} onClick={()=>goTo(t)}>{t}</button>)}</nav>
 {!ready?<main>{status}</main>:<main>{message&&<div className="notice" role="status">{message}<button aria-label="Fermer" onClick={()=>setMessage('')}>×</button></div>}
 {tab==='Stickers'&&<section><StickyLibrary onAdd={i=>void addSticker(i)}/>{adding&&<p role="status">Ajout du sticker…</p>}</section>}
 {tab==='Projet'&&<section><h1>Mon diorama</h1><div className="toolbar"><button className="primary" disabled={!p.scene.length} onClick={()=>download(renderDioramaSvg(p), 'image/svg+xml','stickystache-diorama.svg')}>Exporter SVG animé</button><button disabled={!p.scene.length} onClick={()=>download(renderDioramaSvg(p,false),'image/svg+xml','stickystache-image.svg')}>Image SVG fixe</button><button onClick={()=>download(JSON.stringify(persistableProject(p)),'application/json','stickystache-projet.json')}>Sauvegarde JSON</button><button onClick={()=>void reset()}>Réinitialiser</button></div></section>}
 {tab==='Atelier'&&<section className="workbench"><div className="workbench-top"><h1>{scope.length?'Groupe · niv. '+scope.length:'Mon diorama'}</h1><div className="workbench-actions"><button title="Annuler" aria-label="Annuler" disabled={!p.history.length} onClick={undo}>↶</button><button className="primary" disabled={!nodes.length} onClick={()=>{setPlacingPivot(false);setPlaying(v=>!v)}}>{playing?'■ Stop':'▶ Jouer'}</button><button disabled={!p.scene.length} onClick={()=>download(renderDioramaSvg(p),'image/svg+xml','stickystache-diorama.svg')}>Exporter</button></div></div>
 <div className="group-breadcrumb" aria-label="Niveau du diorama">{scope.length>0?<><button onClick={()=>navigateScope(scope.slice(0,-1),scope.at(-1))}>← Niv. {scope.length-1}</button><button onClick={()=>navigateScope([])}>Scène</button><span>{scope.map((_,i)=>nameOf(p,nodeAt(p,scope.slice(0,i+1))?.ref??'')).join(' / ')}</span></>:<span>Scène · niv. 0</span>}</div>
 <React.Suspense fallback={<div className="stage loading-stage">Préparation de l’atelier…</div>}><ComposerStage key={scope.join('/')} p={scopeProject} view={view} placingPivot={placingPivot} onFinishPivot={()=>setPlacingPivot(false)} onEnter={enterGroup} selected={selected} onSelect={select} onCommit={edit} multi={multi} playing={playing} onStop={()=>setPlaying(false)} onLibraryDrop={(item,pt)=>void addSticker(item,pt)}/></React.Suspense>
 <div className="workbench-actions"><button className="primary" disabled={adding} aria-expanded={showLibrary||!nodes.length} onClick={()=>setShowLibrary(v=>!v)}>{adding?'Ajout…':'✦ Ajouter un sticker'}</button>{nodes.length>1&&<button className={multi?'chosen':''} onClick={groupSelection}>{multi?(selected.length>=2?'Grouper ('+selected.length+')':'Annuler sélection'):'Grouper'}</button>}</div>
 {!!nodes.length&&<div className="object-strip" aria-label="Éléments du niveau courant">{[...nodes].sort((a,b)=>a.depth-b.depth).map(n=><button key={n.id} aria-pressed={selected.includes(n.id)} className={selected.includes(n.id)?'chosen':''} onClick={()=>{setPlaying(false);setPlacingPivot(false);setSelected(old=>multi?(old.includes(n.id)?old.filter(x=>x!==n.id):[...old,n.id]):[n.id])}}><Thumb p={p} id={n.ref}/>{canEnter(p,n)?'▣ ':''}{nameOf(p,n.ref)}</button>)}</div>}
 {active&&<div className="quick-tool"><h2>{nameOf(p,active.ref)}</h2><div className="workbench-actions"><button aria-label="Réduire" onClick={()=>transform(.8,0)}>−</button><button aria-label="Agrandir" onClick={()=>transform(1.25,0)}>＋</button><button aria-label="Tourner à gauche" onClick={()=>transform(1,-15)}>↶ 15°</button><button aria-label="Tourner à droite" onClick={()=>transform(1,15)}>↷ 15°</button><button aria-label="Dupliquer" onClick={()=>{setPlaying(false);const d=duplicateSelection(nodes,selected);edit(d.scene,'duplicate');setSelected(d.ids);setMulti(false)}}>⧉</button><button aria-label="Supprimer" onClick={()=>{setPlaying(false);edit(nodes.filter(n=>!selected.includes(n.id)),'remove');setSelected([])}}>✕</button></div>
 <div className="workbench-actions group-actions"><button disabled={!selected.length} onClick={()=>{setPlaying(false);edit(reorderDepth(nodes,selected,'above'),'above')}}>Dessus ↑</button><button disabled={!selected.length} onClick={()=>{setPlaying(false);edit(reorderDepth(nodes,selected,'below'),'below')}}>Dessous ↓</button>{selected.length===1&&<button aria-pressed={placingPivot} className={placingPivot?'chosen':''} onClick={()=>{setPlaying(false);setPlacingPivot(v=>!v)}}>{placingPivot?'Annuler pivot':'◎ Pivot'}</button>}{placingPivot&&<button onClick={()=>{edit(nodes.map(n=>selected.includes(n.id)?{...n,pivot:{x:0,y:0}}:n),'pivot-center');setPlacingPivot(false)}}>Centrer</button>}{selected.length===1&&isGroup&&<><button className="primary" onClick={()=>enterGroup(active.id)}>Entrer · niv. {scope.length+1} ↳</button><button onClick={ungroupSelected}>Dégrouper</button></>}</div>{placingPivot&&<p className="subtle">Touche ou glisse le pivot à l’endroit voulu.</p>}
 <h2 style={{marginTop:12}}>Animation</h2><div className="quick-motion">{([[0,'Figé'],[.5,'Lent'],[1,'Normal'],[2,'Rapide']] as const).map(([v,label])=><button key={v} aria-pressed={(active.tempo??1)===v} className={(active.tempo??1)===v?'chosen':''} onClick={()=>tempo(v)}>{label}</button>)}</div></div>}
 {(showLibrary||!nodes.length)&&<div className="quick-tool"><StickyLibrary compact onAdd={i=>void addSticker(i)}/></div>}
 {!!nodes.length&&<details><summary>Mise en scène</summary><div className="workbench-actions"><button disabled={!selected.length} onClick={()=>{setPlaying(false);const b=selectionBounds(p,nodes,selected);if(b)edit(mirrorSelection(nodes,selected,center(b),'x'),'mirror')}}>Miroir</button><button onClick={()=>{if(confirm(scope.length?'Vider ce groupe ?':'Vider la scène ?')){setPlaying(false);edit([],'clear');setSelected([])}}}>Vider</button></div>{active&&<div className="quick-motion">{PRESETS.map(m=><button key={m.id} onClick={()=>stageMotion(m)}>{m.name}</button>)}<button onClick={()=>{edit(nodes.map(n=>selected.includes(n.id)?{...n,loops:[]}:n),'clear-stage-motion');setPlaying(true)}}>Mouvement neutre</button></div>}</details>}
 </section>}
 </main>}<footer>Créations locales · aucune IA</footer></div>
}
createRoot(document.getElementById('root')!).render(<App/>);
if(import.meta.env.PROD&&'serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(console.warn);
