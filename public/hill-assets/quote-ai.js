'use strict';
(()=>{const $=id=>document.getElementById(id),form=$('oho-ai-form');if(!form)return;
const status=$('oho-ai-status'),out=$('oho-ai-result'),apply=$('oho-ai-apply'),generate=$('oho-ai-generate');let draft=null;
const prompt=$('oho-ai-prompt'),Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
const mic=document.createElement('button');mic.type='button';mic.id='oho-ai-mic';mic.textContent='🎙 พูดรายละเอียดงาน';
const voiceStatus=document.createElement('p');voiceStatus.id='oho-ai-voice-status';voiceStatus.setAttribute('role','status');
mic.setAttribute('aria-pressed','false');mic.setAttribute('aria-describedby',voiceStatus.id);prompt.after(mic,voiceStatus);
if(!Recognition){
 mic.disabled=true;voiceStatus.textContent='เบราว์เซอร์นี้ไม่รองรับปุ่มไมค์ ใช้ไมค์บนแป้นพิมพ์มือถือหรือพิมพ์ได้';
}else{
 let active=null;
 voiceStatus.textContent='ระบบถอดเสียงของเบราว์เซอร์อาจประมวลผลออนไลน์ เลี่ยงข้อมูลลับ';
 const reset=r=>{if(active!==r)return;active=null;mic.textContent='🎙 พูดรายละเอียดงาน';mic.setAttribute('aria-pressed','false');generate.disabled=false;};
 mic.addEventListener('click',()=>{
  if(active){try{active.stop();}catch{reset(active);}return;}
  if(generate.disabled)return;
  let r;
  try{
   r=new Recognition();r.lang='th-TH';r.continuous=false;r.interimResults=false;
   let received=false,failed=false;active=r;
   mic.textContent='■ หยุดฟัง';mic.setAttribute('aria-pressed','true');generate.disabled=true;
   voiceStatus.textContent='กำลังเปิดไมค์…';
   r.onstart=()=>{if(active===r)voiceStatus.textContent='กำลังฟังภาษาไทย…';};
   r.onresult=e=>{
    if(active!==r)return;
    const parts=[];for(let i=e.resultIndex||0;i<e.results.length;i++){const item=e.results[i];if(item.isFinal&&item[0]?.transcript)parts.push(item[0].transcript.trim());}
    const words=parts.filter(Boolean).join(' ');if(!words)return;
    received=true;const max=prompt.maxLength>0?prompt.maxLength:2000;
    const prior=prompt.value.trimEnd();const separator=prior?' ':'';
    const remaining=max-prior.length-separator.length;
    if(remaining>0)prompt.value=prior+separator+words.slice(0,remaining);
    voiceStatus.textContent=words.length>remaining?'ข้อความถึงความยาวสูงสุดแล้ว กรุณาตรวจข้อความก่อนกดให้ AI ร่าง':'ถอดเสียงแล้ว แก้ข้อความได้ก่อนกดให้ AI ร่าง';
   };
   r.onerror=e=>{if(active!==r)return;failed=true;voiceStatus.textContent=(e.error==='not-allowed'||e.error==='service-not-allowed')?'ใช้ไมค์ไม่ได้ในเบราว์เซอร์นี้ ตรวจสิทธิ์ไมค์หรือใช้ไมค์บนแป้นพิมพ์':'ถอดเสียงไม่ได้ ลองใหม่หรือพิมพ์รายละเอียดงาน';reset(r);};
   r.onend=()=>{if(active!==r)return;if(!received&&!failed)voiceStatus.textContent='ยังไม่ได้ยินข้อความ ลองพูดใหม่หรือพิมพ์ได้เลย';reset(r);};
   r.start();
  }catch{if(r)reset(r);voiceStatus.textContent='เปิดไมค์ไม่ได้ ลองใช้ไมค์บนแป้นพิมพ์หรือพิมพ์แทน';}
 });
 window.addEventListener('pagehide',()=>{if(active){const r=active;reset(r);try{r.abort();}catch{}}});
}
form.addEventListener('submit',async e=>{e.preventDefault();if(generate.disabled)return;draft=null;apply.disabled=true;generate.disabled=true;out.textContent='';status.textContent='กำลังร่างรายการงาน…';
try{const res=await fetch('/api/business/quote-ai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt:$('oho-ai-prompt').value.trim()})});const d=await res.json();if(!res.ok)throw Error(d.error==='forbidden'?'ฟังก์ชันนี้สำหรับเจ้าของบัญชีที่ได้รับอนุญาต':d.error==='ai unavailable'?'ยังไม่ได้เปิด Workers AI บน Cloudflare':'ไม่สามารถสร้างร่างได้ กรุณาลองใหม่');if(!Array.isArray(d.items)||!d.items.length)throw Error('AI ไม่ส่งรายการที่ใช้ได้');
draft=d;out.textContent=[d.project,...d.items.map((x,i)=>(i+1)+'. '+x.desc+' × '+x.qty),d.note].filter(Boolean).join('\n');status.textContent='ร่างแล้ว กรุณาตรวจรายการและกำหนดราคาจริงเอง';apply.disabled=false;
}catch(e){status.textContent=e.message||'เกิดข้อผิดพลาด';}finally{generate.disabled=false;}});
apply.addEventListener('click',()=>{if(!draft)return;const box=$('qb-items'),add=$('qb-add');if(!box||!add){status.textContent='ยังไม่พบฟอร์มใบเสนอราคา';return;}if(!window.confirm('เพิ่มรายการ AI ต่อท้ายฟอร์มเดิม โดยไม่แก้รายการเดิมและยังไม่บันทึกเอกสาร?'))return;const project=$('qb-project');if(project&&!project.value)project.value=draft.project||'';const note=$('qb-note');if(note&&!note.value)note.value=draft.note||'';for(const item of draft.items){let row=Array.from(box.children).find(r=>!r.querySelector('.desc')?.value.trim()&&Number(r.querySelector('.price')?.value||0)===0);if(!row){add.click();row=box.lastElementChild;}row.querySelector('.desc').value=item.desc;row.querySelector('.qty').value=item.qty;row.querySelector('.price').value=0;row.querySelector('.desc').dispatchEvent(new Event('input',{bubbles:true}));}apply.disabled=true;status.textContent='เพิ่มรายการแล้ว กรุณากรอกราคาและตรวจภาษีก่อนบันทึก';$('workspace').scrollIntoView({block:'start'});});
})();