// Shared drafts are limited to one explicitly configured, owner-approved accounting account.
const salesKinds=new Set(['quote','invoice','billing','receipt']);
const ownerConfirmedStates=new Set(['accepted','paid']);
const sharedTracking=new Set(['draft','sent','accepted','awaiting_invoice','invoiced','awaiting_payment','paid','declined','cancelled']);
const salesFilter="json_extract(payload,'$.kind') IN ('quote','invoice','billing','receipt')";
const normalizeEmail=value=>typeof value==='string'?value.trim().toLowerCase():'';
export function canShareSalesDocuments(env,user,verifiedEmail){
 const email=normalizeEmail(env.SHARED_SALES_ACCOUNTING_EMAIL);
 return !!email&&email!==normalizeEmail(env.OWNER_EMAIL)&&user?.status==='active'&&user.role==='accounting'&&normalizeEmail(user.email)===email&&normalizeEmail(verifiedEmail)===email;
}
const kinds=new Set(['job','ledger','customer','production','document']);
const validId=s=>typeof s==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(s);
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
export async function business(request,env,user,verifiedEmail){
 const ownerAccess=user?.role==='owner'&&user.status==='active';
 const shared=canShareSalesDocuments(env,user,verifiedEmail);
 if(!ownerAccess&&!shared)return json({error:'forbidden'},403);
 const url=new URL(request.url), path=url.pathname;
 if(shared&&!/^\/api\/business\/document(?:\/[A-Za-z0-9_-]{1,100})?$/.test(path))return json({error:'forbidden'},403);
 if(request.method!=='GET'&&request.headers.get('Origin')!==url.origin)return json({error:'origin'},403);
 // AI is owner-only through the existing role and origin checks. No database writes.
 if(path==='/api/business/quote-ai'){
   if(request.method!=='POST')return json({error:'method'},405);
   if(!/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type')||''))return json({error:'content type'},415);
   if(!env.AI)return json({error:'ai unavailable'},503);
   const reader=request.body?.getReader();if(!reader)return json({error:'empty'},400);
   const decoder=new TextDecoder();let raw='',size=0;while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>12000){await reader.cancel();return json({error:'too large'},413);}raw+=decoder.decode(value,{stream:true});}raw+=decoder.decode();
   let prompt;try{prompt=JSON.parse(raw).prompt;}catch{return json({error:'invalid JSON'},400);}
   if(typeof prompt!=='string'||!prompt.trim()||prompt.length>2000)return json({error:'invalid prompt'},400);
   try{
     const result=await env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast',{messages:[{role:'system',content:'You draft Thai production quotation line items. Output only JSON object with project (string), items (array of objects desc string and qty number), note (string). Do not invent prices, rates, taxes, client identities or confirmed facts. List suggested items and explicitly flag assumptions in note. Include quantities only as specified or use 1 and flag for review. Maximum 20 lines. Never include payment information.'},{role:'user',content:prompt}],temperature:0.2,max_tokens:1800});
     const output=result.response;const obj=typeof output==='string'?JSON.parse(output.trim().replace(/^\x60{3}(?:json)?\s*/i,'').replace(/\s*\x60{3}$/,'')):output;
     if(!obj||!Array.isArray(obj.items))return json({error:'invalid AI response'},502);
     const clean=(x,n)=>typeof x==='string'?x.trim().slice(0,n):'';
     const items=obj.items.slice(0,20).map(x=>({desc:clean(x?.desc,180),qty:Number(x?.qty)})).filter(x=>x.desc&&Number.isFinite(x.qty)&&x.qty>0&&x.qty<=10000);
     if(!items.length)return json({error:'invalid AI response'},502);
     return json({project:clean(obj.project,180),items,note:clean(obj.note,500)});
   }catch{return json({error:'AI failed'},502);}
 }
 // Use stable owner ID, not any caller-provided workspace selector.
 const owner=ownerAccess?user:await env.DB.prepare("SELECT id FROM members WHERE role='owner' AND status='active' AND lower(email)=?").bind(normalizeEmail(env.OWNER_EMAIL)).first();
 if(!owner?.id)return json({error:'forbidden'},403);
 const workspace='owner:'+owner.id;
 const readable=shared?' AND '+salesFilter:'';
 await env.DB.batch([
 env.DB.prepare('INSERT OR IGNORE INTO workspaces(id,name) VALUES (?,?)').bind(workspace,'OHO-HILL'),
 env.DB.prepare("INSERT OR IGNORE INTO workspace_members(workspace_id,member_id,role) VALUES (?,?,'owner')").bind(workspace,owner.id)]);
 const member=await env.DB.prepare("SELECT role FROM workspace_members WHERE workspace_id=? AND member_id=?").bind(workspace,owner.id).first();
 if(member?.role!=='owner')return json({error:'forbidden'},403);
 const match=path.match(/^\/api\/business\/(job|ledger|customer|production|document)(?:\/([A-Za-z0-9_-]{1,100}))?$/);
 if(!match)return json({error:'not found'},404);
 const [,kind,id]=match;
 if(!kinds.has(kind))return json({error:'invalid kind'},400);
 if(request.method==='GET'){
  if(id){const record=await env.DB.prepare('SELECT id,payload,version,updated_at FROM business_records WHERE workspace_id=? AND kind=? AND id=?'+readable).bind(workspace,kind,id).first();return record?json({...record,payload:JSON.parse(record.payload)}):json({error:'not found'},404);}
  // Archive searches across all document types, never outside the current owner's workspace.
  if(kind==='document'&&url.searchParams.get('archive')==='1'){
   const types=['quote','invoice','billing','receipt','tax','withholding'];
   const type=url.searchParams.get('type')||'',q=(url.searchParams.get('q')||'').trim(),state=url.searchParams.get('state')||'';
   const offset=Number(url.searchParams.get('offset')||0);
   if((type&&!types.includes(type))||q.length>200||state.length>50||!Number.isSafeInteger(offset)||offset<0||offset>100000)return json({error:'invalid filter'},400);
   const where=["workspace_id=?","kind='document'","json_extract(payload,'$.kind') IN ('quote','invoice','billing','receipt','tax','withholding')"],args=[workspace];
   if(shared)where.push(salesFilter);
   if(type){where.push("json_extract(payload,'$.kind')=?");args.push(type);}
   if(q){where.push("instr(lower(coalesce(json_extract(payload,'$.fields.number'),'')||' '||coalesce(json_extract(payload,'$.fields.client'),'')||' '||coalesce(json_extract(payload,'$.fields.project'),'')||' '||coalesce(json_extract(payload,'$.fields.reference'),'')||' '||coalesce(json_extract(payload,'$.fields.payee'),'')||' '||coalesce(json_extract(payload,'$.fields.serial'),'')||' '||coalesce(json_extract(payload,'$.fields.ref'),'')),lower(?))>0");args.push(q);}
   if(state){
    if(state==='remitted')where.push("json_extract(payload,'$.fields.remittance')='remitted'");
    else if(state==='awaiting_remittance')where.push("json_extract(payload,'$.kind')='withholding' AND json_extract(payload,'$.fields.remittance')='pending'");
    else if(state==='awaiting_disbursement')where.push("json_extract(payload,'$.kind')='withholding' AND json_extract(payload,'$.fields.payment')='pending'");
    else if(state==='paid')where.push("(json_extract(payload,'$.tracking')='paid' OR json_extract(payload,'$.fields.payment')='paid')");
    else {where.push("coalesce(json_extract(payload,'$.tracking'),json_extract(payload,'$.status'))=?");args.push(state);}
   }
   const {results}=await env.DB.prepare("SELECT id,payload,version,updated_at FROM business_records WHERE "+where.join(' AND ')+" ORDER BY updated_at DESC,id DESC LIMIT 51 OFFSET ?").bind(...args,offset).all();
   const rows=results.slice(0,50).map(r=>{const p=JSON.parse(r.payload),f=p.fields||{};return {id:r.id,kind:p.kind,number:f.number||f.serial||f.reference||'',name:f.client||f.payee||'',project:f.project||'',ref:f.ref||f.reference||'',date:f.date||f.paymentDate||'',tracking:p.tracking||p.status,payment:f.payment||'',remittance:f.remittance||'',total:p.kind==='withholding'?p.amounts?.net:p.total,updated_at:r.updated_at};});
   return json({records:rows,next:results.length>50?offset+50:null});
  }
  const after=url.searchParams.get('after')||'';
  if(after&&!validId(after))return json({error:'invalid cursor'},400);
  const {results}=await env.DB.prepare('SELECT id,payload,version,updated_at FROM business_records WHERE workspace_id=? AND kind=? AND id>?'+readable+' ORDER BY id LIMIT 51').bind(workspace,kind,after).all();
  const rows=results.slice(0,50);return json({records:rows.map(r=>({...r,payload:JSON.parse(r.payload)})),next:results.length>50?rows.at(-1).id:null});
 }
 if(request.method!=='PUT'||!id)return json({error:'method'},405);
 if(!/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type')||''))return json({error:'content type'},415);
 const len=Number(request.headers.get('Content-Length')||0);if(len>65536)return json({error:'too large'},413);
 const reader=request.body?.getReader();if(!reader)return json({error:'empty body'},400);
 let size=0;const chunks=[];while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>65536){await reader.cancel();return json({error:'too large'},413)}chunks.push(value)}
 const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length}
 let body;try{body=JSON.parse(new TextDecoder().decode(bytes))}catch{return json({error:'invalid JSON'},400)}
 if(!body||!Number.isSafeInteger(body.version)||body.version<0||!body.payload||typeof body.payload!=='object'||Array.isArray(body.payload))return json({error:'invalid record'},400);
 // Document payloads are drafts, not issued tax documents; numbering is not enabled.
 if(kind==='document'&&body.payload.status!=='draft')return json({error:'draft only'},400);
 if(shared&&(!salesKinds.has(body.payload.kind)||!id.startsWith(body.payload.kind+'-')))return json({error:'forbidden'},403);
 if(shared&&(!sharedTracking.has(body.payload.tracking)||(body.version===0&&ownerConfirmedStates.has(body.payload.tracking))))return json({error:'owner confirmation required'},403);
 // Withholding records are review drafts; do not treat them as tax filings or issued certificates.
 if(kind==='document'&&(id.startsWith('wht-')||body.payload.kind==='withholding')){
  const p=body.payload,f=p.fields,a=p.amounts;
  const str=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
  const optional=(v,max)=>typeof v==='string'&&v.length<=max;
  const isDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
  const today=new Date(Date.now()+7*3600000).toISOString().slice(0,10);
  if(p.kind!=='withholding'||!f||!a||!str(f.reference,100)||!str(f.payer,200)||!str(f.payee,200)||!str(f.project,200)||!str(f.description,200)||!str(f.payerAddress,500)||!str(f.payeeAddress,500)||!['บุคคลธรรมดา','นิติบุคคล'].includes(f.payeeType)||!/^\d{13}$/.test(f.payerTax)||!/^\d{13}$/.test(f.payeeTax)||!isDate(f.paymentDate)||!['มาตรา 40(1)','มาตรา 40(2)','มาตรา 40(3)','ตามคำสั่งที่ออกตามมาตรา 3 เตรส','อื่น ๆ'].includes(f.income)||!['ภ.ง.ด.1ก','ภ.ง.ด.1ก พิเศษ','ภ.ง.ด.2','ภ.ง.ด.3','ภ.ง.ด.2ก','ภ.ง.ด.3ก','ภ.ง.ด.53'].includes(f.filing)||!optional(f.filingIndex,40)||!optional(f.serial,80)||!optional(f.volume,40)||!(f.issueDate===''||isDate(f.issueDate))||f.confirmed!=='on')return json({error:'invalid withholding draft'},400);
  if(typeof f.gross!=='string'||typeof f.rate!=='string'||!/^\d+(\.\d{1,2})?$/.test(f.gross)||!/^\d+(\.\d{1,2})?$/.test(f.rate)||Number(f.gross)<=0||Number(f.gross)>100000000||Number(f.rate)<0||Number(f.rate)>100)return json({error:'invalid withholding amounts'},400);
  const gross=Math.round(Number(f.gross)*100),bp=Math.round(Number(f.rate)*100),tax=Math.round(gross*bp/10000);
  if(a.gross!==gross||a.tax!==tax||a.net!==gross-tax)return json({error:'amount mismatch'},400);
  if(!['pending','paid'].includes(f.payment)||!['pending','remitted'].includes(f.remittance)||!optional(f.remitRef,200)||!(f.remitDate===''||isDate(f.remitDate))||(f.payment==='paid'&&f.paymentDate>today)||(f.remittance==='remitted'&&(f.payment!=='paid'||!str(f.remitRef,200)||!isDate(f.remitDate)||f.remitDate<f.paymentDate||f.remitDate>today)))return json({error:'invalid payment status'},400);
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(f.reference.normalize('NFKC').trim().toLowerCase()));
  const expected='wht-'+Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
  if(id!==expected)return json({error:'invalid reference'},400);
 }
 const isQuote=kind==='document'&&body.payload.kind==='quote';
 let quoteKey='';
 if(isQuote){
  const p=body.payload,n=p.fields?.number;
  if(typeof n!=='string'||n.length>150||(!n.trim()&&p.tracking!=='draft'))return json({error:'invalid quotation number'},400);
  if(n.trim()){
   const d=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(n.normalize('NFKC').trim().toLowerCase()));
   quoteKey='quote-'+Array.from(new Uint8Array(d),v=>v.toString(16).padStart(2,'0')).join('');
  }
  if(id!==quoteKey&&!/^quote-draft-[a-f0-9-]{36}$/.test(id))return json({error:'invalid quotation ID'},400);
  body.payload.quoteNumberKey=quoteKey;
 }
 const payload=JSON.stringify(body.payload);
 // Check uniqueness within the same SQL write, including legacy number-derived records.
 const numberCondition=quoteKey?"NOT EXISTS (SELECT 1 FROM business_records AS other WHERE other.workspace_id=? AND other.kind='document' AND other.id<>? AND (other.id=? OR json_extract(other.payload,'$.quoteNumberKey')=?))":"1=1";
 const authorization=shared?" AND EXISTS (SELECT 1 FROM members WHERE id=? AND lower(email)=? AND role='accounting' AND status='active')":"";
 const condition=numberCondition+authorization;
 const guards=[...(quoteKey?[workspace,id,quoteKey,quoteKey]:[]),...(shared?[user.id,normalizeEmail(verifiedEmail)]:[])];
 // Existing owner confirmations survive shared edits, and only the owner can enter or clear them.
 const protectTracking=shared?" AND (coalesce(json_extract(payload,'$.tracking'),'draft')=? OR (coalesce(json_extract(payload,'$.tracking'),'draft') NOT IN ('accepted','paid') AND ? NOT IN ('accepted','paid')))":"";
 const stmt=body.version===0?env.DB.prepare('INSERT OR IGNORE INTO business_records(workspace_id,kind,id,payload,created_by,updated_by) SELECT ?,?,?,?,?,? WHERE '+condition).bind(workspace,kind,id,payload,user.id,user.id,...guards):env.DB.prepare('UPDATE business_records SET payload=?,version=version+1,updated_by=?,updated_at=CURRENT_TIMESTAMP WHERE workspace_id=? AND kind=? AND id=? AND version=? AND '+condition+(shared?" AND json_extract(payload,'$.kind')=?":"")+protectTracking).bind(payload,user.id,workspace,kind,id,body.version,...guards,...(shared?[body.payload.kind,body.payload.tracking,body.payload.tracking]:[]));
 const res=await env.DB.batch([stmt,env.DB.prepare("INSERT INTO business_audit(workspace_id,member_id,kind,record_id,action) SELECT ?,?,?,?,? WHERE changes()=1").bind(workspace,user.id,kind,id,body.version===0?'create':'update')]);
 if(res[0].meta.changes!==1)return json({error:'version conflict'},409);
 return json({id,version:body.version+1},body.version===0?201:200);
}
