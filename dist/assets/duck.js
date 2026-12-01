(()=>{'use strict';
const $=id=>document.getElementById(id), stages=['interested','applied','assessment','interview','offer','rejected','withdrawn'];
let uid=null,saved=[],applications=[],busy=false,masterCV=null,seq=0,initialJob=new URLSearchParams(location.search).get('job'),catalogPromise=null;
const status=(msg,error=false)=>{$('status').textContent=msg;$('status').classList.toggle('error',error);syncTailorPresentation();};
const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const scope=s=>'/api/secretj-data?scope='+s;
async function api(url,method='GET',body){const r=await fetch(url,{method,credentials:'same-origin',cache:'no-store',...(body!==undefined?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});let d;try{d=await r.json();}catch{throw Error('Service unavailable.');}if(!r.ok||!d.ok)throw Error(d.error||'Request failed.');return d;}

$('duck-footer-year').textContent=String(new Date().getFullYear());
const profileMenu=$('duck-profile-menu');let headerVersion=0,headerUserId=null;
function renderHeader(user){headerVersion++;headerUserId=user?.id||null;profileMenu.open=false;profileMenu.hidden=!user;$('account').hidden=!!user;$('duck-admin-link').hidden=user?.role!=='admin';$('duck-profile-photo').hidden=true;$('duck-profile-photo').removeAttribute('src');$('duck-profile-fallback').hidden=false;$('duck-account-error').hidden=true;}
async function loadHeaderAvatar(){const version=headerVersion;try{const d=await api(scope('avatar'));if(version!==headerVersion||!headerUserId||uid!==headerUserId)return;const file=d.file,encoded=String(file?.base64||'').replace(/\s/g,'');if(d.found&&['image/jpeg','image/png','image/webp'].includes(file?.mime_type)&&encoded.length<=150000&&/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)){$('duck-profile-photo').src='data:'+file.mime_type+';base64,'+encoded;$('duck-profile-photo').hidden=false;$('duck-profile-fallback').hidden=true;}}catch{}}
// Native details toggles on click/tap or Enter/Space. Hover only styles the avatar.
profileMenu.querySelector('.duck-account-dropdown').addEventListener('click',e=>{if(e.target.closest('a[href]'))profileMenu.open=false;});
document.addEventListener('click',e=>{if(profileMenu.open&&!profileMenu.contains(e.target))profileMenu.open=false;});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&profileMenu.open){profileMenu.open=false;profileMenu.querySelector('summary').focus();}});
$('duck-signout').onclick=async()=>{const btn=$('duck-signout');btn.disabled=true;try{await api('/api/secretj-auth?action=logout','POST',{});clearPrivate();try{localStorage.setItem('sj-account-change',Date.now()+':'+Math.random());}catch{}location.replace('/duck.html#home');location.reload();}catch{$('duck-account-error').textContent='Could not sign out. Please try again.';$('duck-account-error').hidden=false;btn.disabled=false;}};

