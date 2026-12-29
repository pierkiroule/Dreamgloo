import type {StickerAnimation} from './vectorStickers.ts';
import {commitScene,instance,type Photo,type Project,type Point} from './engine.ts';
export type LibraryItem={id:string;name:{fr:string;en:string};category:string;tags:string[];image:string;thumbnail:string;license:'CC0'|'Public domain'|'Original';licenseUrl:string;sourceUrl:string;author:string;institution:string;sourceTitle:string;recordId:string;mediaUrl:string;width:number;height:number;pivot:Point;anchors?:Point[];parts?:{name:string;x:number;y:number;width:number;height:number;image:string;animation?:StickerAnimation}[]};
export const LIBRARY_MIME='application/x-stickystache-fragment';
export const libraryBase=()=>import.meta.env.BASE_URL+'stickers-v3/';
export function filterLibrary(items:LibraryItem[],query:string,category:string,favoritesOnly:boolean,favorites:string[]){
 const n=(s:string)=>s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
 const words=n(query).trim().split(/\s+/).filter(Boolean);
 return items.filter(i=>(!category||i.category===category)&&(!favoritesOnly||favorites.includes(i.id))&&words.every(w=>n([i.name.fr,i.name.en,i.category,i.sourceTitle,...i.tags].join(' ')).includes(w)));
}
export function insertLibrary(p:Project,item:LibraryItem,photo:Photo,position:Point={x:400,y:260},nodeId?:string):Project{
 const photoId='library-photo-'+item.id,ref='library-fragment-'+item.id;
 const photos=p.photos.some(a=>a.id===photoId)?p.photos:[...p.photos,{...photo,id:photoId}];
 const fragments=p.fragments.some(f=>f.id===ref)?p.fragments:[...p.fragments,{id:ref,photoId,name:item.name.fr,mask:{kind:'rect' as const,points:[{x:0,y:0},{x:photo.width,y:photo.height}]}}];
 const n={...instance(ref,position.x,position.y),scale:1};
 if(nodeId)n.id=nodeId;
 return commitScene({...p,photos,fragments},[...p.scene,n],'library-add');
}
export const libraryMeta=(i:LibraryItem):Partial<Photo>=>({source:i.sourceUrl,license:i.license,licenseUrl:i.licenseUrl,creator:i.author,sourceTitle:i.sourceTitle,institution:i.institution,recordId:i.recordId,mediaUrl:i.mediaUrl,tags:i.tags});
