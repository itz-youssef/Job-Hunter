'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const D=require('../dist/assets/duck-engine');
test('Duck ranks existing bullets but preserves sections and facts',()=>{
 const source='2025\n- Used SQL\n- Built React components\nPROJECTS\n- Python';
 const result=D.tailor(source,'React components frontend');
 assert.equal(result.text,'2025\n- Built React components\n- Used SQL\nPROJECTS\n- Python');
 assert.equal(result.reordered,2);
 assert.deepEqual(D.bulletOrder(['a','a','b'],['a','b','a']),[0,2,1]);
 assert.equal(D.bulletOrder(['- Python'],['- Java']),null);
 assert.throws(()=>D.tailor('','React'));
});
test('AI suggestions must preserve numeric facts and be existing bullet edits',()=>{
 assert.deepEqual(D.validateSuggestions(['- Improved speed 20%'],[{index:0,text:'- Improved speed 90%'}]),[]);
 assert.deepEqual(D.validateSuggestions(['2025'],[{index:0,text:'- Built tools 2025'}]),[]);
 assert.equal(D.validateSuggestions(['- Built Python tools'],[{index:0,text:'- Developed Python tools'}]).length,1);
});
test('Duck is a separate product and old tool navigation is removed',()=>{
 const index=fs.readFileSync('dist/index.html','utf8'),account=fs.readFileSync('dist/account.html','utf8'),duck=fs.readFileSync('dist/duck.html','utf8'),landing=fs.readFileSync('dist/assets/secretj-landing.js','utf8');
 assert.doesNotMatch(index,/data-page="resume"/);assert.doesNotMatch(account,/data-view="applications"/);
 assert.match(index,/\/duck\.html/);assert.match(landing,/03 \/ APPLICATION WORKSPACE/);
 assert.match(duck,/id="tailor"/);assert.match(duck,/id="applications"/);
});
test('Duck has responsive and print styles and account-scoped integration',()=>{
 const css=fs.readFileSync('dist/assets/duck.css','utf8'),js=fs.readFileSync('dist/assets/duck.js','utf8');
 assert.match(css,/@media\(max-width:820px\)/);assert.match(css,/@media\(max-width:560px\)/);assert.match(css,/@media print/);
 assert.match(js,/expected_user_id:id/);assert.match(js,/scope\('cv'\)/);assert.match(js,/scope\('saved'\)/);
 assert.match(js,/scope\('applications'\)/);
});
