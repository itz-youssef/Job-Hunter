/* Shared job-family matcher. Core taxonomy and titles live in secretj-job-family-dictionary.js. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.SecretJJobPreferences=api;
})(typeof window!=='undefined'?window:null,function(){
 'use strict';
 const eligibilityCore=typeof require==='function'?require('./secretj-eligibility-core'):typeof window!=='undefined'?window.SecretJEligibilityCore:null;
 const careerLevel=typeof require==='function'?require('./secretj-career-level'):typeof window!=='undefined'?window.SecretJCareerLevel:null;
 const dictionary=typeof require==='function'?require('./secretj-job-family-dictionary'):typeof window!=='undefined'?window.SecretJJobFamilyDictionary:null;
 if(!dictionary)throw Error('Core job family dictionary not loaded');
 const categories=dictionary.categories;
 const compile=p=>p?new RegExp(p.pattern,p.flags):null;
 const legacyCategories=categories.filter(c=>c.title_pattern).map(c=>[c.key,compile(c.title_pattern)]);
 const legacyAliases=dictionary.title_aliases.map(c=>[c.family,compile(c)]);
 const legacySoftware=compile(dictionary.software_title_pattern);
 const normalizeTitle=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/\s+/g,' ');
 const titleIndex=new Map();
 for(const c of categories)for(const title of c.job_titles){
  const key=normalizeTitle(title);
  if(titleIndex.has(key))throw Error('Duplicate core job family title: '+key);
  titleIndex.set(key,c.key);
 }
 const addSoftware=values=>{if(dictionary.software_parent_families.some(k=>values.has(k)))values.add('software');return values;};
 // Exact normalized occupation titles first; ignore seniority, not the role.
 function dictionaryFamilies(title){
  const normalized=normalizeTitle(title);
  const stripped=normalized.replace(/^(?:(?:senior|sr|junior|jr|associate|lead|principal|staff|graduate|entry level|intern|internship|trainee)\s+)+/,'').replace(/\s+(?:intern|internship|trainee|graduate|junior|senior|i|ii|iii|iv)$/,'');
  const key=titleIndex.get(normalized)||titleIndex.get(stripped);
  return key?[...addSoftware(new Set([key]))]:[];
 }
 function compatibilityFamilies(title){
  const values=new Set(legacyCategories.filter(([,re])=>re.test(title)).map(([key])=>key));
  for(const [key,re] of legacyAliases)if(re.test(title))values.add(key);
  addSoftware(values);
  if(legacySoftware.test(title))values.add('software');
  return [...values];
 }
 const egypt=/egypt|cairo|giza|alexandria|mansoura|tanta|suez|ismailia|october|sheikh zayed|maadi|helwan|nasr city|aswan|luxor|damietta|sohag|port said|hurghada|sharm el sheikh|assiut|new capital|qalyubia|\begy\b/i;
 const internships=/\b(?:intern(?:ship)?s?|trainee|traineeship|apprentice(?:ship)?|graduate\s+program(?:me)?|work experience)\b/i;
 // Known employer naming variants. Generic "engineer" and "analyst"
 // need corroborating details rather than inheriting an unrelated discipline.
 // Precompute exact dictionary title results once. Existing category sets
 // remain compatible (including intentional multi-family matches). Common
 // literal titles now use a lookup rather than running classification regex.
 const exactTitles=new Map();
 for(const c of categories)for(const title of c.job_titles){
  const legacy=compatibilityFamilies(title);
  exactTitles.set(title.toLowerCase(),Object.freeze(legacy.length?legacy:dictionaryFamilies(title)));
 }
 function classify(job){
  const title=String(job?.title||job?.position||job?.job_title||'').trim();
  // Exact ASCII case-folding preserves the old non-Unicode /i regex semantics.
  const exact=/^[\x00-\x7f]*$/.test(title)?exactTitles.get(title.toLowerCase()):null;
  if(exact)return [...exact];
  const canonical=dictionaryFamilies(title);
  const legacy=compatibilityFamilies(title);
  // For unlisted variants preserve previous category sets; only extend
  // formerly unknown titles with explicit normalized dictionary entries.
  if(legacy.length)return legacy;
  return canonical.length?canonical:[dictionary.fallback];
 }
 function hasFilters(p){
  return !!p&&(Array.isArray(p.role_families)&&p.role_families.length>0||
    p.max_experience_years!==null&&p.max_experience_years!==undefined&&p.max_experience_years!==''||
    p.egypt_only===true||p.internships===true||Array.isArray(p.career_levels)&&p.career_levels.length>0);
 }
 function yearsRequired(job){
  // Requirements must be present in the stored snapshot. Do not confuse the
  // employer's history ("27 years in business") with applicant experience.
  const raw=String(job.requirements||'')+' '+String(job.description||'');
  const source=raw.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').slice(0,20000);
  const heading=source.search(/\b(?:requirements|qualifications|what you bring|who you are|must[- ]haves?)\s*[:\-]?\s/i);
  const section=heading>=0?source.slice(heading).split(/\b(?:benefits|what we offer|about (?:us|the company)|how to apply)\s*[:\-]?\s/i)[0]:source;
  const patterns=[
    /\b(?:at least|minimum(?: of)?|requires?|required|must have|need(?:s)?)\s*(\d{1,2})\s*\+?\s*(?:years?|yrs?)\b/gi,
    /\b(\d{1,2})\s*\+?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:(?:relevant|professional|commercial|industry|hands-on|work|software engineering|software development)\s+){0,3}experience\b/gi,
    /\b(\d{1,2})\s*[-–]\s*\d{1,2}\s*(?:years?|yrs?)\s+(?:of\s+)?(?:(?:relevant|professional)\s+)?experience\b/gi,
    /\bexperience\s*:?\s*(\d{1,2})\s*\+?\s*(?:years?|yrs?)\b/gi,
    /\b(\d{1,2})\s*\+?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:total|direct|hands[- ]on|overall|prior)\s+(?:(?:relevant|professional|software|technical|people|team|engineering|management|leadership|work|industry|development)\s+){0,5}experience\b/gi,
    /\b(\d{1,2})\s*\+?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:total|direct)\s+(?:experience|(?:people|team|technical)\s+management)\b/gi,
    /\b(\d{1,2})\s*\+?\s*(?:years?|yrs?)\s+of\s+(?:building|developing|designing|shipping|delivering|implementing|architecting|managing|leading|working)\b/gi
  ];
  const numbers=[];
  for(const pattern of patterns){
    for(const match of section.matchAll(pattern)){
      const before=section.slice(Math.max(0,match.index-85),match.index);
      const after=section.slice(match.index,match.index+125);
      // "B.TECH has over 27 years of experience in offering..." is history,
      // not a mandatory requirement for applicants.
      if(/\byears?\s+of\s+experience\s+in\s+(?:offering|providing|serving|helping|the\s+market)\b/i.test(after))continue;
      if(/\b(?:company|retailer|platform|business)\s+(?:has|with|brings|boasts)\s+(?:over\s+)?\d{1,2}\+?\s+years?/i.test(before+after))continue;
      numbers.push(Number(match[1]));
    }
  }
  if(numbers.length)return Math.max(...numbers);
  if(internships.test(String(job.title||'')))return 0;
  return null; // Unknown remains unknown, not a fabricated zero.
 }
 // Evidence-based eligibility: one single decision function for browser and email.
 // "review" is a soft signal, NOT a rejection: missing descriptions should
 // never silently cost a member a potential opportunity.
 const highTitle=/\b(?:senior|sr\.?|lead|consultant|staff|principal|director|head of|team manager|engineering manager|software manager|development manager|technical manager|tech manager|tech lead|team lead)\b/i;
 const juniorTitle=/\b(?:junior|jr\.?|entry[ -]?level|graduate|fresh(?:er| graduate)|new grad|intern(?:ship)?|trainee|apprentice|associate)\b/i;
 const higherATS=/\b(?:senior|mid[ -]?senior|mid[ -]?level|lead|principal|staff|director|executive|management)\b/i;
 const juniorATS=/\b(?:entry[ -]?level|entry professional|graduate|early[ -]?career|junior|intern(?:ship)?|trainee|associate)\b/i;
 const ownershipSignals=[
   /\b(?:manage|managing|lead|leading)\s+(?:a\s+|the\s+)?(?:team|engineers|developers|direct reports|people)\b/i,
   /\b(?:hire|hiring|performance reviews?|performance appraisals?|people management|direct reports)\b/i,
   /\b(?:own|ownership of|accountable for)\s+(?:the\s+)?(?:engineering|technical|technology)\s+(?:strategy|roadmap|organization|department)\b/i
 ];
 function assess(job,p){
   if(!hasFilters(p))return {match:true,status:'unrestricted',reasons:[],requiredYears:null,categories:classify(job),evidence:[]};
   const title=String(job.title||job.position||job.job_title||'');
   const location=String(job.location||job.job_location||'');
   const selected=Array.isArray(p.role_families)?p.role_families:[];
   const fields=classify(job);
   const reasons=[],evidence=[];
   let review=false,required=null;
   if(p.egypt_only===true&&!egypt.test(location))reasons.push('Outside selected location');
   // New multi-level selections supersede legacy internship-only switch.
   const chosenLevels=Array.isArray(p.career_levels)?p.career_levels:[];
   if(!chosenLevels.length&&p.internships===true&&careerLevel&&!careerLevel.match(job,['internship'],eligibilityCore).match)reasons.push('Not an internship');
   if(selected.length&&!fields.some(key=>selected.includes(key)))
     reasons.push('Outside selected career fields');
   const limit=p.max_experience_years===null||p.max_experience_years===undefined||p.max_experience_years===''?null:Number(p.max_experience_years);
   if(chosenLevels.length&&careerLevel){
     const levelResult=careerLevel.match(job,chosenLevels,eligibilityCore);
     required=levelResult.requiredYears;
     evidence.push(...levelResult.evidence);
     if(!levelResult.match)reasons.push('Outside selected career levels');
   }
   if(!chosenLevels.length&&limit!==null&&Number.isFinite(limit)){
     if(limit<=2&&eligibilityCore){
       // Selected on a frozen, independently labeled comparison of six models.
       // REVIEW stays visible; it is never called a confirmed match.
       const result=eligibilityCore.evaluate(job,limit);
       required=result.requiredYears;
       evidence.push(...result.evidence,...result.sourceSpans.slice(0,2));
       if(result.decision==='exclude')reasons.push(...result.reasons);
       if(result.decision==='review')review=true;
     }else{
       required=yearsRequired(job);
       if(required!==null&&required>limit)reasons.push('Requires '+required+' years; maximum '+limit);
       if(required===null)review=true;
     }
   }
   if(chosenLevels.length)review=false;
   const unique=[...new Set(reasons)];
   return {
     match:unique.length===0,
     status:unique.length?'excluded':review?'experience-unverified':'matched',
     reasons:unique,requiredYears:required,categories:fields,evidence
   };
 }
 // Immutable job facts may be reused by trusted server callers. The browser
 // and legacy callers keep the same authoritative decision function.
 function prepare(job){
   const fields=classify(job);
   const level=careerLevel?.evaluate(job,eligibilityCore);
   const early=eligibilityCore?[0,1,2].map(n=>eligibilityCore.evaluate(job,n)):null;
   return {fields,level,early,years:yearsRequired(job),inEgypt:egypt.test(String(job.location||job.job_location||''))};
 }
 function assessPrepared(job,p,facts){
   if(!facts)return assess(job,p);
   if(!hasFilters(p))return {match:true,status:'unrestricted',reasons:[],requiredYears:null,categories:facts?facts.fields:classify(job),evidence:[]};
   const title=String(job.title||job.position||job.job_title||'');
   const location=String(job.location||job.job_location||'');
   const selected=Array.isArray(p.role_families)?p.role_families:[];
   const fields=facts?facts.fields:classify(job);
   const reasons=[],evidence=[];
   let review=false,required=null;
   if(p.egypt_only===true&&!(facts?facts.inEgypt:egypt.test(location)))reasons.push('Outside selected location');
   // New multi-level selections supersede legacy internship-only switch.
   const chosenLevels=Array.isArray(p.career_levels)?p.career_levels:[];
   if(!chosenLevels.length&&p.internships===true&&careerLevel&&!careerLevel.matchPrepared(facts.level,['internship']).match)reasons.push('Not an internship');
   if(selected.length&&!fields.some(key=>selected.includes(key)))
     reasons.push('Outside selected career fields');
   const limit=p.max_experience_years===null||p.max_experience_years===undefined||p.max_experience_years===''?null:Number(p.max_experience_years);
   if(chosenLevels.length&&careerLevel){
     const levelResult=careerLevel.matchPrepared(facts.level,chosenLevels);
     required=levelResult.requiredYears;
     evidence.push(...levelResult.evidence);
     if(!levelResult.match)reasons.push('Outside selected career levels');
   }
   if(!chosenLevels.length&&limit!==null&&Number.isFinite(limit)){
     if(limit<=2&&eligibilityCore){
       // Selected on a frozen, independently labeled comparison of six models.
       // REVIEW stays visible; it is never called a confirmed match.
       const result=facts?.early?.[limit]||eligibilityCore.evaluate(job,limit);
       required=result.requiredYears;
       evidence.push(...result.evidence,...result.sourceSpans.slice(0,2));
       if(result.decision==='exclude')reasons.push(...result.reasons);
       if(result.decision==='review')review=true;
     }else{
       required=facts?facts.years:yearsRequired(job);
       if(required!==null&&required>limit)reasons.push('Requires '+required+' years; maximum '+limit);
       if(required===null)review=true;
     }
   }
   if(chosenLevels.length)review=false;
   const unique=[...new Set(reasons)];
   return {
     match:unique.length===0,
     status:unique.length?'excluded':review?'experience-unverified':'matched',
     reasons:unique,requiredYears:required,categories:fields,evidence
   };
 }
 function isMatch(job,p){return assess(job,p).match;}
 function explain(job,p){return assess(job,p);}

 function exportDictionary(){return JSON.parse(JSON.stringify(dictionary));}
 return {exportDictionary,categories:categories.map(({key,label})=>({key,label})),dictionaryFamilies,compatibilityFamilies,careerLevels:careerLevel?.levels||[],classify,hasFilters,isMatch,yearsRequired,explain,assess,prepare,assessPrepared};
});
