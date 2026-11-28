'use strict';
// Wrangler's esbuild transforms function source. Compute the same fingerprint
// as the Node publisher before bundling, not from transformed runtime strings.
const fs=require('node:fs');
const path=require('node:path');
const catalog=require('../lib/secretj/dictionary-catalog');
const cache=require('../lib/secretj/preference-cache');
const stamp={catalog:catalog.version,qualification:cache.fingerprint};
if(Object.values(stamp).some(v=>!/^[a-f0-9]{64}$/.test(v)))throw Error('Invalid matcher build stamp');
fs.writeFileSync(path.resolve(__dirname,'../cloudflare/site/matcher-build.cjs'),"'use strict';\nmodule.exports="+JSON.stringify(stamp)+";\n");
console.log('Canonical dictionary build fingerprint:',stamp.catalog);
