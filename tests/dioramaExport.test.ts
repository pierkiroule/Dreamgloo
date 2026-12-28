import test from 'node:test';
import assert from 'node:assert/strict';
import {empty,validateProject} from '../src/engine.ts';
import {insertVector} from '../src/vectorStickers.ts';
import {svgWrap} from '../src/vectorSvg.ts';
import {renderDioramaSvg} from '../src/dioramaExport.ts';
const p=()=>insertVector(empty(),{name:'Gear',width:100,height:100,parts:[{name:'gear',x:0,y:0,width:100,height:100,svg:svgWrap(100,100,'<circle cx="50" cy="50" r="20" fill="#cf6946"/>'),animation:{duration:6,x:0,y:0,angle:360,zoom:0,turn:true,pivot:[50,50]}}]});
test('standalone diorama includes animated vector media and a continuous full turn',()=>{
 const project=p(),svg=renderDioramaSvg(project);assert.match(svg,/<svg xmlns=/);assert.match(svg,/data:image\/svg\+xml;base64,/);assert.match(svg,/<animateTransform[^>]+type="rotate"/);assert.match(svg,/;720"/);assert.match(svg,/dur="12s" repeatCount="indefinite"/);assert.doesNotMatch(svg,/<script|href="https?:/);
 assert.doesNotMatch(renderDioramaSvg(project,false),/<animateTransform/);
});
test('freezing a sticker also freezes nested animation in the exported diorama',()=>{
 const project=p();project.scene[0].tempo=0;assert.doesNotMatch(renderDioramaSvg(project),/<animateTransform/);project.scene[0].tempo=2;assert.match(renderDioramaSvg(validateProject(project)),/;1440"/);
});
