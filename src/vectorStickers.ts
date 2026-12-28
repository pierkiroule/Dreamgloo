import {commitScene,instance,uid,type Photo,type Project,type Point} from './engine.ts';
export const PALETTE=['#292923','#f5e6ca','#e5b64b','#cf6946','#60958b','#ad747c','#886347','#8193b1'];
export type VectorPart={name:string; x:number;y:number;width:number;height:number;svg:string; color?:string};
export type VectorSticker={name:string;width:number;height:number;parts:VectorPart[]};
import {svgData,safeVectorData,svgWrap} from './vectorSvg.ts';
export {svgData,safeVectorData,svgWrap} from './vectorSvg.ts';
export function insertVector(p:Project,sticker:VectorSticker,position:Point={x:400,y:260},nodeId=uid()):Project{
 if(!sticker.parts.length||sticker.parts.length>100||sticker.width<=0||sticker.height<=0)throw Error('Sticker vide ou trop complexe.');
 const span=Math.max(sticker.width,sticker.height),children=[],photos=[...p.photos],fragments=[...p.fragments];
 for(const part of sticker.parts){
  const data=svgData(part.svg);if(!safeVectorData(data)||part.width<=0||part.height<=0)throw Error('SVG non autorisé.');
  const photo:Photo={id:uid(),name:part.name,data,width:part.width,height:part.height};
  const ref=uid();photos.push(photo);fragments.push({id:ref,photoId:photo.id,name:part.name,mask:{kind:'rect',points:[{x:0,y:0},{x:part.width,y:part.height}]}});
  children.push({...instance(ref,(part.x+part.width/2-sticker.width/2)*180/span,(part.y+part.height/2-sticker.height/2)*180/span),scale:Math.max(part.width,part.height)/span});
 }
 const symbol={id:uid(),name:sticker.name,children};
 return commitScene({...p,photos,fragments,symbols:[...p.symbols,symbol]},[...p.scene,{...instance(symbol.id,position.x,position.y),id:nodeId}],'vector-add');
}
export function recolorVector(data:string,color:string):string{
 if(!safeVectorData(data)||!/^#[0-9a-f]{6}$/i.test(color))return data;
 const svg=atob(data.slice(data.indexOf(',')+1));
 return svgData(svg.replace(/fill="(?!none")[^"]+"/g,`fill="${color}"`));
}
