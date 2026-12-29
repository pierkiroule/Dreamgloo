import {oreo} from './oreo-data.ts';
import {quickdraw} from './quickdraw-data.ts';
import {naturalMotion} from './cinema.ts';
import {centered,type Node,type Point,type Stroke,type Pigment} from './engine.ts';
// Original centre-line sketches, written for Metamorpho. M/L/Q/C/Z only; no external assets.
export function sketch(data:string):Stroke[]{
 const tokens=data.match(/[MLQCZ]|-?\d+(?:\.\d+)?/g)??[],out:Stroke[]=[];let i=0,points:Point[]=[],last={x:0,y:0};
 const point=()=>({x:Number(tokens[i++]),y:Number(tokens[i++])});
 const flush=(closed=false)=>{if(points.length>1)out.push({points,closed});points=[]};
 while(i<tokens.length){const c=tokens[i++];if(c==='M'){flush();last=point();points=[last]}else if(c==='L'){last=point();points.push(last)}else if(c==='Q'){const a=last,b=point(),d=point();for(let j=1;j<=12;j++){const t=j/12,u=1-t;points.push({x:u*u*a.x+2*u*t*b.x+t*t*d.x,y:u*u*a.y+2*u*t*b.y+t*t*d.y})}last=d}else if(c==='C'){const a=last,b=point(),d=point(),e=point();for(let j=1;j<=16;j++){const t=j/16,u=1-t;points.push({x:u*u*u*a.x+3*u*u*t*b.x+3*u*t*t*d.x+t*t*t*e.x,y:u*u*u*a.y+3*u*u*t*b.y+3*u*t*t*d.y+t*t*t*e.y})}last=e}else if(c==='Z'){flush(true)}}
 flush();return out;
}
type Entry={name:string;category:string;data:string};
const entries:Entry[]=[];
function add(category:string,rows:[string,string][]){for(const [name,data] of rows)entries.push({name,category,data})}
add('Le vivant',[
 ['Oiseau','M 12 79 Q 35 67 52 70 Q 64 43 90 44 Q 103 20 124 31 Q 135 36 137 47 L 153 53 L 135 60 Q 126 95 93 105 Q 56 113 12 79 Z M 57 77 Q 82 54 106 69 Q 86 95 57 77 M 125 43 L 127 43'],
 ['Papillon','M 78 79 C 43 14 8 18 15 56 Q 18 83 78 79 C 24 83 22 121 51 129 Q 72 133 78 79 Z M 78 79 C 113 14 148 18 141 56 Q 138 83 78 79 C 132 83 134 121 105 129 Q 84 133 78 79 Z M 78 110 L 78 48 M 78 48 Q 65 29 59 25 M 78 48 Q 91 29 97 25'],
 ['Graine','M 75 113 Q 24 78 70 25 Q 117 67 75 113 Z M 75 113 Q 61 74 71 42'],
 ['Racines','M 76 12 Q 85 48 76 75 Q 48 95 35 128 M 76 75 Q 95 99 118 130 M 76 75 Q 76 118 70 146 M 60 90 Q 34 85 15 106 M 90 91 Q 120 84 139 102 M 76 114 Q 98 116 105 145'],
 ['Arbre','M 65 145 L 70 88 C 18 95 10 54 36 37 C 34 8 76 1 88 23 C 120 8 148 36 138 61 Q 143 96 90 89 L 96 145 Z M 80 111 L 80 57'],
 ['Fleur','M 80 65 C 42 79 21 43 52 35 C 38 3 82 -3 87 27 C 115 5 145 38 116 53 C 144 81 104 104 80 65 Z M 80 65 Q 76 105 80 150 M 79 115 Q 42 88 29 108 Q 48 131 79 115 Z M 80 132 Q 111 101 132 117 Q 115 140 80 132 Z'],
 ['Feuille','M 20 130 Q 29 22 145 15 Q 130 127 20 130 Z M 20 130 Q 78 76 145 15'],
 ['Poisson','M 20 77 Q 58 13 119 65 L 151 43 L 151 108 L 119 84 Q 57 143 20 77 Z M 47 71 L 50 71 M 83 48 Q 65 77 85 103'],
 ['Escargot','M 12 111 Q 29 97 43 97 C 18 51 48 17 81 24 C 120 28 130 81 99 100 Q 120 101 126 79 Q 137 63 148 81 L 153 111 Q 82 130 12 111 Z M 91 92 C 48 111 33 49 72 44 C 103 39 111 79 84 80 Q 66 81 68 64 M 132 76 L 126 54 M 145 76 L 151 54'],
 ['Méduse','M 16 70 Q 30 9 78 15 Q 128 12 143 70 Q 126 87 109 70 Q 95 86 78 70 Q 61 86 46 70 Q 29 85 16 70 M 43 73 Q 24 111 41 147 M 70 78 Q 91 109 62 148 M 95 78 Q 83 117 115 147 M 119 77 Q 150 111 130 145'],
 ['Champignon','M 15 75 Q 18 21 75 15 Q 131 15 145 75 Z M 62 75 Q 81 107 57 132 Q 79 151 105 132 Q 89 109 96 75 M 43 43 L 53 48 M 94 32 L 96 39'],
 ['Libellule','M 78 25 Q 83 81 75 141 M 78 55 C 14 -5 -8 46 29 63 L 78 55 C 142 -5 164 46 127 63 Z M 78 63 C 19 73 15 115 53 98 L 78 63 C 139 73 141 115 104 98 Z'],
 ['Renard','M 17 20 L 58 45 Q 80 30 105 45 L 145 20 L 133 84 Q 104 108 81 139 Q 55 110 30 83 Z M 48 79 L 59 83 M 104 83 L 116 79 M 75 116 L 86 116'],
 ['Chat','M 28 75 L 30 16 L 67 46 Q 88 38 107 46 L 143 16 L 141 80 Q 131 130 82 130 Q 29 130 28 75 Z M 54 80 L 64 80 M 106 80 L 116 80 M 78 96 L 87 102 L 96 96'],
 ['Baleine','M 10 84 Q 45 14 111 58 Q 132 77 150 41 Q 153 85 128 90 Q 78 151 29 112 Q 16 100 10 84 Z M 38 82 L 41 82 M 67 32 Q 41 2 26 23 M 67 32 Q 93 1 101 22']
]);
add('Le corps',[
 ['Œil','M 6 79 Q 78 10 154 79 Q 78 145 6 79 Z M 78 48 C 38 48 38 110 78 110 C 118 110 118 48 78 48 Z'],
 ['Main','M 49 145 L 39 102 L 12 72 Q 5 61 16 58 L 47 78 L 35 18 Q 34 3 46 8 L 68 65 L 66 8 Q 77 -4 84 7 L 91 65 L 102 13 Q 114 4 120 16 L 112 75 L 131 45 Q 143 40 146 55 L 128 108 L 112 145 Z M 49 102 Q 81 88 99 121'],
 ['Bouche','M 13 83 Q 41 56 70 51 Q 81 55 90 51 Q 121 51 147 83 Q 83 126 13 83 Z M 13 83 Q 80 94 147 83'],
 ['Oreille','M 89 142 Q 62 137 63 111 Q 20 82 30 42 Q 46 3 94 15 Q 132 23 130 64 Q 128 90 105 110 Q 112 133 89 142 Z M 48 64 Q 38 31 79 30 Q 115 30 109 65 Q 102 85 82 88 Q 67 76 83 62'],
 ['Cœur','M 79 137 C 34 106 -7 66 24 30 Q 52 3 79 42 Q 109 3 137 30 C 166 66 125 106 79 137 Z'],
 ['Visage','M 85 10 Q 32 14 27 68 Q 24 133 84 145 Q 138 134 137 74 Q 132 21 85 10 Z M 46 66 Q 58 55 69 66 M 96 66 Q 111 55 122 66 M 85 62 L 77 94 L 91 94 M 62 113 Q 85 126 105 110'],
 ['Profil','M 91 13 Q 35 10 25 73 Q 27 131 88 144 L 121 138 L 105 112 Q 126 108 124 93 L 140 89 L 119 67 Q 117 23 91 13 Z M 91 62 L 105 62'],
 ['Deux visages','M 10 40 Q 49 8 71 46 L 78 70 L 65 78 L 72 95 L 48 119 M 150 40 Q 111 8 89 46 L 82 70 L 95 78 L 88 95 L 112 119 M 45 60 L 58 60 M 103 60 L 116 60'],
 ['Silhouette assise','M 62 30 Q 62 8 85 10 Q 108 14 106 34 Q 99 51 81 49 Q 62 47 62 30 Z M 81 49 Q 52 70 58 100 L 102 119 L 140 119 M 58 100 L 39 146 L 15 146 M 76 73 L 106 93 L 132 74'],
 ['Marcheur','M 76 25 Q 76 6 94 8 Q 113 11 109 31 Q 104 46 90 44 Q 76 42 76 25 Z M 91 45 L 67 98 L 30 143 M 67 98 L 110 139 L 140 139 M 83 61 L 40 84 L 18 64 M 83 61 L 113 80 L 139 57'],
 ['Bras ouverts','M 65 30 Q 64 8 84 8 Q 105 12 103 30 Q 98 46 82 46 Q 65 45 65 30 Z M 82 46 L 83 105 L 53 145 M 83 105 L 111 145 M 82 57 Q 44 68 12 39 M 82 57 Q 119 68 149 39'],
 ['Pieds','M 19 119 Q 20 96 37 63 Q 46 34 61 48 Q 76 64 64 90 Q 58 114 29 136 Q 16 136 19 119 Z M 92 93 Q 89 68 110 31 Q 121 9 137 30 Q 151 48 137 74 Q 124 102 100 109 Q 88 108 92 93 Z']
]);
add('Les passages',[
 ['Porte','M 39 143 L 39 34 Q 81 -5 123 34 L 123 143 Z M 39 143 L 29 143 M 123 143 L 133 143 M 102 87 L 105 87'],
 ['Fenêtre','M 18 26 L 140 26 L 140 132 L 18 132 Z M 79 26 L 79 132 M 18 79 L 140 79 M 18 25 Q 79 -4 140 25'],
 ['Pont','M 8 103 L 152 103 M 8 135 Q 80 23 152 135 M 8 103 L 8 135 M 152 103 L 152 135'],
 ['Escalier','M 9 137 L 43 137 L 43 105 L 75 105 L 75 73 L 108 73 L 108 40 L 151 40 M 9 137 L 151 137 L 151 40'],
 ['Clé','M 40 29 C 1 29 0 87 40 87 C 80 87 80 29 40 29 Z M 65 72 L 146 139 M 117 115 L 129 99 M 132 127 L 145 111'],
 ['Bateau','M 13 102 Q 80 151 148 102 Z M 80 102 L 80 12 L 141 84 L 80 84 Z M 70 25 L 20 85 L 70 85 Z'],
 ['Échelle','M 38 145 L 64 9 M 96 145 L 122 9 M 46 104 L 104 104 M 52 71 L 110 71 M 58 38 L 116 38 M 40 135 L 98 135'],
 ['Tunnel','M 8 145 L 8 83 Q 12 10 80 10 Q 148 10 152 83 L 152 145 M 36 145 L 36 83 Q 37 42 80 42 Q 123 42 124 83 L 124 145 M 61 145 L 70 100 Q 80 83 90 100 L 99 145'],
 ['Maison','M 14 71 L 80 13 L 146 71 L 132 71 L 132 143 L 28 143 L 28 71 Z M 68 143 L 68 100 L 92 100 L 92 143 M 43 80 L 57 80 L 57 94 L 43 94 Z'],
 ['Valise','M 17 51 Q 17 45 24 45 L 138 45 Q 146 45 146 53 L 146 131 L 17 131 Z M 57 45 L 57 28 Q 81 12 105 28 L 105 45 M 45 46 L 45 131 M 116 46 L 116 131'],
 ['Montgolfière','M 64 114 C -15 66 8 10 80 12 C 152 10 175 66 96 114 Z M 80 12 Q 35 67 64 114 M 80 12 Q 125 67 96 114 M 64 114 L 70 130 M 96 114 L 90 130 M 66 130 L 94 130 L 91 148 L 69 148 Z'],
 ['Parapluie','M 10 75 Q 80 -31 150 75 Q 125 57 103 75 Q 80 57 57 75 Q 32 57 10 75 M 80 75 L 80 134 Q 79 151 60 141']
]);
add('Les horizons',[
 ['Lune','M 116 13 C 35 2 -4 89 66 135 Q 116 163 151 107 C 69 136 37 49 116 13 Z'],
 ['Soleil','M 80 39 C 22 39 22 121 80 121 C 138 121 138 39 80 39 Z M 80 8 L 80 28 M 80 132 L 80 152 M 8 80 L 28 80 M 132 80 L 152 80 M 29 29 L 44 44 M 116 116 L 131 131 M 29 131 L 44 116 M 116 44 L 131 29'],
 ['Nuage','M 18 103 C -4 70 19 47 50 57 C 42 6 120 7 119 58 C 165 49 178 107 139 111 L 26 111 Z'],
 ['Montagne','M 6 143 L 54 48 L 78 88 L 110 13 L 155 143 Z M 91 53 L 110 13 L 129 54 L 110 45 L 101 58'],
 ['Île','M 8 121 Q 80 70 152 121 Z M 80 97 Q 88 62 77 30 M 77 30 Q 46 12 33 48 M 77 30 Q 110 10 130 47 M 77 30 Q 78 7 97 8'],
 ['Vague','M 8 127 Q 52 112 69 62 C 94 7 157 39 143 78 Q 131 99 108 80 Q 100 65 117 58 Q 91 66 100 98 Q 112 125 152 127'],
 ['Étoile','M 80 8 L 98 57 L 151 60 L 110 94 L 122 147 L 80 117 L 38 147 L 50 94 L 9 60 L 62 57 Z'],
 ['Pluie','M 18 73 C 1 46 29 29 52 40 C 50 6 107 4 118 43 C 151 34 170 73 139 80 L 26 80 Z M 36 93 L 23 121 M 68 93 L 55 136 M 101 93 L 87 121 M 135 93 L 122 136'],
 ['Comète','M 114 72 C 70 72 70 136 114 136 C 158 136 158 72 114 72 Z M 91 81 Q 61 30 6 17 M 113 72 Q 87 15 43 4 M 83 102 Q 44 83 9 91'],
 ['Planète','M 79 24 C 9 24 9 138 79 138 C 149 138 149 24 79 24 Z M 14 112 C -28 108 5 74 82 52 C 155 31 188 52 146 82 Q 115 109 25 119'],
 ['Vent','M 5 52 C 49 52 59 13 93 24 Q 115 42 92 51 M 5 84 Q 83 84 122 53 C 157 28 171 78 134 81 M 10 117 Q 63 128 102 111 Q 132 107 142 134'],
 ['Feu','M 79 148 Q 22 146 23 102 Q 24 80 52 50 Q 43 94 73 91 Q 101 58 78 8 Q 147 60 138 112 Q 135 149 79 148 Z M 79 148 Q 60 119 88 98 Q 116 124 79 148']
]);
add('Les liens',[
 ['Spirale','M 80 80 C 91 62 61 56 52 78 C 43 107 90 124 118 95 C 151 49 99 4 50 22 C -4 43 -8 122 47 143'],
 ['Nœud','M 9 103 C 31 3 119 11 128 72 C 143 140 19 152 23 79 C 29 14 137 31 151 104'],
 ['Infini','M 80 80 C 26 4 -11 80 28 111 C 50 123 66 101 80 80 C 134 4 171 80 132 111 C 110 123 94 101 80 80 Z'],
 ['Fil','M 8 106 C 33 23 88 19 84 83 C 80 131 26 118 42 64 C 61 5 143 26 152 112'],
 ['Labyrinthe','M 16 144 L 16 16 L 144 16 L 144 144 L 45 144 L 45 45 L 115 45 L 115 115 L 72 115 L 72 72 L 94 72 L 94 92'],
 ['Tresse','M 32 8 C 151 56 9 101 128 151 M 80 8 C -11 65 171 95 80 151 M 128 8 C 9 56 151 101 32 151'],
 ['Vases liés','M 15 20 L 55 20 Q 23 66 15 104 Q 15 145 55 145 Q 95 145 95 104 Q 87 66 55 20 M 105 20 L 145 20 Q 113 66 105 104 M 145 20 Q 170 93 145 145 L 105 145'],
 ['Coquille','M 9 99 Q 21 12 80 14 Q 139 12 151 99 L 80 143 Z M 80 143 L 35 39 M 80 143 L 80 14 M 80 143 L 128 39']
]);
add('L’imaginaire',[
 ['Œil ailé','M 44 80 Q 80 38 116 80 Q 80 122 44 80 Z M 80 65 Q 64 80 80 95 Q 96 80 80 65 Z M 44 80 Q 1 24 5 65 L 26 81 L 8 95 Q 20 120 44 80 M 116 80 Q 159 24 155 65 L 134 81 L 152 95 Q 140 120 116 80'],
 ['Oiseau-lune','M 100 18 Q 22 27 26 91 Q 40 151 114 132 Q 68 110 71 58 Q 81 40 100 18 Z M 70 68 Q 106 33 138 51 L 148 66 L 129 68 Q 121 91 95 94 L 65 113'],
 ['Maison-arbre','M 18 57 L 80 9 L 142 57 L 130 57 L 130 93 L 30 93 L 30 57 Z M 80 93 L 80 150 M 80 123 Q 42 97 25 113 M 80 135 Q 112 104 137 118 M 80 150 L 45 150 M 80 150 L 115 150'],
 ['Poisson-volant','M 12 80 Q 66 29 118 69 L 151 45 L 151 110 L 118 87 Q 66 132 12 80 Z M 61 63 Q 26 12 8 20 Q 36 51 61 63 M 65 102 Q 35 149 16 139 Q 42 111 65 102 M 36 75 L 39 75'],
 ['Visage-fleur','M 80 50 Q 38 6 23 43 Q 13 79 48 81 Q 12 110 48 130 Q 73 141 80 108 Q 112 145 138 112 Q 150 83 111 79 Q 149 38 114 24 Q 92 15 80 50 Z M 80 50 Q 49 53 49 80 Q 50 108 80 108 Q 111 107 111 80 Q 111 53 80 50 Z M 65 75 L 69 75 M 91 75 L 95 75 M 69 90 Q 80 99 92 90'],
 ['Clé-oiseau','M 42 41 C 6 41 6 92 42 92 C 78 92 78 41 42 41 Z M 65 79 Q 102 42 137 63 L 151 74 L 132 77 Q 112 112 82 103 L 130 145 M 119 134 L 132 116'],
 ['Main-arbre','M 58 148 L 49 104 L 21 73 Q 7 55 24 57 L 51 80 L 35 23 Q 30 7 43 12 L 70 65 L 68 17 Q 73 0 84 11 L 91 66 L 112 20 Q 127 9 132 22 L 114 79 L 147 53 L 151 68 L 126 111 L 104 148 Z M 43 12 Q 25 1 14 12 M 84 11 Q 97 -6 109 8 M 132 22 Q 147 4 153 18'],
 ['Horloge molle','M 28 42 C 54 -14 116 16 140 45 Q 153 79 114 86 Q 89 93 106 131 Q 91 154 67 123 Q 42 109 45 80 Q 2 85 28 42 Z M 82 56 L 72 31 M 82 56 L 104 58 M 82 56 L 84 57'],
 ['Île volante','M 8 61 Q 80 24 152 61 L 80 145 Z M 30 52 L 49 20 L 69 46 M 95 49 L 118 12 L 136 54 M 80 88 Q 100 108 80 145'],
 ['Porte dans un œil','M 3 80 Q 80 6 157 80 Q 80 154 3 80 Z M 57 113 L 57 57 Q 80 32 103 57 L 103 113 Z M 91 86 L 93 86'],
 ['Cerf-étoile','M 35 54 L 62 69 Q 80 58 98 69 L 125 54 Q 130 87 105 102 L 80 142 L 55 102 Q 30 87 35 54 Z M 62 69 L 45 32 L 25 20 M 45 32 L 48 8 M 98 69 L 115 32 L 135 20 M 115 32 L 112 8 M 80 8 L 85 23 L 101 23 L 88 33 L 93 48 L 80 39 L 67 48 L 72 33 L 59 23 L 75 23 Z M 54 85 L 62 85 M 98 85 L 106 85'],
 ['Bouche-coquillage','M 12 85 Q 43 42 80 61 Q 117 42 148 85 Q 80 137 12 85 Z M 12 85 Q 80 98 148 85 M 80 120 L 34 74 M 80 120 L 59 58 M 80 120 L 101 58 M 80 120 L 126 74']
]);
// The basic collection prioritizes recognizable silhouettes and sparse interior marks.
// Atelier: original illustrated compositions, with deliberate pigment placement and varied nib weight.
type ArtPart=[number,number,number,string]; // pigment, wash, weight, path
const ATELIER:[string,ArtPart[]][]=[
 ['L’oiseau des marées',[
  [1,.75,1,'M 13 87 C 28 64 43 48 72 56 C 92 25 121 18 153 26 C 130 40 127 51 115 65 C 111 92 89 111 62 105 C 45 102 37 94 13 87 Z'],
  [0,.82,.8,'M 73 58 C 53 24 31 16 15 34 C 36 42 39 61 48 76 C 58 79 66 66 73 58 Z'],
  [2,.64,.65,'M 115 65 L 144 62 L 122 73 Z'],
  [1,.10,.55,'M 49 76 Q 77 82 109 43 M 57 79 Q 78 71 91 52 M 67 86 Q 95 76 112 56 M 77 91 Q 105 85 115 69 M 28 93 Q 37 83 46 85 M 21 117 Q 47 104 70 122 Q 89 137 129 116 M 22 128 Q 51 118 68 134 Q 97 147 140 129'],
  [0,.25,.6,'M 103 58 C 99 53 105 50 108 54 Q 111 59 103 58 Z']
 ]],
 ['La graine de lune',[
  [0,.75,1,'M 90 8 C 43 14 21 52 27 91 C 33 132 80 152 116 125 C 69 132 52 102 60 65 C 65 38 79 20 90 8 Z'],
  [1,.56,.8,'M 69 137 C 34 114 43 77 79 59 C 103 86 110 117 69 137 Z'],
  [2,.18,.65,'M 69 137 Q 77 102 79 59 M 73 111 Q 53 96 50 87 M 75 90 Q 89 95 96 104 M 69 137 Q 59 151 51 158 M 69 137 Q 82 151 100 156 M 69 137 L 68 158'],
  [0,.14,.5,'M 38 65 Q 41 41 57 31 M 33 78 L 35 75 M 39 104 Q 42 113 49 119 M 112 32 L 117 45 M 104 39 L 125 38 M 137 76 L 140 79']
 ]],
 ['Le jardin sous la peau',[
  [2,.52,1,'M 83 13 C 43 9 23 32 25 65 C 27 92 50 119 74 130 L 73 155 L 115 155 L 107 124 Q 137 114 127 89 L 145 79 L 126 60 Q 125 24 83 13 Z'],
  [1,.65,.85,'M 53 87 C 13 73 19 39 48 48 C 70 55 68 76 53 87 Z M 57 83 C 70 49 106 40 108 68 C 102 88 78 93 57 83 Z'],
  [0,.76,.8,'M 56 48 C 34 28 48 13 61 27 C 80 0 106 22 78 40 Q 70 52 56 48 Z'],
  [1,.08,.52,'M 54 116 Q 64 84 57 47 M 55 86 L 40 63 M 57 82 L 94 62 M 76 56 L 81 49 M 96 56 Q 106 49 116 56 M 94 87 Q 106 98 116 92 M 40 115 Q 54 129 65 130 M 81 138 L 78 151 M 90 138 L 92 151']
 ]],
 ['Le navire intérieur',[
  [1,.8,1,'M 12 102 Q 75 133 151 101 C 142 122 120 140 79 141 C 43 140 19 124 12 102 Z'],
  [0,.76,.85,'M 80 14 C 37 27 23 67 29 99 Q 55 82 80 95 Z'],
  [2,.75,.9,'M 85 27 C 135 33 146 69 137 95 Q 107 82 85 95 Z'],
  [1,.08,.55,'M 82 6 L 82 117 M 39 84 Q 49 49 70 33 M 45 94 Q 59 84 75 83 M 91 37 Q 127 54 133 77 M 24 112 Q 80 133 139 112 M 8 147 Q 35 139 59 148 Q 85 156 112 147 Q 137 139 158 146 M 14 156 Q 39 149 58 156'],
  [0,.5,.5,'M 82 6 Q 98 1 109 11 L 84 17 Z']
 ]],
 ['La femme aux racines',[
  [1,.48,1,'M 76 11 C 40 12 28 37 35 68 Q 42 98 76 113 L 75 132 L 107 132 L 96 109 Q 126 93 126 64 C 127 25 103 10 76 11 Z'],
  [2,.54,.8,'M 34 64 C 10 52 17 20 38 19 C 54 -4 88 2 103 17 C 136 13 147 41 126 64 Q 108 49 102 32 Q 69 65 34 64 Z'],
  [0,.68,.8,'M 75 131 Q 57 119 43 128 Q 53 142 70 141 M 106 130 Q 124 111 142 123 Q 132 141 111 140'],
  [1,.08,.52,'M 49 68 Q 58 60 68 67 M 94 67 Q 104 60 113 67 M 81 66 L 77 87 L 85 87 M 68 96 Q 79 104 91 96 M 75 132 Q 49 140 31 158 M 80 134 Q 70 151 62 159 M 97 132 Q 116 145 125 159 M 105 132 Q 129 143 149 157 M 29 37 Q 45 13 71 14 M 108 23 Q 128 35 133 49']
 ]],
 ['L’archipel des songes',[
  [0,.73,.75,'M 14 67 C 45 35 115 34 148 66 Q 132 84 105 81 Q 74 94 14 67 Z'],
  [1,.72,1,'M 14 67 Q 75 96 148 66 C 135 96 110 117 82 151 Q 61 122 41 110 Q 24 95 14 67 Z'],
  [2,.65,.75,'M 60 53 L 60 27 L 79 12 L 100 27 L 100 54 Z'],
  [0,.10,.58,'M 54 30 L 79 8 L 106 30 M 76 54 L 76 39 L 87 39 L 87 54 M 34 58 Q 29 31 36 16 M 36 16 Q 20 22 19 35 M 36 16 Q 55 22 52 42 M 116 51 Q 131 29 139 22 M 133 31 L 148 36 M 45 98 Q 64 109 81 139 M 129 91 Q 107 105 92 130'],
  [1,.06,.45,'M 2 126 Q 20 119 34 128 M 116 137 Q 138 126 157 137 M 13 140 L 27 140 M 133 148 L 151 148']
 ]],
 ['Le papillon qui veille',[
  [0,.76,.95,'M 78 83 C 55 20 12 11 13 54 C 12 76 34 88 78 83 Z'],
  [1,.76,.95,'M 78 83 C 102 20 145 11 146 54 C 147 76 123 88 78 83 Z'],
  [2,.58,.9,'M 78 83 C 27 79 28 124 52 139 Q 76 146 78 83 Z M 78 83 C 129 79 128 124 104 139 Q 80 146 78 83 Z'],
  [1,.06,.6,'M 78 148 Q 72 104 78 45 Q 85 101 78 148 M 78 49 Q 67 26 58 19 M 78 49 Q 89 26 98 19 M 77 79 Q 45 73 24 41 M 78 79 Q 110 73 134 41 M 73 97 Q 57 109 52 133 M 84 97 Q 100 109 104 133'],
  [0,.32,.6,'M 29 50 Q 43 32 62 58 Q 45 75 29 50 Z M 127 50 Q 113 32 94 58 Q 111 75 127 50 Z'],
  [1,.14,.55,'M 45 49 Q 50 54 45 59 Q 40 54 45 49 Z M 111 49 Q 116 54 111 59 Q 106 54 111 49 Z']
 ]],
 ['La porte du large',[
  [1,.67,1,'M 42 139 L 42 58 C 42 13 119 13 119 58 L 119 139 Z'],
  [0,.48,.8,'M 54 139 L 54 60 C 54 34 105 34 105 60 L 105 139 Z'],
  [2,.63,.75,'M 55 100 Q 80 79 104 100 L 104 139 L 55 139 Z'],
  [1,.05,.6,'M 42 139 L 27 149 L 134 149 L 119 139 M 53 139 L 48 149 M 107 139 L 112 149 M 55 74 Q 80 59 105 74 M 57 86 Q 83 69 103 86 M 57 117 Q 77 105 103 115'],
  [0,.75,.55,'M 80 47 C 65 47 65 67 80 67 C 95 67 95 47 80 47 Z'],
  [1,.05,.45,'M 14 142 Q 25 123 36 139 M 125 136 Q 138 116 151 138 M 24 129 L 20 117 M 142 125 L 148 114']
 ]],
 ['Le poisson céleste',[
  [1,.82,1,'M 12 76 C 50 20 100 30 125 64 L 153 40 L 144 99 L 125 83 C 98 125 39 131 12 76 Z'],
  [0,.78,.85,'M 67 42 C 54 10 92 2 107 17 Q 82 24 88 45 Z'],
  [2,.72,.75,'M 61 108 Q 74 143 106 147 Q 86 126 90 112 Z'],
  [1,.08,.55,'M 44 51 Q 65 80 43 104 M 59 56 Q 72 69 59 83 Q 73 97 62 111 M 78 51 Q 91 66 78 80 Q 92 94 79 108 M 95 53 Q 107 65 96 79 Q 107 92 95 102 M 113 62 L 128 73 L 114 83'],
  [0,.45,.5,'M 28 68 Q 40 60 46 73 Q 40 85 28 78 Z'],
  [2,.05,.45,'M 18 25 L 18 42 M 10 33 L 26 33 M 133 17 L 133 33 M 125 25 L 141 25 M 26 138 L 29 144']
 ]],
 ['La main qui recueille',[
  [2,.55,.95,'M 31 151 Q 39 120 38 101 L 17 74 Q 10 60 20 57 L 43 76 L 33 25 Q 31 14 41 14 Q 49 17 58 60 L 61 13 Q 62 5 72 11 L 78 59 L 90 17 Q 99 7 105 20 L 98 70 L 115 43 Q 122 34 130 42 Q 136 51 122 78 Q 119 103 100 121 L 104 151 Z'],
  [0,.80,.8,'M 65 109 C 38 80 37 53 74 49 C 108 56 107 88 65 109 Z'],
  [1,.10,.65,'M 65 109 Q 70 75 74 49 M 69 87 L 54 72 M 70 79 L 88 67 M 38 101 Q 52 95 63 108 M 66 124 Q 83 116 97 121 M 44 134 Q 54 131 63 137 M 41 143 L 53 145'],
  [1,.05,.5,'M 16 28 Q 8 17 15 7 M 130 16 Q 151 12 155 32 M 142 46 L 155 44']
 ]],
 ['L’arbre des traversées',[
  [1,.65,.95,'M 70 153 Q 78 113 60 91 Q 32 83 21 58 Q 12 21 54 23 Q 71 -3 97 18 Q 137 6 146 43 Q 157 79 120 96 Q 94 110 93 153 Z'],
  [0,.74,.85,'M 58 81 L 58 44 Q 80 22 101 44 L 101 83 Z'],
  [2,.67,.65,'M 79 81 Q 70 64 79 57 Q 90 62 79 81 Z'],
  [1,.07,.55,'M 72 130 Q 60 109 42 103 M 88 125 Q 102 111 122 104 M 72 151 Q 45 147 29 158 M 84 153 Q 92 157 108 159 M 93 151 Q 121 148 143 158 M 24 46 Q 33 34 44 34 M 121 28 Q 137 37 140 49 M 30 69 Q 44 80 53 81 M 106 82 Q 129 79 140 64']
 ]],
 ['La spirale des saisons',[
  [0,.76,.95,'M 80 80 C 109 28 152 56 145 101 Q 128 153 68 146 C 16 139 0 79 38 35 Q 78 -4 131 20 Q 75 8 50 52 C 15 99 60 139 100 122 Q 145 97 110 70 Q 94 63 80 80 Z'],
  [1,.78,.8,'M 80 80 C 58 65 42 89 56 110 Q 72 132 97 116 C 122 94 100 62 80 80 Z'],
  [2,.70,.65,'M 50 52 Q 28 14 13 27 Q 8 44 50 52 Z M 110 70 Q 142 39 151 55 Q 154 73 110 70 Z'],
  [1,.05,.6,'M 41 38 Q 22 17 11 19 M 132 24 L 143 31 M 46 136 L 34 129 M 108 141 L 123 133 M 65 103 Q 80 92 94 105']
 ]],
 ['Les montagnes jumelles',[
  [1,.73,.95,'M 8 135 C 32 100 44 73 67 18 Q 81 26 113 91 L 151 135 Z'],
  [0,.66,.85,'M 67 18 Q 81 26 93 52 L 76 62 L 66 49 L 48 68 Z'],
  [2,.66,.85,'M 70 135 Q 86 112 104 73 Q 128 93 151 135 Z'],
  [1,.07,.48,'M 18 129 Q 46 112 53 91 M 26 134 Q 60 123 68 99 M 78 73 Q 94 88 96 102 M 91 125 Q 108 113 112 96 M 13 148 Q 42 137 64 147 Q 111 153 146 143'],
  [0,.72,.65,'M 115 20 C 96 20 96 47 115 47 C 134 47 134 20 115 20 Z']
 ]],
 ['Le violon des oiseaux',[
  [0,.80,1,'M 69 46 Q 65 27 75 13 L 88 13 Q 96 27 90 46 L 90 62 Q 120 55 126 77 Q 130 96 111 103 Q 136 134 107 150 Q 80 166 53 150 Q 24 134 49 103 Q 29 94 35 76 Q 43 55 70 62 Z'],
  [2,.57,.75,'M 70 46 L 90 46 L 86 117 L 75 117 Z'],
  [1,.65,.8,'M 104 29 Q 122 13 148 22 L 136 28 Q 134 48 113 48 L 96 58 L 106 42 Z'],
  [1,.05,.52,'M 76 21 L 76 139 M 84 21 L 84 139 M 52 83 Q 71 73 61 94 Q 48 108 56 116 M 109 83 Q 91 73 100 94 Q 113 108 105 116 M 67 132 L 94 132 M 38 132 Q 43 150 61 153 M 117 131 Q 112 149 100 153']
 ]],
 ['L’œil des nuages',[
  [1,.5,1,'M 9 82 C 46 23 114 23 151 82 C 110 138 48 138 9 82 Z'],
  [0,.79,.8,'M 79 52 C 41 52 41 112 79 112 C 117 112 117 52 79 52 Z'],
  [2,.67,.7,'M 79 68 Q 60 82 79 97 Q 98 82 79 68 Z'],
  [1,.08,.58,'M 9 82 Q 46 105 151 82 M 26 54 L 17 42 M 43 41 L 37 26 M 60 34 L 58 19 M 99 34 L 103 19 M 116 41 L 124 26 M 133 54 L 147 42 M 34 119 L 28 135 M 63 130 L 61 146 M 96 130 L 99 146 M 126 119 L 135 135'],
  [0,.35,.55,'M 5 152 Q 24 145 36 153 M 120 152 Q 137 143 154 152']
 ]],
 ['Le cerf des étoiles',[
  [2,.56,.95,'M 48 148 L 53 100 Q 24 76 36 48 L 61 65 Q 80 52 100 65 L 126 48 Q 135 79 105 100 L 111 148 Z'],
  [0,.72,.78,'M 55 101 Q 78 90 105 101 L 98 128 L 80 145 L 63 127 Z'],
  [1,.13,.61,'M 59 65 Q 38 39 41 15 M 41 29 Q 15 20 17 8 M 43 40 L 20 43 M 102 65 Q 122 39 119 15 M 119 29 Q 145 20 143 8 M 117 40 L 140 43 M 50 80 L 64 82 M 97 82 L 111 80 M 73 115 L 87 115'],
  [0,.65,.6,'M 79 7 L 85 24 L 103 24 L 89 35 L 94 51 L 79 41 L 64 51 L 69 35 L 55 24 L 73 24 Z']
 ]]
];
const COLORS:Pigment[]=[[1,0,0],[0,1,0],[0,0,1]];
const ART_LIBRARY=ATELIER.map(([name,parts],i)=>{const strokes=parts.flatMap(([c,w,weight,data])=>sketch(data).map(s=>({...s,pigment:COLORS[c],wash:w,weight})));const n=centered(name,strokes);return{id:'atelier-'+i,name,category:'Cabinet poétique',data:'',node:{...n,id:'atelier-'+i,x:0,y:0,scale:3.5} as Node}});
const BASIC=entries.map((e,i)=>{const n=centered(e.name,sketch(e.data).map((s,j)=>({...s,pigment:COLORS[(i+j)%3],wash:s.closed?.66:.10,weight:s.closed?1:.7})));return{...e,id:'morpho-'+i,node:{...n,id:'morpho-'+i,x:0,y:0,scale:3.35} as Node}});
const swarmNames=['Poussières de lune','Graines au vent','Pluie de pétales','Constellation intime','Nuée de bulles','Vagues de lumière'];
const SWARMS=swarmNames.map((name,i)=>{const strokes:Stroke[]=[];for(let j=0;j<15;j++){const a=j*2.399963,rad=12+Math.sqrt(j)*19,x=80+Math.cos(a)*rad,y=80+Math.sin(a)*rad,r=2+(j%4)*1.5;const d=i===3?`M ${x} ${y-r*2} L ${x+r} ${y} L ${x} ${y+r*2} L ${x-r} ${y} Z`:i===2?`M ${x-r} ${y} Q ${x} ${y-r*2} ${x+r} ${y} Q ${x} ${y+r} ${x-r} ${y} Z`:i===5?`M ${x-r*2} ${y} Q ${x} ${y-r*2} ${x+r*2} ${y}`:`M ${x-r} ${y} Q ${x} ${y-r*2} ${x+r} ${y} Q ${x} ${y+r*2} ${x-r} ${y} Z`;strokes.push(...sketch(d).map(s=>({...s,pigment:COLORS[(i+j)%3],wash:.6,weight:.65,opacity:.35+(j%4)*.17,life:[{kind:'float' as const,x,y,phase:a,amount:1}]})))}const n=centered(name,strokes);return{id:'nuée-'+i,name,category:'Nuées & particules',data:'',node:{...n,id:'nuée-'+i,x:0,y:0,scale:3.3}}});
export const CATEGORIES=['Tout','Cabinet poétique','Nuées & particules',...new Set(entries.map(e=>e.category))];
export const LIBRARY=[...ART_LIBRARY,...SWARMS,...BASIC].map(e=>({...e,node:{...e.node,motion:naturalMotion(e.name,e.category)}}));

