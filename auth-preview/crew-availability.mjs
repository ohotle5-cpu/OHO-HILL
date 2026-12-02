export const CREW_PUBLIC='/oho-production/crew/';
export const CREW_ADMIN='/crew-admin/';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const policy="default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'";
const headers={'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','Referrer-Policy':'same-origin','X-Content-Type-Options':'nosniff','Content-Security-Policy':policy,'X-Robots-Tag':'noindex, nofollow'};
const tokenValid=s=>/^[a-f0-9]{64}$/.test(s);
const hex=bytes=>Array.from(bytes,x=>x.toString(16).padStart(2,'0')).join('');
const hash=async s=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))));
const today=t=>new Date(t+7*3600000).toISOString().slice(0,10);
const isDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const csrf=(req,url)=>req.headers.get('Origin')===url.origin;
const safeText=(s,n)=>s.length>0&&s.length<=n&&!/[\u0000-\u001f\u007f]/.test(s);
const redirect=loc=>new Response(null,{status:303,headers:{...headers,Location:loc}});
const statusLabels={pending:'รอตรวจ',approved:'ยืนยันแล้ว',declined:'ไม่รับ'};
function view(title,body,status=200){return new Response('<!doctype html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+' | OHO Crew</title><style>body{max-width:720px;margin:auto;padding:24px 16px;background:#231923;color:#fff5ef;font:16px/1.6 system-ui}label{display:block;margin:12px 0}input,select,textarea,button{font:inherit;box-sizing:border-box;max-width:100%;padding:8px;border-radius:8px}article{margin:14px 0;padding:13px;border:1px solid #8c687f;border-radius:12px}a{color:#ffd0bd}li{margin:10px 0;overflow-wrap:anywhere}code{overflow-wrap:anywhere}</style><main><h1>'+esc(title)+'</h1>'+body+'</main></html>',{status,headers});}
async function form(req){
 if(!/^application\/x-www-form-urlencoded(?:;|$)/i.test(req.headers.get('Content-Type')||''))return null;
 const reader=req.body?.getReader();if(!reader)return null;const parts=[];let length=0;
 while(true){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>4096){await reader.cancel();return null;}parts.push(value);}
 const bytes=new Uint8Array(length);let offset=0;for(const part of parts){bytes.set(part,offset);offset+=part.byteLength;}
 return new URLSearchParams(new TextDecoder().decode(bytes));
}
const get=(f,k)=>(f.get(k)||'').trim();
const sig=(key, value='')=>'<input type="hidden" name="'+esc(key)+'" value="'+esc(value)+'">';
function calendar(name,day){const end=new Date(Date.parse(day)+86400000).toISOString().slice(0,10);return 'https://calendar.google.com/calendar/render?'+new URLSearchParams({action:'TEMPLATE',text:name,dates:day.replaceAll('-','')+'/'+end.replaceAll('-','')});}
export async function crewPublic(req,env,url,now=Date.now()){
 const token=url.searchParams.get('invite')||'';
 if(!tokenValid(token))return view('ลิงก์งานไม่ถูกต้อง','<p>ขอลิงก์ล่าสุดจากผู้ประสานงาน OHO ค่ะ</p>',404);
 if(!['GET','POST'].includes(req.method))return view('ไม่รองรับคำขอ','',405);
 if(req.method==='POST'&&!csrf(req,url))return view('ส่งคำขอไม่สำเร็จ','',403);
 const db=env.DB, id=await hash(token);
 const job=await db.prepare('SELECT id,name,days FROM crew_jobs WHERE id=? AND closed=0 AND expires_at>?').bind(id,now).first();
 if(!job)return view('ลิงก์งานหมดอายุหรือปิดแล้ว','<p>ติดต่อผู้ประสานงาน OHO ค่ะ</p>',404);
 const days=JSON.parse(job.days).filter(d=>d>=today(now));
 if(!days.length)return view('ขณะนี้ไม่มีวันให้ลงคิว','',404);
 const action=CREW_PUBLIC+'?invite='+token;
 if(req.method==='GET')return view(job.name,'<p>เลือกวันหนึ่งวันที่สะดวก การส่งข้อมูลไม่ใช่การยืนยันรับงานค่ะ</p><form method="post" action="'+esc(action)+'"><label>ชื่อที่ใช้ติดต่อ <input name="name" required maxlength="80" autocomplete="name"></label><label>อีเมลสำหรับติดต่อ <input name="email" type="email" required maxlength="160" autocomplete="email"></label><label>วันที่สะดวก <select name="day">'+days.map(d=>'<option>'+esc(d)+'</option>').join('')+'</select></label><p>ข้อมูลนี้ส่งให้ผู้ประสานงาน OHO เท่านั้น</p><button>ส่งวันว่าง</button></form>');
 const f=await form(req);if(!f)return view('ส่งคำขอไม่สำเร็จ','',400);
 const name=get(f,'name'),email=get(f,'email').toLowerCase(),day=get(f,'day');
 if(!safeText(name,80)||!safeText(email,160)||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||email.split('@').length!==2||!days.includes(day))return view('กรอกข้อมูลไม่ครบหรือวันที่ไม่อยู่ในงาน','<a href="'+esc(action)+'">กลับไปกรอกใหม่</a>',400);
 const saved=await db.prepare("INSERT OR IGNORE INTO crew_responses(id,job_id,email,display_name,available_on,created_at) SELECT ?,id,?,?,?,? FROM crew_jobs WHERE id=? AND closed=0 AND expires_at>? AND EXISTS(SELECT 1 FROM json_each(days) WHERE value=?) AND (SELECT count(*) FROM crew_responses WHERE job_id=crew_jobs.id)<100").bind(crypto.randomUUID(),email,name,day,now,id,now,day).run();
 if(!saved.meta.changes)return view('ไม่ได้เพิ่มคำตอบใหม่','<p>ลิงก์อาจปิดรับแล้ว หรือมีคำตอบจากอีเมลนี้อยู่แล้ว หากต้องการแก้ไขให้ติดต่อผู้ประสานงาน OHO ค่ะ</p>',409);
 return view('ส่งวันว่างแล้ว','<p>รอผู้ประสานงานยืนยันก่อนถือว่าได้รับงานค่ะ</p>',201);
}
export async function crewAdmin(req,env,url,user,now=Date.now()){
 if(user?.role!=='owner'||user.status!=='active')return view('ไม่มีสิทธิ์','',403);
 const db=env.DB;
 if(req.method==='POST'){
  if(!csrf(req,url))return view('ส่งคำขอไม่สำเร็จ','',403);
  const f=await form(req);if(!f)return view('ส่งคำขอไม่สำเร็จ','',400);
  const action=get(f,'action');
  if(action==='create'){
   const name=get(f,'name'),days=[...new Set(get(f,'days').split(/[\s,]+/).filter(Boolean))].sort();
   const maxDay=new Date(now+7*3600000+180*86400000).toISOString().slice(0,10);
   if(!safeText(name,100)||!days.length||days.length>14||days.some(d=>!isDate(d)||d<today(now)||d>maxDay))return view('ตรวจชื่องานและวันที่อีกครั้ง','<a href="'+CREW_ADMIN+'">กลับไปสร้างงาน</a>',400);
   const token=hex(crypto.getRandomValues(new Uint8Array(32))),id=await hash(token),lastDayEnd=Date.parse(days.at(-1)+'T00:00:00+07:00')+86400000,expires=Math.min(now+14*86400000,lastDayEnd);
   await db.prepare('INSERT INTO crew_jobs(id,owner_id,name,days,expires_at,created_at) VALUES(?,?,?,?,?,?)').bind(id,user.id,name,JSON.stringify(days),expires,now).run();
   const link=url.origin+CREW_PUBLIC+'?invite='+token;
   return view('สร้างลิงก์ส่งให้ทีมงานแล้ว','<p>คัดลอกลิงก์นี้ไว้ ระบบจะไม่แสดงลิงก์เดิมซ้ำ:</p><code>'+esc(link)+'</code><p><a href="'+CREW_ADMIN+'">ดูคำตอบทีมงาน</a></p>',201);
  }
  if(action==='close'){
   const job=get(f,'job');if(!tokenValid(job))return view('ไม่พบงาน','',404);
   const r=await db.prepare('UPDATE crew_jobs SET closed=1 WHERE id=? AND owner_id=? AND closed=0').bind(job,user.id).run();
   return r.meta.changes?redirect(CREW_ADMIN):view('งานปิดแล้วหรือไม่พบงาน','',409);
  }
  if(action==='approved'||action==='declined'){
   const id=get(f,'id');if(!/^[a-f0-9-]{36}$/.test(id))return view('ไม่พบคำตอบ','',404);
   const r=await db.prepare("UPDATE crew_responses SET status=?,reviewed_at=? WHERE id=? AND status='pending' AND EXISTS(SELECT 1 FROM crew_jobs WHERE id=job_id AND owner_id=?)").bind(action,now,id,user.id).run();
   return r.meta.changes?redirect(CREW_ADMIN):view('คำตอบนี้ไม่มีหรือถูกตรวจแล้ว','',409);
  }
  return view('ไม่พบการดำเนินการ','',400);
 }
 if(req.method!=='GET')return view('ไม่รองรับคำขอ','',405);
 const {results:jobs}=await db.prepare('SELECT id,name,days,closed,expires_at FROM crew_jobs WHERE owner_id=? ORDER BY created_at DESC LIMIT 50').bind(user.id).all();
 const job=get(url.searchParams,'job');let details='';
 if(tokenValid(job)){
  const row=jobs.find(x=>x.id===job);
  if(row){
   const {results:replies}=await db.prepare('SELECT r.id,r.email,r.display_name,r.available_on,r.status FROM crew_responses r JOIN crew_jobs j ON j.id=r.job_id WHERE j.id=? AND j.owner_id=? ORDER BY r.created_at DESC LIMIT 100').bind(job,user.id).all();
   details='<article><h2>'+esc(row.name)+'</h2><p>'+esc(JSON.parse(row.days).join(', '))+'</p>'+(!row.closed?'<form method="post">'+sig('action','close')+sig('job',job)+'<button>ปิดรับคำตอบ</button></form>':'')+'<ul>'+replies.map(r=>'<li>'+esc(r.display_name)+' · '+esc(r.email)+' · '+esc(r.available_on)+' · '+esc(statusLabels[r.status])+(r.status==='pending'?'<form method="post">'+sig('id',r.id)+'<button name="action" value="approved">อนุมัติ</button> <button name="action" value="declined">ไม่รับ</button></form>':r.status==='approved'?' <a target="_blank" rel="noopener noreferrer" href="'+esc(calendar(row.name,r.available_on))+'">เพิ่มใน Google Calendar</a>':'')+'</li>').join('')+'</ul></article>';
  }
 }
 return view('จัดการคิวทีมงาน','<p><a href="/hill/">กลับ OHO HILL</a></p><form method="post">'+sig('action','create')+'<label>ชื่องาน <input name="name" required maxlength="100"></label><label>วันที่ให้เลือก (YYYY-MM-DD, คั่นด้วยช่องว่างหรือขึ้นบรรทัดใหม่) <textarea name="days" required maxlength="160"></textarea></label><button>สร้างลิงก์</button></form><h2>งานล่าสุด</h2><ul>'+jobs.map(j=>'<li><a href="'+CREW_ADMIN+'?job='+esc(j.id)+'">'+esc(j.name)+'</a> '+(j.closed||j.expires_at<=now?'ปิดรับ':'เปิดรับ')+'</li>').join('')+'</ul>'+details);
}
