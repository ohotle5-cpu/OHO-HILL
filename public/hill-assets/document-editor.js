/* OHO document editor; local-only data until explicitly exported. */
'use strict';
(()=>{
const root=document.querySelector('#oho-document-editor');if(!root)return;
const $=id=>document.getElementById(id);
const kinds={quote:['ใบเสนอราคา','QUOTATION','QT'],billing:['ใบวางบิล','BILLING NOTE','BL'],invoice:['ใบแจ้งหนี้','INVOICE','INV'],receipt:['ใบเสร็จรับเงิน','RECEIPT','RC'],tax:['ใบกำกับภาษี','TAX INVOICE','TX']};
const kind=document.body.dataset.room, type=kinds[kind];if(!type)return;
const catalog=['Sony FX6','Sony FE 16-35mm f/2.8','Sony FE 28-135mm f/4','Sachtler Video 20 Tripod','Atomos Ninja V','Atomos Sumo SE 19-inch','Atomos Shogun Recorder','Hollyland Solidcom C1 Pro','Camera Assistant (12-hour shift)','EasyRig','SWIT 210Wh V-Mount Battery','Canare SDI Cable 25m','Canare SDI Cable 5m','Low Boy Monitor Stand','Articulating Arm'];
const fmt=n=>(n/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const money=v=>Math.round(Math.max(0,Math.min(1e9,Number(v)||0))*100);
const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
const date=day.find(x=>x.type==='year').value+'-'+day.find(x=>x.type==='month').value+'-'+day.find(x=>x.type==='day').value;
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const field=(id,label,value='',extra='')=>'<label>'+label+'<input id="'+id+'" value="'+esc(value)+'" '+extra+'></label>';
root.innerHTML='<div class="qb-controls"><h2>สร้าง'+type[0]+'</h2><p>กรอกเองหรือเลือกรายการอุปกรณ์ • ข้อมูลอยู่ในหน้านี้จนกว่าจะส่งออก ไม่บันทึกข้อมูลลงคลังโค้ด</p><div class="qb-grid">'+field('qb-company','ชื่อบริษัท','OHO PRODUCTION CO. CO., LTD.')+field('qb-companytax','เลขประจำตัวผู้เสียภาษี','0215569015289','inputmode="numeric" maxlength="13"')+field('qb-address','ที่อยู่บริษัท','20/29 หมู่ที่ 3 ตำบลทับมา อำเภอเมืองระยอง จังหวัดระยอง 21000')+field('qb-phone','โทรศัพท์','092-4719772')+field('qb-number','เลขที่เอกสาร','','placeholder="'+type[2]+'-YYYYMMDD-001"')+field('qb-date','วันที่',date,'type="date"')+field('qb-client','นามลูกค้า')+field('qb-clientaddress','ที่อยู่ลูกค้า')+field('qb-clienttax','เลขประจำตัวผู้เสียภาษีลูกค้า','','inputmode="numeric" maxlength="13"')+field('qb-branch','สำนักงานใหญ่ / สาขา','สำนักงานใหญ่')+field('qb-ref','เลขเอกสารอ้างอิง')+field('qb-due','กำหนดชำระ / วันรับเงิน','','type="date"')+field('qb-bank','ข้อมูลบัญชีรับเงิน (กรอกเอง)')+'</div><div class="qb-grid"><label>โลโก้บริษัท (รูปภาพ)<input id="qb-logo" type="file" accept="image/png,image/jpeg,image/webp"></label><label>ตราประทับที่ได้รับอนุญาต (รูปภาพ)<input id="qb-stamp" type="file" accept="image/png,image/jpeg,image/webp"></label></div><datalist id="qb-catalog">'+catalog.map(x=>'<option value="'+esc(x)+'">').join('')+'</datalist><div id="qb-items"></div><div class="qb-actions"><button type="button" id="qb-add">+ เพิ่มรายการ</button><button type="button" id="qb-sample">ตัวอย่างรายการอุปกรณ์</button></div><div class="qb-grid">'+field('qb-discount','ส่วนลด (บาท)','0','type="number" min="0" step=".01"')+'<label>VAT<select id="qb-vat"><option value="0">ไม่คิด VAT</option><option value="7">7% (เมื่อจด VAT แล้ว)</option></select></label><label>หัก ณ ที่จ่าย<select id="qb-wht"><option value="0">ไม่หัก</option><option value="3">3% ทุกบรรทัด (กรณีใช้ได้)</option><option value="5">5% ทุกบรรทัด (กรณีใช้ได้)</option><option value="line">แยกตามรายการ</option></select></label>'+field('qb-note','หมายเหตุ / เงื่อนไข')+'</div><label class="qb-check"><input type="checkbox" id="qb-registered">ยืนยันว่าบริษัทจด VAT และมีสิทธิออกใบกำกับภาษี</label><label class="qb-check"><input type="checkbox" id="qb-paid">ยืนยันได้รับเงินจริงแล้ว (สำหรับใบเสร็จ)</label><label class="qb-check"><input type="checkbox" id="qb-authorized">ยืนยันสิทธิใช้ตราประทับและอนุมัติเอกสาร</label><div class="qb-actions"><button id="qb-print" type="button">พิมพ์ / บันทึก PDF</button><button id="qb-json" type="button">บันทึกข้อมูลเอกสาร JSON</button><label>เปิดข้อมูล JSON<input id="qb-load" type="file" accept="application/json"></label><a class="qb-drive" href="https://drive.google.com/" target="_blank" rel="noopener">เปิด Google Drive เพื่ออัปโหลด PDF</a></div><p id="qb-status" role="status"></p></div><article id="qb-paper" class="qb-paper"></article>';
const items=$('qb-items'), paper=$('qb-paper'), ids=['company','companytax','address','phone','number','date','client','clientaddress','clienttax','branch','ref','due','bank','discount','vat','wht','note'];
let logo='/hill-assets/oho-production-logo.svg',stamp='';
function row(item={}){const el=document.createElement('div');el.className='qb-row';el.innerHTML='<label>รายการ<input class="desc" list="qb-catalog" value="'+esc(item.desc||'')+'" maxlength="180"></label><label>จำนวน<input class="qty" type="number" min="0" max="10000" step=".01" value="'+esc(item.qty??1)+'"></label><label>ราคา / หน่วย<input class="price" type="number" min="0" max="1000000000" step=".01" value="'+esc(item.price??0)+'"></label><label>หัก ณ ที่จ่าย<select class="rate"><option value="0">0%</option><option value="3">3%</option><option value="5">5%</option></select></label><label class="qb-check"><input class="free" type="checkbox" '+(item.free?'checked':'')+'>แถม</label><button class="remove" type="button" aria-label="ลบรายการ">×</button>';el.querySelector('.rate').value=String(item.rate||0);items.append(el);el.querySelector('.remove').onclick=()=>{el.remove();render()};}
function data(){return [...items.children].map(r=>({desc:r.querySelector('.desc').value,qty:Math.max(0,Math.min(10000,Number(r.querySelector('.qty').value)||0)),price:money(r.querySelector('.price').value)/100,rate:Number(r.querySelector('.rate').value),free:r.querySelector('.free').checked}));}
function calculate(rows,discount,vat,wht){const lines=rows.map(r=>({...r,amount:r.free?0:Math.round(r.qty*money(r.price))}));const subtotal=lines.reduce((s,r)=>s+r.amount,0);const d=Math.min(subtotal,money(discount)),base=subtotal-d;let rem=d;const paid=lines.filter(r=>r.amount>0);let withheld=0;paid.forEach((r,i)=>{const a=i===paid.length-1?rem:Math.min(rem,Math.round(d*r.amount/subtotal));rem-=a;withheld+=Math.round((r.amount-a)*(wht==='line'?r.rate:Number(wht))/100)});const tax=Math.round(base*Number(vat)/100);return {lines,subtotal,d,base,tax,total:base+tax,withheld,net:base+tax-withheld};}
const val=x=>$('qb-'+x).value;
function render(){const r=calculate(data(),val('discount'),val('vat'),val('wht'));const details=r.lines.map((x,i)=>'<tr><td>'+(i+1)+'.</td><td>'+esc(x.desc)+'</td><td>'+esc(x.qty)+'</td><td>'+(x.free?'—':fmt(money(x.price)))+'</td><td>'+(x.free?'Included':fmt(x.amount))+'</td></tr>').join('');
const totals=[['รวมเงิน',r.subtotal],['ส่วนลด',r.d],['ยอดก่อนภาษี',r.base],['ภาษีมูลค่าเพิ่ม '+val('vat')+'%',r.tax],['รวมเงินทั้งสิ้น',r.total],['หัก ณ ที่จ่าย',r.withheld],['ยอดรับสุทธิ',r.net]];
paper.innerHTML='<div class="qb-head">'+(logo?'<img class="qb-logo" src="'+logo+'" alt="โลโก้บริษัท">':'')+'<div><h2>'+esc(val('company'))+'</h2><p>'+esc(val('address'))+'</p><p>โทร. '+esc(val('phone'))+'</p><p>เลขประจำตัวผู้เสียภาษี '+esc(val('companytax'))+'</p></div></div><h3 class="qb-title">'+type[0]+'<br><small>'+type[1]+'</small></h3><div class="qb-meta"><div>นามลูกค้า: '+esc(val('client'))+'<br>ที่อยู่: '+esc(val('clientaddress'))+'<br>เลขประจำตัวผู้เสียภาษี: '+esc(val('clienttax'))+'<br>'+esc(val('branch'))+'</div><div>เลขที่: '+esc(val('number'))+'<br>วันที่: '+esc(val('date'))+'<br>อ้างอิง: '+esc(val('ref'))+'<br>กำหนดชำระ / รับเงิน: '+esc(val('due'))+'</div></div><table><thead><tr><th>ลำดับ</th><th>รายการ</th><th>จำนวน</th><th>ราคา/หน่วย</th><th>จำนวนเงิน</th></tr></thead><tbody>'+details+'</tbody></table><div class="qb-summary"><div>หมายเหตุ: '+esc(val('note'))+'</div><div>'+totals.map(([k,v])=>'<div><span>'+k+'</span><b>'+fmt(v)+'</b></div>').join('')+'</div></div><div class="qb-footer"><div>ข้อมูลบัญชีรับเงิน<br>'+esc(val('bank'))+'</div><div>ผู้อนุมัติ<br>ลงชื่อ __________________<br>วันที่ __________________</div><div>ลงนาม'+(stamp&&$('qb-authorized').checked?'<img class="qb-stamp" src="'+stamp+'" alt="ตราประทับดิจิทัล">':'<br><br>')+'<br>ผู้มีอำนาจลงนาม</div></div>';
}
function valid(){const rows=data();if(!val('number').trim()){return 'กรุณากรอกเลขที่เอกสารที่ไม่ซ้ำ';}if(!rows.length||rows.some(x=>!x.desc.trim()||x.qty<=0)){return 'กรุณากรอกรายการและจำนวนให้ครบ';}if((kind==='tax'||val('vat')==='7')&&!$('qb-registered').checked)return 'กรุณายืนยันสถานะจด VAT ก่อนออกเอกสาร';if(kind==='tax'&&(!val('client').trim()||!val('clientaddress').trim()||!/^\d{13}$/.test(val('companytax'))||!val('clienttax').trim()||val('vat')!=='7'))return 'ใบกำกับภาษีต้องมีข้อมูลผู้ซื้อและผู้ขายครบและเลือก VAT ให้ถูกต้อง';if(kind==='receipt'&&(!$('qb-paid').checked||!val('client').trim()||!val('due')))return 'ยืนยันรับเงินจริง กรอกผู้ชำระและวันที่รับเงินก่อน';return '';}
function msg(s){$('qb-status').textContent=s;}
function download(bytes,name,type){const blob=new Blob([bytes],{type});const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)}
$('qb-add').onclick=()=>{row();render()};$('qb-sample').onclick=()=>{items.replaceChildren();catalog.slice(0,9).forEach(desc=>row({desc}));render();msg('เพิ่มรายการตัวอย่างแล้ว กรุณากรอกราคาและจำนวนตามจริง');};
root.addEventListener('input',render);root.addEventListener('change',render);
for(const [id,set] of [['qb-logo',x=>logo=x],['qb-stamp',x=>stamp=x]])$(id).onchange=e=>{const f=e.target.files[0];if(!f)return;if(!/^image\/(png|jpeg|webp)$/.test(f.type)||f.size>5e6){msg('ใช้รูป PNG, JPEG หรือ WebP ไม่เกิน 5 MB');return;}const reader=new FileReader();reader.onload=()=>{set(reader.result);render()};reader.readAsDataURL(f);};
$('qb-print').onclick=()=>{const err=valid();if(err){msg(err);return;}render();window.print();};
$('qb-json').onclick=()=>{const fields=Object.fromEntries(ids.map(x=>[x,val(x)]));download(JSON.stringify({version:1,kind,fields,rows:data()},null,2),(val('number')||'OHO-document')+'.json','application/json');msg('ส่งออกข้อมูลแล้ว (ไม่รวมรูปตราประทับและโลโก้)');};
$('qb-load').onchange=async e=>{try{const f=e.target.files[0];if(!f||f.size>1e6)throw Error();const obj=JSON.parse(await f.text());if(obj.version!==1||!Array.isArray(obj.rows)||obj.rows.length>200)throw Error();ids.forEach(k=>{if(Object.hasOwn(obj.fields||{},k)&&(!['number','date','due'].includes(k)||obj.kind===kind))$('qb-'+k).value=String(obj.fields[k]);});items.replaceChildren();obj.rows.forEach(row);$('qb-registered').checked=false;$('qb-paid').checked=false;$('qb-authorized').checked=false;render();msg('เปิดข้อมูลแล้ว ตรวจสอบและออกเลขเอกสารใหม่ตามประเภท');}catch{msg('เปิดไฟล์ไม่ได้ กรุณาใช้ JSON ที่ส่งออกจากระบบ');}};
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
render();
})();