export const FRAGMENT_FAMILIES=['Masses organiques','Membranes','Rubans','Cavités','Ramifications','Éclats minéraux','Filaments','Trames','Calligraphies','Particules'];
export const FRAGMENTS=FRAGMENT_FAMILIES.flatMap((category,f)=>Array.from({length:12},(_,v)=>{
 const strokes:Stroke[]=[];const a=v*.53+f*.7;
 const add=(points:Point[],closed=false)=>strokes.push({points,closed,pigment:COLORS[(v+f)%3],wash:closed?.65:.08,weight:closed?.85:.65});
 const curve=(fn:(t:number)=>Point,n=48,closed=false)=>add(Array.from({length:n},(_,i)=>fn(i/(closed?n:n-1))),closed);
 if(f===0||f===1||f===3||f===5){const ring=(r:number,inner=false)=>curve(t=>{const q=t*Math.PI*2,k=r*(1+.18*Math.sin(q*(2+v%4)+a)+.1*Math.cos(q*3-a));return{x:Math.cos(q)*k*(.8+v%4*.17),y:Math.sin(q)*k*(inner?.7:1)}},f===5?5+v%5:64,true);ring(65);if(f===3)ring(27,true);if(f===1)curve(t=>({x:(t-.5)*95,y:Math.sin(t*6+a)*18}));}
 else if(f===2){curve(t=>{const q=t*Math.PI*2;return{x:Math.cos(q)*65,y:Math.sin(q)*15+Math.sin(Math.cos(q)*3+a)*30}},64,true);}
 else if(f===4){curve(t=>({x:Math.sin(t*3+a)*20,y:65-t*130}));for(let j=1;j<=3+v%4;j++){const t=j/8;curve(u=>({x:Math.sin(t*3+a)*20+u*55*(j%2?1:-1),y:65-t*130-u*(20+v%4*6)}),16);}}
 else if(f===9){for(let j=0;j<12+v;j++){const q=j*2.39996,r=8*Math.sqrt(j),x=Math.cos(q)*r*2,y=Math.sin(q)*r*2;curve(t=>({x:x+Math.cos(t*6.283)* (2+j%4),y:y+Math.sin(t*6.283)*(2+j%4)}),12,true);}}
 else {for(let j=0;j<(f===8?1:3+v%5);j++)curve(t=>({x:(t-.5)*130,y:Math.sin(t*(f===8?8:4)+a+j*.4)*(15+v%5*5)+(j-2)*9}),48);if(f===7)for(let j=0;j<4;j++)curve(t=>({x:(j-1.5)*25+Math.sin(t*4+a)*9,y:(t-.5)*100}),24);}
 const name=category+' '+(v+1),id='fragment-'+f+'-'+v,n=centered(name,strokes);
 return {id,name,category,data:'',node:{...n,id,x:0,y:0,scale:2.1,motion:'still' as const}};
}));

