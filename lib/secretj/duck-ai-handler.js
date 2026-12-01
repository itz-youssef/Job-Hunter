'use strict';
// Retire the former text-draft API while preserving the explicit public route.
// Never send an old client to the obsolete model or modify an uploaded CV.
const core=require('./core');
module.exports=async function(req,res){
 return core.reply(res,410,{ok:false,error:'This CV drafting endpoint is retired. Open Duck Tailor CV to use the PDF editor.'});
};
