import React,{useId,useMemo} from 'react';
import {affineTriangle,buildMesh,deformMesh,type Pin} from './rig';
import type {Point} from './engine';
import type {Box} from './transform';
import {uniformShift} from './rigInteraction';
export function MeshWarp({box,cover,pins,poses,children}:{box:Box;cover:Box;pins:Pin[];poses:Point[];children:React.ReactNode}){
 const id=useId();
 const shift=uniformShift(pins,poses),needMesh=!!pins.length&&!shift;
 const mesh=useMemo(()=>needMesh?buildMesh(box,pins,cover):null,[needMesh,box.x,box.y,box.w,box.h,cover.x,cover.y,cover.w,cover.h,JSON.stringify(pins)]);
 if(!pins.length)return <>{children}</>;
 if(shift)return <g transform={`translate(${shift.x} ${shift.y})`}>{children}</g>;
 if(!mesh)return <>{children}</>;
 const vertices=deformMesh(mesh,pins,poses);
 return <><defs><g id={id}>{children}</g>{mesh.triangles.map((t,i)=><clipPath key={i} id={id+'-tri-'+i} clipPathUnits="userSpaceOnUse"><polygon points={t.map(j=>mesh.vertices[j].x+','+mesh.vertices[j].y).join(' ')}/></clipPath>)}</defs>
  {mesh.triangles.map((t,i)=>{const src=t.map(j=>mesh.vertices[j]) as [Point,Point,Point],dst=t.map(j=>vertices[j]) as [Point,Point,Point],m=affineTriangle(src,dst);return m?<g key={i} transform={'matrix('+m.join(' ')+')'}><g clipPath={'url(#'+id+'-tri-'+i+')'}><use href={'#'+id}/></g></g>:null})}
 </>;
}