export const COLLECTIONS=['Primitives','Détails','Symboles'];
const primitiveRows:[string,string][]=[["Cercle","M 80 15 C 166 15 166 145 80 145 C -6 145 -6 15 80 15 Z"],["Ellipse","M 80 35 C 175 35 175 125 80 125 C -15 125 -15 35 80 35 Z"],["Triangle","M 80 12 L 150 140 L 10 140 Z"],["Carré","M 20 20 L 140 20 L 140 140 L 20 140 Z"],["Losange","M 80 8 L 145 80 L 80 152 L 15 80 Z"],["Polygone","M 45 15 L 115 15 L 150 80 L 115 145 L 45 145 L 10 80 Z"],["Demi-cercle","M 10 110 Q 10 5 80 5 Q 150 5 150 110 Z"],["Anneau","M 80 15 C 166 15 166 145 80 145 C -6 145 -6 15 80 15 Z M 80 48 C 38 48 38 112 80 112 C 122 112 122 48 80 48 Z"],["Croissant","M 110 12 C 10 0 -10 140 110 145 Q 38 80 110 12 Z"],["Goutte","M 80 8 Q 10 95 35 130 Q 80 170 125 130 Q 150 95 80 8 Z"],["Masse organique","M 15 70 C 5 15 100 0 130 40 C 180 100 105 165 45 135 Q 5 120 15 70 Z"],["Lobe","M 15 100 Q 15 10 75 40 Q 135 -5 145 80 Q 150 140 80 145 Q 15 150 15 100 Z"],["Tache","M 10 60 Q 35 55 25 15 Q 60 40 95 10 Q 90 55 150 50 Q 115 85 145 135 Q 100 110 75 150 Q 65 110 15 130 Q 45 90 10 60 Z"],["Membrane","M 15 130 Q 55 0 145 30 Q 120 100 15 130 Z"],["Ruban","M 5 110 C 45 0 105 160 155 45 L 155 75 C 105 190 45 30 5 140 Z"],["Arc","M 15 120 Q 80 -35 145 120"],["Courbe","M 10 140 C 150 150 5 10 150 20"],["Spirale","M 80 80 C 110 30 150 90 100 120 C 20 160 -10 30 80 15 Q 145 5 155 70"],["Ligne brisée","M 10 130 L 45 25 L 85 100 L 120 15 L 150 90"],["Onde","M 5 80 Q 42 5 80 80 Q 118 155 155 80"]];
const detailRows:[string,number,number][]=[["Nervures",4,1],["Ramifications",4,5],["Racines",4,8],["Alvéoles",3,5],["Dentelle",7,7],["Tresse",7,2],["Trame",7,0],["Hachures",6,0],["Strates",6,4],["Fissures",4,10],["Cristallisation",5,4],["Filaments",6,8],["Volutes",8,5],["Éclaboussures",9,4],["Coulures",2,4],["Plis",6,2],["Arabesques",8,9],["Ponctuations",9,0],["Constellation",9,8],["Poussières",9,11]];
const symbolNames=["Lune","Soleil","Étoile","Œil","Main","Visage","Cœur","Chat","Oiseau","Papillon","Poisson","Arbre","Fleur","Feuille","Maison","Porte","Bateau","Montagne","Nuage","Clé"];
export const CURATED=[...primitiveRows.map(([name,data],i)=>{const id='primitive-'+i,n=centered(name,sketch(data).map(s=>({...s,pigment:COLORS[i%3],wash:s.closed?.55:.08,weight:.85})));return {id,name,data,category:'Primitives',node:{...n,id,x:0,y:0,scale:2.1,motion:'still' as const}}}),...detailRows.map(([name,f,v])=>{const e=FRAGMENTS[f*12+v];return {...e,name,category:'Détails',node:{...e.node,name}}}),...symbolNames.flatMap(name=>LIBRARY.filter(e=>e.name===name).map(e=>({...e,category:'Symboles'})))];

