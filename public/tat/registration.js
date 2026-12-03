(() => {
'use strict';
const root=document.querySelector('main[data-mode]');
const pick=id=>document.getElementById(id);
const DEMO=root.dataset.mode!=='live';
const fields=['firstName','lastName','phone','email','organization','address'];
const limits=[80,80,20,254,160,360];
const thaiDigits='๐๑๒๓๔๕๖๗๘๙';
const demoVouchers=['01','02','03','04','05','06'].map((code,index)=>({kind:'image',code,image:'/tat/vouchers/hyundai-demo-'+(index+1)+'.svg'}));
function normalizePhone(value){
 return value.replace(/[๐-๙]/g,ch=>String(thaiDigits.indexOf(ch))).replace(/[\s()-]/g,'').replace(/^(?:\+66|0066)(?=\d{9}$)/,'0');
}
function check(raw){
 const data={};
 for(let i=0;i<fields.length;i++){
  const k=fields[i]; data[k]=String(raw[k]??'').trim();
  if(data[k].length>limits[i])return {error:'กรอกข้อมูลให้สั้นลงแล้วลองอีกครั้งค่ะ',field:k};
 }
 if(!data.firstName||!data.lastName)return {error:'กรุณากรอกชื่อและนามสกุล',field:!data.firstName?'firstName':'lastName'};
 data.phone=normalizePhone(data.phone);
 if(!/^0\d{9}$/.test(data.phone))return {error:'กรุณากรอกเบอร์มือถือไทย 10 หลัก หรือใช้ +66',field:'phone'};
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email))return {error:'กรุณาตรวจสอบอีเมล',field:'email'};
 return {data};
}
function show(name){
 for(const k of ['welcome','register','complete'])pick(k).hidden=k!==name;
 pick(name+'-title').focus();
}
function tell(message,field){
 const notice=pick('form-error'); notice.textContent=message;notice.hidden=!message;
 if(field)pick('registration').elements.namedItem(field)?.focus();
}
function voucherGraphic(card,code){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
 const p=document.createElementNS(svg.namespaceURI,'path');
 p.setAttribute('d','M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zm11 1v2m0 2v2m0 2v1');p.setAttribute('fill','none');p.setAttribute('stroke','currentColor');p.setAttribute('stroke-width','1.5');svg.append(p);
 const title=document.createElement('strong');title.textContent='Gift Voucher '+code;
 const label=document.createElement('em');label.textContent='ตัวอย่าง · ใช้แลกไม่ได้';
 card.append(svg,title,label);
}
function imagePath(path){
 if(typeof path!=='string'||!/^\/tat\/vouchers\/[A-Za-z0-9_-]+\.(?:svg|png|jpeg|jpg|webp)$/i.test(path))return null;
 return path;
}
function render(vouchers){
 const group=pick('vouchers');group.replaceChildren();
 for(const v of vouchers){
  const card=document.createElement('div');card.className='voucher';
  const src=imagePath(v.kind==='qr'?v.qrImage:v.image);
  if(src){const img=document.createElement('img');img.src=src;img.alt=DEMO?'Gift Voucher ตัวอย่าง '+v.code+' ใช้แลกไม่ได้':v.kind==='qr'?'QR สำหรับใช้วอยเชอร์':'รูป Gift Voucher';card.append(img);}
  else if(DEMO)voucherGraphic(card,v.code);
  else continue;
  group.append(card);
 }
}
const form=pick('registration'), submit=pick('submit'), back=pick('back');
let busy=false, submissionKey=null, lastSubmission=null;
pick('start').addEventListener('click',()=>show('register'));
back.addEventListener('click',()=>{if(!busy){tell('');show('welcome');}});
pick('restart').addEventListener('click',()=>{form.reset();submissionKey=null;lastSubmission=null;pick('vouchers').replaceChildren();tell('');show('welcome');});
form.addEventListener('submit',async event=>{
 event.preventDefault();
 if(busy)return;
 const result=check(Object.fromEntries(new FormData(form)));
 if(result.error){tell(result.error,result.field);return;}
 tell('');busy=true;submit.disabled=true;back.disabled=true;
 try {
  let vouchers=demoVouchers;
  if(!DEMO){
   const body=JSON.stringify(result.data);
   if(body!==lastSubmission){submissionKey=crypto.randomUUID();lastSubmission=body;}
   const reply=await fetch(root.dataset.endpoint,{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':submissionKey},cache:'no-store',body});
   if(!reply.ok){tell('ยังรับวอยเชอร์ไม่ได้ กรุณาลองใหม่ในอีกสักครู่');return;}
   const data=await reply.json();
   vouchers=Array.isArray(data.vouchers)?data.vouchers.filter(v=>v&&(v.kind==='image'||v.kind==='qr')&&imagePath(v.kind==='qr'?v.qrImage:v.image)).slice(0,6):[];
   if(!vouchers.length){tell('ยังไม่พบวอยเชอร์ กรุณาติดต่อทีมงานที่บูธ');return;}
   pick('voucher-note').textContent='แสดงวอยเชอร์นี้ให้เจ้าหน้าที่ตามเงื่อนไขกิจกรรม';
  }
  render(vouchers);form.reset();show('complete');
 }catch{tell('ยังรับวอยเชอร์ไม่ได้ กรุณาลองใหม่ในอีกสักครู่');}
 finally{busy=false;submit.disabled=false;back.disabled=false;}
});
})();