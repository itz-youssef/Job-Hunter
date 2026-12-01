'use strict';
const core=require('../lib/secretj/core');
const T=require('../lib/secretj/duck-matcher-ticket');
const env=(req,name)=>req.env?.[name]||process.env[name]||'';
module.exports=async(req,res)=>{
 try{
  core.allowedMethod(req,['POST']);const user=await core.requireAdmin(req),body=core.parseBody(req);
  if(body.expected_user_id!==user.id||body.consent!==true)throw core.fail(403,'Confirm this private pilot handoff.');
  const secret=env(req,'DUCK_MATCHER_SIGNING_SECRET'),owner=env(req,'DUCK_MATCHER_OWNER_ID'),raw=env(req,'DUCK_MATCHER_ORIGIN');
  let origin;try{const u=new URL(raw);if(u.protocol!=='https:'||u.username||u.password||u.pathname!=='/'||u.search||u.hash)throw Error();origin=u.origin;}catch{throw core.fail(503,'Original Resume Matcher pilot is not deployed yet.');}
  if(secret.length<32||!owner||user.id!==owner)throw core.fail(503,'Original Resume Matcher pilot is not configured for this account.');
  const ticket=T.sign({kind:'launch',sub:user.id,exp:Date.now()+90000,nonce:T.nonce()},secret);
  return core.reply(res,200,{ok:true,origin,ticket});
 }catch(e){return core.safeError(res,e);}
};
