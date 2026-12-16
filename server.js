import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
const port=Number(process.env.PORT||3000);
const roots=[path.resolve('public/lbinvestment.com'),path.resolve('public')];
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.gif':'image/gif','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf','.otf':'font/otf','.mp4':'video/mp4','.webm':'video/webm','.ico':'image/x-icon','.pdf':'application/pdf'};
const fallback=await readFile(new URL('./index.html',import.meta.url));
http.createServer(async(req,res)=>{
  const raw=(req.url||'/').split('?')[0];let url;
  try{url=decodeURIComponent(raw)}catch{res.writeHead(400);return res.end('Bad URL')}
  if(url==='/'||url==='/index.html')url='/kor/';
  for(const root of roots){
    const base=path.resolve(root,'.'+url);
    if(!base.startsWith(root+path.sep)&&base!==root)continue;
    for(const file of [base,path.join(base,'index.html'),base+'.html']){
      try{
        const st=await stat(file);if(!st.isFile())continue;
        const bytes=await readFile(file);
        res.writeHead(200,{'Content-Type':types[path.extname(file).toLowerCase()]||'application/octet-stream','Cache-Control':file.endsWith('.html')?'no-cache':'public,max-age=3600'});
        return res.end(bytes);
      }catch{}
    }
  }
  if(url.startsWith('/kor/')){res.writeHead(503,{'Content-Type':'text/plain; charset=utf-8'});return res.end('원본 페이지 캡처가 아직 반영되지 않았습니다.')}
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(fallback);
}).listen(port,'0.0.0.0',()=>console.log('Server ready on '+port));