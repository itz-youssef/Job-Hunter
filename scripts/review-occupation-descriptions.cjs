'use strict';
// Description-based candidate triage across the entire imported occupation set.
// Evidence is for review only. It cannot publish mappings.
const fs=require('node:fs'),T=require('../research/occupational-taxonomy.cjs');
const raw=JSON.parse(fs.readFileSync(process.argv[2],'utf8')),d=T.build(raw),byId=new Map(d.decisions.map(r=>[r.source+':'+r.id,r]));
const signals={
 cybersecurity:/\b(?:cybersecurity|cyber security|information security|computer security|network security|security of (?:ict|information|computer|data) systems|protect(?:ing|s)? (?:computer|information|ict) systems|security vulnerabilities)\b/i,
 systems:/\b(?:administer(?:ing|s)? (?:ict|computer|information|server) systems|(?:ict|it|computer) infrastructure|disaster recovery|business continuity of (?:ict|it)|system availability|system administration|system configuration)\b/i,
 software:/\b(?:develop(?:ing|s)? (?:computer|application|software) (?:programs|applications|software)|software development|computer programming|software code|software applications)\b/i,
 network:/\b(?:telecommunications networks?|computer networks?|data communications networks?|network infrastructure|telecommunication systems?)\b/i,
 data_engineering:/\b(?:data warehouse|data pipelines?|data integration|extract(?:ion)? transform(?:ation)? load(?:ing)?)\b/i,
 data_analytics:/\b(?:analyse|analyze|analysing|analyzing) (?:business |large |complex |statistical )?data\b|\b(?:business intelligence|data analysis|data analytics|statistical analysis)\b/i,
 data_science:/\b(?:statistical model(?:ling|ing|s)?|predictive model(?:ling|ing|s)?|mathematical model(?:ling|ing|s)?|machine learning models?)\b/i,
 ai_ml:/\b(?:artificial intelligence|machine learning|deep learning|natural language processing)\b/i,
 embedded:/\b(?:embedded systems?|embedded software|firmware|microcontrollers?)\b/i,
 robotics:/\b(?:industrial robots?|robotic systems?|industrial automation|programmable logic controllers?|mechatronics)\b/i,
 business_analysis:/\b(?:analy[sz](?:e|ing) business (?:processes|requirements|operations)|business process (?:analysis|improvement)|business requirements|business process reengineering|analyse organisational processes)\b/i,
 solutions:/\b(?:technical solutions? (?:for|to) (?:clients|customers)|technical (?:pre-sales|presales)|(?:design|develop)(?:ing)? (?:ict|it) solutions)\b/i,
 erp:/\b(?:enterprise resource planning|ERP systems?|enterprise applications)\b/i,
 product:/\b(?:product lifecycle|product strategy|product roadmap|product portfolio|product requirements)\b/i,
 project:/\b(?:project management|manage projects|project planning|project deliverables|project scope)\b/i,
 graphic:/\b(?:graphic design|digital illustration|motion graphics|visual graphics|digital animation)\b/i,
 ux_ui:/\b(?:user interface design|user experience design|usability testing|interaction design)\b/i,
 marketing:/\b(?:marketing strateg(?:y|ies)|marketing campaigns|market research|digital marketing|brand management|advertising campaigns|promote products and services)\b/i,
 sales:/\b(?:sales targets?|sales strateg(?:y|ies)|sell products|sell goods|sell services|sales of (?:products|goods|services)|sales activities|sales transactions|sales opportunities)\b/i,
 finance:/\b(?:financial statements|financial transactions|financial risks?|financial accounting|financial reporting|financial analysis|insurance policies|insurance claims|financial assets|investment portfolios?|credit risk|accounting records|tax returns)\b/i,
 operations:/\b(?:supply chain|logistics operations|inventory management|stock management|procurement|purchasing of|warehouse operations|transportation of goods|distribution of goods|import and export|importing and exporting|freight transport)\b/i,
 hr:/\b(?:human resources|employee relations|personnel management|employee training|employee compensation|payroll|staff recruitment|staff development)\b/i,
 talent_acquisition:/\b(?:recruit(?:ing|ment) (?:candidates|employees|personnel|staff)|job applicants|interview candidates|match job seekers)\b/i,
 customer_success:/\b(?:customer service|customer support|customer satisfaction|customer complaints|client support|customer enquiries|customer inquiries)\b/i,
 technical_writing:/\b(?:technical documentation|technical manuals|user manuals|technical instructions|technical specifications and documents)\b/i
};
const review=[],counts={described:0,undocumented:0,unmapped_with_evidence:0};
for(const r of raw.occupations){const q=byId.get(r.source+':'+r.id),desc=String(r.description||'').replace(/\s+/g,' ').trim();if(desc)counts.described++;else counts.undocumented++;if(q.family||!desc)continue;const families=Object.entries(signals).filter(([,re])=>re.test(desc)).map(([f])=>f);if(!families.length)continue;counts.unmapped_with_evidence++;review.push({id:r.source+':'+r.id,title:r.title,families,description:desc.slice(0,1300)});}
console.log('DESCRIPTION_COVERAGE '+JSON.stringify(counts));
for(const r of review.filter(r=>/\b(?:ict|computer|software|data|business|telecom|information|financial|insurance|technical|customer|product|research|marketing|sales|logistics|administrat|training|operations|management|graphic|animation|design|digital|employment|engineering)\b/i.test(r.title))) console.log('DESCRIPTION_CANDIDATE '+JSON.stringify(r));
fs.writeFileSync(process.argv[3],JSON.stringify({counts,review})+'\n');
