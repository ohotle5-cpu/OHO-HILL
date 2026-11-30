// Staging owner-only business records API. No employee or accounting access until reviewed.
const kinds=new Set(['job','ledger','customer','production','document']);
const validId=s=>typeof s==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(s);
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
export async function business(request,env,user){
 if(user?.role!=='owner'||user.status!=='active')return json({error:'forbidden'},403);
 const url=new URL(request.url), path=url.pathname;
 if(request.method!=='GET'&&request.headers.get('Origin')!==url.origin)return json({error:'origin'},403);
 // Use stable owner ID, not any caller-provided workspace selector.
 const workspace='owner:'+user.id;
 await env.DB.batch([
 env.DB.prepare('INSERT OR IGNORE INTO workspaces(id,name) VALUES (?,?)').bind(workspace,'OHO-HILL'),
 env.DB.prepare("INSERT OR IGNORE INTO workspace_members(workspace_id,member_id,role) VALUES (?,?,'owner')").bind(workspace,user.id)]);
 const member=await env.DB.prepare("SELECT role FROM workspace_members WHERE workspace_id=? AND member_id=?").bind(workspace,user.id).first();
 if(member?.role!=='owner')return json({error:'forbidden'},403);
 const match=path.match(/^\/api\/business\/(job|ledger|customer|production|document)(?:\/([A-Za-z0-9_-]{1,100}))?$/);
 if(!match)return json({error:'not found'},404);
 const [,kind,id]=match;
 if(!kinds.has(kind))return json({error:'invalid kind'},400);
 if(request.method==='GET'){
  if(id){const record=await env.DB.prepare('SELECT id,payload,version,updated_at FROM business_records WHERE workspace_id=? AND kind=? AND id=?').bind(workspace,kind,id).first();return record?json({...record,payload:JSON.parse(record.payload)}):json({error:'not found'},404);}
  const after=url.searchParams.get('after')||'';
  if(after&&!validId(after))return json({error:'invalid cursor'},400);
  const {results}=await env.DB.prepare('SELECT id,payload,version,updated_at FROM business_records WHERE workspace_id=? AND kind=? AND id>? ORDER BY id LIMIT 51').bind(workspace,kind,after).all();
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
 const payload=JSON.stringify(body.payload);
 const stmt=body.version===0?env.DB.prepare('INSERT OR IGNORE INTO business_records(workspace_id,kind,id,payload,created_by,updated_by) VALUES(?,?,?,?,?,?)').bind(workspace,kind,id,payload,user.id,user.id):env.DB.prepare('UPDATE business_records SET payload=?,version=version+1,updated_by=?,updated_at=CURRENT_TIMESTAMP WHERE workspace_id=? AND kind=? AND id=? AND version=?').bind(payload,user.id,workspace,kind,id,body.version);
 const res=await env.DB.batch([stmt,env.DB.prepare("INSERT INTO business_audit(workspace_id,member_id,kind,record_id,action) SELECT ?,?,?,?,? WHERE changes()=1").bind(workspace,user.id,kind,id,body.version===0?'create':'update')]);
 if(res[0].meta.changes!==1)return json({error:'version conflict'},409);
 return json({id,version:body.version+1},body.version===0?201:200);
}
