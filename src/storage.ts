import {empty,validateProject,type Project} from './model.ts';
import {SHADOS} from './shados.ts';
// A separate database: existing private Dreamgloo/StickyStache projects are not erased.
const open=()=>new Promise<IDBDatabase>((resolve,reject)=>{const r=indexedDB.open('metashado-studio',1);r.onupgradeneeded=()=>r.result.createObjectStore('projects');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
export async function load():Promise<Project>{const db=await open();return new Promise((resolve,reject)=>{const t=db.transaction('projects','readonly'),r=t.objectStore('projects').get('current');r.onsuccess=()=>{try{resolve(r.result?validateProject(r.result,SHADOS):empty())}catch(e){reject(e)}};r.onerror=()=>reject(r.error);t.oncomplete=()=>db.close()})}
export async function save(p:Project):Promise<void>{const db=await open();return new Promise((resolve,reject)=>{const t=db.transaction('projects','readwrite');t.oncomplete=()=>{db.close();resolve()};t.onerror=()=>{db.close();reject(t.error)};t.onabort=()=>{db.close();reject(t.error)};t.objectStore('projects').put(p,'current')})}
