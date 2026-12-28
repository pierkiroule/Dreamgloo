import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {searchablePhoto,photoRelations,persistableProject,saveCroppedSymbol,uid,empty,instance,group,commitScene,validGraph,validateProject,type Project,type Photo,type Mask,type Instance} from './engine';
import {center,selectionBounds,mirrorSelection,duplicateSelection,decomposeSelection,expandSymbolInstance,transformSelection} from './transform';
import {NodeView,Thumb} from './SceneNode';
import {nodeAt,makeMotionLoop,cycleDuration,masterDuration} from './loops';
import {PRESETS,type MotionAsset} from './motions';
import {load,save} from './storage';
import {FAMILIES,STARTER} from './catalog';
import {searchProvider,PROVIDERS,type Result,type SourceChoice,type Provider} from './finder';
import {StickyLibrary} from './StickyLibrary';
import {libraryBase,type LibraryItem} from './stickyLibrary';
import {photoFilter} from './photoStyle';
import {insertVector,recolorVector,PALETTE} from './vectorStickers';
import {isVector} from './vectorSvg';
import './style.css';
const VisualLooper=React.lazy(()=>import('./MotionStudio').then(m=>({default:m.MotionStudio})));
const ComposerStage=React.lazy(()=>import('./ComposerStage').then(m=>({default:m.ComposerStage})));
const SmartCutter=React.lazy(()=>import('./SmartCutter').then(m=>({default:m.SmartCutter})));
const InventionCutter=React.lazy(()=>import('./InventionCutter').then(m=>({default:m.InventionCutter})));

