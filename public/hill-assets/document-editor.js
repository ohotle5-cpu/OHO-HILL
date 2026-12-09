/* OHO document editor; local-only data until explicitly exported. */
'use strict';
(()=>{
const root=document.querySelector('#oho-document-editor');if(!root)return;
const $=id=>document.getElementById(id);
const kinds={quote:['ใบเสนอราคา','QUOTATION','QT'],billing:['ใบวางบิล','BILLING NOTE','BL'],invoice:['ใบแจ้งหนี้','INVOICE','INV'],receipt:['ใบเสร็จรับเงิน','RECEIPT','RC'],tax:['ใบกำกับภาษี','TAX INVOICE','TX']};
const kind=document.body.dataset.room, type=kinds[kind];if(!type)return;
const catalog=['ทีมงานช่างภาพ','ช่างวิดีโอ','ผู้ช่วยช่างภาพ','ช่างเสียง','ทีมงานสวิตเชอร์','ตัดต่อวิดีโอ','Motion Graphic','Live Streaming','ค่าเดินทาง','Sony FX6','Sony FE 16-35mm f/2.8','Sony FE 28-135mm f/4','Sachtler Video 20 Tripod','Atomos Ninja V','Atomos Sumo SE 19-inch','Atomos Shogun Recorder','Hollyland Solidcom C1 Pro','Camera Assistant (12-hour shift)','EasyRig','SWIT 210Wh V-Mount Battery','Canare SDI Cable 25m','Canare SDI Cable 5m','Low Boy Monitor Stand','Articulating Arm'];
const quoteCatalogGroups={
  "Video Switchers & Capture": [
    "Blackmagic ATEM Television Studio 4K8",
    "Blackmagic ATEM Television Studio HD8 ISO",
    "Blackmagic ATEM Constellation HD 1 M/E",
    "Blackmagic ATEM Constellation HD 2 M/E",
    "Blackmagic DeckLink 8K Pro"
  ],
  "Cameras": [
    "Sony FX6 Cinema Camera"
  ],
  "Lenses": [
    "Sony FE 16-35mm f/2.8 Lens",
    "Sony FE 28-135mm f/4 Servo Zoom Lens",
    "Sony FE PZ 16-35mm F4 G",
    "Sony FE 70-200mm F2.8 GM II",
    "Sony FE 24mm F1.4 GM",
    "Sony FE 50mm F1.2 GM"
  ],
  "Camera Support & Rigging": [
    "Sachtler Video 20 Tripod",
    "Tripod or Truss Clamp + Articulating Arm (E Cam)",
    "EasyRig Camera Support System",
    "Articulating Arm for Shogun",
    "Articulating Arm",
    "Low Boy Monitor Stand"
  ],
  "Monitors & Recorders": [
    "Atomos Ninja V Monitor / Recorder",
    "Atomos Sumo SE 19-inch Monitor",
    "Atomos Shogun Monitor / Recorder (E Cam)",
    "Blackmagic HyperDeck"
  ],
  "Wireless Video": [
    "Teradek Bolt 6",
    "DJI Transmission",
    "SWIT CREW 1.2 km",
    "SWIT FLOW 10K"
  ],
  "Audio & Sound Recording": [
    "Yamaha DM3 Digital Mixer",
    "Sound Devices MixPre-6",
    "Sound Devices MixPre-10",
    "Sennheiser EW G3 Wireless Microphone",
    "Sennheiser ASA 1 Antenna Splitter"
  ],
  "Intercom & Communications": [
    "Hollyland Solidcom C1 Pro Intercom",
    "Hollyland Solidcom C1 Intercom"
  ],
  "Live Streaming & Networking": [
    "LiveU Solo Pro 4K",
    "Kiloview P3",
    "Kiloview D350 Decoder",
    "ZTE MU5002 5G Mobile Router",
    "ZTE 5G CPE",
    "vMix Live Production",
    "Live Streaming"
  ],
  "Cables, Power & Accessories": [
    "Canare 25m SDI Cable Drum",
    "Canare Short SDI Cable (~5m)",
    "SWIT 210Wh V-Mount Battery",
    "V-Mount Battery Charger",
    "Clapperboard",
    "13A Extension Reel"
  ],
  "Crew & Production Services": [
    "ทีมงานช่างภาพ",
    "ช่างวิดีโอ",
    "ผู้ช่วยช่างภาพ",
    "Camera Assistant (12-hour shift per person)",
    "ช่างเสียง",
    "ทีมงานสวิตเชอร์",
    "ตัดต่อวิดีโอ",
    "Motion Graphic",
    "ค่าเดินทาง"
  ]
};
// Legacy aliases are resolved only for new quotation catalog/sample selections.
const quoteCatalogAliases={
  "Sony FX6": "Sony FX6 Cinema Camera",
  "Sony FE 16-35mm f/2.8": "Sony FE 16-35mm f/2.8 Lens",
  "Sony FE 28-135mm f/4": "Sony FE 28-135mm f/4 Servo Zoom Lens",
  "Atomos Ninja V": "Atomos Ninja V Monitor / Recorder",
  "Atomos Sumo SE 19-inch": "Atomos Sumo SE 19-inch Monitor",
  "Atomos Shogun Recorder": "Atomos Shogun Monitor / Recorder (E Cam)",
  "Hollyland Solidcom C1 Pro": "Hollyland Solidcom C1 Pro Intercom",
  "Camera Assistant (12-hour shift)": "Camera Assistant (12-hour shift per person)",
  "EasyRig": "EasyRig Camera Support System",
  "Canare SDI Cable 25m": "Canare 25m SDI Cable Drum",
  "Canare SDI Cable 5m": "Canare Short SDI Cable (~5m)"
};
const quoteCatalog=[...new Set(Object.values(quoteCatalogGroups).flat())];
const fmt=n=>(n/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const money=v=>Math.round(Math.max(0,Math.min(1e9,Number(v)||0))*100);
const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
const date=day.find(x=>x.type==='year').value+'-'+day.find(x=>x.type==='month').value+'-'+day.find(x=>x.type==='day').value;
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const field=(id,label,value='',extra='')=>'<label>'+label+'<input id="'+id+'" value="'+esc(value)+'" '+extra+'></label>';
root.innerHTML='<div class="qb-controls"><h2>สร้าง'+type[0]+'</h2><p>กรอกเองหรือเลือกรายการอุปกรณ์ • เลือกภาษีแล้วดูยอดทันที • กดบันทึกเอกสารเพื่อเก็บเข้าคลังกลางเมื่อเข้าสู่ระบบและมีสิทธิ์ ส่วน PDF และ JSON สามารถเก็บสำรองได้</p><div class="qb-grid">'+field('qb-company','ชื่อบริษัท','OHO PRODUCTION CO. CO., LTD.')+field('qb-companytax','เลขประจำตัวผู้เสียภาษี','0215569015289','inputmode="numeric" maxlength="13"')+field('qb-address','ที่อยู่บริษัท','20/29 หมู่ที่ 3 ตำบลทับมา อำเภอเมืองระยอง จังหวัดระยอง 21000')+field('qb-phone','โทรศัพท์','092-4719772')+field('qb-number','เลขที่เอกสาร','','placeholder="'+type[2]+'-YYYYMMDD-001"')+field('qb-date','วันที่',date,'type="date"')+field('qb-client','นามลูกค้า')+field('qb-project','ชื่องาน / โปรเจกต์')+field('qb-eventdate','วันที่จัดงาน','','type="date"')+field('qb-venue','สถานที่จัดงาน')+field('qb-clientaddress','ที่อยู่ลูกค้า')+field('qb-clienttax','เลขประจำตัวผู้เสียภาษีลูกค้า','','inputmode="numeric" maxlength="13"')+field('qb-branch','สำนักงานใหญ่ / สาขา','สำนักงานใหญ่')+field('qb-ref','เลขเอกสารอ้างอิง')+field('qb-due','กำหนดชำระ / วันรับเงิน','','type="date"')+field('qb-bank','ข้อมูลบัญชีรับเงิน (กรอกเอง)')+'</div><div class="qb-grid"><label>โลโก้บริษัท (รูปภาพ)<input id="qb-logo" type="file" accept="image/png,image/jpeg,image/webp"></label><label>ตราประทับ OHO เดิม (เลือกจากเครื่อง)<input id="qb-stamp" type="file" accept="image/png,image/jpeg,image/webp"></label><label>สีตราประทับ<select id="qb-stamp-color"><option value="blue">สีฟ้า / น้ำเงิน (สีเดิม)</option><option value="black">สีดำ</option></select></label></div><datalist id="qb-catalog">'+(kind==='quote'?quoteCatalog:catalog).map(x=>'<option value="'+esc(x)+'">').join('')+'</datalist><div id="qb-items"></div><div class="qb-actions"><button type="button" id="qb-add">+ เพิ่มรายการ</button><button type="button" id="qb-sample">ตัวอย่างรายการอุปกรณ์</button></div><div class="qb-grid">'+field('qb-discount','ส่วนลด (บาท)','0','type="number" min="0" step=".01"')+'<label>ภาษีมูลค่าเพิ่ม VAT (บวก)<select id="qb-vat"><option value="0">ไม่คิด VAT</option><option value="7">7% (เมื่อจด VAT แล้ว)</option></select></label><label>ภาษีหัก ณ ที่จ่าย (หักจากยอดก่อน VAT)<select id="qb-wht"><option value="0">ไม่หัก</option><option value="3">3% ทุกบรรทัด (กรณีใช้ได้)</option><option value="5">5% ทุกบรรทัด (กรณีใช้ได้)</option><option value="7">7% (เฉพาะเมื่อยืนยันว่าใช้ได้)</option><option value="line">แยกตามรายการ</option></select></label>'+field('qb-note','หมายเหตุ / เงื่อนไข')+'</div><label class="qb-check"><input type="checkbox" id="qb-registered">ยืนยันว่าบริษัทจด VAT และมีสิทธิออกใบกำกับภาษี</label><label class="qb-check"><input type="checkbox" id="qb-paid">ยืนยันได้รับเงินจริงแล้ว (สำหรับใบเสร็จ)</label><label class="qb-check"><input type="checkbox" id="qb-authorized">ยืนยันสิทธิใช้ตราประทับและอนุมัติเอกสาร</label><div id="qb-live-total" class="qb-live-total" aria-live="polite"></div><p class="qb-tax-note">VAT 7% และหัก ณ ที่จ่ายเป็นคนละภาษี เลือกอัตราหักตามประเภทงานจริง ไม่ใช้ 7% เป็นค่าเริ่มต้น</p><label class="qb-check" id="qb-wht7-label" hidden><input type="checkbox" id="qb-wht7-confirm">ยืนยันว่าตรวจสอบอัตราหัก 7% สำหรับรายการนี้แล้ว</label><div class="qb-actions"><button id="qb-print" type="button">พิมพ์ / บันทึก PDF</button><button id="qb-json" type="button">บันทึกข้อมูลเอกสาร JSON</button><label>เปิดข้อมูล JSON<input id="qb-load" type="file" accept="application/json"></label><a class="qb-drive" href="https://drive.google.com/" target="_blank" rel="noopener">เปิด Google Drive เพื่ออัปโหลด PDF</a></div><p id="qb-status" role="status"></p></div><article id="qb-paper" class="qb-paper"></article>';
if(kind==='quote'){const style=document.createElement('style');style.textContent='.qb-catalog-cell{min-width:0;display:grid;gap:6px}.qb-catalog-cell select{max-width:100%}@media(max-width:680px){.qb-row>.qb-catalog-cell{grid-column:1/-1}}';document.head.append(style);}
const items=$('qb-items'), paper=$('qb-paper'), ids=['company','companytax','address','phone','number','date','client','project','eventdate','venue','clientaddress','clienttax','branch','ref','due','bank','discount','vat','wht','note'];
let logo='/hill-assets/oho-production-logo.svg',stamp='';
function row(item={}){const el=document.createElement('div');el.className='qb-row';el.innerHTML='<label>รายการ<input class="desc" list="qb-catalog" value="'+esc(item.desc||'')+'" maxlength="180"></label><label>จำนวน<input class="qty" type="number" min="0" max="10000" step=".01" value="'+esc(item.qty??1)+'"></label><label>ราคา / หน่วย<input class="price" type="number" min="0" max="1000000000" step=".01" value="'+esc(item.price??0)+'"></label><label>หัก ณ ที่จ่าย<select class="rate"><option value="0">0%</option><option value="3">3%</option><option value="5">5%</option><option value="7">7% (กรณีเฉพาะ)</option></select></label><label class="qb-check"><input class="free" type="checkbox" '+(item.free?'checked':'')+'>แถม</label><button class="remove" type="button" aria-label="ลบรายการ">×</button>';if(kind==='quote'){const desc=el.querySelector('.desc'), original=desc.closest('label'), cell=document.createElement('div');cell.className='qb-catalog-cell';original.replaceWith(cell);const pickerLabel=document.createElement('label');pickerLabel.textContent='เลือกจากหมวดหมู่ / Item catalog';const picker=document.createElement('select');picker.className='qb-category-picker';const blank=document.createElement('option');blank.value='';blank.textContent='เลือกชื่อรายการ / Select item';picker.append(blank);for(const [category,names] of Object.entries(quoteCatalogGroups)){const group=document.createElement('optgroup');group.label=category;for(const name of names){const option=document.createElement('option');option.value=name;option.textContent=name;group.append(option);}picker.append(group);}pickerLabel.append(picker);cell.append(pickerLabel,original);desc.placeholder='ค้นหาชื่อ หรือพิมพ์รายการเอง';picker.value=quoteCatalog.includes(desc.value)?desc.value:'';picker.addEventListener('change',()=>{if(picker.value){desc.value=picker.value;render();}});desc.addEventListener('input',()=>{picker.value=quoteCatalog.includes(desc.value)?desc.value:'';});}el.querySelector('.rate').value=String(item.rate||0);items.append(el);el.querySelector('.remove').onclick=()=>{el.remove();render()};}
function data(){return [...items.children].map(r=>({desc:r.querySelector('.desc').value,qty:Math.max(0,Math.min(10000,Number(r.querySelector('.qty').value)||0)),price:money(r.querySelector('.price').value)/100,rate:Number(r.querySelector('.rate').value),free:r.querySelector('.free').checked}));}
function calculate(rows,discount,vat,wht){const lines=rows.map(r=>({...r,amount:r.free?0:Math.round(r.qty*money(r.price))}));const subtotal=lines.reduce((s,r)=>s+r.amount,0);const d=Math.min(subtotal,money(discount)),base=subtotal-d;let rem=d;const paid=lines.filter(r=>r.amount>0);let withheld=0;paid.forEach((r,i)=>{const a=i===paid.length-1?rem:Math.min(rem,Math.round(d*r.amount/subtotal));rem-=a;withheld+=Math.round((r.amount-a)*(wht==='line'?r.rate:Number(wht))/100)});const tax=Math.round(base*Number(vat)/100);return {lines,subtotal,d,base,tax,total:base+tax,withheld,net:base+tax-withheld};}
const val=x=>$('qb-'+x).value;

/* Fill the unused A4 area with visual-only rows so totals and signatures stay at the foot.
   Never store blank rows or include them in calculations. Long documents remain natural-flow. */
function padQuotePage(){
  if(kind!=='quote')return;
  paper.classList.add('qb-a4-layout');
  const body=paper.querySelector('tbody');
  if(!body)return;
  body.querySelectorAll('.qb-pad-row').forEach(row=>row.remove());
  const measure=paper.cloneNode(true);
  measure.removeAttribute('id');
  measure.classList.add('qb-a4-measure');
  measure.setAttribute('aria-hidden','true');
  document.body.append(measure);
  const target=277.5*96/25.4, step=5.2*96/25.4;
  const makeRow=()=>{const tr=document.createElement('tr');tr.className='qb-pad-row';tr.setAttribute('aria-hidden','true');for(let i=0;i<5;i++)tr.append(document.createElement('td'));return tr;};
  try{
    const measuredBody=measure.querySelector('tbody');
    const remaining=target-measure.getBoundingClientRect().height;
    if(!Number.isFinite(remaining)||remaining<step)return;
    const count=Math.min(52,Math.floor(remaining/step));
    for(let i=0;i<count;i++)measuredBody.append(makeRow());
    while(measuredBody.lastElementChild?.classList.contains('qb-pad-row')&&measure.getBoundingClientRect().height>target)measuredBody.lastElementChild.remove();
    const blanks=[...measuredBody.querySelectorAll('.qb-pad-row')];
    if(blanks.length){
      const extra=Math.max(0,target-measure.getBoundingClientRect().height);
      blanks[blanks.length-1].style.height=(step+extra)+'px';
      if(measure.getBoundingClientRect().height>target+0.5)blanks[blanks.length-1].style.height='';
      body.append(...blanks.map(row=>row.cloneNode(true)));
    }
  }finally{measure.remove();}
}

function render(){const rows=data();const r=calculate(rows,val('discount'),val('vat'),val('wht'));const special=val('wht')==='7'||(val('wht')==='line'&&rows.some(x=>x.rate===7));$('qb-wht7-label').hidden=!special;if(!special)$('qb-wht7-confirm').checked=false;$('qb-live-total').innerHTML='<span>ยอดก่อน VAT <b>'+fmt(r.base)+'</b></span><span>VAT <b>+'+fmt(r.tax)+'</b></span><span>หัก ณ ที่จ่าย <b>−'+fmt(r.withheld)+'</b></span><strong>ยอดรับสุทธิ ฿'+fmt(r.net)+'</strong>';const details=r.lines.map((x,i)=>'<tr><td>'+(i+1)+'.</td><td>'+esc(x.desc)+'</td><td>'+esc(x.qty)+'</td><td>'+(x.free?'—':fmt(money(x.price)))+'</td><td>'+(x.free?'Included':fmt(x.amount))+'</td></tr>').join('');
const totals=[['รวมเงิน',r.subtotal],['ส่วนลด',r.d],['ยอดก่อนภาษี',r.base],['ภาษีมูลค่าเพิ่ม '+val('vat')+'%',r.tax],['รวมเงินทั้งสิ้น',r.total],['หัก ณ ที่จ่าย '+(val('wht')==='line'?'(แยกรายการ)':val('wht')+'%'),r.withheld],['ยอดรับสุทธิ',r.net]];
paper.innerHTML='<div class="qb-head">'+(logo?'<img class="qb-logo" src="'+logo+'" alt="โลโก้บริษัท">':'')+'<div><h2>'+esc(val('company'))+'</h2><p>'+esc(val('address'))+'</p><p>โทร. '+esc(val('phone'))+'</p><p>เลขประจำตัวผู้เสียภาษี '+esc(val('companytax'))+'</p></div></div><h3 class="qb-title">'+type[0]+'<br><small>'+type[1]+'</small></h3><div class="qb-meta"><div>นามลูกค้า: '+esc(val('client'))+'<br>ที่อยู่: '+esc(val('clientaddress'))+'<br>เลขประจำตัวผู้เสียภาษี: '+esc(val('clienttax'))+'<br>'+esc(val('branch'))+'</div><div>เลขที่: '+esc(val('number'))+'<br>วันที่: '+esc(val('date'))+'<br>อ้างอิง: '+esc(val('ref'))+'<br>กำหนดชำระ / รับเงิน: '+esc(val('due'))+'</div></div><div class="qb-project">'+(val('project')?'ชื่องาน: '+esc(val('project'))+'<br>':'')+(val('eventdate')?'วันที่จัดงาน: '+esc(val('eventdate'))+'<br>':'')+(val('venue')?'สถานที่: '+esc(val('venue')):'')+'</div><table><thead><tr><th>ลำดับ</th><th>รายการ</th><th>จำนวน</th><th>ราคา/หน่วย</th><th>จำนวนเงิน</th></tr></thead><tbody>'+details+'</tbody></table><div class="qb-summary"><div>หมายเหตุ: '+esc(val('note'))+'</div><div>'+totals.map(([k,v])=>'<div><span>'+k+'</span><b>'+fmt(v)+'</b></div>').join('')+'</div></div><div class="qb-footer"><div>ข้อมูลบัญชีรับเงิน<br>'+esc(val('bank'))+'</div><div>ผู้อนุมัติ<br>ลงชื่อ __________________<br>วันที่ __________________</div><div>ลงนาม'+(stamp&&$('qb-authorized').checked?'<img class="qb-stamp" src="'+stamp+'" style="'+(val('stamp-color')==='black'?'filter:grayscale(1) brightness(.55)':'')+'" alt="ตราประทับดิจิทัล">':'<br><br>')+'<br>ผู้มีอำนาจลงนาม</div></div>';
 padQuotePage();
}
function valid(){const rows=data();if((val('wht')==='7'||(val('wht')==='line'&&rows.some(r=>r.rate===7)))&&!$('qb-wht7-confirm').checked)return 'กรุณาตรวจสอบและยืนยันว่าอัตราหัก ณ ที่จ่าย 7% ใช้ได้กับงานนี้';if(kind==='quote'&&!val('client').trim())return 'กรุณากรอกนามลูกค้า';if(!val('number').trim()){return 'กรุณากรอกเลขที่เอกสารที่ไม่ซ้ำ';}if(!rows.length||rows.some(x=>!x.desc.trim()||x.qty<=0)){return 'กรุณากรอกรายการและจำนวนให้ครบ';}if((kind==='tax'||val('vat')==='7')&&!$('qb-registered').checked)return 'กรุณายืนยันสถานะจด VAT ก่อนออกเอกสาร';if(kind==='tax'&&(!val('client').trim()||!val('clientaddress').trim()||!/^\d{13}$/.test(val('companytax'))||!val('clienttax').trim()||val('vat')!=='7'))return 'ใบกำกับภาษีต้องมีข้อมูลผู้ซื้อและผู้ขายครบและเลือก VAT ให้ถูกต้อง';if(kind==='receipt'&&(!$('qb-paid').checked||!val('client').trim()||!val('due')))return 'ยืนยันรับเงินจริง กรอกผู้ชำระและวันที่รับเงินก่อน';return '';}
function msg(s){$('qb-status').textContent=s;}
function download(bytes,name,type){const blob=new Blob([bytes],{type});const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)}
$('qb-add').onclick=()=>{row();render()};$('qb-sample').onclick=()=>{items.replaceChildren();catalog.slice(9,18).forEach(desc=>row({desc:kind==='quote'?(quoteCatalogAliases[desc]||desc):desc}));render();msg('เพิ่มรายการตัวอย่างแล้ว กรุณากรอกราคาและจำนวนตามจริง');};
root.addEventListener('input',render);root.addEventListener('change',render);
for(const [id,set] of [['qb-logo',x=>logo=x],['qb-stamp',x=>stamp=x]])$(id).onchange=e=>{const f=e.target.files[0];if(!f)return;if(!/^image\/(png|jpeg|webp)$/.test(f.type)||f.size>5e6){msg('ใช้รูป PNG, JPEG หรือ WebP ไม่เกิน 5 MB');return;}const reader=new FileReader();reader.onload=()=>{set(reader.result);render()};reader.readAsDataURL(f);};
$('qb-print').onclick=async()=>{const err=valid();if(err){msg(err);return;}if(document.fonts?.ready)await document.fonts.ready;render();window.print();};
$('qb-json').textContent='บันทึกไฟล์แก้ไขภายหลัง';$('qb-json').onclick=()=>{const fields=Object.fromEntries(ids.map(x=>[x,val(x)]));download(JSON.stringify({version:1,kind,fields,rows:data()},null,2),(val('number')||'OHO-document')+'.json','application/json');msg('ส่งออกข้อมูลแล้ว (ไม่รวมรูปตราประทับและโลโก้)');};
$('qb-load').onchange=async e=>{try{const f=e.target.files[0];if(!f||f.size>1e6)throw Error();const obj=JSON.parse(await f.text());if(obj.version!==1||!Array.isArray(obj.rows)||obj.rows.length>200)throw Error();ids.forEach(k=>{if(Object.hasOwn(obj.fields||{},k)&&(!['number','date','due'].includes(k)||obj.kind===kind))$('qb-'+k).value=String(obj.fields[k]);});items.replaceChildren();obj.rows.forEach(row);$('qb-registered').checked=false;$('qb-paid').checked=false;$('qb-authorized').checked=false;$('qb-wht7-confirm').checked=false;render();msg('เปิดข้อมูลแล้ว ตรวจสอบและออกเลขเอกสารใหม่ตามประเภท');}catch{msg('เปิดไฟล์ไม่ได้ กรุณาใช้ JSON ที่ส่งออกจากระบบ');}};
// Explicit, one-time handoff within the current browser tab. No server storage.
const handoffKey='oho-document-handoff-v1';
const nextKinds={quote:['invoice','billing'],invoice:['billing','receipt'],billing:['receipt']};
const next=nextKinds[kind]||[];
if(next.length){
  const flow=document.createElement('div');
  flow.className='qb-actions';
  flow.innerHTML='<label>สร้างเอกสารต่อจากใบนี้<select id="qb-next-kind">'+next.map(k=>'<option value="'+k+'">'+kinds[k][0]+'</option>').join('')+'</select></label><button type="button" id="qb-next">นำข้อมูลไปสร้างเอกสาร</button><p>นำข้อมูลลูกค้าและรายการไปหน้าถัดไปในแท็บเดิม เลขเอกสาร วันที่ การยืนยันรับเงิน และรูปที่อัปโหลดต้องตรวจสอบใหม่</p>';
  $('qb-status').before(flow);
  $('qb-next').onclick=()=>{
    const target=$('qb-next-kind').value;
    if(!next.includes(target))return;
    if(!val('number').trim()||!val('client').trim()||!data().length||data().some(r=>!r.desc.trim()||r.qty<=0)){
      msg('กรอกเลขที่เอกสาร ลูกค้า และรายการให้ครบก่อนสร้างเอกสารต่อ');return;
    }
    const fields=Object.fromEntries(ids.filter(k=>!['number','date','due','ref'].includes(k)).map(k=>[k,val(k)]));
    fields.ref=val('number').trim();
    try{
      sessionStorage.setItem(handoffKey,JSON.stringify({target,created:Date.now(),fields,rows:data()}));
    }catch{msg('ไม่สามารถส่งข้อมูลในแท็บนี้ได้ กรุณาส่งออก JSON และเปิดในเอกสารใหม่');return;}
    location.assign('/'+target+'/');
  };
}
row();
try{
  const raw=sessionStorage.getItem(handoffKey);
  if(raw){
    sessionStorage.removeItem(handoffKey);
    const obj=JSON.parse(raw);
    if(obj.target===kind&&Date.now()-obj.created>=0&&Date.now()-obj.created<120000&&Array.isArray(obj.rows)&&obj.rows.length<=200){
      ids.filter(k=>!['number','date','due'].includes(k)).forEach(k=>{if(Object.hasOwn(obj.fields||{},k))$('qb-'+k).value=String(obj.fields[k]);});
      items.replaceChildren();obj.rows.forEach(row);
      $('qb-registered').checked=false;$('qb-paid').checked=false;$('qb-authorized').checked=false;
      msg('นำข้อมูลจากเอกสารอ้างอิงมาแล้ว กรุณาตรวจสอบ เลือกภาษี และกำหนดเลขเอกสารใหม่ก่อนออกเอกสาร');
    }
  }
}catch{msg('ไม่สามารถเปิดข้อมูลต่อเนื่องได้ กรุณานำเข้า JSON');}

{
 const quoteHistoryEndpoint='/api/business/document';
 const stages=kind==='quote'?{draft:'ฉบับร่าง / Draft',sent:'ส่งใบเสนอราคาแล้ว / Sent',accepted:'ลูกค้าอนุมัติ / Accepted',awaiting_invoice:'รอออกใบแจ้งหนี้ / Awaiting invoice',invoiced:'ออกใบแจ้งหนี้แล้ว / Invoiced',awaiting_payment:'รอชำระเงิน / Awaiting payment',paid:'ชำระแล้ว (ยืนยันเอง) / Paid',declined:'ลูกค้าไม่อนุมัติ / Declined',cancelled:'ยกเลิก / Cancelled'}:kind==='receipt'?{draft:'ฉบับร่าง / Draft',paid:'รับเงินแล้ว (ยืนยันเอง) / Paid',sent:'ส่งเอกสารแล้ว / Sent',cancelled:'ยกเลิก / Cancelled'}:{draft:'ฉบับร่าง / Draft',sent:'ส่งเอกสารแล้ว / Sent',awaiting_payment:'รอชำระเงิน / Awaiting payment',paid:'ชำระแล้ว (ยืนยันเอง) / Paid',cancelled:'ยกเลิก / Cancelled'};
 let pendingQuoteId='';let activeId=null,activeVersion=0,busy=false,opening=false,records=[],nextCursor='';
 const panel=document.createElement('section');
 panel.className='qb-history';
 panel.innerHTML='<h2>ประวัติ'+type[0]+' / Document History</h2><p>บันทึกข้อมูลบนระบบบัญชีที่เข้าสู่ระบบแล้ว (เฉพาะเจ้าของในรุ่นทดสอบ) • สถานะเป็นข้อมูลติดตามที่ผู้ใช้ยืนยันเอง ไม่ใช่การลงบัญชีหรือออกเอกสารภาษีอัตโนมัติ • ไม่รวมรูปโลโก้และตราประทับที่อัปโหลด</p><div class="qb-actions"><label>สถานะงาน<select id="qb-track">'+Object.entries(stages).map(([k,v])=>'<option value="'+k+'">'+esc(v)+'</option>').join('')+'</select></label><button type="button" id="qb-cloud-save">บันทึก'+type[0]+'</button><button type="button" id="qb-history-refresh">โหลดประวัติ</button><button type="button" id="qb-history-new">สร้างใบใหม่</button></div><p id="qb-history-message" role="status" aria-live="polite"></p><label>ค้นหาในรายการที่โหลดแล้ว<input id="qb-history-search" placeholder="เลขที่ / ลูกค้า / ชื่องาน"></label><div id="qb-history-list"></div><button type="button" id="qb-history-more" hidden>โหลดเพิ่มเติม</button>';
 $('qb-status').before(panel);
 if(kind==='quote'){
 const savebar=document.createElement('div');savebar.className='qb-actions';savebar.style.cssText='margin:16px 0;padding:12px;border:1px solid #c5d3d1;border-radius:12px';
 const save=document.createElement('button');save.type='button';save.textContent='บันทึกฉบับร่าง';save.onclick=()=>$('qb-cloud-save').click();savebar.append(save);const archive=document.createElement('a');archive.href='/documents/';archive.textContent='คลังเอกสาร';archive.target='_blank';archive.rel='noopener';savebar.append(archive);const saveStatus=document.createElement('p');saveStatus.id='qb-save-result';saveStatus.setAttribute('role','status');savebar.append(saveStatus);$('qb-live-total').after(savebar);
 const advanced=document.createElement('details');advanced.style.cssText='margin:12px 0';const summary=document.createElement('summary');summary.textContent='ข้อมูลเพิ่มเติม / ภาษี / ตราประทับ';advanced.append(summary);const grid=document.createElement('div');grid.className='qb-grid';advanced.append(grid);const fields=['qb-company','qb-companytax','qb-address','qb-phone','qb-clientaddress','qb-clienttax','qb-branch','qb-ref','qb-due','qb-bank','qb-stamp','qb-stamp-color','qb-discount','qb-vat','qb-wht','qb-registered','qb-paid','qb-authorized','qb-wht7-confirm'];for(const id of fields){const label=$(id)?.closest('label');if(label)grid.append(label);}const logoLabel=$('qb-logo')?.closest('label');if(logoLabel)logoLabel.style.display='none';$('qb-live-total').before(advanced);const drive=root.querySelector('.qb-drive');if(drive)drive.remove();
 }
 const notify=message=>{hmsg(message);if(kind==='quote'){ const result=$('qb-save-result');if(result)result.textContent=message;window.alert(message); }};
 const hmsg=x=>$('qb-history-message').textContent=x;
 const quoteSnapshot=()=>JSON.stringify([ids.map(val),data(),$('qb-track').value]);
 let cleanQuote=kind==='quote'?quoteSnapshot():null;
 function quoteModeUrl(easy,record=activeId){
  const url=new URL(location.href);
  if(easy)url.searchParams.set('mode','easy');else url.searchParams.delete('mode');
  if(record&&/^[a-zA-Z0-9_-]{1,100}$/.test(record))url.searchParams.set('record',record);else url.searchParams.delete('record');
  url.hash='';return url;
 }
 function syncQuoteUrl(){
  if(kind!=='quote')return;
  const easy=new URL(location.href).searchParams.get('mode')==='easy';
  try{history.replaceState(history.state,'',quoteModeUrl(easy));}catch{}
  for(const link of document.querySelectorAll('a[data-quote-mode]'))link.href=quoteModeUrl(link.dataset.quoteMode==='easy').href;
 }
 if(kind==='quote'){
  const initial=new URL(location.href).searchParams.get('record');
  for(const link of document.querySelectorAll('a[data-quote-mode]'))link.href=quoteModeUrl(link.dataset.quoteMode==='easy',initial).href;
  document.addEventListener('click',event=>{
   const link=event.target.closest?.('a[data-quote-mode]');
   if(!link||event.defaultPrevented)return;
   event.preventDefault();
   if(busy||opening){hmsg('รอให้โหลดหรือบันทึกเสร็จก่อนเปลี่ยนแบบ');return;}
   const uncheckedMedia=stamp||logo!=='/hill-assets/oho-production-logo.svg'||['registered','paid','authorized','wht7-confirm'].some(k=>$('qb-'+k).checked);
   if((quoteSnapshot()!==cleanQuote||uncheckedMedia)&&!window.confirm('ข้อมูลที่ยังไม่บันทึก รูปที่อัปโหลด และการยืนยันภาษีจะไม่ติดไปอีกแบบ ต้องการเปลี่ยนแบบหรือไม่?'))return;
   location.assign(quoteModeUrl(link.dataset.quoteMode==='easy').href);
  });
 }
 async function api(url,options={}){
  const r=await fetch(url,{credentials:'same-origin',cache:'no-store',...options});
  if(!r.ok||!/^application\/json\b/i.test(r.headers.get('content-type')||'')){
   throw Error(r.status===409?'เลขที่ซ้ำหรือข้อมูลถูกแก้จากเครื่องอื่น กรุณาโหลดประวัติแล้วเปิดฉบับล่าสุด':r.status===401||r.status===403?'บัญชีนี้ยังไม่มีสิทธิ์บันทึกเข้าฐานข้อมูล':'ระบบบันทึกกลางยังไม่พร้อม กรุณาเก็บ PDF หรือ JSON สำรอง');
  }
  return r.json();
 }
 function drawHistory(){
  const q=$('qb-history-search').value.trim().toLowerCase(),list=$('qb-history-list');
  list.replaceChildren();
  const filtered=records.filter(r=>[r.payload.fields?.number,r.payload.fields?.client,r.payload.fields?.project].join(' ').toLowerCase().includes(q));
  for(const r of filtered){
   const p=r.payload,f=p.fields||{},entry=document.createElement('div');
   entry.style.cssText='border:1px solid #d6d9d3;padding:10px;margin:8px 0;border-radius:8px';
   const title=document.createElement('strong');title.textContent=[f.number,f.client,f.project].filter(Boolean).join(' · ');
   const detail=document.createElement('p');detail.textContent=[f.date,stages[p.tracking]||stages.draft,'ยอดรวม '+fmt(Number(p.total)||0)+' บาท'].filter(Boolean).join(' | ');
   const open=document.createElement('button');open.type='button';open.textContent='เปิด / แก้ไข';open.onclick=()=>openRecord(r.id);
   const wrap=document.createElement('div');wrap.className='qb-actions';wrap.append(open);entry.append(title,detail,wrap);list.append(entry);
  }
  if(!filtered.length)list.textContent='ไม่พบเอกสารในรายการที่โหลด';
  $('qb-history-more').hidden=!nextCursor;
 }
 async function loadHistory(more=false){
  try{
   const result=await api(quoteHistoryEndpoint+(more&&nextCursor?'?after='+encodeURIComponent(nextCursor):''));
   if(!Array.isArray(result.records))throw Error('รูปแบบข้อมูลไม่ถูกต้อง');
   const found=result.records.filter(r=>r.payload?.kind===kind&&r.payload.status==='draft');
   records=(more?records.concat(found):found).sort((a,b)=>String(b.updated_at).localeCompare(String(a.updated_at)));
   nextCursor=result.next||'';drawHistory();hmsg('โหลดประวัติแล้ว '+records.length+' ใบ');
  }catch(e){hmsg(e.message);}
 }
 async function openRecord(id,fromArchive=false){
  if(!fromArchive&&!confirm('เปิดเอกสารที่บันทึกแล้ว? ข้อมูลบนฟอร์มที่ยังไม่ได้บันทึกจะถูกแทนที่'))return;
  if(opening||busy)return;opening=true;
  try{
   const r=await api(quoteHistoryEndpoint+'/'+encodeURIComponent(id)),p=r.payload;
   if(p?.kind!==kind||!Array.isArray(p.rows)||p.rows.length>200)throw Error('ข้อมูลเอกสารไม่ถูกต้อง');
   ids.forEach(k=>{if(Object.hasOwn(p.fields||{},k))$('qb-'+k).value=String(p.fields[k]);});
   items.replaceChildren();p.rows.forEach(row);activeId=r.id;activeVersion=r.version;pendingQuoteId='';
   $('qb-track').value=Object.hasOwn(stages,p.tracking)?p.tracking:'draft';
   for(const k of ['registered','paid','authorized','wht7-confirm'])$('qb-'+k).checked=false;
   logo='/hill-assets/oho-production-logo.svg';stamp='';render();if(kind==='quote'){cleanQuote=quoteSnapshot();syncQuoteUrl();}hmsg('เปิดฉบับที่บันทึกแล้ว กรุณาตรวจสอบข้อมูลและการยืนยันภาษีใหม่');panel.scrollIntoView({block:'nearest'});
  }catch(e){hmsg(e.message);}finally{opening=false;}
 }
 $('qb-cloud-save').onclick=async()=>{
  if(busy||opening)return;
  const savedSnapshot=kind==='quote'?quoteSnapshot():null;
  const fields=Object.fromEntries(ids.map(k=>[k,val(k)])),rows=data(),tracking=$('qb-track').value;
  if(!fields.number.trim()&&(kind!=='quote'||tracking!=='draft')){notify('ยังบันทึกไม่ได้: กรอกเลขที่เอกสารก่อนเปลี่ยนสถานะ');return;}
  if(!fields.client.trim()||!rows.length||rows.length>200||rows.some(r=>!r.desc.trim()||r.qty<=0)){notify('ยังบันทึกไม่ได้: กรอกชื่อลูกค้าและรายการอย่างน้อย 1 รายการ ราคายังไม่ต้องใส่');return;}
  if(!Object.hasOwn(stages,tracking))return;
  if(tracking==='paid'&&!confirm('ยืนยันว่าได้รับเงินแล้วจริงหรือไม่? สถานะนี้เป็นการติดตามงานเท่านั้น'))return;
  busy=true;$('qb-cloud-save').disabled=true;hmsg('กำลังบันทึกลงฐานข้อมูล...');if(kind==='quote'){const result=$('qb-save-result');if(result)result.textContent='กำลังบันทึกลงฐานข้อมูล...';}
  try{
   const bytes=new TextEncoder().encode(fields.number.normalize('NFKC').trim().toLowerCase());
   const digest=await crypto.subtle.digest('SHA-256',bytes);
   const numberedId=kind+'-'+Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
   const id=kind==='quote'&&(activeId?.startsWith('quote-draft-')||pendingQuoteId||!fields.number.trim())?(activeId||(pendingQuoteId||='quote-draft-'+crypto.randomUUID())):numberedId;
   if(activeId&&activeId!==id)throw Error('เลขที่เอกสารเปลี่ยน กรุณากดสร้างใบใหม่เพื่อไม่ให้ทับฉบับเดิม');
   const total=calculate(rows,fields.discount,fields.vat,fields.wht).total;
   const result=await api(quoteHistoryEndpoint+'/'+id,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({version:activeId===id?activeVersion:0,payload:{kind,status:'draft',tracking,fields,rows,total}})});
   if(result.id!==id||!Number.isInteger(result.version))throw Error('ไม่สามารถยืนยันการบันทึกได้');
   activeId=id;activeVersion=result.version;pendingQuoteId='';if(kind==='quote'){cleanQuote=savedSnapshot;syncQuoteUrl();}notify(kind==='quote'?'บันทึกเสร็จสิ้น เปิดดูได้ในคลังเอกสาร':'บันทึก'+type[0]+'เสร็จสิ้น ลงฐานข้อมูลแล้ว');await loadHistory();hmsg('บันทึก'+type[0]+'ลงฐานข้อมูลแล้ว');
  }catch(e){notify('บันทึกไม่สำเร็จ: '+e.message);}finally{busy=false;$('qb-cloud-save').disabled=false;}
 };
 $('qb-history-refresh').onclick=()=>loadHistory();
 $('qb-history-more').onclick=()=>loadHistory(true);
 $('qb-history-search').oninput=drawHistory;
 $('qb-history-new').onclick=()=>{if(confirm('สร้างใบใหม่? ข้อมูลที่ยังไม่ได้บันทึกจะหายไป')){if(kind==='quote')location.assign(quoteModeUrl(new URL(location.href).searchParams.get('mode')==='easy','').href);else location.reload();}};
 // No automatic write: private data goes to the authenticated endpoint only on Save.
 loadHistory();
 const archiveId=new URLSearchParams(location.search).get('record');if(archiveId&&/^[a-zA-Z0-9_-]{1,100}$/.test(archiveId))openRecord(archiveId,true);
}

render();
})();