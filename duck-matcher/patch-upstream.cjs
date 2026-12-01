'use strict';
const fs=require('node:fs'),path=require('node:path');
const file=path.join(__dirname,'upstream','apps/frontend/app/(default)/tailor/page.tsx');
let s=fs.readFileSync(file,'utf8');
if(s.includes('DUCK_HANDOFF_V1')){console.log('Handoff patch already applied.');process.exit(0);}
const target="  const [jobDescription, setJobDescription] = useState('');";
if(!s.includes(target))throw Error('Upstream contract changed');
s=s.replace(target,target+"\n  // DUCK_HANDOFF_V1: one-time private handoff; original generation logic remains unchanged.\n  const duckResumeId = useRef<string | null>(null);\n  useEffect(() => {\n    try {\n      const raw = sessionStorage.getItem('duck_handoff');\n      if (!raw) return;\n      sessionStorage.removeItem('duck_handoff');\n      const handoff = JSON.parse(raw);\n      if (typeof handoff.description === 'string') setJobDescription(handoff.description);\n      if (typeof handoff.resumeId === 'string' && handoff.resumeId) duckResumeId.current = handoff.resumeId;\n    } catch { /* normal upstream flow remains available */ }\n  }, []);");
const order="          ready.find((r) => r.is_default_master) ??";
if(!s.includes(order))throw Error('Upstream master-selection contract changed');
s=s.replace(order,"          ready.find((r) => r.resume_id === duckResumeId.current) ??\n"+order);
fs.writeFileSync(file,s);console.log('Applied Duck handoff to pinned upstream source.');
