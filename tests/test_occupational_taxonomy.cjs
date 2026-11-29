'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const T=require('../research/occupational-taxonomy.cjs'),E=require('../research/shadow-engine.cjs'),prefs=require('../dist/assets/secretj-job-preferences');
const occ=(source,id,title,aliases)=>({source,id,title,aliases,version:'fixture'});
const fixture={sources:{onet:{version:'fixture'},esco:{version:'fixture'}},occupations:[
 occ('onet','1','Information Security Analysts',['IAM Engineer','Identity Access Engineer','Shared Specialist']),
 occ('esco','2','Cybersecurity Analyst',['Identity Access Engineer','Shared Specialist']),
 occ('onet','3','Software Developers',['Application Coder','Shared Specialist']),
 occ('onet','4','Unmapped Occupation',['Ambiguous Technician','Application Coder']),
 occ('esco','5','Database Administrator',['Database Custodian'])
]};
test('canonical source mapping and conservative collision quarantine',()=>{
 const d=T.build(fixture);
 assert.equal(d.entries['iam engineer'].family,'cybersecurity');
 assert.equal(d.entries['identity access engineer'].family,'cybersecurity');
 assert.ok(d.ambiguous['shared specialist']);assert.ok(d.ambiguous['application coder']);
 assert.equal(d.entries['application coder'],undefined);
 assert.equal(T.classify({title:'IAM Engineer'},d).families[0],'cybersecurity');
 assert.deepEqual(T.classify({title:'Shared Specialist'},d).families,['other']);
 assert.deepEqual(T.classify({title:'Ambiguous Technician'},d).families,['other']);
 assert.deepEqual(T.classify({title:'Backend Developer'},d).families,prefs.classify({title:'Backend Developer'}));
 assert.throws(()=>T.build({occupations:[fixture.occupations[0],fixture.occupations[0]]}),/duplicate/);
});
test('catalog parity, additive only, and lack of labels never claims accuracy or cutover',()=>{
 const d=T.build(fixture),jobs=JSON.parse(fs.readFileSync('dist/data.json','utf8')).jobs;
 const report=T.audit(jobs,d);
 assert.equal(report.known_classifications_changed,0);
 assert.ok(report.after_known>=report.before_known);
 assert.equal(report.production_gate.passed,false);
 assert.equal(report.reviewed_precision,null);
 const sample=T.audit([{title:'IAM Engineer',company:'Sample'}],d);
 assert.equal(sample.unreviewed,1);assert.equal(sample.production_gate.passed,false);
});
test('adaptive candidates cannot override known occupations and unsupported votes are not published',()=>{
 const d=T.build(fixture),job={title:'Unmapped Role',company:'Example',description:'Design and implement identity access systems. Maintain authentication infrastructure.',url:'https://example.com/job'};
 const rule={key:'k',kind:'family',job_fingerprint:E.fingerprint(job),family:'cybersecurity',status:'cross-checked',models:['a','b']};
 const baseline=T.classify(job,d);
 assert.deepEqual(T.adaptive(job,baseline,{family_rules:[rule]}),baseline);
 const review={kind:'family',initial_status:'candidate',verdict:'supported',decision:'audit-supported',job_url:job.url,company:job.company,title:job.title,proposed:rule.family,origin_model:'a',judge_model:'b',origin_slot:'a',judge_slot:'b',verified_quotes:['Design and implement identity access systems.','Maintain authentication infrastructure.']};
 assert.equal(T.adaptive(job,baseline,{family_rules:[rule],semantic_reviews:[review]}).source,'adaptive');
 assert.deepEqual(T.adaptive(job,baseline,{family_rules:[{...rule,status:'candidate'}],semantic_reviews:[review]}),baseline);
 assert.deepEqual(T.adaptive(job,baseline,{family_rules:[rule],semantic_reviews:[{...review,judge_slot:'a'}]}),baseline);
 assert.deepEqual(T.adaptive({...job,description:'Updated'},baseline,{family_rules:[rule],semantic_reviews:[review]}),baseline);
 const known=T.classify({title:'Backend Developer'},d);assert.deepEqual(T.adaptive(job,known,{family_rules:[rule],semantic_reviews:[review]}),known);
});

test('untrusted title keys cannot resolve inherited object properties',()=>{const d=T.build(fixture);assert.deepEqual(T.classify({title:'constructor'},d).families,['other']);assert.deepEqual(T.classify({title:'toString'},d).families,['other']);});

