'use strict';
// Frozen pre-core-family production classifier, regression test only.
 const categories=[
 ['software','Software Engineering',/software (?:engineer|developer|development)|application (?:developer|engineer)|\bprogrammer\b|\bswe\b|\bsde\b/i],
 ['backend','Backend Development',/back[ -]?end|server[ -]?side|(?:python|java|node\.?js|golang|go|php|ruby|\.net) developer/i],
 ['frontend','Frontend Development',/front[ -]?end|front[ -]?end|\breact developer\b|\bangular developer\b|\bvue developer\b/i],
 ['fullstack','Full-stack Development',/full[ -]?stack/i],
 ['mobile','Mobile Development',/mobile (?:developer|engineer)|android|ios developer|flutter|react native/i],
 ['web','Web Development',/web (?:developer|engineer|development)|wordpress|shopify developer/i],
 ['ai_ml','AI & Machine Learning',/\bai\b|artificial intelligence|machine learning|\bml\b|deep learning|generative ai|genai|\bllm\b|\bnlp\b/i],
 ['cv','Computer Vision',/computer vision|image processing|video analytics|perception engineer/i],
 ['mlops','MLOps & AI Platform',/\bmlops\b|ml platform|machine learning operations|model deployment|ai infrastructure/i],
 ['data_science','Data Science',/data scien(?:ce|tist)|statistical model|quantitative (?:analyst|scientist)/i],
 ['data_analytics','Data Analytics & BI',/data analyst|business intelligence|\bbi analyst\b|power bi|tableau|analytics specialist/i],
 ['data_engineering','Data Engineering',/data engineer|etl engineer|data pipeline|analytics engineer/i],
 ['cybersecurity','Cybersecurity',/cyber.?security|information security|security analyst|soc analyst|penetration test|pentest|incident response|threat intelligence/i],
 ['cloud','Cloud Engineering',/cloud engineer|cloud architect|cloud infrastructure|aws engineer|azure engineer/i],
 ['devops','DevOps & SRE',/devops|site reliability|\bsre\b|platform engineer|infrastructure engineer/i],
 ['qa','QA & Software Testing',/quality assurance|\bqa\b|software test|test automation|testing engineer|\bsdet\b/i],
 ['it_support','IT & Technical Support',/it support|technical support|help.?desk|service desk|desktop support|it specialist|support engineer/i],
 ['network','Network Engineering',/network engineer|network administrator|network specialist|telecom(?:munications)? engineer/i],
 ['systems','Systems Administration',/system(?:s)? administrator|sysadmin|linux administrator|windows administrator|it operations/i],
 ['database','Database Administration',/database administrator|\bdba\b|database engineer|sql developer/i],
 ['product','Product Management',/product manager|product owner|product analyst|associate product/i],
 ['project','Project & Program Management',/project manager|program manager|technical project|scrum master|agile coach/i],
 ['ux_ui','UI/UX & Product Design',/\bui\b|\bux\b|product designer|interaction designer|user experience|user interface/i],
 ['graphic','Graphic & Digital Design',/graphic design|visual design|motion design|creative design|digital designer/i],
 ['business_analysis','Business & Systems Analysis',/business analyst|systems analyst|business systems|requirements analyst/i],
 ['erp','ERP & Enterprise Systems',/\berp\b|\bsap\b|salesforce|oracle functional|dynamics 365|servicenow/i],
 ['embedded','Embedded Systems',/embedded|firmware|\biot\b|internet of things|microcontroller/i],
 ['robotics','Robotics & Automation',/robotic|automation engineer|control systems|plc engineer|mechatronics/i],
 ['game','Game Development',/game developer|game engineer|unity developer|unreal engine/i],
 ['blockchain','Blockchain & Web3',/blockchain|web3|smart contract|solidity/i],
 ['research','Technology Research & R&D',/research engineer|research scientist|research assistant|research and development|\br&d\b/i],
 ['solutions','Solutions & Sales Engineering',/solutions? architect|solutions? engineer|sales engineer|presales|pre-sales|technical consultant/i],
 ['technical_writing','Technical Writing',/technical writer|documentation engineer|developer advocate|technical content/i],
 ['talent_acquisition','Talent Acquisition & Tech Recruitment',/talent acquisition|recruiter|recruitment|recruiting specialist|sourcer|talent partner/i],
 ['hr','Human Resources & People Ops',/human resources|\bhr\b|people operations|hr generalist|hr business partner|personnel/i],
 ['marketing','Digital & Growth Marketing',/(?:digital |growth |performance |content )?marketing (?:specialist|manager|associate|analyst|coordinator|intern|executive)|digital marketing|growth marketing|seo specialist|performance marketing|content marketing/i],
 ['finance','Finance & Accounting',/finance analyst|financial analyst|accountant|accounting|audit associate|tax associate/i],
 ['operations','Operations & Supply Chain',/operations analyst|operations specialist|supply chain|procurement|logistics coordinator/i],
 ['customer_success','Customer Success & Service',/customer success|customer service|customer experience|client support|account manager/i],
 ['sales','Sales & Business Development',/sales representative|business development|sales executive|sales specialist|account executive/i],
 ['other','Other jobs',null]
 ];
 const titleAliases=[
  ['software',/application (?:development|engineer)|(?:software|platform|product) development|associate developer|programming (?:specialist|associate)|technology development/i],
  ['backend',/api (?:engineer|developer)|server (?:engineer|developer)|microservice(?:s)? (?:engineer|developer)/i],
  ['frontend',/web interface|ui engineer|client[ -]?side developer/i],
  ['fullstack',/full[ -]?stack|end[ -]?to[ -]?end developer/i],
  ['cybersecurity',/security operations|blue team|red team|security engineer|information assurance|vulnerability analyst/i],
  ['data_analytics',/reporting analyst|insights analyst|decision scientist|analytics consultant/i],
  ['data_engineering',/etl developer|data platform engineer|big data developer/i],
  ['talent_acquisition',/talent sourc(?:er|ing)|recruitment coordinator|hiring specialist|people sourcer/i],
  ['qa',/test engineer|test specialist|verification engineer|validation engineer/i],
  ['it_support',/technical assistance|end user support|service desk|customer technical engineer/i],
  ['ai_ml',/applied (?:scientist|researcher|machine learning)|intelligent systems|language model engineer|deep learning engineer|nlp engineer|llm engineer|generative ai engineer|ai researcher|artificial intelligence engineer/i],
  ['devops',/release engineer|build engineer|continuous delivery engineer/i],
  ['cloud',/cloud operations|cloud platform|cloud services engineer/i]
 ];
 function classify(job){
  const title=String(job?.title||job?.position||job?.job_title||'').trim();
  const values=new Set(categories.slice(0,-1).filter(([, ,re])=>re.test(title)).map(([key])=>key));
  for(const [key,re] of titleAliases)if(re.test(title))values.add(key);
  // Selected Software Engineering includes explicit software specializations,
  // but not unrelated jobs merely mentioning programming in descriptions.
  if(values.size&&['backend','frontend','fullstack','mobile','web'].some(k=>values.has(k)))
    values.add('software');
  if(/\bsoftware\s+(?:engineering|development|intern|internship|trainee|graduate|associate)\b/i.test(title))
    values.add('software');
  return values.size?[...values]:['other'];
 }

module.exports={classify,categories:categories.map(([key,label])=>({key,label}))};
