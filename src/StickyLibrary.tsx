import {useState} from 'react';
import catalog from './stickerCatalog.json';
import {filterLibrary,libraryBase,LIBRARY_MIME,type LibraryItem} from './stickyLibrary';
const labels:Record<string,string>={dreams:'Rêveries',animals:'Animaux',anatomy:'Corps',instruments:'Objets',tools:'Outils',nature:'Nature',mechanisms:'Machines',architecture:'Lieux',curiosities:'Curiosités'};
const items=(catalog as LibraryItem[]).filter(i=>i.image==='fragments/'+i.id+'.svg'&&i.thumbnail==='thumbnails/'+i.id+'.svg'&&i.parts?.length);
export function StickyLibrary({onAdd,compact=false,busy=false}:{onAdd:(i:LibraryItem)=>void;compact?:boolean;busy?:boolean}){
 const [query,setQuery]=useState(''),[category,setCategory]=useState(''),[only,setOnly]=useState(false);
 const [favorites,setFavorites]=useState<string[]>(()=>{try{const x=JSON.parse(localStorage.getItem('sticky-svg-favorites-v1')||'[]');return Array.isArray(x)?x.filter(v=>typeof v==='string'):[]}catch{return []}});
 function toggle(id:string){setFavorites(old=>{const next=old.includes(id)?old.filter(x=>x!==id):[...old,id];try{localStorage.setItem('sticky-svg-favorites-v1',JSON.stringify(next))}catch{}return next})}
 const visible=filterLibrary(items,query,category,only,favorites);
 return <div className="sticker-picker">
 {!compact&&<h2>Choisis un sticker</h2>}
 <div className="picker-tools"><input aria-label="Rechercher un sticker" placeholder="Chercher…" value={query} onChange={e=>setQuery(e.target.value)}/><button aria-pressed={only} className={only?'chosen':''} aria-label="Favoris" onClick={()=>setOnly(!only)}>♥</button><button disabled={busy||!visible.length} onClick={()=>onAdd(visible[Math.floor(Math.random()*visible.length)])}>✺ Surprise</button></div>
 <div className="picker-categories"><button className={!category?'chosen':''} aria-pressed={!category} onClick={()=>setCategory('')}>Tout</button>{[...new Set(items.map(i=>i.category))].map(c=><button key={c} className={c===category?'chosen':''} aria-pressed={c===category} onClick={()=>setCategory(c)}>{labels[c]||c}</button>)}</div>
 <div className="picker-grid">{visible.map(i=><article key={i.id} className="picker-tile"><button disabled={busy} className="picker-preview" aria-label={'Ajouter '+i.name.fr} draggable onDragStart={e=>{e.dataTransfer.setData(LIBRARY_MIME,JSON.stringify(i));e.dataTransfer.effectAllowed='copy'}} onClick={()=>onAdd(i)}><picture><source media="(prefers-reduced-motion: reduce)" srcSet={libraryBase()+i.image}/><img src={libraryBase()+i.thumbnail} loading="lazy" decoding="async" alt=""/></picture><span>{i.name.fr}</span></button><button className="picker-favorite" aria-label={(favorites.includes(i.id)?'Retirer des':'Ajouter aux')+' favoris : '+i.name.fr} aria-pressed={favorites.includes(i.id)} onClick={()=>toggle(i.id)}>{favorites.includes(i.id)?'♥':'♡'}</button></article>)}</div>{!visible.length&&<p>Aucun sticker trouvé.</p>}
 </div>
}
