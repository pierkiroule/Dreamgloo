// Fixed airy 1970–80s editorial print palette. Original illustrations, no external assets.
export const palette = {ink:'#36454b',cream:'#f3e9d5',gold:'#c9a15d',red:'#bc755b',teal:'#547d83',pink:'#bd9390',brown:'#987956',blue:'#7b94ad'};
const shades = {
 cream:['#fff8e6','#e4cda9'], gold:['#f4d897','#c28e4b'], red:['#e8b99a','#a75b51'],
 teal:['#b5c8c0','#47717c'], pink:['#ecd0ba','#b37e83'], brown:['#d8c0a0','#8c6a58'], blue:['#dce4e8','#738ea9']
};
export const printDefs = '<defs>'+Object.entries(shades).map(([name,[a,b]])=>`<linearGradient id="ss-${name}" x1="0%" y1="0%" x2="24%" y2="100%"><stop offset="0%" stop-color="${a}"/><stop offset="100%" stop-color="${b}"/></linearGradient>`).join('')+'<pattern id="ss-dark" patternUnits="userSpaceOnUse" width="7" height="9"><path d="M1 7L4 4" stroke="#36454b" stroke-width=".48" opacity=".20"/><circle cx="2" cy="2" r=".42" fill="#36454b" opacity=".25"/><circle cx="6" cy="7" r=".3" fill="#36454b" opacity=".18"/></pattern><pattern id="ss-light" patternUnits="userSpaceOnUse" width="8" height="8"><path d="M-1 7L7 -1" stroke="#f3e9d5" stroke-width=".5" opacity=".22"/><circle cx="2" cy="2" r=".5" fill="#f3e9d5" opacity=".22"/></pattern></defs>';
// The overprint follows closed geometry exactly, including its holes. No expensive
// blur, embedded image, filter, script, remote references or runtime styling.
export function printArtwork(body) {
 return body.replace(/<(path|ellipse|rect|circle|polygon)\b[^>]*\/>/g,shape=>{
  const color=/\bfill="([^"]+)"/.exec(shape)?.[1];
  const name=Object.keys(palette).find(k=>palette[k]===color);
  if(!name)return shape;
  const painted=name==='ink'?shape:shape.replace(/\bfill="[^"]+"/,`fill="url(#ss-${name})"`);
  const overlay=shape.replace(/\bfill="[^"]+"/,'fill="url(#'+(name==='ink'?'ss-light':'ss-dark')+')"').replace(/\bstroke="[^"]+"/,'stroke="none"');
  return painted+overlay;
 });
}
