'use strict';
(()=>{
const $=id=>document.getElementById(id), f=$('plan'), key='oho-production-v1';
const names=['ยืนยันลูกค้า','ยืนยันทีมงาน','ตรวจอุปกรณ์','ตรวจสถานที่','เตรียมไฟล์และสื่อ','ส่งมอบงาน'];
const read=(k,fallback)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v??fallback}catch{return fallback}};
const jobs=()=>{const j=read('oho-schedule-v1',[]);return Array.isArray(j)?j.filter(x=>x&&typeof x.id==='string'&&typeof x.title==='string'):[]};
const selected=()=>jobs().find(j=>j.id===$('job').value);
const el=(tag,txt)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;return n};
const input=(type,value,placeholder)=>{const n=el('input');n.type=type;n.value=value??'';n.placeholder=placeholder;n.setAttribute('aria-label',placeholder);if(type==='number'){n.min='0';n.max='1000000000';n.step='.01'}else n.maxLength=150;return n};
function add(c={}){const d=el('div');d.className='fields';const a=input('text',c.name,'ชื่อทีมงาน'),b=input('text',c.role,'หน้าที่'),v=input('number',c.fee,'ค่าจ้างรวม (บาท)'),r=el('button','ลบ');r.type='button';r.className='secondary';r.onclick=()=>{d.remove();total()};d.append(a,b,v,r);$('crewRows').append(d)}
for(const n of names){const label=el('label'),i=el('input');i.type='checkbox';i.value=n;i.style.minHeight='20px';label.append(i,document.createTextNode(n));$('checks').append(label)}
const amount=v=>Math.round((Number(v)||0)*100);
function data(){return {crew:[...$('crewRows').children].map(d=>({name:d.children[0].value.trim(),role:d.children[1].value.trim(),fee:d.children[2].value})).filter(c=>c.name||c.role||Number(c.fee)),gear:f.elements.gear.value,agenda:f.elements.agenda.value,budget:f.elements.budget.value,other:f.elements.other.value,checks:[...$('checks').querySelectorAll(':checked')].map(x=>x.value)}}
const baht=n=>new Intl.NumberFormat('th-TH',{style:'currency',currency:'THB'}).format(n/100);
function total(){const d=data(),c=d.crew.reduce((s,x)=>s+amount(x.fee),0);$('total').textContent='ค่าจ้างรวม '+baht(c)+' · ส่วนต่างงบโดยประมาณ '+baht(amount(d.budget)-c-amount(d.other))}
function load(){const j=selected();$('fields').disabled=!j;$('crewRows').replaceChildren();f.reset();if(!j){$('jobInfo').textContent='เลือกงานก่อน';return}$('jobInfo').textContent=[j.title,j.start,j.end,j.venue].filter(Boolean).join(' · ');const map=read(key,{});const d=Object.hasOwn(map,j.id)?map[j.id]:{};for(const k of ['gear','agenda','budget','other'])f.elements[k].value=d[k]??'';const crew=Array.isArray(d.crew)?d.crew:String(j.crew||'').split(',').filter(Boolean).map(name=>({name:name.trim()}));crew.forEach(add);for(const i of $('checks').querySelectorAll('input'))i.checked=(d.checks||[]).includes(i.value);total();$('status').textContent=''}
function save(e){e.preventDefault();const j=selected();if(!j||!f.reportValidity())return;try{const map=read(key,{});if(!map||typeof map!=='object'||Array.isArray(map))throw Error();localStorage.setItem(key,JSON.stringify({...map,[j.id]:data()}));$('status').textContent='บันทึกแผนงานในเครื่องแล้ว'}catch{$('status').textContent='บันทึกไม่ได้'}}
for(const j of jobs()){const o=el('option',j.title+' · '+String(j.start||'').slice(0,10));o.value=j.id;$('job').append(o)}
$('job').onchange=load;$('addCrew').onclick=()=>add();f.addEventListener('input',total);f.addEventListener('submit',save);
$('call').onclick=()=>{const j=selected();if(!j||!f.reportValidity())return;const d=data(),txt=['OHO-HILL | CALL SHEET',j.title,j.start+' – '+j.end,'สถานที่: '+(j.venue||'–'),'ทีมงาน:',...d.crew.map(x=>x.name+' / '+x.role),'อุปกรณ์:',d.gear,'กำหนดการ:',d.agenda].join('\n');const a=el('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/plain;charset=utf-8'}));a.download='OHO-call-sheet.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
load();
})();