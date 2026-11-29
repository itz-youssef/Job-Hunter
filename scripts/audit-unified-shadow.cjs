'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const T=require('../research/occupational-taxonomy.cjs'),U=require('../research/unified-shadow.cjs'),E=require('../research/shadow-engine.cjs'),prefs=require('../dist/assets/secretj-job-preferences');
const [dir,source,stateFile,approvedFile]=process.argv.slice(2);
const read=(p,fallback)=>p&&fs.existsSync(p)?JSON.parse(fs.readFileSync(p,'utf8')):fallback;
const raw=read(source),jobs=read('dist/data.json').jobs,state=read(stateFile,{}),old=read(approvedFile,{rules:[]}).rules;
const full=T.build(raw),compact=U.compact(full),dict=U.hydrate(compact),approved=U.approve(state,jobs,dict,old),engine=U.engine(dict,approved);
const route={neither:0,family_only:0,career_only:0,both:0},changes=[];let preserved=0,knownLevel=0,checks=0;
const start=performance.now(),rows=jobs.map(job=>({job,base:prefs.prepare(job),after:engine.prepare(job),resolved:engine.resolve(job)})),elapsed=performance.now()-start;
const families=prefs.categories.map(x=>x.key),levels=prefs.careerLevels.map(x=>x.key),filters=[...families.map(k=>({role_families:[k]})),...levels.map(k=>({career_levels:[k]})),{egypt_only:true},{max_experience_years:2},{internships:true},{role_families:['software'],career_levels:['junior','entry'],egypt_only:true}];
for(const {job,base,after,resolved:r} of rows){
 if(!base.fields.includes('other')){assert.deepEqual(after.fields,base.fields);preserved++;}
 if(base.level.level){assert.equal(after.level.level,base.level.level);knownLevel++;}
 assert.deepEqual(after.early,base.early);assert.equal(after.years,base.years);assert.equal(after.inEgypt,base.inEgypt);
 route[r.needs.family?(r.needs.career?'both':'family_only'):(r.needs.career?'career_only':'neither')]++;
 if(JSON.stringify(base.fields)!==JSON.stringify(after.fields)||base.level.level!==after.level.level)changes.push({title:job.title,company:job.company,fingerprint:E.fingerprint(job),before:{families:base.fields,level:base.level.level},after:{families:after.fields,level:after.level.level},description:String(job.description||'').slice(0,700),source:r.family_source});
 for(const f of filters){const b=prefs.assessPrepared(job,f,base),a=prefs.assessPrepared(job,f,after);checks++;if(b.match&&!a.match&&!(base.fields.includes('other')&&f.role_families?.includes('other')))throw Error('existing-match-regression '+job.title);}
}
const report={mode:'shadow',production_unchanged:true,version:compact.version,approved_count:approved.length,catalog_jobs:jobs.length,known_family_preserved:preserved,known_level_preserved:knownLevel,route,preference_checks:checks,elapsed_ms:Math.round(elapsed),mapped:full.stats,usable_titles:Object.keys(full.entries).length,ambiguous_titles:Object.keys(full.ambiguous).length,changes:changes.length,production_gate:false,accuracy_note:'Catalog invariant and simulated preference/alert matcher checks only; no external delivery or human-labeled accuracy claim.'};
fs.mkdirSync(dir,{recursive:true});for(const [name,value] of [['unified-dictionary.json',compact],['approved-additions.json',{mode:'shadow',rules:approved}],['unified-audit.json',{...report,changes_detail:changes}],['occupation-decisions.json',full.decisions]])fs.writeFileSync(path.join(dir,name),JSON.stringify(value)+'\n');
console.log('UNIFIED_AUDIT '+JSON.stringify(report));console.log('UNIFIED_CHANGES '+JSON.stringify(changes));
