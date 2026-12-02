import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {test} from 'node:test';
const raw=await readFile(new URL('./worker.mjs',import.meta.url),'utf8');
// Exercise the Worker control flow with a simulated identity verifier and asset binding.
// The simulation uses Cloudflare's documented default canonical asset behavior.
const source=raw.replace(/^import .*;\n/gm,'').replace('export default','globalThis.worker=');
const R=new URL('https://oho.test/');
const context=vm.createContext({URL,Request,Response,Headers,createRemoteJWKSet:()=>({}),jwtVerify:async()=>({payload:{sub:'test-owner',email:'test@example.test'}}),publicProduction:(_r,p)=>p==='/'?new Response('public portfolio'):null,HTMLRewriter:class{on(){return this}transform(r){return r}}});
vm.runInContext(source,context);
function makeEnv(touched){return {TEAM_DOMAIN:'https://test.cloudflareaccess.com',POLICY_AUD:'synthetic',OWNER_EMAIL:'test@example.test',DB:{prepare:()=>({bind:()=>({first:async()=>({id:'test-owner',role:'owner',status:'active'})})})},ASSETS:{fetch:async r=>{const p=new URL(r.url).pathname;touched.push(p);if(p==='/index.html')return new Response(null,{status:307,headers:{Location:'/'}});if(p==='/')return new Response(r.method==='HEAD'?null:'private OHO HILL home',{headers:{'Content-Type':'text/html'}});return new Response('not found',{status:404});}}};}
const request=(p,method='GET',signed=true)=>new Request(new URL(p,R),{method,headers:signed?{'Cf-Access-Jwt-Assertion':'synthetic'}:{}});
test('signed-in private home uses the canonical asset without changing the address',async()=>{for(const p of ['/hill/','/hill/index.html']){const calls=[];const r=await context.worker.fetch(request(p),makeEnv(calls));assert.deepEqual(calls,['/']);assert.equal(r.status,200);assert.equal(r.headers.get('location'),null);assert.equal(r.headers.get('cache-control'),'private, no-store');assert.equal(await r.text(),'private OHO HILL home');}});
test('signed-out request is not served the private asset; portfolio stays public',async()=>{const calls=[];const env=makeEnv(calls);assert.equal((await context.worker.fetch(request('/hill/','GET',false),env)).status,401);assert.equal(await (await context.worker.fetch(request('/','GET',false),env)).text(),'public portfolio');assert.deepEqual(calls,[]);});
