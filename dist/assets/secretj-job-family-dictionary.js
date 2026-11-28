/* Core Job Family Dictionary — manually curated occupation taxonomy.
 * Stable IDs are shared by preferences, matching and adaptive research.
 * Legacy patterns are a compatibility safety net, not new AI-generated rules.
 * The shadow dictionary is never loaded here.
 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.SecretJJobFamilyDictionary=api;})(typeof window!=='undefined'?window:null,function(){
 'use strict';
 const data={
  "schema_version": 2,
  "version": "core-family-20261128",
  "matching_basis": "normalized job title dictionary with legacy compatibility",
  "categories": [
    {
      "key": "software",
      "label": "Software Engineering",
      "title_pattern": {
        "pattern": "software (?:engineer|developer|development)|application (?:developer|engineer)|\\bprogrammer\\b|\\bswe\\b|\\bsde\\b",
        "flags": "i"
      },
      "job_titles": [
        "Software Engineer",
        "Software Developer",
        "Software Development Engineer",
        "Application Developer",
        "Application Engineer",
        "Software Architect",
        "Software Development Specialist",
        "Software Programmer",
        "Systems Software Engineer",
        "Application Programmer",
        "Software Engineering Intern",
        "Application Development Analyst",
        "Software Development Manager"
      ]
    },
    {
      "key": "backend",
      "label": "Backend Development",
      "title_pattern": {
        "pattern": "back[ -]?end|server[ -]?side|(?:python|java|node\\.?js|golang|go|php|ruby|\\.net) developer",
        "flags": "i"
      },
      "job_titles": [
        "Backend Developer",
        "Backend Engineer",
        "Back End Developer",
        "Server Side Developer",
        "API Developer",
        "API Engineer",
        "Microservices Developer",
        "Java Developer",
        "Python Developer",
        "Node.js Developer",
        "Golang Developer",
        "PHP Developer",
        "Ruby Developer",
        ".NET Developer",
        "Java Backend Engineer",
        "Backend Architect"
      ]
    },
    {
      "key": "frontend",
      "label": "Frontend Development",
      "title_pattern": {
        "pattern": "front[ -]?end|front[ -]?end|\\breact developer\\b|\\bangular developer\\b|\\bvue developer\\b",
        "flags": "i"
      },
      "job_titles": [
        "Frontend Developer",
        "Frontend Engineer",
        "Front End Developer",
        "React Developer",
        "Angular Developer",
        "Vue Developer",
        "UI Engineer",
        "Client Side Developer",
        "Frontend Architect",
        "JavaScript Frontend Developer"
      ]
    },
    {
      "key": "fullstack",
      "label": "Full-stack Development",
      "title_pattern": {
        "pattern": "full[ -]?stack",
        "flags": "i"
      },
      "job_titles": [
        "Full Stack Developer",
        "Full Stack Engineer",
        "Fullstack Developer",
        "Fullstack Engineer",
        "End to End Developer",
        "Full Stack Architect"
      ]
    },
    {
      "key": "mobile",
      "label": "Mobile Development",
      "title_pattern": {
        "pattern": "mobile (?:developer|engineer)|android|ios developer|flutter|react native",
        "flags": "i"
      },
      "job_titles": [
        "Mobile Developer",
        "Mobile Engineer",
        "Android Developer",
        "Android Engineer",
        "iOS Developer",
        "iOS Engineer",
        "Flutter Developer",
        "React Native Developer",
        "Mobile Application Developer",
        "Mobile App Developer",
        "Mobile Architect"
      ]
    },
    {
      "key": "web",
      "label": "Web Development",
      "title_pattern": {
        "pattern": "web (?:developer|engineer|development)|wordpress|shopify developer",
        "flags": "i"
      },
      "job_titles": [
        "Web Developer",
        "Web Engineer",
        "Web Development Specialist",
        "WordPress Developer",
        "Shopify Developer",
        "Website Developer",
        "Web Application Developer",
        "Web Designer Developer"
      ]
    },
    {
      "key": "ai_ml",
      "label": "AI & Machine Learning",
      "title_pattern": {
        "pattern": "\\bai\\b|artificial intelligence|machine learning|\\bml\\b|deep learning|generative ai|genai|\\bllm\\b|\\bnlp\\b",
        "flags": "i"
      },
      "job_titles": [
        "AI Engineer",
        "Artificial Intelligence Engineer",
        "Machine Learning Engineer",
        "Deep Learning Engineer",
        "NLP Engineer",
        "LLM Engineer",
        "Generative AI Engineer",
        "AI Researcher",
        "Applied Scientist",
        "Applied Machine Learning Engineer",
        "Language Model Engineer",
        "Machine Learning Scientist",
        "AI Developer",
        "AI Solutions Developer",
        "Machine Learning Researcher",
        "Natural Language Processing Engineer"
      ]
    },
    {
      "key": "cv",
      "label": "Computer Vision",
      "title_pattern": {
        "pattern": "computer vision|image processing|video analytics|perception engineer",
        "flags": "i"
      },
      "job_titles": [
        "Computer Vision Engineer",
        "Computer Vision Scientist",
        "Image Processing Engineer",
        "Video Analytics Engineer",
        "Perception Engineer",
        "Computer Vision Researcher",
        "Visual Perception Engineer",
        "Visual Recognition Engineer",
        "Image Analysis Scientist",
        "Vision Systems Engineer",
        "Object Detection Engineer",
        "Machine Vision Engineer"
      ]
    },
    {
      "key": "mlops",
      "label": "MLOps & AI Platform",
      "title_pattern": {
        "pattern": "\\bmlops\\b|ml platform|machine learning operations|model deployment|ai infrastructure",
        "flags": "i"
      },
      "job_titles": [
        "MLOps Engineer",
        "ML Platform Engineer",
        "Machine Learning Operations Engineer",
        "Model Deployment Engineer",
        "AI Infrastructure Engineer",
        "Model Serving Engineer",
        "Model Reliability Engineer",
        "ML Systems Engineer",
        "Machine Learning Platform Engineer"
      ]
    },
    {
      "key": "data_science",
      "label": "Data Science",
      "title_pattern": {
        "pattern": "data scien(?:ce|tist)|statistical model|quantitative (?:analyst|scientist)",
        "flags": "i"
      },
      "job_titles": [
        "Data Scientist",
        "Data Science Engineer",
        "Statistical Modeling Scientist",
        "Quantitative Analyst",
        "Quantitative Scientist",
        "Statistical Scientist",
        "Predictive Modeling Scientist",
        "Decision Science Researcher",
        "Applied Statistician",
        "Statistical Analyst"
      ]
    },
    {
      "key": "data_analytics",
      "label": "Data Analytics & BI",
      "title_pattern": {
        "pattern": "data analyst|business intelligence|\\bbi analyst\\b|power bi|tableau|analytics specialist",
        "flags": "i"
      },
      "job_titles": [
        "Data Analyst",
        "Business Intelligence Analyst",
        "BI Analyst",
        "Power BI Developer",
        "Tableau Developer",
        "Analytics Specialist",
        "Reporting Analyst",
        "Insights Analyst",
        "Analytics Consultant",
        "Business Intelligence Developer",
        "Data Visualization Specialist",
        "BI Developer",
        "Reporting Specialist",
        "Dashboard Developer"
      ]
    },
    {
      "key": "data_engineering",
      "label": "Data Engineering",
      "title_pattern": {
        "pattern": "data engineer|etl engineer|data pipeline|analytics engineer",
        "flags": "i"
      },
      "job_titles": [
        "Data Engineer",
        "ETL Engineer",
        "ETL Developer",
        "Data Pipeline Engineer",
        "Analytics Engineer",
        "Data Platform Engineer",
        "Big Data Developer",
        "Data Warehouse Engineer",
        "Data Integration Engineer",
        "Data Warehouse Developer",
        "Data Integration Developer",
        "Big Data Engineer"
      ]
    },
    {
      "key": "cybersecurity",
      "label": "Cybersecurity",
      "title_pattern": {
        "pattern": "cyber.?security|information security|security analyst|soc analyst|penetration test|pentest|incident response|threat intelligence",
        "flags": "i"
      },
      "job_titles": [
        "Cybersecurity Engineer",
        "Cyber Security Analyst",
        "Information Security Analyst",
        "Security Analyst",
        "SOC Analyst",
        "Penetration Tester",
        "Pentester",
        "Threat Intelligence Analyst",
        "Security Engineer",
        "Vulnerability Analyst",
        "Incident Response Analyst",
        "Security Operations Engineer",
        "Digital Forensics Analyst",
        "Security Incident Analyst",
        "Application Security Engineer",
        "Malware Analyst",
        "Information Assurance Specialist"
      ]
    },
    {
      "key": "cloud",
      "label": "Cloud Engineering",
      "title_pattern": {
        "pattern": "cloud engineer|cloud architect|cloud infrastructure|aws engineer|azure engineer",
        "flags": "i"
      },
      "job_titles": [
        "Cloud Engineer",
        "Cloud Architect",
        "Cloud Infrastructure Engineer",
        "AWS Engineer",
        "Azure Engineer",
        "Cloud Operations Engineer",
        "Cloud Platform Engineer",
        "Cloud Services Engineer",
        "Cloud Administrator",
        "Cloud Solutions Developer",
        "Cloud Migration Specialist",
        "Cloud Platform Administrator"
      ]
    },
    {
      "key": "devops",
      "label": "DevOps & SRE",
      "title_pattern": {
        "pattern": "devops|site reliability|\\bsre\\b|platform engineer|infrastructure engineer",
        "flags": "i"
      },
      "job_titles": [
        "DevOps Engineer",
        "Site Reliability Engineer",
        "SRE Engineer",
        "Platform Engineer",
        "Infrastructure Engineer",
        "Release Engineer",
        "Build Engineer",
        "Continuous Delivery Engineer",
        "Infrastructure Automation Specialist",
        "CI CD Engineer",
        "Release Automation Engineer"
      ]
    },
    {
      "key": "qa",
      "label": "QA & Software Testing",
      "title_pattern": {
        "pattern": "quality assurance|\\bqa\\b|software test|test automation|testing engineer|\\bsdet\\b",
        "flags": "i"
      },
      "job_titles": [
        "QA Engineer",
        "Quality Assurance Engineer",
        "Software Tester",
        "Test Automation Engineer",
        "Testing Engineer",
        "SDET",
        "Test Engineer",
        "Test Specialist",
        "Verification Engineer",
        "Validation Engineer",
        "Software Quality Engineer",
        "Quality Control Software Tester",
        "Manual Tester",
        "Automation Test Developer"
      ]
    },
    {
      "key": "it_support",
      "label": "IT & Technical Support",
      "title_pattern": {
        "pattern": "it support|technical support|help.?desk|service desk|desktop support|it specialist|support engineer",
        "flags": "i"
      },
      "job_titles": [
        "IT Support Specialist",
        "Technical Support Engineer",
        "Help Desk Analyst",
        "Service Desk Analyst",
        "Desktop Support Engineer",
        "IT Specialist",
        "Support Engineer",
        "End User Support Specialist",
        "Technical Assistance Engineer",
        "Customer Technical Engineer",
        "IT Helpdesk Technician",
        "Computer Support Technician",
        "IT Service Technician",
        "IT Support Technician"
      ]
    },
    {
      "key": "network",
      "label": "Network Engineering",
      "title_pattern": {
        "pattern": "network engineer|network administrator|network specialist|telecom(?:munications)? engineer",
        "flags": "i"
      },
      "job_titles": [
        "Network Engineer",
        "Network Administrator",
        "Network Specialist",
        "Telecommunications Engineer",
        "Telecom Engineer",
        "Network Architect",
        "Network Operations Engineer",
        "NOC Engineer",
        "Network Security Engineer",
        "Routing Engineer",
        "Transmission Network Engineer",
        "Radio Network Engineer",
        "Network Planning Specialist",
        "Network Technician"
      ]
    },
    {
      "key": "systems",
      "label": "Systems Administration",
      "title_pattern": {
        "pattern": "system(?:s)? administrator|sysadmin|linux administrator|windows administrator|it operations",
        "flags": "i"
      },
      "job_titles": [
        "Systems Administrator",
        "System Administrator",
        "Sysadmin",
        "Linux Administrator",
        "Windows Administrator",
        "IT Operations Specialist",
        "Systems Engineer",
        "Server Administrator",
        "Windows Server Administrator",
        "Virtualization Administrator",
        "Infrastructure Systems Administrator",
        "Unix Administrator",
        "Active Directory Administrator",
        "IT Systems Administrator"
      ]
    },
    {
      "key": "database",
      "label": "Database Administration",
      "title_pattern": {
        "pattern": "database administrator|\\bdba\\b|database engineer|sql developer",
        "flags": "i"
      },
      "job_titles": [
        "Database Administrator",
        "DBA",
        "Database Engineer",
        "SQL Developer",
        "Database Developer",
        "Database Architect",
        "Database Reliability Engineer",
        "PostgreSQL Administrator",
        "Oracle DBA",
        "Database Specialist",
        "Database Performance Engineer",
        "Database Operations Specialist"
      ]
    },
    {
      "key": "product",
      "label": "Product Management",
      "title_pattern": {
        "pattern": "product manager|product owner|product analyst|associate product",
        "flags": "i"
      },
      "job_titles": [
        "Product Manager",
        "Product Owner",
        "Product Analyst",
        "Associate Product Manager",
        "Product Management Specialist",
        "Product Strategist",
        "Digital Product Owner",
        "Product Management Associate",
        "Product Portfolio Manager",
        "Product Roadmap Specialist"
      ]
    },
    {
      "key": "project",
      "label": "Project & Program Management",
      "title_pattern": {
        "pattern": "project manager|program manager|technical project|scrum master|agile coach",
        "flags": "i"
      },
      "job_titles": [
        "Project Manager",
        "Program Manager",
        "Technical Project Manager",
        "Scrum Master",
        "Agile Coach",
        "Project Coordinator",
        "Program Coordinator",
        "Project Management Officer",
        "PMO Analyst",
        "Project Controls Engineer",
        "Project Planner",
        "Delivery Project Manager",
        "Programme Manager",
        "Project Scheduling Specialist"
      ]
    },
    {
      "key": "ux_ui",
      "label": "UI/UX & Product Design",
      "title_pattern": {
        "pattern": "\\bui\\b|\\bux\\b|product designer|interaction designer|user experience|user interface",
        "flags": "i"
      },
      "job_titles": [
        "UI Designer",
        "UX Designer",
        "Product Designer",
        "Interaction Designer",
        "User Experience Designer",
        "User Interface Designer",
        "UX Researcher",
        "Usability Researcher",
        "User Researcher",
        "Service Design Researcher",
        "Design Systems Designer",
        "User Interface Developer"
      ]
    },
    {
      "key": "graphic",
      "label": "Graphic & Digital Design",
      "title_pattern": {
        "pattern": "graphic design|visual design|motion design|creative design|digital designer",
        "flags": "i"
      },
      "job_titles": [
        "Graphic Designer",
        "Visual Designer",
        "Motion Designer",
        "Creative Designer",
        "Digital Designer",
        "Motion Graphics Artist",
        "Brand Designer",
        "Illustrator",
        "Multimedia Designer",
        "Visual Communications Designer",
        "Graphic Artist",
        "Layout Designer"
      ]
    },
    {
      "key": "business_analysis",
      "label": "Business & Systems Analysis",
      "title_pattern": {
        "pattern": "business analyst|systems analyst|business systems|requirements analyst",
        "flags": "i"
      },
      "job_titles": [
        "Business Analyst",
        "Systems Analyst",
        "Business Systems Analyst",
        "Requirements Analyst",
        "Business Process Analyst",
        "Functional Analyst",
        "Business Requirements Analyst",
        "Process Improvement Analyst",
        "Business Process Consultant",
        "Requirements Engineer"
      ]
    },
    {
      "key": "erp",
      "label": "ERP & Enterprise Systems",
      "title_pattern": {
        "pattern": "\\berp\\b|\\bsap\\b|salesforce|oracle functional|dynamics 365|servicenow",
        "flags": "i"
      },
      "job_titles": [
        "ERP Consultant",
        "SAP Consultant",
        "Salesforce Administrator",
        "Oracle Functional Consultant",
        "Dynamics 365 Consultant",
        "ServiceNow Developer",
        "ERP Analyst",
        "ERP Developer",
        "Enterprise Applications Specialist",
        "ERP Implementation Specialist",
        "Enterprise Systems Consultant",
        "SAP Functional Analyst"
      ]
    },
    {
      "key": "embedded",
      "label": "Embedded Systems",
      "title_pattern": {
        "pattern": "embedded|firmware|\\biot\\b|internet of things|microcontroller",
        "flags": "i"
      },
      "job_titles": [
        "Embedded Software Engineer",
        "Firmware Engineer",
        "IoT Engineer",
        "Internet of Things Engineer",
        "Microcontroller Engineer",
        "Embedded Systems Engineer",
        "Firmware Developer",
        "Hardware Firmware Engineer",
        "Real Time Embedded Developer",
        "Embedded Software Developer"
      ]
    },
    {
      "key": "robotics",
      "label": "Robotics & Automation",
      "title_pattern": {
        "pattern": "robotic|automation engineer|control systems|plc engineer|mechatronics",
        "flags": "i"
      },
      "job_titles": [
        "Robotics Engineer",
        "Automation Engineer",
        "Control Systems Engineer",
        "PLC Engineer",
        "Mechatronics Engineer",
        "Robotics Programmer",
        "Industrial Automation Specialist",
        "Robotics Technician",
        "Control Engineer",
        "PLC Programmer",
        "Robot Programmer",
        "Industrial Controls Engineer"
      ]
    },
    {
      "key": "game",
      "label": "Game Development",
      "title_pattern": {
        "pattern": "game developer|game engineer|unity developer|unreal engine",
        "flags": "i"
      },
      "job_titles": [
        "Game Developer",
        "Game Engineer",
        "Unity Developer",
        "Unreal Engine Developer",
        "Gameplay Programmer",
        "Game Programmer",
        "Game Engine Programmer",
        "Technical Game Designer",
        "Gameplay Engineer",
        "Game Systems Developer"
      ]
    },
    {
      "key": "blockchain",
      "label": "Blockchain & Web3",
      "title_pattern": {
        "pattern": "blockchain|web3|smart contract|solidity",
        "flags": "i"
      },
      "job_titles": [
        "Blockchain Developer",
        "Web3 Developer",
        "Smart Contract Engineer",
        "Solidity Developer",
        "Blockchain Engineer",
        "Smart Contract Developer",
        "Distributed Ledger Developer",
        "Blockchain Architect",
        "Web3 Engineer"
      ]
    },
    {
      "key": "research",
      "label": "Technology Research & R&D",
      "title_pattern": {
        "pattern": "research engineer|research scientist|research assistant|research and development|\\br&d\\b",
        "flags": "i"
      },
      "job_titles": [
        "Research Engineer",
        "Research Scientist",
        "Research Assistant",
        "Research and Development Engineer",
        "R&D Engineer",
        "Research Associate",
        "Scientific Researcher",
        "Research Fellow",
        "Research Technologist",
        "Applied Research Engineer"
      ]
    },
    {
      "key": "solutions",
      "label": "Solutions & Sales Engineering",
      "title_pattern": {
        "pattern": "solutions? architect|solutions? engineer|sales engineer|presales|pre-sales|technical consultant",
        "flags": "i"
      },
      "job_titles": [
        "Solutions Architect",
        "Solutions Engineer",
        "Sales Engineer",
        "Presales Engineer",
        "Pre Sales Engineer",
        "Technical Consultant",
        "Solution Architect",
        "Solution Engineer",
        "Solutions Consultant",
        "Technical Presales Specialist",
        "Sales Solutions Consultant"
      ]
    },
    {
      "key": "technical_writing",
      "label": "Technical Writing",
      "title_pattern": {
        "pattern": "technical writer|documentation engineer|developer advocate|technical content",
        "flags": "i"
      },
      "job_titles": [
        "Technical Writer",
        "Documentation Engineer",
        "Developer Advocate",
        "Technical Content Writer",
        "Technical Author",
        "API Documentation Specialist",
        "Technical Documentation Specialist",
        "Documentation Specialist",
        "Technical Editor"
      ]
    },
    {
      "key": "talent_acquisition",
      "label": "Talent Acquisition & Tech Recruitment",
      "title_pattern": {
        "pattern": "talent acquisition|recruiter|recruitment|recruiting specialist|sourcer|talent partner",
        "flags": "i"
      },
      "job_titles": [
        "Talent Acquisition Specialist",
        "Recruiter",
        "Recruitment Specialist",
        "Recruiting Specialist",
        "Sourcer",
        "Talent Partner",
        "Talent Sourcer",
        "Recruitment Coordinator",
        "Hiring Specialist",
        "People Sourcer",
        "Talent Acquisition Coordinator",
        "Recruitment Consultant",
        "Recruitment Officer",
        "Technical Recruiter"
      ]
    },
    {
      "key": "hr",
      "label": "Human Resources & People Ops",
      "title_pattern": {
        "pattern": "human resources|\\bhr\\b|people operations|hr generalist|hr business partner|personnel",
        "flags": "i"
      },
      "job_titles": [
        "Human Resources Specialist",
        "HR Generalist",
        "People Operations Specialist",
        "HR Business Partner",
        "Personnel Specialist",
        "HR Officer",
        "HR Coordinator",
        "Payroll Specialist",
        "Employee Relations Specialist",
        "Compensation and Benefits Specialist",
        "People Partner",
        "Human Capital Specialist",
        "HR Administrator",
        "Training and Development Specialist"
      ]
    },
    {
      "key": "marketing",
      "label": "Digital & Growth Marketing",
      "title_pattern": {
        "pattern": "(?:digital |growth |performance |content )?marketing (?:specialist|manager|associate|analyst|coordinator|intern|executive)|digital marketing|growth marketing|seo specialist|performance marketing|content marketing",
        "flags": "i"
      },
      "job_titles": [
        "Digital Marketing Specialist",
        "Growth Marketing Manager",
        "Performance Marketing Specialist",
        "Content Marketing Specialist",
        "SEO Specialist",
        "Marketing Coordinator",
        "Marketing Analyst",
        "Marketing Executive",
        "Marketing Manager",
        "Brand Marketing Specialist",
        "Campaign Manager",
        "Social Media Manager",
        "Social Media Specialist",
        "PPC Specialist",
        "Marketing Communications Specialist"
      ]
    },
    {
      "key": "finance",
      "label": "Finance & Accounting",
      "title_pattern": {
        "pattern": "finance analyst|financial analyst|accountant|accounting|audit associate|tax associate",
        "flags": "i"
      },
      "job_titles": [
        "Finance Analyst",
        "Financial Analyst",
        "Accountant",
        "Accounting Specialist",
        "Audit Associate",
        "Tax Associate",
        "Treasury Analyst",
        "Financial Controller",
        "Investment Analyst",
        "Credit Analyst",
        "Accounts Payable Specialist",
        "Accounts Receivable Specialist",
        "Financial Reporting Specialist",
        "Tax Accountant",
        "Treasury Specialist",
        "Budget Analyst",
        "Financial Planning Analyst",
        "Internal Auditor",
        "Cost Accountant",
        "Financial Accountant"
      ]
    },
    {
      "key": "operations",
      "label": "Operations & Supply Chain",
      "title_pattern": {
        "pattern": "operations analyst|operations specialist|supply chain|procurement|logistics coordinator",
        "flags": "i"
      },
      "job_titles": [
        "Operations Analyst",
        "Operations Specialist",
        "Supply Chain Analyst",
        "Procurement Specialist",
        "Logistics Coordinator",
        "Warehouse Supervisor",
        "Inventory Controller",
        "Supply Chain Planner",
        "Purchasing Specialist",
        "Logistics Specialist",
        "Fleet Coordinator",
        "Warehouse Coordinator",
        "Inventory Specialist",
        "Operations Coordinator",
        "Demand Planner",
        "Supply Planner",
        "Supply Chain Manager"
      ]
    },
    {
      "key": "customer_success",
      "label": "Customer Success & Service",
      "title_pattern": {
        "pattern": "customer success|customer service|customer experience|client support|account manager",
        "flags": "i"
      },
      "job_titles": [
        "Customer Success Manager",
        "Customer Service Representative",
        "Customer Experience Specialist",
        "Client Support Specialist",
        "Account Manager",
        "Customer Service Agent",
        "Customer Care Representative",
        "Contact Center Agent",
        "Customer Care Specialist",
        "Client Services Coordinator",
        "Customer Relations Officer",
        "Call Center Agent"
      ]
    },
    {
      "key": "sales",
      "label": "Sales & Business Development",
      "title_pattern": {
        "pattern": "sales representative|business development|sales executive|sales specialist|account executive",
        "flags": "i"
      },
      "job_titles": [
        "Sales Representative",
        "Business Development Specialist",
        "Sales Executive",
        "Sales Specialist",
        "Account Executive",
        "Sales Manager",
        "Business Development Manager",
        "Sales Development Representative",
        "Inside Sales Representative",
        "Field Sales Representative",
        "Commercial Sales Executive",
        "Sales Consultant",
        "Sales Associate",
        "Key Account Sales Executive"
      ]
    },
    {
      "key": "other",
      "label": "Other jobs",
      "title_pattern": null,
      "job_titles": []
    }
  ],
  "title_aliases": [
    {
      "family": "software",
      "pattern": "application (?:development|engineer)|(?:software|platform|product) development|associate developer|programming (?:specialist|associate)|technology development",
      "flags": "i"
    },
    {
      "family": "backend",
      "pattern": "api (?:engineer|developer)|server (?:engineer|developer)|microservice(?:s)? (?:engineer|developer)",
      "flags": "i"
    },
    {
      "family": "frontend",
      "pattern": "web interface|ui engineer|client[ -]?side developer",
      "flags": "i"
    },
    {
      "family": "fullstack",
      "pattern": "full[ -]?stack|end[ -]?to[ -]?end developer",
      "flags": "i"
    },
    {
      "family": "cybersecurity",
      "pattern": "security operations|blue team|red team|security engineer|information assurance|vulnerability analyst",
      "flags": "i"
    },
    {
      "family": "data_analytics",
      "pattern": "reporting analyst|insights analyst|decision scientist|analytics consultant",
      "flags": "i"
    },
    {
      "family": "data_engineering",
      "pattern": "etl developer|data platform engineer|big data developer",
      "flags": "i"
    },
    {
      "family": "talent_acquisition",
      "pattern": "talent sourc(?:er|ing)|recruitment coordinator|hiring specialist|people sourcer",
      "flags": "i"
    },
    {
      "family": "qa",
      "pattern": "test engineer|test specialist|verification engineer|validation engineer",
      "flags": "i"
    },
    {
      "family": "it_support",
      "pattern": "technical assistance|end user support|service desk|customer technical engineer",
      "flags": "i"
    },
    {
      "family": "ai_ml",
      "pattern": "applied (?:scientist|researcher|machine learning)|intelligent systems|language model engineer|deep learning engineer|nlp engineer|llm engineer|generative ai engineer|ai researcher|artificial intelligence engineer",
      "flags": "i"
    },
    {
      "family": "devops",
      "pattern": "release engineer|build engineer|continuous delivery engineer",
      "flags": "i"
    },
    {
      "family": "cloud",
      "pattern": "cloud operations|cloud platform|cloud services engineer",
      "flags": "i"
    }
  ],
  "software_parent_families": [
    "backend",
    "frontend",
    "fullstack",
    "mobile",
    "web"
  ],
  "software_title_pattern": {
    "pattern": "\\bsoftware\\s+(?:engineering|development|intern|internship|trainee|graduate|associate)\\b",
    "flags": "i"
  },
  "fallback": "other"
};
 const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
 return freeze(data);
});
