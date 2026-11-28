'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const d=require('../dist/assets/secretj-job-family-dictionary'),p=require('../dist/assets/secretj-job-preferences'),old=require('./fixtures/previous-job-family-classifier.cjs'),E=require('../research/shadow-engine.cjs');
test('single stable taxonomy with unique keys and normalized manually curated job titles',()=>{
 assert.deepEqual(p.categories,old.categories);assert.equal(d.categories.length,41);
 assert.deepEqual(p.categories,d.categories.map(({key,label})=>({key,label})));
 assert.deepEqual([...E.families],d.categories.filter(c=>c.key!==d.fallback).map(c=>c.key));
 const titles=d.categories.flatMap(c=>c.job_titles.map(t=>t.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()));
 assert.equal(new Set(titles).size,titles.length);assert.ok(titles.length>=400);
 assert.ok(d.categories.filter(c=>c.key!=='other').every(c=>c.job_titles.length>=6));
 for(const c of d.categories)for(const t of c.job_titles){assert.ok(p.dictionaryFamilies(t).includes(c.key),t);const before=old.classify({title:t});if(!before.includes('other'))assert.deepEqual(p.classify({title:t.toUpperCase()}),before,t);}
 assert.deepEqual(p.exportDictionary(),JSON.parse(JSON.stringify(d)));
});
test('all currently classified catalog titles retain exact existing family sets and order',()=>{
 const jobs=JSON.parse(fs.readFileSync('dist/data.json','utf8')).jobs;let existing=0,added=0;
 for(const j of jobs){const before=old.classify(j),after=p.classify(j);
  if(!before.includes('other')){existing++;assert.deepEqual(after,before,j.title);}
  else if(!after.includes('other')){added++;assert.deepEqual(after,p.dictionaryFamilies(j.title||j.position||j.job_title),j.title);}
 }
 console.log('Core family catalog parity: '+JSON.stringify({total:jobs.length,existingPreserved:existing,newExplicitMatches:added,stillOther:jobs.length-existing-added}));
 assert.ok(existing>0);
});
test('explicit normalized titles extend unknown roles without description inference',()=>{
 for(const [title,family] of [['Senior Database Reliability Engineer','database'],['Inventory Controller','operations'],['Cloud Administrator','cloud'],['Financial Controller','finance'],['Object Detection Engineer','cv'],['Senior Payroll Specialist','hr']]){
  assert.ok(p.classify({title}).includes(family),title);
 }
 assert.deepEqual(p.classify({title:'Specialist',description:'Python AI software engineering network engineering financial reporting'}),['other']);
 assert.deepEqual(p.classify({title:'Generic Engineer'}),['other']);
 assert.ok(p.classify({title:'Backend Developer'}).includes('software'));
});
test('browser and Node share identical taxonomy and classification',()=>{
 const ctx=vm.createContext({window:{}});
 for(const file of ['secretj-job-family-dictionary.js','secretj-job-preferences.js'])vm.runInContext(fs.readFileSync('dist/assets/'+file,'utf8'),ctx);
 assert.deepEqual(JSON.parse(JSON.stringify(ctx.window.SecretJJobPreferences.categories)),p.categories);
 for(const title of ['Backend Developer','Database Reliability Engineer','Payroll Specialist','Generic Engineer'])assert.deepEqual(JSON.parse(JSON.stringify(ctx.window.SecretJJobPreferences.classify({title}))),p.classify({title}));
 for(const page of ['dist/index.html','dist/account.html']){const html=fs.readFileSync(page,'utf8');assert.ok(html.indexOf('secretj-job-family-dictionary.js')>=0&&html.indexOf('secretj-job-family-dictionary.js')<html.indexOf('secretj-job-preferences.js'));}
});