const SHADO_ROWS:[string,string,string][]=[["Passages","Cage","M 25 145 L 25 65 Q 25 15 80 15 Q 135 15 135 65 L 135 145 Z M 45 140 L 45 65 M 65 140 L 65 42 M 95 140 L 95 42 M 115 140 L 115 65"],["Passages","Porte ouverte","M 30 150 L 30 20 L 120 20 L 120 150 L 108 150 L 108 32 L 42 32 L 42 150 Z M 42 32 L 83 48 L 83 135 L 42 150 Z"],["Passages","Pont suspendu","M 5 100 Q 80 140 155 100 L 155 110 Q 80 150 5 110 Z M 25 140 L 25 35 M 135 140 L 135 35 M 25 35 Q 80 130 135 35 M 50 70 L 50 118 M 80 90 L 80 125 M 110 70 L 110 118"],["Vivant","Graine","M 80 12 C 18 42 10 110 80 150 C 150 110 142 42 80 12 Z"],["Vivant","Plume","M 20 150 Q 50 90 75 55 C 115 -5 160 0 135 65 Q 105 115 45 125 Z M 20 150 L 120 25"],["Vivant","Nid","M 10 85 Q 80 115 150 85 Q 135 145 80 150 Q 25 145 10 85 Z M 20 80 Q 80 45 140 80 M 30 75 Q 55 15 80 75 M 80 75 Q 110 15 130 75"],["Temps","Sablier","M 30 15 L 130 15 L 130 24 L 30 24 Z M 30 136 L 130 136 L 130 145 L 30 145 Z M 40 24 Q 40 55 80 80 Q 120 105 120 136 M 120 24 Q 120 55 80 80 Q 40 105 40 136 M 48 130 L 80 103 L 112 130 Z"],["Voyage","Montgolfière","M 80 8 C 5 8 5 85 60 112 L 100 112 C 155 85 155 8 80 8 Z M 60 112 L 65 135 M 100 112 L 95 135 M 60 135 L 100 135 L 95 153 L 65 153 Z"],["Voyage","Bouteille à la mer","M 60 10 L 100 10 L 100 35 Q 130 50 130 75 L 130 145 L 30 145 L 30 75 Q 30 50 60 35 Z M 65 5 L 95 5"],["Intime","Miroir","M 80 10 C 5 10 5 110 80 110 C 155 110 155 10 80 10 Z M 72 110 L 88 110 L 88 150 L 72 150 Z"],["Épreuves","Fissure","M 75 5 L 50 55 L 90 75 L 60 110 L 85 155 L 76 112 L 108 68 L 65 49 Z"],["Éléments","Flamme","M 80 5 Q 120 55 105 80 Q 145 65 145 115 Q 130 160 80 155 Q 20 155 15 110 Q 20 75 50 50 Q 45 85 65 90 Q 90 55 80 5 Z"],["Imaginaire","Maison ailée","M 45 75 L 80 45 L 115 75 L 115 130 L 45 130 Z M 45 90 Q 0 90 5 25 Q 35 40 45 75 Z M 115 90 Q 160 90 155 25 Q 125 40 115 75 Z"],["Liens","Fil noué","M 5 100 C 45 0 125 0 110 80 C 95 160 25 150 45 65 C 65 5 145 40 155 110"],["Traces","Lettre","M 10 40 L 150 40 L 150 125 L 10 125 Z M 10 40 L 80 90 L 150 40"],["Traces","Livre ouvert","M 5 25 Q 45 15 80 45 Q 115 15 155 25 L 155 135 Q 115 125 80 150 Q 45 125 5 135 Z M 80 45 L 80 150"]];
const CUTWORK=[["Papillon dentelle","M80 76 C5 -15 -15 85 60 92 C-5 150 65 175 80 96 C95 175 165 150 100 92 C175 85 155 -15 80 76 Z","M66 74 Q8 10 25 60 Q38 83 66 74 Z M94 74 Q152 10 135 60 Q122 83 94 74 Z M64 103 Q22 110 37 135 Q53 145 64 103 Z M96 103 Q138 110 123 135 Q107 145 96 103 Z"],["Lune botanique","M115 5 C-20 -20 -35 165 100 155 Q145 145 155 110 C45 150 20 35 115 5 Z","M32 43 Q5 80 30 111 Q18 75 32 43 Z M38 115 Q65 108 80 139 Q50 145 38 115 Z M18 83 Q45 65 40 95 Q28 100 18 83 Z"],["Poisson gravé","M8 80 Q65 0 120 65 L155 30 L145 80 L155 130 L120 95 Q65 160 8 80 Z","M30 80 Q40 64 50 80 Q40 96 30 80 Z M60 43 Q82 65 60 80 Q90 65 68 43 Z M76 80 Q98 100 76 117 Q108 100 84 80 Z M95 52 Q115 80 95 108 Q130 80 103 52 Z"],["Oiseau feuillage","M10 100 Q40 65 68 77 Q95 10 145 20 Q140 62 100 90 Q130 100 155 85 Q135 130 75 125 L25 150 L38 115 Z","M75 88 Q95 44 131 31 Q107 65 75 88 Z M83 98 Q112 72 129 62 Q116 94 83 98 Z M46 94 Q52 83 59 94 Q52 105 46 94 Z M51 116 Q85 102 108 109 Q78 123 51 116 Z"],["Arbre cathédrale","M72 155 L72 115 C-10 115 0 45 45 40 Q80 -25 115 40 C160 45 170 115 88 115 L88 155 Z","M80 20 Q55 50 80 77 Q105 50 80 20 Z M25 60 Q58 55 68 93 Q30 95 25 60 Z M135 60 Q102 55 92 93 Q130 95 135 60 Z M80 82 L86 109 L74 109 Z"],["Rosace solaire","M80 2 Q94 38 110 12 Q108 45 145 32 Q126 60 158 80 Q126 100 145 128 Q108 115 110 148 Q94 122 80 158 Q66 122 50 148 Q52 115 15 128 Q34 100 2 80 Q34 60 15 32 Q52 45 50 12 Q66 38 80 2 Z","M80 45 C35 45 35 115 80 115 C125 115 125 45 80 45 Z M80 15 L88 35 L72 35 Z M145 80 L125 88 L125 72 Z M80 145 L72 125 L88 125 Z M15 80 L35 72 L35 88 Z"]].map(([name,body,holes],i)=>{const id='cutwork-'+i,n=centered(name,[...sketch(body),...sketch(holes).map(s=>({...s,cutout:true}))]);return {id,name,category:'Gravures',data:body+' '+holes,node:{...n,id,x:0,y:0,scale:3.2,motion:naturalMotion(name,'Vivant')}}});
export const SHADO_LIBRARY=[...CUTWORK,...SHADO_ROWS.map(([category,name,data],i)=>{const id='shado-'+i,n=centered(name,sketch(data));return {id,name,category,data,node:{...n,id,x:0,y:0,scale:3.2,motion:naturalMotion(name,category)}}}),...LIBRARY.filter(e=>!SHADO_ROWS.some(row=>row[1]===e.name)).map(e=>({...e,category:e.category==='Cabinet poétique'?'Imaginaire':e.category})),...CURATED.filter(e=>e.category!=='Symboles')];
export const SHADO_CATEGORIES=['Tout',...new Set(SHADO_LIBRARY.map(e=>e.category))];

export const QUICKDRAW_LIBRARY=quickdraw.map(e=>{const strokes:Stroke[]=e.drawing.map(s=>({points:s[0].map((x,i)=>({x,y:s[1][i]})),closed:false}));const n=centered(e.name,strokes);return {id:e.id,name:e.name,category:e.category,node:{...n,id:e.id,x:0,y:0,scale:1.8,motion:naturalMotion(e.name,e.category)}}});
export const QUICKDRAW_CATEGORIES=['Tout',...new Set(QUICKDRAW_LIBRARY.map(e=>e.category))];

export const OREO_LIBRARY=oreo.map(e=>{const strokes=e.paths.flatMap(p=>sketch(p)).map(s=>({...s,points:s.points.map(p=>({x:p.x*5,y:p.y*5}))}));const n=centered(e.name,strokes);return {id:e.id,name:e.name,category:e.category,node:{...n,id:e.id,x:0,y:0,scale:1.8,motion:naturalMotion(e.name,e.category)}}}).filter(e=>e.node.strokes.length>0);
export const OREO_CATEGORIES=['Tout',...new Set(OREO_LIBRARY.map(e=>e.category))];
