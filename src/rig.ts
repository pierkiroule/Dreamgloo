import type {Instance,Point} from './engine.ts';
// Legacy V0.8 import schema only. No mesh renderer or editable rig remains.
export type PinKind='mobile'|'anchor'|'joint';
export type Pin=Point&{id:string;kind:PinKind;parentId?:string};
export type Rig={pins:Pin[]};
const MAX_PINS=24;
const dist2=(a:Point,b:Point)=>(a.x-b.x)**2+(a.y-b.y)**2;
export function validRig(n:Instance):boolean{
 const pins=n.rig?.pins;
 if(n.rig!==undefined&&(!Array.isArray(pins)||pins.length>MAX_PINS||!pins.every((p,i)=>p&&typeof p.id==='string'&&p.id.length>0&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&['mobile','anchor','joint'].includes(p.kind)&&!pins.slice(0,i).some(q=>q.id===p.id||dist2(q,p)<1e-8)&&(p.kind==='joint'?pins.slice(0,i).some(q=>q.id===p.parentId):p.parentId===undefined))))return false;
 return (n.loops??[]).every(l=>l.kind!=='pin'||!!pins?.some(p=>p.id===l.pinId&&p.kind!=='anchor'));
}
