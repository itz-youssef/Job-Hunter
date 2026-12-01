'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const T=require('../lib/secretj/duck-matcher-ticket');
const secret='s'.repeat(64),owner='pilot-owner',now=Date.now();
test('launch ticket is bound to owner, kind and expiry and rejects tampering',()=>{
 const p={kind:'launch',sub:owner,exp:now+90000,nonce:T.nonce()};
 const token=T.sign(p,secret);assert.deepEqual(T.verify(token,secret,'launch',owner,now),p);
 assert.equal(T.verify(token,secret,'launch','other',now),null);
 assert.equal(T.verify(token,secret,'session',owner,now),null);
 assert.equal(T.verify(token,secret,'launch',owner,now+90001),null);
 assert.equal(T.verify(token+'x',secret,'launch',owner,now),null);
 assert.equal(T.verify(token,'x'.repeat(64),'launch',owner,now),null);
});
test('gateway and site share identical ticket implementation',()=>{
 assert.equal(fs.readFileSync('lib/secretj/duck-matcher-ticket.js','utf8'),fs.readFileSync('duck-matcher/ticket.cjs','utf8'));
});
test('complete upstream is pinned and native APIs are used, with no public upstream port',()=>{
 const prep=fs.readFileSync('duck-matcher/prepare.sh','utf8'),compose=fs.readFileSync('duck-matcher/compose.yml','utf8'),gateway=fs.readFileSync('duck-matcher/gateway.cjs','utf8');
 assert.match(prep,/959e4587dab33d7ff849d822b8182e11e7669dfc/);assert.match(prep,/git clone/);
 assert.match(compose,/context: \.\/upstream/);assert.match(compose,/127\.0\.0\.1:4100:4100/);
 assert.doesNotMatch(compose,/3000:3000/);
 assert.match(gateway,/\/api\/v1\/resumes\/upload/);assert.match(gateway,/location\.replace\("\/tailor"\)/);
 assert.match(gateway,/if\(!session\(req\)\)/);assert.match(gateway,/used\.has\(p\.nonce\)/);
});
