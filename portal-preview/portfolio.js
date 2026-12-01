'use strict';
const category=['สัมมนา','ทีวีซีและโฆษณา','พรีเซนต์บริษัท','ตู้คีออส','ไลฟ์และซาวด์','ถ่ายทอดกีฬาสด'];
let posts=[
 {title:'myHyundaiCare · Motor Expo',cat:'ตู้คีออส',description:'เกมอินเทอร์แอกทีฟสำหรับตู้สัมผัสในงานแสดงรถยนต์',media:'',facebook:''},
 {title:'งานถ่ายทอดสดกีฬา · ซีเกมส์',cat:'ถ่ายทอดกีฬาสด',description:'ตัวอย่างหมวดงานถ่ายทอดสดกีฬา รอตรวจชื่อเครดิตและสื่อก่อนเผยแพร่',media:'',facebook:''}
];
const byId=id=>document.getElementById(id);
const make=(type,text)=>{const el=document.createElement(type);if(text)el.textContent=text;return el;};
function link(value,hosts){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&(!hosts||hosts.includes(u.hostname))?u.href:null;}catch{return null;}}
const videoHosts=['youtube.com','www.youtube.com','youtu.be','vimeo.com','www.vimeo.com'];
const fbHosts=['facebook.com','www.facebook.com','m.facebook.com','fb.watch'];
let cat='ทั้งหมด',format='ทุกสื่อ';
function controls(id,items,active,update){const bar=byId(id);bar.replaceChildren();for(const value of items){const b=make('button',value);b.className='pill';b.type='button';b.setAttribute('aria-pressed',String(value===active));b.onclick=()=>{update(value);for(const button of bar.children)button.setAttribute('aria-pressed',String(button===b));render();};bar.append(b);}}
function buttonLink(label,url){const a=make('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;}
function render(){const root=byId('feed');root.replaceChildren();let shown=0;for(const p of posts){const media=p.format==='ภาพนิ่ง'?link(p.media):link(p.media,videoHosts);const type=media?p.format:'';if(cat!=='ทั้งหมด'&&p.cat!==cat||format!=='ทุกสื่อ'&&type!==format)continue;
const article=make('article');article.className='post';const body=make('div');body.className='post-content';
if(type==='ภาพนิ่ง'){const fig=make('figure'),img=make('img');img.src=media;img.alt=p.alt||p.title;img.loading='lazy';img.referrerPolicy='no-referrer';fig.append(img);article.append(fig);}
const tag=make('span',p.cat);tag.className='tag';body.append(tag,make('h3',p.title),make('p',p.description));const links=make('div');links.className='post-links';
if(type==='วิดีโอ')links.append(buttonLink('ดูวิดีโอ',media));const fb=link(p.facebook,fbHosts);if(fb)links.append(buttonLink('ดูโพสต์บน Facebook',fb));
if(links.childElementCount)body.append(links);if(!media)body.append(make('small','ยังไม่ได้แนบสื่อ'));article.append(body);root.append(article);shown++;}
byId('count').textContent=shown?'แสดง '+shown+' รายการในตัวอย่าง':'ยังไม่มีผลงานในหมวดและรูปแบบนี้';}
controls('categories',['ทั้งหมด',...category],cat,v=>cat=v);
controls('formats',['ทุกสื่อ','ภาพนิ่ง','วิดีโอ'],format,v=>format=v);
render();
fetch('./portfolio-data.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(data=>{
 if(!data||!Array.isArray(data.posts))return;
 posts=data.posts.slice(0,200).filter(p=>p&&typeof p.title==='string'&&typeof p.description==='string'&&category.includes(p.cat)&&['ภาพนิ่ง','วิดีโอ'].includes(p.format));
 const cover=link(data.cover);if(cover){const img=byId('cover-art');img.referrerPolicy='no-referrer';img.src=cover;img.hidden=false;}
 render();
}).catch(()=>{});
