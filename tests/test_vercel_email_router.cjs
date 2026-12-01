'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const router=require('../api/legacy-email');
const destination=require('../lib/legacy-email/email-destination');
const emailTest=require('../lib/legacy-email/test-email');
const config=require('../vercel.json');
const token='fixture-admin-token-01234567890123456789';
const invoke=async(handler,req)=>{
 const res={statusCode:200,headers:{},setHeader(k,v){this.headers[k]=v;},end(s){this.body=JSON.parse(s);}};
 await handler(req,res);return {status:res.statusCode,headers:res.headers,body:res.body};
};
test('only twelve deployed functions; legacy and Duck public endpoints use explicit internal rewrites',()=>{
 const functions=fs.readdirSync('api').filter(f=>/\.(js|ts|mjs|cjs|py)$/.test(f));
 assert.equal(functions.length,12);
 assert.ok(functions.includes('secretj-botfolio.js'));
 assert.deepEqual(config.rewrites,[
 {source:'/api/email-destination',destination:'/api/legacy-email?__legacy_email_route=destination'},
 {source:'/api/test-email',destination:'/api/legacy-email?__legacy_email_route=test'},
 {source:'/api/secretj-duck',destination:'/api/legacy-email?__duck_route=tailor'},
 {source:'/api/secretj-duck-provider',destination:'/api/legacy-email?__duck_route=provider'},
 {source:'/duck/matcher/:path*',destination:'/api/legacy-email?__duck_route=runtime&__duck_path=:path*'}
 ]);
});
test('both rewritten routes preserve original handler status, body, headers, auth and methods',async()=>{
 const before={...process.env},oldFetch=global.fetch;
 Object.assign(process.env,{ADMIN_TOKEN:token,ALERT_EMAIL:'fixture@example.invalid',GITHUB_REPO:'example/repo',GITHUB_TOKEN:'fixture-not-real'});
 let fetches=0;
 global.fetch=async(url,opts)=>{fetches++;assert.match(url,/test-email\.yml\/(runs\?per_page=5|dispatches)$/);if(opts.method==='POST')return {ok:true,status:204};return {ok:true,json:async()=>({workflow_runs:[{id:1,status:'completed',conclusion:'success'}]})};};
 try{
  for(const [route,handler] of [['destination',destination],['test',emailTest]]){
   for(const method of ['GET','POST','PATCH','DELETE']){
    for(const provided of ['',token,'wrong']){
     const req={method,query:{__legacy_email_route:route},headers:{'x-admin-token':provided},body:{}};
     const original=await invoke(handler,req),routed=await invoke(router,req);
     // Timestamp is generated independently by the original handler.
     delete original.body.verified_at;delete routed.body.verified_at;
     assert.deepEqual(routed,original);
    }
   }
  }
  assert.equal(fetches,4);
  for(const route of [undefined,'unknown',['destination','test'],'__proto__']){
   const r=await invoke(router,{method:'GET',query:{__legacy_email_route:route},headers:{}});
   assert.equal(r.status,404);
  }
 }finally{global.fetch=oldFetch;for(const k of Object.keys(process.env))if(!(k in before))delete process.env[k];Object.assign(process.env,before);}
});

 test('Duck rewrites preserve handler rejection status and authentication; mixed routes fail closed',async()=>{
  const handlers={tailor:require('../lib/secretj/duck-ai-handler'),provider:require('../lib/secretj/duck-provider-handler')};
  for(const [route,handler] of Object.entries(handlers)){
    for(const method of ['GET','POST']){
      const req={method,query:{__duck_route:route},headers:{host:'example.com',origin:'https://example.com'},env:{SECRETJ_DUCK_ORIGINAL_ENABLED:'true',SECRETJ_DUCK_SIGNING_SECRET:'fixture-test-secret-01234567890123456789'},body:{}};
      const original=await invoke(handler,req),routed=await invoke(router,req);
      assert.equal(routed.status,original.status);assert.deepEqual(routed.body,original.body);assert.deepEqual(routed.headers,original.headers);assert.ok(routed.status>=400);
    }
  }
  for(const query of [{__duck_route:'unknown'},{__duck_route:['tailor','provider']},{__duck_route:'provider',__legacy_email_route:'test'}]){
    assert.equal((await invoke(router,{method:'POST',query,headers:{},body:{}})).status,404);
  }
});

test('Vercel native request preserves path, query, multipart bytes and same-origin identity',async()=>{
 const {requestFor}=require('../lib/secretj/duck-vercel-proxy');
 const {Readable}=require('node:stream');
 const data=Buffer.from('--fixture-boundary\r\nContent-Disposition: form-data; name="file"; filename="cv.pdf"\r\n\r\n%PDF-fixture\r\n--fixture-boundary--');
 const req=Readable.from([data]);
 Object.assign(req,{method:'POST',headers:{host:'www.jobsnow.tech',origin:'https://www.jobsnow.tech',cookie:'sj_session=fixture','content-type':'multipart/form-data; boundary=fixture-boundary'},query:{__duck_route:'runtime',__duck_path:'api/v1/resumes/upload',include_master:'true'}});
 const result=requestFor(req);
 assert.equal(result.url,'https://www.jobsnow.tech/duck/matcher/api/v1/resumes/upload?include_master=true');
 assert.equal(result.headers.get('origin'),'https://www.jobsnow.tech');
 assert.equal(result.headers.get('cookie'),'sj_session=fixture');
 assert.deepEqual(Buffer.from(await result.arrayBuffer()),data);
 for(const bad of ['../api','api/../../escape','api?x=1','api#x',['api','other']])assert.throws(()=>requestFor({method:'GET',headers:{host:'www.jobsnow.tech'},query:{__duck_path:bad}}));
});
