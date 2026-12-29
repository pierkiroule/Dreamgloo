import {safeVectorData} from './vectorSvg.ts';
import {validCanvasFrame} from './canvasView.ts';
import type {Box} from './transform.ts';
import {type PhotoStyle} from './photoStyle.ts';
import {recoverLegacyMotion} from './legacyMotion.ts';
import {validMotionLibrary,type MotionAsset} from './motions.ts';
import {validRig,type Rig} from './rig.ts';
import {validLoop,type VisualLoop} from './loops.ts';
export type Point={x:number;y:number};
// SVG/DOM points can have non-cloneable platform prototypes. Keep only numbers.
export const plainPoint=(p:Point):Point=>({x:p.x,y:p.y});
export type Mask={kind:'lasso'|'polygon'|'rect'|'ellipse'|'compound';points:Point[];polygons?:Point[][][]};
export type Photo={id:string;name:string;data:string;width:number;height:number;source?:string;license?:string;creator?:string;licenseUrl?:string;family?:string;tags?:string[];sourceTitle?:string;institution?:string;recordId?:string;mediaUrl?:string};
export type Fragment={id:string;name:string;photoId:string;mask:Mask};
export type Instance={id:string;ref:string;x:number;y:number;scale:number;rotation:number;opacity:number;depth:number;flipX?:boolean;flipY?:boolean;loops?:VisualLoop[];rig?:Rig;pivot?:Point;tempo?:number};
export type SymbolDefinition={id:string;name:string;children:Instance[];crop?:Mask;atomic?:boolean};
export type Operation={id:string;time:number;action:string;before:Instance[];after:Instance[]};
export type Project={version:1;exportFrame?:Box;photoStyle?:PhotoStyle;loopDuration?:number;motions?:MotionAsset[];photos:Photo[];fragments:Fragment[];symbols:SymbolDefinition[];scene:Instance[];history:Operation[]};
export const uid=()=>crypto.randomUUID();
export const empty=():Project=>({version:1,photos:[],fragments:[],symbols:[],scene:[],history:[]});
export function mapMask(mask:Mask,fn:(p:Point)=>Point):Mask{
 return {...mask,points:mask.points.map(fn),...(mask.polygons?{polygons:mask.polygons.map(poly=>poly.map(ring=>ring.map(fn)))}:{})};
}
export function persistableProject(p:Project):Project{
 return {...p,fragments:p.fragments.map(f=>({...f,mask:mapMask(f.mask,plainPoint)})),symbols:p.symbols.map(s=>s.crop?{...s,crop:mapMask(s.crop,plainPoint)}:s)};
}
export function maskPoints(mask:Mask):Point[]{return mask.kind==='compound'?(mask.polygons??[]).flat(2):mask.points}
export function bounds(mask:Mask){
 const pts=maskPoints(mask);if(!pts.length)return {x:0,y:0,w:0,h:0};
 let x=Infinity,y=Infinity,x2=-Infinity,y2=-Infinity;
 for(const p of pts){x=Math.min(x,p.x);y=Math.min(y,p.y);x2=Math.max(x2,p.x);y2=Math.max(y2,p.y);}
 return {x,y,w:x2-x,h:y2-y};
}
const ringPath=(pts:Point[])=>pts.length<2?'':pts.map((p,i)=>`${i?'L':'M'}${p.x} ${p.y}`).join(' ')+'Z';
export function maskPath(mask:Mask){
 if(mask.kind==='compound')return (mask.polygons??[]).map(poly=>poly.map(ringPath).join(' ')).join(' ');
 if(mask.points.length<2)return '';
 const {x,y,w,h}=bounds(mask);
 if(mask.kind==='rect')return `M${x} ${y}h${w}v${h}h-${w}Z`;
 if(mask.kind==='ellipse')return `M${x} ${y+h/2}a${w/2} ${h/2} 0 1 0 ${w} 0a${w/2} ${h/2} 0 1 0 -${w} 0Z`;
 return ringPath(mask.points);
}
export function validMask(mask:Mask):boolean{
 const point=(p:Point)=>!!p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
 if(!mask||!Array.isArray(mask.points)||!mask.points.every(point))return false;
 if(mask.kind==='compound'){
  if(!Array.isArray(mask.polygons)||!mask.polygons.length||!mask.polygons.every(poly=>Array.isArray(poly)&&poly.length>0&&poly.every(ring=>Array.isArray(ring)&&ring.length>=3&&ring.every(point))))return false;
 }else if(!['lasso','polygon','rect','ellipse'].includes(mask.kind)||mask.points.length<2)return false;
 const b=bounds(mask);return b.w>0&&b.h>0&&maskPoints(mask).length<=250000;
}
export function instance(ref:string,x=400,y=260):Instance{return {id:uid(),ref,x,y,scale:1,rotation:0,opacity:1,depth:0};}
export function commitScene(p:Project,scene:Instance[],action:string):Project{
 return {...p,scene,history:[...p.history,{id:uid(),time:Date.now(),action,before:p.scene,after:scene}].slice(-150)};
}
export function group(p:Project,ids:string[],name:string):Project {
 const children=p.scene.filter(n=>ids.includes(n.id));if(!children.length)return p;
 const x=children.reduce((s,n)=>s+n.x,0)/children.length,y=children.reduce((s,n)=>s+n.y,0)/children.length;
 const symbol={id:uid(),name,children:children.map(n=>({...n,x:n.x-x,y:n.y-y}))};
 return commitScene({...p,symbols:[...p.symbols,symbol]},[...p.scene.filter(n=>!ids.includes(n.id)),instance(symbol.id,x,y)],'group');
}
export function validGraph(p:Project):boolean{
 const defs=new Map(p.symbols.map(s=>[s.id,s])),frags=new Set(p.fragments.map(f=>f.id));
 const visit=(ref:string,anc:Set<string>,depth:number):boolean=>{
 if(depth>32||anc.has(ref))return false;
 if(frags.has(ref))return true;
 const s=defs.get(ref);return !!s&&s.children.every(n=>visit(n.ref,new Set([...anc,ref]),depth+1));
 };
 return p.symbols.every(s=>visit(s.id,new Set(),0))&&p.scene.every(n=>visit(n.ref,new Set(),0));
}
export function validateProject(raw:unknown):Project{
 if(!raw||typeof raw!=='object')throw Error('Projet invalide');
 const p=raw as Project;
 const str=(s:unknown)=>typeof s==='string'&&s.length>0;
 const num=(n:unknown)=>typeof n==='number'&&Number.isFinite(n);
 const inst=(n:Instance)=>n&&str(n.id)&&str(n.ref)&&[n.x,n.y,n.scale,n.rotation,n.opacity,n.depth].every(num)&&n.scale>0&&(n.tempo===undefined||(num(n.tempo)&&n.tempo>=0&&n.tempo<=8))&&(n.pivot===undefined||(n.pivot!==null&&num(n.pivot.x)&&num(n.pivot.y)))&&(n.flipX===undefined||typeof n.flipX==='boolean')&&(n.flipY===undefined||typeof n.flipY==='boolean')&&n.opacity>=0&&n.opacity<=1&&(n.loops===undefined||(Array.isArray(n.loops)&&n.loops.length<=100&&n.loops.every(validLoop)&&new Set(n.loops.map(l=>l.id)).size===n.loops.length))&&validRig(n);
 if(!validMotionLibrary(p.motions)||p.version!==1||(p.exportFrame!==undefined&&!validCanvasFrame(p.exportFrame))||(p.photoStyle!==undefined&&p.photoStyle!=='retro'&&p.photoStyle!=='original')||(p.loopDuration!==undefined&&(!Number.isInteger(p.loopDuration)||p.loopDuration<1||p.loopDuration>60))||!['photos','fragments','symbols','scene','history'].every(k=>Array.isArray((p as unknown as Record<string,unknown>)[k])))throw Error('Format non reconnu');
 const ids=[...p.photos,...p.fragments,...p.symbols].map(x=>x.id);
 if(new Set(ids).size!==ids.length||!p.photos.every(a=>str(a.id)&&str(a.name)&&typeof a.data==='string'&&(/^data:image\/(png|jpeg|webp|gif);base64,/.test(a.data)||safeVectorData(a.data))&&num(a.width)&&num(a.height)&&a.width>0&&a.height>0)||!p.fragments.every(f=>str(f.id)&&str(f.name)&&p.photos.some(a=>a.id===f.photoId)&&validMask(f.mask))||!p.symbols.every(s=>str(s.id)&&str(s.name)&&(s.atomic===undefined||typeof s.atomic==='boolean')&&Array.isArray(s.children)&&s.children.every(inst)&&(s.crop===undefined||(validMask(s.crop)&&s.children.length===1&&p.symbols.some(src=>src.id===s.children[0].ref)&&s.children[0].x===0&&s.children[0].y===0&&s.children[0].scale===1&&s.children[0].rotation===0&&s.children[0].opacity===1&&!s.children[0].flipX&&!s.children[0].flipY)))||!p.scene.every(inst)||!p.history.every(e=>e&&str(e.id)&&num(e.time)&&str(e.action)&&Array.isArray(e.before)&&Array.isArray(e.after)&&e.before.every(inst)&&e.after.every(inst))||!validGraph(p))throw Error('Données ou références invalides');
 return recoverLegacyMotion(p);
}

