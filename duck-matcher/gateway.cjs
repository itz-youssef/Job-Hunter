'use strict';
// Dedicated one-owner pilot only. Do not expose the upstream container or reuse its volume for another owner.
const http=require('node:http'),{randomBytes}=require('node:crypto');
const T=require('./ticket.cjs');
const secret=process.env.DUCK_MATCHER_SIGNING_SECRET,owner=process.env.DUCK_MATCHER_OWNER_ID;
const site=new URL(process.env.SECRETJ_ORIGIN).origin,publicOrigin=new URL(process.env.DUCK_MATCHER_ORIGIN).origin;
const upstream=new URL('http://resume-matcher:3000');
if(!secret||secret.length<32||!owner||!site.startsWith('https://')||!publicOrigin.startsWith('https://'))throw Error('Private pilot configuration required');
const used=new Map(),COOKIE='duck_matcher_session',limit=2_400_000;
function send(res,code,message){res.writeHead(code,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});res.end(message);}
async function body(req){let n=0;const chunks=[];for await(const chunk of req){n+=chunk.length;if(n>limit)throw Error('Request exceeds limit');chunks.push(chunk);}return Buffer.concat(chunks).toString('utf8');}
function session(req){const cookie=String(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(COOKIE+'='));return T.verify(cookie?.slice(COOKIE.length+1),secret,'session',owner);}
function headersFor(req){const out={...req.headers};for(const k of ['cookie','authorization','connection','proxy-authorization','proxy-connection','upgrade','te','trailer','transfer-encoding','forwarded','x-forwarded-for','x-forwarded-host','x-forwarded-proto'])delete out[k];out.host=upstream.host;if(out.origin)out.origin=upstream.origin;return out;}
function proxy(req,res,url){
 const target=new URL(upstream);target.pathname=url.pathname;target.search=url.search;
 const upstreamReq=http.request(target,{method:req.method,headers:headersFor(req),timeout:280000},r=>{
  const headers={...r.headers};for(const k of ['set-cookie','connection','transfer-encoding','keep-alive','upgrade'])delete headers[k];
  headers['cache-control']='private, no-store';headers['referrer-policy']='no-referrer';headers['x-content-type-options']='nosniff';
  if(headers.location){try{const target=new URL(headers.location,upstream);if(target.origin===upstream.origin)headers.location=target.pathname+target.search+target.hash;}catch{}}
  res.writeHead(r.statusCode||502,headers);r.pipe(res);
 });upstreamReq.on('timeout',()=>upstreamReq.destroy());upstreamReq.on('error',()=>{if(!res.headersSent)send(res,502,'Resume Matcher unavailable.');else res.destroy();});req.on('aborted',()=>upstreamReq.destroy());req.pipe(upstreamReq);
}
async function launch(req,res){
 if(req.method!=='POST'||req.headers.origin!==site)return send(res,403,'Invalid handoff origin.');
 if(!String(req.headers['content-type']||'').startsWith('application/x-www-form-urlencoded'))return send(res,400,'Invalid handoff.');
 const form=new URLSearchParams(await body(req));const now=Date.now(),p=T.verify(form.get('ticket'),secret,'launch',owner,now);
 for(const [nonce,exp] of used)if(exp<=now)used.delete(nonce);
 if(!p||used.has(p.nonce)||used.size>=500)return send(res,403,'Expired or used handoff. Open Duck again.');
 used.set(p.nonce,p.exp);
 const value=T.sign({kind:'session',sub:owner,exp:now+28800000,nonce:T.nonce()},secret);
 res.setHeader('Set-Cookie',COOKIE+'='+value+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=28800');
 const jd=(form.get('description')||'').trim();if(jd.length>12000)return send(res,400,'Job description too long.');
 let resumeId='';
 const raw=form.get('cv');
 if(raw){
  let cv;try{cv=JSON.parse(raw);}catch{return send(res,400,'Invalid CV handoff.');}
  const mime=cv?.mime_type,name=cv?.original_name,base=cv?.base64;
  if(typeof name!=='string'||name.length>200||typeof base!=='string'||base.length>1048600||!['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(mime)||!/^[A-Za-z0-9+/]*={0,2}$/.test(base))return send(res,400,'Invalid CV file.');
  const bytes=Buffer.from(base,'base64');if(!bytes.length||bytes.length>786432)return send(res,400,'Invalid CV size.');
  if(mime==='application/pdf'&&bytes.subarray(0,5).toString()!=='%PDF-'||mime!=='application/pdf'&&bytes.subarray(0,2).toString()!=='PK')return send(res,400,'Invalid CV content.');
  const upload=new FormData();upload.append('file',new Blob([bytes],{type:mime}),name.replace(/[\\/]/g,'_'));
  const r=await fetch(new URL('/api/v1/resumes/upload',upstream),{method:'POST',body:upload,signal:AbortSignal.timeout(260000)});
  if(!r.ok)return send(res,502,'Original Resume Matcher could not import the CV. Open its dashboard and retry; the Secret J master CV is unchanged.');
  const d=await r.json();if(d.processing_status!=='ready'||typeof d.resume_id!=='string')return send(res,502,'Resume Matcher uploaded the file but could not parse it. Open its dashboard and retry processing.');
  resumeId=d.resume_id;
 }
 // The full upstream frontend consumes this one-time same-origin handoff and runs its own native tailoring flow.
 const nonce=randomBytes(16).toString('base64');const payload=JSON.stringify({resumeId,description:jd}).replace(/</g,'\\u003c');
 res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; script-src 'nonce-"+nonce+"'; base-uri 'none'; frame-ancestors 'none'"});
 res.end('<!doctype html><meta charset=utf-8><title>Opening Duck</title><p>Opening the original Resume Matcher builder…</p><script nonce="'+nonce+'">sessionStorage.setItem("duck_handoff",JSON.stringify('+payload+'));location.replace("/tailor");</script>');
}
http.createServer(async(req,res)=>{
 try{const url=new URL(req.url,publicOrigin);
  if(url.origin!==publicOrigin||!req.url.startsWith('/')||req.url.startsWith('//'))return send(res,400,'Invalid URL.');
  if(url.pathname==='/__duck/launch')return await launch(req,res);
  if(!session(req))return send(res,401,'Open the private Resume Matcher pilot from Secret J Duck.');
  if(!['GET','HEAD','OPTIONS'].includes(req.method)&&req.headers.origin!==publicOrigin)return send(res,403,'Origin not permitted.');
  proxy(req,res,url);
 }catch{if(!res.headersSent)send(res,502,'Matcher operation failed. Your original CV is unchanged.');else res.destroy();}
}).listen(4100,'0.0.0.0');
