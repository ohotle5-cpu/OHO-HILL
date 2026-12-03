/* OHO HILL — optional direct-edit A4 quotation workspace; shared document editor and storage. */
'use strict';
(()=>{
 if(new URLSearchParams(location.search).get('mode')!=='easy')return;
 const $=id=>document.getElementById(id),root=$('oho-document-editor'),controls=root?.querySelector('.qb-controls'),preview=$('qb-paper');
 if(!controls||!preview||!$('qb-cloud-save'))return;
 document.body.classList.add('quote-easy');
 const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
 const style=node('style');style.textContent=[
 '.quote-easy #oho-document-editor{max-width:100%;margin:auto}',
 '.quote-easy .qb-controls{padding:0;border:0;background:transparent;margin:0}',
 '.quote-easy .qe-toolbar,.quote-easy .qe-files{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:12px auto;max-width:210mm}',
 '.quote-easy .qe-toolbar button,.quote-easy .qe-files button,.quote-easy .qe-toolbar a{background:#203c3d;color:white;border:0;border-radius:8px;padding:10px 14px;font:inherit;text-decoration:none;cursor:pointer;min-height:44px;box-sizing:border-box}',
 '.quote-easy .qe-toolbar button:disabled{opacity:.55;cursor:wait}',
 '.quote-easy .qe-sheet{box-sizing:border-box;width:210mm;min-width:210mm;min-height:297mm;margin:0 auto;background:#fff;color:#172323;padding:10mm;border:1px solid #d6d9d3;box-shadow:0 8px 24px #0002;border-radius:3px;font:14px/1.4 Tahoma,Arial,sans-serif}',
 '.quote-easy .qe-sheet h2,.quote-easy .qe-sheet h3{margin:0 0 8px;color:#172323}',
 '.quote-easy .qe-head{display:grid;grid-template-columns:112px 1fr;gap:14px;align-items:start}',
 '.quote-easy .qe-logo,.quote-easy .qe-stamp{width:100%;max-height:80px;object-fit:contain}',
 '.quote-easy .qe-stamp{max-width:135px}',
 '.quote-easy .qe-sheet label{font-size:12px;color:#435253}',
 '.quote-easy .qe-sheet input,.quote-easy .qe-sheet select{box-sizing:border-box;min-height:36px;width:100%;padding:6px;border:1px solid #cbd5d5;border-radius:4px;background:#fff;color:#172323;font-size:14px}',
 '.quote-easy .qe-sheet input:focus,.quote-easy .qe-sheet select:focus{outline:2px solid #549fa3;outline-offset:1px}',
 '.quote-easy .qe-sheet input[type=checkbox]{width:auto;min-height:0}',
 '.quote-easy .qe-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:12px 0}',
 '.quote-easy .qe-title{text-align:center;margin:20px 0!important;font-size:24px}',
 '.quote-easy .qe-line{border-top:1px solid #d6d9d3;padding-top:12px;margin-top:12px}',
 '.quote-easy .qe-cols{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,.8fr) minmax(0,1.2fr) 72px 54px 32px 92px;gap:6px;padding:8px;background:#e9eeee;font-weight:600;font-size:12px}',
 '.quote-easy .qb-row{grid-template-columns:minmax(0,3fr) minmax(0,.8fr) minmax(0,1.2fr) 72px 54px 32px 92px;gap:6px;align-items:end;margin:8px 0}',
 '.quote-easy .qb-row label{min-width:0}',
 '.quote-easy .qb-row .qb-catalog-cell{grid-column:auto;min-width:0}',
 '.quote-easy .qb-row .qb-check{flex-wrap:wrap;margin:0}',
 '.quote-easy .qb-row .remove{background:#edf0f0;color:#922d2d;padding:6px;min-height:36px}',
 '.quote-easy .qe-amount{font-variant-numeric:tabular-nums;text-align:right;overflow-wrap:anywhere;padding-bottom:7px}',
 '.quote-easy .qe-sheet .qb-actions button{background:#203c3d}',
 '.quote-easy .qe-sheet .qb-live-total{margin:12px 0;background:#eef4f3}',
 '.quote-easy .qe-sheet .qe-upload{display:inline-flex!important;position:relative;overflow:hidden;background:#eaf0f0;color:#263e3e;border-radius:6px;padding:6px 8px;margin-top:6px;font-size:12px;cursor:pointer}',
 '.quote-easy .qe-upload input{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%}',
 '.quote-easy .qe-upload:focus-within{outline:2px solid #549fa3}',
 '.quote-easy .qe-more{border:1px solid #d6d9d3;border-radius:8px;padding:10px;margin:12px auto;max-width:210mm;box-sizing:border-box;background:white;color:#172323}',
 '.quote-easy .qe-more summary{cursor:pointer;font-weight:600}',
 '.quote-easy #qb-status,.quote-easy #qb-history-message{overflow-wrap:anywhere}',
 '.quote-easy #qb-paper{display:none;box-sizing:border-box;width:210mm;min-width:210mm;max-width:none;min-height:297mm;margin:0 auto;padding:9mm}',
 '.quote-easy.qe-preview #qb-paper{display:block}',
 '.quote-easy.qe-preview .qe-edit-scroll,.quote-easy:not(.qe-preview) .qe-preview-scroll{display:none}',
 '.quote-easy #qb-paper .qb-title{border-color:#526061}',
 '.quote-easy #qb-paper th{background:#e9eeee;color:#172323}',
 '.quote-easy .qe-scroll{width:100%;max-width:100%;min-width:0;overflow-x:auto;padding-bottom:8px}',
 '@media print{.quote-easy .qe-preview-scroll{display:block!important;overflow:visible!important}.quote-easy .qe-intro,.quote-easy #oho-ai,.quote-easy .qe-toolbar,.quote-easy .qe-sheet,.quote-easy .qe-files,.quote-easy .qe-more,.quote-easy .qe-mode-link,.quote-easy .qb-controls{display:none!important}.quote-easy #qb-paper{display:block!important;width:auto!important;min-width:0!important;min-height:0!important;margin:0 auto!important;padding:0!important;box-shadow:none!important}.quote-easy #qb-paper th{background:#e9eeee!important;color:#172323!important}}'
 ].join('\n');document.head.append(style);
 const originalChildren=[...controls.children];
 const label=id=>$(id)?.closest('label');
 const move=(target,ids)=>{for(const id of ids){const e=label(id);if(e)target.append(e);}};
 const button=(text,fn)=>{const b=node('button','',text);b.type='button';b.addEventListener('click',fn);return b;};
 const toolbar=node('div','qe-toolbar'),back=node('a','','← แบบเดิม');back.href='/quote/';back.dataset.quoteMode='standard';const savedId=new URLSearchParams(location.search).get('record');if(savedId&&/^[a-zA-Z0-9_-]{1,100}$/.test(savedId))back.href='/quote/?record='+encodeURIComponent(savedId);
 const save=$('qb-cloud-save'),print=$('qb-print'),json=$('qb-json'),status=$('qb-status');
 save.textContent='บันทึกใบเสนอราคา';toolbar.append(back,save);
 const previewButton=button('ดูตัวอย่างก่อนพิมพ์',()=>{const on=document.body.classList.toggle('qe-preview');previewButton.textContent=on?'กลับไปแก้ไข':'ดูตัวอย่างก่อนพิมพ์';if(on)preview.scrollIntoView({block:'start'});});
 toolbar.append(previewButton,print);
 const archive=node('a','','คลังเอกสาร');archive.href='/documents/';archive.target='_blank';archive.rel='noopener';toolbar.append(archive);
 const sheet=node('section','qe-sheet');sheet.setAttribute('aria-label','แก้ไขใบเสนอราคาบนกระดาษ A4');
 const header=node('div','qe-head'),brand=node('div'),company=node('div','qe-grid');
 const logo=node('img','qe-logo');logo.src='/hill-assets/oho-production-logo.svg';logo.alt='โลโก้บริษัท';brand.append(logo);
 const logoField=label('qb-logo');logoField.style.display='';logoField.classList.add('qe-upload');logoField.firstChild.textContent='＋ เปลี่ยนโลโก้';brand.append(logoField);
 move(company,['qb-company','qb-companytax','qb-address','qb-phone']);header.append(brand,company);sheet.append(header,node('h2','qe-title','ใบเสนอราคา / QUOTATION'));
 const customer=node('div','qe-grid');move(customer,['qb-client','qb-number','qb-clientaddress','qb-date','qb-clienttax','qb-branch','qb-project','qb-eventdate','qb-venue','qb-ref','qb-due']);sheet.append(customer);
 sheet.append(node('h3','qe-line','รายการสินค้า / บริการ'));
 const cols=node('div','qe-cols');for(const title of ['รายการ','จำนวน','ราคา / หน่วย','ภาษีหัก','แถม','ลบ','จำนวนเงิน'])cols.append(node('span','',title));sheet.append(cols,$('qb-items'),$('qb-catalog'));
 const addWrap=node('div','qb-actions'),add=$('qb-add');add.textContent='＋ เพิ่มรายการ';addWrap.append(add,$('qb-sample'));sheet.append(addWrap);
 add.addEventListener('click',()=>{$('qb-items').lastElementChild?.querySelector('.desc')?.focus();});
 const taxes=node('div','qe-grid');move(taxes,['qb-discount','qb-vat','qb-wht','qb-note']);sheet.append(taxes,$('qb-live-total'));
 const taxChecks=node('details','qe-more');taxChecks.append(node('summary','','การยืนยันภาษี / การรับเงิน'));move(taxChecks,['qb-registered','qb-paid','qb-wht7-confirm']);const taxNote=root.querySelector('.qb-tax-note');if(taxNote)taxChecks.append(taxNote);sheet.append(taxChecks);
 const signatures=node('div','qe-grid qe-line'),bank=node('div'),stampBox=node('div');bank.append(node('h3','','ข้อมูลรับเงิน / ลายเซ็น'));move(bank,['qb-bank']);bank.append(node('p','','ผู้อนุมัติ __________________'),node('p','','วันที่ __________________'));
 stampBox.append(node('h3','','ตราประทับ / ผู้มีอำนาจลงนาม'));const stampImage=node('img','qe-stamp');stampImage.alt='ตัวอย่างตราประทับ';stampImage.hidden=true;stampBox.append(stampImage);
 const stampField=label('qb-stamp');stampField.classList.add('qe-upload');stampField.firstChild.textContent='＋ เพิ่มตราประทับ';stampBox.append(stampField);move(stampBox,['qb-stamp-color','qb-authorized']);stampBox.append(node('p','','ลงชื่อ __________________'));signatures.append(bank,stampBox);sheet.append(signatures);
 const files=node('div','qe-files');files.append(json,label('qb-load'));
 const history=node('details','qe-more');history.append(node('summary','','ประวัติ / สถานะเอกสาร / สร้างใบใหม่'),root.querySelector('.qb-history'));
 const onward=node('details','qe-more');onward.append(node('summary','','สร้างเอกสารต่อจากใบนี้'));const next=$('qb-next')?.closest('.qb-actions');if(next)onward.append(next);
 const feedback=$('qb-history-message');// Status stays visible after each save.
 const scroller=node('div','qe-scroll qe-edit-scroll');scroller.append(sheet);
 const previewScroller=node('div','qe-scroll qe-preview-scroll');preview.before(previewScroller);previewScroller.append(preview);
 controls.append(toolbar,scroller,files,status);
 if(feedback)controls.append(feedback);
 controls.append(history);if(next)controls.append(onward);
 for(const e of originalChildren){if(e.parentNode===controls&&!([toolbar,scroller,files,status,history,onward,feedback].includes(e)))e.remove();}
 // Keep the existing renderer, tax math, catalog, JSON import/export, optimistic-version save and archive loader.
 const sync=()=>{
   const printedRows=[...preview.querySelectorAll('tbody tr')];
   [...$('qb-items').children].forEach((row,i)=>{let amount=row.querySelector('.qe-amount');if(!amount){amount=node('output','qe-amount');amount.setAttribute('aria-label','จำนวนเงิน');row.append(amount);}amount.textContent=printedRows[i]?.lastElementChild?.textContent||'0.00';});
   const source=preview.querySelector('.qb-logo');if(source&&logo.getAttribute('src')!==source.getAttribute('src'))logo.src=source.getAttribute('src');
   const stamp=preview.querySelector('.qb-stamp');stampImage.hidden=!stamp;
   if(stamp){stampImage.src=stamp.getAttribute('src');stampImage.style.filter=stamp.style.filter;}
 };
 new MutationObserver(sync).observe(preview,{childList:true,subtree:true});
 sync();
 const ai=$('oho-ai');if(ai){$('workspace')?.after(ai);toolbar.append(button('🎙 ให้ AI ช่วยร่าง',()=>{ai.open=true;ai.scrollIntoView({block:'start'});$('oho-ai-mic')?.focus({preventScroll:true});}));}
 const heading=document.querySelector('.qe-intro h1');if(heading)heading.textContent='ใบเสนอราคาแบบเด็กน้อย';
 const description=document.querySelector('.qe-intro p');if(description)description.textContent='แตะช่องบนกระดาษ A4 เพื่อแก้ไข เพิ่มรายการ และบันทึกได้เลย';
 const link=document.querySelector('.qe-mode-link');if(link){link.hidden=true;link.style.display='none';}
})();
