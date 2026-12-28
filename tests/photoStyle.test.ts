import test from 'node:test';
import assert from 'node:assert/strict';
import {photoFilter,RETRO_FILTER} from '../src/photoStyle.ts';
import {empty,validateProject,persistableProject} from '../src/engine.ts';
test('retro is automatic and reversible without changing original data',()=>{
 const p={...empty(),photos:[{id:'p',name:'P',data:'data:image/png;base64,abc',width:10,height:20}]};
 assert.equal(photoFilter(persistableProject(p).photoStyle),RETRO_FILTER);
 const original=validateProject({...p,photoStyle:'original'});
 assert.equal(photoFilter(original.photoStyle),'none');
 assert.equal(original.photos[0].data,p.photos[0].data);
 assert.throws(()=>validateProject({...p,photoStyle:'invalid'}));
});
