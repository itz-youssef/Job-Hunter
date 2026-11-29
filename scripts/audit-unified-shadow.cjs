'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks');
const T=require('../research/occupational-taxonomy.cjs'),U=require('../research/unified-shadow.cjs'),E=require('../research/shadow-engine.cjs'),prefs=require('../dist/assets/secretj-job-preferences');
const [dir,source,stateFile,approvedFile]=process.argv.slice(2);
const read=(p,fallback)=>p&&fs.existsSync(p)?JSON.parse(fs.readFileSync(p,'utf8')):fallback;
const raw=read(source),jobs=read('dist/data.json').jobs,state=read(stateFile,{}),old=read(approvedFile,{rules:[]}).rules;
const full=T.build(raw),compact=U.compact(full),dict=U.hydrate(compact),approved=U.approve(state,jobs,dict,old),engine=U.engine(dict,approved);
const route={neither:0,family_only:0,career_only:0,both:0},changes=[];let preserved=0,knownLevel=0,checks=0;
const baseStart=performance.now(),baseline=jobs.map(job=>prefs.prepare(job)),baselineMs=performance.now()-baseStart;
const start=performance.now(),prepared=jobs.map(job=>engine.prepare(job)),shadowMs=performance.now()-start;
const rows=jobs.map((job,i)=>({job,base:baseline[i],after:prepared[i],resolved:engine.resolve(job,baseline[i])}));
const familyIndex=new Map(),levelIndex=new Map(),egyptIndex=new Set();
const add=(index,key,i)=>{if(!index.has(key))index.set(key,new Set());index.get(key).add(i);};
for(let i=0;i<rows.length;i++){const a=rows[i].after;for(const f of a.fields)add(familyIndex,f,i);if(a.level.level)add(levelIndex,a.level.level,i);if(a.inEgypt)egyptIndex.add(i);}
const union=(index,keys)=>new Set(keys.flatMap(k=>[...(index.get(k)||[])]));
function indexedCandidates(f){
 const sets=[];
 if(f.role_families?.length)sets.push(union(familyIndex,f.role_families));
 if(f.career_levels?.length)sets.push(union(levelIndex,f.career_levels));
 else if(f.internships)sets.push(union(levelIndex,['internship']));
 if(f.egypt_only)sets.push(egyptIndex);
 if(!sets.length)return rows.map((_,i)=>i);
 sets.sort((a,b)=>a.size-b.size);return [...sets[0]].filter(i=>sets.every(x=>x.has(i)));
}
const families=prefs.categories.map(x=>x.key),levels=prefs.careerLevels.map(x=>x.key),filters=[...families.map(k=>({role_families:[k]})),...levels.map(k=>({career_levels:[k]})),{egypt_only:true},{max_experience_years:2},{internships:true},{role_families:['software'],career_levels:['junior','entry'],egypt_only:true}];
for(const {job,base,after,resolved:r} of rows){
 if(!base.fields.includes('other')){assert.deepEqual(after.fields,base.fields);preserved++;}
 if(base.level.level){assert.equal(after.level.level,base.level.level);knownLevel++;}
 assert.deepEqual(after.early,base.early);assert.equal(after.years,base.years);assert.equal(after.inEgypt,base.inEgypt);
 route[r.needs.family?(r.needs.career?'both':'family_only'):(r.needs.career?'career_only':'neither')]++;
 if(JSON.stringify(base.fields)!==JSON.stringify(after.fields)||base.level.level!==after.level.level)changes.push({title:job.title,company:job.company,fingerprint:E.fingerprint(job),before:{families:base.fields,level:base.level.level},after:{families:after.fields,level:after.level.level},description:String(job.description||'').slice(0,700),source:r.family_source});
 for(const f of filters){const b=prefs.assessPrepared(job,f,base),a=prefs.assessPrepared(job,f,after);checks++;if(b.match&&!a.match&&!(base.fields.includes('other')&&f.role_families?.includes('other')))throw Error('existing-match-regression '+job.title);}
}
let indexedChecks=0,indexedRows=0,fullScanRows=0;
for(const f of filters){
 const full=rows.flatMap(({job,after},i)=>prefs.assessPrepared(job,f,after).match?[i]:[]);
 const candidates=indexedCandidates(f);indexedRows+=candidates.length;fullScanRows+=rows.length;
 const selected=candidates.filter(i=>prefs.assessPrepared(rows[i].job,f,rows[i].after).match).sort((a,b)=>a-b);
 assert.deepEqual(selected,full,'indexed preference matching mismatch');indexedChecks++;
}
const familyRef=read('benchmarks/semantic-role-reference.json',{}).cases||[];
const metrics=fn=>E.metrics(familyRef.filter(c=>typeof c.expected==='boolean').map(c=>({expected:c.expected,actual:fn(c).some(k=>(c.preference||[]).includes(k))})));
const baselineMetrics=metrics(j=>E.baseline(j).families),shadowMetrics=metrics(j=>engine.resolve(j).families);
const levelRef=read('research/level-reference.json',{}).cases||[];
const levelMetrics=fn=>({n:levelRef.length,correct:levelRef.filter(c=>fn(c)===c.expected).length});
const report={mode:'shadow',production_unchanged:true,version:compact.version,approved_count:approved.length,catalog_jobs:jobs.length,known_family_preserved:preserved,known_level_preserved:knownLevel,route,preference_checks:checks,performance:{baseline_prepare_ms:Math.round(baselineMs),shadow_prepare_ms:Math.round(shadowMs),indexed_filters_checked:indexedChecks,indexed_candidate_rows:indexedRows,full_scan_rows:fullScanRows},reference_benchmark:{basis:'Existing small frozen references, not representative production accuracy',family:{baseline:baselineMetrics,shadow:shadowMetrics},career:{baseline:levelMetrics(j=>E.baseline(j).level),shadow:levelMetrics(j=>engine.resolve(j).level)}},mapped:full.stats,usable_titles:Object.keys(full.entries).length,ambiguous_titles:Object.keys(full.ambiguous).length,changes:changes.length,production_gate:false,accuracy_note:'Catalog invariant and simulated preference/alert matcher checks only; no external delivery or human-labeled accuracy claim.'};
fs.mkdirSync(dir,{recursive:true});for(const [name,value] of [['unified-dictionary.json',compact],['approved-additions.json',{mode:'shadow',rules:approved}],['unified-audit.json',{...report,changes_detail:changes}],['occupation-decisions.json',full.decisions]])fs.writeFileSync(path.join(dir,name),JSON.stringify(value)+'\n');
console.log('UNIFIED_AUDIT '+JSON.stringify(report));console.log('UNIFIED_CHANGES '+JSON.stringify(changes));
