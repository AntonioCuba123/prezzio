import { assets, pdf } from './assets.generated.js';

const json=(data,status)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
const decode=data=>Uint8Array.from(atob(data),c=>c.charCodeAt(0));
const response=(asset,headers={})=>new Response(decode(asset.body),{headers:{'Content-Type':asset.type,'X-Content-Type-Options':'nosniff',...headers}});

export default {
 async fetch(request,env){
  const path=new URL(request.url).pathname;
  if(path==='/api/download'){
   if(request.method!=='POST')return json({error:'Método no permitido.'},405);
   if(request.headers.get('Origin') && request.headers.get('Origin')!==new URL(request.url).origin)return json({error:'Origen no autorizado.'},403);
   if(Number(request.headers.get('Content-Length')||0)>2048)return json({error:'Solicitud demasiado extensa.'},413);
   let email;
   try{const body=await request.text();if(body.length>2048)return json({error:'Solicitud demasiado extensa.'},413);email=JSON.parse(body).email;}catch{return json({error:'Indica un correo electrónico válido.'},400)}
   if(typeof email!=='string')return json({error:'Indica un correo electrónico válido.'},400);
   email=email.trim().toLowerCase();
   if(email.length>254||!(/^[^\s@]+@[^\s@]+\.[^\s@]+$/).test(email))return json({error:'Indica un correo electrónico válido.'},400);
   try{
    await env.DB.prepare('INSERT INTO playbook_leads(email) VALUES (?) ON CONFLICT(email) DO UPDATE SET download_count = download_count + 1, last_download_at = CURRENT_TIMESTAMP').bind(email).run();
   }catch(error){console.error('playbook registration unavailable',error?.name||'DatabaseError');return json({error:'El registro de descarga no está disponible. Intenta nuevamente.'},503)}
   return response(pdf,{'Content-Disposition':'attachment; filename="Prezzio_Pricing_Simulation_Playbook_2026.pdf"','Cache-Control':'no-store'});
  }
  if(request.method!=='GET'&&request.method!=='HEAD')return json({error:'Método no permitido.'},405);
  const asset=assets[path==='/'?'/index.html':path];
  if(!asset)return new Response('No encontrado', {status:404});
  if(request.method==='HEAD')return new Response(null,{headers:{'Content-Type':asset.type}});
  return response(asset,{'Cache-Control':path==='/'||path==='/index.html'?'no-cache':'public, max-age=300'});
 }
};
