import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_FRAME,cameraGesture,zoomAt,fitCanvas,frameAt,validCanvasFrame,containsBox,unionBoxes,MIN_VIEW_WIDTH,MAX_VIEW_WIDTH} from '../src/canvasView.ts';
import {empty,validateProject,persistableProject} from '../src/engine.ts';
import {renderDioramaSvg} from '../src/dioramaExport.ts';
const center={x:400,y:260};
test('background pan moves the camera, not the artwork',()=>{
 const p=empty(),view={...DEFAULT_FRAME};
 const next=cameraGesture(view,[{x:100,y:100}],[{x:200,y:40}],center,1);
 assert.deepEqual(next,{x:-100,y:60,w:800,h:520});
 assert.deepEqual(view,DEFAULT_FRAME);assert.deepEqual(p,empty());
});
test('pinch zoom stays anchored to fingers with simultaneous pan',()=>{
 const v=cameraGesture(DEFAULT_FRAME,[{x:200,y:200},{x:400,y:200}],[{x:100,y:250},{x:500,y:250}],center,1);
 // Start centroid at world (300,200), end screen centroid at (300,250).
 assert.deepEqual(v,{x:150,y:75,w:400,h:260});
 assert.equal(v.x+300*.5,300); // world anchor under end centroid
 assert.equal(v.y+250*.5,200);
});
test('portrait letterboxing retains correct world distance and pinch continuity',()=>{
 const sc={x:200,y:400}; // 400 px wide SVG, 800 world units
 const pan=cameraGesture(DEFAULT_FRAME,[{x:100,y:50}],[{x:140,y:70}],sc,2);
 assert.deepEqual(pan,{x:-80,y:-40,w:800,h:520});
 const start=[{x:100,y:450},{x:300,y:450}],end=[{x:50,y:450},{x:350,y:450}];
 const zoom=cameraGesture(pan,start,end,sc,2);
 const rebased=cameraGesture(zoom,[end[0]],[end[0]],sc,zoom.w/400);
 assert.ok(Math.abs(zoom.x-rebased.x)<1e-8&&Math.abs(zoom.y-rebased.y)<1e-8);
});
test('mouse zoom preserves anchor, even outside the original export frame',()=>{
 const v={x:10000,y:-4000,w:800,h:520};
 const a={x:10450,y:-3920};const n=zoomAt(v,a,.5);
 assert.equal(n.w,400);assert.equal(n.x,10225);assert.equal(n.y,-3960);
 assert.equal((a.x-v.x)/v.w,(a.x-n.x)/n.w);
 assert.equal((a.y-v.y)/v.h,(a.y-n.y)/n.h);
});
test('zoom is bounded for numerical safety and scene coordinates can be far away',()=>{
 assert.equal(zoomAt(DEFAULT_FRAME,center,1e-20).w,MIN_VIEW_WIDTH);
 assert.equal(zoomAt(DEFAULT_FRAME,center,1e20).w,MAX_VIEW_WIDTH);
 const f=fitCanvas({x:-500000,y:800000,w:80,h:140});
 assert.ok(validCanvasFrame(f));assert.ok(containsBox(f,{x:-500000,y:800000,w:80,h:140}));
 assert.ok(validCanvasFrame(frameAt({x:1e10,y:-1e10},800)));
});
test('fit all keeps both distant objects and the former frame visible',()=>{
 const b=unionBoxes(DEFAULT_FRAME,{x:10000,y:-4000,w:180,h:180});
 const fitted=fitCanvas(b);
 assert.ok(containsBox(fitted,DEFAULT_FRAME));assert.ok(containsBox(fitted,{x:10000,y:-4000,w:180,h:180}));
});
test('export frame persists independently of the view and old projects remain compatible',()=>{
 const legacy=validateProject(empty());
 assert.equal(legacy.exportFrame,undefined);assert.match(renderDioramaSvg(legacy),/viewBox="0 0 800 520"/);
 const exportFrame={x:2460,y:-960,w:400,h:260};
 const p=validateProject(JSON.parse(JSON.stringify(persistableProject({...empty(),exportFrame}))));
 assert.deepEqual(p.exportFrame,exportFrame);
 assert.match(renderDioramaSvg(p),/width="800" height="520" overflow="hidden" viewBox="2460 -960 400 260"/);
 assert.match(renderDioramaSvg(p,false),/<rect x="2460" y="-960" width="400" height="260"/);
 for(const invalid of [{...exportFrame,w:0},{...exportFrame,h:1},{...exportFrame,x:NaN},null,{...exportFrame,x:1e11}])assert.throws(()=>validateProject({...empty(),exportFrame:invalid}));
});
