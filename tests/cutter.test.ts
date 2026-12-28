import test from 'node:test';
import assert from 'node:assert/strict';
import {blankMask,brushMask,colorSelection,combineMask,gradient,invertMask,regularizeMask,smoothMask,snapContour,toMulti} from '../src/cutGeometry.ts';
import {bounds,empty,instance,maskPath,persistableProject,validMask,validateProject,type Mask} from '../src/engine.ts';
const rect=(x:number,y:number,x2:number,y2:number):Mask=>({kind:'rect',points:[{x,y},{x:x2,y:y2}]});
const area=(m:Mask)=>toMulti(m).reduce((total,poly)=>total+poly.reduce((sum,r,i)=>sum+(i===0?1:-1)*Math.abs(r.reduce((a,p,k)=>{const q=r[(k+1)%r.length];return a+p[0]*q[1]-p[1]*q[0]},0)/2),0),0);
test('erase makes a true transparent hole and restore adds it back',()=>{
 const original=rect(0,0,100,100),hole=rect(25,25,75,75);
 const cut=combineMask(original,hole,'erase',100,100);
 assert.equal(area(cut),7500);assert.equal(cut.polygons![0].length,2);assert.equal((maskPath(cut).match(/M/g)||[]).length,2);
 assert.equal(area(combineMask(cut,hole,'add',100,100)),10000);assert.equal(area(original),10000);
});
test('disjoint areas, clip to original image and invert',()=>{
 const a=combineMask(rect(0,0,20,20),rect(70,70,120,120),'add',100,100);
 assert.equal(a.polygons!.length,2);assert.equal(area(a),1300);assert.deepEqual(bounds(a),{x:0,y:0,w:100,h:100});
 assert.equal(area(invertMask(a,100,100)),8700);assert.equal(area(invertMask(blankMask(),100,100)),10000);
 assert(!validMask(combineMask(a,rect(0,0,100,100),'erase',100,100)));
});
test('brush creates surface from a single touch and from continuous strokes',()=>{
 const dot=brushMask([{x:45,y:45}],20),stroke=brushMask([{x:10,y:30},{x:20,y:30},{x:40,y:30},{x:60,y:30}],16);
 assert(validMask(dot));assert(validMask(stroke));assert(area(stroke)>area(dot));
 assert(area(combineMask(rect(0,0,100,100),dot,'erase',100,100))<10000);
});
test('magic wand follows connected colors and keeps the central hole',()=>{
 const w=32,h=32,data=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=x>=5&&x<25&&y>=5&&y<25&&!(x>=12&&x<18&&y>=12&&y<18)?20:220;data.set([v,v,v,255],(y*w+x)*4)}
 const m=colorSelection({data,width:w,height:h},{x:7,y:7},15,w,h);
 assert(validMask(m));assert.equal(m.polygons![0].length,2);assert(area(m)<400);assert(area(m)>250);
 assert.deepEqual(bounds(m),{x:5,y:5,w:19,h:19});
});
test('magnetic contour snaps to nearby strong edge, not flat background',()=>{
 const w=30,h=30,data=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=x<15?0:255;data.set([v,v,v,255],(y*w+x)*4)}
 const g=gradient({data,width:w,height:h});const pts=snapContour([{x:12,y:15},{x:4,y:4}],g,w,h,w,h,4);
 assert(pts[0].x>=14&&pts[0].x<=15);assert.deepEqual(pts[1],{x:4,y:4});
});
test('compound masks persist as plain JSON and malformed holes are rejected',()=>{
 const m=combineMask(rect(0,0,100,100),rect(30,30,70,70),'erase',100,100);
 const p={...empty(),photos:[{id:'p',name:'test',data:'data:image/png;base64,AA==',width:100,height:100}],fragments:[{id:'f',name:'test',photoId:'p',mask:m}],scene:[instance('f')]};
 assert.deepEqual(validateProject(JSON.parse(JSON.stringify(persistableProject(p)))),p);
 assert.throws(()=>validateProject({...p,fragments:[{...p.fragments[0],mask:{kind:'compound',points:[],polygons:[[[{x:0,y:0},{x:1,y:2}]]]}}]}));
 assert(validMask(smoothMask(m,100,100)));
});

test('regularization suggests only a close simple shape',()=>{
 const a={kind:'lasso' as const,points:[{x:0,y:0},{x:30,y:1},{x:29,y:20},{x:0,y:19}]};assert.equal(regularizeMask(a)?.kind,'rect');
 const circle={kind:'lasso' as const,points:Array.from({length:24},(_,i)=>({x:50+20*Math.cos(i*Math.PI/12),y:50+20*Math.sin(i*Math.PI/12)}))};assert.equal(regularizeMask(circle)?.kind,'ellipse');
 assert.equal(regularizeMask({kind:'polygon',points:[{x:0,y:0},{x:30,y:0},{x:15,y:20}]}),null);
});
