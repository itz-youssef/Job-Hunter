'use strict';
// Shadow only. Deliberately never imported by the production matcher.
const prefs=require('../dist/assets/secretj-job-preferences');
const core=require('../dist/assets/secretj-job-family-dictionary');
const E=require('./shadow-engine.cjs');
const expansion=require('./reviewed-occupation-expansion.cjs');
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

// Canonical occupation mappings cover all supported occupational families.
// Match whole occupation labels only, never generic skill mentions or
// descriptions. Broad mixed occupations are kept unassigned.
const patterns=Object.freeze({
 backend:/^(?:back ?end|server side) (?:software |web |application )?(?:developer|engineer|programmer)s?$/,
 frontend:/^(?:front ?end|client side) (?:software |web |application )?(?:developer|engineer|programmer)s?$/,
 fullstack:/^full ?stack (?:software |web |application )?(?:developer|engineer|programmer)s?$/,
 mobile:/^(?:mobile (?:application |app |software )?|android |ios )(?:developer|engineer|programmer)s?$/,
 web:/^(?:web|website) (?:developer|programmer|administrator)s?$/,
 ai_ml:/^(?:artificial intelligence|machine learning|deep learning|natural language processing|generative ai|ai|nlp) (?:engineer|developer|specialist|scientist|researcher)s?$/,
 cv:/^(?:computer vision|image processing|machine vision) (?:engineer|specialist|developer|scientist)s?$/,
 mlops:/^(?:mlops|ml ops|machine learning operations|ai platform|machine learning platform) (?:engineer|specialist|developer)s?$/,
 data_science:/^(?:data scientist|statistical modeling specialist|statistician)s?$/,
 data_analytics:/^(?:data|business intelligence|bi|data visualization|reporting) (?:analyst|analytics specialist|developer|consultant)s?$/,
 data_engineering:/^(?:data|big data|etl|data warehouse) (?:engineer|architect|developer|specialist)s?$/,
 cybersecurity:/^(?:cyber ?security|information security|information assurance|it security|identity and access management|penetration testing|digital forensics) (?:analyst|engineer|specialist|consultant|architect|manager)s?$|^(?:penetration tester|information security manager)s?$/,
 cloud:/^(?:cloud|cloud computing|cloud infrastructure) (?:engineer|architect|administrator|specialist|consultant)s?$/,
 devops:/^(?:devops|dev ops|site reliability|platform reliability) (?:engineer|specialist|architect)s?$/,
 qa:/^(?:software quality assurance|software testing|software test|test automation|quality assurance software) (?:analyst|engineer|tester|specialist)s?$|^software testers?$/,
 it_support:/^(?:ict|it|computer|technical|desktop|help desk) (?:user )?(?:support (?:specialist|technician|analyst|engineer|officer)|helpdesk technician)s?$/,
 network:/^(?:computer network|network|telecommunications network|ict network) (?:architect|engineer|administrator|specialist|technician)s?$/,
 systems:/^(?:system|systems|computer systems|it systems|ict systems|linux|windows system) administrators?$/,
 database:/^database (?:administrator|architect|designer|specialist|developer)s?$/,
 product:/^(?:digital |software |technology |technical )?product (?:manager|owner)s?$/,
 project:/^(?:it |ict |software |technical |technology )?(?:project|programme|program) (?:manager|management specialist|coordinator)s?$/,
 ux_ui:/^(?:user experience|user interface|ux|ui|ux ui|interaction|digital interface) (?:designer|researcher|specialist)s?$/,
 graphic:/^(?:graphic|multimedia|digital graphic|visual communication|motion graphic) designers?$/,
 business_analysis:/^(?:business|business systems|ict business|computer systems|information systems) analysts?$/,
 erp:/^(?:enterprise resource planning|erp|sap|oracle erp) (?:consultant|specialist|developer|analyst|administrator)s?$/,
 embedded:/^(?:embedded|embedded systems|firmware) (?:engineer|developer|programmer)s?$/,
 robotics:/^(?:robotics|industrial automation|automation control|robotic systems) (?:engineer|technician|programmer|specialist)s?$/,
 game:/^(?:video game|computer game|game) (?:developer|programmer|designer)s?$/,
 blockchain:/^(?:blockchain|smart contract|web3) (?:developer|engineer|architect|specialist)s?$/,
 research:/^(?:computer and information research scientist|computer science researcher|ict researcher|computer science research scientist|technology researcher)s?$/,
 solutions:/^(?:solutions?|sales|presales|pre sales) (?:engineer|architect|technical consultant)s?$/,
 technical_writing:/^(?:technical writer|technical author|technical documentation specialist)s?$/,
 talent_acquisition:/^(?:technical recruiter|recruiter|recruitment specialist|recruitment consultant|talent acquisition specialist|talent acquisition manager)s?$/,
 hr:/^(?:human resources|hr|human resource|personnel|people operations|training and development|compensation and benefits) (?:specialist|officer|manager|analyst|consultant|administrator)s?$|^payroll (?:specialist|clerk|administrator)s?$/,
 marketing:/^(?:digital marketing|marketing|search engine optimization|seo|social media marketing|content marketing|market research|advertising) (?:specialist|manager|analyst|consultant|officer)s?$/,
 finance:/^(?:financial|finance|accounting|investment|credit|tax|budget|treasury) (?:analyst|manager|specialist|officer|clerk|advisor|adviser)s?$|^(?:accountant|auditor|bookkeeper|financial controller)s?$/,
 operations:/^(?:supply chain|logistics|procurement|purchasing|inventory|warehouse|distribution|operations) (?:manager|specialist|analyst|coordinator|officer|planner|controller|clerk)s?$|^(?:logistician|purchasing agent|procurement officer)s?$/,
 customer_success:/^(?:customer success|customer service|customer care|client service|customer support|contact centre|call centre|call center) (?:representative|specialist|agent|manager|advisor|adviser|officer)s?$/,
 sales:/^(?:sales|business development|account sales|inside sales|field sales|retail sales) (?:representative|manager|specialist|consultant|agent|associate|officer|executive)s?$/
});
// Additional exact canonical occupations reviewed from the actual dual-source decision ledger.
// No fuzzy mapping of unrelated industries; collisions still remain quarantined.
const reviewedCanonical=Object.freeze({
 "ict security administrator": "cybersecurity",
 "digital forensics expert": "cybersecurity",
 "cyber incident responder": "cybersecurity",
 "chief ict security officer": "cybersecurity",
 "ict security technician": "cybersecurity",
 "cybersecurity risk manager": "cybersecurity",
 "director of compliance and information security": "cybersecurity",
 "director of compliance and information security in gambling": "cybersecurity",
 "ict system developer": "software",
 "ict application developer": "software",
 "software analyst": "software",
 "software manager": "software",
 "embedded system designer": "embedded",
 "embedded systems software developer": "embedded",
 "iot developer": "embedded",
 "industrial mobile devices software developer": "embedded",
 "cloud software developer": "cloud",
 "cloud devops engineer": "devops",
 "ict test analyst": "qa",
 "ict accessibility tester": "qa",
 "ict system tester": "qa",
 "ict usability tester": "qa",
 "ict integration tester": "qa",
 "ict quality assurance manager": "qa",
 "digital games tester": "qa",
 "ict help desk manager": "it_support",
 "ict technician": "it_support",
 "ict help desk agent": "it_support",
 "computer hardware repair technician": "it_support",
 "computer automated teller and office machine repairers": "it_support",
 "ict system administrator": "systems",
 "ict change and configuration manager": "systems",
 "ict disaster recovery analyst": "systems",
 "data centre operator": "systems",
 "picture archiving and communication systems administrator": "systems",
 "database integrator": "database",
 "data warehouse designer": "data_engineering",
 "business intelligence manager": "data_analytics",
 "data quality specialist": "data_analytics",
 "chief data officer": "data_analytics",
 "ict business analysis manager": "business_analysis",
 "ict system analyst": "business_analysis",
 "ict presales engineer": "solutions",
 "ict system integration consultant": "solutions",
 "ict system architect": "solutions",
 "web designer": "web",
 "web content manager": "web",
 "ict product manager": "product",
 "ict research consultant": "research",
 "ict research manager": "research",
 "computer scientist": "research",
 "ict documentation manager": "technical_writing",
 "digital media designer": "graphic",
 "digital artist": "graphic",
 "user experience analyst": "ux_ui",
 "digital games developer": "game",
 "digital games designer": "game",
 "gambling games developer": "game",
 "industrial robot controller": "robotics",
 "automation engineering technician": "robotics",
 "robotics engineering technician": "robotics",
 "aviation data communications manager": "network",
 "human resources assistant": "hr",
 "chief marketing officer": "marketing",
 "marketing assistant": "marketing",
 "advertising assistant": "marketing",
 "advertising media buyer": "marketing",
 "advertising copywriter": "marketing",
 "advertising media planner": "marketing",
 "public relations manager": "marketing",
 "public relations officer": "marketing",
 "investment fund managers": "finance",
 "financial quantitative analysts": "finance",
 "investment fund manager": "finance",
 "investment fund management assistant": "finance",
 "financial auditor": "finance",
 "financial planner": "finance",
 "financial trader": "finance",
 "financial broker": "finance",
 "financial risk manager": "finance",
 "financial fraud examiner": "finance",
 "financial markets back office administrator": "finance",
 "public finance accountant": "finance",
 "corporate investment banker": "finance",
 "bank teller": "finance",
 "bank account manager": "finance",
 "bank manager": "finance",
 "bank treasurer": "finance",
 "banking products manager": "finance",
 "corporate banking adviser": "finance",
 "relationship banking manager": "finance",
 "credit risk analyst": "finance",
 "credit union manager": "finance",
 "tax compliance officer": "finance",
 "tax policy analyst": "finance",
 "tax inspector": "finance",
 "stock trader": "finance",
 "stock broker": "finance",
 "insurance underwriters": "finance",
 "insurance underwriter": "finance",
 "property insurance underwriter": "finance",
 "credit counselors": "finance",
 "credit authorizers checkers and clerks": "finance",
 "bill and account collectors": "finance",
 "buyers and purchasing agents farm products": "operations",
 "purchasing agents except wholesale retail and farm products": "operations",
 "procurement category specialist": "operations",
 "purchaser": "operations",
 "rail logistics coordinator": "operations",
 "freight transport dispatcher": "operations",
 "freight inspector": "operations",
 "logistics and distribution manager": "operations",
 "logistics engineer": "operations",
 "intermodal logistics manager": "operations",
 "procurement department manager": "operations",
 "procurement support officer": "operations",
 "public procurement specialist": "operations",
 "ict buyer": "operations",
 "purchase planner": "operations",
 "supply chain assistant": "operations",
 "distribution centre dispatcher": "operations",
 "warehouse worker": "operations",
 "warehouse order picker": "operations",
 "call centre analyst": "customer_success",
 "call centre quality auditor": "customer_success",
 "call centre supervisor": "customer_success",
 "contact centre supervisor": "customer_success",
 "customer experience manager": "customer_success",
 "customer contact centre information clerk": "customer_success",
 "commercial sales representative": "sales",
 "sales account manager": "sales",
 "online sales channel manager": "sales",
 "sales support assistant": "sales",
 "sales assistant": "sales",
 "sales processor": "sales",
 "business developer": "sales",
 "ict business development manager": "sales",
 "ict account manager": "sales",
 "advertising sales agent": "sales",
 "medical sales representative": "sales",
 "electricity sales representative": "sales",
 "renewable energy sales representative": "sales",
 "solar energy sales consultant": "sales",
 "first line supervisors of retail sales workers": "sales",
 "first line supervisors of non retail sales workers": "sales",
 "insurance sales agents": "sales",
 "securities commodities and financial services sales agents": "sales",
 "real estate sales agents": "sales",
 "parts salespersons": "sales",
 "solar sales representatives and assessors": "sales"
});
const extraCurated=Object.freeze({
 'computer and information research scientists':'research','computer systems analysts':'business_analysis',
 'network and computer systems administrators':'systems','information technology project managers':'project',
 'computer systems engineers architects':'solutions','business intelligence analysts':'data_analytics',
 'data warehousing specialists':'data_engineering','software quality assurance engineers and testers':'qa',
 'robotics engineers':'robotics','robotics technicians':'robotics','video game designers':'game',
 'sales engineers':'solutions','computer network support specialists':'network',
 'computer programmers':'software','software engineers':'software',
 'compensation benefits and job analysis specialists':'hr','compensation and benefits managers':'hr',
 'payroll and timekeeping clerks':'hr','human resources assistants except payroll and timekeeping':'hr',
 'training and development managers':'hr','advertising and promotions managers':'marketing',
 'search marketing strategists':'marketing','market research analysts':'marketing',
 'public relations specialists':'marketing','public relations managers':'marketing',
 'financial risk specialists':'finance','financial examiners':'finance','budget analysts':'finance',
 'credit analysts':'finance','loan officers':'finance','tax preparers':'finance','tax examiners and collectors and revenue agents':'finance',
 'bookkeeping accounting and auditing clerks':'finance','billing and posting clerks':'finance',
 'treasurers and controllers':'finance','personal financial advisors':'finance',
 'supply chain managers':'operations','logistics analysts':'operations','logistics engineers':'operations',
 'transportation storage and distribution managers':'operations','production planning and expediting clerks':'operations',
 'shipping receiving and inventory clerks':'operations','stockers and order fillers':'operations',
 'cargo and freight agents':'operations','freight forwarders':'operations','order clerks':'operations',
 'sales representatives wholesale and manufacturing technical and scientific products':'sales',
 'sales representatives wholesale and manufacturing except technical and scientific products':'sales',
 'sales representatives of services except advertising insurance financial services and travel':'sales',
 'advertising sales agents':'sales','retail salespersons':'sales',
 'computer and information systems managers':null,'computer occupations all other':null,
 'software and web developers programmers and testers':null,'management analysts':null,
 'operations research analysts':null,'computer hardware engineers':null,'electrical engineers':null,
 'industrial engineers':null,'general and operations managers':null,'chief executives':null
});
function mapOccupation(key){
 const explicit=coreIndex.get(key);
 const exact=Object.hasOwn(extraCurated,key)?extraCurated[key]:Object.hasOwn(curated,key)?curated[key]:Object.hasOwn(reviewedCanonical,key)?reviewedCanonical[key]:undefined;
 if(exact===null)return {family:null,reason:'broad_or_out_of_scope'};
 const matches=Object.entries(patterns).filter(([,re])=>re.test(key)).map(([family])=>family);
 const values=[...new Set([explicit,exact,...matches].filter(Boolean))];
 if(values.length>1)return {family:null,reason:'conflicting_canonical_mapping'};
 if(values.length===1)return {family:values[0],reason:explicit?'core_exact':exact?'curated_exact':'canonical_pattern'};
 return {family:null,reason:'unmapped_or_out_of_scope'};
}

