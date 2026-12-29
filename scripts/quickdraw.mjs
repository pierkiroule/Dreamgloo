import {writeFile} from 'node:fs/promises';
const groups={
 Animaux:{bird:'Oiseau',butterfly:'Papillon',cat:'Chat',dog:'Chien',fish:'Poisson',rabbit:'Lapin',owl:'Hibou',elephant:'Éléphant',whale:'Baleine',snail:'Escargot'},
 Nature:{flower:'Fleur',tree:'Arbre',leaf:'Feuille',mushroom:'Champignon',cactus:'Cactus',mountain:'Montagne',cloud:'Nuage',rain:'Pluie',sun:'Soleil',moon:'Lune'},
 Quotidien:{chair:'Chaise',book:'Livre',cup:'Tasse',key:'Clé',umbrella:'Parapluie',clock:'Horloge',bicycle:'Vélo',house:'Maison',guitar:'Guitare',ladder:'Échelle'},
 Imaginaire:{castle:'Château',dragon:'Dragon',mermaid:'Sirène',angel:'Ange',star:'Étoile',rainbow:'Arc-en-ciel',lighthouse:'Phare',sailboat:'Voilier',hot_air_balloon:'Montgolfière',crown:'Couronne'}
};
async function collect(category,key,name){
 const url='https://storage.googleapis.com/quickdraw_dataset/full/simplified/'+encodeURIComponent(key.replaceAll('_',' '))+'.ndjson';
 const response=await fetch(url,{headers:{Range:'bytes=0-2097151'},signal:AbortSignal.timeout(60000)});
 if(!response.ok)throw Error(key+': HTTP '+response.status);
 const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='',rows=[];
 try{while(rows.length<400){const {done,value}=await reader.read();if(done)break;buffer+=decoder.decode(value,{stream:true});const lines=buffer.split('\n');buffer=lines.pop();for(const line of lines){let d;try{d=JSON.parse(line)}catch{continue}if(!d.recognized||!Array.isArray(d.drawing)||d.drawing.length<1||d.drawing.length>15)continue;
 const drawing=d.drawing.filter(s=>s[0]?.length>=2&&s[0].length===s[1]?.length);const count=drawing.reduce((n,s)=>n+s[0].length,0);if(count<15||count>240)continue;
 const xs=drawing.flatMap(s=>s[0]),ys=drawing.flatMap(s=>s[1]);const w=Math.max(...xs)-Math.min(...xs),h=Math.max(...ys)-Math.min(...ys);if(Math.min(w,h)<45)continue;
 const length=drawing.reduce((n,s)=>n+s[0].slice(1).reduce((a,x,i)=>a+Math.hypot(x-s[0][i],s[1][i+1]-s[1][i]),0),0);if(length<180||length>2400)continue;
 rows.push({id:'qd-'+d.key_id,name,category,drawing,score:Math.abs(count-65)/65+Math.abs(length-650)/650});if(rows.length>=400)break;}}}finally{await reader.cancel().catch(()=>{})}
 rows.sort((a,b)=>a.score-b.score);const seen=new Set();return rows.filter(r=>{const k=JSON.stringify(r.drawing);if(seen.has(k))return false;seen.add(k);return true}).slice(0,25).map(({score,...r})=>r);
}
const tasks=Object.entries(groups).flatMap(([c,g])=>Object.entries(g).map(([k,n])=>[c,k,n]));const all=[];
for(let i=0;i<tasks.length;i+=5){const batch=await Promise.all(tasks.slice(i,i+5).map(t=>collect(...t)));all.push(...batch.flat());}
if(all.length<800)throw Error('Insufficient Quick Draw samples: '+all.length);
await writeFile(new URL('../src/metamorpho/quickdraw-data.ts',import.meta.url),'// Google Quick Draw dataset, CC BY 4.0; filtered and normalized.\nexport const quickdraw: {id:string;name:string;category:string;drawing:number[][][]}[] = '+JSON.stringify(all)+';\n');
console.log('Quick Draw:',all.length,'drawings');
