'use strict';
const {Readable}=require('node:stream');
const {pipeline}=require('node:stream/promises');
const {proxy,PREFIX}=require('./duck-runtime-proxy');
const INTERNAL=new Set(['__duck_route','__duck_path','__legacy_email_route']);
function requestFor(req){
 const method=String(req.method||'GET').toUpperCase();
 const host=req.headers?.host;
 if(typeof host!=='string'||!/^[a-z0-9.-]+(?::[0-9]+)?$/i.test(host))throw Error('Invalid host');
 const path=req.query?.__duck_path??'';
 if(typeof path!=='string'||path.length>2048||path.split('/').some(p=>p==='.'||p==='..'||/[\\?#\x00-\x20]/.test(p)))throw Error('Invalid route');
 const url=new URL('https://'+host+PREFIX+(path?'/'+path.split('/').map(encodeURIComponent).join('/'):''));
 for(const [k,v] of Object.entries(req.query||{})){
  if(INTERNAL.has(k))continue;
  for(const item of Array.isArray(v)?v:[v])if(typeof item==='string')url.searchParams.append(k,item);
 }
 const headers=new Headers();
 for(const [key,value] of Object.entries(req.headers||{})){
  if(value!==undefined)for(const item of Array.isArray(value)?value:[value])headers.append(key,String(item));
 }
 headers.delete('content-length');
 const opts={method,headers};
 if(!['GET','HEAD'].includes(method)){
  // Vercel's Node request stream contains the exact multipart bytes. Do not
  // access the framework's lazy req.body getter unless already consumed.
  if(typeof req.pipe==='function'&&!req.readableEnded){opts.body=Readable.toWeb(req);opts.duplex='half';}
  else if(Buffer.isBuffer(req.body)||typeof req.body==='string')opts.body=req.body;
  else if(req.body&&headers.get('content-type')?.startsWith('application/json'))opts.body=JSON.stringify(req.body);
  else if(req.body!==undefined&&req.body!==null)throw Error('Unsupported request body');
 }
 return new Request(url,opts);
}
async function handler(req,res){
 try{
  const request=requestFor(req);
  const response=await proxy(request,process.env);
  res.statusCode=response.status;
  for(const [key,value] of response.headers){
   // Node fetch transparently decompresses upstream bodies.
   if(!['content-encoding','content-length','transfer-encoding','connection'].includes(key))res.setHeader(key,value);
  }
  if(!response.body||request.method==='HEAD')return res.end();
  await pipeline(Readable.fromWeb(response.body),res);
 }catch{
  if(res.headersSent){res.destroy?.();return;}
  res.statusCode=502;res.setHeader('Cache-Control','private, no-store');res.setHeader('Content-Type','application/json');res.end(JSON.stringify({ok:false,error:'CV generation service unavailable.'}));
 }
}
module.exports={handler,requestFor};
