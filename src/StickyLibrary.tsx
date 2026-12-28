import {useState} from 'react';
import catalog from './stickerCatalog.json';
import {filterLibrary,libraryBase,LIBRARY_MIME,type LibraryItem} from './stickyLibrary';
const labels:Record<string,string>={animals:'Animaux',anatomy:'Anatomie',instruments:'Instruments',tools:'Outils',nature:'Nature',mechanisms:'Mécanismes',architecture:'Architecture',curiosities:'Curiosités'};
// Compiled with this application build: an old service worker cannot supply a photo catalogue.
const items=(catalog as LibraryItem[]).filter(i=>i.image==='fragments/'+i.id+'.svg'&&i.thumbnail==='thumbnails/'+i.id+'.svg'&&i.parts?.length);
export function StickyLibrary({onAdd,compact=false}:{onAdd:(i:LibraryItem)=>void;compact?:boolean}){
 const [query,setQuery]=useState(''),[category,setCategory]=useState(''),[only,setOnly]=useState(false),[limit,setLimit]=useState(60);
 const [favorites,setFavorites]=useState<string[]>(()=>{try{const x=JSON.parse(localStorage.getItem('sticky-svg-favorites-v1')||'[]');return Array.isArray(x)?x.filter(v=>typeof v==='string'):[]}catch{return []}});

 function toggle(id:string){setFavorites(old=>{const next=old.includes(id)?old.filter(x=>x!==id):[...old,id];try{localStorage.setItem('sticky-svg-favorites-v1',JSON.stringify(next))}catch{}return next})}
 const visible=filterLibrary(items,query,category,only,favorites);
 return <div className="sticky-library">
 {!compact&&<div className="heading"><h1>StickyLibrary</h1><p>Des stickers vivants, prêts à composer.</p></div>}
 <div className="toolbar"><input aria-label="Rechercher dans la Library" placeholder="Rechercher…" value={query} onChange={e=>{setQuery(e.target.value);setLimit(60)}}/><><button aria-pressed={only} className={only?'chosen':''} onClick={()=>setOnly(!only)}>♥ Favoris</button><button disabled={!visible.length} onClick={()=>onAdd(visible[Math.floor(Math.random()*visible.length)])}>Surprise ✨</button></></div>
 <><div className="chips"><button className={!category?'chosen':''} onClick={()=>{setCategory('');setLimit(60)}}>Tout</button>{[...new Set(items.map(i=>i.category))].map(c=><button key={c} className={c===category?'chosen':''} onClick={()=>{setCategory(c);setLimit(60)}}>{labels[c]||c}</button>)}</div>
 {<><p className="subtle">{visible.length} stickers animés · touche un sticker pour l’ajouter.</p><div className="sticky-grid">{visible.slice(0,limit).map(i=><article key={i.id} className="sticky-tile"><button className="sticky-preview" title={'Ajouter '+i.name.fr} aria-label={'Ajouter '+i.name.fr} draggable onDragStart={e=>{e.dataTransfer.setData(LIBRARY_MIME,JSON.stringify(i));e.dataTransfer.effectAllowed='copy'}} onClick={()=>onAdd(i)}><picture><source media="(prefers-reduced-motion: reduce)" srcSet={libraryBase()+i.image}/><img src={libraryBase()+i.thumbnail} loading="lazy" decoding="async" alt=""/></picture><strong>{i.name.fr}</strong></button><button className="sticky-favorite" aria-label={(favorites.includes(i.id)?'Retirer des':'Ajouter aux')+' favoris : '+i.name.fr} aria-pressed={favorites.includes(i.id)} onClick={()=>toggle(i.id)}>{favorites.includes(i.id)?'♥':'♡'}</button><a className="sticky-credit" href={i.sourceUrl} target="_blank" rel="noreferrer" title={i.sourceTitle}>{i.license==='Original'?'Original':i.license} ↗</a></article>)}</div>{visible.length>limit&&<button onClick={()=>setLimit(n=>n+60)}>Voir plus</button>}{!visible.length&&<p>Aucun sticker trouvé.</p>}</>}</>
 </div>
}
