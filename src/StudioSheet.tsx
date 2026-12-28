import {useEffect,useRef,type ReactNode} from 'react';
export function StudioSheet({title,onClose,children}:{title:string;onClose:()=>void;children:ReactNode}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const dialog=ref.current;if(dialog&&!dialog.open)dialog.showModal();return()=>{if(dialog?.open)dialog.close()}},[]);
 return <dialog ref={ref} className="studio-sheet" aria-label={title} onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.target===e.currentTarget)onClose()}}><div className="sheet-content"><div className="sheet-header"><h2>{title}</h2><button aria-label="Fermer" onClick={onClose}>×</button></div><div className="sheet-body">{children}</div></div></dialog>
}