const photoPattern=/^image\/(png|jpeg|webp|gif)$/;
async function readPhoto(blob:Blob,name:string,meta:Partial<Photo>={}):Promise<Photo>{
 if(!photoPattern.test(blob.type))throw Error('Choisis une photo PNG, JPEG, WebP ou GIF.');
 if(blob.size>20*1024*1024)throw Error('Photo trop lourde (20 Mo maximum).');
 const data=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob)});
 const img=new Image();img.src=data;await img.decode();
 return {...meta,id:uid(),name,data,width:img.naturalWidth,height:img.naturalHeight};
}
function App(){
 const [p,setP]=useState<Project>(empty),[ready,setReady]=useState(false),[tab,setTab]=useState('Assembler'),[message,setMessage]=useState(''),[storageStatus,setStorageStatus]=useState('Chargement…');
 const [photoId,setPhotoId]=useState(''),[cutSession,setCutSession]=useState(0),[cutFragmentId,setCutFragmentId]=useState(''),[animReturnPath,setAnimReturnPath]=useState<string[]>([]);
 const [inventionTarget,setInventionTarget]=useState<{sourceId:string;editId?:string}|null>(null);
 const [q,setQ]=useState(''),[results,setResults]=useState<Result[]>([]),[busy,setBusy]=useState(false),[pending,setPending]=useState<Result|null>(null);
 const [sourceChoice,setSourceChoice]=useState<SourceChoice>('auto'),[resolvedSource,setResolvedSource]=useState<Provider|null>(null);
 const [webMode,setWebMode]=useState(false),[photoQuery,setPhotoQuery]=useState(''),[family,setFamily]=useState('Toutes'),[detailId,setDetailId]=useState(''),[page,setPage]=useState(1),[hasNext,setHasNext]=useState(false),[lastQuery,setLastQuery]=useState('');
 const [selected,setSelected]=useState<string[]>([]),[multi,setMulti]=useState(false),[depthMode,setDepthMode]=useState(false),[symbolName,setSymbolName]=useState('');
 const [showSticky,setShowSticky]=useState(false),[playing,setPlaying]=useState(false);const [redo,setRedo]=useState<Instance[][]>([]);const writeQueue=useRef(Promise.resolve());const saveVersion=useRef(0);
 const photo=p.photos.find(a=>a.id===photoId);
 useEffect(()=>{load().then(project=>{setP(project);setReady(true);setStorageStatus('Local');}).catch(e=>{setStorageStatus('Stockage indisponible');setMessage(String(e));})},[]);
 useEffect(()=>{if(!ready)return;const version=++saveVersion.current;setStorageStatus('Sauvegarde…');writeQueue.current=writeQueue.current.catch(()=>{}).then(()=>save(p)).then(()=>{if(version===saveVersion.current)setStorageStatus('Enregistré sur cet appareil')}).catch(e=>{setStorageStatus('Échec sauvegarde');setMessage(String(e))});},[p,ready]);
 function openPhoto(id:string){setCutFragmentId('');setInventionTarget(null);setPhotoId(id);setCutSession(s=>s+1);setTab('Découper')}
 async function addPhoto(blob:Blob,name:string,meta:Partial<Photo>={}){try{const a=await readPhoto(blob,name,meta);setP(old=>({...old,photos:[...old.photos,a]}));openPhoto(a.id);setMessage('Photo importée. Dessine ton fragment.')}catch(e){setMessage(String(e));throw e}}
 async function runSearch(query:string,nextPage=1,choice:SourceChoice=sourceChoice){if(!query.trim()||busy)return;setBusy(true);setMessage('');setPending(null);if(nextPage===1){setResults([]);setHasNext(false);setResolvedSource(null)}
 const candidates:Provider[]=nextPage>1&&resolvedSource?[resolvedSource]:choice==='auto'?['openverse','nature','museum']:[choice];
 let failures:string[]=[],success=false;
 try{for(const provider of candidates){try{const result=await searchProvider(provider,query.trim(),nextPage);success=true;if(!result.results.length&&nextPage===1&&candidates.length>1)continue;
 setResults(old=>nextPage===1?result.results:[...old,...result.results.filter(r=>!old.some(o=>o.id===r.id))]);setPage(nextPage);setLastQuery(query.trim());setResolvedSource(provider);setHasNext(result.hasNext);if(!result.results.length)setMessage('Aucun résultat CC0 dans cette page. Essaie un autre mot ou une autre source.');return
 }catch(e){failures.push(String(e))}}
 setMessage(success?'Aucun résultat CC0. Essaie un autre mot ou une autre source.':'Recherche indisponible pour cette source. Essaie une autre source ou importe une photo. '+failures.join(' · '));
 }finally{setBusy(false)}}
 function search(e:React.FormEvent){e.preventDefault();void runSearch(q)}
 async function importResult(r:Result){setBusy(true);try{const res=await fetch(r.url);if(!res.ok)throw Error('HTTP '+res.status);await addPhoto(await res.blob(),r.title||'Photo',{source:r.foreign_landing_url,license:r.license,licenseUrl:r.license_url,creator:r.creator,institution:r.institution,tags:[lastQuery].filter(Boolean)})}catch{setPending(r);setMessage('Import direct bloqué. Ouvre la source, vérifie les droits, télécharge la photo et importe-la manuellement.')}finally{setBusy(false)}}
 function saveCut(mask:Mask,name:string,existingId?:string):string{
 const id=existingId||uid();if(!photo)return id;
 const fragment={id,photoId:photo.id,name:name.trim()||'Fragment '+(p.fragments.length+1),mask};
 setP(old=>({...old,fragments:existingId?old.fragments.map(f=>f.id===id?fragment:f):[...old.fragments,fragment]}));return id;
 }
 function editFromAnimation(path:string[]){const node=nodeAt(p,path);if(!node)return;const f=p.fragments.find(x=>x.id===node.ref),s=p.symbols.find(x=>x.id===node.ref);setAnimReturnPath(path);if(f){openPhoto(f.photoId);setCutFragmentId(f.id)}else if(s)openInvention(s.id,!!s.crop)}
 function openInvention(id:string,retouch=false){const s=p.symbols.find(x=>x.id===id);if(!s)return;setPhotoId('');setInventionTarget(retouch&&s.crop?{sourceId:s.children[0].ref,editId:s.id}:{sourceId:id});setCutSession(x=>x+1);setMessage('');setTab('Découper')}
 function saveVariation(sourceId:string,mask:Mask,name:string,existingId?:string){const id=existingId||uid();const next=saveCroppedSymbol(p,sourceId,mask,name,id);setP(next);return id}
 function expandSelected(){if(p.scene.some(n=>selected.includes(n.id)&&n.loops?.some(l=>l.kind!=='pin')&&p.symbols.some(s=>s.id===n.ref))){setMessage('Cette invention porte des boucles. Retire ses boucles parentes dans Animer avant de la décomposer.');return}const d=decomposeSelection(p,selected);if(!d.changed)return;edit(d.scene,'decompose');setSelected(d.ids);setMulti(false);setMessage('Éléments décomposés dans la scène. L’invention originale reste dans ta collection.')}
 function expandLibrary(id:string){const parts=expandSymbolInstance(p,instance(id,400,260));if(!parts?.length)return;edit([...p.scene,...parts],'decompose-copy');setSelected(parts.map(n=>n.id));setTab('Assembler');setMulti(false);setMessage('Copie décomposée. L’invention originale est conservée.')}
 function edit(next:Instance[],action:string){setP(old=>commitScene(old,next,action));setRedo([])}
 function add(ref:string){const n=instance(ref,400+Math.random()*40-20,260);edit([...p.scene,n],'add');setSelected([n.id]);setMulti(false);setPlaying(false);setShowSticky(false);setTab('Assembler')}
 async function importLibrary(i:LibraryItem,position?:{x:number;y:number}){
  try{if(!/^[a-z0-9-]+$/.test(i.id)||!i.parts?.length||i.parts.length>100)throw Error('Sticker invalide.');
   const parts=await Promise.all(i.parts.map(async(part,index)=>{if(part.image!=='fragments/'+i.id+'-'+index+'.svg')throw Error('Source invalide');const r=await fetch(libraryBase()+part.image);if(!r.ok)throw Error('Sticker indisponible hors ligne.');return {...part,svg:await r.text()}}));
   const nodeId=uid(),sticker={name:i.name.fr,width:i.width,height:i.height,parts};
   // use functional update to retain compositions when several imports finish asynchronously
   insertVector(empty(),sticker,position,nodeId);setP(old=>insertVector(old,sticker,position??{x:400+((old.scene.length%5)-2)*55,y:260+((old.scene.length%3)-1)*42},nodeId));setSelected([nodeId]);setRedo([]);setMulti(false);setPlaying(false);setShowSticky(false);setTab('Assembler');setMessage('');
  }catch(e){setMessage(e instanceof Error?e.message:'Impossible d’importer ce sticker.')}
 }
 function recolorSelection(color:string){const refs=new Set(p.scene.filter(n=>selected.includes(n.id)).map(n=>n.ref));const ids=new Set(p.fragments.filter(f=>refs.has(f.id)).map(f=>f.photoId));setP(old=>({...old,photos:old.photos.map(a=>ids.has(a.id)&&isVector(a.data)?{...a,data:recolorVector(a.data,color)}:a)}))}

 function update(key:keyof Instance,value:number){edit(p.scene.map(n=>selected.includes(n.id)?{...n,[key]:value}:n),'transform')}
 function mirror(axis:'x'|'y'){const b=selectionBounds(p,p.scene,selected);if(b)edit(mirrorSelection(p.scene,selected,center(b),axis),'mirror-'+axis)}
 function undo(){const last=p.history.at(-1);if(!last)return;setRedo(x=>[...x,p.scene]);setP(old=>({...old,scene:last.before,history:old.history.slice(0,-1)}));setSelected([])}
 function redoScene(){const next=redo.at(-1);if(!next)return;setP(old=>commitScene(old,next,'redo'));setRedo(x=>x.slice(0,-1))}
 function download(){const url=URL.createObjectURL(new Blob([JSON.stringify(persistableProject(p))],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='stickystache-projet.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
 async function restore(file:File){try{const value=validateProject(JSON.parse(await file.text()));if(!confirm('Remplacer la collection actuelle ? Exporte-la avant si nécessaire.'))return;setP(value);setAnimReturnPath([]);setCutFragmentId('');setSelected([]);setRedo([]);setPhotoId('');setInventionTarget(null);setTab('Collection');setMessage('Projet restauré.')}catch(e){setMessage(String(e))}}
 async function resetWorkshop(){
  if(!confirm('Effacer définitivement toutes tes créations locales, photos personnelles, fragments, inventions, animations, favoris et historique ? La bibliothèque de stickers reste disponible.'))return;
  setReady(false);
  try{
   const fresh=empty();
   await writeQueue.current.catch(()=>{});
   await save(fresh);
   try{localStorage.removeItem('sticky-library-favorites');localStorage.removeItem('sticky-svg-favorites-v1')}catch{}
   setP(fresh);setSelected([]);setRedo([]);setAnimReturnPath([]);setPhotoId('');setCutFragmentId('');setInventionTarget(null);setDetailId('');setShowSticky(false);setQ('');setTab('Assembler');setMessage('Atelier réinitialisé. Tes créations personnelles ont été effacées.');
  }catch(e){setMessage('Réinitialisation incomplète : '+String(e))}
  finally{setReady(true)}
 }
 function createSymbol(){if(!selected.length)return;const next=group(p,selected,symbolName.trim()||'Invention '+(p.symbols.length+1));if(!validGraph(next)){setMessage('Imbrication trop profonde. Décompose une invention avant de la regrouper.');return}setP(next);setSelected([]);setSymbolName('');setRedo([]);setMessage('Invention rangée dans ta collection.')}
 const choices=[...p.fragments,...p.symbols].filter(f=>!q||tab!=='Collection'||f.name.toLocaleLowerCase().includes(q.toLocaleLowerCase()));
 const filteredPhotos=p.photos.filter(a=>searchablePhoto(a,photoQuery,family));
 const detail=p.photos.find(a=>a.id===detailId);
 const relations=detail?photoRelations(p,detail.id):null;
 function showPhoto(id:string){setDetailId(id);setWebMode(false);setTab('Trouver')}
 function updatePhoto(id:string,patch:Partial<Photo>){setP(old=>({...old,photos:old.photos.map(a=>a.id===id?{...a,...patch}:a)}))}
 const active=p.scene.find(n=>n.id===selected.at(-1));
 const activeSymbol=selected.length===1?p.symbols.find(s=>s.id===active?.ref):undefined;
 const hasSelectedSymbol=p.scene.some(n=>selected.includes(n.id)&&p.symbols.some(s=>s.id===n.ref));
 function quickTransform(scale:number,angle:number){setPlaying(false);const b=selectionBounds(p,p.scene,selected);if(b)edit(transformSelection(p.scene,selected,center(b),center(b),scale,angle),'transform')}
 function quickMotion(asset:MotionAsset){if(!selected.length)return;const duration=cycleDuration(masterDuration(p),4);edit(p.scene.map(n=>selected.includes(n.id)?{...n,loops:[makeMotionLoop(uid(),asset,duration)]}:n),'quick-motion');setPlaying(true)}
 function goTo(t:string){setPlaying(false);setTab(t);setMessage('');setQ('');if(t==='Trouver'){setDetailId('');setWebMode(false)}}
 return <div className="app"><header><button className="sticky-brand" onClick={()=>goTo('Accueil')} aria-label="StickyStache, accueil"><img src={import.meta.env.BASE_URL+'brand/icon-192.png'} alt=""/><span>Sticky<span>Stache</span></span></button><div className="header-controls">{tab==='Trouver'&&<button className="style-switch" aria-pressed={p.photoStyle!=='original'} title="Style magazine rétro — réversible" onClick={()=>setP(old=>({...old,photoStyle:old.photoStyle==='original'?'retro':'original'}))}>{p.photoStyle==='original'?'Original':'Rétro 70’s'}</button>}<div className="local">{storageStatus}</div></div></header>
 <nav aria-label="Navigation principale">{[['Assembler','◈'],['Library','✦'],['Collection','▦']].map(([t,i])=><button key={t} className={tab===t?'active':''} aria-current={tab===t?'page':undefined} onClick={()=>goTo(t)}><span aria-hidden="true">{i}</span>{t==='Library'?'Stickers':t==='Assembler'?'Atelier':t==='Animer'?'Looper':t==='Collection'?'Mes créations':t}</button>)}</nav>
 {!ready?<main><p>{storageStatus}</p></main>:<main>
 {message&&<div className="notice" role="status">{message}<button aria-label="Fermer" onClick={()=>setMessage('')}>×</button></div>}
 {tab==='Accueil'&&<section className="home-studio" aria-labelledby="home-title">
 <div className="home-hero"><div className="home-logo"><img src={import.meta.env.BASE_URL+'brand/stickystache.webp'} alt="StickyStache : appareil photo à moustache retroussée" width="768" height="768" fetchPriority="high"/></div><div className="home-copy"><h1 id="home-title">Le collage surréaliste de stickers animés <span>!</span></h1><p>Compose des inventions et donne-leur vie.</p><p className="home-signature">Cut. Stick. Loop. Forever.</p><div className="home-actions"><button className="primary" onClick={()=>goTo('Library')}>Entrer dans l’atelier <span aria-hidden="true">→</span></button>{p.scene.length>0&&<button className="secondary" onClick={()=>goTo('Assembler')}>Reprendre ma composition</button>}</div></div></div>
 <div className="home-flow" aria-label="Les étapes de l’atelier"><button onClick={()=>goTo('Library')}><span className="home-step-icon" aria-hidden="true">＋</span><span><strong>Choisis</strong><small>Choisis des stickers prêts à composer.</small></span><span aria-hidden="true">↗</span></button><button onClick={()=>goTo(p.fragments.length||p.symbols.length?'Assembler':'Library')}><span className="home-step-icon" aria-hidden="true">◈</span><span><strong>Assemble</strong><small>Invente quelque chose d’inattendu.</small></span><span aria-hidden="true">↗</span></button><button onClick={()=>goTo('Animer')}><span className="home-step-icon" aria-hidden="true">↻</span><span><strong>Anime</strong><small>Fais tourner tes inventions en boucle.</small></span><span aria-hidden="true">↗</span></button></div>
 <div className="home-privacy"><span>Ton atelier reste sur cet appareil.</span><span>Sans compte · Sans IA</span></div>
 </section>}
 {tab==='Trouver'&&<section>
 <div className="heading"><h1>Photothèque</h1><p>Explore les images, leurs fragments et leurs inventions.</p></div>
 <div className="toolbar library-switch"><button className={!webMode?'chosen':''} onClick={()=>{setWebMode(false);setDetailId('')}}>Mes photos · {p.photos.length}</button><button className={webMode?'chosen':''} onClick={()=>{setWebMode(true);setDetailId('')}}>Explorer le web CC0</button></div>
 <div className="import"><button className="primary" onClick={()=>goTo('Library')}>▦ Library</button><label className="primary">Importer une photo<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={e=>{const f=e.target.files?.[0];if(f)void addPhoto(f,f.name).catch(()=>{});e.target.value=''}}/></label><label className="secondary">Prendre une photo<input type="file" accept="image/*" capture="environment" onChange={e=>{const f=e.target.files?.[0];if(f)void addPhoto(f,f.name).catch(()=>{});e.target.value=''}}/></label></div>
 {webMode?<><form onSubmit={search} className="search"><input aria-label="Rechercher une photo CC0" placeholder="Oiseau, porte, lune…" value={q} onChange={e=>setQ(e.target.value)}/><button className="primary" disabled={busy}>{busy?'Patiente…':'Chercher'}</button></form>
 <div className="chips">{['bird','tree','door','moon','hand','chair','cloud','shell'].map(word=><button key={word} disabled={busy} onClick={()=>{setQ(word);void runSearch(word)}}>{({bird:'Oiseau',tree:'Arbre',door:'Porte',moon:'Lune',hand:'Main',chair:'Chaise',cloud:'Nuage',shell:'Coquillage'} as Record<string,string>)[word]}</button>)}</div>
 <div className="chips finder-sources" aria-label="Source des photographies">{([['auto','Auto'],['openverse','Openverse'],['nature','Vivant'],['museum','Musée']] as [SourceChoice,string][]).map(([id,label])=><button key={id} disabled={busy} className={sourceChoice===id?'chosen':''} aria-pressed={sourceChoice===id} onClick={()=>{setSourceChoice(id);setResults([]);setHasNext(false);setResolvedSource(null);setPending(null);setMessage('');if(q.trim())void runSearch(q,1,id)}}>{label}</button>)}</div>
 <p className="subtle">{resolvedSource?PROVIDERS[resolvedSource]+' · ':''}CC0 uniquement · sans clé API. La recherche est publique : aucun nom ni information patient. Vérifie la fiche d’origine. <a href={'https://openverse.org/search/image?'+new URLSearchParams({q,license:'cc0'})} target="_blank" rel="noreferrer">Ouvrir Openverse ↗</a></p>
 <div className="photos">{results.map(r=><article key={r.id}><img loading="lazy" src={r.thumbnail} alt={r.title} referrerPolicy="no-referrer"/><strong>{r.title}</strong><small>CC0 · {PROVIDERS[r.provider]} · {r.creator||'Auteur non indiqué'}</small><div className="inline"><a href={r.foreign_landing_url} target="_blank" rel="noreferrer">Source ↗</a><button disabled={busy} onClick={()=>void importResult(r)}>Importer</button></div></article>)}</div>{hasNext&&<button disabled={busy} onClick={()=>void runSearch(lastQuery,page+1)}>Plus de résultats</button>}
 {pending&&<div className="notice"><a href={pending.foreign_landing_url} target="_blank" rel="noreferrer">Fiche CC0 ↗</a><a href={pending.url} target="_blank" rel="noreferrer">Ouvrir l’image à télécharger ↗</a><label className="secondary">Importer le fichier téléchargé<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={e=>{const f=e.target.files?.[0];if(f)void addPhoto(f,pending.title,{source:pending.foreign_landing_url,license:pending.license,licenseUrl:pending.license_url,creator:pending.creator,institution:pending.institution,tags:[lastQuery].filter(Boolean)}).then(()=>setPending(null)).catch(()=>{});e.target.value=''}}/></label></div>}</>:detail&&relations?<div className="photo-detail">
 <button onClick={()=>setDetailId('')}>← Toutes les photos</button><div className="detail-grid"><img style={{filter:photoFilter(p.photoStyle)}} className="detail-image" src={detail.data} alt={detail.name}/><div><h2>{detail.name}</h2><p className="subtle">{detail.license?.toUpperCase()||'Photo personnelle · droits non renseignés'}{detail.creator?' · '+detail.creator:''}{detail.institution?' · '+detail.institution:''}</p>{detail.source&&<p><a href={detail.source} target="_blank" rel="noreferrer">Fiche d’origine ↗</a>{detail.licenseUrl&&<> · <a href={detail.licenseUrl} target="_blank" rel="noreferrer">Licence ↗</a></>}</p>}<label>Nom<input value={detail.name} onChange={e=>updatePhoto(detail.id,{name:e.target.value||'Photo'})}/></label><label>Famille<select value={detail.family||'Non classées'} onChange={e=>updatePhoto(detail.id,{family:e.target.value})}>{FAMILIES.map(f=><option key={f}>{f}</option>)}</select></label><label>Mots-clés<input key={detail.id} defaultValue={(Array.isArray(detail.tags)?detail.tags:[]).join(', ')} onBlur={e=>updatePhoto(detail.id,{tags:e.target.value.split(',').map(t=>t.trim()).filter(Boolean)})}/></label><button className="primary" onClick={()=>openPhoto(detail.id)}>✂ Découper cette photo</button></div></div>
 <h2>Fragments ({relations.fragments.length})</h2><div className="library">{relations.fragments.map(f=><button className="tile" key={f.id} onClick={()=>add(f.id)}><Thumb p={p} id={f.id}/>{f.name} · Ajouter</button>)}</div>{!relations.fragments.length&&<p className="subtle">Aucun fragment pour l’instant.</p>}
 <h2>Inventions liées ({relations.symbols.length})</h2><div className="library">{relations.symbols.map(f=><button className="tile" key={f.id} onClick={()=>add(f.id)}><Thumb p={p} id={f.id}/>{f.name} · Ajouter</button>)}</div><p className="subtle">{relations.sceneCount} élément(s) de la scène actuelle lié(s) à cette photo.</p></div>:<>
 <div className="toolbar"><input aria-label="Rechercher dans ma photothèque" placeholder="Rechercher dans ma photothèque" value={photoQuery} onChange={e=>setPhotoQuery(e.target.value)}/><select aria-label="Famille" value={family} onChange={e=>setFamily(e.target.value)}>{['Toutes',...FAMILIES].map(f=><option key={f}>{f}</option>)}</select></div>
 <p className="subtle">{filteredPhotos.length} photo(s) · {p.photos.filter(a=>STARTER.some(s=>s.id===a.id)).length} photos de départ Smithsonian CC0</p>
 <div className="photos">{filteredPhotos.map(a=>{const r=photoRelations(p,a.id);return <article key={a.id}><button className="photo-preview" onClick={()=>showPhoto(a.id)}><img style={{filter:photoFilter(p.photoStyle)}} src={a.data} alt={a.name}/><strong>{a.name}</strong></button><small>{a.family||'Non classées'} · {r.fragments.length} fragment(s)</small><div className="inline"><button onClick={()=>showPhoto(a.id)}>Explorer</button><button onClick={()=>openPhoto(a.id)}>✂ Découper</button></div></article>})}</div>{!filteredPhotos.length&&<p>Aucune photo dans cette sélection.</p>}</>}
 </section>}
 {tab==='Library'&&<section><StickyLibrary p={p} onAdd={i=>void importLibrary(i)} onPersonal={add} onEdit={openInvention}/></section>}
 {tab==='Découper'&&<section>{animReturnPath.length>0&&<button className="primary" onClick={()=>goTo('Animer')}>← Retour à l’animation</button>}<h1>{inventionTarget?'Métamorphose une invention.':'Découpe un fragment.'}</h1>{inventionTarget?<><button onClick={()=>goTo('Collection')}>← Mes inventions</button><React.Suspense fallback={<p>Préparation du Cutter…</p>}><InventionCutter key={inventionTarget.sourceId+'-'+cutSession} p={p} sourceId={inventionTarget.sourceId} editId={inventionTarget.editId} onSave={saveVariation} onAdd={add}/></React.Suspense></>:<>{photo&&<button onClick={()=>showPhoto(photo.id)}>← {photo.name}</button>}{!photo?<p>Choisis une photo dans la photothèque ou une invention dans la collection.</p>:<React.Suspense fallback={<p>Préparation du Cutter…</p>}><SmartCutter key={photo.id+'-'+cutSession} photo={photo} photoStyle={p.photoStyle} initialFragment={p.fragments.find(f=>f.id===cutFragmentId&&f.photoId===photo.id)} fragments={p.fragments.filter(f=>f.photoId===photo.id)} onSave={saveCut} onAdd={add} renderThumb={id=><Thumb p={p} id={id}/>}/></React.Suspense>}</>}</section>}
 {tab==='Collection'&&<section><div className="heading"><h1>Ton cabinet de curiosités.</h1><p>Stickers et inventions, prêts à reprendre vie.</p></div><div className="toolbar"><input placeholder="Rechercher" value={q} onChange={e=>setQ(e.target.value)}/><button onClick={download}>Exporter le projet</button><button onClick={()=>void resetWorkshop()}>Réinitialiser mon atelier</button><label className="secondary">Restaurer<input type="file" accept=".json,application/json" onChange={e=>{const f=e.target.files?.[0];if(f)void restore(f);e.target.value=''}}/></label></div><div className="library">{choices.map(f=>'children'in f?<article className="tile invention-tile" key={f.id}><button className="invention-preview" onClick={()=>add(f.id)}><Thumb p={p} id={f.id}/><strong>{f.name}</strong></button><small>{f.crop?'Variation · '+(p.symbols.find(s=>s.id===f.children[0]?.ref)?.name||'Invention source'):f.children.length+' élément(s)'}</small><div className="invention-actions"><button onClick={()=>openInvention(f.id)}>✂ Redécouper</button>{f.crop&&<button onClick={()=>openInvention(f.id,true)}>Retoucher le masque</button>}<button onClick={()=>expandLibrary(f.id)}>{f.crop?'Restaurer la source':'Décomposer'}</button></div></article>:<button className="tile" key={f.id} onClick={()=>add(f.id)}><Thumb p={p} id={f.id}/><strong>{f.name}</strong><small>Fragment · Ajouter</small></button>)}</div>{!choices.length&&<p>Ta collection attend tes premiers stickers.</p>}</section>}
 {tab==='Assembler'&&<section className="workbench">
 <div className="workbench-top"><h1>Mon collage</h1><div className="workbench-actions"><button title="Annuler" aria-label="Annuler" disabled={!p.history.length} onClick={()=>{setPlaying(false);undo()}}>↶</button><button className="primary" disabled={!p.scene.length} onClick={()=>setPlaying(v=>!v)}>{playing?'■ Stop':'▶ Jouer'}</button></div></div>
 <React.Suspense fallback={<div className="stage loading-stage">Préparation de l’atelier…</div>}><ComposerStage p={p} selected={selected} onSelect={ids=>{setSelected(ids);setPlaying(false)}} onCommit={edit} multi={multi} playing={playing} onStop={()=>setPlaying(false)} onLibraryDrop={(item,pt)=>void importLibrary(item,pt)}/></React.Suspense>
 <div className="workbench-actions"><button className="primary" aria-expanded={showSticky||!p.scene.length} onClick={()=>setShowSticky(v=>!v)}>✦ Ajouter un sticker</button>{p.scene.length>0&&<button onClick={()=>{setPlaying(false);setSelected([]);setMulti(!multi)}} className={multi?'chosen':''}>{multi?'✓ Multi-sélection':'Sélection multiple'}</button>}</div>
 {!!p.scene.length&&<div className="object-strip" aria-label="Éléments du collage">{p.scene.map(n=><button key={n.id} aria-pressed={selected.includes(n.id)} className={selected.includes(n.id)?'chosen':''} onClick={()=>{setPlaying(false);setSelected(old=>multi?(old.includes(n.id)?old.filter(x=>x!==n.id):[...old,n.id]):[n.id])}}><Thumb p={p} id={n.ref}/>{p.symbols.find(s=>s.id===n.ref)?.name??p.fragments.find(f=>f.id===n.ref)?.name??'Sticker'}</button>)}</div>}
 {active&&<div className="quick-tool"><h2>{p.symbols.find(s=>s.id===active.ref)?.name??p.fragments.find(f=>f.id===active.ref)?.name??'Sticker'}{selected.length>1?' · '+selected.length+' éléments':''}</h2>
 <div className="workbench-actions"><button aria-label="Réduire" onClick={()=>quickTransform(.8,0)}>−</button><button aria-label="Agrandir" onClick={()=>quickTransform(1.25,0)}>＋</button><button aria-label="Tourner à gauche" onClick={()=>quickTransform(1,-15)}>↶ 15°</button><button aria-label="Tourner à droite" onClick={()=>quickTransform(1,15)}>↷ 15°</button><button onClick={()=>{setPlaying(false);const d=duplicateSelection(p.scene,selected);edit(d.scene,'duplicate');setSelected(d.ids);setMulti(false)}}>⧉</button><button aria-label="Supprimer la sélection" onClick={()=>{setPlaying(false);edit(p.scene.filter(n=>!selected.includes(n.id)),'remove');setSelected([])}}>✕</button></div>
 <h2 style={{marginTop:12}}>Mouvement</h2><div className="quick-motion">{PRESETS.map(m=><button key={m.id} className={active.loops?.some(l=>l.kind==='motion'&&l.motion.id===m.id&&l.enabled)?'chosen':''} onClick={()=>quickMotion(m)}>{m.name}</button>)}<button onClick={()=>{setPlaying(false);edit(p.scene.map(n=>selected.includes(n.id)?{...n,loops:[]}:n),'clear-motion')}}>Aucun</button></div>
 {hasSelectedSymbol&&<div className="workbench-actions"><button onClick={()=>{setPlaying(false);expandSelected()}}>Dissocier</button><button onClick={()=>{setAnimReturnPath([active.id]);goTo('Animer')}}>Éditer les parties ↗</button></div>}
 </div>}
 {(showSticky||!p.scene.length)&&<div className="quick-tool"><StickyLibrary compact p={p} onAdd={i=>void importLibrary(i)} onPersonal={id=>{add(id);setShowSticky(false)}} onEdit={openInvention}/></div>}
 {!!p.scene.length&&<details><summary>Plus d’outils</summary><div className="workbench-actions"><button disabled={!redo.length} onClick={redoScene}>Rétablir</button><button disabled={!selected.length} onClick={()=>mirror('x')}>Miroir</button><button onClick={()=>{if(confirm('Vider la scène ?')){setPlaying(false);edit([],'clear');setSelected([])}}}>Vider</button><button onClick={()=>{setAnimReturnPath(active?[active.id]:[]);goTo('Animer')}}>Looper avancé</button></div>
 {active&&!activeSymbol&&p.photos.some(a=>a.id===p.fragments.find(f=>f.id===active.ref)?.photoId&&isVector(a.data))&&<div className="toolbar"><span>Couleur</span>{PALETTE.map(c=><button key={c} className="color-swatch" aria-label={'Recolorer en '+c} style={{background:c}} onClick={()=>recolorSelection(c)}/>)}</div>}
 <div className="inline"><input placeholder="Nom de ton invention" value={symbolName} onChange={e=>setSymbolName(e.target.value)}/><button disabled={!selected.length} onClick={createSymbol}>Grouper</button></div></details>}
 </section>}

 {tab==='Animer'&&<React.Suspense fallback={<p>Préparation du looper…</p>}><VisualLooper p={p} initialPath={animReturnPath} onEdit={editFromAnimation} onChange={x=>{setP(old=>x.scene!==old.scene?commitScene({...x,scene:old.scene},x.scene,'animation'):x);setRedo([])}} onCompose={()=>goTo('Assembler')}/></React.Suspense>}
 </main>}<footer>Créations locales · aucune IA · prototype créatif, non destiné aux données cliniques réelles.</footer></div>
}
createRoot(document.getElementById('root')!).render(<App/>);
if(import.meta.env.PROD&&'serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(console.warn);
