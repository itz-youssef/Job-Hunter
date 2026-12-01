'use strict';
process.env.NODE_ENV='test';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const D=require('../dist/assets/duck-engine');
test('Duck ranks existing bullets but preserves sections and facts',()=>{
 const source='2025\n- Used SQL\n- Built React components\nPROJECTS\n- Python';
 const result=D.tailor(source,'React components frontend');
 assert.equal(result.text,'2025\n- Built React components\n- Used SQL\nPROJECTS\n- Python');
 assert.equal(result.reordered,2);
 assert.deepEqual(D.bulletOrder(['a','a','b'],['a','b','a']),[0,2,1]);
 assert.equal(D.bulletOrder(['- Python'],['- Java']),null);
 assert.throws(()=>D.tailor('','React'));
});
test('AI suggestions must preserve numeric facts and be existing bullet edits',()=>{
 assert.deepEqual(D.validateSuggestions(['- Improved speed 20%'],[{index:0,text:'- Improved speed 90%'}]),[]);
 assert.deepEqual(D.validateSuggestions(['2025'],[{index:0,text:'- Built tools 2025'}]),[]);
 assert.equal(D.validateSuggestions(['- Built Python tools'],[{index:0,text:'- Developed Python tools'}]).length,1);
});
test('Duck is a separate product and old tool navigation is removed',()=>{
 const index=fs.readFileSync('dist/index.html','utf8'),account=fs.readFileSync('dist/account.html','utf8'),duck=fs.readFileSync('dist/duck.html','utf8'),landing=fs.readFileSync('dist/assets/secretj-landing.js','utf8');
 assert.doesNotMatch(index,/data-page="resume"/);assert.doesNotMatch(account,/data-view="applications"/);
 assert.match(index,/\/duck\.html/);assert.match(landing,/03 \/ APPLICATION WORKSPACE/);
 assert.match(duck,/id="tailor"/);assert.match(duck,/id="applications"/);
});
test('Duck has responsive and print styles and account-scoped integration',()=>{
 const css=fs.readFileSync('dist/assets/duck.css','utf8'),js=fs.readFileSync('dist/assets/duck.js','utf8');
 assert.match(css,/@media\(max-width:820px\)/);assert.match(css,/@media\(max-width:560px\)/);assert.match(css,/@media print/);
 assert.match(js,/expected_user_id:id/);assert.match(js,/scope\('cv'\)/);assert.match(js,/scope\('saved'\)/);
 assert.match(js,/scope\('applications'\)/);
});

test('Duck uses existing Groq secret, shared budget and rejects fabricated numeric claims',async()=>{
 const core=require('../lib/secretj/core'),handler=require('../lib/secretj/duck-ai-handler'),B=require('../lib/secretj/botfolio');
 const calls=[],uid='duck-test-user',previous=global.fetch;
 core.setQueryForTests(async(sql,args)=>{
  calls.push({sql,args});
  if(sql.includes('FROM public.sj_sessions s JOIN public.sj_users u'))return [{id:uid,role:'member',is_active:true}];
  if(sql.includes('sj_auth_attempts'))return [{attempts:1}];
  if(sql.includes('sj_botfolio_groq_budget'))return [{id:1}];
  throw Error('Unexpected SQL');
 });
 let requests=0;
 global.fetch=async(url,opts)=>{
  requests++;assert.equal(url,'https://api.groq.com/openai/v1/chat/completions');
  assert.equal(opts.headers.Authorization,'Bearer fake-test-key');
  const request=JSON.parse(opts.body);assert.equal(request.model,B.CHAT_MODEL);assert.equal(request.max_completion_tokens,2200);
  return {ok:true,status:200,headers:new Headers(),json:async()=>({choices:[{finish_reason:'stop',message:{content:JSON.stringify({suggestions:[{index:0,text:'- Improved performance 90%'},{index:1,text:'- Developed Python tools'}]})}}],usage:{total_tokens:300}})};
 };
 const invoke=(consent=true)=>new Promise((resolve,reject)=>{
  const res={setHeader(){},end(body){resolve({status:this.statusCode,body:JSON.parse(body)});}};
  handler({method:'POST',headers:{host:'example.com',origin:'https://example.com',cookie:'sj_session='+Buffer.from('A'.repeat(32)).toString('base64url')},env:{GROQ_API_KEY:'fake-test-key'},body:{expected_user_id:uid,consent,description:'Python engineer',bullets:[{index:0,text:'- Improved performance 20%'},{index:1,text:'- Built Python tools'}]}},res).catch(reject);
 });
 try{
  assert.equal((await invoke(false)).status,400);assert.equal(requests,0);
  const result=await invoke();assert.equal(result.status,200);assert.deepEqual(result.body.suggestions,[{index:1,text:'- Developed Python tools'}]);assert.equal(requests,1);
  const reservation=calls.find(c=>c.sql.includes('INSERT INTO public.sj_botfolio_groq_budget'));
  assert.ok(reservation);assert.equal(reservation.args[3],B.GROQ_ROLLING_TOKEN_CAP-30000);
  assert.ok(calls.some(c=>c.sql.includes('UPDATE public.sj_botfolio_groq_budget')&&c.args[1]===300));
 }finally{global.fetch=previous;core.setQueryForTests(null);}
});
