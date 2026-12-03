import {registrationWorkbook} from './xlsx.mjs';
const endpoint='/tat/api/registration';
const json=(body,status=200)=>Response.json(body,{status,headers:{'cache-control':'no-store','x-content-type-options':'nosniff'}});
const image=s=>typeof s==='string'&& !s.includes('/hyundai-demo-')&&/^\/tat\/vouchers\/[A-Za-z0-9_-]+\.(?:png|jpe?g|webp|svg)$/i.test(s);
const max={firstName:80,lastName:80,phone:20,email:254,organization:160,address:360};
function validate(raw){
 const values={};
 for(const [k,size] of Object.entries(max)){
  if(typeof raw?.[k]!=='string'||raw[k].length>size)return null;
  values[k]=raw[k].trim();
 }
 return values.firstName&&values.lastName&&/^0\d{9}$/.test(values.phone)&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)?values:null;
}
async function boundedJson(req){
 const reader=req.body.getReader(), decoder=new TextDecoder();let size=0,data='';
 for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;
 if(size>8192){await reader.cancel();return null;}data+=decoder.decode(value,{stream:true});}
 return JSON.parse(data+decoder.decode());
}

const staffURL='/tat/staff/';
const exportURL='/tat/staff/registrations.xlsx';
const safeHeaders={'cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer','x-frame-options':'DENY','x-robots-tag':'noindex, nofollow'};
async function staffAuth(req,env){
 const secret=env.TAT_EXPORT_PASSWORD;
 if(typeof secret!=='string'||secret.length<24)return new Response('ยังไม่เปิดใช้งาน',{status:503,headers:safeHeaders});
 const value=req.headers.get('authorization')||'';
 const encoder=new TextEncoder();
 let supplied='';
 try{if(value.startsWith('Basic ')&&value.length<=2048)supplied=atob(value.slice(6));}catch{}
 const [expected,actual]=await Promise.all([secret?'staff:'+secret:'',supplied].map(s=>crypto.subtle.digest('SHA-256',encoder.encode(s))));
 const a=new Uint8Array(expected), b=new Uint8Array(actual);let mismatch=0;
 for(let i=0;i<a.length;i++)mismatch|=a[i]^b[i];
 if(mismatch)return new Response('สำหรับทีมงานเท่านั้น',{status:401,headers:{...safeHeaders,'www-authenticate':'Basic realm="Lampang Lit Up Staff", charset="UTF-8"'}});
 return null;
}

