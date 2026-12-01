// Private OHO HILL D1 draft register. No official numbering, PDF issuance, or send actions.
const path = '/document-register';
const statuses = ['ใบเสนอราคาฉบับร่าง','ส่งใบเสนอราคาแล้ว · รอลูกค้าตอบ','ลูกค้าตกลง · รอทำใบแจ้งหนี้','มีใบแจ้งหนี้ฉบับร่าง','แจ้งยอดแล้ว · รอรับเงิน','รับเงินแล้ว · รอทำใบเสร็จ','มีใบเสร็จฉบับร่าง'];
const actions = ['บันทึกว่าส่งใบเสนอราคาแล้ว','ยืนยันว่าลูกค้าตกลง','สร้างร่างใบแจ้งหนี้จากใบเสนอราคา','บันทึกว่าแจ้งยอดแล้ว','ยืนยันว่าได้รับเงินแล้ว','สร้างร่างใบเสร็จจากใบแจ้งหนี้'];
const labels = {0:['quote','ใบเสนอราคา'],2:['invoice','ใบแจ้งหนี้'],5:['receipt','ใบเสร็จ']};
const esc = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = n => (n/100).toLocaleString('th-TH',{minimumFractionDigits:2,maximumFractionDigits:2});
export const eligible = u => u?.status==='active' && ['owner','accounting'].includes(u.role);
const redirect = where => new Response(null,{status:303,headers:{Location:where,'Cache-Control':'no-store'}});
const hidden = (name,value) => '<input type="hidden" name="'+name+'" value="'+esc(value)+'">';
function html(body,status=200){
  return new Response('<!doctype html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ทะเบียนเอกสาร | OHO HILL</title><style>body{font:16px system-ui,sans-serif;background:#f4f5f1;color:#202823;margin:0}main{max-width:760px;margin:auto;padding:20px}article{background:#fff;border:1px solid #d9ded8;border-radius:16px;padding:16px;margin:14px 0}label{display:block;margin:8px 0}input,button,textarea,select{padding:7px;font:inherit;box-sizing:border-box;max-width:100%}textarea{width:100%}button{background:#28463b;color:white;border:0;border-radius:8px}a{color:#154836}span{display:inline-block;background:#e1f0e7;padding:4px 8px;border-radius:9px}summary{cursor:pointer}li{overflow-wrap:anywhere}</style><main><nav><a href="/">หน้าหลัก</a> · <a href="/account">บัญชีของฉัน</a> · <a href="'+path+'">ทะเบียนเอกสาร</a></nav><h1>ทะเบียนเอกสาร OHO HILL</h1><p>เอกสารร่างและสถานะงาน เก็บในระบบกลาง ไม่ออกเอกสารจริงหรือส่งอีเมลอัตโนมัติ</p>'+body+'</main></html>',{status,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"}});
}
function parseDraft(f){
  const value=k=>String(f.get(k)||'').trim();
  const job=value('job'), customer=value('customer'), reference=value('ref');
  const descriptions=f.getAll('description'), qtys=f.getAll('qty'), amounts=f.getAll('price');
  if(!job||job.length>160||!customer||customer.length>160||reference.length>80||descriptions.length!==qtys.length||qtys.length!==amounts.length||descriptions.length>15) return null;
  const lines=[];
  for(let i=0;i<descriptions.length;i++){
    const desc=descriptions[i].trim(),qty=qtys[i].trim(),price=amounts[i].trim();
    if(!desc&&!qty&&!price)continue;
    if(!desc||desc.length>160||!/^\d{1,4}$/.test(qty)||Number(qty)<1||!/^\d{1,7}(?:\.\d{1,2})?$/.test(price))return null;
    const [baht,dec='']=price.split('.');
    lines.push({description:desc,qty:Number(qty),unitSatang:Number(baht)*100+Number(dec.padEnd(2,'0'))});
  }
  const satang=lines.reduce((sum,l)=>sum+l.qty*l.unitSatang,0);
  return satang>0?{job,customer,reference,lines,satang}:null;
}
function editForm(row){
  const draft=row?JSON.parse(row.draft):{};
  const count=Math.min(15,Math.max(6,(draft.lines?.length||0)+3));
  const fields=Array.from({length:count},(_,i)=>{
    const line=draft.lines?.[i];
    return '<p><input aria-label="รายการ '+(i+1)+'" name="description" maxlength="160" placeholder="รายการ" value="'+esc(line?.description)+'"> <input aria-label="จำนวน" name="qty" size="5" inputmode="numeric" placeholder="จำนวน" value="'+esc(line?.qty)+'"> <input aria-label="ราคาต่อหน่วย" name="price" size="9" inputmode="decimal" placeholder="ราคา/บาท" value="'+esc(line?(line.unitSatang/100).toFixed(2):'')+'"></p>';
  }).join('');
  return '<form method="post" action="'+path+'">'+hidden('action',row?'edit':'create')+
    (row?hidden('id',row.id)+hidden('version',row.updated)+hidden('draftVersion',row.draft):'')+
    '<label>ชื่องาน <input required maxlength="160" name="job" value="'+esc(row?.job)+'"></label><label>ลูกค้า <input required maxlength="160" name="customer" value="'+esc(row?.customer)+'"></label><label>เลขอ้างอิง (ถ้ามี) <input maxlength="80" name="ref" value="'+esc(row?.reference)+'"></label><fieldset><legend>รายการ · จำนวนเต็ม · ราคาต่อหน่วยไม่รวมภาษี</legend>'+fields+'</fieldset><p><button>บันทึกร่างใบเสนอราคา</button></p></form>';
}
function jobView(row){
  const draft=JSON.parse(row.draft);
  const history=JSON.parse(row.history);
  const docs=Object.entries(labels).filter(([step])=>Number(step)<row.step||step==='0').map(([, [kind,name]])=>'<li>'+name+' · ฉบับร่าง · '+money(row.satang)+' บาท · <a href="/'+kind+'/?register='+esc(row.id)+'">เปิดในฟอร์ม</a></li>').join('');
  const timeline=['สร้างร่างใบเสนอราคา',...history.map(s=>String(s.time)+' · '+statuses[s.step])].map(s=>'<li>'+esc(s)+'</li>').join('');
  return '<article><h2>'+esc(row.job)+'</h2><p>'+esc(row.customer)+(row.reference?' · '+esc(row.reference):'')+'</p><p><span>'+statuses[row.step]+'</span> · '+money(row.satang)+' บาท</p><h3>เอกสารในงานนี้</h3><ul>'+docs+'</ul><details><summary>ดูข้อมูลร่างและรายการ</summary><ul>'+draft.lines.map(l=>'<li>'+esc(l.description)+' × '+l.qty+' · '+money(l.unitSatang)+' บาท/หน่วย</li>').join('')+'</ul></details><details><summary>ประวัติสถานะ (เวลาไทย)</summary><ol>'+timeline+'</ol></details>'+
  (row.step===0?'<details><summary>แก้ไขร่างใบเสนอราคา</summary>'+editForm(row)+'</details>':'')+
  (row.step<6?'<form method="post" action="'+path+'">'+hidden('action','advance')+hidden('id',row.id)+hidden('step',row.step)+'<p><button>'+actions[row.step]+'</button></p></form>':'')+'</article>';
}
export async function register(request,env,user){
  if(!eligible(user)) return html('<p>เฉพาะเจ้าของและบัญชีที่ได้รับอนุมัติ</p>',403);
  const url=new URL(request.url);
  // One OHO workspace per Worker deployment; use the configured owner's active DB identity.
  const owner=await env.DB.prepare("SELECT id FROM members WHERE email=? AND role='owner' AND status='active' LIMIT 1").bind(String(env.OWNER_EMAIL||'').trim().toLowerCase()).first();
  if(!owner) return html('<p>ยังไม่ได้ตั้งค่าบัญชีเจ้าของ</p>',503);
  const db=env.DB;
  if(url.pathname==='/api/document-register/draft'){
    if(request.method!=='GET')return new Response(null,{status:405});
    const id=url.searchParams.get('id')||'',kind=url.searchParams.get('kind');
    const entry=Object.entries(labels).find(([,l])=>l[0]===kind);
    if(!entry||!/^[a-f0-9-]{36}$/.test(id))return new Response(null,{status:400});
    const row=await db.prepare('SELECT * FROM document_register WHERE owner_id=? AND id=?').bind(owner.id,id).first();
    if(!row||Number(entry[0])>0&&row.step<=Number(entry[0]))return new Response(null,{status:404});
    const draft=JSON.parse(row.draft);
    return Response.json({fields:{client:draft.customer,project:draft.job,ref:draft.reference},rows:draft.lines.map(l=>({desc:l.description,qty:l.qty,price:l.unitSatang/100}))},{headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
  }
  if(request.method==='GET'){
    const q=(url.searchParams.get('q')||'').trim().slice(0,100), state=url.searchParams.get('state');
    const selected=state!==null&&/^[0-6]$/.test(state)?Number(state):-1;
    const {results}=await db.prepare("SELECT * FROM document_register WHERE owner_id=? AND (?=-1 OR step=?) AND (instr(lower(job),lower(?))>0 OR instr(lower(customer),lower(?))>0 OR instr(lower(reference),lower(?))>0 OR instr(id,?)>0) ORDER BY updated DESC,id DESC LIMIT 100").bind(owner.id,selected,selected,q,q,q,q).all();
    return html('<form action="'+path+'"><label>ค้นหาชื่องาน ลูกค้า หรือเลขอ้างอิง <input name="q" value="'+esc(q)+'" maxlength="100"></label><label>สถานะ <select name="state"><option value="">ทุกสถานะ</option>'+statuses.map((s,i)=>'<option value="'+i+'"'+(i===selected?' selected':'')+'>'+s+'</option>').join('')+'</select></label><button>ค้นหา</button></form><article><details><summary>สร้างงานและร่างใบเสนอราคา</summary>'+editForm()+'</details></article><p>แสดงไม่เกิน 100 งานล่าสุดตามการค้นหา</p>'+ (results.map(jobView).join('')||'<p>ไม่พบงาน</p>'));
  }
  if(request.method!=='POST')return html('<p>ไม่รองรับคำขอนี้</p>',405);
  if(request.headers.get('Origin')!==url.origin)return html('<p>คำขอไม่ถูกต้อง</p>',403);
  if(!/^application\/x-www-form-urlencoded(?:;|$)/i.test(request.headers.get('Content-Type')||''))return html('<p>รูปแบบข้อมูลไม่ถูกต้อง</p>',415);
  const reader=request.body?.getReader(), decoder=new TextDecoder();
  let raw='', bytes=0;
  if(reader){
    for(;;){const {done,value}=await reader.read(); if(done)break; bytes+=value.byteLength;
      if(bytes>65536){await reader.cancel();return html('<p>คำขอใหญ่เกินไป</p>',413);}
      raw+=decoder.decode(value,{stream:true});
    }
    raw+=decoder.decode();
  }
  const form=new URLSearchParams(raw), id=form.get('id')||'', action=form.get('action');
  const fail=()=>html('<p>กรอกชื่องาน ลูกค้า และรายการพร้อมจำนวนและราคาที่ถูกต้อง</p>',400);
  if(action==='create'||action==='edit'){
    const draft=parseDraft(form);
    if(!draft)return fail();
    if(action==='create'){
      await db.prepare('INSERT INTO document_register(id,owner_id,job,customer,reference,draft,satang) VALUES (?,?,?,?,?,?,?)').bind(crypto.randomUUID(),owner.id,draft.job,draft.customer,draft.reference,JSON.stringify(draft),draft.satang).run();
      return redirect(path);
    }
    const result=await db.prepare('UPDATE document_register SET job=?,customer=?,reference=?,draft=?,satang=?,updated=CURRENT_TIMESTAMP WHERE id=? AND owner_id=? AND step=0 AND updated=? AND draft=?').bind(draft.job,draft.customer,draft.reference,JSON.stringify(draft),draft.satang,id,owner.id,form.get('version'),form.get('draftVersion')).run();
    return result.meta.changes===1?redirect(path):html('<p>รายการเปลี่ยนไปแล้ว กลับไปเปิดรายการล่าสุด</p>',409);
  }
  const step=form.get('step');
  if(action!=='advance'||!/^[0-5]$/.test(step||'')||!id||id.length>40)return html('<p>คำขอไม่ถูกต้อง</p>',400);
  const stamp=new Intl.DateTimeFormat('th-TH',{timeZone:'Asia/Bangkok',dateStyle:'short',timeStyle:'short'}).format(new Date());
  const result=await db.prepare("UPDATE document_register SET step=step+1, history=json_insert(history,'$[#]',json(?)),updated=CURRENT_TIMESTAMP WHERE id=? AND owner_id=? AND step=?").bind(JSON.stringify({step:Number(step)+1,time:stamp,actor:user.id}),id,owner.id,Number(step)).run();
  return result.meta.changes===1?redirect(path):html('<p>รายการเปลี่ยนไปแล้ว กลับไปเปิดรายการล่าสุด</p>',409);
}
