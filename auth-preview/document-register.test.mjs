import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { register } from './document-register.mjs';
const sql=new DatabaseSync(':memory:');
sql.exec("CREATE TABLE members(id,email,role,status); INSERT INTO members VALUES ('o','owner@example.test','owner','active')");
sql.exec(readFileSync(new URL('./migrations/0004_document_register.sql',import.meta.url),'utf8'));
sql.exec(readFileSync(new URL('./migrations/0005_document_register_drafts.sql',import.meta.url),'utf8'));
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
const put=(u,k,p,origin=base)=>register(new Request(base+draft(k),{method:'PUT',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(p)}),env,u);
const read=async(u,k)=>(await get(u,draft(k))).json();
const starter=await read(owner,'quote');
const edited={...starter,fields:{...starter.fields,number:'TEST-Q1',discount:'10',vat:'7',note:'synthetic quotation note'}};
assert.equal((await put(owner,'quote',edited,'https://outsider.example.test')).status,403);
assert.equal((await put({role:'employee',status:'active'},'quote',edited)).status,403);
assert.equal((await put(owner,'receipt',edited)).status,404);
const first=await Promise.all([put(owner,'quote',edited),put(acc,'quote',edited)]);
assert.deepEqual(first.map(r=>r.status).sort(),[200,409]);
assert.equal((await put(acc,'quote',{...(await read(acc,'quote')),fields:{...edited.fields,bank:'synthetic bank field'}})).status,200);
const updated=await read(owner,'quote');
assert.equal(updated.version,2);
assert.equal(updated.total,31110);
assert.equal(updated.fields.bank,'synthetic bank field');
const races=await Promise.all([put(owner,'quote',updated),put(acc,'quote',updated)]);
assert.deepEqual(races.map(r=>r.status).sort(),[200,409]);
for(let step=0;step<6;step++){
 if(step===3){
  assert.equal((await post(owner,{action:'advance',id,step})).status,409);
  const invoice=await read(acc,'invoice');
  assert.equal(invoice.fields.ref,'TEST-Q1');
  assert.equal(invoice.fields.number,undefined);
  assert.equal(invoice.fields.bank,'synthetic bank field');
  assert.equal((await put(acc,'invoice',{...invoice,fields:{...invoice.fields,number:'TEST-I1',note:'synthetic invoice only'}})).status,200);
 }
 assert.equal((await post(step%2===0?owner:acc,{action:'advance',id,step})).status,303);
 assert.equal((await post(owner,{action:'advance',id,step})).status,409);
}
assert.equal((await put(owner,'quote',updated)).status,409);
const receipt=await read(owner,'receipt');
assert.deepEqual(receipt.rows,[{desc:'Synthetic shoot',qty:3,price:100.25,rate:0,free:false}]);
assert.equal(receipt.fields.project,quote.job);
assert.equal(receipt.fields.ref,'TEST-I1');
assert.equal((await put(owner,'receipt',{...receipt,fields:{...receipt.fields,note:'synthetic receipt only'}})).status,200);
assert.equal((await read(acc,'receipt')).fields.note,'synthetic receipt only');
assert.equal((await read(acc,'invoice')).fields.note,'synthetic invoice only');
assert.equal((await read(acc,'quote')).fields.note,'synthetic quotation note');
assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM document_register_drafts').get().n,3);
page=await(await get(acc)).text();
assert.match(page,/มีใบเสร็จฉบับร่าง/);
assert.match(page,/\/receipt\/\?register=/);
assert.equal(JSON.parse(sql.prepare('SELECT history FROM document_register').get().history).length,6);
assert.equal((await get({role:'employee',status:'active'},draft('receipt'))).status,403);
console.log('Document register: owner + accounting, outsiders, origin, searchable cross-device drafts, status order, and linked receipt amount passed');

sql.exec('DROP TABLE document_register_drafts');
const unavailable=await get(owner);
assert.equal(unavailable.status,503);
assert.match(await unavailable.text(),/ทะเบียนเอกสารยังไม่พร้อม/);
