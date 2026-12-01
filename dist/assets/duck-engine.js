/* Duck CV tailoring core.
 * Adapted exact-permutation validation from Resume Matcher, apps/backend/app/services/improver.py
 * upstream blob 616318a5a16d421574c562067e09437c081650ac; Apache-2.0.
 * Original implementation translated from Python into JavaScript and extended for text CVs.
 * See third-party/resume-matcher/LICENSE and README.md.
 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.DuckEngine=api;})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const norm=s=>String(s).trim().toLowerCase();
const words=s=>new Set((norm(s).match(/[\p{L}\p{N}][\p{L}\p{N}+#.\/-]*/gu)||[]).filter(x=>x.length>2&&!STOP.has(x)));
const STOP=new Set('the and for with you your our are will from that this have has years work role job team ability experience skills strong knowledge required preferred using including responsibilities requirements'.split(' '));
function bulletOrder(source,proposed){
 if(!Array.isArray(source)||!Array.isArray(proposed)||source.length!==proposed.length||!source.every(x=>typeof x==='string')||!proposed.every(x=>typeof x==='string'))return null;
 const remaining=new Map();
 source.forEach((row,i)=>{const k=norm(row);if(!remaining.has(k))remaining.set(k,[]);remaining.get(k).push(i);});
 const order=[];for(const row of proposed){const bucket=remaining.get(norm(row));if(!bucket?.length)return null;order.push(bucket.shift());}return order;
}
function relevance(line,terms){let score=0;for(const token of words(line))if(terms.has(token))score++;return score;}
const isBullet=line=>/^\s*[•●▪◦‣∙*-]\s+\S/.test(line);
function tailor(text,jd){
 if(typeof text!=='string'||!text.trim()||typeof jd!=='string'||!jd.trim())throw Error('A CV and job description are required.');
 const terms=words(jd),lines=text.replace(/\r\n?/g,'\n').split('\n');let reordered=0;
 for(let i=0;i<lines.length;){
  if(!isBullet(lines[i])){i++;continue;}let end=i+1;while(end<lines.length&&isBullet(lines[end]))end++;
  const original=lines.slice(i,end),ranked=original.map((line,index)=>({line,index,score:relevance(line,terms)})).sort((a,b)=>b.score-a.score||a.index-b.index).map(x=>x.line);
  const order=bulletOrder(original,ranked);
  if(order){order.forEach((n,k)=>{if(n!==k)reordered++;lines[i+k]=original[n];});}
  i=end;
 }
 const sourceTerms=words(text),matching=[...terms].filter(t=>sourceTerms.has(t)),missing=[...terms].filter(t=>!sourceTerms.has(t));
 return {text:lines.join('\n'),reordered,matching,missing};
}
function validateSuggestions(lines,suggestions){
 if(!Array.isArray(suggestions)||suggestions.length>20)return [];
 const seen=new Set(),result=[];
 for(const s of suggestions){
  if(!s||!Number.isInteger(s.index)||s.index<0||s.index>=lines.length||seen.has(s.index)||!isBullet(lines[s.index])||typeof s.text!=='string'||s.text.length>800||!isBullet(s.text)||/[\r\n]/.test(s.text))continue;
  const before=lines[s.index],numbers=x=>(x.match(/\d+(?:[.,]\d+)?%?/g)||[]).sort().join('|');
  if(numbers(before)!==numbers(s.text)||norm(before)===norm(s.text)||s.text.length>Math.max(before.length*1.35,180))continue;
  seen.add(s.index);result.push({index:s.index,text:s.text,original:before});
 }return result;
}
return{bulletOrder,tailor,isBullet,validateSuggestions};
});
