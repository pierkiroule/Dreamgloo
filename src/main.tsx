import React,{useEffect,useId,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {searchablePhoto,photoRelations,persistableProject,bounds,maskPath,uid,empty,instance,group,commitScene,validateProject,type Project,type Photo,type Mask,type Instance} from './engine';
import {center,selectionBounds,mirrorSelection,duplicateSelection} from './transform';
import {load,save} from './storage';
import {seedStarter,FAMILIES,STARTER} from './catalog';
import {searchProvider,PROVIDERS,type Result,type SourceChoice,type Provider} from './finder';
import './style.css';
const ComposerStage=React.lazy(()=>import('./ComposerStage').then(m=>({default:m.ComposerStage})));
const SmartCutter=React.lazy(()=>import('./SmartCutter').then(m=>({default:m.SmartCutter})));

const photoPattern=/^image\/(png|jpeg|webp|gif)$/;
async function readPhoto(blob:Blob,name:string,meta:Partial<Photo>={}):Promise<Photo>{
 if(!photoPattern.test(blob.type))throw Error('Choisis une photo PNG, JPEG, WebP ou GIF.');
 if(blob.size>20*1024*1024)throw Error('Photo trop lourde (20 Mo maximum).');
 const data=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob)});
 const img=new Image();img.src=data;await img.decode();
 return {...meta,id:uid(),name,data,width:img.naturalWidth,height:img.naturalHeight};
}
function FragmentView({p,refId}:{p:Project;refId:string}){
 const clip=useId();const f=p.fragments.find(f=>f.id===refId);const photo=p.photos.find(a=>a.id===f?.photoId);
 if(!f||!photo)return null;
 const b=bounds(f.mask),s=180/Math.max(b.w,b.h);
 return <g transform={`scale(${s}) translate(${-b.x-b.w/2} ${-b.y-b.h/2})`}><defs><clipPath id={clip}><path d={maskPath(f.mask)} clipRule={f.mask.kind==='compound'?'evenodd':'nonzero'}/></clipPath></defs><image href={photo.data} width={photo.width} height={photo.height} clipPath={`url(#${clip})`}/></g>
}
function NodeView({p,node,depth=0}:{p:Project;node:Instance;depth?:number}){
 if(depth>32)return null;const def=p.symbols.find(s=>s.id===node.ref);
 return <g transform={`translate(${node.x} ${node.y}) rotate(${node.rotation}) scale(${node.scale*(node.flipX?-1:1)} ${node.scale*(node.flipY?-1:1)})`} opacity={node.opacity}>{def?def.children.map(n=><NodeView key={n.id} p={p} node={n} depth={depth+1}/>):<FragmentView p={p} refId={node.ref}/>}</g>
}
function Thumb({p,id}:{p:Project;id:string}){
 return <svg viewBox="-180 -180 360 360" aria-hidden="true"><NodeView p={p} node={{id,ref:id,x:0,y:0,scale:1,rotation:0,opacity:1,depth:0}}/></svg>
}
function App(){
 const [p,setP]=useState<Project>(empty),[ready,setReady]=useState(false),[tab,setTab]=useState('Trouver'),[message,setMessage]=useState(''),[storageStatus,setStorageStatus]=useState('Chargement…');
 const [photoId,setPhotoId]=useState(''),[cutSession,setCutSession]=useState(0);
 const [q,setQ]=useState(''),[results,setResults]=useState<Result[]>([]),[busy,setBusy]=useState(false),[pending,setPending]=useState<Result|null>(null);
 const [sourceChoice,setSourceChoice]=useState<SourceChoice>('auto'),[resolvedSource,setResolvedSource]=useState<Provider|null>(null);
 const [webMode,setWebMode]=useState(false),[photoQuery,setPhotoQuery]=useState(''),[family,setFamily]=useState('Toutes'),[detailId,setDetailId]=useState(''),[page,setPage]=useState(1),[hasNext,setHasNext]=useState(false),[lastQuery,setLastQuery]=useState('');
 const [selected,setSelected]=useState<string[]>([]),[multi,setMulti]=useState(false),[depthMode,setDepthMode]=useState(false),[symbolName,setSymbolName]=useState('');
 const [redo,setRedo]=useState<Instance[][]>([]);const writeQueue=useRef(Promise.resolve());const saveVersion=useRef(0);
 const photo=p.photos.find(a=>a.id===photoId);
 useEffect(()=>{load().then(x=>seedStarter(x,readPhoto)).then(({project,failed})=>{setP(project);setReady(true);setStorageStatus('Local');if(failed)setMessage(failed+' photo(s) de départ indisponibles. Elles seront retentées au prochain lancement.');}).catch(e=>{setStorageStatus('Stockage indisponible');setMessage(String(e));})},[]);
 useEffect(()=>{if(!ready)return;const version=++saveVersion.current;setStorageStatus('Sauvegarde…');writeQueue.current=writeQueue.current.catch(()=>{}).then(()=>save(p)).then(()=>{if(version===saveVersion.current)setStorageStatus('Enregistré sur cet appareil')}).catch(e=>{setStorageStatus('Échec sauvegarde');setMessage(String(e))});},[p,ready]);
 function openPhoto(id:string){setPhotoId(id);setCutSession(s=>s+1);setTab('Découper')}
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
 function edit(next:Instance[],action:string){setP(old=>commitScene(old,next,action));setRedo([])}
 function add(ref:string){const n=instance(ref,400+Math.random()*40-20,260);edit([...p.scene,n],'add');setSelected([n.id]);setMulti(false);setTab('Assembler')}
 function update(key:keyof Instance,value:number){edit(p.scene.map(n=>selected.includes(n.id)?{...n,[key]:value}:n),'transform')}
 function mirror(axis:'x'|'y'){const b=selectionBounds(p,p.scene,selected);if(b)edit(mirrorSelection(p.scene,selected,center(b),axis),'mirror-'+axis)}
 function undo(){const last=p.history.at(-1);if(!last)return;setRedo(x=>[...x,p.scene]);setP(old=>({...old,scene:last.before,history:old.history.slice(0,-1)}));setSelected([])}
 function redoScene(){const next=redo.at(-1);if(!next)return;setP(old=>commitScene(old,next,'redo'));setRedo(x=>x.slice(0,-1))}
 function download(){const url=URL.createObjectURL(new Blob([JSON.stringify(persistableProject(p))],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='dreamgloo-projet.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
 async function restore(file:File){try{const value=validateProject(JSON.parse(await file.text()));if(!confirm('Remplacer la collection actuelle ? Exporte-la avant si nécessaire.'))return;setP(value);setSelected([]);setRedo([]);setPhotoId('');setTab('Collection');setMessage('Projet restauré.')}catch(e){setMessage(String(e))}}
 function createSymbol(){if(!selected.length)return;setP(old=>group(old,selected,symbolName.trim()||'Invention '+(old.symbols.length+1)));setSelected([]);setSymbolName('');setRedo([]);setMessage('Invention rangée dans ta collection.')}
 const choices=[...p.fragments,...p.symbols].filter(f=>!q||tab!=='Collection'||f.name.toLocaleLowerCase().includes(q.toLocaleLowerCase()));
 const filteredPhotos=p.photos.filter(a=>searchablePhoto(a,photoQuery,family));
 const detail=p.photos.find(a=>a.id===detailId);
 const relations=detail?photoRelations(p,detail.id):null;
 function showPhoto(id:string){setDetailId(id);setWebMode(false);setTab('Trouver')}
 function updatePhoto(id:string,patch:Partial<Photo>){setP(old=>({...old,photos:old.photos.map(a=>a.id===id?{...a,...patch}:a)}))}
 const active=p.scene.find(n=>n.id===selected.at(-1));
 return <div className="app"><header><div className="brand">dreamgloo<span>•°</span><small>Le studio de l’imaginaire vivant</small></div><div className="local">{storageStatus}</div></header>
 <nav>{[['Trouver','＋'],['Découper','✂'],['Collection','▦'],['Assembler','◈']].map(([t,i])=><button key={t} className={tab===t?'active':''} onClick={()=>{setTab(t);setMessage('');setQ('')}}><span>{i}</span>{t==='Trouver'?'Photothèque':t}</button>)}</nav>
 {!ready?<main><p>{storageStatus}</p></main>:<main>
 {message&&<div className="notice" role="status">{message}<button aria-label="Fermer" onClick={()=>setMessage('')}>×</button></div>}
 {tab==='Trouver'&&<section>
 <div className="heading"><h1>Photothèque</h1><p>Explore les images, leurs fragments et leurs inventions.</p></div>
 <div className="toolbar library-switch"><button className={!webMode?'chosen':''} onClick={()=>{setWebMode(false);setDetailId('')}}>Mes photos · {p.photos.length}</button><button className={webMode?'chosen':''} onClick={()=>{setWebMode(true);setDetailId('')}}>Explorer le web CC0</button></div>
 <div className="import"><label className="primary">Importer une photo<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={e=>{const f=e.target.files?.[0];if(f)void addPhoto(f,f.name).catch(()=>{});e.target.value=''}}/></label><label className="secondary">Prendre une photo<input type="file" accept="image/*" capture="environment" onChange={e=>{const f=e.target.files?.[0];if(f)void addPhoto(f,f.name).catch(()=>{});e.target.value=''}}/></label></div>
 {webMode?<><form onSubmit={search} className="search"><input aria-label="Rechercher une photo CC0" placeholder="Oiseau, porte, lune…" value={q} onChange={e=>setQ(e.target.value)}/><button className="primary" disabled={busy}>{busy?'Patiente…':'Chercher'}</button></form>
 <div className="chips">{['bird','tree','door','moon','hand','chair','cloud','shell'].map(word=><button key={word} disabled={busy} onClick={()=>{setQ(word);void runSearch(word)}}>{({bird:'Oiseau',tree:'Arbre',door:'Porte',moon:'Lune',hand:'Main',chair:'Chaise',cloud:'Nuage',shell:'Coquillage'} as Record<string,string>)[word]}</button>)}</div>
 <div className="chips finder-sources" aria-label="Source des photographies">{([['auto','Auto'],['openverse','Openverse'],['nature','Vivant'],['museum','Musée']] as [SourceChoice,string][]).map(([id,label])=><button key={id} disabled={busy} className={sourceChoice===id?'chosen':''} aria-pressed={sourceChoice===id} onClick={()=>{setSourceChoice(id);setResults([]);setHasNext(false);setResolvedSource(null);setPending(null);setMessage('');if(q.trim())void runSearch(q,1,id)}}>{label}</button>)}</div>
 <p className="subtle">{resolvedSource?PROVIDERS[resolvedSource]+' · ':''}CC0 uniquement · sans clé API. La recherche est publique : aucun nom ni information patient. Vérifie la fiche d’origine. <a href={'https://openverse.org/search/image?'+new URLSearchParams({q,license:'cc0'})} target="_blank" rel="noreferrer">Ouvrir Openverse ↗</a></p>
 <div className="photos">{results.map(r=><article key={r.id}><img loading="lazy" src={r.thumbnail} alt={r.title} referrerPolicy="no-referrer"/><strong>{r.title}</strong><small>CC0 · {PROVIDERS[r.provider]} · {r.creator||'Auteur non indiqué'}</small><div className="inline"><a href={r.foreign_landing_url} target="_blank" rel="noreferrer">Source ↗</a><button disabled={busy} onClick={()=>void importResult(r)}>Importer</button></div></article>)}</div>{hasNext&&<button disabled={busy} onClick={()=>void runSearch(lastQuery,page+1)}>Plus de résultats</button>}
 {pending&&<div className="notice"><a href={pending.foreign_landing_url} target="_blank" rel="noreferrer">Fiche CC0 ↗</a><a href={pending.url} target="_blank" rel="noreferrer">Ouvrir l’image à télécharger ↗</a><label className="secondary">Importer le fichier téléchargé<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={e=>{const f=e.target.files?.[0];if(f)void addPhoto(f,pending.title,{source:pending.foreign_landing_url,license:pending.license,licenseUrl:pending.license_url,creator:pending.creator,institution:pending.institution,tags:[lastQuery].filter(Boolean)}).then(()=>setPending(null)).catch(()=>{});e.target.value=''}}/></label></div>}</>:detail&&relations?<div className="photo-detail">
 <button onClick={()=>setDetailId('')}>← Toutes les photos</button><div className="detail-grid"><img className="detail-image" src={detail.data} alt={detail.name}/><div><h2>{detail.name}</h2><p className="subtle">{detail.license?.toUpperCase()||'Photo personnelle · droits non renseignés'}{detail.creator?' · '+detail.creator:''}{detail.institution?' · '+detail.institution:''}</p>{detail.source&&<p><a href={detail.source} target="_blank" rel="noreferrer">Fiche d’origine ↗</a>{detail.licenseUrl&&<> · <a href={detail.licenseUrl} target="_blank" rel="noreferrer">Licence ↗</a></>}</p>}<label>Nom<input value={detail.name} onChange={e=>updatePhoto(detail.id,{name:e.target.value||'Photo'})}/></label><label>Famille<select value={detail.family||'Non classées'} onChange={e=>updatePhoto(detail.id,{family:e.target.value})}>{FAMILIES.map(f=><option key={f}>{f}</option>)}</select></label><label>Mots-clés<input key={detail.id} defaultValue={(Array.isArray(detail.tags)?detail.tags:[]).join(', ')} onBlur={e=>updatePhoto(detail.id,{tags:e.target.value.split(',').map(t=>t.trim()).filter(Boolean)})}/></label><button className="primary" onClick={()=>openPhoto(detail.id)}>✂ Découper cette photo</button></div></div>
 <h2>Fragments ({relations.fragments.length})</h2><div className="library">{relations.fragments.map(f=><button className="tile" key={f.id} onClick={()=>add(f.id)}><Thumb p={p} id={f.id}/>{f.name} · Ajouter</button>)}</div>{!relations.fragments.length&&<p className="subtle">Aucun fragment pour l’instant.</p>}
 <h2>Inventions liées ({relations.symbols.length})</h2><div className="library">{relations.symbols.map(f=><button className="tile" key={f.id} onClick={()=>add(f.id)}><Thumb p={p} id={f.id}/>{f.name} · Ajouter</button>)}</div><p className="subtle">{relations.sceneCount} élément(s) de la scène actuelle lié(s) à cette photo.</p></div>:<>
 <div className="toolbar"><input aria-label="Rechercher dans ma photothèque" placeholder="Rechercher dans ma photothèque" value={photoQuery} onChange={e=>setPhotoQuery(e.target.value)}/><select aria-label="Famille" value={family} onChange={e=>setFamily(e.target.value)}>{['Toutes',...FAMILIES].map(f=><option key={f}>{f}</option>)}</select></div>
 <p className="subtle">{filteredPhotos.length} photo(s) · {p.photos.filter(a=>STARTER.some(s=>s.id===a.id)).length} photos de départ Smithsonian CC0</p>
 <div className="photos">{filteredPhotos.map(a=>{const r=photoRelations(p,a.id);return <article key={a.id}><button className="photo-preview" onClick={()=>showPhoto(a.id)}><img src={a.data} alt={a.name}/><strong>{a.name}</strong></button><small>{a.family||'Non classées'} · {r.fragments.length} fragment(s)</small><div className="inline"><button onClick={()=>showPhoto(a.id)}>Explorer</button><button onClick={()=>openPhoto(a.id)}>✂ Découper</button></div></article>})}</div>{!filteredPhotos.length&&<p>Aucune photo dans cette sélection.</p>}</>}
 </section>}
 {tab==='Découper'&&<section><h1>Découpe un fragment.</h1>{photo&&<button onClick={()=>showPhoto(photo.id)}>← {photo.name}</button>}{!photo?<p>Choisis d’abord une photo dans la photothèque.</p>:<React.Suspense fallback={<p>Préparation du Cutter…</p>}><SmartCutter key={photo.id+'-'+cutSession} photo={photo} fragments={p.fragments.filter(f=>f.photoId===photo.id)} onSave={saveCut} onAdd={add} renderThumb={id=><Thumb p={p} id={id}/>}/></React.Suspense>}</section>}
 {tab==='Collection'&&<section><div className="heading"><h1>Ton cabinet de curiosités.</h1><p>Fragments et inventions, prêts à reprendre vie.</p></div><div className="toolbar"><input placeholder="Rechercher" value={q} onChange={e=>setQ(e.target.value)}/><button onClick={download}>Exporter le projet</button><label className="secondary">Restaurer<input type="file" accept=".json,application/json" onChange={e=>{const f=e.target.files?.[0];if(f)void restore(f);e.target.value=''}}/></label></div><div className="library">{choices.map(f=><button className="tile" key={f.id} onClick={()=>add(f.id)}><Thumb p={p} id={f.id}/><strong>{f.name}</strong><small>{'children'in f?'Invention':'Fragment'} · Ajouter</small></button>)}</div>{!choices.length&&<p>Ta collection attend tes premières découpes.</p>}</section>}
 {tab==='Assembler'&&<section><div className="heading compact"><h1>Assemble l’impossible.</h1><p>Déplace les fragments. Range une invention pour la réutiliser.</p></div><div className="toolbar"><button onClick={undo} disabled={!p.history.length}>↶ Annuler</button><button onClick={redoScene} disabled={!redo.length}>↷ Rétablir</button><button className={depthMode?'chosen':''} onClick={()=>setDepthMode(!depthMode)}>Profondeur</button><button onClick={()=>{if(confirm('Vider la scène ?')){edit([],'clear');setSelected([])}}}>Vider</button></div><p className="subtle">Glisse pour déplacer. Pince et tourne à deux doigts, ou utilise les poignées.</p><React.Suspense fallback={<div className="stage loading-stage">Préparation de l’atelier…</div>}><ComposerStage p={p} selected={selected} onSelect={setSelected} onCommit={edit} multi={multi} renderNode={n=><NodeView p={p} node={n}/>}/></React.Suspense><div className="toolbar"><button className={multi?'chosen':''} aria-pressed={multi} onClick={()=>setMulti(!multi)}>Sélection multiple</button><button onClick={()=>{setSelected(p.scene.map(n=>n.id));setMulti(false)}}>Tout sélectionner</button><button disabled={!selected.length} onClick={()=>{edit(p.scene.filter(n=>!selected.includes(n.id)),'remove');setSelected([])}}>Supprimer</button><button disabled={!selected.length} onClick={()=>{const d=duplicateSelection(p.scene,selected);edit(d.scene,'duplicate');setSelected(d.ids);setMulti(false)}}>⧉ Dupliquer</button><button disabled={!selected.length} onClick={()=>mirror('x')}>↔ Miroir</button><button disabled={!selected.length} onClick={()=>mirror('y')}>↕ Miroir</button></div>{active&&<div className="controls"><label>Opacité<input type="range" min="0.05" max="1" step=".05" value={active.opacity} onChange={e=>update('opacity',+e.target.value)}/></label>{depthMode&&<label>Plan<select value={active.depth} onChange={e=>update('depth',+e.target.value)}><option value="-1">Au loin</option><option value="0">Milieu</option><option value="1">Devant</option></select></label>}</div>}<div className="inline"><input placeholder="Nom de ton invention" value={symbolName} onChange={e=>setSymbolName(e.target.value)}/><button className="primary" disabled={!selected.length} onClick={createSymbol}>Ranger comme invention</button></div><h2>Ajouter un fragment ou une invention</h2><div className="library strip">{choices.map(f=><button className="tile" key={f.id} onClick={()=>add(f.id)}><Thumb p={p} id={f.id}/>{f.name}</button>)}</div></section>}
 </main>}<footer>Créations locales · aucune IA · prototype créatif, non destiné aux données cliniques réelles.</footer></div>
}
createRoot(document.getElementById('root')!).render(<App/>);
if(import.meta.env.PROD&&'serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(console.warn);
