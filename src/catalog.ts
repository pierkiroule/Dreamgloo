import starter from './starter.json';
import {type Photo,type Project} from './engine';
export const STARTER=starter;
export const FAMILIES=['Vivant','Personnages','Passages','Objets','Horizons','Matières','Non classées'];
export async function seedStarter(p:Project,decode:(blob:Blob,name:string,meta:Partial<Photo>)=>Promise<Photo>):Promise<{project:Project;failed:number}>{
 const existing=new Set(p.photos.map(a=>a.id));
 const missing=STARTER.filter(a=>!existing.has(a.id));
 const results=await Promise.allSettled(missing.map(async item=>{
  const r=await fetch(import.meta.env.BASE_URL+item.file);
  if(!r.ok)throw Error('Photo de départ indisponible');
  const {file,...meta}=item;
  const a=await decode(await r.blob(),item.name,meta);
  return {...a,id:item.id};
 }));
 return {project:{...p,photos:[...p.photos,...results.flatMap(r=>r.status==='fulfilled'?[r.value]:[])]},failed:results.filter(r=>r.status==='rejected').length};
}
