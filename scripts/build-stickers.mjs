import {mkdir,writeFile,rm} from 'node:fs/promises';
const ink='#292923',cream='#f5e6ca',gold='#e5b64b',red='#cf6946',teal='#60958b',pink='#ad747c',brown='#886347',blue='#8193b1';
const path=(d,fill=cream,stroke=ink,sw=6)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
const e=(cx,cy,rx,ry,fill=cream,stroke=ink,sw=6)=>`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const r=(x,y,w,h,fill=cream,rx=8)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${ink}" stroke-width="6"/>`;
const part=(name,body,box=[0,0,256,256])=>({name,body,box});
const items=[];
const add=(id,fr,en,category,...parts)=>items.push({id,fr,en,category,parts:parts.map(p=>typeof p==='string'?part(fr,p):p)});
add('eye','Œil','Eye','anatomy',part('Contour',path('M18 132Q128 17 238 132Q128 225 18 132Z',cream),[10,55,236,150]),part('Iris',e(128,130,42,42,teal)+e(128,130,19,19,ink)+e(115,116,7,7,cream,'none'),[78,80,100,100]));
add('lips','Bouche','Lips','anatomy',part('Lèvre supérieure',path('M17 128Q72 93 98 93Q128 118 155 93Q185 93 239 128Q184 136 128 135Q73 136 17 128Z',red),[9,85,238,58]),part('Lèvre inférieure',path('M17 128Q128 166 239 128Q185 197 128 190Q68 190 17 128Z',pink),[9,120,238,80]));
add('moustache','Moustache','Moustache','anatomy',path('M128 130C84 49 51 149 14 82C-5 184 96 205 128 153C160 205 261 184 242 82C205 149 172 49 128 130Z',ink));
add('hand','Main','Hand','anatomy',path('M89 228L63 147Q53 129 65 121Q77 115 94 144L92 62Q93 45 105 45Q117 45 118 63L122 116L124 38Q125 23 138 23Q151 23 151 42L150 113L162 48Q168 34 180 38Q192 42 188 63L178 123L197 85Q205 73 216 82Q226 88 218 106L190 185Q180 213 167 228Z',gold)+path('M99 157Q136 132 169 161','none'));
add('bird','Oiseau','Bird','animals',part('Corps',path('M38 169Q62 67 153 94Q163 44 202 58Q229 67 219 100L243 113L216 126Q213 188 145 199Q68 213 38 169Z',teal)+path('M61 176L18 193L44 160',gold)+e(198,88,7,7,ink,'none'),[10,49,240,160]),part('Aile',path('M144 131Q81 85 61 131Q68 183 144 131Z',gold),[52,96,98,61]),part('Pattes',path('M135 199L126 231M126 231L111 235M126 231L139 237M159 197L165 231L181 233','none'),[103,192,85,52]));
add('fish','Poisson','Fish','animals',part('Queue',path('M176 128L238 74L238 184Z',red),[168,65,78,129]),part('Corps',path('M15 128Q88 34 190 128Q88 222 15 128Z',teal)+e(58,118,10,10,ink)+path('M96 80Q129 128 96 176','none'),[7,52,191,153]),part('Nageoire',path('M120 130L159 166L104 157Z',gold),[96,122,71,52]));
add('butterfly','Papillon','Butterfly','animals',part('Aile gauche',path('M124 126C18 -5 1 98 45 140C-1 214 94 237 124 148Z',gold)+e(69,92,17,26,red),[8,30,123,185]),part('Aile droite',path('M132 126C238 -5 255 98 211 140C257 214 162 237 132 148Z',pink)+e(187,92,17,26,red),[125,30,123,185]),part('Corps',e(128,131,12,56,ink)+path('M126 79Q113 46 99 44M130 79Q143 46 157 44','none'),[92,35,72,160]));
add('rabbit','Lapin','Rabbit','animals',part('Oreilles',e(99,73,25,61,cream)+e(157,73,25,61,cream)+e(99,73,9,38,pink,'none')+e(157,73,9,38,pink,'none'),[67,5,122,136]),part('Tête',e(128,159,79,63,gold)+e(99,153,8,11,ink,'none')+e(157,153,8,11,ink,'none')+path('M117 172L139 172L128 183Z',pink)+path('M128 183L115 194M128 183L141 194','none'),[41,88,174,142]));
add('cat','Chat','Cat','animals',path('M55 110L40 30L101 68Q128 60 155 68L216 30L201 110Q232 206 128 218Q24 206 55 110Z',ink)+e(89,135,23,15,gold,'none')+e(167,135,23,15,gold,'none')+e(89,135,5,14,ink,'none')+e(167,135,5,14,ink,'none')+path('M118 160L138 160L128 172Z',pink,'none')+path('M42 155L83 165M40 178L83 176M173 165L214 155M173 176L216 178','none',cream,4));
add('snail','Escargot','Snail','animals',part('Corps',path('M15 196Q34 177 83 180L177 181L188 123Q197 94 225 116L240 197Z',teal)+path('M205 118L201 81M221 115L236 82','none')+e(201,78,6,6,gold)+e(236,78,6,6,gold),[8,65,240,140]),part('Coquille',e(108,124,69,69,gold)+path('M110 126C145 120 135 83 105 88C65 93 64 155 109 166Q152 177 165 133','none',red,9),[31,47,154,154]));
add('sun','Soleil','Sun','nature',Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return path(`M${128+Math.cos(a)*83} ${128+Math.sin(a)*83}L${128+Math.cos(a)*111} ${128+Math.sin(a)*111}`,'none',red,10)}).join('')+e(128,128,67,67,gold)+path('M102 143Q128 165 154 143','none')+e(104,115,5,7,ink,'none')+e(152,115,5,7,ink,'none'));
add('moon','Lune','Moon','nature',path('M169 24C45 4 14 163 100 219Q179 264 231 167C126 214 76 83 169 24Z',gold)+path('M75 143Q85 133 95 143M91 166Q110 183 124 164','none'));
add('cloud','Nuage','Cloud','nature',path('M29 179C-1 128 35 94 78 115C61 36 173 20 189 100C252 84 268 159 226 179Z',cream)+path('M75 194L60 221M130 194L115 221M185 194L170 221','none',teal,7));
add('flower','Fleur','Flower','nature',part('Tige',path('M128 143L128 241M128 203Q73 146 55 189Q69 224 128 218M128 218Q190 151 207 190Q184 225 128 230',teal),[49,134,165,116]),part('Corolle',Array.from({length:7},(_,i)=>{const a=i*2*Math.PI/7;return e(128+Math.cos(a)*46,96+Math.sin(a)*46,31,31,pink)}).join('')+e(128,96,31,31,gold),[45,13,166,166]));
add('star','Étoile','Star','nature',path('M128 11L158 89L241 91L176 147L195 230L128 184L61 230L80 147L15 91L98 89Z',gold)+e(128,127,13,13,red,'none'));
add('tree','Arbre','Tree','nature',path('M112 139L144 139L151 231L104 231Z',brown)+path('M128 15C53 7 28 79 49 108C-6 153 55 198 128 179C201 198 262 153 207 108C228 79 203 7 128 15Z',teal)+path('M128 63L128 165M128 111L88 85M128 137L171 104','none',cream,5));
add('key','Clé','Key','tools',e(79,79,50,50,gold)+e(79,79,20,20,cream)+path('M108 116L218 226L240 204L215 180L196 199L178 182L195 165L176 146L155 167L125 97Z',gold));
add('scissors','Ciseaux','Scissors','tools',part('Lame gauche',e(62,186,38,38,red)+e(62,186,17,17,cream)+path('M82 153L194 18L146 148L98 192Z',blue),[16,10,188,222]),part('Lame droite',e(194,186,38,38,red)+e(194,186,17,17,cream)+path('M174 153L62 18L110 148L158 192Z',cream),[52,10,188,222]),part('Rivet',e(128,131,10,10,gold),[111,114,34,34]));
add('door','Porte','Door','architecture',part('Cadre',r(50,22,156,214,brown)+r(64,36,128,200,ink),[44,15,168,228]),part('Battant',path('M66 38L164 57L164 236L66 236Z',teal)+e(148,148,6,6,gold),[58,29,116,215]));
add('window','Fenêtre','Window','architecture',r(25,34,206,188,red)+r(42,51,172,154,cream)+path('M128 52L128 205M42 128L214 128','none',ink,8)+path('M53 115Q73 65 116 102M143 177Q181 149 204 179','none',teal,6));
add('clock','Horloge','Clock','instruments',part('Cadran',e(128,128,105,105,red)+e(128,128,88,88,cream)+Array.from({length:12},(_,i)=>{let a=i*Math.PI/6;return e(128+72*Math.cos(a),128+72*Math.sin(a),3,3,ink,'none')}).join(''),[16,16,224,224]),part('Aiguille',path('M128 128L128 62L134 128L186 143','none',ink,9)+e(128,128,7,7,gold),[118,51,81,104]));
add('camera','Appareil photo','Camera','instruments',r(14,79,228,147,teal)+r(60,47,92,35,ink)+r(168,59,45,20,gold)+e(128,151,64,64,ink)+e(128,151,47,47,blue)+e(128,151,23,23,ink)+e(113,136,9,9,cream,'none'));
add('umbrella','Parapluie','Umbrella','curiosities',part('Toile',path('M15 128Q35 28 128 28Q221 28 241 128Q205 98 166 128Q128 98 90 128Q51 98 15 128Z',red)+path('M128 28Q88 55 90 128M128 28Q168 55 166 128','none',cream,5),[8,20,240,117]),part('Manche',path('M128 129L128 207Q128 242 161 230Q174 222 173 204','none',ink,10),[117,118,68,124]));
add('heart','Cœur','Heart','curiosities',path('M128 226C-88 94 31 -15 128 75C225 -15 344 94 128 226Z',red)+path('M45 95Q51 66 79 65','none',cream,9));
add('balloon','Ballon','Balloon','curiosities',part('Ficelle',path('M127 174C179 203 86 215 137 247','none',ink,5),[105,165,50,89]),part('Ballon',e(128,88,67,78,pink)+path('M128 165L114 183L142 183Z',pink)+path('M91 52Q76 86 92 116','none',cream,7),[54,3,148,188]));
add('hat','Chapeau','Hat','curiosities',path('M51 157Q38 51 128 51Q218 51 205 157Z',ink)+r(47,139,162,28,red)+e(128,173,113,24,ink));
add('rocket','Fusée','Rocket','curiosities',part('Flamme',path('M98 183Q79 224 128 248Q176 224 158 183Z',red)+path('M114 190Q102 215 128 234Q154 215 142 190Z',gold,'none'),[83,175,90,81]),part('Fusée',path('M128 10Q188 82 164 180L92 180Q68 82 128 10Z',cream)+path('M93 112L47 203L96 182M163 112L209 203L160 182',teal)+e(128,94,23,23,blue)+path('M100 58L156 58','none',red,8),[39,3,178,209]));
add('cup','Tasse','Cup','curiosities',part('Anse',e(191,137,37,43,gold)+e(191,137,21,24,cream),[147,87,88,100]),part('Tasse',path('M40 87L177 87L167 171Q155 212 109 212Q55 212 48 171Z',red)+e(109,87,69,18,cream)+e(109,87,51,10,brown,'none'),[32,61,152,159]),part('Vapeur',path('M88 58Q65 33 91 8M128 57Q151 30 134 8','none',teal,7),[65,1,87,65]));
add('gear','Engrenage','Gear','mechanisms',path(Array.from({length:48},(_,i)=>{let a=i*Math.PI/24;let rad=i%4<2?112:91;return (i?'L':'M')+(128+rad*Math.cos(a)).toFixed(1)+' '+(128+rad*Math.sin(a)).toFixed(1)}).join('')+'Z',gold)+e(128,128,65,65,teal)+e(128,128,30,30,cream));
add('flame','Flamme','Flame','nature',path('M128 10C144 83 216 98 206 168Q196 237 128 241Q35 230 46 150Q50 112 86 87Q78 139 107 141Q130 113 128 10Z',red)+path('M128 137Q182 197 128 229Q83 208 128 137Z',gold,'none'));
// Choreography authored with the vector art: local pivots are in artwork coordinates.
const move=(duration,x=0,y=0,angle=0,zoom=0,pivot,turn=false)=>({duration,x,y,angle,zoom,...(pivot?{pivot}:{}),...(turn?{turn:true}:{})});
const choreography={
 eye:{1:move(3,14,0)},lips:{1:move(1.5,0,9,0,.06,[128,128])},moustache:{0:move(3,0,0,9)},hand:{0:move(3,0,0,18,0,[128,220])},
 bird:{1:move(1.2,0,0,32,0,[142,131]),2:move(2,0,0,12,0,[146,199])},fish:{0:move(1.2,0,0,22,0,[180,128]),2:move(1.2,0,0,-12,0,[120,130])},
 butterfly:{0:move(1.2,0,0,18,0,[124,132]),1:move(1.2,0,0,-18,0,[132,132])},rabbit:{0:move(3,0,0,12,0,[128,110])},cat:{0:move(4,0,0,8)},
 snail:{1:move(4,0,0,8,0,[108,124])},sun:{0:move(6,0,0,0,.08)},moon:{0:move(6,0,-12,8)},cloud:{0:move(4,10,0)},
 flower:{1:move(6,0,0,0,.12,[128,96])},star:{0:move(3,0,-8,12,.06)},tree:{0:move(6,0,0,5,0,[128,230])},
 key:{0:move(4,0,0,25,0,[79,79])},scissors:{0:move(2,0,0,12,0,[128,131]),1:move(2,0,0,-12,0,[128,131])},
 door:{1:move(4,4,0,6,0,[66,130])},window:{0:move(6,0,0,3)},clock:{1:move(12,0,0,360,0,[128,128],true)},
 camera:{0:move(4,0,0,0,.07)},umbrella:{0:move(4,0,0,10,0,[128,128])},heart:{0:move(1.2,0,0,0,.13)},
 balloon:{1:move(4,0,-10,5,0,[128,165])},hat:{0:move(3,0,-12,8)},rocket:{0:move(.8,0,0,0,.18,[128,183]),1:move(4,0,-8)},
 cup:{2:move(2,4,-6,0,.1,[128,58])},gear:{0:move(6,0,0,360,0,[128,128],true)},flame:{0:move(1.2,0,0,5,.1,[128,230])}
};
const previewPart=(part,m)=>{
 if(!m)return part.body;
 const [x,y,w,h]=part.box,px=m.pivot?.[0]??x+w/2,py=m.pivot?.[1]??y+h/2;
 const times=Array.from({length:17},(_,i)=>i/16);
 const wave=times.map(t=>Math.sin(t*2*Math.PI));
 const dur=m.duration+'s',attr=' attributeName="transform" dur="'+dur+'" repeatCount="indefinite" calcMode="linear"';
 const translate=wave.map(v=>[m.x*v,m.y*v].map(n=>n.toFixed(3)).join(' ')).join(';');
 const rotate=times.map((t,i)=>((m.turn?t:wave[i])*m.angle).toFixed(3)).join(';');
 const scale=wave.map(v=>Math.exp(m.zoom*v).toFixed(4)).join(';');
 return `<g><animateTransform${attr} type="translate" values="${translate}"/><g transform="translate(${px} ${py})"><g><animateTransform${attr} type="rotate" values="${rotate}"/><g><animateTransform${attr} type="scale" values="${scale}"/><g transform="translate(${-px} ${-py})">${part.body}</g></g></g></g></g>`;
};
const wrap=(body,x=0,y=0,w=256,h=256)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}">${body}</svg>`;
await rm('public/stickers-v2',{recursive:true,force:true});await mkdir('public/stickers-v2/fragments',{recursive:true});await mkdir('public/stickers-v2/thumbnails',{recursive:true});
const catalog=[];
for(const i of items){const full=wrap(i.parts.map(p=>p.body).join(''));const image='fragments/'+i.id+'.svg',thumbnail='thumbnails/'+i.id+'.svg';await writeFile('public/stickers-v2/'+image,full);await writeFile('public/stickers-v2/'+thumbnail,wrap(i.parts.map((p,index)=>previewPart(p,choreography[i.id]?.[index])).join('')));
 const parts=[];for(const [index,p] of i.parts.entries()){const [x,y,width,height]=p.box;const file='fragments/'+i.id+'-'+index+'.svg';await writeFile('public/stickers-v2/'+file,wrap(p.body,x,y,width,height));parts.push({name:p.name,x,y,width,height,image:file,...(choreography[i.id]?.[index]?{animation:choreography[i.id][index]}:{})})}
 catalog.push({id:i.id,name:{fr:i.fr,en:i.en},category:i.category,tags:['retro','vector','animé',i.en.toLowerCase()],image,thumbnail,license:'Original',licenseUrl:'',sourceUrl:'https://github.com/pierkiroule/Dreamgloo/blob/feature/manual-studio-v01/scripts/build-stickers.mjs',author:'StickyStache',institution:'Atelier StickyStache',sourceTitle:'Collection originale',recordId:i.id,mediaUrl:image,width:256,height:256,pivot:{x:.5,y:.5},parts});
}
await writeFile('public/stickers-v2/catalog.json',JSON.stringify(catalog,null,2)+'\n');await writeFile('src/stickerCatalog.json',JSON.stringify(catalog,null,2)+'\n');console.log(catalog.length+' stickers originaux');
