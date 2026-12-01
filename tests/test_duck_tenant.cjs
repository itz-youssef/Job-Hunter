'use strict';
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
