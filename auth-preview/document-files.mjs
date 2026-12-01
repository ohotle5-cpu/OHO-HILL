const MAX=10*1024*1024;
const TYPES={quotation:'ใบเสนอราคา',receipt:'ใบเสร็จ'};
const prefix=id=>'documents/'+encodeURIComponent(id)+'/';
const cache={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
function fileName(name){return String(name||'document.pdf').replace(/[\u0000-\u001f\u007f/\\]/g,'_').trim().slice(0,115)||'document.pdf';}
async function boundedBody(request){
  const length=Number(request.headers.get('Content-Length')||0);
  if(length>MAX+65536)return null;
  const reader=request.body?.getReader();if(!reader)return null;
  const chunks=[];let total=0;
  while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>MAX+65536){await reader.cancel();return null}chunks.push(value);}
  return new Blob(chunks,{type:request.headers.get('Content-Type')||''});
}
export async function documentFiles(request,env,user,page,esc){
  if(user?.role!=='owner'||user.status!=='active')return page('ไม่มีสิทธิ์','',403);
  if(!env.DOCUMENT_FILES)return page('คลังเอกสารยังไม่พร้อม','<p>ยังไม่ได้ผูกที่เก็บไฟล์ส่วนตัว</p>',503);
  const url=new URL(request.url),base='/account/files',p=prefix(user.id),store=env.DOCUMENT_FILES,back='<p><a href="/account">กลับไปบัญชีของฉัน</a></p>';
  if(request.method==='POST'&&url.pathname===base){
    if(request.headers.get('Origin')!==url.origin)return page('คำขอไม่ถูกต้อง',back,403);
    if(!/^multipart\/form-data\s*;/i.test(request.headers.get('Content-Type')||''))return page('ไฟล์ไม่ถูกต้อง',back,415);
    const blob=await boundedBody(request);if(!blob)return page('ไฟล์ใหญ่เกิน 10 MB',back,413);
    let form;try{form=await new Response(blob).formData();}catch{return page('ไฟล์ไม่ถูกต้อง',back,400);}
    const file=form.get('file'),kind=form.get('category');
    if(!Object.hasOwn(TYPES,kind)||!file||typeof file.arrayBuffer!=='function'||file.size<5)return page('เลือกประเภทและไฟล์ PDF',back,400);
    if(file.size>MAX)return page('ไฟล์ใหญ่เกิน 10 MB',back,413);
    const bytes=new Uint8Array(await file.arrayBuffer());
    if(new TextDecoder().decode(bytes.subarray(0,5))!=='%PDF-')return page('รับเฉพาะไฟล์ PDF',back,415);
    await store.put(p+crypto.randomUUID(),bytes,{httpMetadata:{contentType:'application/pdf'},customMetadata:{name:encodeURIComponent(fileName(file.name)),kind}});
    return new Response(null,{status:303,headers:{...cache,Location:base+'?saved=1'}});
  }
  if(request.method!=='GET'&&request.method!=='HEAD')return page('ไม่รองรับคำขอ',back,405);
  const match=url.pathname.match(/^\/account\/files\/([0-9a-f-]{36})$/i);
  if(match){
    const object=await store.get(p+match[1]);
    if(!object)return page('ไม่พบไฟล์',back,404);
    const name=object.customMetadata?.name||'document.pdf';
    const encoded=encodeURIComponent(decodeSafe(name)).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase());
    return new Response(request.method==='HEAD'?null:object.body,{headers:{...cache,'Content-Type':'application/octet-stream','Content-Disposition':"attachment; filename=\"document.pdf\"; filename*=UTF-8''"+encoded}});
  }
  if(url.pathname!==base)return page('ไม่พบหน้า',back,404);
  const cursor=url.searchParams.get('cursor');
  if(cursor&&cursor.length>4096)return page('หน้ารายการไม่ถูกต้อง',back,400);
  const listing=await store.list({prefix:p,limit:50,include:['customMetadata'],...(cursor?{cursor}:{})});
  const form='<article><h2>อัปโหลดไฟล์ PDF</h2><form action="/account/files" method="post" enctype="multipart/form-data"><label>ประเภท <select name="category"><option value="quotation">ใบเสนอราคา</option><option value="receipt">ใบเสร็จ</option></select></label><input type="file" name="file" accept="application/pdf,.pdf" aria-label="เลือกไฟล์ PDF" required><button>อัปโหลด</button></form><p>ไม่เกิน 10 MB ต่อไฟล์ · เจ้าของเข้าถึงได้เท่านั้น</p></article>';
  const items=listing.objects.map(obj=>{const id=obj.key.slice(p.length);return /^[0-9a-f-]{36}$/i.test(id)?'<li><a href="'+base+'/'+id+'">'+esc(decodeSafe(obj.customMetadata?.name||'document.pdf'))+'</a> · '+esc(TYPES[obj.customMetadata?.kind]||'เอกสาร')+'</li>':'';}).join('');
  const next=listing.truncated?'<p><a href="'+base+'?cursor='+encodeURIComponent(listing.cursor)+'">หน้าถัดไป</a></p>':'';
  return page('คลังเอกสารส่วนตัว',back+(url.searchParams.get('saved')==='1'?'<p role="status">อัปโหลดเรียบร้อยแล้ว</p>':'')+form+'<h2>เอกสารที่บันทึก</h2>'+(items?'<ul>'+items+'</ul>':'<p>ยังไม่มีเอกสาร</p>')+next);
}
function decodeSafe(value){try{return fileName(decodeURIComponent(value));}catch{return 'document.pdf';}}
