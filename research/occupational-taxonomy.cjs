'use strict';
// Shadow only. Deliberately never imported by the production matcher.
const prefs=require('../dist/assets/secretj-job-preferences');
const core=require('../dist/assets/secretj-job-family-dictionary');
const E=require('./shadow-engine.cjs');
const norm=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}+#]+/gu,' ').trim().replace(/\s+/g,' ');
const allowed=new Set(core.categories.filter(c=>c.key!=='other').map(c=>c.key));
const coreIndex=new Map(core.categories.flatMap(c=>c.job_titles.map(t=>[norm(t),c.key])));
// Explicit occupation-level mappings, not regex guessing from thousands of
// aliases. Unmapped occupations remain unknown. Broad occupations are omitted.
const curated=Object.freeze({
 'software developers':'software','software quality assurance analysts and testers':'qa',
 'web developers':'web','information security analysts':'cybersecurity','cybersecurity analyst':'cybersecurity',
 'database administrators':'database','database architects':'database',
 'data scientists':'data_science','computer network architects':'network',
 'computer user support specialists':'it_support','computer network support specialists':'network',
 'web and digital interface designers':'ux_ui','graphic designers':'graphic',
 'technical writers':'technical_writing','project management specialists':'project',
 'human resources specialists':'hr','human resources managers':'hr',
 'training and development specialists':'hr','market research analysts and marketing specialists':'marketing',
 'marketing managers':'marketing','sales managers':'sales',
 'financial and investment analysts':'finance','accountants and auditors':'finance',
 'financial managers':'finance','logisticians':'operations','purchasing managers':'operations',
 'buyers and purchasing agents':'operations','customer service representatives':'customer_success',
 'computer programmers':'software'
});
const familySet=f=>core.software_parent_families.includes(f)?[f,'software']:[f];
function build(data){
 const rows=data.occupations;
 if(!Array.isArray(rows)||!rows.length)throw Error('empty occupational sources');
 const concepts=new Set(), index=new Map(), stats={};
 for(const r of rows){
  if(!['onet','esco'].includes(r.source)||!r.id||!r.title||!Array.isArray(r.aliases))throw Error('invalid source occupation');
  const id=r.source+':'+r.id;if(concepts.has(id))throw Error('duplicate source occupation');concepts.add(id);
  const key=norm(r.title),explicit=coreIndex.get(key),mapped=Object.hasOwn(curated,key)?curated[key]:null;
  // Exact preferred title or explicitly reviewed canonical mapping only.
  const family=explicit&&mapped&&explicit!==mapped?null:explicit||mapped||null;
  if(family&&!allowed.has(family))throw Error('unknown mapped family');
  const st=stats[r.source]??={occupations:0,mapped:0,unmapped:0,aliases:0};
  st.occupations++;if(family)st.mapped++;else st.unmapped++;
  for(const title of new Set([r.title,...r.aliases].map(norm).filter(Boolean))){
   if(title.length<4||title.length>160)continue;
   st.aliases++;
   if(!index.has(title))index.set(title,new Map());
   index.get(title).set(id,family);
  }
 }
 const entries=Object.create(null), ambiguous=Object.create(null);let unmapped=0;
 for(const [title,concepts] of [...index.entries()].sort(([a],[b])=>a.localeCompare(b))){
  const values=[...new Set(concepts.values())];
  // Any mapped/unmapped disagreement or multiple families is unsafe.
  if(values.length===1&&values[0])entries[title]={family:values[0],sources:[...concepts.keys()].sort()};
  else if(values.some(Boolean))ambiguous[title]=[...concepts.keys()].sort();
  else unmapped++;
 }
 return {schema:1,mode:'shadow',sources:data.sources,stats,entries,ambiguous,unmapped};
}
function classify(job,dict){
 const before=prefs.classify(job);
 if(!before.includes('other'))return {families:before,source:'core'};
 const title=norm(job.title||job.position||job.job_title);
 if(Object.hasOwn(dict.ambiguous,title))return {families:before,source:'ambiguous'};
 const match=Object.hasOwn(dict.entries,title)?dict.entries[title]:null;
 if(!match)return {families:before,source:'unknown'};
 return {families:familySet(match.family),source:'taxonomy',evidence:match.sources};
}
// Adaptive overlay is a simulation: only cross-checked and independently
// audited exact-job rules, never override the core or taxonomy, no career
// level changes. No publication, no model calls.
function adaptive(job,baseline,state){
 if(!baseline.families.includes('other'))return baseline;
 const fp=E.fingerprint(job);
 const matches=(state.family_rules||[]).filter(r=>r.status==='cross-checked'&&r.job_fingerprint===fp&&new Set(r.models||[]).size>=2&&allowed.has(r.family));
 const families=[...new Set(matches.map(r=>r.family))];
 if(families.length!==1)return baseline;
 const rule=matches.find(r=>r.family===families[0]);
 // Exact URL and normalized employer/title plus an independent supported audit.
 const reviews=(state.semantic_reviews||[]).filter(r=>r.kind==='family'&&r.initial_status==='candidate'&&r.verdict==='supported'&&r.decision==='audit-supported'&&r.job_url===(job.url||job.apply_url)&&E.norm(r.company)===E.norm(job.company)&&E.norm(r.title)===E.norm(job.title)&&r.proposed===rule.family&&r.origin_model!==r.judge_model&&r.origin_slot!==r.judge_slot&&r.verified_quotes?.length>=2);
 // Audit excerpts must be present in the current job's public description.
 const text=E.plain(job.description);
 if(!reviews.some(r=>r.verified_quotes.every(q=>E.plain(q).length>=20&&text.includes(E.plain(q)))))return baseline;
 return {families:familySet(rule.family),source:'adaptive',evidence:[rule.key]};
}
function audit(jobs,dict,state={},labels={}){
 let beforeKnown=0,afterKnown=0,changedKnown=0,taxonomy=0,adaptiveAdded=0;const changes=[];
 for(const job of jobs){
  const before=prefs.classify(job),candidate=classify(job,dict),after=adaptive(job,candidate,state);
  if(!before.includes('other')){beforeKnown++;if(JSON.stringify(before)!==JSON.stringify(after.families))changedKnown++;}
  if(!after.families.includes('other'))afterKnown++;
  if(after.source==='taxonomy')taxonomy++;if(after.source==='adaptive')adaptiveAdded++;
  if(JSON.stringify(before)!==JSON.stringify(after.families)){
   const fingerprint=E.fingerprint(job),label=labels[fingerprint];
   const expected=Array.isArray(label)?[...label].sort():null;
   const actual=[...after.families].sort();
   changes.push({fingerprint,company:job.company,title:job.title,url:job.url||job.apply_url,before,after:after.families,source:after.source,evidence:after.evidence,review:expected?(JSON.stringify(expected)===JSON.stringify(actual)?'correct':'incorrect'):'unreviewed'});
  }
 }
 const correct=changes.filter(r=>r.review==='correct').length,incorrect=changes.filter(r=>r.review==='incorrect').length,unreviewed=changes.filter(r=>r.review==='unreviewed').length;
 return {mode:'shadow',catalog_jobs:jobs.length,before_known:beforeKnown,after_known:afterKnown,known_classifications_changed:changedKnown,taxonomy_additions:taxonomy,adaptive_additions:adaptiveAdded,correct,incorrect,unreviewed,reviewed_precision:correct+incorrect?correct/(correct+incorrect):null,production_gate:{passed:false,reason:'Both sources, independently adjudicated changes and end-to-end production parity must be verified before a separately reviewed cutover.'},changes};
}
module.exports={norm,build,classify,adaptive,audit};
