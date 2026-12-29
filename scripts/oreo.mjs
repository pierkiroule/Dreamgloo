import {mkdtemp,readFile,readdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
const dir=await mkdtemp(join(tmpdir(),'oreo-'));
try{
execFileSync('git',['clone','--quiet','https://github.com/oreo-design/doodle-icons.git',dir]);
execFileSync('git',['-C',dir,'checkout','--quiet','deb03773adde7207c17f4dc58c901e230dd98018']);
const groups={'Nature':'autumn-tree bird butterfly bat cat cherry-blossom cloud flower leaf moon sun tree mushroom snowflake dog fish rabbit rainbow mountain flame fire','Objets':'balloons birthday-candle book-open book brush bulb camera car clock coffee compass gift guitar heart home key kite lantern lightbulb lock map music pencil umbrella','Symboles':'star sparkles smile heart infinity eye hand peace'};
const french={bird:'Oiseau',butterfly:'Papillon',cat:'Chat',bat:'Chauve-souris','autumn-tree':'Arbre automnal','cherry-blossom':'Fleur de cerisier',flower:'Fleur',leaf:'Feuille',moon:'Lune',sun:'Soleil',cloud:'Nuage',book:'Livre',heart:'Cœur',star:'Étoile',tree:'Arbre',gift:'Cadeau',key:'Clé',umbrella:'Parapluie',home:'Maison',eye:'Œil',smile:'Sourire',music:'Musique',flame:'Flamme'};
const rows=[];
for(const file of (await readdir(join(dir,'icons-animated'))).filter(f=>f.endsWith('.svg')).sort()){
const key=file.slice(0,-4),svg=await readFile(join(dir,'icons-animated',file),'utf8');
const paths=[...svg.matchAll(/<path\b[^>]*\bd="([^"]+)"/g)].map(m=>m[1]);
if(!paths.length)continue;
const category=Object.entries(groups).find(([,v])=>v.split(' ').includes(key))?.[0]??'Autres';
rows.push({id:'oreo-'+key,name:french[key]??key.replaceAll('-',' '),category,paths});
}
if(rows.length<150)throw Error('Oreo catalogue incomplete: '+rows.length);
await writeFile(new URL('../src/metamorpho/oreo-data.ts',import.meta.url),'export const oreo: {id:string;name:string;category:string;paths:string[]}[] = '+JSON.stringify(rows)+';\n');
console.log('Oreo icons:',rows.length);
}finally{await rm(dir,{recursive:true,force:true})}
