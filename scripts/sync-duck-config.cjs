'use strict';
// Only Duck configuration is synchronized. No secret values, response bodies,
// or authorization headers are logged. Never run against pull-request code.
const {createHmac}=require('node:crypto');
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
async function sync(env,request=fetch,report=console.log,wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))){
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
 // Verify the runtime actually recognizes the shared key and can read its
 // dedicated database. Fixed synthetic tenant; no actual member files touched.
 await runtime('/duck/matcher/api/v1/health',200);
 await runtime('/duck/matcher/api/v1/resumes/list',401);
 const now=Math.floor(Date.now()/1000);
 const raw=Buffer.from(JSON.stringify({aud:'secretj-duck-v1',sub:'00000000-0000-4000-8000-000000000315',purpose:'member',iat:now,exp:now+120})).toString('base64url');
 const signed=raw+'.'+createHmac('sha256',values.SECRETJ_DUCK_SIGNING_SECRET).update(raw).digest('base64url');
 let result,signedData;
 try{
  result=await request(values.SECRETJ_DUCK_RUNTIME_ORIGIN+'/duck/matcher/api/v1/resumes/list?include_master=true',{headers:{'x-secretj-duck-account':signed},signal:AbortSignal.timeout(30000),redirect:'error'});
 }catch{throw Error('Signed native request failed before HTTP response (network, timeout or redirect); inspect Northflank deployment logs');}
 if(result.status===401)throw Error('Signed native request HTTP 401: Northflank rejected the assertion. Verify the identical signing secret in GitHub and Northflank and the runtime clock.');
 if(result.status===400)throw Error('Signed native request HTTP 400: check the Northflank ALLOWED_HOSTS and upstream forwarded host.');
 if(result.status===403)throw Error('Signed native request HTTP 403: check the deployed tenant middleware and endpoint allowlist.');
 if(result.status>=500)throw Error('Signed native request HTTP '+result.status+': inspect Northflank backend logs; check dedicated Neon DIRECT (non-pooler) URL, schema initialization and runtime resources.');
 if(result.status!==200)throw Error('Signed native request unexpected HTTP '+result.status+'; verify the native API route.');
 try{signedData=await result.json();}catch{throw Error('Signed native request HTTP 200 but response is not JSON; check Next.js routing.');}

 if(!Array.isArray(signedData.data)||signedData.data.length!==0)throw Error('Synthetic tenant read failed isolation check');
 report('Signed native database read verified for empty synthetic tenant.');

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
 // Use the single-secret deploy API (the same endpoint used by
 // wrangler secret put). Unlike a metadata-only check, require the
 // serving Worker to observe the new bindings before declaring success.
 // Disable public member access first; enable the admin pilot last.
 const order=['SECRETJ_DUCK_MEMBER_ENABLED','SECRETJ_DUCK_RUNTIME_ORIGIN','SECRETJ_DUCK_SIGNING_SECRET','SECRETJ_DUCK_ORIGINAL_ENABLED'];
 for(const name of order){
  const changed=await cf('PUT','/secrets',{name,type:'secret_text',text:values[name]});
  if(changed.success!==true)throw Error('Cloudflare secret deployment failed: '+name);
  report(name+': Cloudflare secret installed');
 }
 const verified=await cf('GET','/secrets');
 if(verified.success!==true||!Array.isArray(verified.result)||KEYS.some(key=>!verified.result.some(v=>v.name===key&&v.type==='secret_text')))throw Error('Cloudflare secret metadata verification failed');
 const site='https://jobhunter-youssef.yoyoyasso19.workers.dev';
 const expected=values.SECRETJ_DUCK_ORIGINAL_ENABLED==='true'?401:503;
 let last='no response';
 for(let attempt=0;attempt<7;attempt++){
  if(attempt)await wait(10000);
  let response;
  try{
   const url=new URL(site+'/duck/matcher/api/v1/health');
   url.searchParams.set('_sync_check',String(attempt)+'-'+Date.now());
   response=await request(url,{headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(10000),redirect:'error'});
  }catch{last='network/redirect/timeout';report('Website propagation attempt '+(attempt+1)+': '+last);continue;}
  let reason='unclassified response';
  try{
   const body=await response.json();
   if(body.error==='Original CV builder is not released yet.')reason='pilot flag not active';
   else if(body.error==='Duck runtime unavailable')reason='runtime origin or configuration unavailable';
   else if(body.error==='Sign in to continue')reason='authentication required';
  }catch{reason='non-JSON response';}
  last='HTTP '+response.status+' ('+reason+')';
  report('Website propagation attempt '+(attempt+1)+': '+last);
  if(response.status===expected&&reason===(expected===401?'authentication required':'pilot flag not active')){
   report('Live Cloudflare pilot state verified; anonymous access remains blocked.');
   break;
  }
  // Never treat an unexpected successful or unauthorized disclosure as propagation.
  if(response.status>=200&&response.status<300)throw Error('Website exposed unexpected anonymous success; do not release Duck');
  if(attempt===6)throw Error('Live website pilot verification failed: '+last);
 }
 // Also fail if the last attempt was a network error.
 if(last!=='HTTP '+expected+' ('+(expected===401?'authentication required':'pilot flag not active')+')')throw Error('Live website pilot verification failed: '+last);
 report('Duck configuration synchronized. Members remain disabled; Vercel requires a new production deployment.');
}
if(require.main===module)sync(process.env).catch(e=>{console.error('::error::'+String(e.message).replace(/[\r\n]/g,' '));process.exitCode=1;});
module.exports={config,sync,KEYS};
