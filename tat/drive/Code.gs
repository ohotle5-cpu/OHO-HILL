const EXPORT_FOLDER_ID='1a9TdlISSDwFG3EroCyBfqMHYk9KFgNdR';
const MIME='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
function reply(value){return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);}
function doPost(e){
 try{
  const key=PropertiesService.getScriptProperties().getProperty('TAT_DRIVE_EXPORT_KEY');
  const raw=e&&e.postData&&e.postData.contents;
  if(!key||key.length<32||typeof raw!=='string'||raw.length>5400000)return reply({ok:false});
  const {stamp,id,xlsx,sig}=JSON.parse(raw);
  if(typeof stamp!=='string'||!/^\d{13}$/.test(stamp)||Math.abs(Date.now()-Number(stamp))>300000||
   typeof id!=='string'||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)||
   typeof xlsx!=='string'||!/^UEsDB[A-Za-z0-9+/=]+$/.test(xlsx)||typeof sig!=='string'||sig.length!==44)return reply({ok:false});
  const expected=Utilities.base64Encode(Utilities.computeHmacSha256Signature(stamp+'.'+id+'.'+xlsx,key));
  let wrong=0;for(let i=0;i<expected.length;i++)wrong|=expected.charCodeAt(i)^sig.charCodeAt(i);
  if(wrong)return reply({ok:false});
  const lock=LockService.getScriptLock();if(!lock.tryLock(5000))return reply({ok:false});
  try{
   const folder=DriveApp.getFolderById(EXPORT_FOLDER_ID);
   const name='Lampang-Lit-Up-'+Utilities.formatDate(new Date(Number(stamp)),'Asia/Bangkok','yyyyMMdd-HHmmss')+'-'+id+'.xlsx';
   const prior=folder.getFilesByName(name);
   if(prior.hasNext())return reply({ok:true,fileId:prior.next().getId()});
   const file=folder.createFile(Utilities.newBlob(Utilities.base64Decode(xlsx),MIME,name));
   return reply({ok:true,fileId:file.getId()});
  }finally{lock.releaseLock();}
 }catch{return reply({ok:false});}
}