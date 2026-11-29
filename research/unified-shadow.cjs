'use strict';
const fs=require('node:fs'),crypto=require('node:crypto');
const T=require('./occupational-taxonomy.cjs'),E=require('./shadow-engine.cjs');
const prefs=require('../dist/assets/secretj-job-preferences'),core=require('../dist/assets/secretj-job-family-dictionary'),eligibility=require('../dist/assets/secretj-eligibility-core');
const sha=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
function compact(d){
 if(d.sources?.onet?.version!=='31.0'||d.sources?.esco?.version!=='1.2.1'||d.stats.onet.occupations!==1016||d.stats.esco.occupations!==3039)throw Error('dual-source-required');
 const body={schema:1,mode:'shadow',sources:d.sources,stats:d.stats,core_digest:sha(prefs.exportDictionary()),entries:d.entries,ambiguous:Object.keys(d.ambiguous).sort()};
 return {...body,version:sha(body)};
}
function hydrate(d){
 if(!d||d.schema!==1||d.mode!=='shadow'||d.sources?.onet?.version!=='31.0'||d.sources?.esco?.version!=='1.2.1'||d.stats?.onet?.occupations!==1016||d.stats?.esco?.occupations!==3039)throw Error('invalid-unified-dictionary');
 const {version,...body}=d;if(sha(body)!==version||d.core_digest!==sha(prefs.exportDictionary()))throw Error('unified-dictionary-integrity');
 if(!Array.isArray(d.ambiguous)||!d.entries||typeof d.entries!=='object')throw Error('invalid-unified-index');
 for(const [title,v] of Object.entries(d.entries))if(!title||!E.families.has(v.family)||!Array.isArray(v.sources)||!v.sources.length)throw Error('invalid-unified-entry');
 return {...d,ambiguous:Object.fromEntries(d.ambiguous.map(k=>[k,true]))};
}
function load(file){return hydrate(JSON.parse(fs.readFileSync(file,'utf8')));}
const scope=r=>r.kind+':'+(r.job_fingerprint?'job:'+r.job_fingerprint:'brand:'+E.norm(r.company)+':'+E.norm(r.alias));
const value=r=>r.kind==='family'?r.family:r.level;
function validateApproval(r){if(!r?.key||!['family','career'].includes(r.kind)||!(r.kind==='family'?E.families:E.levels).has(value(r))||(!r.job_fingerprint&&(!r.alias||r.kind!=='career'))||!r.evidence?.url||!r.evidence?.quote||r.status!=='cross-checked'||new Set(r.models||[]).size<2||!r.approval?.review_id)throw Error('invalid-approved-addition');}
function mergeApproved(old,next){
 const map=new Map(),scopes=new Set();
 for(const r of old){validateApproval(r);if(map.has(r.key)||scopes.has(scope(r)))throw Error('duplicate-approved-scope');map.set(r.key,r);scopes.add(scope(r));}
 for(const r of next){validateApproval(r);if(map.has(r.key)||scopes.has(scope(r)))continue;map.set(r.key,r);scopes.add(scope(r));}
 const rows=[...map.values()];for(let i=0;i<old.length;i++)if(JSON.stringify(rows[i])!==JSON.stringify(old[i]))throw Error('approved-additions-overwrite');
 return rows;
}
const sourceText=j=>E.plain(String(j.description||'')+' '+String(j.requirements||'')+' '+String(j.seniority||j.career_level||j.experience_level||j.level||''));
function reviewMatches(r,v){
 if(!v.id||v.kind!==r.kind||v.verdict!=='supported'||v.decision!=='audit-supported'||v.initial_status!=='candidate'||v.proposed!==value(r)||E.norm(v.company)!==E.norm(r.company)||!v.origin_model||!v.judge_model||v.origin_model===v.judge_model||!v.origin_slot||!v.judge_slot||v.origin_slot===v.judge_slot||!v.verified_quotes?.length)return false;
 if(r.job_fingerprint)return (v.job_fingerprint===r.job_fingerprint||(!v.job_fingerprint&&r.kind==='family'))&&v.job_url===r.evidence.url&&E.norm(v.title)===E.norm(r.title);
 return v.source_url===r.evidence.url&&E.norm(v.title)===E.norm(r.alias);
}
function approve(state,jobs,dict,old=[]){
 const rules=[...(state.family_rules||[]),...(state.career_rules||[])],byFP=new Map(jobs.map(x=>[E.fingerprint(x),x])),next=[];
 for(const r of rules){
  if(r.status!=='cross-checked'||new Set(r.models||[]).size<2||rules.some(x=>scope(x)===scope(r)&&value(x)!==value(r)))continue;
  const matches=(state.semantic_reviews||[]).filter(v=>reviewMatches(r,v));if(!matches.length)continue;
  if(r.job_fingerprint){
   const job=byFP.get(r.job_fingerprint);if(!job)continue;
   if(r.kind==='family'&&!T.classify(job,dict).families.includes('other'))continue;
   if(r.kind==='career'&&E.baseline(job).level)continue;
   const source=r.kind==='family'?E.plain(job.description):sourceText(job);
   if(!matches.some(v=>v.verified_quotes.every(q=>q.length>=20&&source.includes(E.plain(q)))&&(r.kind==='career'||v.verified_quotes.length>=2)))continue;
   if(!source.includes(E.plain(r.evidence.quote)))continue;
   const id=E.fingerprint(job),doc={id:'approval',job_id:id,company:job.company,url:r.evidence.url,text:r.kind==='family'?E.plain('Title: '+job.title+' Department: '+E.dept(job)+' Duties: '+job.description):E.plain(String(job.description||'')+' '+String(job.requirements||'')),duties:E.plain(job.description)};
   const proposal={kind:r.kind,job_id:id,evidence_id:'approval',family:r.family,level:r.level,quote:r.evidence.quote,corroboration:r.evidence.corroboration};
   const checked=E.validateDetailed(proposal,new Map([['approval',doc]]),new Map([[id,job]]),r.models[0],r.evidence.checked_at);
   if(!checked.rule||checked.rule.key!==r.key)continue;
  }else if(!matches.some(v=>v.verified_quotes.some(q=>E.contains(q,r.alias))))continue;
  next.push({...r,approval:{review_id:matches[0].id,origin_model:matches[0].origin_model,judge_model:matches[0].judge_model}});
 }
 return mergeApproved(old,next);
}
function engine(dict,approved=[]){
 const index=new Map(),brands=new Map();
 for(const r of approved){validateApproval(r);if(r.job_fingerprint){index.set(r.kind+':'+r.job_fingerprint,r);}else{const k=E.norm(r.company);if(!brands.has(k))brands.set(k,[]);brands.get(k).push(r);}}
 function resolve(job,prepared){
  const b=prepared?{level:prepared.level?.level??null,families:prepared.fields}:E.baseline(job),f=T.classify(job,dict,b.families),fp=E.fingerprint(job);let families=f.families,level=b.level,levelRule=null,familyRule=null;
  if(families.includes('other')){const r=index.get('family:'+fp);if(r){families=core.software_parent_families.includes(r.family)?[r.family,'software']:[r.family];familyRule=r.key;}}
  if(!level){const exact=index.get('career:'+fp),found=[...(exact?[exact]:[]),...(brands.get(E.norm(job.company))||[]).filter(r=>E.contains(job.title,r.alias))];const levels=new Set(found.map(r=>r.level));if(levels.size===1){const r=found[0],years=eligibility.extractExperience?.(job)?.minimum;if(!(years!=null&&years>2&&['internship','entry'].includes(r.level))){level=r.level;levelRule=r.key;}}}
  return {families,level,family_source:familyRule?'adaptive':f.source,level_source:levelRule?'adaptive':b.level?'core':'unknown',family_rule:familyRule,level_rule:levelRule,needs:{family:families.includes('other'),career:!level}};
 }
 function prepare(job,base){const facts=base||prefs.prepare(job),r=resolve(job,facts);return {...facts,fields:r.families,level:{...facts.level,level:r.level,evidence:[...(facts.level?.evidence||[]),...(r.level_rule?['Shadow approved rule: '+r.level_rule]:[])],confidence:r.level_rule?'shadow-approved':facts.level?.confidence}};}
 return {resolve,prepare,version:sha([dict.version,approved])};
}
module.exports={compact,hydrate,load,approve,mergeApproved,engine,sha,sourceText};
