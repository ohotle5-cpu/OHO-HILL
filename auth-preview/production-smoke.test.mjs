import {test} from 'node:test';
import assert from 'node:assert/strict';
import {publicProduction} from './production-assets.mjs';
import {dock} from './oho-dock.mjs';
const call=(path,method='GET')=>publicProduction(new Request('https://test.invalid'+path,{method}),path);
const owner={role:'owner',status:'active'},accounting={role:'accounting',status:'active'},employee={role:'employee',status:'active'};
const checks=[
 ['Portfolio renders original logo and relative login',async()=>{const r=call('/production/');assert.equal(r.status,200);const h=await r.text();assert.match(h,/OHO Production Co\., Ltd\./);assert.match(h,/href="\/"[^>]*>เข้า OHO HILL/);assert.match(h,/class="dock"/);}],
 ['Crew page contains no live roster',async()=>{const r=call('/production/crew/');assert.equal(r.status,200);const h=await r.text();assert.match(h,/ยังไม่เปิดรับลงคิว/);assert.doesNotMatch(h,/<form|<input/);}],
 ['Canonical redirect',()=>{const r=call('/production');assert.equal(r.status,308);assert.equal(r.headers.get('location'),'/production/');}],
 ['Only GET and HEAD are served',async()=>{assert.equal(await call('/production/','HEAD').text(),'');for(const v of ['POST','PUT','PATCH','DELETE','OPTIONS'])assert.equal(call('/production/',v).status,405);}],
 ['Private routes are not served by production',()=>{for(const p of ['/','/account','/services/','/schedule/','/api/business/jobs','/api/health'])assert.equal(call(p),null);}],
 ['Unlisted paths are not served',()=>{for(const p of ['/production/account','/production//portfolio.js','/production/not-found','/production/PORTFOLIO.JS'])assert.equal(call(p),null);}],
 ['Public script metadata and policy',()=>{const r=call('/production/portfolio.js');assert.match(r.headers.get('content-type'),/text\/javascript/);assert.equal(r.headers.get('x-content-type-options'),'nosniff');assert.match(r.headers.get('content-security-policy'),/frame-ancestors 'none'/);}],
 ['Preview data contains no customer records',async()=>assert.equal(await call('/production/portfolio-data.json').json(),null)],
 ['Private dock respects roles',()=>{for(const u of [owner,accounting])assert.equal(dock(u,'/').match(/<a href=/g).length,4);assert.equal(dock(employee,'/').match(/<a href=/g).length,2);assert.doesNotMatch(dock(employee,'/'),/href="\/services\//);for(const u of [null,{role:'owner',status:'pending'},{role:'accounting',status:'revoked'}])assert.equal(dock(u,'/account'),'');}],
 ['Dock current page and printing',()=>{for(const [path,label] of [['/','หน้าหลัก'],['/schedule/','คิวงาน'],['/account','บัญชีของฉัน'],['/services/','งานเอกสาร']]){const h=dock(owner,path);assert.match(h,new RegExp('aria-current="page"[^]*?'+label));assert.equal(h.match(/aria-current="page"/g).length,1);assert.match(h,/@media print/);}}]
];
for(let i=1;i<=10;i++)for(const [name,fn] of checks)test('round '+i+' · '+name,fn);
