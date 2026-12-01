'use strict';
process.env.NODE_ENV='test';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const edge=require('../lib/secretj/duck-runtime-proxy'),provider=require('../lib/secretj/duck-provider-handler');
const id='e07bb2d6-a213-45d0-ab23-e5051967a616',secret='test-signing-secret-'.repeat(4);
test('edge signs account identity and provider rejects member assertions',()=>{
 const token=edge.assertion(id,secret,1000);
 assert.equal(provider.ownerFor(token,secret,1001),null);
 const [raw,sig]=token.split('.');
 assert.equal(crypto.createHmac('sha256',secret).update(raw).digest('base64url'),sig);
 assert.equal(JSON.parse(Buffer.from(raw,'base64url')).sub,id);
 const payload=Buffer.from(JSON.stringify({aud:'secretj-duck-v1',sub:id,purpose:'llm',iat:1000,exp:1120})).toString('base64url');
 const service=payload+'.'+crypto.createHmac('sha256',secret).update(payload).digest('base64url');
 assert.equal(provider.ownerFor(service,secret,1001),id);
 assert.equal(provider.ownerFor(service+'a',secret,1001),null);
 assert.equal(provider.ownerFor(service,secret,1120),null);
});
test('runtime is closed by default and rejects cross-origin writes',async()=>{
 const r=await edge.proxy(new Request('https://example.com/duck/matcher/tailor'),{});
 assert.equal(r.status,503);
 const cross=await edge.proxy(new Request('https://example.com/duck/matcher/api/v1/resumes/upload',{method:'POST',headers:{origin:'https://evil.example'},body:'synthetic'}),{SECRETJ_DUCK_ORIGINAL_ENABLED:'true'});
 assert.equal(cross.status,403);
});
test('vendored native engine, templates, license and Secret J handoff remain present',()=>{
 const p='products/duck/resume-matcher/';
 for(const f of ['LICENSE','Dockerfile','apps/backend/app/pdf.py','apps/backend/app/services/improver.py','apps/frontend/package.json','apps/frontend/app/(default)/tailor/page.tsx'])assert.ok(fs.existsSync(p+f),f);
 assert.match(fs.readFileSync('dist/assets/duck.js','utf8'),/\/duck\/matcher\/api\/v1\/resumes\/upload/);
 assert.match(fs.readFileSync(p+'apps/backend/app/database.py','utf8'),/tenant_db\.get\(\)/);
 assert.match(fs.readFileSync(p+'apps/backend/app/llm.py','utf8'),/complete_via_secretj/);
});

test('member release stays closed until explicitly enabled and provider uses shared Groq budget',async()=>{
 const core=require('../lib/secretj/core'),B=require('../lib/secretj/botfolio'),oldFetch=global.fetch;
 const env={SECRETJ_DUCK_ORIGINAL_ENABLED:'true',SECRETJ_DUCK_SIGNING_SECRET:secret,SECRETJ_DUCK_RUNTIME_ORIGIN:'https://runtime.example.invalid',GROQ_API_KEY:'fixture-key'};
 let requests=0,queries=[];
 core.setQueryForTests(async(sql,args)=>{
  queries.push({sql,args});
  if(sql.includes('FROM public.sj_sessions s JOIN public.sj_users u'))return [{id,role:'member',is_active:true}];
  if(sql.includes('FROM public.sj_users WHERE id='))return args[2]?[{id}]:[];
  if(sql.includes('sj_auth_attempts'))return [{attempts:1}];
  if(sql.includes('sj_botfolio_groq_budget'))return [{id:1}];
  throw Error('Unexpected SQL: '+sql);
 });
 global.fetch=async(url,opts)=>{
  requests++;
  if(String(url).startsWith('https://runtime.example.invalid/')){
   assert.equal(opts.headers.get('cookie'),null);
   assert.equal(opts.headers.get('authorization'),null);
   assert.equal(JSON.parse(Buffer.from(opts.headers.get('x-secretj-duck-account').split('.')[0],'base64url')).sub,id);
   return new Response(JSON.stringify({status:'healthy'}),{headers:{'Content-Type':'application/json'}});
  }
  assert.equal(url,'https://api.groq.com/openai/v1/chat/completions');
  assert.equal(opts.headers.Authorization,'Bearer fixture-key');
  const request=JSON.parse(opts.body);assert.equal(request.model,B.CHAT_MODEL);
  return {ok:true,status:200,headers:new Headers(),json:async()=>({choices:[{finish_reason:'stop',message:{content:'{}'}}],usage:{total_tokens:300}})};
 };
 const request=()=>new Request('https://example.com/duck/matcher/api/v1/health',{headers:{cookie:'sj_session='+Buffer.from('A'.repeat(32)).toString('base64url'),authorization:'fixture'}});
 const now=Math.floor(Date.now()/1000),raw=Buffer.from(JSON.stringify({aud:'secretj-duck-v1',sub:id,purpose:'llm',iat:now,exp:now+120})).toString('base64url');
 const token=raw+'.'+crypto.createHmac('sha256',secret).update(raw).digest('base64url');
 const invoke=e=>new Promise((resolve,reject)=>{
  const res={setHeader(){},end(s){resolve({status:this.statusCode,body:JSON.parse(s)});}};
  provider({method:'POST',headers:{'x-secretj-duck-llm':token},env:e,body:{messages:[{role:'user',content:'synthetic'}],max_completion_tokens:512}},res).catch(reject);
 });
 try{
  assert.equal((await edge.proxy(request(),env)).status,403);
  assert.equal((await invoke(env)).status,403);
  assert.equal(requests,0);
  const enabled={...env,SECRETJ_DUCK_MEMBER_ENABLED:'true'};
  assert.equal((await edge.proxy(request(),enabled)).status,200);
  assert.equal((await invoke(enabled)).status,200);
  assert.equal(requests,2);
  assert.ok(queries.some(c=>c.sql.includes('INSERT INTO public.sj_botfolio_groq_budget')&&c.args[3]===B.GROQ_ROLLING_TOKEN_CAP-30000));
  assert.ok(queries.some(c=>c.sql.includes('UPDATE public.sj_botfolio_groq_budget')&&c.args[1]===300));
 }finally{global.fetch=oldFetch;core.setQueryForTests(null);}
});
test('native handoff binds auto generation to exact account-owned imported resume and original preview/confirm',()=>{
 const p='products/duck/resume-matcher/apps/frontend/app/(default)/tailor/page.tsx',s=fs.readFileSync(p,'utf8');
 assert.match(s,/value.owner !== sessionStorage.getItem\('secretj_duck_active_owner'\)/);
 assert.match(s,/masterResumeId !== duckMasterId.current/);
 assert.match(s,/duckAutoStarted.current = true;\s*void handleGenerate\(\)/);
 assert.match(s,/await previewImproveResume\(resumeId, jobId/);
 assert.match(s,/await confirmImproveResume\(/);
 const backend=fs.readFileSync('products/duck/resume-matcher/apps/backend/app/routers/resumes.py','utf8');
 assert.match(backend,/replay_if.*processing_status.*ready/);
 assert.match(backend,/row.get\("original_markdown"\) == markdown_content/);
});
