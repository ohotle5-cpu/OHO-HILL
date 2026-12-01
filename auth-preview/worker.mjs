import { jwtVerify, createRemoteJWKSet } from 'jose';
import { business } from './business.mjs';

const headers = {'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"};
const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function page(title, body, status=200) {
  return new Response('<!doctype html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>OHO-HILL | '+esc(title)+'</title><style>body{font:16px system-ui,sans-serif;background:#f5f6f5;color:#17211e;margin:0}main{max-width:760px;margin:auto;padding:28px 18px}article{background:white;border:1px solid #dfe5e1;border-radius:16px;padding:20px;margin:14px 0;overflow-wrap:anywhere}button,select,a.action{font:inherit;padding:12px;border-radius:10px;border:1px solid #82938a}button,a.action{background:#17372b;color:white;cursor:pointer;text-decoration:none;display:inline-block}form{display:flex;flex-wrap:wrap;gap:8px;align-items:center}a{color:#174d3a}p{line-height:1.6}</style><main><p>OHO–HILL · ONE STOP SERVICE</p><h1>'+esc(title)+'</h1>'+body+'</main></html>',{status,headers});
}
const redirect = path => new Response(null,{status:303,headers:{Location:path,'Cache-Control':'no-store'}});
let cachedIssuer, jwks;
async function identity(request, env) {
  if (!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(env.TEAM_DOMAIN||'') || !env.POLICY_AUD || !env.OWNER_EMAIL || !env.DB) throw Error('configuration');
  const token=request.headers.get('Cf-Access-Jwt-Assertion');
  if(!token) return null;
  if(cachedIssuer!==env.TEAM_DOMAIN){cachedIssuer=env.TEAM_DOMAIN;jwks=createRemoteJWKSet(new URL(cachedIssuer+'/cdn-cgi/access/certs'));}
  try{
    const {payload}=await jwtVerify(token,jwks,{issuer:env.TEAM_DOMAIN,audience:env.POLICY_AUD,algorithms:['RS256'],requiredClaims:['sub','exp','iat','email'],clockTolerance:5});
    if(typeof payload.sub!=='string'||!payload.sub||payload.sub.length>256||typeof payload.email!=='string'||!payload.email.includes('@')||payload.email.length>254) return null;
    return {id:payload.sub,email:payload.email.toLowerCase()};
  }catch{return null;}
}
const getUser=(db,id)=>db.prepare('SELECT id,email,role,status FROM members WHERE id=?').bind(id).first();
async function currentUser(env, identity){
  let u=await getUser(env.DB,identity.id);
  // Bootstrap one owner only from explicitly configured verified Access identity.
  if(!u && identity.email===env.OWNER_EMAIL.trim().toLowerCase()){
    await env.DB.prepare("INSERT OR IGNORE INTO members(id,email,role,status) SELECT ?,?,'owner','active' WHERE NOT EXISTS(SELECT 1 FROM members WHERE role='owner')").bind(identity.id,identity.email).run();
    u=await getUser(env.DB,identity.id);
  }
  return u;
}
function sameOrigin(request,url){return request.headers.get('Origin')===url.origin;}
function accountBody(identity,u){
  const top='<article><p>บัญชี Google: '+esc(identity.email)+'</p><p>สถานะ: '+esc(u?.status==='active'?'อนุมัติแล้ว':u?.status==='pending'?'รออนุมัติ':u?.status==='revoked'?'ระงับสิทธิ์':'ยังไม่ลงทะเบียน')+'</p></article>';
  return top+'<p><a href="/cdn-cgi/access/logout">ออกจากระบบ</a></p>';
}
function signedInHeader(response,who,user) {
  const email=esc(who.email);
  const gear=user?.role==='owner'&&user.status==='active'?'<a class="oho-session-gear" href="/account#staff-management" aria-label="ตั้งค่าและจัดการพนักงาน" title="ตั้งค่าและจัดการพนักงาน"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 2.5h3.4l.5 2.4 1.6.9 2.3-.8 1.7 2.9-1.8 1.7v1.9l1.8 1.7-1.7 2.9-2.3-.8-1.6.9-.5 2.4h-3.4l-.5-2.4-1.6-.9-2.3.8-1.7-2.9 1.8-1.7V9.6L4.2 7.9 5.9 5l2.3.8 1.6-.9z" transform="translate(0 1.5)"/><circle cx="12" cy="12" r="3"/></svg></a>':'';
  const profile='<nav class="oho-session" aria-label="บัญชีที่เข้าสู่ระบบ"><a class="oho-session-profile" href="/account"><span>ล็อกอินแล้ว</span><strong>'+email+'</strong></a><a class="oho-session-logout" href="/cdn-cgi/access/logout">ออกจากระบบ</a>'+gear+'</nav>';
  const css='<style>.site-head .oho-session{display:flex;align-items:center;gap:.6rem;margin-inline-start:auto;min-width:0}.oho-session-profile,.oho-session-logout{color:inherit;text-decoration:none}.oho-session-profile{display:grid;min-width:0;gap:.15rem}.oho-session-profile span{font-size:.7rem;color:#b5d4bf}.oho-session-profile strong{font-size:.81rem;max-width:32ch;overflow-wrap:anywhere}.oho-session-logout{font-size:.77rem;white-space:nowrap;border:1px solid var(--line,#668077);border-radius:.65rem;padding:.35rem .55rem}.oho-session-gear{display:grid;place-items:center;flex:none;width:44px;height:44px;border:1px solid var(--line,#668077);border-radius:.75rem;color:inherit}.oho-session-gear:hover{background:#ffffff14}.oho-session a:focus-visible{outline:2px solid currentColor;outline-offset:3px}@media(max-width:580px){.site-head .bar{flex-wrap:wrap}.site-head .oho-session{width:100%;justify-content:flex-end;padding-block:.2rem}.oho-session-profile strong{font-size:.75rem}}</style>';
  return new HTMLRewriter()
    .on('head',{element(e){e.append(css,{html:true});}})
    .on('.site-head .bar',{element(e){e.append(profile,{html:true});}})
    .transform(response);
}
async function handle(request,env){
  const url=new URL(request.url),path=url.pathname;
  const who=await identity(request,env);
  if(!who)return page('ต้องเข้าสู่ระบบ','<p>กรุณาเข้าผ่านหน้า Google Sign-in ของ Cloudflare Access ที่กำหนดไว้สำหรับ OHO-HILL</p>',401);
  const u=await currentUser(env,who);
  if(path==='/api/health'){
    if(request.method!=='GET')return new Response(null,{status:405,headers:{Allow:'GET','Cache-Control':'no-store'}});
    if(u?.role!=='owner'||u.status!=='active')return page('ไม่มีสิทธิ์','',403);
    const expected=['business_audit','business_records','document_counters','member_audit','members','workspace_members','workspaces'];
    const {results}=await env.DB.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name IN (?,?,?,?,?,?,?)").bind(...expected).all();
    const complete=expected.every(name=>results.some(r=>r.name===name));
    return new Response(JSON.stringify({database:complete?'ready':'incomplete',tables:results.length,expected:expected.length}),{status:complete?200:503,headers:{'Content-Type':'application/json','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
  }
  if(path.startsWith('/api/business/'))return business(request,env,u);
  if(request.method==='POST'){
    if(!sameOrigin(request,url))return page('คำขอไม่ถูกต้อง','',403);
    if(!/^application\/x-www-form-urlencoded(?:;|$)/i.test(request.headers.get('Content-Type')||''))return page('คำขอไม่ถูกต้อง','',415);
    const len=Number(request.headers.get('Content-Length')||0);
    if(len>4096)return page('คำขอใหญ่เกินไป','',413);
    const raw=await request.text(); if(raw.length>4096)return page('คำขอใหญ่เกินไป','',413);
    const form=new URLSearchParams(raw);
    if(path==='/account/register'){
      if(!u)await env.DB.prepare("INSERT OR IGNORE INTO members(id,email,role,status) VALUES(?,?,'employee','pending')").bind(who.id,who.email).run();
      return redirect('/account');
    }
    if(path==='/account/approve'||path==='/account/revoke'){
      if(u?.role!=='owner'||u.status!=='active')return page('ไม่มีสิทธิ์','',403);
      const id=form.get('id')||'', role=form.get('role')||'';
      if(!id||id.length>256||id===u.id)return page('คำขอไม่ถูกต้อง','',400);
      if(path.endsWith('/approve')){
        if(!['employee','accounting'].includes(role))return page('สิทธิ์ไม่ถูกต้อง','',400);
        await env.DB.batch([
          env.DB.prepare("INSERT INTO member_audit(actor_id,target_id,action,role) SELECT ?,id,'approve',? FROM members WHERE id=? AND role!='owner' AND status='pending'").bind(u.id,role,id),
          env.DB.prepare("UPDATE members SET role=?,status='active',updated_at=CURRENT_TIMESTAMP WHERE id=? AND role!='owner' AND status='pending'").bind(role,id)
        ]);
      }else{
        await env.DB.batch([
          env.DB.prepare("INSERT INTO member_audit(actor_id,target_id,action,role) SELECT ?,id,'revoke',role FROM members WHERE id=? AND role!='owner' AND status IN ('active','pending')").bind(u.id,id),
          env.DB.prepare("UPDATE members SET status='revoked',updated_at=CURRENT_TIMESTAMP WHERE id=? AND role!='owner' AND status IN ('active','pending')").bind(id)
        ]);
      }
      return redirect('/account');
    }
    return page('ไม่พบรายการ','',404);
  }
  if(!['GET','HEAD'].includes(request.method))return page('ไม่รองรับคำขอ','',405);
  if(path==='/account'||path==='/account/'){
    let body=accountBody(who,u);
    if(!u)body+='<article><h2>ลงทะเบียนพนักงาน</h2><p>ส่งคำขอให้เจ้าของอนุมัติก่อนเข้าถึงข้อมูลบริษัท</p><form method="post" action="/account/register"><button>ส่งคำขอลงทะเบียน</button></form></article>';
    else if(u.status!=='active')body+='<p>ยังไม่สามารถเปิดข้อมูลบริษัทได้ กรุณาติดต่อเจ้าของระบบ</p>';
    else if(u.role==='employee')body+='<article><h2>พื้นที่พนักงาน</h2><p>บัญชีพร้อมใช้งานเมื่อเปิดระบบจองคิวในเฟสถัดไป ยังไม่สามารถดูบัญชีบริษัทได้</p></article>';
    else body+='<p><a class="action" href="/">เปิดแดชบอร์ดเดิม (ทดลอง)</a></p>';
    if(u?.role==='owner'&&u.status==='active'){
      const {results}=await env.DB.prepare("SELECT id,email,role,status FROM members WHERE role!='owner' ORDER BY created_at DESC LIMIT 500").all();
      body+='<h2 id="staff-management">จัดการพนักงาน</h2><p>แสดงไม่เกิน 500 บัญชีล่าสุด</p>';
      for(const m of results){
        body+='<article><strong>'+esc(m.email)+'</strong><p>'+esc(m.role)+' · '+esc(m.status)+'</p>';
        if(m.status==='pending')body+='<form method="post" action="/account/approve"><input type="hidden" name="id" value="'+esc(m.id)+'"><select name="role" aria-label="สิทธิ์"><option value="employee">พนักงาน</option><option value="accounting">บัญชี</option></select><button>อนุมัติ</button></form>';
        if(m.status!=='revoked')body+='<form method="post" action="/account/revoke"><input type="hidden" name="id" value="'+esc(m.id)+'"><button>ระงับสิทธิ์</button></form>';
        body+='</article>';
      }
    }
    return page('บัญชีของฉัน',body);
  }
  if(!u||u.status!=='active'||!['owner','accounting'].includes(u.role))return redirect('/account');
  // Existing UI is still local-only; the authenticated API is available separately.
  const response=await env.ASSETS.fetch(request);
  const safe=new Headers(response.headers);safe.set('Cache-Control','private, no-store');
  const output=new Response(response.body,{status:response.status,statusText:response.statusText,headers:safe});
  if(request.method==='GET'&&response.ok&&(path==='/'||path==='/index.html')&&/^text\/html\b/i.test(safe.get('Content-Type')||'')){
    return signedInHeader(output,who,u);
  }
  return output;
}
export default {async fetch(request,env){try{return await handle(request,env);}catch{return page('ระบบยังไม่พร้อม','<p>กรุณาติดต่อผู้ดูแลระบบเพื่อตรวจสอบการตั้งค่า</p>',503);}}};
