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
  // Until GitHub's capture is committed, serve the original public content without
  // substituting invented layouts. This temporary fallback depends on the source host.
  try {
    const origin=new URL(req.url||'/', 'https://lbinvestment.com');
    if(origin.hostname!=='lbinvestment.com')throw new Error('Bad upstream');
    const upstream=await fetch(origin,{headers:{'user-agent':'Mozilla/5.0 (compatible; LB-authorized-subsidiary/1.0)','accept':req.headers.accept||'*/*','accept-encoding':'identity'},signal:AbortSignal.timeout(18000)});
    const ct=upstream.headers.get('content-type')||'application/octet-stream';
    const body=Buffer.from(await upstream.arrayBuffer());
    if(ct.includes('text/html')){
      const host=req.headers.host||'lb-investment-web-production.up.railway.app';
      const protocol=req.headers['x-forwarded-proto']==='http'?'http':'https';
      let html=body.toString('utf-8').replaceAll('https://lbinvestment.com',protocol+'://'+host).replaceAll('http://lbinvestment.com',protocol+'://'+host);
      res.writeHead(upstream.status,{'content-type':'text/html; charset=utf-8','cache-control':'no-store'});
      return res.end(html);
    }
    res.writeHead(upstream.status,{'content-type':ct,'cache-control':'public,max-age=600'});
    return res.end(body);
  }catch(error){
    console.error('Upstream reference unavailable:',error.message);
    res.writeHead(502,{'content-type':'text/plain; charset=utf-8'});
    return res.end('원본 사이트 연결에 실패했습니다. 수집 결과를 확인해 주세요.');
  }
}).listen(port,'0.0.0.0',()=>console.log('Server ready on '+port));