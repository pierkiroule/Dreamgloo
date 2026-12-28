import test from 'node:test';
import assert from 'node:assert/strict';
import {searchURL,openversePage,naturePage,museumPage} from '../src/finder.ts';
test('Openverse anonymous limit is 20 and CC0 filter is retained',()=>{
 const u=new URL(searchURL('openverse','bird',1));assert.equal(u.searchParams.get('page_size'),'20');assert.equal(u.searchParams.get('license'),'cc0');
});
test('Openverse rejects non CC0 and non HTTPS assets',()=>{
 const a={id:'a',title:'Bird',url:'https://example.com/a.jpg',thumbnail:'https://example.com/thumb.jpg',foreign_landing_url:'https://example.com/a',license:'cc0',creator:'Artist'};
 const r=openversePage({results:[a,{...a,id:'b',license:'by'},{...a,id:'c',url:'http://example.com/a.jpg'}],page_count:100},12);assert.equal(r.results.length,1);assert.equal(r.hasNext,false);
});
test('Nature checks each individual photo license, not observation license',()=>{
 const r=naturePage({results:[{id:1,taxon:{name:'Aves'},photos:[{id:2,license_code:'cc0',url:'https://example.com/square.jpg'},{id:3,license_code:'cc-by',url:'https://example.com/square.jpg'},{id:4,license_code:'cc0',url:'https://example.com/square.jpg',hidden:true}]}],total_results:30},1);
 assert.equal(r.results.length,1);assert.equal(r.results[0].url,'https://example.com/large.jpg');assert.equal(r.results[0].foreign_landing_url,'https://www.inaturalist.org/photos/2');assert(r.hasNext);
 assert.equal(new URL(searchURL('nature','oiseau',1)).searchParams.get('q'),'bird');
});
test('Museum checks CC0 image rights and actual web image',()=>{
 const a={id:1,title:'Chair',url:'https://example.com/item',share_license_status:'CC0',images:{web:{url:'https://example.com/image.jpg'}}};
 const r=museumPage({data:[a,{...a,id:2,share_license_status:'Copyrighted'},{...a,id:3,images:{}}],info:{total:50}},1);assert.equal(r.results.length,1);assert(r.hasNext);assert.equal(new URL(searchURL('museum','chair',2)).searchParams.get('skip'),'20');
});