function syncTailorPresentation(){
 const cvReady=!!masterCV,descriptionReady=!!$('jd').value.trim(),selected=!!$('tailor-job').value;
 $('cv-preview').dataset.ready=String(cvReady);
 $('role-preview').dataset.ready=String(descriptionReady);
 const roleText=descriptionReady?'Description ready':selected?'Role selected':'No role selected';
 if($('role-state').textContent!==roleText)$('role-state').textContent=roleText;
 const current=!cvReady?1:!descriptionReady?2:3;
 for(const step of document.querySelectorAll('#tailor .tailor-steps li')){
  const n=Number(step.dataset.step);step.dataset.state=n===current?'current':n<current?'complete':'pending';
  if(n===current)step.setAttribute('aria-current','step');else step.removeAttribute('aria-current');
 }
}
$('jd').addEventListener('input',syncTailorPresentation);
function clearPrivate(){renderHeader(null);$('native-consent').checked=false;seq++;uid=null;saved=[];applications=[];$('member').hidden=true;masterCV=null;$('jd').value='';$('cv-name').textContent='Not loaded';$('cv-file-details').textContent='';try{sessionStorage.removeItem('secretj_duck_handoff');sessionStorage.removeItem('secretj_duck_active_owner');}catch{}$('application-list').replaceChildren();$('metrics').replaceChildren();$('track-form').reset();$('tailor-job').replaceChildren(new Option('External job description',''));$('track-job').replaceChildren(new Option('Add manually',''));$('job-link').removeAttribute('href');$('job-link').hidden=true;$('account').textContent='Sign in';$('account').href='/account.html?mode=login&after=duck';syncTailorPresentation();}
async function verify(expected=uid){const d=await api('/api/secretj-auth?action=session');if(!expected||uid!==expected||d.user?.id!==expected){clearPrivate();$('guest').hidden=false;throw Error('Account changed. Sign in again.');}return expected;}
async function task(fn){if(busy)return;busy=true;const buttons=[...document.querySelectorAll('#member button')];buttons.forEach(b=>b.disabled=true);try{await fn();}catch(e){status(e.message||'Request failed.',true);}finally{busy=false;buttons.forEach(b=>b.disabled=false);}}
function route(){const requested=location.hash.slice(1),view=['home','tailor','applications'].includes(requested)?requested:'home';document.body.dataset.view=view;for(const x of ['home','tailor','applications'])$(x).hidden=x!==view;for(const a of document.querySelectorAll('aside nav a[href^="#"]')){if(a.hash==='#'+view)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}}
function theme(){const savedTheme=localStorage.getItem('jh-theme');document.documentElement.dataset.theme=savedTheme==='dark'||(!savedTheme&&matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light';}try{theme();}catch{}$('theme').onclick=()=>{const t=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=t;try{localStorage.setItem('jh-theme',t);}catch{}};
function job(key){return saved.find(x=>String(x.job_key)===key);}
function options(){for(const [id,label] of [['tailor-job','External job description'],['track-job','Add manually']]){const el=$(id),selected=el.value;el.replaceChildren(new Option(label,''));for(const row of saved){const j=row.job_snapshot||{};el.add(new Option((j.title||'Untitled')+' · '+(j.company||'Company'),String(row.job_key)));}if(job(selected))el.value=selected;}syncTailorPresentation();}
async function loadSaved(expected){const data=await api(scope('saved'));if(uid!==expected)return;saved=data.jobs||[];options();}
async function loadApplications(expected){const d=await api(scope('applications'));if(uid!==expected)return;applications=d.applications||[];renderApplications();}
function renderApplications(){const root=$('application-list'),m=$('metrics');root.replaceChildren();m.replaceChildren();for(const [label,n] of [['Tracked',applications.length],['In progress',applications.filter(x=>['applied','assessment','interview'].includes(x.stage)).length],['Offers',applications.filter(x=>x.stage==='offer').length]]){const c=node('div',undefined,'metric');c.append(node('strong',n),node('small',label));m.append(c);}
 if(!applications.length)root.append(node('p','No applications yet.'));
 for(const a of applications){const card=node('article',undefined,'panel'),heading=node('h3',a.title||a.job_key),meta=node('p',(a.company||'')+' · '+a.stage),select=node('select'),notes=node('textarea'),label=node('label','Stage'),noteLabel=node('label','Notes'),actions=node('div',undefined,'actions'),save=node('button','Save changes','btn primary'),remove=node('button','Remove','btn'),tailor=node('a','Tailor CV ↗','btn');select.setAttribute('aria-label','Stage for '+(a.title||a.job_key));for(const s of stages)select.add(new Option(s,s));select.value=a.stage;notes.rows=2;notes.maxLength=6000;notes.value=a.notes||'';label.append(select);noteLabel.append(notes);save.type=remove.type='button';tailor.href='/duck.html?job='+encodeURIComponent(a.job_key)+'#tailor';if(!job(a.job_key))tailor.href='/duck.html#tailor';save.onclick=()=>task(async()=>{const id=await verify();await api(scope('applications'),'PUT',{expected_user_id:id,key:a.job_key,title:a.title||'',company:a.company||'',stage:select.value,notes:notes.value});await loadApplications(id);status('Application updated.');});remove.onclick=()=>{if(confirm('Remove this application?'))task(async()=>{const id=await verify();await api(scope('applications')+'&key='+encodeURIComponent(a.job_key)+'&expected_user_id='+encodeURIComponent(id),'DELETE');await loadApplications(id);status('Application removed.');});};actions.append(save,remove,tailor);card.append(heading,meta,label,noteLabel,actions);root.append(card);}
}
$('track-job').onchange=()=>{const row=job($('track-job').value);if(!row)return;const f=$('track-form');f.elements.key.value=row.job_key;f.elements.title.value=row.job_snapshot?.title||'';f.elements.company.value=row.job_snapshot?.company||'';};
$('track-form').onsubmit=e=>{e.preventDefault();task(async()=>{const id=await verify();const body=Object.fromEntries(new FormData(e.target));if(applications.some(a=>a.job_key===body.key))throw Error('This application already exists. Update it below.');await api(scope('applications'),'POST',{...body,expected_user_id:id});if(uid!==id)return;e.target.reset();$('track-job').value='';await loadApplications(id);status('Application added.');});};
$('refresh').onclick=()=>task(async()=>{const id=await verify();await Promise.all([loadSaved(id),loadApplications(id)]);status('Workspace refreshed.');});
function https(raw){try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password?u.href:'';}catch{return '';}}
async function selectJob(){const key=$('tailor-job').value,row=job(key),id=uid,token=++seq;const link=$('job-link');link.hidden=true;link.removeAttribute('href');$('jd').value='';syncTailorPresentation();if(!row)return;const j=row.job_snapshot||{},url=https(j.url);if(url){link.href=url;link.hidden=false;}status('Checking the published job description…');try{if(!catalogPromise)catalogPromise=fetch('/data.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json();}).catch(()=>null);const catalog=await catalogPromise;if(uid!==id||seq!==token||$('tailor-job').value!==key)return;const jobs=catalog?.jobs||catalog?.job_feed||[];const found=Array.isArray(jobs)?jobs.find(x=>String(x.id||x.job_id||x.url||'').toLowerCase()===key.toLowerCase()||(url&&https(x.apply_url||x.url||x.link)===url)):null;const desc=found?.description||found?.summary||found?.details;if(typeof desc==='string'&&desc.trim()&&!$('jd').value){$('jd').value=desc.replace(/<[^>]*>/g,' ').trim().slice(0,12000);}status($('jd').value?'Job description loaded. Review it before tailoring.':'Paste the full job description from the official posting.');}catch{if(uid===id&&seq===token)status('Paste the job description manually.');}}
$('tailor-job').onchange=selectJob;

$('load-cv').onclick=()=>task(async()=>{
 const id=await verify();masterCV=null;$('cv-name').textContent='Not loaded';$('cv-file-details').textContent='';syncTailorPresentation();
 status('Loading your master CV…');const d=await api(scope('cv'));await verify(id);
 const f=d.file;if(!d.found||!f||!f.base64||!f.original_name||!['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(f.mime_type))throw Error('Upload a valid PDF or DOCX in CV Holder first.');
 masterCV={owner:id,name:f.original_name,mime:f.mime_type,base64:f.base64};
 $('cv-name').textContent=f.original_name;$('cv-file-details').textContent=(f.mime_type==='application/pdf'?'PDF':'DOCX')+' · Master CV ready. The original file will be preserved.';
 status('Master CV loaded.');
});
$('native-builder').onclick=()=>task(async()=>{
 const id=await verify(),cv=masterCV,description=$('jd').value.trim();
 if(!cv||cv.owner!==id)throw Error('Load your master CV first.');
 if(description.length<50||description.length>12000)throw Error('Paste a complete job description (50–12,000 characters).');
 if(!$('native-consent').checked)throw Error('Confirm AI processing first.');
 const fields=[$('jd'),$('tailor-job'),$('native-consent')];fields.forEach(x=>x.disabled=true);
 try{
  try{sessionStorage.removeItem('secretj_duck_handoff');}catch{throw Error('Enable session storage to use the CV editor.');}
  status('Checking CV generation service…');
  const health=await fetch('/duck/matcher/api/v1/health',{credentials:'same-origin',cache:'no-store'});
  let readiness=null;try{readiness=await health.json();}catch{}
  if(!health.ok||readiness?.status!=='healthy')throw Error('CV generation is temporarily unavailable. Your master CV is unchanged.');
  await verify(id);
  const bytes=Uint8Array.from(atob(cv.base64),x=>x.charCodeAt(0)),form=new FormData();
  form.append('file',new Blob([bytes],{type:cv.mime}),cv.name);
  status('Preparing your CV for the target role…');
  const r=await fetch('/duck/matcher/api/v1/resumes/upload',{method:'POST',credentials:'same-origin',cache:'no-store',body:form});
  let result;try{result=await r.json();}catch{throw Error('CV generation is temporarily unavailable.');}
  if(!r.ok||result.processing_status!=='ready'||typeof result.resume_id!=='string')throw Error('Your CV could not be prepared. Check that the PDF or DOCX has selectable text and try again.');
  await verify(id);
  sessionStorage.setItem('secretj_duck_handoff',JSON.stringify({resumeId:result.resume_id,description,owner:id,autoGenerate:true}));
  status('Generating your tailored CV…');location.assign('/duck/matcher/tailor');
 }finally{fields.forEach(x=>x.disabled=false);}
});
window.addEventListener('hashchange',route);window.addEventListener('storage',e=>{if(e.key==='sj-account-change'){clearPrivate();location.reload();}if(e.key==='jh-theme')try{theme();}catch{}});window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});document.addEventListener('visibilitychange',()=>{if(!document.hidden&&uid)verify().catch(()=>{});});
async function init(){route();try{const d=await api('/api/secretj-auth?action=session');if(!d.user){$('guest').hidden=false;status('Sign in to open your workspace.');return;}uid=d.user.id;const id=uid;renderHeader(d.user);void loadHeaderAvatar();await Promise.all([loadSaved(id),loadApplications(id)]);if(uid!==id)return;$('member').hidden=false;$('guest').hidden=true;status('');if(initialJob&&job(initialJob)){if(location.hash==='#applications'){$('track-job').value=initialJob;$('track-job').onchange();}else{$('tailor-job').value=initialJob;await selectJob();}}}catch(e){clearPrivate();$('guest').hidden=false;status(e.message,true);}}init();
})();
