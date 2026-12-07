import { publicProduction } from './public-production.mjs';
import { jwtVerify, createRemoteJWKSet } from 'jose';
import { business } from './business.mjs';

const headers = {'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','Content-Security-Policy':"default-src 'none'; img-src data:; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"};
const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function page(title, body, status=200) {
  return new Response('<!doctype html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>OHO-HILL | '+esc(title)+'</title><style>body{font:16px system-ui,sans-serif;background:#f5f6f5;color:#17211e;margin:0}main{max-width:760px;margin:auto;padding:28px 18px}article{background:white;border:1px solid #dfe5e1;border-radius:16px;padding:20px;margin:14px 0;overflow-wrap:anywhere}button,select,a.action{font:inherit;padding:12px;border-radius:10px;border:1px solid #82938a}button,a.action{background:#17372b;color:white;cursor:pointer;text-decoration:none;display:inline-block}form{display:flex;flex-wrap:wrap;gap:8px;align-items:center}a{color:#174d3a}p{line-height:1.6}.oho-brand-art{display:block;width:min(165px,48vw);height:auto;color:#17211e;margin:.65rem 0}.account-summary{display:flex;gap:10px;flex-wrap:wrap}.account-summary div{min-width:9em;background:#edf3ee;border-radius:12px;padding:10px}.account-summary strong,.account-summary span{display:block}.account-summary strong{font-size:1.5rem}.account-summary span{font-size:.85rem}</style><main><p>OHO–HILL · ONE STOP SERVICE</p><h1>'+esc(title)+'</h1>'+body+'</main></html>',{status,headers});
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
const OHO_BRAND_IMAGE='data:image/jpeg;base64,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';
function ohoBrand(slot){
  const id='oho-mark-'+slot;
  return '<svg class="oho-brand-art" role="img" aria-label="OHO Production Co., Ltd." viewBox="0 0 358 165" width="358" height="165" xmlns="http://www.w3.org/2000/svg"><mask id="'+id+'" maskUnits="userSpaceOnUse" x="0" y="0" width="358" height="165" style="mask-type:luminance"><image href="'+OHO_BRAND_IMAGE+'" width="358" height="165"/></mask><rect width="358" height="165" fill="currentColor" mask="url(#'+id+')"/></svg>';
}
function accountBody(identity,u){
  const top=''+ohoBrand('account')+'<article><p>บัญชี Google: '+esc(identity.email)+'</p><p>สถานะ: '+esc(u?.status==='active'?'อนุมัติแล้ว':u?.status==='pending'?'รออนุมัติ':u?.status==='revoked'?'ระงับสิทธิ์':'ยังไม่ลงทะเบียน')+'</p></article>';
  return top+'<p><a href="/cdn-cgi/access/logout">ออกจากระบบ</a></p>';
}
function signedInHeader(response,who,user,homepage) {
  const email=esc(who.email);
  const gear=user?.role==='owner'&&user.status==='active'?'<a class="oho-session-gear" href="/account#staff-management" aria-label="ตั้งค่าและจัดการพนักงาน" title="ตั้งค่าและจัดการพนักงาน"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 2.5h3.4l.5 2.4 1.6.9 2.3-.8 1.7 2.9-1.8 1.7v1.9l1.8 1.7-1.7 2.9-2.3-.8-1.6.9-.5 2.4h-3.4l-.5-2.4-1.6-.9-2.3.8-1.7-2.9 1.8-1.7V9.6L4.2 7.9 5.9 5l2.3.8 1.6-.9z" transform="translate(0 1.5)"/><circle cx="12" cy="12" r="3"/></svg></a>':'';
  const profile='<nav class="oho-session" aria-label="บัญชีที่เข้าสู่ระบบ"><a class="oho-session-profile" href="/account"><span>ล็อกอินแล้ว</span><strong>'+email+'</strong></a><a class="oho-session-logout" href="/cdn-cgi/access/logout">ออกจากระบบ</a>'+gear+'</nav>';
  const css='<style>.site-head .oho-session{display:flex;align-items:center;gap:.6rem;margin-inline-start:auto;min-width:0}.oho-session-profile,.oho-session-logout{color:inherit;text-decoration:none}.oho-session-profile{display:grid;min-width:0;gap:.15rem}.oho-session-profile span{font-size:.7rem;color:#b5d4bf}.oho-session-profile strong{font-size:.81rem;max-width:32ch;overflow-wrap:anywhere}.oho-session-logout{font-size:.77rem;white-space:nowrap;border:1px solid var(--line,#668077);border-radius:.65rem;padding:.35rem .55rem}.oho-session-gear{display:grid;place-items:center;flex:none;width:44px;height:44px;border:1px solid var(--line,#668077);border-radius:.75rem;color:inherit}.oho-session-gear:hover{background:#ffffff14}.oho-session a:focus-visible{outline:2px solid currentColor;outline-offset:3px}@media(max-width:580px){.site-head .bar{flex-wrap:wrap}.site-head .oho-session{width:100%;justify-content:flex-end;padding-block:.2rem}.oho-session-profile strong{font-size:.75rem}}</style>';
  const baseBranding='<style>.oho-brand-art{display:block;width:auto;height:auto;color:inherit}.site-head .brand .oho-brand-art{width:clamp(86px,14vw,126px);height:auto}.entry-hero h1 .oho-brand-art{width:clamp(168px,36vw,335px);height:auto}</style>';
  const transform=new HTMLRewriter()
    .on('header.site-head a.brand',{element(e){e.setAttribute('aria-label','OHO HILL หน้าแรก');e.setAttribute('href','/hill/');e.setInnerContent(ohoBrand('header'),{html:true});}})
    .on('a[href="/"]',{element(e){e.setAttribute('href','/hill/');}})
    .on('header.site-head .oho-production-mark',{element(e){e.remove();}})
    .on('head',{element(e){e.append(baseBranding,{html:true});}});
  // The archive is private; the icon is inserted only after authentication.
  if(user?.status==='active'&&user.role==='owner'){
    transform.on('head',{element(e){e.append('<style>.oho-archive-link{display:inline-flex;align-items:center;gap:6px;justify-content:center;min-height:44px;padding:0 10px;border:1px solid var(--line,#9ba9a3);border-radius:10px;text-decoration:none;color:inherit;font-size:13px;white-space:nowrap}.oho-archive-link svg{width:21px;height:21px;flex:none}@media(max-width:460px){.oho-archive-link span{display:none}}@media print{.oho-archive-link{display:none!important}}</style>',{html:true});}})
      .on('header.site-head .bar',{element(e){e.append('<a class="oho-archive-link" href="/documents/" aria-label="ค้นหาคลังเอกสาร" title="ค้นหาคลังเอกสาร"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><span>คลังเอกสาร</span></a>',{html:true});}});
  }
  if(!homepage)return transform.transform(response);
  return transform
    .on('.entry-hero h1',{element(e){e.setInnerContent(ohoBrand('hero'),{html:true});}})
    .on('head',{element(e){e.append(css,{html:true});}})
    .on('.site-head .bar',{element(e){e.append(profile,{html:true});}})
    .transform(response);
}
let loginCountReady;
function prepareLoginCount(db){
  if(!loginCountReady)loginCountReady=Promise.resolve().then(()=>db.prepare("CREATE TABLE IF NOT EXISTS staging_login_seen (account_hash TEXT PRIMARY KEY NOT NULL)").run()).catch(e=>{loginCountReady=undefined;throw e;});
  return loginCountReady;
}
async function noteStagingSignIn(db,subject){
  await prepareLoginCount(db);
  const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("oho-hill-staging-login:v1:"+subject));
  const hash=Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,"0")).join("");
  await db.prepare("INSERT OR IGNORE INTO staging_login_seen (account_hash) VALUES (?)").bind(hash).run();
}
async function numberOfSignIns(db){
  try{await prepareLoginCount(db);const row=await db.prepare("SELECT COUNT(*) AS total FROM staging_login_seen").first();const total=Number(row?.total);return Number.isSafeInteger(total)&&total>=0?total:null;}catch{return null;}
}
async function handle(request,env){
  const url=new URL(request.url),path=url.pathname;
  const hillHome=path==='/hill/'||path==='/hill/index.html';
  // Only exact public portfolio routes are exempt. All other paths keep existing authentication.
  const publicPage=publicProduction(request,path);
  if(publicPage)return publicPage;
  if(path==='/hill'&&['GET','HEAD'].includes(request.method))return redirect('/hill/');
  const who=await identity(request,env);
  if(!who)return page('ต้องเข้าสู่ระบบ','<p>กรุณาเข้าผ่านหน้า Google Sign-in ของ Cloudflare Access ที่กำหนดไว้สำหรับ OHO-HILL</p>',401);
  const u=await currentUser(env,who);
  if(request.method==='GET'&&(hillHome||path==='/account'||path==='/account/')){
    try{await noteStagingSignIn(env.DB,who.id);}catch{/* Statistics never prevent sign-in or registration. */}
  }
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
    if(path==='/account/approve'||path==='/account/revoke'||path==='/account/allow-accounting'){
      if(u?.role!=='owner'||u.status!=='active')return page('ไม่มีสิทธิ์','',403);
      const id=form.get('id')||'', role=form.get('role')||'';
      if(!id||id.length>256||id===u.id)return page('คำขอไม่ถูกต้อง','',400);
      if(path==='/account/allow-accounting'){
        // Only the active owner can grant document pages to a selected active employee.
        await env.DB.batch([
          env.DB.prepare("INSERT INTO member_audit(actor_id,target_id,action,role) SELECT ?,id,'approve','accounting' FROM members WHERE id=? AND role='employee' AND status='active'").bind(u.id,id),
          env.DB.prepare("UPDATE members SET role='accounting',updated_at=CURRENT_TIMESTAMP WHERE id=? AND role='employee' AND status='active'").bind(id)
        ]);
      }else if(path.endsWith('/approve')){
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
  if(path==='/employee'||path==='/employee/')return redirect(u?.status==='active'?'/hill/':'/account');
  if(hillHome&&u?.role==='employee'&&u.status==='active'){
    return page('หน้าแรกพนักงาน',accountBody(who,u)+'<article><h2>Dashboard พนักงาน</h2><p>บัญชีได้รับอนุมัติแล้ว</p><p>ระบบจองคิวยังไม่เปิดให้ใช้งาน</p></article><p><a class="action" href="/account">บัญชีของฉัน</a></p>');
  }
  if(path==='/account'||path==='/account/'){
    let body=accountBody(who,u);
    if(!u)body+='<article><h2>ลงทะเบียนพนักงาน</h2><p>ส่งคำขอให้เจ้าของอนุมัติก่อนเข้าถึงข้อมูลบริษัท</p><form method="post" action="/account/register"><button>ส่งคำขอลงทะเบียน</button></form></article>';
    else if(u.status!=='active')body+='<p>ยังไม่สามารถเปิดข้อมูลบริษัทได้ กรุณาติดต่อเจ้าของระบบ</p>';
    else if(u.role==='employee')body+='<article><h2>พื้นที่พนักงาน</h2><p>บัญชีได้รับอนุมัติแล้ว</p><p><a class="action" href="/hill/">กลับไปหน้าหลัก</a></p></article>';
    else body+='<p><a class="action" href="/hill/">เปิดแดชบอร์ดเดิม (ทดลอง)</a></p>';
    if(u?.role==='owner'&&u.status==='active'){
      const {results}=await env.DB.prepare("SELECT id,email,role,status FROM members WHERE role!='owner' ORDER BY created_at DESC LIMIT 500").all();
      const counts=await env.DB.prepare("SELECT COUNT(*) AS total, SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) AS pending, SUM(CASE WHEN status='active' THEN 1 ELSE 0 END) AS active FROM members WHERE role!='owner'").first();
      const signedIn=await numberOfSignIns(env.DB);
      body+='<h2 id="staff-management">จัดการพนักงาน</h2><form method="get" action="/account#staff-management" style="margin:0 0 12px"><button type="submit">อัปเดตรายชื่อ</button></form><div class="account-summary"><div><strong>'+esc(signedIn===null?'–':signedIn.toLocaleString('th-TH'))+'</strong><span>บัญชี Google ที่เข้าสู่ระบบ</span></div><div><strong>'+Number(counts?.total||0)+'</strong><span>บัญชีพนักงานทั้งหมด</span></div><div><strong>'+Number(counts?.pending||0)+'</strong><span>รออนุมัติ</span></div><div><strong>'+Number(counts?.active||0)+'</strong><span>อนุมัติแล้ว</span></div></div><p>ยอดเข้าสู่ระบบนับบัญชีละหนึ่งครั้งตั้งแต่เปิดตัวนับ ไม่ใช่คนที่ออนไลน์ ยอดพนักงานนับจากคำขอลงทะเบียน · แสดงรายชื่อไม่เกิน 500 บัญชีล่าสุด</p>';
      for(const m of results){
        body+='<article><strong>'+esc(m.email)+'</strong><p>'+esc(m.role)+' · '+esc(m.status)+'</p>';
        if(m.status==='pending')body+='<form method="post" action="/account/approve"><input type="hidden" name="id" value="'+esc(m.id)+'"><select name="role" aria-label="สิทธิ์"><option value="employee">พนักงาน</option><option value="accounting">บัญชี</option></select><button>อนุมัติ</button></form>';
        if(m.status==='active'&&m.role==='employee')body+='<form method="post" action="/account/allow-accounting"><input type="hidden" name="id" value="'+esc(m.id)+'"><button>ให้สิทธิ์ทำเอกสาร</button></form>';
        if(m.status!=='revoked')body+='<form method="post" action="/account/revoke"><input type="hidden" name="id" value="'+esc(m.id)+'"><button>ระงับสิทธิ์</button></form>';
        body+='</article>';
      }
    }
    return page('บัญชีของฉัน',body);
  }
  if(!u||u.status!=='active'||!['owner','accounting'].includes(u.role))return redirect('/account');
  // Existing UI is still local-only; the authenticated API is available separately.
  // Fetch the canonical root asset internally: /index.html redirects to / under auto-trailing-slash.
  // This runs only after identity and role checks; the public Worker root remains unchanged.
  const assetRequest=hillHome?new Request(new URL('/',url.origin),request):request;
  const response=await env.ASSETS.fetch(assetRequest);
  const safe=new Headers(response.headers);safe.set('Cache-Control','private, no-store');
  const output=new Response(response.body,{status:response.status,statusText:response.statusText,headers:safe});
  if(request.method==='GET'&&response.ok&&/^text\/html\b/i.test(safe.get('Content-Type')||'')){
    return signedInHeader(output,who,u,hillHome);
  }
  return output;
}
export default {async fetch(request,env){try{return await handle(request,env);}catch{return page('ระบบยังไม่พร้อม','<p>กรุณาติดต่อผู้ดูแลระบบเพื่อตรวจสอบการตั้งค่า</p>',503);}}};
