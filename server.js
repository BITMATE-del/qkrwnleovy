import http from 'node:http';
import {readFile,writeFile,mkdir,rename,stat} from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const port=Number(process.env.PORT||3000);
const root=path.resolve(process.env.DATA_DIR||'/data');
const initialAuth={salt:'f2f0caa8f34dfafd87fbc1e13b4ca532',hash:'06ce779da3e4947748f7076680999f430f8c0bf471c0fbd4d89bf1095d519a6bf6ed78d478591dd8236c278a8d6bb168530a1d56fca6d8e7de747fcee8b61cbf'};
let secret=process.env.SESSION_SECRET||'';
const dbPath=path.join(root,'westview-config.json');
const authPath=path.join(root,'admin-auth.json');
const adminHTML=await readFile(new URL('./admin.html',import.meta.url));
const fallback=await readFile(new URL('./index.html',import.meta.url));
const mediaTypes={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.gif':'image/gif','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf','.otf':'font/otf','.mp4':'video/mp4','.webm':'video/webm','.ico':'image/x-icon','.pdf':'application/pdf'};
const westviewTeamSeed=[{"name":"주동준","role":"본부장","bio":"","photo":"/assets/team/ju-dongjun.webp"},{"name":"김정환","role":"부장","bio":"","photo":"/assets/team/kim-junghwan.webp"},{"name":"장현우","role":"부장","bio":"","photo":"/assets/team/jang-hyunwoo.webp"},{"name":"황금민","role":"부장","bio":"","photo":"/assets/team/hwang-geummin.webp"},{"name":"박기범","role":"과장","bio":"","photo":"/assets/team/park-gibeom.webp"},{"name":"김동규","role":"팀장","bio":"","photo":"/assets/team/kim-donggyu.webp"},{"name":"김민종","role":"팀장","bio":"","photo":"/assets/team/kim-minjong.webp"},{"name":"김영진","role":"팀장","bio":"","photo":"/assets/team/kim-youngjin.webp"},{"name":"최두연","role":"팀장","bio":"","photo":"/assets/team/choi-duyeon.webp"},{"name":"현수인","role":"팀장","bio":"","photo":"/assets/team/hyun-suin.webp"}];
const westviewAdditionalTeam=[{"name":"양학선","role":"팀장","bio":"","photo":"/assets/team/yang-hakseon.webp"},{"name":"김인호","role":"팀장","bio":"","photo":"/assets/team/kim-inho.webp"},{"name":"김진석","role":"팀장","bio":"","photo":"/assets/team/kim-jinseok.webp"},{"name":"이재성","role":"팀장","bio":"","photo":"/assets/team/lee-jaeseong.webp"}];
const footerDefaults={
 siteTitle:'Site',
 links:[
  {label:'Company',href:'/kor/company/'},
  {label:'Team',href:'/kor/team/'},
  {label:'Portfolio',href:'/kor/portfolio/'},
  {label:'IR',href:'/kor/ir-news/'}
 ],
 seoul:{title:'Seoul',addressKo:'서울특별시 강남구 테헤란로 512 신안빌딩 13층',addressEn:'13F, 512 Teheran-ro, Gangnam-gu, Seoul, Republic of Korea',phone:'+82 2 3467 0500',email:'lbadmin@lbinvestment.com'},
 copyright:'© 2026. 웨스트뷰파트너스',
 language:{label:'ENG',href:'/eng/'}
};
const defaults={
 brand:{name:'WESTVIEW PARTNERS',korean:'웨스트뷰파트너스',description:'Investment & Growth Partners',accent:'#06477f',logo:'/assets/westview-logo.svg'},
 home:{headline:'Investing in the Future',subtitle:'Westview Partners',buttonText:'Discover More',buttonHref:'#about',image:'',videoUrl:''},
 company:{about:'',address:'',phone:'',email:'',footer:'© Westview Partners. All rights reserved.',affiliation:''},
 people:[...westviewTeamSeed,...westviewAdditionalTeam],sections:[{title:'About Westview Partners',body:''}],footer:structuredClone(footerDefaults),irPosts:[]
};
let config=structuredClone(defaults), pwHash=initialAuth.hash, pwSalt=initialAuth.salt;
const attempts=new Map();
const json=(res,status,value,extra={})=>{res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff',...extra});res.end(JSON.stringify(value))};
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const load=async()=>{await mkdir(root,{recursive:true});await mkdir(path.join(root,'uploads'),{recursive:true});
 if(!secret){try{secret=(await readFile(path.join(root,'session-secret'),'utf8')).trim()}catch{secret=crypto.randomBytes(48).toString('hex');await writeFile(path.join(root,'session-secret'),secret,{mode:0o600})}}
 try{const x=JSON.parse(await readFile(dbPath,'utf8'));config=normalize(x)}catch(e){if(e.code!=='ENOENT')console.error('Config load:',e.message)}
 try{const a=JSON.parse(await readFile(authPath,'utf8'));pwHash=a.hash;pwSalt=a.salt}catch(e){if(e.code!=='ENOENT')console.error('Auth load:',e.message)}
};
const normalize=x=>{
 const clean=(v,n=1000)=>String(v??'').slice(0,n);
 const url=v=>{const s=clean(v,2048);return s.startsWith('/uploads/')||s.startsWith('/assets/team/')||s==='/assets/westview-logo.svg'||/^https:\/\//.test(s)?s:''};
 const footerHref=v=>{const h=clean(v,400).trim();return /^\/(?!\/)[a-zA-Z0-9/_#?=&.%-]*$/.test(h)||/^https:\/\/[a-zA-Z0-9.-]+(?:\/[a-zA-Z0-9/_#?=&.%-]*)?$/.test(h)?h:'#'};
 const color=v=>/^#[0-9a-f]{6}$/i.test(v)?v:'#1b3446';
 return {
 brand:{name:clean(x?.brand?.name,100),korean:clean(x?.brand?.korean,100),description:clean(x?.brand?.description,500),accent:color(x?.brand?.accent),logo:url(x?.brand?.logo)||'/assets/westview-logo.svg'},
 home:{headline:clean(x?.home?.headline,250),subtitle:clean(x?.home?.subtitle,1000),buttonText:clean(x?.home?.buttonText,60),buttonHref:clean(x?.home?.buttonHref,200),image:url(x?.home?.image),videoUrl:url(x?.home?.videoUrl)},
 company:Object.fromEntries(['about','address','phone','email','footer','affiliation'].map(k=>[k,clean(x?.company?.[k],3000)])),
 people:(Array.isArray(x?.people)?x.people:[]).slice(0,120).map(p=>({name:clean(p.name,100),role:clean(p.role,100),bio:clean(p.bio,2500),photo:url(p.photo)})),
 sections:(Array.isArray(x?.sections)?x.sections:[]).slice(0,40).map(s=>({title:clean(s.title,160),body:clean(s.body,10000)})),
 irPosts:(Array.isArray(x?.irPosts)?x.irPosts:[]).slice(0,500).map(p=>{
   const date=String(p.date||'');
   const validDate=/^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date+'T00:00:00Z')) && new Date(date+'T00:00:00Z').toISOString().slice(0,10)===date;
   const category=['보도자료','IR 자료','전자공고'].includes(p.category)?p.category:'보도자료';
   const link=String(p.sourceUrl||'').trim();
   return {id:/^[a-zA-Z0-9_-]{5,80}$/.test(String(p.id||''))?p.id:crypto.randomUUID(),
     title:clean(p.title,250),category,date:validDate?date:'',body:clean(p.body,20000),
     sourceUrl:(/^https:\/\/[a-zA-Z0-9.-]+(?:[/:?#][^\s"'<>]*)?$/.test(link)?link:'')
   };
 }).filter(p=>p.title&&p.date),
 footer:{
 siteTitle:clean(x?.footer?.siteTitle??footerDefaults.siteTitle,100),
 links:footerDefaults.links.map((row,i)=>({label:clean(x?.footer?.links?.[i]?.label??row.label,100),href:footerHref(x?.footer?.links?.[i]?.href??row.href)})),
 seoul:{
  title:clean(x?.footer?.seoul?.title??footerDefaults.seoul.title,100),
  addressKo:clean(x?.footer?.seoul?.addressKo??footerDefaults.seoul.addressKo,1000),
  addressEn:clean(x?.footer?.seoul?.addressEn??footerDefaults.seoul.addressEn,1000),
  phone:clean(x?.footer?.seoul?.phone??footerDefaults.seoul.phone,100),
  email:clean(x?.footer?.seoul?.email??footerDefaults.seoul.email,150)
 },
 copyright:clean(x?.footer?.copyright??footerDefaults.copyright,300),
 language:{label:clean(x?.footer?.language?.label??footerDefaults.language.label,60),href:footerHref(x?.footer?.language?.href??footerDefaults.language.href)}
}
 }};
const writeSafe=async(file,contents)=>{let tmp=file+'.'+crypto.randomBytes(6).toString('hex')+'.tmp';await writeFile(tmp,contents,{mode:0o600});await rename(tmp,file)};
const sign=payload=>crypto.createHmac('sha256',secret).update(payload).digest('base64url');
const valid=req=>{if(!secret)return false;let token=(req.headers.cookie||'').match(/(?:^|;\s*)wv_session=([^;]+)/)?.[1];if(!token)return false;let [body,sig]=token.split('.');if(!body||!sig||sign(body)!==sig)return false;try{let p=JSON.parse(Buffer.from(body,'base64url').toString());return p.exp>Date.now()&&p.tag==='westview-admin'}catch{return false}};
const session=()=>{const body=Buffer.from(JSON.stringify({tag:'westview-admin',exp:Date.now()+12*3600*1000})).toString('base64url');return body+'.'+sign(body)};
const cookie=(token,req)=>'wv_session='+token+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=43200'+((req.headers['x-forwarded-proto']==='https'||req.socket.encrypted)?'; Secure':'');
const passwordHash=(p,s)=>crypto.scryptSync(p,s,64).toString('hex');
const verify=p=>{if(pwHash&&pwSalt){let x=Buffer.from(passwordHash(p,pwSalt),'hex'),y=Buffer.from(pwHash,'hex');return x.length===y.length&&crypto.timingSafeEqual(x,y)}return false};
const readBody=async(req,limit=6*1024*1024)=>{let bytes=0,chunks=[];for await(const x of req){bytes+=x.length;if(bytes>limit)throw Error('요청 크기 초과');chunks.push(x)}return JSON.parse(Buffer.concat(chunks).toString()||'{}')};
const sameOrigin=req=>{const o=req.headers.origin;if(!o)return false;try{const u=new URL(o),host=req.headers['x-forwarded-host']||req.headers.host;return u.host===host&&['https:','http:'].includes(u.protocol)}catch{return false}};
const bytes=(str)=>Buffer.byteLength(str,'utf8');
const view=()=>{const c=config,brand=escape(c.brand.name),accent=escape(c.brand.accent);
 const image=c.home.image?'background-image:linear-gradient(90deg,#0a1823aa,#0a182377),url('+JSON.stringify(c.home.image)+')':'';
 const media=c.home.videoUrl?'<video autoplay muted loop playsinline class="back"><source src="'+escape(c.home.videoUrl)+'"></video>':'';
 const logo='<img src="'+escape(c.brand.logo||'/assets/westview-logo.svg')+'" alt="Westview Partners" style="width:clamp(150px,19vw,224px);max-height:58px;object-fit:contain;display:block">';
 return '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+brand+'</title><link rel="icon" type="image/svg+xml" href="/assets/westview-logo.svg"><meta property="og:image" content="/assets/westview-logo.svg"><style>:root{font-family:Arial,sans-serif;color:#101c24;--accent:'+accent+'}*{box-sizing:border-box}body{margin:0}header{background:white;position:sticky;top:0;z-index:20;border-bottom:1px solid #e6e6e6}nav{max-width:1220px;margin:auto;height:74px;display:flex;align-items:center;justify-content:space-between;padding:0 24px}nav a{color:inherit;text-decoration:none}nav b{font-size:21px}nav .menu{display:flex;gap:25px;font-size:14px}.hero{min-height:78vh;display:flex;align-items:center;position:relative;background:linear-gradient(110deg,#102633,#365769);background-size:cover;background-position:center;'+image+';color:#fff;overflow:hidden}.back{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.overlay{position:absolute;inset:0;background:#0a1e30a8}.container{max-width:1220px;padding:80px 24px;margin:auto;width:100%;position:relative}.hero h1{font-size:clamp(48px,8vw,115px);line-height:1.07;max-width:1000px;letter-spacing:-.055em;white-space:pre-line}.hero p{font-size:22px}.action{display:inline-block;border:1px solid white;padding:14px 24px;color:white;text-decoration:none;margin-top:28px}.section{max-width:1220px;margin:auto;padding:110px 24px}.section h2{font-size:clamp(35px,5vw,68px);letter-spacing:-.04em}.section p{white-space:pre-line;line-height:1.9;color:#48535b}.team{display:grid;grid-template-columns:repeat(3,1fr);gap:30px}.person img{width:100%;aspect-ratio:4/5;object-fit:cover;background:#e7ebee}.person h3{font-size:26px;margin:14px 0 5px}.person p{margin:6px 0}.details{background:#f3f5f5}.details p{margin:12px 0}footer{background:#13242f;color:#d6dfe3;padding:45px 24px;font-size:13px;white-space:pre-line}.footer{max-width:1172px;margin:auto}@media(max-width:750px){nav .menu{gap:12px;font-size:12px}.team{grid-template-columns:1fr 1fr}.section{padding:65px 20px}.hero{min-height:65vh}.hero p{font-size:17px}}@media(max-width:470px){.team{grid-template-columns:1fr}nav .menu a:nth-child(2){display:none}}</style></head><body><header><nav><a href="/" aria-label="홈"><b>'+logo+'</b></a><div class="menu"><a href="#about">Company</a><a href="#team">Team</a></div></nav></header><main><div class="hero">'+media+(media?'<div class="overlay"></div>':'')+'<div class="container"><h1>'+escape(c.home.headline)+'</h1><p>'+escape(c.home.subtitle)+'</p><a class="action" href="'+escape(c.home.buttonHref||'#about')+'">'+escape(c.home.buttonText||'Learn More')+'</a></div></div><section class="section" id="about"><h2>Company</h2><p>'+escape(c.company.about)+'</p></section>'+c.sections.map(s=>'<section class="section"><h2>'+escape(s.title)+'</h2><p>'+escape(s.body)+'</p></section>').join('')+'<section class="section" id="team"><h2>Our Team</h2><div class="team">'+c.people.map(p=>'<article class="person">'+(p.photo?'<img src="'+escape(p.photo)+'" alt="'+escape(p.name)+'">':'')+'<h3>'+escape(p.name)+'</h3><p><strong>'+escape(p.role)+'</strong></p><p>'+escape(p.bio)+'</p></article>').join('')+'</div></section><section class="details" id="contact"><div class="section"><h2>Contact</h2><p>'+escape(c.company.address)+'</p><p>'+escape(c.company.phone)+'</p><p>'+escape(c.company.email)+'</p></div></section></main><footer><div class="footer">'+escape(c.company.footer)+'\n'+escape(c.company.affiliation)+'</div></footer></body></html>';
};
const roots=[path.resolve('public/lbinvestment.com'),path.resolve('public')];
const serveStatic=async(req,res,url)=>{
 for(const baseRoot of roots){let base=path.resolve(baseRoot,'.'+url);if(!base.startsWith(baseRoot+path.sep)&&base!==baseRoot)continue;
 for(let file of [base,path.join(base,'index.html'),base+'.html'])try{let s=await stat(file);if(!s.isFile())continue;let data=await readFile(file);res.writeHead(200,{'content-type':mediaTypes[path.extname(file).toLowerCase()]||'application/octet-stream'});res.end(data);return true}catch{}
 }return false
};


// One-time migration: replace the imported LB team list with the 10 supplied Westview profiles.
// Store the marker on the persistent volume; all subsequent admin edits are preserved.
try {
 await readFile(path.join(root,'westview-team-v1.done'),'utf8');
} catch (err) {
 if(err.code!=='ENOENT')throw err;
 config.people=structuredClone(westviewTeamSeed);
 await writeSafe(dbPath,JSON.stringify(config,null,2));
 await writeSafe(path.join(root,'westview-team-v1.done'),'2026-12-18');
}


// Add requested four team members once, preserving prior user/admin edits.
try {
 await readFile(path.join(root,'westview-team-v3-four-added.done'),'utf8');
} catch (err) {
 if(err.code!=='ENOENT')throw err;
 const present=new Set((config.people||[]).map(x=>x.name));
 for(const p of westviewAdditionalTeam)if(!present.has(p.name))config.people.push(structuredClone(p));
 await writeSafe(dbPath,JSON.stringify(config,null,2));
 await writeSafe(path.join(root,'westview-team-v3-four-added.done'),new Date().toISOString());
}

// Repair previously discarded local team image paths without overwriting custom admin images.
try {
 await readFile(path.join(root,'westview-photo-fix-v2.done'),'utf8');
} catch (err) {
 if(err.code!=='ENOENT')throw err;
 let corrected=0;
 for(const person of config.people||[]){
  const original=westviewTeamSeed.find(p=>p.name===person.name);
  if(original && !person.photo){person.photo=original.photo;corrected++}
 }
 if(corrected)await writeSafe(dbPath,JSON.stringify(config,null,2));
 await writeSafe(path.join(root,'westview-photo-fix-v2.done'),String(corrected));
}

const renderWestviewTeam=()=>{
 const people=[...(config.people||[])];
 const logo=escape(config.brand?.logo||'/assets/westview-logo.svg');
 const cards=people.map((p,i)=>'<article class="member"><div class="portrait">'+(p.photo?'<img src="'+escape(p.photo)+'" alt="'+escape(p.name)+' '+escape(p.role)+'" loading="'+(i<3?'eager':'lazy')+'">':'<div class="placeholder">WESTVIEW</div>')+'</div><div class="member-meta"><strong>'+escape(p.name)+'</strong><span>'+escape(p.role)+'</span></div>'+(p.bio?'<p>'+escape(p.bio)+'</p>':'')+'</article>').join('');
 return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Team | WESTVIEW PARTNERS</title><link rel="icon" type="image/svg+xml" href="/assets/westview-logo.svg"><style>
 *{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;color:#171717;font-family:Arial,'Noto Sans KR',sans-serif;background:white}
 a{text-decoration:none;color:inherit}header{position:sticky;top:0;background:#fff;z-index:10;border-bottom:1px solid #eee}
 nav{max-width:1360px;min-height:88px;padding:14px 30px;margin:auto;display:flex;align-items:center;justify-content:space-between;gap:18px}nav img{width:230px;max-width:40vw;object-fit:contain}nav .menu{display:flex;gap:29px;font-size:15px;font-weight:600}
 .wrap{max-width:1280px;margin:auto;padding:0 34px}.intro{padding-top:110px;padding-bottom:90px}.eyebrow{color:#09467a;font-size:14px;font-weight:bold;letter-spacing:.12em}.intro h1{font-size:clamp(66px,9vw,128px);line-height:1;letter-spacing:-.065em;margin:18px 0 26px;font-weight:700}.intro p{font-size:clamp(19px,2.2vw,28px);color:#676767;margin:0}
 .ribbon{background:#f7f8fa;border-top:1px solid #eee;border-bottom:1px solid #eee;padding:22px 0;color:#0a477c;font-weight:600;letter-spacing:.07em}
 .directory{padding-top:80px;padding-bottom:120px}.team-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));column-gap:32px;row-gap:74px}
 .member{min-width:0}.portrait{background:#f2f3f5;aspect-ratio:4/4.7;overflow:hidden}.portrait img{width:100%;height:100%;object-fit:cover;object-position:center 20%;display:block}.placeholder{display:flex;align-items:center;justify-content:center;height:100%;color:#9eacb9;letter-spacing:.2em}.member-meta{display:flex;align-items:baseline;gap:12px;border-bottom:1px solid #ddd;padding:20px 0 14px}.member-meta strong{font-size:28px}.member-meta span{font-size:16px;color:#666}.member p{font-size:15px;line-height:1.7;color:#5c5c5c}
 footer{background:#172530;color:#c5cdd3;padding:60px 34px;font-size:13px}footer>div{max-width:1212px;margin:auto}footer img{width:180px;background:#fff;padding:4px 10px;margin-bottom:20px}
 @media(max-width:850px){.team-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:36px 20px}nav .menu{gap:13px;font-size:13px}nav img{width:190px}.intro{padding-top:70px;padding-bottom:60px}.directory{padding-top:50px;padding-bottom:70px}}
 @media(max-width:490px){.wrap{padding:0 18px}.team-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:26px 12px}.member-meta{display:block;padding:12px 0}.member-meta strong{font-size:19px}.member-meta span{display:block;font-size:13px;margin-top:6px}nav{padding:12px 16px;min-height:66px}nav img{width:120px}nav .menu{gap:8px;font-size:11px}}
 </style></head><body><header><nav><a href="/"><img src="${logo}" alt="Westview Partners"></a><div class="menu"><a href="/kor/company/">Company</a><a href="/kor/team/">Team</a><a href="/kor/portfolio/">Portfolio</a><a href="/kor/ir/">IR</a></div></nav></header><main><section class="wrap intro"><div class="eyebrow">WESTVIEW PARTNERS</div><h1>Team</h1><p>웨스트뷰파트너스의 전문가들을 소개합니다.</p></section><div class="ribbon"><div class="wrap">OUR PEOPLE</div></div><section class="wrap directory"><div class="team-grid">${cards}</div></section></main><footer><div><img src="${logo}" alt="Westview Partners"><p>${escape(config.company?.footer||'© Westview Partners')}</p></div></footer></body></html>`;
};


/**
 * Patch only the original theme's off-canvas footer markup before returning HTML.
 * This avoids late theme initialisation or browser scripts overriding admin edits.
 * Preserve the original wrappers, CSS classes, animation hooks and all non-footer UI.
 */
const renderFooterInHtml=(html, settings, logo)=>{
 const f=settings||footerDefaults;
 const esc=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
 const multiline=v=>esc(v).replace(/\r?\n/g,'<br>');
 // The visible footer is in the page body BEFORE #footer-outer and
 // #slide-out-widget-area; the latter is only the mobile off-canvas menu.
 const start=html.indexOf('<h5>Site</h5>');
 if(start<0)return html;
 let finish=html.indexOf('id="footer-outer"',start);
 if(finish<0)finish=html.indexOf('id="slide-out-widget-area"',start);
 if(finish<0)finish=html.length;
 let part=html.slice(start,finish);
 // The theme includes this navigation in the desktop footer and the mobile menu panel.
 part=part.replace(/(<h5>)Site(<\/h5>)/i,(_m,a,b)=>a+esc(f.siteTitle)+b);
 const nav=(f.links||[]).filter(x=>String(x.label||'').trim()).map(item=>
   '<li class="menu-item"><a href="'+esc(item.href||'#')+'">'+esc(item.label)+'</a></li>').join('');
 part=part.replace(/(<ul\b[^>]*id=["']menu-main_menu-2["'][^>]*>)[\s\S]*?(<\/ul>)/i,
   (_m,a,b)=>a+nav+b);
 // Office field values: modify inside the existing column only.
 const sh=part.indexOf('<h5>Seoul</h5>'),xh=part.indexOf('<h5>Shanghai</h5>',sh);
 if(sh>=0&&xh>sh){
   let before=part.slice(0,sh),office=part.slice(sh,xh),after=part.slice(xh);
   office=office.replace('<h5>Seoul</h5>','<h5>'+esc(f.seoul?.title)+'</h5>');
   office=office.replace(/(<div class="nectar-cta addkor\b[\s\S]*?<span class="text">)[\s\S]*?(<\/span>)/i,
     (_m,a,b)=>a+multiline(f.seoul?.addressKo)+b);
   office=office.replace(/(<div class="nectar-cta addeng\b[\s\S]*?<span class="text">)[\s\S]*?(<\/span>)/i,
     (_m,a,b)=>a+multiline(f.seoul?.addressEn)+b);
   // Phone & email are the two non-empty link_text anchors in this office range.
   let linkCount=0;
   office=office.replace(/(<a\b[^>]*class=["']link_text["'][^>]*>)([\s\S]*?)(<\/a>)/gi,(whole,a,_value,b)=>{
     const value=String(_value).trim();
     if(!value)return whole;
     const i=linkCount++;
     if(i===0)return a+esc(f.seoul?.phone)+b;
     if(i===1)return a+esc(f.seoul?.email)+b;
     return whole;
   });
   part=before+office+after;
 }
 // Remove the entire Shanghai office section (heading, spacing and address).
 // Stop at its own closing h6 so Seoul and the copyright row stay untouched.
 const shanghaiStart=part.indexOf('<h5>Shanghai</h5>');
 if(shanghaiStart>=0){
   const lead=part.lastIndexOf('<div class="divider-wrap height_phone_25px',shanghaiStart);
   const addressEnd=part.indexOf('</h6></div>',shanghaiStart);
   if(lead>=0&&addressEnd>shanghaiStart){
     part=part.slice(0,lead)+part.slice(addressEnd+'</h6></div>'.length);
   }else{
     part=part.replace(/<h5>Shanghai<\/h5>/,'');
     part=part.replace(/<h6>\s*<span class="text">\s*Room 5116 Raffles City,[\s\S]*?<\/h6>/,'');
   }
 }
 const copyColumn=part.indexOf('vc_col-sm-6 copy');
 if(copyColumn>=0){
   const a=part.slice(0,copyColumn),b=part.slice(copyColumn);
   part=a+b.replace(/(<div class="nectar-responsive-text[^"]*"[^>]*>\s*<p>)[\s\S]*?(<\/p>)/i,
     (_m,x,y)=>x+esc(f.copyright)+y);
 }
 const languageMenu=/<ul\b[^>]*id=["']menu-saas-pull-right-2["'][^>]*>[\s\S]*?<\/ul>/i;
 const label=String(f.language?.label??'').trim();
 part=part.replace(languageMenu,match=>{
   const open=match.slice(0,match.indexOf('>')+1);
   const link=label?'<li class="menu-item"><a href="'+esc(f.language?.href||'#')+'"><i class="nectar-menu-icon fa fa-globe" role="presentation"></i> '+esc(label)+'</a></li>':'';
   return open+link+'</ul>';
 });
 // Logo image in the off-canvas footer. Keep the same dimensions and animation.
 part=part.replace(/(<div class="img-with-aniamtion-wrap\b[\s\S]*?<img\b[^>]*)(\/?>)/i,(whole,a,b)=>{
   return a.replace(/\bdata-nectar-img-src=["'][^"']*["']/i,'data-nectar-img-src="'+esc(logo)+'"')
      .replace(/\bsrc=["'][^"']*["']/i,'src="'+esc(logo)+'"')
      .replace(/\bsrcset=["'][^"']*["']/i,'')+b;
 });
 return html.slice(0,start)+part+html.slice(finish);
};


const renderWestviewIR=(html,url)=>{
 const query=new URLSearchParams((url||'').split('?').slice(1).join('?'));
 const params={category:query.get('category')||'',page:Math.max(1,Math.min(999,Number(query.get('pageid')||'1')||1)),post:query.get('post')||''};
 const all=[...(config.irPosts||[])].sort((a,b)=>(b.date.localeCompare(a.date))||(b.id.localeCompare(a.id)));
 const allowed=['보도자료','IR 자료','전자공고'];
 const category=allowed.includes(params.category)?params.category:'';
 const list=category?all.filter(p=>p.category===category):all;
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const displayDate=d=>esc(String(d||'').replace(/-/g,'.'));
 const base='/kor/ir-news/';
 const option=(name)=>'<option value="'+esc(name)+'"'+(category===name?' selected':'')+'>'+esc(name||'전체')+'</option>';
 const select='<form class="wv-ir-categories" method="get" action="'+base+'"><label for="wv-ir-category">구분</label><select id="wv-ir-category" name="category" onchange="this.form.submit()">'+['',...allowed].map(option).join('')+'</select></form>';
 const linkItem=(cat)=>'<a class="'+(category===cat?'selected':'')+'" href="'+base+(cat?'?category='+encodeURIComponent(cat):'')+'">'+esc(cat||'전체')+'</a>';
 const filters='<div class="wv-ir-filters">'+['',...allowed].map(linkItem).join('')+'</div>';
 let content='';
 if(params.post){
   const p=all.find(x=>x.id===params.post);
   content=p?'<div class="wv-ir-detail"><p class="wv-ir-info">'+esc(p.category)+' &nbsp; '+displayDate(p.date)+'</p><h2>'+esc(p.title)+'</h2><div class="wv-ir-body">'+esc(p.body).replace(/\r?\n/g,'<br>')+'</div>'+(p.sourceUrl?'<p><a target="_blank" rel="noopener noreferrer" href="'+esc(p.sourceUrl)+'">원문 보기</a></p>':'')+'<a class="wv-ir-back" href="'+base+'">← 목록으로</a></div>'
    :'<div class="wv-ir-empty">게시물을 찾을 수 없습니다. <a href="'+base+'">목록으로</a></div>';
 }else{
   const totalPages=Math.max(1,Math.ceil(list.length/12));
   const page=Math.min(params.page,totalPages);
   const posts=list.slice((page-1)*12,page*12);
   const rows=posts.map(p=>'<tr><td class="kboard-list-uid">'+esc(p.category)+'</td><td class="kboard-list-title"><div class="kboard-mobile-contents"><span class="ca">'+esc(p.category)+'</span><span class="contents-item kboard-date">'+displayDate(p.date)+'</span></div><a href="'+base+'?post='+encodeURIComponent(p.id)+'"><div class="kboard-default-cut-strings">'+esc(p.title)+'</div></a></td><td class="kboard-list-date">'+displayDate(p.date)+'</td></tr>').join('');
   content=select+filters+'<div class="kboard-list"><table><tbody>'+ (rows||'<tr class="wv-empty-row"><td colspan="3">등록된 게시물이 없습니다.</td></tr>')+'</tbody></table></div>';
   if(totalPages>1){
     const pageItems=Array.from({length:totalPages},(_,i)=>'<li'+(i+1===page?' class="active"':'')+'><a href="'+base+'?pageid='+(i+1)+(category?'&amp;category='+encodeURIComponent(category):'')+'">'+(i+1)+'</a></li>').join('');
     content+='<div class="kboard-pagination"><ul class="kboard-pagination-pages">'+pageItems+'</ul></div>';
   }
 }
 const board='<div id="kboard-default-list" data-westview-ir="true">'+content+'</div>';
 const begin=html.indexOf('<div id="kboard-default-list">');
 const pageEndTag='<!-- 페이징 끝 -->';
 const endMarker=html.indexOf(pageEndTag,begin);
 let end=endMarker>=0?html.indexOf('</div>',endMarker+pageEndTag.length):-1;
 if(begin<0||end<0)throw Error('Unexpected IR page layout: original list not found');
 end+='</div>'.length;
 const styles='<style id="wv-ir-cms-style">'+
 '#kboard-default-list .wv-ir-categories{display:none}#kboard-default-list .wv-ir-filters{display:flex;gap:20px;flex-wrap:wrap;margin:0 0 25px}'+
 '#kboard-default-list .wv-ir-filters a{font-size:14px;color:#506671;text-decoration:none}#kboard-default-list .wv-ir-filters a.selected{text-decoration:underline;font-weight:700}'+
 '#kboard-default-list .wv-empty-row td{text-align:center;padding:55px 15px!important;color:#677780}'+
 '#kboard-default-list .wv-ir-detail h2{font-size:27px;margin:20px 0 25px}#kboard-default-list .wv-ir-detail{border-top:1px solid #506671;padding:26px 4px}'+
 '#kboard-default-list .wv-ir-info{font-size:14px;color:#6c7d83}#kboard-default-list .wv-ir-body{line-height:1.9;white-space:normal;min-height:180px;overflow-wrap:anywhere}'+
 '#kboard-default-list .wv-ir-back{display:inline-block;margin-top:35px;border:1px solid #506671;padding:12px 20px;color:#506671}'+
 '@media(max-width:700px){#kboard-default-list .wv-ir-filters{gap:12px}#kboard-default-list .wv-ir-filters a{font-size:12px}#kboard-default-list .wv-ir-categories{display:block!important;margin-bottom:15px}#kboard-default-list .wv-ir-categories label{display:none}#kboard-default-list .wv-ir-categories select{border:1px solid #ccd4d7;padding:9px;width:100%}#kboard-default-list .wv-ir-detail h2{font-size:21px}}'+
 '</style>';
 const result=html.slice(0,begin)+board+html.slice(end);
 return result.replace(/<head[^>]*>/i,tag=>tag+styles);
};

const referenceSkin=async(req,res,url)=>{
 const requestPath=(url==='/'||url==='/index.html')?'/kor/':(['/kor/ir/','/kor/ir'].includes(url)?'/kor/ir-news/':url);
 const target=new URL(requestPath+(req.url?.includes('?')?'?'+req.url.split('?').slice(1).join('?'):''),'https://lbinvestment.com');
 try{
  const upstream=await fetch(target,{headers:{'user-agent':'Mozilla/5.0 (compatible; WestviewPartnersAuthorizedSite/1.0)','accept':req.headers.accept||'*/*','accept-language':req.headers['accept-language']||'ko-KR,ko;q=0.9','accept-encoding':'identity'},redirect:'follow',signal:AbortSignal.timeout(18000)});
  const contentType=upstream.headers.get('content-type')||'application/octet-stream';
  let data=Buffer.from(await upstream.arrayBuffer());
  if(contentType.includes('text/html')){
   let html=data.toString('utf8');
   // Replace the entire inherited KBoard list/details with Westview's independent CMS.
   if(['/kor/ir-news/','/kor/ir-news','/kor/ir/','/kor/ir'].includes(requestPath))html=renderWestviewIR(html,req.url||'');
   // Keep all reference CSS/JS/media, and route page navigation through Westview domain.
   html=html.split('https://lbinvestment.com').join('').split('http://lbinvestment.com').join('').split('https://www.lbinvestment.com').join('');
   if(url==='/'||url==='/index.html')html=html.replace(/<head[^>]*>/i,match=>match+'<base href="/kor/">');

   // Preserve the existing native modal design/close actions, but replace its
   // three original LB notice paragraphs with the two approved Westview paragraphs.
   html=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,original=>{
     if(!original.includes('lb-impersonation-notice-hidden-day-v1'))return original;
     const paragraphs=[
       '최근 웨스트뷰파트너스의 상호를 도용하거나 웨스트뷰파트너스 임직원을 사칭하며 각종 정보제공 채널(인스타그램, 텔레그램 등)을 통해 투자정보 제공 및 투자를 권유하는 행위가 발생하고 있습니다.',
       '위와 관련된 피해에 대해서는 당사는 책임지지 않음을 알려드리며, 당사의 상호를 도용하거나 당사 임직원 사칭이 의심되는 경우 고객센터에 확인해주시기 바랍니다.'
     ];
     let count=0;
     let updated=original.replace(/'<p>[^']*<\/p>'\s*\+/g,()=>{
       const index=count++;
       return index<paragraphs.length?"'<p>"+paragraphs[index]+"</p>' +":'';
     });
     if(count!==3)throw Error('Unexpected original impersonation notice paragraphs: '+count);
     updated=updated.replaceAll('lb-impersonation-notice-hidden-day-v1','westview-impersonation-notice-hidden-day-v2');
     updated=updated.replaceAll('LB인베스트먼트 및 임직원 사칭 주의 안내','웨스트뷰파트너스 및 임직원 사칭 주의 안내');
     updated=updated.replaceAll('alt="LBInvestment"','alt="Westview Partners"');
     return updated;
   });

   // Rewrite the original WordPress logo at the HTML-source level, before any lazy loading.
   // These exact original assets are branding only, not company portfolio images.
   const brandLogo=config.brand?.logo||'/assets/westview-logo.svg';
   for(const oldAsset of [
     '/wp-content/uploads/2024/02/logo.png',
     '/wp-content/uploads/2024/03/cropped-lbp-100x100.png',
     '/wp-content/uploads/2024/03/cropped-lbp-300x300.png',
     '/wp-content/uploads/2024/03/lb2.png',
     '/wp-content/uploads/2024/03/lb2-300x103.png',
     '/wp-content/uploads/2024/03/lb2-768x263.png'
   ])html=html.split(oldAsset).join(brandLogo);
   // Link rel=icon / touch icon may come from WordPress as well.
   html=html.replace(/<link[^>]+rel=['"](?:icon|apple-touch-icon|shortcut icon)['"][^>]*>/gi,'');
   html=html.replace(/<meta[^>]+name=['"]msapplication-TileImage['"][^>]*>/gi,'');
   html=html.replace(/<head[^>]*>/i,head=>head+
     '<link rel="icon" type="image/svg+xml" href="'+brandLogo+'">'+
     '<link rel="apple-touch-icon" href="'+brandLogo+'">'+
     '<meta name="msapplication-TileImage" content="'+brandLogo+'">');

   // Apply Westview metadata at response time, so browser tabs, search engines and link
   // preview crawlers all see the correct brand without waiting for client JavaScript.
   const publicOrigin='https://westviewpartners.co.kr';
   const pagePath=(url==='/'||url==='/index.html')?'/':url;
   const absolutePage=publicOrigin+pagePath;
   const pageLabels=[
     ['team','Team'],['portfolio','Portfolio'],['company','Company'],
     ['ir-news','IR'],['ir','IR'],['contact','Contact']
   ];
   const segment=pagePath.toLowerCase().split('/').filter(Boolean);
   const section=pageLabels.find(x=>segment.includes(x[0]))?.[1]||'Home';
   const brandName=String(config.brand?.korean||'웨스트뷰파트너스');
   const seoTitle=(section==='Home'?brandName:section+' | '+brandName);
   const seoDescription=brandName+' 공식 홈페이지. 회사 소개, 팀, 포트폴리오 및 소식을 확인하세요.';
   const ogImage=publicOrigin+'/assets/westview-og.png';
   const encodeHtml=v=>String(v).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
   // Strip inherited WP/SEO tags rather than leaving conflicting original values.
   html=html.replace(/<title\b[^>]*>[\s\S]*?<\/title>/gi,'');
   html=html.replace(/<meta\b[^>]*>/gi,tag=>{
     if(/(?:name|property)\s*=\s*['"](?:description|og:(?:title|description|image|image:secure_url|url|site_name|type)|twitter:(?:title|description|image|card))['"]/i.test(tag))return '';
     if(/name\s*=\s*['"](?:msapplication-TileImage|application-name|apple-mobile-web-app-title)['"]/i.test(tag))return '';
     return tag;
   });
   html=html.replace(/<link\b[^>]*>/gi,tag=>/rel\s*=\s*['"]canonical['"]/i.test(tag)?'':tag);
   const headMetadata=[
     '<title>'+encodeHtml(seoTitle)+'</title>',
     '<meta name="description" content="'+encodeHtml(seoDescription)+'">',
     '<meta name="application-name" content="'+encodeHtml(brandName)+'">',
     '<meta name="apple-mobile-web-app-title" content="'+encodeHtml(brandName)+'">',
     '<link rel="canonical" href="'+encodeHtml(absolutePage)+'">',
     '<meta property="og:type" content="website">',
     '<meta property="og:site_name" content="'+encodeHtml(brandName)+'">',
     '<meta property="og:title" content="'+encodeHtml(seoTitle)+'">',
     '<meta property="og:description" content="'+encodeHtml(seoDescription)+'">',
     '<meta property="og:url" content="'+encodeHtml(absolutePage)+'">',
     '<meta property="og:image" content="'+encodeHtml(ogImage)+'">',
     '<meta property="og:image:secure_url" content="'+encodeHtml(ogImage)+'">',
     '<meta name="twitter:card" content="summary_large_image">',
     '<meta name="twitter:title" content="'+encodeHtml(seoTitle)+'">',
     '<meta name="twitter:description" content="'+encodeHtml(seoDescription)+'">',
     '<meta name="twitter:image" content="'+encodeHtml(ogImage)+'">'
   ].join('');
   html=html.replace(/<head[^>]*>/i,head=>head+headMetadata);

   // Keep the approved site layout; only suppress inaccessible Vimeo media.
   // CSS prevents the Vimeo error screen from flashing before JS runs.
   const vimeoCSS='<style id="westview-hide-vimeo">iframe[src*="player.vimeo.com"],iframe[data-src*="player.vimeo.com"]{display:none!important;visibility:hidden!important}</style>';
   html=html.replace(/<head[^>]*>/i,head=>head+vimeoCSS);
   const hideVimeo=`<script id="westview-remove-vimeo">
    (() => {
      function clearBrokenVideos() {
        document.querySelectorAll('iframe[src*="player.vimeo.com"],iframe[data-src*="player.vimeo.com"]').forEach(frame => {
          const widget=frame.closest('.elementor-widget-video,.video-wrap,.video-container,.video-box,.vimeo-wrap,.vimeo-container,.video-area,.video-section');
          if(widget) { widget.remove(); return; }
          let box=frame.parentElement;
          while(box && box!==document.body && !['MAIN','SECTION','ARTICLE'].includes(box.tagName)){
            const nonMedia=Array.from(box.children).filter(el=>el!==frame && !['SCRIPT','STYLE','NOSCRIPT'].includes(el.tagName) && !el.contains(frame));
            if(nonMedia.length || (box.textContent||'').trim().length>0)break;
            const next=box.parentElement;
            if(next && Array.from(next.children).filter(el=>el!==box && !['SCRIPT','STYLE','NOSCRIPT'].includes(el.tagName)).length>0) {box.remove();return;}
            box=next;
          }
          frame.remove();
        });
      }
      if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',clearBrokenVideos,{once:true});
      else clearBrokenVideos();
      const observer=new MutationObserver(clearBrokenVideos);
      observer.observe(document.documentElement,{subtree:true,childList:true});
    })();
   </script>`;
   html=html.includes('</body>')?html.replace('</body>',hideVimeo+'</body>'):html+hideVimeo;
   if(requestPath==='/kor/team/'||requestPath==='/kor/team'){
    // The reference includes separate desktop and mobile CEO/vice-chairman rows.
    // Remove every legacy executive row at the HTML source, not by a desktop-only selector.
    // Leave the Team heading above them and the regular employee grid below intact.
    const firstLegacy=html.indexOf('>박기호</h2>');
    const teamGrid=html.search(/<div id="[^"]+"[^>]*class="[^"]*full-width-content[^"]*team11[^"]*"/);
    if(firstLegacy!==-1&&teamGrid>firstLegacy){
      const executiveStart=html.lastIndexOf('<div id="team1"',firstLegacy);
      if(executiveStart!==-1)html=html.slice(0,executiveStart)+html.slice(teamGrid);
    }
    // Defense against stale cached markup or markup variations.
    html=html.replace(/<div id="fws_6b24dc1e40b40"[\s\S]*?(?=<div id="fws_6b24dc1e42ab2")/,'');
   }
   if(requestPath==='/kor/team/'||requestPath==='/kor/team'){
    const teamPeople=JSON.stringify(config.people||[]).replace(/</g,'\\u003c');
    const teamScript=`<script id="westview-team-data-only">
    (() => {
     const people=${teamPeople};
     const adapt=()=>{
       // Keep the original WordPress/WPBakery/SALIENT team page and all its classes and animations.
       // Remove only the CEO / Vice Chairman profile sections, not the Team heading or site framework.
       for(const name of ['박기호','구본천']){
         document.querySelectorAll('h2.fpm').forEach(h=>{
           if(h.textContent.trim()!==name)return;
           const row=h.closest('.wpb_row.full-width-content');
           if(row)row.remove();
         });
       }
       const originals=['안근영','박중건','채두석','구중회','오승윤','김민성','오성인','이충일','장홍석','최현중','강동철','김기헌','박지형','신승희','정성욱','정성원','정재영','최재훈','홍충수','정민식','윤성민','이수정','이승희','허강우','김명의','김영준','박기원'];
       const cards=[];
       for(const name of originals){
         const h=Array.from(document.querySelectorAll('h2.fpm')).find(x=>x.textContent.trim()===name);
         if(!h)continue;
         const col=h.closest('.vc_col-sm-4');
         if(col&&!cards.includes(col))cards.push(col);
       }
       cards.forEach((col,i)=>{
         if(i>=people.length){col.remove();return;}
         const p=people[i],heading=col.querySelector('h2.fpm'),role=col.querySelector('h3.fpm');
         if(heading)heading.textContent=p.name;
         if(role)role.textContent=p.role;
         const box=col.querySelector('.nectar-fancy-box');
         if(box){
           const bg=box.querySelector('.box-bg');
           if(bg&&p.photo){
             bg.setAttribute('data-nectar-img-src',p.photo);
             bg.style.setProperty('background-image','url("'+p.photo.replaceAll('"','')+'")','important');
             bg.style.backgroundPosition='center top';
             bg.style.backgroundSize='cover';
           }
           box.querySelectorAll('.heading-wrap h6.ceo').forEach(el=>el.remove());
           box.querySelectorAll('.heading-wrap ul').forEach(ul=>{ul.innerHTML=p.bio?'<li></li>':'';if(p.bio)ul.firstElementChild.textContent=p.bio;});
           box.querySelectorAll('img').forEach(img=>{if(p.photo){img.src=p.photo;img.removeAttribute('srcset')}});
         }
       });
       // Preserve the original three-column layout; remove rows that no longer have any people.
       document.querySelectorAll('.wpb_row.full-width-content').forEach(row=>{
         if(row.querySelector('.team-position-title')&&!row.querySelector('.vc_col-sm-4 h2.fpm')&&!row.querySelector('h1.fpr'))row.remove();
       });
       document.querySelectorAll('h1.fpm').forEach(h=>{if(h.textContent.trim()==='LB Investment')h.textContent='WESTVIEW PARTNERS'});
     };
     if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',adapt,{once:true});else adapt();
    })();
    </script>`;
    html=html.includes('</body>')?html.replace('</body>',teamScript+'</body>'):html+teamScript;
   }
   if(requestPath==='/kor/portfolio/'||requestPath==='/kor/portfolio'){
     const wvCompanies=[["케이뱅크","kbank-refined.svg"],["그린광학","green-optics-refined.svg"],["다비오","dabeeo-refined.svg"],["리브스메드","livsmed-refined.svg"],["마키나락스","makinarocks-refined.svg"],["브릴스","brils-refined.svg"],["빅웨이브로보틱스","bigwave-robotics-refined.svg"],["알지노믹스","rznomics-refined.svg"],["제이앤티지","jntg-refined.svg"]];
     const portfolioCss="<style id=\"wv-portfolio-adjust\">\n/* Transparent white logo wall, preserving Portfolio section/background. */\n.pormw,.menu-pormenu-container{display:none!important}\n.clients.no-carousel.four-cols{\ndisplay:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;\ncolumn-gap:34px!important;row-gap:72px!important;align-items:center!important;\nmin-height:0!important;overflow:visible!important;background:transparent!important;\npadding:12px 0 46px!important\n}\n.clients.no-carousel.four-cols:before,.clients.no-carousel.four-cols:after{display:none!important}\n.clients.no-carousel.four-cols>div:not([data-westview-item]){display:none!important}\n.clients.no-carousel.four-cols>a[data-westview-item]{\nbox-sizing:border-box!important;display:flex!important;float:none!important;\nposition:relative!important;width:100%!important;max-width:none!important;min-width:0!important;\nheight:134px!important;min-height:134px!important;margin:0!important;padding:5px 8px!important;\nborder:0!important;border-radius:0!important;outline:0!important;\nbackground:none!important;align-items:center!important;justify-content:center!important;\noverflow:visible!important;opacity:1!important;visibility:visible!important;box-shadow:none!important;\ncolor:#fff!important;text-align:center!important\n}\n.clients.no-carousel.four-cols>a[data-westview-item]:before,.clients.no-carousel.four-cols>a[data-westview-item]:after{display:none!important}\n.clients.no-carousel.four-cols>a[data-westview-item] img{\nwidth:100%!important;max-width:258px!important;height:112px!important;max-height:112px!important;\nobject-fit:contain!important;object-position:center!important;display:block!important;transform:none!important;clip-path:none!important;\nopacity:1!important;visibility:visible!important;\nfilter:none!important;mix-blend-mode:normal!important;\nborder:0!important;box-shadow:none!important;background:none!important\n}\n@media(max-width:900px){\n.clients.no-carousel.four-cols{grid-template-columns:repeat(3,minmax(0,1fr))!important;column-gap:17px!important;row-gap:57px!important}\n.clients.no-carousel.four-cols>a[data-westview-item]{height:102px!important;min-height:102px!important;padding:2px 5px!important}\n.clients.no-carousel.four-cols>a[data-westview-item] img{height:92px!important;max-height:92px!important}\n}\n@media(max-width:600px){\n.clients.no-carousel.four-cols{grid-template-columns:repeat(3,minmax(0,1fr))!important;column-gap:9px!important;row-gap:54px!important;padding:15px 0 48px!important}\n.clients.no-carousel.four-cols>a[data-westview-item]{height:83px!important;min-height:83px!important;padding:2px!important;font-size:11px!important}\n.clients.no-carousel.four-cols>a[data-westview-item] img{height:76px!important;max-height:76px!important}\n}\n\n.clients.no-carousel.four-cols>a[data-westview-item]{text-decoration:none!important;cursor:pointer!important;transition:opacity .2s ease!important}\n.clients.no-carousel.four-cols>a[data-westview-item]:hover{opacity:.78!important}\n.clients.no-carousel.four-cols>a[data-westview-item]:focus-visible{outline:2px solid #fff!important;outline-offset:6px!important}\n#wv-portfolio-dialog{border:0;border-radius:3px;padding:0;background:#75909e;color:#fff;max-width:min(92vw,720px);width:92vw;box-shadow:0 24px 90px #0005}\n#wv-portfolio-dialog::backdrop{background:rgba(0,0,0,.7)}\n#wv-portfolio-dialog .wv-dialog-inner{padding:58px 30px 38px;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:26px}\n#wv-portfolio-dialog img{max-width:85%;width:450px;height:210px;object-fit:contain}\n#wv-portfolio-dialog h2{font-size:23px;color:#fff;margin:0;font-weight:600}\n#wv-portfolio-dialog button{border:1px solid #fff;color:#fff;background:transparent;padding:10px 24px;cursor:pointer}\n@media(max-width:600px){#wv-portfolio-dialog .wv-dialog-inner{padding:35px 15px}#wv-portfolio-dialog img{height:140px}}\n</style>";
     html=html.replace(/<head[^>]*>/i,tag=>tag+portfolioCss);
     const script="<script id=\"wv-portfolio-nine\">(()=>{\nconst brands=__BRANDS__;\nconst asset=(file)=>file.endsWith(\".svg\")?\"/assets/portfolio-vector/\"+file:\"/assets/portfolio-white/\"+file;\nconst escapeHtml=s=>String(s).replace(/[&<>\"']/g,ch=>({\"&\":\"&amp;\",\"<\":\"&lt;\",\">\":\"&gt;\",'\"':\"&quot;\",\"'\":\"&#39;\"}[ch]));\nfunction init(){\n document.querySelectorAll(\".pormw\").forEach(e=>e.remove());\n const grid=document.querySelector(\".clients.no-carousel.four-cols\");\n if(!grid)return;\n grid.innerHTML=brands.map(([name,file],i)=>{\n  const link=document.createElement(\"a\");\n  link.dataset.westviewItem=\"1\";\n  link.dataset.companyIndex=String(i);\n  link.href=\"#portfolio-\"+(i+1);\n  link.setAttribute(\"aria-label\",name+\" 기업정보 보기\");\n  const img=document.createElement(\"img\");\n  img.src=asset(file);img.alt=name;img.loading=\"lazy\";\n  img.onerror=()=>{img.remove();link.textContent=name};\n  link.appendChild(img);return link.outerHTML;\n }).join(\"\");\n let dialog=document.getElementById(\"wv-portfolio-dialog\");\n if(!dialog){\n  dialog=document.createElement(\"dialog\");dialog.id=\"wv-portfolio-dialog\";\n  dialog.innerHTML='<div class=\"wv-dialog-inner\"><img alt=\"\"><h2></h2><button type=\"button\">닫기</button></div>';\n  document.body.appendChild(dialog);\n  dialog.querySelector(\"button\").addEventListener(\"click\",()=>dialog.close());\n  dialog.addEventListener(\"click\",e=>{if(e.target===dialog)dialog.close()});\n }\n grid.addEventListener(\"click\",e=>{\n  const link=e.target.closest(\"a[data-company-index]\");\n  if(!link||!grid.contains(link))return;\n  e.preventDefault();const data=brands[Number(link.dataset.companyIndex)];\n  if(!data)return;dialog.querySelector(\"img\").src=asset(data[1]);\n  dialog.querySelector(\"img\").alt=data[0];dialog.querySelector(\"h2\").textContent=data[0];\n  if(typeof dialog.showModal===\"function\")dialog.showModal();\n });\n}\nif(document.readyState===\"loading\")document.addEventListener(\"DOMContentLoaded\",init,{once:true});else init();\n})()</script>" .replace('__BRANDS__',JSON.stringify(wvCompanies));;
     html=html.includes('</body>')?html.replace('</body>',script+'</body>'):html+script;
   }
   // Remove only the Contact navigation entry; keep the actual Contact page and other content intact.
   const hideContactNav='<style id="wv-no-contact-nav">header nav a[href*="/kor/contact"],header nav a[href*="/eng/contact"],#slide-out-widget-area a[href*="/kor/contact"],#slide-out-widget-area a[href*="/eng/contact"]{display:none!important}header nav li:has(>a[href*="/kor/contact"]),header nav li:has(>a[href*="/eng/contact"]),#slide-out-widget-area li:has(>a[href*="/kor/contact"]),#slide-out-widget-area li:has(>a[href*="/eng/contact"]){display:none!important}</style>';
   html=html.replace(/<head[^>]*>/i,head=>head+hideContactNav);
   const removeContactNav=`<script id="wv-remove-contact-nav">(()=>{const remove=()=>{document.querySelectorAll('header nav a,#slide-out-widget-area a,.off-canvas-menu-container a').forEach(a=>{const href=a.getAttribute('href')||'';if(/\\/(?:kor|eng)\\/contact\\/?(?:$|[?#])/.test(href)||a.textContent.trim().toLowerCase()==='contact'){const li=a.closest('li');(li||a).remove()}})};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',remove,{once:true});else remove()})()</script>`;
   html=html.includes('</body>')?html.replace('</body>',removeContactNav+'</body>'):html+removeContactNav;
   // Ensure admin changes are already visible in returned HTML before any theme scripts run.
   html=renderFooterInHtml(html,config.footer||footerDefaults,config.brand?.logo||'/assets/westview-logo.svg');
   // Separate footer content bindings from original site layout/styles.
   const footerPayload=JSON.stringify(config.footer||footerDefaults).replace(/</g,'\\u003c');
   const footerIntegration='<script>window.__WV_FOOTER='+footerPayload+';window.__WV_FOOTER_BRAND='+JSON.stringify({logo:config.brand?.logo||'/assets/westview-logo.svg'}).replace(/</g,'\\u003c')+';</script><script src="/assets/westview-footer.js" defer></script>';
   html=html.includes('</body>')?html.replace('</body>',footerIntegration+'</body>'):html+footerIntegration;
   const profile=JSON.stringify(config).replace(/</g,'\\u003c');
   const script=`<script id="westview-brand-overlay">
   (() => {
     const c=${profile};
     const logo=c.brand?.logo||'/assets/westview-logo.svg';
     const oldPath=/\\/(?:wp-content\\/uploads\\/2024\\/(?:02\\/logo\\.png|03\\/(?:cropped-lbp-(?:100x100|300x300)|lb2(?:-300x103|-768x263)?)\\.png))/i;
     const oldName=/LB\\s*Investment|LB인베스트먼트|LBInvestment/i;
     const isOldLogo=(v)=>oldPath.test(String(v||''));
     const fixImg=(img)=>{
       const attrs=['src','srcset','data-src','data-srcset','data-nectar-img-src','data-lazy-src'];
       const looksLikeLogo=attrs.some(k=>isOldLogo(img.getAttribute(k)))||
          (img.closest('#logo,.ftlogo,.img-with-aniamtion-wrap,.v2_logo_area')&&oldName.test(img.getAttribute('alt')||''));
       if(!looksLikeLogo)return;
       for(const k of attrs){
         const value=img.getAttribute(k);
         if(k==='src'||k==='data-nectar-img-src'||k==='data-src'||k==='data-lazy-src'){
           if(value!==logo)img.setAttribute(k,logo);
         }else if(value)img.removeAttribute(k);
       }
       if(img.getAttribute('alt')!=='Westview Partners')img.setAttribute('alt','Westview Partners');
       img.style.objectFit='contain';
     };
     let busy=false;
     const fix=()=>{
       if(busy)return;busy=true;
       try{
         document.querySelectorAll('img').forEach(fixImg);
         document.querySelectorAll('source[srcset],source[data-srcset]').forEach(source=>{
           for(const k of ['srcset','data-srcset'])if(isOldLogo(source.getAttribute(k)))source.setAttribute(k,logo);
         });
         document.querySelectorAll('[style*="logo.png"],[data-nectar-img-src*="logo.png"]').forEach(el=>{
           const bg=el.style?.backgroundImage||'';
           if(isOldLogo(bg))el.style.backgroundImage='url("'+logo+'")';
           if(isOldLogo(el.getAttribute('data-nectar-img-src')))el.setAttribute('data-nectar-img-src',logo);
         });
         document.querySelectorAll('link[rel*="icon"]').forEach(el=>{
           if(el.getAttribute('href')!==logo)el.setAttribute('href',logo);
         });
         if(oldName.test(document.title))document.title=document.title.replace(/LB\\s*Investment|LB인베스트먼트|LBInvestment/gi,c.brand?.name||'WESTVIEW PARTNERS');
         const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
         let node;while(node=walker.nextNode()){
           if(node.parentElement?.closest('script,style,noscript'))continue;
           if(oldName.test(node.textContent))node.textContent=node.textContent.replace(/LB인베스트먼트|LBInvestment|LB Investment/g,c.brand?.korean||'웨스트뷰파트너스');
         }
       }finally{busy=false}
     };
     if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',fix,{once:true});else fix();
     const observer=new MutationObserver(records=>{
       if(records.some(r=>r.type==='childList'||['src','srcset','data-src','data-nectar-img-src','style'].includes(r.attributeName))){
         if(!busy)fix();
       }
     });
     observer.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['src','srcset','data-src','data-nectar-img-src','style']});
   })();
   </script>`;
   html=html.includes('</body>')?html.replace('</body>',script+'</body>'):html+script;
   data=Buffer.from(html,'utf8');
   res.writeHead(upstream.status,{'content-type':'text/html; charset=utf-8','cache-control':'no-store'});
  }else{
   res.writeHead(upstream.status,{'content-type':contentType,'cache-control':'public,max-age=300','x-content-type-options':'nosniff'});
  }
  res.end(data);return true;
 }catch(err){console.error('Reference skin proxy failed',target.pathname,err.message);return false}
};

await load();
http.createServer(async(req,res)=>{
 const method=req.method||'GET';const route=(req.url||'/').split('?')[0];
 let url;try{url=decodeURIComponent(route)}catch{return json(res,400,{error:'잘못된 경로'})}
 // Never proxy the deprecated LB logo/favicons from any local entry path or hostname.
 if(method==='GET'&&new Set(['/wp-content/uploads/2024/02/logo.png','/wp-content/uploads/2024/03/cropped-lbp-100x100.png','/wp-content/uploads/2024/03/cropped-lbp-300x300.png','/wp-content/uploads/2024/03/lb2.png','/wp-content/uploads/2024/03/lb2-300x103.png','/wp-content/uploads/2024/03/lb2-768x263.png']).has(url)){
   res.writeHead(302,{'location':config.brand?.logo||'/assets/westview-logo.svg','cache-control':'no-store'});
   return res.end();
 }
 if(url==='/admin'||url==='/admin/'){res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-frame-options':'DENY'});return res.end(adminHTML)}
 if(url==='/api/site-config'&&method==='GET')return json(res,200,{config});
 if(url.startsWith('/api/admin/')){
  if(method!=='GET'&&!sameOrigin(req))return json(res,403,{error:'요청 출처가 일치하지 않습니다'});
  try{
   if(url==='/api/admin/login'&&method==='POST'){
    let ip=String(req.headers['x-forwarded-for']||req.socket.remoteAddress).split(',')[0].slice(0,100);
    let state=attempts.get(ip)||{count:0,until:0};if(state.until>Date.now())return json(res,429,{error:'로그인 시도가 많습니다. 잠시 후 다시 시도해 주세요'});
    let b=await readBody(req,2048);if(!verify(String(b.password||''))){state.count++;if(state.count>=6){state.until=Date.now()+10*60*1000;state.count=0}attempts.set(ip,state);return json(res,401,{error:'비밀번호가 일치하지 않습니다'})}
    attempts.delete(ip);return json(res,200,{ok:true},{'set-cookie':cookie(session(),req)});
   }
   if(!valid(req))return json(res,401,{error:'로그인이 필요합니다'});
   if(url==='/api/admin/logout'&&method==='POST')return json(res,200,{ok:true},{'set-cookie':'wv_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0'});
   if(url==='/api/admin/config'&&method==='GET')return json(res,200,{config});
   if(url==='/api/admin/config'&&method==='PUT'){let body=await readBody(req,300000);let next=normalize(body);await writeSafe(dbPath,JSON.stringify(next,null,2));config=next;return json(res,200,{ok:true,config})}
   if(url==='/api/admin/password'&&method==='POST'){let b=await readBody(req,2048);if(!verify(String(b.oldPassword||'')))return json(res,403,{error:'현재 비밀번호가 틀렸습니다'});if(typeof b.newPassword!=='string'||b.newPassword.length<12||b.newPassword.length>128)return json(res,400,{error:'새 비밀번호는 12~128자여야 합니다'});const salt=crypto.randomBytes(16).toString('hex'),hash=passwordHash(b.newPassword,salt);await writeSafe(authPath,JSON.stringify({salt,hash}));pwHash=hash;pwSalt=salt;return json(res,200,{ok:true})}
   if(url==='/api/admin/upload'&&method==='POST'){
    let b=await readBody(req,6*1024*1024);if(typeof b.data!=='string')throw Error('파일 형식 오류');
    let m=b.data.match(/^data:(image\/(?:png|jpeg|webp|svg\+xml));base64,([A-Za-z0-9+/=]+)$/);if(!m)throw Error('PNG, JPG, WEBP, SVG 이미지만 허용됩니다');
    const bytes=Buffer.from(m[2],'base64');if(!bytes.length||bytes.length>4*1024*1024)throw Error('이미지는 4MB 이하만 업로드 가능합니다');
    let type=m[1],ext=({'image/png':'.png','image/jpeg':'.jpg','image/webp':'.webp','image/svg+xml':'.svg'})[type];
    // Verify image magic where applicable; SVG is rejected to avoid active-script uploads.
    if(type==='image/svg+xml')throw Error('보안상 SVG 업로드는 지원하지 않습니다. PNG로 변환해 주세요');
    if(type==='image/png'&&!bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))throw Error('PNG 파일 형식이 아닙니다');
    if(type==='image/jpeg'&&!(bytes[0]===255&&bytes[1]===216))throw Error('JPG 파일 형식이 아닙니다');
    if(type==='image/webp'&&!(bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP'))throw Error('WEBP 파일 형식이 아닙니다');
    let name=crypto.randomBytes(20).toString('hex')+ext;await writeFile(path.join(root,'uploads',name),bytes,{flag:'wx',mode:0o600});return json(res,200,{url:'/uploads/'+name});
   }
   return json(res,404,{error:'API 없음'});
  }catch(e){console.error('Admin API error:',e.message);return json(res,400,{error:e.message})}
 }
 if(url.startsWith('/uploads/')&&method==='GET'){
  const name=url.substring('/uploads/'.length);if(!/^[a-f0-9]{40}\.(png|jpg|webp)$/.test(name))return res.writeHead(404).end();
  try{let data=await readFile(path.join(root,'uploads',name));res.writeHead(200,{'content-type':mediaTypes[path.extname(name)],'x-content-type-options':'nosniff','cache-control':'public,max-age=31536000,immutable'});return res.end(data)}catch{return res.writeHead(404).end()}
 }
 if(method==='GET' && ['/team','/team/'].includes(url)){res.writeHead(302,{'location':'/kor/team/'});return res.end()}
 if(url==='/westview'||url==='/westview/') {res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store'});return res.end(view())}
 if(url==='/'||url==='/index.html') {if(await referenceSkin(req,res,url))return;res.writeHead(502,{'content-type':'text/plain; charset=utf-8'});return res.end('원본 홈페이지를 불러올 수 없습니다.')}

 if(await serveStatic(req,res,url))return;
 if(url==='/legacy-prototype'){res.writeHead(200,{'content-type':'text/html; charset=utf-8'});return res.end(fallback)}
 // Mirror the original public navigation and assets without replacing them with a new template.
 if(method==='GET' && !url.startsWith('/api/') && await referenceSkin(req,res,url))return;
 res.writeHead(404);res.end('Not Found');
}).listen(port,'0.0.0.0',()=>console.log('Westview CMS listening '+port));
