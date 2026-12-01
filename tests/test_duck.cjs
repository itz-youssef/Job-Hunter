'use strict';
process.env.NODE_ENV='test';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
test('Duck has exactly one native tailoring path and no legacy text engine',()=>{
 const html=fs.readFileSync('dist/duck.html','utf8'),js=fs.readFileSync('dist/assets/duck.js','utf8');
 assert.equal((html.match(/id="native-builder"/g)||[]).length,1);
 assert.match(html,/id="native-builder"[^>]*>Generate Tailored CV/);
 assert.doesNotMatch(html,/duck-engine\.js|id="draft-panel"|id="tailor-run"|id="ai-run"|id="print-cv"/);
 assert.doesNotMatch(js,/DuckEngine|\/api\/secretj-duck['"]|window\.print\(|tailored-cv\.txt/);
 assert.match(js,/form\.append\('file',new Blob\(\[bytes\],\{type:cv\.mime\}\),cv\.name\)/);
 assert.match(js,/autoGenerate:true/);
 assert.match(js,/\/duck\/matcher\/api\/v1\/resumes\/upload/);
 assert.equal(fs.existsSync('dist/assets/duck-engine.js'),false);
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

test('legacy text drafting endpoint is retired and cannot make provider calls',async()=>{
 const handler=require('../lib/secretj/duck-ai-handler');
 const previous=global.fetch;
 global.fetch=async()=>{throw Error('retired API must not contact provider');};
 try{
  const result=await new Promise((resolve,reject)=>{
   const res={setHeader(){},end(body){resolve({status:this.statusCode,body:JSON.parse(body)});}};
   handler({method:'POST',body:{consent:true}},res).catch(reject);
  });
  assert.equal(result.status,410);
  assert.equal(result.body.ok,false);
 }finally{global.fetch=previous;}
});
