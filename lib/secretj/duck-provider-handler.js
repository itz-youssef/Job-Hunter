'use strict';
const {createHmac,timingSafeEqual}=require('node:crypto');
const {Buffer}=require('node:buffer');
const core=require('./core'),budget=require('./botfolio');
const env=(req,name)=>req.env?.[name]||process.env[name]||'';
function ownerFor(token,secret,now=Math.floor(Date.now()/1000)){
 if(typeof token!=='string'||token.length>1024||typeof secret!=='string'||secret.length<32)return null;
 try{
  const [raw,signature,...rest]=token.split('.');if(rest.length||!raw||!signature)return null;
  const expected=createHmac('sha256',secret).update(raw).digest(),actual=Buffer.from(signature,'base64url');
  if(expected.length!==actual.length||!timingSafeEqual(expected,actual))return null;
  const p=JSON.parse(Buffer.from(raw,'base64url').toString('utf8'));
  if(p.aud!=='secretj-duck-v1'||p.purpose!=='llm'||!Number.isSafeInteger(p.iat)||!Number.isSafeInteger(p.exp)||p.iat<now-120||p.iat>now+5||p.exp<=now||p.exp>p.iat+120||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(p.sub))return null;
  return p.sub;
 }catch{return null;}
}
async function reserveOwner(owner){
 const rows=await core.query("INSERT INTO public.sj_auth_attempts(key_hash,attempts,window_started_at) VALUES($1,1,now()) ON CONFLICT(key_hash) DO UPDATE SET attempts=CASE WHEN sj_auth_attempts.window_started_at<now()-interval '24 hours' THEN 1 ELSE sj_auth_attempts.attempts+1 END,window_started_at=CASE WHEN sj_auth_attempts.window_started_at<now()-interval '24 hours' THEN now() ELSE sj_auth_attempts.window_started_at END WHERE sj_auth_attempts.window_started_at<now()-interval '24 hours' OR sj_auth_attempts.attempts<40 RETURNING attempts",[core.hash('duck-native-llm:'+owner)]);
 if(!rows.length)throw core.fail(429,'Duck daily provider-call limit reached.');
}
async function handler(req,res){
 try{
  if(req.method!=='POST')throw core.fail(405,'Method not allowed.');
  if(env(req,'SECRETJ_DUCK_ORIGINAL_ENABLED')!=='true')throw core.fail(503,'Original builder is not released.');
  const owner=ownerFor(req.headers?.['x-secretj-duck-llm'],env(req,'SECRETJ_DUCK_SIGNING_SECRET'));
  if(!owner)throw core.fail(401,'Invalid service authentication.');
  const members=env(req,'SECRETJ_DUCK_MEMBER_ENABLED')==='true';
  const users=await core.query('SELECT id FROM public.sj_users WHERE id=$1 AND is_active=true AND (role=$2 OR $3::boolean) LIMIT 1',[owner,'admin',members]);
  if(!users.length)throw core.fail(403,'Pilot access denied.');
  const body=core.parseBody(req),key=env(req,'GROQ_API_KEY');
  if(!key)throw core.fail(503,'AI provider is not configured.');
  const messages=body.messages,max=body.max_completion_tokens;
  if(!Array.isArray(messages)||!messages.length||messages.length>20||messages.some(m=>!m||!['system','user','assistant'].includes(m.role)||typeof m.content!=='string')||!Number.isInteger(max)||max<1||max>32768)throw core.fail(400,'Invalid completion request.');
  const amount=Buffer.byteLength(JSON.stringify(messages),'utf8')+512+max;
  if(amount>90000)throw core.fail(413,'AI request exceeds pilot budget.');
  const payload={model:budget.CHAT_MODEL,messages:messages.map(({role,content})=>({role,content})),max_completion_tokens:max,reasoning_effort:'low',stream:false};
  if(typeof body.temperature==='number'&&Number.isFinite(body.temperature)&&body.temperature>=0&&body.temperature<=2)payload.temperature=body.temperature;
  if(body.response_format?.type==='json_object')payload.response_format={type:'json_object'};
  await reserveOwner(owner);
  const reservation=await budget.reserveGroq(amount,budget.CHAT_MODEL,{tokenHeadroom:30000});
  let data,outcome='provider_error',reset={};
  try{
   const r=await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(90000)});
   reset=budget.groqResetSnapshot(r.headers);
   if(r.status===429){outcome='rate_limited';throw core.fail(429,'Shared provider is busy.');}
   if(!r.ok)throw core.fail(503,'Shared provider unavailable.');
   outcome='invalid_response';data=await r.json();
   if(!Array.isArray(data.choices)||!data.choices.length)throw core.fail(503,'Invalid provider response.');
   outcome='success';return core.reply(res,200,data);
  }finally{try{await budget.settleGroq(reservation,amount,data?.usage?.total_tokens,outcome,reset);}catch{/* Conservative reservation retained. */}}
 }catch(e){return core.safeError(res,e);}
}
module.exports=handler;
module.exports.ownerFor=ownerFor;
