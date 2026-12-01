'use strict';
const {createHmac,timingSafeEqual,randomBytes}=require('node:crypto');
function sign(payload,secret){if(typeof secret!=='string'||secret.length<32)throw Error('Matcher signing secret unavailable');const encoded=Buffer.from(JSON.stringify(payload)).toString('base64url');return encoded+'.'+createHmac('sha256',secret).update(encoded).digest('base64url');}
function verify(token,secret,kind,owner,now=Date.now()){
 if(typeof token!=='string'||token.length>2048||typeof secret!=='string'||secret.length<32)return null;
 try{const [raw,sig,...extra]=token.split('.');if(extra.length||!raw||!sig)return null;const expected=createHmac('sha256',secret).update(raw).digest();const got=Buffer.from(sig,'base64url');if(got.length!==expected.length||!timingSafeEqual(got,expected))return null;const p=JSON.parse(Buffer.from(raw,'base64url').toString('utf8'));if(p.kind!==kind||p.sub!==owner||!Number.isSafeInteger(p.exp)||p.exp<=now||p.exp>now+(kind==='launch'?120000:28800000)||typeof p.nonce!=='string'||!/^[a-f0-9]{32}$/.test(p.nonce))return null;return p;}catch{return null;}
}
const nonce=()=>randomBytes(16).toString('hex');
module.exports={sign,verify,nonce};
