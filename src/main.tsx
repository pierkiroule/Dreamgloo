import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {commitScene,empty,instance,persistableProject,uid,type Instance,type Project} from './engine';
import {center,selectionBounds,duplicateSelection,mirrorSelection,transformSelection} from './transform';
import {masterDuration,makeMotionLoop,cycleDuration} from './loops';
import {PRESETS,type MotionAsset} from './motions';
import {load,save} from './storage';
import {StickyLibrary} from './StickyLibrary';
import {libraryBase,type LibraryItem} from './stickyLibrary';
import {insertVector} from './vectorStickers';
import {Thumb} from './SceneNode';
import {renderDioramaSvg} from './dioramaExport';
import './style.css';
const ComposerStage=React.lazy(()=>import('./ComposerStage').then(m=>({default:m.ComposerStage})));
const reducedMotion=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const nameOf=(p:Project,ref:string)=>p.symbols.find(s=>s.id===ref)?.name??p.fragments.find(f=>f.id===ref)?.name??'Sticker';
function download(data:string,type:string,name:string){const url=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
function App(){
 const [p,setP]=useState<Project>(empty),[ready,setReady]=useState(false),[status,setStatus]=useState('Chargement…'),[message,setMessage]=useState('');
 const [tab,setTab]=useState<'Atelier'|'Stickers'|'Projet'>('Atelier'),[selected,setSelected]=useState<string[]>([]),[playing,setPlaying]=useState(false),[showLibrary,setShowLibrary]=useState(false),[multi,setMulti]=useState(false),[adding,setAdding]=useState(false);
 const queue=useRef(Promise.resolve()),version=useRef(0),busy=useRef(false);
 useEffect(()=>{load().then(project=>{setP(project);setReady(true);setStatus('Local');setPlaying(project.scene.length>0&&!reducedMotion())}).catch(e=>{setStatus('Stockage indisponible');setMessage(String(e))})},[]);
 useEffect(()=>{if(!ready)return;const v=++version.current;setStatus('Sauvegarde…');queue.current=queue.current.catch(()=>{}).then(()=>save(p)).then(()=>{if(v===version.current)setStatus('Enregistré sur cet appareil')}).catch(e=>{setStatus('Échec sauvegarde');setMessage(String(e))})},[p,ready]);
 function edit(scene:Instance[],action:string){setP(old=>commitScene(old,scene,action))}
 function goTo(next:typeof tab){setTab(next);setMessage('');if(next!=='Atelier')setPlaying(false)}
 async function addSticker(i:LibraryItem,position?:{x:number;y:number}){
  if(busy.current)return;busy.current=true;setAdding(true);
  try{if(!/^[a-z0-9-]+$/.test(i.id)||!i.parts?.length||i.parts.length>100)throw Error('Sticker invalide.');
   const parts=await Promise.all(i.parts.map(async(part,index)=>{if(part.image!=='fragments/'+i.id+'-'+index+'.svg')throw Error('Source invalide');const r=await fetch(libraryBase()+part.image);if(!r.ok)throw Error('Sticker indisponible hors ligne.');return {...part,svg:await r.text()}}));
   const nodeId=uid(),sticker={name:i.name.fr,width:i.width,height:i.height,parts};
   insertVector(empty(),sticker,undefined,nodeId);
   setP(old=>insertVector(old,sticker,position??{x:400+((old.scene.length%5)-2)*55,y:260+((old.scene.length%3)-1)*42},nodeId));
   setSelected([nodeId]);setMulti(false);setPlaying(!reducedMotion());setShowLibrary(false);setTab('Atelier');setMessage('');
  }catch(e){setMessage(String(e))}finally{busy.current=false;setAdding(false)}
 }
 function select(ids:string[]){setPlaying(false);setSelected(ids)}
 function transform(scale:number,rotation:number){setPlaying(false);const b=selectionBounds(p,p.scene,selected);if(b)edit(transformSelection(p.scene,selected,center(b),center(b),scale,rotation),'transform')}
 function tempo(value:number){edit(p.scene.map(n=>selected.includes(n.id)?{...n,tempo:value}:n),'sticker-tempo');setPlaying(true)}
 function stageMotion(asset:MotionAsset){edit(p.scene.map(n=>selected.includes(n.id)?{...n,loops:[makeMotionLoop(uid(),asset,cycleDuration(masterDuration(p),4))]}:n),'stage-motion');setPlaying(true)}
 function undo(){const last=p.history.at(-1);if(!last)return;setPlaying(false);setSelected([]);setP(old=>({...old,scene:last.before,history:old.history.slice(0,-1)}))}
 async function reset(){if(!confirm('Effacer ce diorama et les créations locales ?'))return;setReady(false);setPlaying(false);try{const fresh=empty();await queue.current.catch(()=>{});await save(fresh);try{localStorage.removeItem('sticky-library-favorites');localStorage.removeItem('sticky-svg-favorites-v1')}catch{}setP(fresh);setSelected([]);setShowLibrary(false);setTab('Atelier');setMessage('Atelier vide.')}catch(e){setMessage(String(e))}finally{setReady(true)}}
 const active=p.scene.find(n=>n.id===selected.at(-1));
 return <div className="app"><header><button className="sticky-brand" onClick={()=>goTo('Atelier')} aria-label="StickyStache, atelier"><img src={import.meta.env.BASE_URL+'brand/icon-192.png'} alt=""/><span>Sticky<span>Stache</span></span></button><div className="local">{status}</div></header>
 <nav aria-label="Navigation principale">{(['Atelier','Stickers','Projet'] as const).map(t=><button key={t} className={tab===t?'active':''} aria-current={tab===t?'page':undefined} onClick={()=>goTo(t)}>{t}</button>)}</nav>
 {!ready?<main>{status}</main>:<main>{message&&<div className="notice" role="status">{message}<button aria-label="Fermer" onClick={()=>setMessage('')}>×</button></div>}
 {tab==='Stickers'&&<section><StickyLibrary onAdd={i=>void addSticker(i)}/>{adding&&<p role="status">Ajout du sticker…</p>}</section>}
 {tab==='Projet'&&<section><h1>Mon diorama</h1><div className="toolbar"><button className="primary" disabled={!p.scene.length} onClick={()=>download(renderDioramaSvg(p), 'image/svg+xml','stickystache-diorama.svg')}>Exporter SVG animé</button><button disabled={!p.scene.length} onClick={()=>download(renderDioramaSvg(p,false),'image/svg+xml','stickystache-image.svg')}>Image SVG fixe</button><button onClick={()=>download(JSON.stringify(persistableProject(p)),'application/json','stickystache-projet.json')}>Sauvegarde JSON</button><button onClick={()=>void reset()}>Réinitialiser</button></div></section>}
 {tab==='Atelier'&&<section className="workbench"><div className="workbench-top"><h1>Mon diorama</h1><div className="workbench-actions"><button title="Annuler" aria-label="Annuler" disabled={!p.history.length} onClick={undo}>↶</button><button className="primary" disabled={!p.scene.length} onClick={()=>setPlaying(v=>!v)}>{playing?'■ Stop':'▶ Jouer'}</button><button disabled={!p.scene.length} onClick={()=>download(renderDioramaSvg(p),'image/svg+xml','stickystache-diorama.svg')}>Exporter</button></div></div>
 <React.Suspense fallback={<div className="stage loading-stage">Préparation de l’atelier…</div>}><ComposerStage p={p} selected={selected} onSelect={select} onCommit={edit} multi={multi} playing={playing} onStop={()=>setPlaying(false)} onLibraryDrop={(item,pt)=>void addSticker(item,pt)}/></React.Suspense>
 <div className="workbench-actions"><button className="primary" disabled={adding} aria-expanded={showLibrary||!p.scene.length} onClick={()=>setShowLibrary(v=>!v)}>{adding?'Ajout…':'✦ Ajouter un sticker'}</button></div>
 {!!p.scene.length&&<div className="object-strip" aria-label="Stickers du diorama">{p.scene.map(n=><button key={n.id} aria-pressed={selected.includes(n.id)} className={selected.includes(n.id)?'chosen':''} onClick={()=>{setPlaying(false);setSelected(old=>multi?(old.includes(n.id)?old.filter(x=>x!==n.id):[...old,n.id]):[n.id])}}><Thumb p={p} id={n.ref}/>{nameOf(p,n.ref)}</button>)}</div>}
 {active&&<div className="quick-tool"><h2>{nameOf(p,active.ref)}</h2><div className="workbench-actions"><button aria-label="Réduire" onClick={()=>transform(.8,0)}>−</button><button aria-label="Agrandir" onClick={()=>transform(1.25,0)}>＋</button><button aria-label="Tourner à gauche" onClick={()=>transform(1,-15)}>↶ 15°</button><button aria-label="Tourner à droite" onClick={()=>transform(1,15)}>↷ 15°</button><button aria-label="Dupliquer" onClick={()=>{setPlaying(false);const d=duplicateSelection(p.scene,selected);edit(d.scene,'duplicate');setSelected(d.ids);setMulti(false)}}>⧉</button><button aria-label="Supprimer" onClick={()=>{setPlaying(false);edit(p.scene.filter(n=>!selected.includes(n.id)),'remove');setSelected([])}}>✕</button></div>
 <h2 style={{marginTop:12}}>Animation</h2><div className="quick-motion">{([[0,'Figé'],[.5,'Lent'],[1,'Normal'],[2,'Rapide']] as const).map(([v,label])=><button key={v} aria-pressed={(active.tempo??1)===v} className={(active.tempo??1)===v?'chosen':''} onClick={()=>tempo(v)}>{label}</button>)}</div></div>}
 {(showLibrary||!p.scene.length)&&<div className="quick-tool"><StickyLibrary compact onAdd={i=>void addSticker(i)}/></div>}
 {!!p.scene.length&&<details><summary>Mise en scène</summary><div className="workbench-actions"><button disabled={!selected.length} onClick={()=>{setPlaying(false);const b=selectionBounds(p,p.scene,selected);if(b)edit(mirrorSelection(p.scene,selected,center(b),'x'),'mirror')}}>Miroir</button><button className={multi?'chosen':''} onClick={()=>{setPlaying(false);setSelected([]);setMulti(!multi)}}>Sélection multiple</button><button disabled={!selected.length} onClick={()=>{setPlaying(false);edit([...p.scene.filter(n=>!selected.includes(n.id)),...p.scene.filter(n=>selected.includes(n.id)).map(n=>({...n,depth:Math.max(...p.scene.map(m=>m.depth))+1}))],'front')}}>Devant</button><button onClick={()=>{if(confirm('Vider la scène ?')){setPlaying(false);edit([],'clear');setSelected([])}}}>Vider</button></div>{active&&<div className="quick-motion">{PRESETS.map(m=><button key={m.id} onClick={()=>stageMotion(m)}>{m.name}</button>)}<button onClick={()=>{edit(p.scene.map(n=>selected.includes(n.id)?{...n,loops:[]}:n),'clear-stage-motion');setPlaying(true)}}>Mouvement neutre</button></div>}</details>}
 </section>}
 </main>}<footer>Créations locales · aucune IA</footer></div>
}
createRoot(document.getElementById('root')!).render(<App/>);
if(import.meta.env.PROD&&'serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(console.warn);
