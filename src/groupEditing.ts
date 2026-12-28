import {commitScene,instance,uid,validGraph,type Instance,type Project} from './engine.ts';
import {childrenAt,nodeAt} from './loops.ts';
import {expandSymbolInstance} from './transform.ts';

export function canEnter(p:Project,n:Instance|undefined):boolean{
 const s=p.symbols.find(s=>s.id===n?.ref);return !!s&&!s.atomic&&!s.crop;
}
// Copy-on-write for the entire edited branch: linked copies keep their previous definition.
// The scene's ref change is recorded by the existing undo history.
export function replaceScope(p:Project,scope:string[],children:Instance[],action:string,extra=p):Project{
 if(!scope.length){const next=commitScene(extra,children,action);return validGraph(next)?next:p}
 const symbols=[...extra.symbols];
 function visit(nodes:Instance[],level:number):Instance[]|null{
  const target=nodes.find(n=>n.id===scope[level]),def=symbols.find(s=>s.id===target?.ref);
  if(!target||!def||def.atomic||def.crop)return null;
  const next=level===scope.length-1?children:visit(def.children,level+1);
  if(!next)return null;
  const copy={...def,id:uid(),children:next};symbols.push(copy);
  return nodes.map(n=>n.id===target.id?{...n,ref:copy.id}:n);
 }
 const next=visit(extra.scene,0);if(!next)return p;
 const result=commitScene({...extra,symbols,scene:p.scene,history:p.history},next,action);
 return validGraph(result)?result:p;
}
export function makeGroup(p:Project,scope:string[],ids:string[],name:string):{project:Project;id?:string}{
 if(scope.length&&!canEnter(p,nodeAt(p,scope)))return {project:p};
 const nodes=[...childrenAt(p,scope)].sort((a,b)=>a.depth-b.depth),chosen=nodes.filter(n=>ids.includes(n.id));if(chosen.length<2)return {project:p};
 const x=chosen.reduce((a,n)=>a+n.x,0)/chosen.length,y=chosen.reduce((a,n)=>a+n.y,0)/chosen.length;
 const symbol={id:uid(),name,children:chosen.map(n=>({...n,x:n.x-x,y:n.y-y}))};
 const n={...instance(symbol.id,x,y),depth:chosen.at(-1)!.depth};
 const children=nodes.flatMap(v=>v.id===chosen.at(-1)!.id?[n]:ids.includes(v.id)?[]:[v]);
 const next=replaceScope(p,scope,children,'group',{...p,symbols:[...p.symbols,symbol]});
 return next===p?{project:p}:{project:next,id:n.id};
}
export function ungroup(p:Project,scope:string[],id:string):{project:Project;ids:string[]}{
 const nodes=childrenAt(p,scope),n=nodes.find(n=>n.id===id);if(!n||!canEnter(p,n))return {project:p,ids:[]};
 const parts=expandSymbolInstance(p,n);if(!parts)return {project:p,ids:[]};
 return {project:replaceScope(p,scope,nodes.flatMap(v=>v.id===id?parts:[v]),'ungroup'),ids:parts.map(n=>n.id)};
}

// One step within the current level only. Preserve relative order of selected objects.
export function reorderDepth(nodes:Instance[],ids:string[],direction:'above'|'below'):Instance[]{
 const order=[...nodes].sort((a,b)=>a.depth-b.depth),selected=new Set(ids);
 if(direction==='above'){for(let i=order.length-2;i>=0;i--)if(selected.has(order[i].id)&&!selected.has(order[i+1].id))[order[i],order[i+1]]=[order[i+1],order[i]]}
 else{for(let i=1;i<order.length;i++)if(selected.has(order[i].id)&&!selected.has(order[i-1].id))[order[i],order[i-1]]=[order[i-1],order[i]]}
 return order.map((n,depth)=>({...n,depth}));
}