export function searchablePhoto(photo:Photo,query:string,family='Toutes'):boolean{
 const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const hay=norm([photo.name,photo.family,photo.sourceTitle,photo.creator,...(Array.isArray(photo.tags)?photo.tags:[])].filter(x=>typeof x==='string').join(' '));
 return (family==='Toutes'||(photo.family||'Non classées')===family)&&norm(query.trim()).split(/\s+/).every(word=>hay.includes(word));
}
export function photoRelations(p:Project,photoId:string){
 const fragments=p.fragments.filter(f=>f.photoId===photoId);
 const refs=new Set(fragments.map(f=>f.id));
 // Fixed point also finds nested parents, without recursion or double counting.
 let changed=true;
 while(changed){changed=false;for(const s of p.symbols){if(!refs.has(s.id)&&s.children.some(n=>refs.has(n.ref))){refs.add(s.id);changed=true}}}
 return {fragments,symbols:p.symbols.filter(s=>refs.has(s.id)),sceneCount:p.scene.filter(n=>refs.has(n.ref)).length};
}

export function saveCroppedSymbol(p:Project,sourceId:string,mask:Mask,name:string,id:string=uid()):Project{
 if(!validMask(mask)||!p.symbols.some(s=>s.id===sourceId)||sourceId===id)throw Error('Invention ou masque invalide.');
 const previous=p.symbols.find(s=>s.id===id);
 if(previous&&(!previous.crop||previous.children[0]?.ref!==sourceId))throw Error('Cette invention ne peut pas être remplacée.');
 if(!previous&&(p.photos.some(a=>a.id===id)||p.fragments.some(f=>f.id===id)))throw Error('Identifiant déjà utilisé.');
 const symbol:SymbolDefinition={id,name:name.trim()||'Invention découpée',children:previous?.children??[instance(sourceId,0,0)],crop:mapMask(mask,plainPoint)};
 const next={...p,symbols:previous?p.symbols.map(s=>s.id===id?symbol:s):[...p.symbols,symbol]};
 if(!validGraph(next))throw Error('Imbrication trop profonde ou circulaire.');
 return next;
}