test('all canonical occupation decisions accounted for; avoid forced broad jobs',()=>{const d=T.build(fixture);assert.equal(d.decisions.length,fixture.occupations.length);for(const [title,expected] of [['backend developer','backend'],['machine learning engineer','ai_ml'],['data warehouse engineer','data_engineering'],['computer and information research scientists','research'],['network and computer systems administrators','systems'],['registered nurses',null],['computer occupations all other',null],['general and operations managers',null],['chief executives',null]])assert.equal(T.mapOccupation(title).family,expected,title);});

test('broad aliases from source taxonomy do not override real job ambiguity',()=>{const d=T.build({occupations:[occ('onet','x','Database Architects',['Infrastructure Architect','Analytics Manager','Database Custodian']),occ('onet','y','Marketing Managers',['Category Manager','Marketing Director'])]});for(const title of ['Infrastructure Architect','Analytics Manager','Category Manager']){assert.ok(d.ambiguous[T.norm(title)]);assert.deepEqual(T.classify({title},d).families,['other']);}});

test('reviewed expansion is source-bound, preserves canonical title and quarantines vague aliases',()=>{
 const mappings=require('../research/reviewed-occupation-expansion.cjs');const pair=Object.entries(mappings).find(([,v])=>v.title==='insurance claims handler');assert.ok(pair);const [key,v]=pair,id=key.slice(key.indexOf(':')+1);
 const d=T.build({occupations:[occ('esco',id,v.title,['Claims Handler','Insurance Claims Specialist','General Specialist','Customer Care Representative'])]});
 assert.equal(d.decisions[0].family,'finance');assert.equal(d.decisions[0].reason,'reviewed_source_id');assert.equal(d.entries['insurance claims handler'].family,'finance');assert.equal(d.entries['insurance claims specialist'].family,'finance');assert.equal(d.entries['general specialist'],undefined);assert.equal(d.entries['customer care representative'],undefined);
 assert.throws(()=>T.build({occupations:[occ('esco',id,'Different Job',[])]}),/reviewed source occupation mismatch/);
 const unrelated=T.build({occupations:[occ('esco','unknown',v.title,[])]});assert.equal(unrelated.decisions[0].family,null);
});

test('specialty aliases independently evaluate broad source concepts, never change parent or accept unrelated contexts',()=>{
 const d=T.build({occupations:[occ('onet','broad','Computer Occupations, All Other',['Enterprise Resource Planning Analyst','Cloud Computing Administrator','Generic Specialist']),occ('esco','bad','Registered Nurse',['Cloud Computing Administrator','Computer Network Administrator']),occ('onet','broad-finance','Financial Specialists, All Other',['Mortgage Loan Processor'])]});
 assert.equal(d.decisions.find(r=>r.id==='broad').family,null);assert.equal(d.entries['enterprise resource planning analyst'].family,'erp');assert.equal(d.entries['cloud computing administrator'],undefined);assert.equal(d.entries['computer network administrator'],undefined);assert.equal(d.entries['mortgage loan processor'].family,'finance');assert.equal(d.coverage.unique_normalized_titles,d.aliasDecisions.length);assert.equal(Object.values(d.coverage.by_status).reduce((a,b)=>a+b,0),d.aliasDecisions.length);
});

test('description-reviewed occupations map only from verified source IDs; mixed asset title remains quarantined',()=>{
 const rows=[occ('esco','http://data.europa.eu/esco/occupation/4874fa37-0cd1-4a68-aed8-a838851f242d','language engineer',['Generic Engineer','NLP Engineer']),occ('esco','http://data.europa.eu/esco/occupation/76ef0a87-6afe-4560-b5d0-9a086abe45c5','ethical hacker',['Penetration Tester','General Specialist']),occ('esco','http://data.europa.eu/esco/occupation/e20eee17-4876-4f21-a0cb-5d7f40c63cd8','asset manager',['Investment Portfolio Manager']),occ('onet','15-2031.00','Operations Research Analysts',['Operations Research Analyst','Operations Analyst'])];
 const d=T.build({occupations:rows});
 assert.equal(d.entries['language engineer'].family,'ai_ml');assert.equal(d.entries['ethical hacker'].family,'cybersecurity');assert.equal(d.entries['generic engineer'],undefined);assert.equal(d.entries['general specialist'],undefined);assert.equal(d.entries['asset manager'],undefined);assert.ok(d.ambiguous['asset manager']);assert.equal(d.entries['investment portfolio manager'].family,'finance');assert.equal(d.decisions.find(r=>r.id==='15-2031.00').family,'data_science');assert.equal(d.entries['operations analyst'],undefined);
});
