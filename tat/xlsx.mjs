const enc=new TextEncoder();
function crc32(data){let c=0xffffffff;for(const b of data){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;}
function header(n,nums){const b=new Uint8Array(n),v=new DataView(b.buffer);for(const [i,w,x] of nums){w===2?v.setUint16(i,x,true):v.setUint32(i,x,true);}return b;}
function concat(items){const all=new Uint8Array(items.reduce((a,b)=>a+b.length,0));let i=0;for(const p of items){all.set(p,i);i+=p.length;}return all;}
function zip(parts){const body=[],dir=[];let offset=0;
 for(const [name,xml] of parts){const n=enc.encode(name),d=enc.encode(xml),crc=crc32(d);const h=header(30,[[0,4,0x04034b50],[4,2,20],[12,2,33],[14,4,crc],[18,4,d.length],[22,4,d.length],[26,2,n.length]]);
 const z=header(46,[[0,4,0x02014b50],[4,2,20],[6,2,20],[14,2,33],[16,4,crc],[20,4,d.length],[24,4,d.length],[28,2,n.length],[42,4,offset]]);
 body.push(h,n,d);dir.push(z,n);offset+=h.length+n.length+d.length;}
 const size=dir.reduce((a,b)=>a+b.length,0);
 const end=header(22,[[0,4,0x06054b50],[8,2,parts.length],[10,2,parts.length],[12,4,size],[16,4,offset]]);
 return concat([...body,...dir,end]);
}
const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const pkgrels='http://schemas.openxmlformats.org/package/2006/relationships';
function escape(value){
 return String(value??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,'').replace(/_x[0-9a-f]{4}_/gi,v=>'_x005F_'+v.slice(1)).replace(/[<>&]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;'}[c]));
}
const tz=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Bangkok',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
function local(s){const d=new Date(s);if(!Number.isFinite(d.getTime()))return '';const p=Object.fromEntries(tz.formatToParts(d).map(k=>[k.type,k.value]));return p.year+'-'+p.month+'-'+p.day+' '+p.hour+':'+p.minute+':'+p.second;}
export function registrationWorkbook(data){
 const rows=[['ชื่อ','นามสกุล','เบอร์โทรศัพท์','อีเมล','องค์กร','ที่อยู่','วันเวลาลงทะเบียน (ไทย)'],...data.map(s=>[s.first_name,s.last_name,s.phone,s.email,s.organization,s.address,local(s.created_at)])];
 const sheet='<worksheet xmlns="'+ns+'"><cols><col min="1" max="2" width="22" customWidth="1"/><col min="3" max="3" width="17" customWidth="1"/><col min="4" max="5" width="30" customWidth="1"/><col min="6" max="6" width="45" customWidth="1"/><col min="7" max="7" width="27" customWidth="1"/></cols><sheetData>'+rows.map((r,i)=>'<row r="'+(i+1)+'">'+r.map((value,j)=>'<c r="'+String.fromCharCode(65+j)+(i+1)+'" t="inlineStr"><is><t xml:space="preserve">'+escape(value)+'</t></is></c>').join('')+'</row>').join('')+'</sheetData><autoFilter ref="A1:G'+rows.length+'"/></worksheet>';
 return zip([
 ['[Content_Types].xml','<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'],
 ['_rels/.rels','<Relationships xmlns="'+pkgrels+'"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
 ['xl/workbook.xml','<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets><sheet name="Registrations" sheetId="1" r:id="rId1"/></sheets></workbook>'],
 ['xl/_rels/workbook.xml.rels','<Relationships xmlns="'+pkgrels+'"><Relationship Id="rId1" Type="'+rel+'/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'],
 ['xl/worksheets/sheet1.xml',sheet]
 ]);
}