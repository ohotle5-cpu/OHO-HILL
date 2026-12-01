import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { register } from './document-register.mjs';
const sql=new DatabaseSync(':memory:');
sql.exec("CREATE TABLE members(id,email,role,status); INSERT INTO members VALUES ('o','owner@example.test','owner','active')");
sql.exec(readFileSync(new URL('./migrations/0004_document_register.sql',import.meta.url),'utf8'));
const env={OWNER_EMAIL:'owner@example.test',DB:{prepare(text){const s=sql.prepare(text);return{bind(...v){return{first:async()=>s.get(...v),all:async()=>({results:s.all(...v)}),run:async()=>({meta:s.run(...v)})}}}}}};
const owner={id:'o',role:'owner',status:'active'}, acc={id:'a',role:'accounting',status:'active'};
const base='https://oho.example.test', path='/document-register';
const get=(user,suffix=path)=>register(new Request(base+suffix),env,user);
const post=(user,obj,origin=base)=>register(new Request(base+path,{method:'POST',headers:{Origin:origin},body:new URLSearchParams(obj)}),env,user);
for(const u of [null,{role:'accounting',status:'pending'},{role:'accounting',status:'revoked'},{role:'employee',status:'active'}]){
 assert.equal((await get(u)).status,403);
 assert.equal((await post(u,{action:'create'})).status,403);
}
const quote={action:'create',job:'ชื่อโครงการ <test>',customer:'Example Client',ref:'OHO-DEMO',description:'Synthetic shoot',qty:'3',price:'100.25'};
assert.equal((await post(owner,quote,'https://example.test')).status,403);
assert.equal((await post(acc,{...quote,price:'0.001'})).status,400);
assert.equal((await post(acc,quote)).status,303);
const {id}=sql.prepare('SELECT id FROM document_register').get();
let page=await(await get(owner,path+'?q=OHO-DEMO')).text();
assert.match(page,/ชื่อโครงการ &lt;test&gt;/);
assert.match(page,/300\.75/);
assert.doesNotMatch(await(await get(owner,path+'?q=unrelated')).text(),/Example Client/);
const draft=(kind)=>'/api/document-register/draft?kind='+kind+'&id='+id;
assert.equal((await get(owner,draft('invoice'))).status,404);
assert.equal((await post(owner,{action:'advance',id,step:5})).status,409);
for(let step=0;step<6;step++){
 assert.equal((await post(step%2===0?owner:acc,{action:'advance',id,step})).status,303);
 assert.equal((await post(owner,{action:'advance',id,step})).status,409);
}
const receipt=await(await get(acc,draft('receipt'))).json();
assert.deepEqual(receipt.rows,[{desc:'Synthetic shoot',qty:3,price:100.25}]);
assert.equal(receipt.fields.project,quote.job);
page=await(await get(acc)).text();
assert.match(page,/มีใบเสร็จฉบับร่าง/);
assert.match(page,/\/receipt\/\?register=/);
assert.equal(JSON.parse(sql.prepare('SELECT history FROM document_register').get().history).length,6);
assert.equal((await get({role:'employee',status:'active'},draft('receipt'))).status,403);
console.log('Document register: owner + accounting, outsiders, origin, searchable cross-device drafts, status order, and linked receipt amount passed');
