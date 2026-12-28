export const svgData=(svg:string)=>'data:image/svg+xml;base64,'+btoa(svg);
export const isVector=(data:string)=>data.startsWith('data:image/svg+xml;base64,');
export function safeVectorData(data:string):boolean{
 if(!isVector(data)||data.length>2_000_000)return false;
 try{const s=atob(data.slice(data.indexOf(',')+1));return /^<svg\b[^>]*>[\s\S]*<\/svg>$/.test(s)&&!/[&]|<\s*[!?]|(?:\bon\w+|\bhref|\bstyle)\s*=|url\s*\(/i.test(s)&&[...s.matchAll(/<\/?([\w:-]+)/g)].every(m=>['svg','g','path','circle','ellipse','rect','line','polygon','polyline'].includes(m[1]))}catch{return false}
}
export const svgWrap=(w:number,h:number,body:string,x=0,y=0)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}">${body}</svg>`;
