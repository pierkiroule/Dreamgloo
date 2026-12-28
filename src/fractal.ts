import {uid,validGraph,type Project} from './engine.ts';
import {nodeAt,updateNode} from './loops.ts';
import {expandSymbolInstance} from './transform.ts';
// Copy-on-write along the selected branch, not the whole scene.
// A child edited after detaching cannot mutate other occurrences of its ancestors.
export function detachReference(p:Project,path:string[]):Project{
 let next=p;
 for(let i=1;i<=path.length;i++){
  const prefix=path.slice(0,i),n=nodeAt(next,prefix);if(!n)return p;
  const f=next.fragments.find(f=>f.id===n.ref),s=next.symbols.find(s=>s.id===n.ref),id=uid();
  if(!f&&!s)return p;
  next=f?{...next,fragments:[...next.fragments,{...f,id,name:f.name+' · copie'}]}:{...next,symbols:[...next.symbols,{...s!,id,name:s!.name+' · copie'}]};
  next=updateNode(next,prefix,{ref:id});
 }
 return validGraph(next)?next:p;
}
export function decomposeAt(p:Project,path:string[]):Project{
 const n=nodeAt(p,path);if(!n)return p;
 const parts=expandSymbolInstance(p,n);if(!parts?.length)return p;
 const expand=(nodes:typeof p.scene)=>nodes.flatMap(v=>v.id===n.id?parts:[v]);
 if(path.length===1)return {...p,scene:expand(p.scene)};
 const parent=nodeAt(p,path.slice(0,-1)),def=p.symbols.find(s=>s.id===parent?.ref);
 if(!def||def.crop)return p;
 const next={...p,symbols:p.symbols.map(s=>s.id===def.id?{...s,children:expand(s.children)}:s)};
 return validGraph(next)?next:p;
}
export function groupAt(p:Project,scope:string[],ids:string[],name?:string):{project:Project;path:string[]}{
 const parent=nodeAt(p,scope),def=p.symbols.find(s=>s.id===parent?.ref),nodes=scope.length?def?.children:p.scene;
 if(!nodes||def?.crop||def?.atomic)return {project:p,path:[]};
 const selected=nodes.filter(n=>ids.includes(n.id));if(selected.length<2)return {project:p,path:[]};
 const first=selected[0],x=selected.reduce((a,n)=>a+n.x,0)/selected.length,y=selected.reduce((a,n)=>a+n.y,0)/selected.length;
 const symbol={id:uid(),name:name?.trim()||'Invention '+(p.symbols.length+1),children:selected.map(n=>({...n,x:n.x-x,y:n.y-y}))};
 const n={id:uid(),ref:symbol.id,x,y,scale:1,rotation:0,opacity:1,depth:first.depth};
 const children=nodes.flatMap(v=>v.id===first.id?[n]:ids.includes(v.id)?[]:[v]);
 const next={...p,scene:scope.length?p.scene:children,symbols:[...p.symbols.map(s=>s.id===def?.id?{...s,children}:s),symbol]};
 return validGraph(next)?{project:next,path:[...scope,n.id]}:{project:p,path:[]};
}
