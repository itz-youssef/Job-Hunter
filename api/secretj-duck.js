'use strict';
const core=require('../lib/secretj/core');
const Engine=require('../dist/assets/duck-engine');
const system=require('../lib/secretj/duck-prompt');
const budget=require('../lib/secretj/botfolio');
const {Buffer}=require('node:buffer');
const MODEL=budget.CHAT_MODEL, MAX_OUTPUT=2200;
const keyFor=req=>req.env?.GROQ_API_KEY||process.env.GROQ_API_KEY||'';
async function reserve(bucket,limit){
 const rows=await core.query("INSERT INTO public.sj_auth_attempts(key_hash,attempts,window_started_at) VALUES($1,1,now()) ON CONFLICT(key_hash) DO UPDATE SET attempts=CASE WHEN sj_auth_attempts.window_started_at < now()-interval '24 hours' THEN 1 ELSE sj_auth_attempts.attempts+1 END,window_started_at=CASE WHEN sj_auth_attempts.window_started_at < now()-interval '24 hours' THEN now() ELSE sj_auth_attempts.window_started_at END WHERE sj_auth_attempts.window_started_at < now()-interval '24 hours' OR sj_auth_attempts.attempts < $2::int RETURNING attempts",[core.hash('duck-tailor:'+bucket),limit]);
 if(!rows.length)throw core.fail(429,'Duck AI daily pilot limit reached. You can still tailor and edit manually.');
}
module.exports=async function(req,res){
 try{
  core.allowedMethod(req,['POST']);const user=await core.requireUser(req),key=keyFor(req);
  if(!key)throw core.fail(503,'Duck AI is not configured yet. You can still reorder, edit and export your draft.');
  const body=core.parseBody(req);
  if(body.expected_user_id!==user.id)throw core.fail(403,'Account changed. Reload Duck.');
  if(body.consent!==true)throw core.fail(400,'Confirm AI data sharing.');
  const description=core.validateText(body.description,12000,'Job description');
  if(!description||!Array.isArray(body.bullets)||!body.bullets.length||body.bullets.length>60)throw core.fail(400,'Provide a job description and CV bullets.');
  const ids=new Set();let total=0;
  for(const row of body.bullets){
   if(!row||!Number.isInteger(row.index)||row.index<0||row.index>2000||ids.has(row.index)||typeof row.text!=='string'||row.text.length>800||/[\r\n]/.test(row.text)||!Engine.isBullet(row.text))throw core.fail(400,'Invalid CV bullet.');
   ids.add(row.index);total+=row.text.length;
  }
  if(total>14000)throw core.fail(413,'CV bullet text is too long.');
  await reserve('user:'+user.id,3);await reserve('global',30);
  const messages=[{role:'system',content:system},{role:'user',content:JSON.stringify({description,bullets:body.bullets})}];
  const amount=Buffer.byteLength(JSON.stringify(messages),'utf8')+512+MAX_OUTPUT;
  // Share Botfolio's atomic provider ledger, and keep a conservative pilot ceiling.
  let reservation;try{reservation=await budget.reserveGroq(amount,MODEL,{tokenHeadroom:30000});}catch(error){if(error?.status===429)throw core.fail(429,'Shared AI capacity is busy. Try again later.');throw error;}
  let data,outcome='provider_error',reset={};
  try{
   const response=await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({model:MODEL,messages,max_completion_tokens:MAX_OUTPUT,reasoning_effort:'low',temperature:0.2,stream:false,response_format:{type:'json_object'}}),signal:AbortSignal.timeout(25000)});
   reset=budget.groqResetSnapshot(response.headers);
   if(response.status===429){outcome='rate_limited';throw core.fail(429,'AI provider is busy. Try again later.');}
   if(!response.ok)throw core.fail(503,'Duck AI provider unavailable. Your draft is unchanged.');
   outcome='invalid_response';data=await response.json();
   const choice=data?.choices?.[0];
   if(choice?.finish_reason&&choice.finish_reason!=='stop')throw core.fail(503,'AI returned an incomplete draft.');
   let parsed;try{parsed=JSON.parse(choice?.message?.content||'');}catch{throw core.fail(503,'AI returned an invalid response. Your draft is unchanged.');}
   if(!Array.isArray(parsed?.suggestions))throw core.fail(503,'AI returned an invalid response.');
   const lines=[];for(const r of body.bullets)lines[r.index]=r.text;
   const suggestions=Engine.validateSuggestions(lines,parsed.suggestions).map(({index,text})=>({index,text}));
   outcome='success';
   return core.reply(res,200,{ok:true,suggestions});
  }finally{try{await budget.settleGroq(reservation,amount,data?.usage?.total_tokens,outcome,reset);}catch{/* Retain reservation on telemetry failure. */}}

 }catch(error){return core.safeError(res,error);}
};