const driveURL='/tat/staff/send-to-drive';
function driveText(text,status){return new Response(text,{status,headers:{...safeHeaders,'content-type':'text/plain; charset=utf-8'}});}
function base64(bytes){let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s);}
async function pushDrive(book,env){
 const raw=env.TAT_DRIVE_WEBHOOK,key=env.TAT_DRIVE_EXPORT_KEY;
 if(typeof raw!=='string'||!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(raw)||typeof key!=='string'||key.length<32)return driveText('ยังไม่ได้เชื่อม Google Drive',503);
 if(book.length>4000000)return driveText('ไฟล์ใหญ่เกิน กรุณาใช้ปุ่มดาวน์โหลด Excel',413);
 const stamp=String(Date.now()),id=crypto.randomUUID(),xlsx=base64(book),enc=new TextEncoder();
 const signer=await crypto.subtle.importKey('raw',enc.encode(key),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const sig=base64(new Uint8Array(await crypto.subtle.sign('HMAC',signer,enc.encode(stamp+'.'+id+'.'+xlsx))));
 let r=await fetch(raw,{method:'POST',redirect:'manual',headers:{'content-type':'application/json'},body:JSON.stringify({stamp,id,xlsx,sig})});
 if([301,302,303].includes(r.status)){
  const u=new URL(r.headers.get('location')||'',raw);
  if(u.protocol!=='https:'||u.hostname!=='script.googleusercontent.com'||u.port||u.username||u.password)return driveText('ตรวจผลจาก Drive ไม่ได้ กรุณาเช็กโฟลเดอร์ก่อนส่งซ้ำ',502);
  r=await fetch(u,{redirect:'error'});
 }
 const receipt=r.ok?await r.json():null;
 if(!receipt?.ok||typeof receipt.fileId!=='string'||!/^[\w-]{8,120}$/.test(receipt.fileId))return driveText('ยังไม่ยืนยันว่าไฟล์เข้า Drive กรุณาเช็กโฟลเดอร์ก่อนส่งซ้ำ',502);
 return Response.redirect('https://drive.google.com/open?id='+encodeURIComponent(receipt.fileId),303);
}

async function staff(req,env,url){
 if(url.protocol!=='https:')return new Response(null,{status:403,headers:safeHeaders});
 const sending=url.pathname===driveURL;
 if(req.method!==(sending?'POST':'GET'))return new Response(null,{status:405,headers:safeHeaders});
 if(sending&&req.headers.get('origin')!==url.origin)return driveText('คำขอไม่ตรงกับหน้าเจ้าหน้าที่',403);
 const block=await staffAuth(req,env);if(block)return block;
 if(url.pathname===staffURL)return new Response('<!doctype html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>รายงานสำหรับทีมงาน | Lampang Lit Up</title><h1>รายงาน Lampang Lit Up</h1><p>ดาวน์โหลดรายชื่อแล้วจัดเก็บในพื้นที่สำหรับทีมงานเท่านั้น</p><a href="/tat/staff/registrations.xlsx">ดาวน์โหลด Excel (.xlsx)</a><form method="post" action="/tat/staff/send-to-drive"><button type="submit">ส่ง Excel เข้า Google Drive</button></form></html>',{headers:{...safeHeaders,'content-type':'text/html; charset=utf-8','content-security-policy':"default-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"}});
 if(!env.TAT_DB)return new Response('ยังไม่ได้เชื่อมฐานข้อมูล',{status:503,headers:safeHeaders});
 try{
  const result=await env.TAT_DB.prepare('SELECT first_name,last_name,phone,email,organization,address,created_at FROM tat_registrations ORDER BY created_at ASC, request_id ASC LIMIT 10001').all();
  if(!result.success||!Array.isArray(result.results))throw Error('unavailable');
  if(result.results.length>10000)return new Response('รายงานเกิน 10,000 แถว กรุณาติดต่อผู้ดูแล',{status:422,headers:safeHeaders});
  const workbook=registrationWorkbook(result.results);
  if(sending)return await pushDrive(workbook,env);
  return new Response(workbook,{headers:{...safeHeaders,'content-type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','content-disposition':'attachment; filename="Lampang-Lit-Up-registrations.xlsx"'}});
 }catch{return new Response('ดาวน์โหลดไม่ได้ กรุณาลองใหม่',{status:503,headers:safeHeaders});}
}

export default {async fetch(req,env){
 const url=new URL(req.url);
 if(url.pathname===staffURL||url.pathname===exportURL||url.pathname===driveURL)return staff(req,env,url);
 if(url.pathname==='/'&&req.method==='GET')return Response.redirect(new URL('/tat/',url),302);
 if(url.pathname!==endpoint)return env.ASSETS.fetch(req);
 if(req.method!=='POST')return json({error:'method_not_allowed'},405);
 let vouchers;
 try{vouchers=JSON.parse(env.TAT_VOUCHERS||'null');}catch{}
 if(env.TAT_REGISTRATION_ENABLED!=='true'||!env.TAT_DB||!Array.isArray(vouchers)||!vouchers.length||vouchers.length>6)return json({error:'registration_closed'},503);
 if(!vouchers.every(v=>v&&(v.kind==='image'&&image(v.image)||v.kind==='qr'&&image(v.qrImage))))return json({error:'registration_closed'},503);
 if(req.headers.get('origin')!==url.origin)return json({error:'invalid_origin'},403);
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')||''))return json({error:'unsupported_media'},415);
 const key=req.headers.get('idempotency-key');
 if(!key||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(key))return json({error:'invalid_request'},400);
 let d;
 try{d=validate(await boundedJson(req));}catch{}
 if(!d)return json({error:'invalid_fields'},400);
 try{
  const r=await env.TAT_DB.prepare('INSERT INTO tat_registrations (request_id, first_name, last_name, phone, email, organization, address, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(request_id) DO NOTHING').bind(key,d.firstName,d.lastName,d.phone,d.email,d.organization,d.address,new Date().toISOString()).run();
  if(!r.success)return json({error:'database_unavailable'},503);
 }catch{return json({error:'database_unavailable'},503);}
 return json({vouchers:vouchers.map(v=>v.kind==='qr'?{kind:'qr',qrImage:v.qrImage}:{kind:'image',image:v.image})});
}};
