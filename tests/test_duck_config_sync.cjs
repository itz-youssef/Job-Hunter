'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {config,sync,KEYS}=require('../scripts/sync-duck-config.cjs');
const env={CLOUDFLARE_API_TOKEN:'synthetic-cloudflare-token',CLOUDFLARE_ACCOUNT_ID:'a'.repeat(32),VERCEL_TOKEN:'synthetic-vercel-token',SECRETJ_DUCK_RUNTIME_ORIGIN:'https://duck-fixture.code.run',SECRETJ_DUCK_SIGNING_SECRET:'synthetic-only-signing-secret-123456789',DUCK_ADMIN_PILOT:'true'};
function fixture({unsigned=401,shared=false,vercelStatus=200,signedStatus=200,websiteStatuses=[401]}={}){
 const calls=[],logs=[],stored=[],cfStored=[],waits=[];
 let websiteAttempt=0;
 const request=async(url,opts)=>{
  const u=new URL(url),method=opts.method||'GET',body=opts.body?JSON.parse(opts.body):null;
  calls.push({url:u,method,body});
  const response=(data,status=200)=>new Response(JSON.stringify(data),{status});
  if(u.hostname==='duck-fixture.code.run'){
   if(opts.headers?.['x-secretj-duck-account']){
    assert.match(opts.headers['x-secretj-duck-account'],/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
    return response({data:[]},signedStatus);
   }
   assert.equal(opts.headers,undefined);
   return u.pathname.endsWith('/health')?response({status:'healthy'}):response({},unsigned);
  }
  if(u.hostname==='jobhunter-youssef.yoyoyasso19.workers.dev'){
   const status=websiteStatuses[Math.min(websiteAttempt++,websiteStatuses.length-1)];
   return response({error:status===401?'Sign in to continue':status===503?'Original CV builder is not released yet.':'unexpected'},status);
  }
  if(u.hostname==='api.vercel.com'){
   assert.equal(u.searchParams.get('teamId'),'team_kKgm3sH2SX2V8jGQhu8j8qCs');
   assert.equal(opts.headers.Authorization,'Bearer '+env.VERCEL_TOKEN);
   if(vercelStatus!==200)return response({},vercelStatus);
   if(method==='POST'){assert.equal(u.searchParams.get('upsert'),'true');stored.push(body);return response({});}
   return response({envs:[...stored,...(shared?[{key:KEYS[0],target:['production','preview']}]:[])]});
  }
  assert.equal(u.hostname,'api.cloudflare.com');
  assert.match(u.pathname,/\/workers\/scripts\/jobhunter-youssef\/secrets$/);
  assert.equal(opts.headers.Authorization,'Bearer '+env.CLOUDFLARE_API_TOKEN);
  if(method==='PUT'){cfStored.push(body);return response({success:true});}
  return response({success:true,result:cfStored});
 };
 return {request,calls,logs,stored,cfStored,waits,wait:async ms=>{waits.push(ms);},report:x=>logs.push(x)};
}
test('exact production allowlist; admin-only; no unrelated values or credentials logged',async()=>{
 const f=fixture();await sync(env,f.request,f.report,f.wait);
 const values=config(env);
 assert.deepEqual(f.stored.map(x=>x.key),KEYS);
 assert.deepEqual(f.cfStored.map(x=>x.name),['SECRETJ_DUCK_MEMBER_ENABLED','SECRETJ_DUCK_RUNTIME_ORIGIN','SECRETJ_DUCK_SIGNING_SECRET','SECRETJ_DUCK_ORIGINAL_ENABLED']);
 for(const v of f.stored){assert.deepEqual(v.target,['production']);assert.equal(v.type,'sensitive');assert.equal(v.value,values[v.key]);}
 for(const v of f.cfStored){assert.equal(v.type,'secret_text');assert.equal(v.text,values[v.name]);}
 assert.equal(values.SECRETJ_DUCK_ORIGINAL_ENABLED,'true');assert.equal(values.SECRETJ_DUCK_MEMBER_ENABLED,'false');
 for(const k of ['CLOUDFLARE_API_TOKEN','VERCEL_TOKEN','SECRETJ_DUCK_SIGNING_SECRET'])assert.ok(!f.logs.join('\n').includes(env[k]));
 assert.equal(config({...env,DUCK_ADMIN_PILOT:'false'}).SECRETJ_DUCK_ORIGINAL_ENABLED,'false');
});
test('missing credentials or invalid origin causes zero remote calls',async()=>{
 for(const override of [{VERCEL_TOKEN:''},{SECRETJ_DUCK_SIGNING_SECRET:'short'},{SECRETJ_DUCK_RUNTIME_ORIGIN:'https://example.com'},{DUCK_ADMIN_PILOT:'yes'}]){
  const f=fixture();await assert.rejects(sync({...env,...override},f.request,f.report));assert.equal(f.calls.length,0);
 }
});
test('unsigned native API must reject access; shared Vercel targets and failed preflight never mutate',async()=>{
 for(const params of [{unsigned:200},{shared:true},{vercelStatus:403}]){
  const f=fixture(params);await assert.rejects(sync(env,f.request,f.report));assert.ok(f.calls.every(c=>c.method==='GET'));
 }
});

test('signed runtime failures report safe HTTP status and never mutate production',async()=>{
 for(const code of [400,401,403,404,500,502,503,504]){
  const f=fixture({signedStatus:code});
  await assert.rejects(sync(env,f.request,f.report),new RegExp('HTTP '+code));
  assert.ok(f.calls.every(c=>c.method==='GET'));
  assert.ok(f.calls.every(c=>c.url.hostname==='duck-fixture.code.run'));
  for(const key of ['CLOUDFLARE_API_TOKEN','VERCEL_TOKEN','SECRETJ_DUCK_SIGNING_SECRET'])assert.ok(!f.logs.join('\n').includes(env[key]));
 }
});

test('live Cloudflare propagation is retried and a stale 503 cannot count as success',async()=>{
 const f=fixture({websiteStatuses:[503,503,401]});await sync(env,f.request,f.report,f.wait);
 assert.equal(f.waits.length,2);
 assert.ok(f.logs.includes('Live Cloudflare pilot state verified; anonymous access remains blocked.'));
 const stale=fixture({websiteStatuses:[503]});await assert.rejects(sync(env,stale.request,stale.report,stale.wait),/HTTP 503 \(pilot flag not active\)/);
 assert.equal(stale.waits.length,6);
 const unsafe=fixture({websiteStatuses:[200]});await assert.rejects(sync(env,unsafe.request,unsafe.report,unsafe.wait),/unexpected anonymous success/);
 assert.equal(unsafe.waits.length,0);
 const off=fixture({websiteStatuses:[503]});await sync({...env,DUCK_ADMIN_PILOT:'false'},off.request,off.report,off.wait);
});
