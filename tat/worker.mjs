const endpoint='/tat/api/registration';
const json=(body,status=200)=>Response.json(body,{status,headers:{'cache-control':'no-store','x-content-type-options':'nosniff'}});
const image=s=>typeof s==='string'&&/^\/tat\/vouchers\/[A-Za-z0-9_-]+\.(?:png|jpe?g|webp|svg)$/i.test(s);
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
export default {async fetch(req,env){
 const url=new URL(req.url);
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
