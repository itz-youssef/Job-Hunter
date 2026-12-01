'use strict';
// Only Duck configuration is synchronized. No secret values, response bodies,
// or authorization headers are logged. Never run against pull-request code.
const KEYS=Object.freeze(['SECRETJ_DUCK_RUNTIME_ORIGIN','SECRETJ_DUCK_SIGNING_SECRET','SECRETJ_DUCK_ORIGINAL_ENABLED','SECRETJ_DUCK_MEMBER_ENABLED']);
const VERCEL_PROJECT='prj_TBobvLQvaNUHOgdk3GtDGnR8QDyO';
const VERCEL_TEAM='team_kKgm3sH2SX2V8jGQhu8j8qCs';
const WORKER='jobhunter-youssef';
function config(env){
 for(const k of ['CLOUDFLARE_API_TOKEN','CLOUDFLARE_ACCOUNT_ID','VERCEL_TOKEN','SECRETJ_DUCK_RUNTIME_ORIGIN','SECRETJ_DUCK_SIGNING_SECRET'])if(!env[k])throw Error('Missing Actions configuration: '+k);
 if(!/^[a-f0-9]{32}$/i.test(env.CLOUDFLARE_ACCOUNT_ID))throw Error('Invalid Cloudflare account ID');
 let origin;try{origin=new URL(env.SECRETJ_DUCK_RUNTIME_ORIGIN);}catch{throw Error('Invalid Duck runtime origin');}
 if(origin.protocol!=='https:'||origin.username||origin.password||origin.port||origin.origin!==env.SECRETJ_DUCK_RUNTIME_ORIGIN||!origin.hostname.endsWith('.code.run'))throw Error('Expected Northflank HTTPS origin without trailing slash');
 if(env.SECRETJ_DUCK_SIGNING_SECRET.length<32||/\s/.test(env.SECRETJ_DUCK_SIGNING_SECRET))throw Error('Invalid Duck signing secret');
 if(!['true','false'].includes(env.DUCK_ADMIN_PILOT))throw Error('Invalid admin pilot setting');
 return Object.freeze({SECRETJ_DUCK_RUNTIME_ORIGIN:origin.origin,SECRETJ_DUCK_SIGNING_SECRET:env.SECRETJ_DUCK_SIGNING_SECRET,SECRETJ_DUCK_ORIGINAL_ENABLED:env.DUCK_ADMIN_PILOT,SECRETJ_DUCK_MEMBER_ENABLED:'false'});
}
async function sync(env,request=fetch,report=console.log){
 const values=config(env);
 const cfBase='https://api.cloudflare.com/client/v4/accounts/'+env.CLOUDFLARE_ACCOUNT_ID+'/workers/scripts/'+WORKER;
 const vercelBase='https://api.vercel.com/v10/projects/'+VERCEL_PROJECT+'/env';
 async function api(label,url,method,token,body){
  let response;try{response=await request(url,{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(30000),redirect:'error'});}catch{throw Error(label+' network request failed');}
  if(!response.ok)throw Error(label+' HTTP '+response.status);
  try{return await response.json();}catch{throw Error(label+' invalid response');}
 }
 const vercel=(method,params={},body)=>{const url=new URL(vercelBase);url.searchParams.set('teamId',VERCEL_TEAM);for(const [k,v] of Object.entries(params))url.searchParams.set(k,v);return api('Vercel '+method,url,method,env.VERCEL_TOKEN,body);};
 const cf=(method,path,body)=>api('Cloudflare '+method,cfBase+path,method,env.CLOUDFLARE_API_TOKEN,body);
 async function runtime(path,expected){
  let res;try{res=await request(values.SECRETJ_DUCK_RUNTIME_ORIGIN+path,{signal:AbortSignal.timeout(15000),redirect:'error'});}catch{throw Error('Northflank preflight unavailable');}
  if(res.status!==expected)throw Error('Northflank preflight unexpected HTTP '+res.status);
  if(expected===200){let data;try{data=await res.json();}catch{throw Error('Invalid runtime health response');}if(data.status!=='healthy')throw Error('Runtime is not healthy');}
 }
 // All checks happen before either platform is modified.
 await runtime('/duck/matcher/api/v1/health',200);
 await runtime('/duck/matcher/api/v1/resumes/list',401);
 const c=await cf('GET','/secrets');
 if(c.success!==true||!Array.isArray(c.result))throw Error('Cloudflare secret metadata unavailable');
 const before=await vercel('GET',{decrypt:'false'});
 if(!Array.isArray(before.envs))throw Error('Vercel environment metadata unavailable');
 for(const key of KEYS){
  if(before.envs.some(v=>v.key===key&&v.target?.includes('production')&&v.target.some(t=>t!=='production')))throw Error('Refusing shared-environment update: '+key);
 }
 report('Northflank health and unsigned access rejection verified; Cloudflare and Vercel metadata accessible.');
 // Upsert the exact production keys. Never delete other secrets or touch preview.
 for(const key of KEYS){
  await vercel('POST',{upsert:'true'},{key,value:values[key],type:'sensitive',target:['production']});
  report(key+': Vercel production saved');
 }
 const after=await vercel('GET',{decrypt:'false'});
 if(!Array.isArray(after.envs)||KEYS.some(key=>!after.envs.some(v=>v.key===key&&['sensitive','secret'].includes(v.type)&&v.target?.length===1&&v.target[0]==='production')))throw Error('Vercel production secret metadata verification failed');
 // Bulk merge patch is restricted to our allowlist; other Worker bindings survive.
 const payload={secrets:Object.fromEntries(KEYS.map(name=>[name,{name,type:'secret_text',text:values[name]}]))};
 const changed=await cf('PATCH','/secrets-bulk',payload);
 if(changed.success!==true)throw Error('Cloudflare secret synchronization failed');
 const verified=await cf('GET','/secrets');
 if(verified.success!==true||!Array.isArray(verified.result)||KEYS.some(key=>!verified.result.some(v=>v.name===key&&v.type==='secret_text')))throw Error('Cloudflare secret metadata verification failed');
 report('Duck configuration synchronized. Members remain disabled; Vercel requires a new production deployment.');
}
if(require.main===module)sync(process.env).catch(e=>{console.error('::error::'+String(e.message).replace(/[\r\n]/g,' '));process.exitCode=1;});
module.exports={config,sync,KEYS};