// Known ambiguous aliases have overlapping functions in actual listings.
// Never infer a role from a broad title, even if an occupation database
// happens to assign it to only one concept.
const ambiguousAliases=new Set(['asset manager','store supervisor','store manager','shop manager','shop supervisor','department manager','store operations manager','telemarketing agent','ict consultant','security consultant','data protection officer','digital transformation manager','ict operations manager','ict vendor relationship manager','ict capacity planner','data centre operator','software manager','chief data officer','infrastructure architect','analytics manager','category manager','pricing specialist','distribution manager','workforce manager','business manager','account manager','program specialist','technical specialist','technical consultant','technical architect','application specialist','application analyst','system analyst','systems analyst','functional consultant','technology associate','associate consultant','process analyst','service manager','delivery manager','commercial manager']);
const familySet=f=>core.software_parent_families.includes(f)?[f,'software']:[f];
// The new source-ID mappings do not license generic synonyms. Only the exact
// canonical occupation or a separately meaningful same-family alias can map.
// Every alias still participates in the existing cross-source collision gate.
const expansionSignals=Object.freeze({
 operations:/\b(?:import export|export import|importation|exportation|customs (?:broker|agent|clearance)|logistics|supply chain|procurement|purchasing|freight|warehouse|warehousing|inventory|distribution (?:manager|specialist|supervisor|coordinator|officer)|cargo|shipping|production planner|transport planner|rail operations|road operations|vessel operations|forwarding)\b/,
 finance:/\b(?:insurance|underwrit(?:er|ing)|actuar(?:y|ial|ies)|securities|mortgage|pension|accounting|accountant|accounts payable|accounts receivable|billing|debt collect|loan|credit|financial|finance|investment|brokerage clerk|business valu(?:er|ation)|foreign exchange|commodity broker|claims adjuster|loss adjuster|dividend|cost analyst|middle office|bank teller)\b/,
 sales:/\b(?:sales(?:person|man|woman|people)?|telemarket(?:er|ing)|online merchant|seller|wholesale merchant|wholesaler|retail (?:manager|supervisor|assistant)|shop (?:manager|assistant|supervisor)|store manager|store supervisor|real estate broker)\b/,
 network:/\b(?:telecom(?:munications?)?|network|radio communications|communication infrastructure)\b/,
 hr:/\b(?:compensation|payroll|human resources|employee benefits|personnel|labor relations|labour relations|corporate training)\b/,
 talent_acquisition:/\b(?:recruit(?:er|ment|ing)|employment agent|placement officer|talent acquisition|hiring)\b/,
 marketing:/\b(?:marketing|brand manager|brand management|market research|advertising)\b/,
 project:/\b(?:project (?:support|assistant|coordinator|officer|manager|administrator)|programme management)\b/,
 product:/\b(?:product (?:officer|manager|management|owner))\b/,
 web:/\b(?:webmaster|web (?:developer|administrator|manager)|website (?:developer|administrator|manager))\b/,
 robotics:/\b(?:mechatronic[s]?|robotic[s]?|industrial automation)\b/,
 graphic:/\b(?:3d animat(?:or|ion)|animation layout|animator|motion graphics|digital illustration|special effects artist|desktop publish(?:er|ing))\b/,
 game:/\b(?:games? (?:development|developer|designer|design)|video game|gameplay)\b/,
 technical_writing:/\b(?:technical (?:communicator|writer|author|documentation|editor)|documentation specialist)\b/,
 customer_success:/\b(?:client relations|customer relations|customer success|customer service|customer care|client support)\b/,
 research:/\b(?:research and development|r d|research manager)\b/,
 data_science:/\b(?:biostatistic(?:ian|ians|s)|statistical model(?:ing|ler)|data scientist)\b/
});
function expansionAlias(title,canonical,family){
 if(title===canonical)return true;
 const lexical=mapOccupation(title);
 if(lexical.family===family)return true;
 return !!expansionSignals[family]?.test(title);
}
// Independently evaluate explicit specialist titles found under broad source
// occupations. Never relabel the parent occupation or override a conflicting
// source. A narrowly worded title AND compatible parent context are required.
const specialtyRules=Object.freeze({
 software:/^(?:(?:computer|application|applications|systems|system|business application|business applications|software) (?:software |application |applications )?(?:programmer|developer|software engineer)|software development (?:programmer|engineer|developer))s?$/,
 backend:/^(?:(?:backend|back end|server side|api|microservices) (?:application |software |web )?(?:developer|engineer|programmer))s?$/,
 frontend:/^(?:(?:frontend|front end|client side) (?:application |software |web )?(?:developer|engineer|programmer))s?$/,
 fullstack:/^(?:full stack|fullstack) (?:software |web )?(?:developer|engineer|programmer)s?$/,
 mobile:/^(?:mobile (?:application|app|software)|android|ios) (?:developer|engineer|programmer)s?$/,
 web:/^(?:web|website|internet application|web application) (?:developer|programmer|administrator|development specialist)s?$|^webmasters?$/,
 ai_ml:/^(?:artificial intelligence|machine learning|deep learning|natural language processing|generative ai) (?:engineer|developer|scientist|researcher|specialist)s?$/,
 cv:/^(?:computer vision|machine vision|image processing) (?:engineer|scientist|developer|specialist)s?$/,
 mlops:/^(?:mlops|machine learning operations|machine learning platform) (?:engineer|specialist|architect)s?$/,
 data_science:/^(?:data scientist|biostatistician|statistical modeler|statistical modeller)s?$/,
 data_analytics:/^(?:data|business intelligence|data visualization) (?:analyst|analytics specialist|visualization specialist|reporting analyst)s?$/,
 data_engineering:/^(?:data warehouse|data integration|data pipeline|big data|etl) (?:engineer|developer|architect|specialist)s?$/,
 cybersecurity:/^(?:computer security|information security|information systems security|information technology security|it security|ict security|cyber ?security|identity and access management|digital forensics) (?:analyst|engineer|administrator|specialist|architect|technician|manager)s?$|^penetration testers?$/,
 cloud:/^(?:cloud computing|cloud infrastructure|cloud platform) (?:engineer|architect|administrator|specialist)s?$/,
 devops:/^(?:devops|site reliability|continuous integration) (?:engineer|architect|specialist)s?$/,
 qa:/^(?:software|application|computer software) (?:test|testing|quality assurance) (?:engineer|analyst|specialist|technician)s?$|^software testers?$/,
 it_support:/^(?:computer|desktop|information technology|it|ict|help desk|helpdesk|service desk|end user) (?:user |technical )?(?:support (?:technician|specialist|analyst|engineer|representative)|technician|support specialist)s?$/,
 network:/^(?:computer network|telecommunications network|telecommunication network|data communications|radio network|network infrastructure) (?:engineer|administrator|architect|specialist|technician)s?$/,
 systems:/^(?:computer systems?|server systems?|network and computer systems?|windows server|linux|unix|information systems?) administrators?$/,
 database:/^database (?:administrator|architect|designer|developer|specialist)s?$/,
 erp:/^(?:enterprise resource planning|erp|sap|enterprise applications) (?:consultant|developer|analyst|administrator|specialist)s?$/,
 embedded:/^(?:embedded systems?|embedded software|firmware|microcontroller) (?:engineer|developer|programmer|specialist)s?$/,
 robotics:/^(?:industrial robotics?|robotics?|mechatronics|industrial automation|programmable logic controller) (?:engineer|technician|programmer|specialist)s?$/,
 product:/^(?:software|digital|ict|technology|technical) product (?:manager|owner)s?$/,
 project:/^(?:software|ict|it|information technology|technology) (?:project|programme|program) (?:manager|coordinator|specialist)s?$/,
 ux_ui:/^(?:user experience|user interface|interaction|digital interface) (?:designer|researcher|specialist)s?$/,
 graphic:/^(?:graphic|motion graphics?|digital graphic|multimedia) (?:designer|artist|illustrator)s?$/,
 business_analysis:/^(?:business systems|business process|ict systems?|information systems?) analysts?$/,
 game:/^(?:video games?|computer games?|digital games?) (?:designer|developer|programmer)s?$/,
 blockchain:/^(?:blockchain|smart contract|web3) (?:developer|engineer|architect|specialist)s?$/,
 research:/^(?:computer science|computer and information|technology|ict) (?:research scientist|researcher|research engineer)s?$/,
 solutions:/^(?:technical presales|technical pre sales|software solutions|ict solutions|it solutions) (?:architect|engineer|consultant|specialist)s?$/,
 technical_writing:/^(?:technical|software documentation|api documentation) (?:writer|author|editor|documentation specialist)s?$/,
 talent_acquisition:/^(?:technical|it|ict|technology) recruiters?$|^(?:talent acquisition|recruitment) (?:specialist|officer|coordinator|consultant)s?$/,
 hr:/^(?:human resources|human resource|personnel|employee relations|labor relations|labour relations|compensation and benefits|payroll) (?:specialist|analyst|officer|clerk|administrator|coordinator|manager)s?$/,
 marketing:/^(?:digital marketing|growth marketing|social media marketing|content marketing|search engine optimization|marketing communications|market research) (?:specialist|analyst|manager|coordinator|consultant|officer)s?$/,
 finance:/^(?:accounts payable|accounts receivable|financial accounting|financial reporting|financial planning|investment|credit|mortgage loan|insurance claims|insurance underwriting|tax accounting|tax|treasury|billing|banking) (?:analyst|clerk|specialist|officer|administrator|assistant|manager|processor)s?$|^(?:bookkeeper|accountant|bank teller|actuary)s?$/,
 operations:/^(?:warehouse inventory|inventory control|supply chain|logistics|freight forwarding|procurement|purchasing|import export|customs clearance|shipping and receiving) (?:analyst|clerk|specialist|officer|administrator|assistant|manager|planner|coordinator|supervisor)s?$/,
 customer_success:/^(?:customer service|customer care|customer support|client service|client support|customer success|contact centre|contact center|call centre|call center) (?:agent|representative|specialist|advisor|adviser|coordinator|manager|supervisor)s?$/,
 sales:/^(?:inside sales|field sales|retail sales|wholesale sales|business development|sales development|commercial sales) (?:representative|associate|specialist|executive|officer|agent|manager|consultant)s?$/
});
const techFamilies=new Set(['software','backend','frontend','fullstack','mobile','web','ai_ml','cv','mlops','data_science','data_analytics','data_engineering','cybersecurity','cloud','devops','qa','it_support','network','systems','database','erp','embedded','robotics','game','blockchain','research','solutions']);
function specialtyParent(family,title){
 if(techFamilies.has(family))return /\b(?:computer|ict|information technology|information systems|software|telecommunication[s]?|electronics|mechatronics|mathematical science|data|web|technology|engineering|technical|network)\b/.test(title);
 const signals={
  finance:/\b(?:financial|finance|banking|bank|insurance|credit|accounting|accounts|loan|brokerage|tax|investment|clerks|office and administrative)\b/,
  operations:/\b(?:business operations|transportation|logistics|supply chain|warehouse|freight|purchasing|procurement|distribution|office and administrative|material moving|shipping)\b/,
  sales:/\b(?:sales|retail|wholesale|merchant|commercial)\b/,
  customer_success:/\b(?:customer|client|contact cent|call cent|office and administrative|information clerk|receptionist)\b/,
  marketing:/\b(?:marketing|advertising|public relations|media|communications|business operations)\b/,
  hr:/\b(?:human resources|personnel|labor relations|labour relations|office and administrative|business operations)\b/,
  talent_acquisition:/\b(?:human resources|personnel|employment|recruitment|business operations)\b/,
  graphic:/\b(?:graphic|designers|design|artists|media|animation|illustrat)\b/,
  ux_ui:/\b(?:designers|design|computer|ict|software|digital)\b/,
  product:/\b(?:product|computer|ict|software|business operations)\b/,
  project:/\b(?:project|computer|ict|software|business operations)\b/,
  business_analysis:/\b(?:business|management analysts|computer|ict|systems)\b/,
  technical_writing:/\b(?:writers|authors|editors|technical|documentation|media)\b/
 };return !!signals[family]?.test(title);
}
function specialtyFamily(title,parents){
 const hits=Object.entries(specialtyRules).filter(([,r])=>r.test(title)).map(([k])=>k);
 return hits.length===1&&parents.length&&parents.every(p=>specialtyParent(hits[0],p))?hits[0]:null;
}
function build(data){
 const rows=data.occupations;
 if(!Array.isArray(rows)||!rows.length)throw Error('empty occupational sources');
 const concepts=new Set(), index=new Map(), stats={}, decisions=[], parentNames=new Map(), canonicalKeys=new Set();
 for(const r of rows){
  if(!['onet','esco'].includes(r.source)||!r.id||!r.title||!Array.isArray(r.aliases))throw Error('invalid source occupation');
  const id=r.source+':'+r.id;if(concepts.has(id))throw Error('duplicate source occupation');concepts.add(id);
  const key=norm(r.title),base=mapOccupation(key),reviewed=expansion[id];
  parentNames.set(id,key);canonicalKeys.add(key);
  if(reviewed&&(norm(reviewed.title)!==key||!allowed.has(reviewed.family)))throw Error('reviewed source occupation mismatch '+id);
  if(reviewed&&base.family&&base.family!==reviewed.family)throw Error('reviewed source occupation conflicts with existing mapping '+id);
  const decision=reviewed&&!base.family?{family:reviewed.family,reason:'reviewed_source_id',review_reason:reviewed.reason}:base,family=decision.family;
  const isExpansion=decision.reason==='reviewed_source_id';
  decisions.push({source:r.source,id:r.id,title:r.title,family,reason:decision.reason,...(isExpansion?{review_reason:decision.review_reason}:{}),aliases:r.aliases.length});
  if(family&&!allowed.has(family))throw Error('unknown mapped family');
  const st=stats[r.source]??={occupations:0,mapped:0,unmapped:0,aliases:0};
  st.occupations++;if(family)st.mapped++;else st.unmapped++;
  for(const title of new Set([r.title,...r.aliases].map(norm).filter(Boolean))){
   if(title.length<4||title.length>160)continue;
   st.aliases++;
   if(!index.has(title))index.set(title,new Map());
   index.get(title).set(id,isExpansion&&!expansionAlias(title,key,family)?null:family);
  }
 }
 const entries=Object.create(null), ambiguous=Object.create(null), aliasDecisions=[], aliasCovered=new Set();let unmapped=0;const specialtyAdded=[];
 for(const [title,concepts] of [...index.entries()].sort(([a],[b])=>a.localeCompare(b))){
  const values=[...new Set(concepts.values())];
  // Any mapped/unmapped disagreement or multiple families is unsafe.
  if(values.length===1&&values[0]){
   const known=prefs.classify({title});
   const lexical=mapOccupation(title);
   if(ambiguousAliases.has(title)||(!known.includes('other')&&!known.includes(values[0]))||(lexical.family&&lexical.family!==values[0])||/^(?:manager|engineer|analyst|specialist|consultant|associate|developer|technician|officer|assistant|administrator|representative|coordinator|designer|programmer|architect|supervisor|lead|director|executive|clerk|agent|intern|trainee|operator|professional|researcher|tester|support|sales|marketing|operations|finance)$/.test(title))ambiguous[title]=[...concepts.keys()].sort();
   else entries[title]={family:values[0],sources:[...concepts.keys()].sort()};
  }
  else if(values.some(Boolean))ambiguous[title]=[...concepts.keys()].sort();
  else {
   // All source associations are unresolved. Do not use a canonical name
   // previously left unmapped, or any explicitly quarantined label.
   const family=!canonicalKeys.has(title)&&!ambiguousAliases.has(title)?specialtyFamily(title,[...concepts.keys()].map(k=>parentNames.get(k))):null;
   if(family){
    const known=prefs.classify({title});
    if(known.includes('other')||known.includes(family)){
     entries[title]={family,sources:[...concepts.keys()].sort()};
     specialtyAdded.push({title,family,sources:entries[title].sources});
    }else unmapped++;
   }else unmapped++;
  }
  const existing=entries[title],conflict=ambiguous[title],known=prefs.classify({title}),sourceIds=[...concepts.keys()].sort();
  if(existing||!known.includes('other'))for(const id of sourceIds)aliasCovered.add(id);
  aliasDecisions.push({title,sources:sourceIds,status:existing?'mapped':conflict?'quarantined':!known.includes('other')?'core_covered':'unresolved',...(existing?{family:existing.family}:!known.includes('other')?{core_families:known}:{})});
 }
 const coverage={unique_normalized_titles:aliasDecisions.length,by_status:aliasDecisions.reduce((m,r)=>(m[r.status]=(m[r.status]||0)+1,m),{}),specialty_aliases:specialtyAdded,unmapped_occupations_with_covered_title:decisions.filter(r=>!r.family&&aliasCovered.has(r.source+':'+r.id)).length};
 return {schema:2,mode:'shadow',sources:data.sources,stats,entries,ambiguous,unmapped,decisions,aliasDecisions,coverage};
}
function classify(job,dict,knownFamilies){
 const before=knownFamilies||prefs.classify(job);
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
module.exports={norm,mapOccupation,build,classify,adaptive,audit,expansionAlias,specialtyFamily};
