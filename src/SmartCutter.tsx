import {photoFilter,type PhotoStyle} from './photoStyle';
import React,{useEffect,useId,useRef,useState} from 'react';
import {bounds,maskPath,validMask,type Fragment,type Mask,type Photo,type Point} from './engine';
import {blankMask,brushMask,colorSelection,combineMask,gradient,invertMask,regularizeMask,smoothMask,snapContour} from './cutGeometry';
type Tool='lasso'|'polygon'|'rect'|'ellipse'|'wand'|'contour'|'brush'|'eraser'|'hand';
type Camera={x:number;y:number;w:number;h:number};
type Raster={data:Uint8ClampedArray;width:number;height:number;edges:Float32Array};
type Props={photo:Photo;fragments:Fragment[];onSave:(mask:Mask,name:string,id?:string)=>string;onAdd:(id:string)=>void;renderThumb:(id:string)=>React.ReactNode;startFull?:boolean;initialFragment?:Fragment;variation?:boolean;photoStyle?:PhotoStyle};
const tools:[Tool,string,string][]=[['lasso','〰','Lasso'],['contour','⌁','Contour'],['wand','✦','Baguette'],['polygon','⬠','Polygone'],['rect','□','Rectangle'],['ellipse','○','Ellipse'],['brush','＋','Pinceau'],['eraser','−','Gomme'],['hand','✋','Navigation']];
const hint:Record<Tool,string>={lasso:'Dessine autour du sujet.',contour:'Suis le bord approximativement : le tracé se cale sur les contrastes proches.',wand:'Touche une couleur pour sélectionner la zone connectée. Ajuste la tolérance.',polygon:'Touche les sommets puis ferme le contour.',rect:'Trace un rectangle.',ellipse:'Trace une ellipse.',brush:'Peins les zones à garder.',eraser:'Efface les zones à retirer. Le pinceau peut les restaurer.',hand:'Déplace la photo. Deux doigts pour zoomer.'};
const midpoint=(a:Point,b:Point):Point=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
const dist=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
function clampCamera(c:Camera,w:number,h:number):Camera{
 const width=Math.max(w/8,Math.min(w,c.w)),height=width*h/w;
 return {x:Math.max(0,Math.min(w-width,c.x)),y:Math.max(0,Math.min(h-height,c.y)),w:width,h:height};
}
function at(svg:SVGSVGElement,x:number,y:number):Point{
 const m=svg.getScreenCTM();if(!m)return {x,y};const p=new DOMPoint(x,y).matrixTransform(m.inverse());return {x:p.x,y:p.y};
}
export function SmartCutter({photo,fragments,onSave,onAdd,renderThumb,startFull=false,initialFragment,variation=false,photoStyle}:Props){
 const w=photo.width,h=photo.height,full={x:0,y:0,w,h};
 const initialMask=():Mask=>startFull?{kind:'rect',points:[{x:0,y:0},{x:w,y:h}]}:blankMask();
 const [mask,setMask]=useState<Mask>(()=>initialFragment?.mask??initialMask()),[tool,setTool]=useState<Tool>(startFull?'eraser':'lasso'),[mode,setMode]=useState<'replace'|'add'|'erase'>('replace');
 const [draft,setDraft]=useState<Point[]>([]),[polygon,setPolygon]=useState<Point[]>([]),[history,setHistory]=useState<Mask[]>([]),[redo,setRedo]=useState<Mask[]>([]);
 const [name,setName]=useState(initialFragment?.name??''),[editing,setEditing]=useState<string|undefined>(initialFragment?.id),[notice,setNotice]=useState(''),[camera,setCamera]=useState<Camera>(full),[preview,setPreview]=useState(false),[size,setSize]=useState(28),[tolerance,setTolerance]=useState(28),[rasterReady,setRasterReady]=useState(false),[loupe,setLoupe]=useState<Point|null>(null);
 const clip=useId(),lensClip=useId(),svgRef=useRef<SVGSVGElement>(null),raster=useRef<Raster|null>(null),draftRef=useRef<Point[]>([]),pointers=useRef(new Map<number,Point>());
 const pinch=useRef<{camera:Camera;anchor:Point;mid:Point;length:number;scale:number}|null>(null),pan=useRef<{camera:Camera;screen:Point;scale:number}|null>(null),drawing=useRef<number|null>(null);
 useEffect(()=>{let active=true;setRasterReady(false);const img=new Image();img.src=photo.data;img.decode().then(()=>{
  if(!active)return;const s=Math.min(1,1000/Math.max(w,h)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(w*s));canvas.height=Math.max(1,Math.round(h*s));
  const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw Error('Canvas indisponible');ctx.drawImage(img,0,0,canvas.width,canvas.height);const data=ctx.getImageData(0,0,canvas.width,canvas.height);raster.current={data:data.data,width:data.width,height:data.height,edges:gradient(data)};setRasterReady(true);
 }).catch(()=>{if(active)setNotice('Analyse des couleurs indisponible pour cette image. Les outils manuels restent actifs.')});return()=>{active=false;raster.current=null}},[photo.data,w,h]);
 const hasMask=validMask(mask),path=maskPath(mask);
 function updateDraft(p:Point[]){draftRef.current=p;setDraft(p)}
 function commit(next:Mask){setHistory(old=>[...old,mask].slice(-30));setRedo([]);setMask(next);setNotice('')}
 function undo(){if(!history.length)return;setRedo(old=>[...old,mask]);setMask(history.at(-1)!);setHistory(old=>old.slice(0,-1));setPolygon([]);setNotice('')}
 function redoAction(){if(!redo.length)return;setHistory(old=>[...old,mask].slice(-30));setMask(redo.at(-1)!);setRedo(old=>old.slice(0,-1));setPolygon([]);setNotice('')}
 function choose(t:Tool){setTool(t);setPolygon([]);updateDraft([]);setNotice('')}
 function apply(change:Mask,op=mode){try{if(!validMask(change)||(['lasso','polygon'].includes(change.kind)&&change.points.length<3)){setNotice('Sélection trop petite ou vide. Essaie une autre zone.');return null}const next=combineMask(mask,change,op,w,h);commit(next);return next}catch{setNotice('Ce contour est trop complexe. Essaie une sélection plus simple.');return null}}
 function closePolygon(){if(polygon.length<3){setNotice('Place au moins trois sommets.');return null}const next=apply({kind:'polygon',points:polygon});if(next)setPolygon([]);return next}
 function brushSize(){const s=svgRef.current?.getScreenCTM();return size/Math.max(.00001,s?Math.hypot(s.a,s.b):1)}
 function position(el:SVGSVGElement,x:number,y:number){const q=at(el,x,y);return {x:Math.max(0,Math.min(w,q.x)),y:Math.max(0,Math.min(h,q.y))}}
 function down(e:React.PointerEvent<SVGSVGElement>){
  if(e.button!==0)return;const el=e.currentTarget,screen={x:e.clientX,y:e.clientY},m=el.getScreenCTM(),scale=m?Math.hypot(m.a,m.b):1;
  if(pointers.current.size>=2)return;
  pointers.current.set(e.pointerId,screen);el.setPointerCapture(e.pointerId);
  if(pointers.current.size===2){const [a,b]=[...pointers.current.values()],mid=midpoint(a,b);pinch.current={camera,anchor:at(el,mid.x,mid.y),mid,length:Math.max(1,dist(a,b)),scale};drawing.current=null;pan.current=null;updateDraft([]);setLoupe(null);return}
  if(tool==='hand'){pan.current={camera,screen,scale};return}
  const p=position(el,e.clientX,e.clientY);drawing.current=e.pointerId;updateDraft([p]);setLoupe(p);
 }
 function move(e:React.PointerEvent<SVGSVGElement>){
  if(!pointers.current.has(e.pointerId))return;const screen={x:e.clientX,y:e.clientY};pointers.current.set(e.pointerId,screen);
  const z=pinch.current;
  if(z){if(pointers.current.size!==2)return;const [a,b]=[...pointers.current.values()],mid=midpoint(a,b),factor=Math.max(z.camera.w/w,Math.min(z.camera.w/(w/8),dist(a,b)/z.length));
   setCamera(clampCamera({x:z.anchor.x-(z.anchor.x-z.camera.x+(mid.x-z.mid.x)/z.scale)/factor,y:z.anchor.y-(z.anchor.y-z.camera.y+(mid.y-z.mid.y)/z.scale)/factor,w:z.camera.w/factor,h:z.camera.h/factor},w,h));return}
  const panStart=pan.current;if(panStart){setCamera(clampCamera({...panStart.camera,x:panStart.camera.x-(screen.x-panStart.screen.x)/panStart.scale,y:panStart.camera.y-(screen.y-panStart.screen.y)/panStart.scale},w,h));return}
  if(drawing.current!==e.pointerId)return;const p=position(e.currentTarget,e.clientX,e.clientY);setLoupe(p);
  const old=draftRef.current;if(tool==='rect'||tool==='ellipse')updateDraft([old[0],p]);
  else if(tool!=='polygon'&&tool!=='wand'&&old.length<12000&&dist(old.at(-1)!,p)>camera.w/1800)updateDraft([...old,p]);
 }
 function up(e:React.PointerEvent<SVGSVGElement>){
  if(!pointers.current.has(e.pointerId))return;pointers.current.delete(e.pointerId);
  if(pinch.current){if(!pointers.current.size)pinch.current=null;return}if(pan.current){pan.current=null;return}
  if(drawing.current!==e.pointerId)return;drawing.current=null;const end=position(e.currentTarget,e.clientX,e.clientY),pts=draftRef.current;updateDraft([]);setLoupe(null);
  if(tool==='polygon'){setPolygon(old=>[...old,end]);return}
  if(tool==='wand'){const r=raster.current;if(!r)return;try{apply(colorSelection(r,end,tolerance,w,h))}catch(err){setNotice(String(err))}return}
  if(tool==='brush'||tool==='eraser'){const stroke=brushMask([...pts,end],brushSize());apply(stroke,tool==='brush'?'add':'erase');return}
  if(tool==='rect'||tool==='ellipse'){apply({kind:tool,points:[pts[0],end]});return}
  const points=[...pts,end];if(tool==='contour'&&raster.current){const r=raster.current;apply({kind:'lasso',points:snapContour(points,r.edges,r.width,r.height,w,h,Math.max(3,Math.min(24,Math.round(8*r.width/w/Math.max(.001,e.currentTarget.getScreenCTM()?.a||1)))))})}
  else if(tool==='lasso')apply({kind:'lasso',points});
 }
 function cancel(){pointers.current.clear();pinch.current=null;pan.current=null;drawing.current=null;updateDraft([]);setLoupe(null)}
 function zoom(factor:number){const cx=camera.x+camera.w/2,cy=camera.y+camera.h/2;setCamera(clampCamera({x:cx-camera.w/factor/2,y:cy-camera.h/factor/2,w:camera.w/factor,h:camera.h/factor},w,h))}
 function fresh(){setEditing(undefined);setName('');setHistory([]);setRedo([]);setMask(initialMask());setPolygon([]);setPreview(false);setNotice('');setMode('replace');setTool(startFull?'eraser':'lasso')}
 function loadFragment(f:Fragment){setEditing(f.id);setName(f.name);setMask(f.mask);setHistory([]);setRedo([]);setPolygon([]);setPreview(false);setNotice('Ce fragment peut être affiné. Une mise à jour modifiera aussi ses occurrences dans les inventions.');setTool('eraser')}
 function save(){const next=polygon.length?closePolygon():mask;if(!next||!validMask(next)){setNotice('Dessine d’abord un contour fermé.');return}const label=name.trim()||fragments.find(f=>f.id===editing)?.name||(variation?'Variation ':'Fragment ')+(fragments.length+1);let id:string;try{id=onSave(next,label,editing)}catch(e){setNotice(String(e));return;}setName(label);setEditing(id);setMask(next);setPolygon([]);setNotice(variation?'Variation enregistrée. L’invention source reste intacte.':'Fragment enregistré. Tu peux le retoucher ou commencer une nouvelle découpe.')}
 const draftPath=draft.length>=2?maskPath({kind:tool==='rect'||tool==='ellipse'?tool:'lasso',points:draft}):'';
 const polygonLine=polygon.map(p=>`${p.x},${p.y}`).join(' ');
 const freeStroke=draft.map(p=>`${p.x},${p.y}`).join(' ');
 const lensSize=camera.w/9;
 return <div className="smart-cutter">
  <div className="cutter-tools" role="group" aria-label="Outils de découpe">{tools.map(([t,i,label])=><button key={t} className={tool===t?'chosen':''} aria-pressed={tool===t} disabled={(t==='wand'||t==='contour')&&!rasterReady} onClick={()=>choose(t)}><span aria-hidden="true">{i}</span>{label}</button>)}</div>
  <div className="cutter-options">
   {['lasso','contour','wand','rect','ellipse','polygon'].includes(tool)&&<div className="cutter-segments" aria-label="Mode de sélection">{([['replace','Nouvelle'],['add','＋ Ajouter'],['erase','− Retirer']] as const).map(([v,label])=><button key={v} className={mode===v?'chosen':''} aria-pressed={mode===v} onClick={()=>setMode(v)}>{label}</button>)}</div>}
   {tool==='wand'&&<label>Tolérance <input aria-label="Tolérance de couleur" type="range" min="5" max="100" value={tolerance} onChange={e=>setTolerance(+e.target.value)}/><output>{tolerance}</output></label>}
   {(tool==='brush'||tool==='eraser')&&<label>Taille <input aria-label="Taille du pinceau" type="range" min="8" max="90" value={size} onChange={e=>setSize(+e.target.value)}/><output>{size}</output></label>}
  </div>
  <p className="subtle cutter-hint">{hint[tool]} · Deux doigts pour zoomer et déplacer.</p>
  <div className="cutter-bar"><button disabled={!history.length} onClick={undo} aria-label="Annuler la découpe">↶</button><button disabled={!redo.length} onClick={redoAction} aria-label="Rétablir la découpe">↷</button><button disabled={!hasMask} onClick={()=>{try{commit(smoothMask(mask,w,h))}catch{setNotice('Lissage impossible pour ce contour.')}}}>Lisser</button><button disabled={!hasMask} onClick={()=>{const shape=regularizeMask(mask);if(shape)commit(shape);else setNotice('Aucune forme simple reconnue. Garde ton tracé libre.')}}>Régulariser</button><button onClick={()=>{try{commit(invertMask(mask,w,h))}catch{setNotice('Inversion impossible.')}}}>Inverser</button><button className={preview?'chosen':''} aria-pressed={preview} disabled={!hasMask} onClick={()=>setPreview(!preview)}>Aperçu</button><button aria-label="Zoom arrière" onClick={()=>zoom(1/1.5)}>−</button><button onClick={()=>setCamera(full)} aria-label="Réinitialiser le zoom">{Math.round(w/camera.w*100)}%</button><button aria-label="Zoom avant" onClick={()=>zoom(1.5)}>＋</button></div>
  {notice&&<p className="cutter-notice" role="status">{notice}</p>}
  {editing&&<p className="subtle">Retouche : {fragments.find(f=>f.id===editing)?.name||name} · les inventions liées seront actualisées.</p>}
  <div className="smart-viewport">
   <svg ref={svgRef} aria-label="Photographie à découper" className="smart-canvas" viewBox={`${camera.x} ${camera.y} ${camera.w} ${camera.h}`} style={{aspectRatio:`${w} / ${h}`}} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel} onLostPointerCapture={e=>{if(pointers.current.has(e.pointerId))cancel()}}>
    <defs><clipPath id={clip}><path d={path} clipRule="evenodd"/></clipPath></defs>
    {(!preview||!hasMask)&&<image style={{filter:variation?'none':photoFilter(photoStyle)}} href={photo.data} width={w} height={h}/>}
    {hasMask&&<>{!preview&&<rect width={w} height={h} fill="#171c19" opacity=".46" pointerEvents="none"/>}<image style={{filter:variation?'none':photoFilter(photoStyle)}} href={photo.data} width={w} height={h} clipPath={`url(#${clip})`} pointerEvents="none"/>{!preview&&<path d={path} fill="none" stroke="#fff9d9" strokeWidth="1.5" strokeDasharray="5 3" vectorEffect="non-scaling-stroke" pointerEvents="none"/>}</>}
    {draftPath&&tool!=='brush'&&tool!=='eraser'&&<path d={draftPath} fill="#fff9d9" fillOpacity=".15" stroke="#c7efde" strokeWidth="2" vectorEffect="non-scaling-stroke" pointerEvents="none"/>}
    {(tool==='brush'||tool==='eraser')&&draft.length>0&&<><polyline points={freeStroke} fill="none" stroke={tool==='eraser'?'#f19d9b':'#9ee3b5'} strokeWidth={brushSize()} strokeLinecap="round" strokeLinejoin="round" opacity=".65" pointerEvents="none"/>{draft.length===1&&<circle cx={draft[0].x} cy={draft[0].y} r={brushSize()/2} fill={tool==='eraser'?'#f19d9b':'#9ee3b5'} opacity=".65"/>}</>}
    {polygon.length>0&&<><polyline points={polygonLine} fill="none" stroke="#fff9d9" strokeWidth="2" vectorEffect="non-scaling-stroke"/>{polygon.map((p,i)=><circle key={i} cx={p.x} cy={p.y} r={camera.w/180} fill="#e9bb71"/>)}</>}
   </svg>
   {loupe&&<svg className="cutter-loupe" viewBox={`${loupe.x-lensSize/2} ${loupe.y-lensSize/2} ${lensSize} ${lensSize}`} aria-hidden="true"><defs><clipPath id={lensClip}><circle cx={loupe.x} cy={loupe.y} r={lensSize/2}/></clipPath></defs><image style={{filter:variation?'none':photoFilter(photoStyle)}} href={photo.data} width={w} height={h} clipPath={`url(#${lensClip})`}/><path d={`M${loupe.x-lensSize/10} ${loupe.y}h${lensSize/5} M${loupe.x} ${loupe.y-lensSize/10}v${lensSize/5}`} stroke="white" strokeWidth="1" vectorEffect="non-scaling-stroke"/><path d={path} fill="none" stroke="#fff3ab" strokeWidth="1" vectorEffect="non-scaling-stroke"/></svg>}
  </div>
  {tool==='polygon'&&polygon.length>0&&<div className="inline"><button onClick={()=>setPolygon(old=>old.slice(0,-1))}>Retirer un point</button><button className="primary" disabled={polygon.length<3} onClick={closePolygon}>Fermer le contour</button></div>}
  <div className="inline cutter-save"><input aria-label="Nom du fragment" placeholder="Nom du fragment" value={name} onChange={e=>setName(e.target.value)}/><button className="primary" disabled={!hasMask&&polygon.length<3} onClick={save}>{editing?'Mettre à jour':variation?'Garder la variation':'Garder le fragment'}</button><button onClick={fresh}>Nouvelle découpe</button></div>
  <h2>{variation?'Variations liées':'Mes découpes'}</h2><div className="library">{fragments.map(f=><article className="tile" key={f.id}>{renderThumb(f.id)}<strong>{f.name}</strong><div className="inline"><button onClick={()=>loadFragment(f)}>Retoucher</button><button onClick={()=>onAdd(f.id)}>Assembler</button></div></article>)}</div>
 </div>
}
