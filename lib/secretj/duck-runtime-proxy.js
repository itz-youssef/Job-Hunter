'use strict';
const {createHmac}=require('node:crypto');
const {Buffer}=require('node:buffer');
const core=require('./core');
const PREFIX='/duck/matcher';
function assertion(id,secret,now=Math.floor(Date.now()/1000)){
 if(typeof secret!=='string'||secret.length<32||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id))throw Error('Duck identity configuration invalid');
 const raw=Buffer.from(JSON.stringify({aud:'secretj-duck-v1',sub:id,purpose:'member',iat:now,exp:now+120})).toString('base64url');
 return raw+'.'+createHmac('sha256',secret).update(raw).digest('base64url');
}
function reply(status,error){return new Response(JSON.stringify({ok:false,error}),{status,headers:{'Content-Type':'application/json','Cache-Control':'private, no-store'}});}
async function proxy(request,env){
 if(env.SECRETJ_DUCK_ORIGINAL_ENABLED!=='true')return reply(503,'Original CV builder is not released yet.');
 const url=new URL(request.url),method=request.method;
 if(!(url.pathname===PREFIX||url.pathname.startsWith(PREFIX+'/')))return reply(404,'Not found');
 if(!['GET','HEAD','POST','PUT','PATCH','DELETE'].includes(method))return reply(405,'Method not allowed');
 if(!['GET','HEAD'].includes(method)&&request.headers.get('origin')!==url.origin)return reply(403,'Origin not permitted');
 let target;
 try{
  const base=new URL(env.SECRETJ_DUCK_RUNTIME_ORIGIN);
  if(base.protocol!=='https:'||base.username||base.password||base.pathname!=='/'||base.search||base.hash||base.origin===url.origin)throw Error();
  target=new URL(base.origin);target.pathname=url.pathname;target.search=url.search;
 }catch{return reply(503,'Duck runtime unavailable');}
 try{
  const user=await core.requireUser({headers:Object.fromEntries(request.headers)});
  // Pilot release flag; no member data is sent to an unvalidated deployment.
  if(user.role!=='admin'&&env.SECRETJ_DUCK_MEMBER_ENABLED!=='true')return reply(403,'CV generation is not available for this account yet.');
  const headers=new Headers(request.headers);
  for(const name of [...headers.keys()])if(/^(cookie|authorization|host|origin|referer|forwarded|connection|content-length|x-forwarded-.*|x-secretj-.*|cf-.*)$/i.test(name))headers.delete(name);
  headers.set('x-secretj-duck-account',assertion(user.id,env.SECRETJ_DUCK_SIGNING_SECRET));
  headers.set('origin',target.origin);
  const result=await fetch(target,{method,headers,body:['GET','HEAD'].includes(method)?undefined:request.body,...(!['GET','HEAD'].includes(method)&&request.body?{duplex:'half'}:{}),redirect:'manual'});
  const out=new Headers(result.headers);
  for(const name of ['set-cookie','access-control-allow-origin','access-control-allow-credentials','server'])out.delete(name);
  out.set('Cache-Control','private, no-store');out.set('Referrer-Policy','no-referrer');
  if(out.has('location')){
   const dest=new URL(out.get('location'),target);
   if(dest.origin!==target.origin||!(dest.pathname===PREFIX||dest.pathname.startsWith(PREFIX+'/')))return reply(502,'Unexpected runtime redirect');
   out.set('location',dest.pathname+dest.search+dest.hash);
  }
  return new Response(result.body,{status:result.status,headers:out});
 }catch(e){return reply(e?.status===401?401:503,e?.status===401?'Sign in to continue':'Duck runtime unavailable');}
}
module.exports={assertion,proxy,PREFIX};
