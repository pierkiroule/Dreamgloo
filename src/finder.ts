export type Provider='openverse'|'nature'|'museum';
export type SourceChoice=Provider|'auto';
export type Result={id:string;title:string;url:string;thumbnail:string;foreign_landing_url:string;license:'cc0';license_url:string;creator:string;provider:Provider;institution?:string};
export type SearchPage={results:Result[];hasNext:boolean};
export const CC0='https://creativecommons.org/publicdomain/zero/1.0/';
export const PROVIDERS:Record<Provider,string>={openverse:'Openverse',nature:'iNaturalist · Vivant',museum:'Cleveland · Musée'};
const https=(x:unknown):x is string=>typeof x==='string'&&/^https:\/\//i.test(x);
const string=(x:unknown)=>typeof x==='string'?x:'';
type OpenverseResponse={results?:Array<{id:string;title:string;url:string;thumbnail:string;foreign_landing_url:string;license:string;creator:string}>;page_count?:number};
export function openversePage(data:OpenverseResponse,page:number):SearchPage{
 const results:Result[]=(data.results??[]).filter(r=>r.license==='cc0'&&https(r.url)&&https(r.foreign_landing_url)).map(r=>({id:'ov-'+r.id,title:r.title||'Photo',url:r.url,thumbnail:https(r.thumbnail)?r.thumbnail:r.url,foreign_landing_url:r.foreign_landing_url,license:'cc0',license_url:CC0,creator:r.creator||'',provider:'openverse'}));
 return {results,hasNext:page<Math.min(data.page_count??1,12)};
}
type NatureResponse={results?:Array<{id:number;uri?:string;taxon?:{name?:string;preferred_common_name?:string};photos?:Array<{id:number;license_code?:string;url?:string;attribution?:string;hidden?:boolean}>}>;total_results?:number;per_page?:number};
export function naturePage(data:NatureResponse,page:number):SearchPage{
 const results:Result[]=[];const seen=new Set<string>();
 for(const o of data.results??[]){for(const p of o.photos??[]){
  // Observation rights and photo rights are different: inspect every photo.
  if(p.license_code!=='cc0'||p.hidden||!https(p.url)||!Number.isFinite(p.id))continue;
  const id='inat-'+p.id;if(seen.has(id))continue;seen.add(id);
  const title=o.taxon?.preferred_common_name||o.taxon?.name||'Observation du vivant';
  const thumbnail=p.url.replace(/\/square\.(jpg|jpeg|png|webp)(\?.*)?$/i,'/medium.$1$2');
  const url=p.url.replace(/\/square\.(jpg|jpeg|png|webp)(\?.*)?$/i,'/large.$1$2');
  const creator=string(p.attribution).replace(/^\(c\)\s*/i,'').replace(/,?\s*(?:no rights reserved|CC0)\s*$/i,'').trim();
  results.push({id,title,url,thumbnail,foreign_landing_url:'https://www.inaturalist.org/photos/'+p.id,license:'cc0',license_url:CC0,creator,provider:'nature',institution:'iNaturalist'});
 }}
 return {results,hasNext:page*(data.per_page??20)<Math.min(data.total_results??0,200)};
}
type MuseumResponse={data?:Array<{id:number;title?:string;url?:string;share_license_status?:string;images?:{web?:{url?:string}};creators?:Array<{description?:string}>}>;info?:{total?:number}};
export function museumPage(data:MuseumResponse,page:number):SearchPage{
 const results:Result[]=(data.data??[]).filter(a=>a.share_license_status==='CC0'&&https(a.images?.web?.url)&&https(a.url)&&Number.isFinite(a.id)).map(a=>({id:'cma-'+a.id,title:a.title||'Objet du musée',url:a.images!.web!.url!,thumbnail:a.images!.web!.url!,foreign_landing_url:a.url!,license:'cc0',license_url:CC0,creator:(a.creators??[]).map(c=>c.description).filter(Boolean).join('; '),provider:'museum',institution:'Cleveland Museum of Art'}));
 return {results,hasNext:typeof data.info?.total==='number'?page*20<data.info.total:(data.data?.length??0)===20};
}
const natureTerms:Record<string,string>={oiseau:'bird',oiseaux:'bird',arbre:'tree',arbres:'tree',fleur:'flower',fleurs:'flower',papillon:'butterfly',criquet:'grasshopper',insecte:'insect',coquillage:'shell',champignon:'mushroom',renard:'fox',chat:'cat',chien:'dog'};
export function searchURL(provider:Provider,query:string,page:number):string{
 if(provider==='openverse')return 'https://api.openverse.org/v1/images/?'+new URLSearchParams({q:query,license:'cc0',page_size:'20',page:String(page),mature:'false'});
 if(provider==='nature')return 'https://api.inaturalist.org/v1/observations?'+new URLSearchParams({q:natureTerms[query.toLowerCase()]??query,photo_license:'cc0',photos:'true',per_page:'20',page:String(page),locale:'fr'});
 return 'https://openaccess-api.clevelandart.org/api/artworks/?'+new URLSearchParams({q:query,cc0:'1',has_image:'1',limit:'20',skip:String((page-1)*20)});
}
export async function searchProvider(provider:Provider,query:string,page:number):Promise<SearchPage>{
 const r=await fetch(searchURL(provider,query,page),{credentials:'omit',signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw Error(PROVIDERS[provider]+' · HTTP '+r.status);
 const d=await r.json();if(d.error)throw Error(PROVIDERS[provider]+' · service indisponible');
 return provider==='openverse'?openversePage(d,page):provider==='nature'?naturePage(d,page):museumPage(d,page);
}
