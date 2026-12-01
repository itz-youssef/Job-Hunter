'use strict';
// Vercel transport adapter: keep all four public routes under the function cap.
// Each handler retains its own authentication, authorization, methods and I/O.
module.exports=function legacyEmailRouter(req,res){
  const route=req.query?.__legacy_email_route,duck=req.query?.__duck_route;
  if(route===undefined){
    if(duck==='tailor')return require('../lib/secretj/duck-ai-handler')(req,res);
    if(duck==='runtime')return require('../lib/secretj/duck-vercel-proxy').handler(req,res);
    if(duck==='provider')return require('../lib/secretj/duck-provider-handler')(req,res);
  }
  if(duck===undefined&&route==='destination')return require('../lib/legacy-email/email-destination')(req,res);
  if(duck===undefined&&route==='test')return require('../lib/legacy-email/test-email')(req,res);
  res.statusCode=404;
  res.setHeader('Content-Type','application/json; charset=utf-8');
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  return res.end(JSON.stringify({error:'Not found'}));
};
