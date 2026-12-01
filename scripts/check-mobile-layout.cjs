const {chromium}=require('playwright');
(async()=>{const browser=await chromium.launch({headless:true}); const page=await browser.newPage();
await page.route('**/api/**',async route=>{let u=new URL(route.request().url()),scope=u.searchParams.get('scope'),data={ok:true};
if(u.pathname.includes('auth'))data.user={id:'test',email:'long.email.address.for.mobile.testing@example.com',role:'admin'};
else if(u.pathname.includes('secretj-botfolio'))Object.assign(data,{ai_ready:true,bots:[{id:'123',name:'A long professional portfolio name for a software engineering candidate',headline:'AI and Software Engineer — computer vision and machine learning applications',published:true},{id:'456',name:'Private portfolio draft',headline:'Software engineer',published:false}]});
else if(u.pathname.includes('email'))Object.assign(data,{configured:true,verified:false});
else if(u.pathname.includes('linkedin'))Object.assign(data,{configured:false});
else if(u.pathname.includes('admin'))Object.assign(data,{users:[],summary:{users:1,active_users:1,applications:0},activity:[]});
else if(scope==='preferences')data.preferences={egypt_only:true,internships:true,role_families:['software'],max_experience_years:2};
else if(scope==='avatar')Object.assign(data,{found:true,file:{mime_type:'image/png',base64:'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jD1sAAAAASUVORK5CYII='}});
else if(scope==='profile')data.profile={display_name:'Mobile Test',headline:'Software engineer'};
else if(scope==='saved')data.jobs=[{job_key:'x'.repeat(100),job_snapshot:{title:'A long software engineering opportunity for mobile layouts',company:'Example',url:'https://example.com'},saved_at:new Date().toISOString()}];
else if(scope==='applications')data.applications=[{job_key:'https://example.com/'+ 'x'.repeat(100),title:'A long software engineering opportunity for mobile layouts',company:'Example',stage:'applied'}];
else data.found=false;
await route.fulfill({json:data});});
let failures=[];for(const w of [320,375,390,430,768,1024,1440]){await page.setViewportSize({width:w,height:812});for(const path of ['/#home','/#hunter','/#jobs','/#companies','/#alerts','/#radar','/#resume','/#cv','/#profile','/#saved','/account.html?view=overview','/account.html?view=saved','/account.html?view=admin','/account.html?view=preferences','/account.html?view=documents','/account.html?view=applications','/account.html?view=profile','/manage-companies.html']){await page.goto('http://127.0.0.1:8765'+path);await page.waitForTimeout(250);let result=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,bad:[...document.querySelectorAll('body *')].filter(e=>{let r=e.getBoundingClientRect();return r.width&&r.right>innerWidth+1&&getComputedStyle(e).position!=='absolute'&&!e.closest('nav')}).slice(0,5).map(e=>e.tagName+'.'+e.className)}));if(result.scroll>w+1)failures.push({w,path,...result});} }
// CV Holder reference: real metadata, two themes, responsive cards and existing actions.
let cvFixture={original_name:'Test_CV.pdf',mime_type:'application/pdf',base64:Buffer.from('%PDF-1.4\n'+ ' '.repeat(124*1024-9)).toString('base64')},cvDeletes=0;
const cvRoute=async route=>{
 if(route.request().method()==='DELETE'){cvDeletes++;cvFixture=null;}
 await route.fulfill({json:cvFixture?{ok:true,found:true,file:cvFixture}:{ok:true,found:false}});
};
await page.route('**/api/secretj-data?scope=cv',cvRoute);
for(const width of [320,375,768,980,1024,1440,1920,2560]){
 for(const theme of ['light','dark']){
  await page.setViewportSize({width,height:900});
  await page.goto('http://127.0.0.1:8765/#cv');
  await page.evaluate(t=>localStorage.setItem('jh-theme',t),theme);
  await page.reload();
  const cv=page.locator('.cv-reference');
  await cv.locator('[data-cv-preview]').waitFor({state:'visible'});
  const result=await cv.evaluate(e=>{
   const r=x=>x.getBoundingClientRect(),rect=r(e),cards=[...e.querySelectorAll('.cv-ref-card,.cv-ref-art')];
   return {columns:getComputedStyle(e).gridTemplateColumns.split(' ').length,background:getComputedStyle(e.querySelector('.cv-ref-hero')).backgroundColor,contained:cards.every(c=>r(c).left>=rect.left-1&&r(c).right<=rect.right+1),buttons:[...e.querySelectorAll('.cv-ref-actions>*')].every(b=>r(b).left>=r(e.querySelector('.cv-ref-file')).left&&r(b).right<=r(e.querySelector('.cv-ref-file')).right+1),overflow:document.documentElement.scrollWidth>innerWidth+1,details:e.querySelector('.cv-ref-details').textContent,tools:e.querySelectorAll('.cv-ref-tool').length};
  });
  if(result.columns!==(width<=980?1:2)||result.background!==(theme==='dark'?'rgb(23, 23, 23)':'rgb(255, 255, 255)')||!result.contained||!result.buttons||result.overflow||!result.details.includes('Test_CV.pdf')||!result.details.includes('124 KB')||result.tools!==4)failures.push({cv_holder:width,theme,...result});
  if(await cv.getByRole('link',{name:'Replace CV',exact:true}).getAttribute('href')!=='/account.html?view=documents')failures.push({cv_replace_route:width,theme});
 }
}
await page.locator('.cv-reference [data-cv-preview]').click();
await page.locator('#cv-preview-dialog[open]').waitFor({state:'visible'});
if(await page.locator('#cv-preview-title').textContent()!=='Test_CV.pdf')failures.push({cv_preview:'wrong filename'});
await page.locator('[data-cv-close]').click();
const cvDownloadPromise=page.waitForEvent('download');
await page.locator('.cv-reference [data-cv-download]').click();
const cvDownload=await cvDownloadPromise;
if(cvDownload.suggestedFilename()!=='Test_CV.pdf')failures.push({cv_download:'wrong filename'});
page.once('dialog',dialog=>dialog.accept());
await page.locator('.cv-reference [data-cv-remove]').click();
await page.locator('.cv-reference').getByRole('link',{name:'Upload CV',exact:true}).waitFor({state:'visible'});
if(cvDeletes!==1||await page.locator('.cv-reference [data-cv-preview]').count())failures.push({cv_delete:cvDeletes});
await page.unroute('**/api/secretj-data?scope=cv',cvRoute);
// Duck branding: the landing title and workspace navigation use the same real asset.
for(const width of [320,768,1440,2560]){
 for(const theme of ['light','dark']){
  await page.setViewportSize({width,height:900});
  await page.goto('http://127.0.0.1:8765/#home');
  await page.evaluate(t=>localStorage.setItem('jh-theme',t),theme);
  await page.reload();
  const logo=page.locator('.sj-land-duck-title img[src="/assets/duck-mark.svg"]');
  await logo.waitFor({state:'visible'});
  const title=await logo.evaluate(async e=>{
   await e.decode();const r=e.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect();
   return {label:e.parentElement.textContent.trim(),loaded:e.naturalWidth>0,contained:r.left>=p.left-1&&r.right<=p.right+1&&r.top>=p.top-1&&r.bottom<=p.bottom+1,scroll:document.documentElement.scrollWidth};
  });
  if(title.label!=='Duck'||!title.loaded||!title.contained||title.scroll>width+1)failures.push({duck_brand:width,theme,...title});
 }
}
// Home product dimensions only: keep existing order and responsive column count.
for(const width of [320,375,760,768,899,900,1024,1440,1920,2560]){
 for(const theme of ['light','dark']){
  await page.setViewportSize({width,height:900});
  await page.goto('http://127.0.0.1:8765/#home');
  await page.evaluate(t=>localStorage.setItem('jh-theme',t),theme);
  await page.reload();
  await page.locator('#products .sj-land-product').first().waitFor({state:'visible'});
  const geometry=await page.locator('#products').evaluate(section=>{
   const wrapper=section.querySelector('.sj-land-width'),grid=section.querySelector('.sj-land-product-grid'),cards=[...grid.children];
   const r=e=>e.getBoundingClientRect(),widths=cards.map(c=>r(c).width),heights=cards.map(c=>r(c).height);
   return {wrapper:r(wrapper).width,columns:getComputedStyle(grid).gridTemplateColumns.split(' ').length,widths,heights,order:cards.map(c=>c.querySelector('h3').textContent.trim()),contained:cards.every(c=>r(c).left>=0&&r(c).right<=innerWidth+1),overflow:document.documentElement.scrollWidth>innerWidth+1};
  });
  const expected=width>=900?3:width>760?2:1;
  if(Math.abs(geometry.wrapper-Math.min(1520,width))>1||geometry.columns!==expected||geometry.widths.length!==3||Math.max(...geometry.widths)-Math.min(...geometry.widths)>1||Math.max(...geometry.heights)-Math.min(...geometry.heights)>1||geometry.order.join('|')!=='Job Hunter|Botfolio|Duck'||!geometry.contained||geometry.overflow)failures.push({home_product_dimensions:width,theme,...geometry});
 }
}
// Header Products: identical name and icon geometry, aligned badges and unchanged routes.
for(const width of [320,375,768,900,1024,1440,2560]){
 for(const theme of ['light','dark']){
  await page.setViewportSize({width,height:900});
  await page.goto('http://127.0.0.1:8765/#home');
  await page.evaluate(t=>localStorage.setItem('jh-theme',t),theme);
  await page.reload();
  await page.waitForFunction(t=>document.documentElement.dataset.theme===t,theme);
  const header=await page.locator('#sj-landing').evaluate(e=>({first:e.firstElementChild.tagName,topline:e.querySelectorAll('.sj-land-topline').length,taglinePresent:e.textContent.includes('Tools for your next career move'),offset:e.querySelector('.sj-land-nav').getBoundingClientRect().top-e.getBoundingClientRect().top}));
  if(header.first!=='HEADER'||header.topline!==0||header.taglinePresent||Math.abs(header.offset)>1)failures.push({home_header_topline:width,theme,...header});
  const trigger=page.locator('.sj-land-products-trigger'),popup=page.locator('.sj-land-products-dropdown');
  if(!await trigger.isVisible())await page.locator('[data-home-menu]').click();
  if(width<=900)await trigger.click();else await trigger.hover();
  await popup.waitFor({state:'visible'});
  const rows=await popup.evaluate(e=>[...e.children].map(row=>{
   const label=row.firstElementChild,icon=label.firstElementChild,note=row.lastElementChild;
   const r=x=>x.getBoundingClientRect(),ls=getComputedStyle(label),ns=getComputedStyle(note);
   return {label:label.textContent.trim(),note:note.textContent.trim(),font:ls.fontSize,weight:ls.fontWeight,line:ls.lineHeight,noteFont:ns.fontSize,noteWeight:ns.fontWeight,icon:[r(icon).width,r(icon).height],height:r(row).height,contained:r(row).left>=r(e).left-1&&r(row).right<=r(e).right+1&&r(label).right<=r(note).left+1,route:row.dataset.navigate||row.getAttribute('href')};
  }));
  if(rows.map(x=>x.label).join('|')!=='Job Hunter|Botfolio|Duck'||rows.map(x=>x.note).join('|')!=='Live ↗|Beta ↗|Beta ↗'||rows.map(x=>x.route).join('|')!=='hunter|/botfolio.html|/duck.html'||!rows.every(x=>x.font==='13px'&&x.weight==='700'&&x.line==='19.5px'&&x.noteFont==='10px'&&x.noteWeight==='650'&&x.icon[0]===20&&x.icon[1]===20&&x.contained&&Math.abs(x.height-rows[0].height)<=1))failures.push({products_menu_sizes:width,theme,rows});
 }
}
// Verify the brand never turns into an inverse-color tile on real browsers.
// Include both page headers, both themes, and narrow/wide pointer viewports.
const hoverFailures=[];
for(const width of [375,1024]){
 for(const theme of ['light','dark']){
  for(const path of ['/#home','/#hunter','/account.html?view=overview']){
   await page.setViewportSize({width,height:812});
   await page.goto('http://127.0.0.1:8765'+path);
   await page.evaluate(t=>localStorage.setItem('jh-theme',t),theme);
   await page.reload();
   // Wait for the app's asynchronous initial theme setup before comparing hover.
   await page.waitForFunction(expected=>document.documentElement.dataset.theme===expected,theme,{timeout:10000});
   // The editorial homepage intentionally hides the legacy sidebar brand.
   const brand=page.locator(['/#home','/#hunter'].includes(path)?'a.sj-land-logo':'a.brand').first();
   const style=()=>brand.evaluate(el=>{
     function visibleBg(node){
       while(node){
         const bg=getComputedStyle(node).backgroundColor;
         if(bg!=='transparent' && bg!=='rgba(0, 0, 0, 0)')return bg;
         node=node.parentElement;
       }
       return '';
     }
     const text=el.querySelector('span')||el;
     return {background:visibleBg(el),color:getComputedStyle(el).color,
       childColor:getComputedStyle(text).color,
       underline:getComputedStyle(el).textDecorationLine};
   });
   await page.mouse.move(1,1);
   const before=await style();
   await brand.hover();
   const after=await style();
   if(before.background!==after.background||before.color!==after.color||
      before.childColor!==after.childColor||after.underline!=='none')
     hoverFailures.push({path,width,theme,before,after});
  }
 }
}
if(hoverFailures.length)failures.push({brand_hover: hoverFailures});
// Job Hunter visual-only refinement: compare the same rendered DOM with the
// stylesheet enabled and disabled. No layout movement, extra controls or routes.
for(const width of [375,1440]){
 for(const theme of ['light','dark']){
  await page.setViewportSize({width,height:900});
  for(const path of ['/#hunter','/#home','/#profile']){
   await page.goto('http://127.0.0.1:8765'+path);
   await page.evaluate(t=>localStorage.setItem('jh-theme',t),theme);
   await page.reload();
   await page.waitForFunction(t=>document.documentElement.dataset.theme===t,theme);
   const data=await page.evaluate(async()=>{
    await document.fonts.ready;
    const sheet=[...document.styleSheets].find(s=>s.href?.includes('/secretj-jobhunter-refinement.css'));
    if(!sheet)return {missingStylesheet:true};
    const snapshot=()=>[...document.querySelectorAll('#main-content :is(h1,h2,h3,button,a,input,select,article,.panel,.job-card,.company-card,.section-top,.job-filter-panel,.jh-intro-preview,.jh-intro-steps,.jh-intro-features,.jh-intro-job-grid),.sidebar #navigation button')].map(el=>{
     const r=el.getBoundingClientRect(),s=getComputedStyle(el);
     return {x:r.x,y:r.y,w:r.width,h:r.height,typographic:el.matches('h1,.section-top'),color:s.color,background:s.backgroundColor,shadow:s.boxShadow};
    });
    const enabled=snapshot();sheet.disabled=true;
    const disabled=snapshot();sheet.disabled=false;
    const geometry=enabled.length===disabled.length&&enabled.every((r,i)=>(r.typographic?['x','y','h']:['x','y','w','h']).every(k=>Math.abs(r[k]-disabled[i][k])<.5));
    const visual=enabled.some((r,i)=>['color','background','shadow'].some(k=>r[k]!==disabled[i]?.[k]));
    const primary=document.querySelector('.jh-intro .jh-intro-actions .sj-land-btn.dark[data-navigate="jobs"],body.jh-workspace #main-content .btn.primary:not(:disabled)');
    const shell=getComputedStyle(document.querySelector('.workspace-shell')),main=getComputedStyle(document.getElementById('main-content'));
    const active=document.querySelector('.sidebar #navigation button.active');
    return {geometry,visual,workspace:document.body.classList.contains('jh-workspace'),intro:!!document.querySelector('.jh-intro'),accent:primary?getComputedStyle(primary).backgroundColor:null,active:active?getComputedStyle(active).backgroundColor:null,shellArt:shell.backgroundImage,mainArt:main.backgroundImage,mainBg:main.backgroundColor,artAttachment:shell.backgroundAttachment,artSize:shell.backgroundSize};
   });
   const scoped=['/#jobs','/#saved','/#companies','/#alerts'].includes(path),intro=path==='/#hunter';
   if(data.missingStylesheet||!data.geometry||data.workspace!==scoped||data.intro!==intro||data.visual!==(scoped||intro))failures.push({jobhunter_refinement:path,width,theme,...data});
   const expectedAccent=scoped?'rgb(237, 201, 166)':(theme==='dark'?'rgb(211, 166, 68)':'rgb(89, 64, 71)');
   if(scoped&&(data.active!==expectedAccent||data.mainBg!=='rgba(0, 0, 0, 0)'||data.mainArt!=='none'||!data.shellArt.includes('jobhunter-champagne-'+theme+'.svg')||(width>750&&(data.artAttachment!=='fixed'||data.artSize!=='cover'))))failures.push({jobhunter_continuous_workspace:path,width,theme,...data});
   if(scoped&&!(await page.request.get('http://127.0.0.1:8765/assets/jobhunter-champagne-'+theme+'.svg')).ok())failures.push({jobhunter_art_missing:theme});
   if(data.accent&&data.accent!==expectedAccent)failures.push({jobhunter_refinement_accent:path,width,theme,...data});
   if(path==='/#hunter'||path==='/#jobs')await page.screenshot({path:'jobhunter-'+path.slice(2)+'-'+theme+'-'+width+'.png',animations:'disabled'});
  }
 }
}

// Career journey artwork remains decorative, neutral and contained on phones,
 // tablets and desktop; neither grid nor existing job links are replaced.
for(const width of [320,375,768,1440,1920]){
 for(const theme of ['light','dark']){
  await page.setViewportSize({width,height:900});
  await page.goto('http://127.0.0.1:8765/#hunter');
  await page.evaluate(t=>localStorage.setItem('jh-theme',t),theme);
  await page.reload();
  await page.waitForFunction(t=>document.documentElement.dataset.theme===t&&!!document.querySelector('.jh-intro #features'),theme);
  for(const [id,name] of [['features','features'],['sample-jobs','jobs']]){
   const section=page.locator('.jh-intro #'+id);
   const art=await section.evaluate(el=>{
    const s=getComputedStyle(el),p=getComputedStyle(el,'::before'),r=el.getBoundingClientRect();
    const content=el.querySelector('.sj-land-width'),c=content.getBoundingClientRect();
    return {bg:s.backgroundColor,art:p.backgroundImage,pointer:p.pointerEvents,position:p.position,overflow:s.overflow,contentZ:getComputedStyle(content).zIndex,contained:r.left>=-1&&r.right<=innerWidth+1&&c.left>=r.left-1&&c.right<=r.right+1,scroll:document.documentElement.scrollWidth};
   });
   const asset='jobhunter-career-'+name+'-'+theme+'.svg';
   if(!art.art.includes(asset)||art.bg!==(theme==='dark'?'rgb(11, 11, 11)':'rgb(255, 255, 255)')||art.pointer!=='none'||art.position!=='absolute'||art.contentZ!=='1'||!art.contained||art.scroll>width+1)failures.push({career_art:id,width,theme,...art});
   if(!(await page.request.get('http://127.0.0.1:8765/assets/'+asset)).ok())failures.push({career_art_missing:asset});
   if([375,1440].includes(width))await section.screenshot({path:'career-'+name+'-'+theme+'-'+width+'.png',animations:'disabled'});
  }
 }
}

// The Job Feed redesign has its own isolated visual and responsive contract.
// The shared workspace background intentionally shows through transparent hero surfaces.
for(const width of [320,375,768,1024,1440,1920,2560]){
 for(const theme of ['light','dark']){
  await page.setViewportSize({width,height:900});
  await page.goto('http://127.0.0.1:8765/#jobs');
  await page.evaluate(t=>localStorage.setItem('jh-theme',t),theme);
  await page.reload();
  await page.waitForFunction(t=>document.documentElement.dataset.theme===t&&document.body.classList.contains('jh-feed'),theme);
  await page.locator('#job-search').waitFor({state:'visible',timeout:30000});
  const design=await page.evaluate(()=>{
   const main=document.querySelector('#main-content'),hero=main.querySelector('.section-top'),title=hero.querySelector('h1'),panel=main.querySelector('[aria-label="Job search filters"]'),row=panel.querySelector('.job-filter-row');
   const bounds=e=>e.getBoundingClientRect();
   const inside=e=>bounds(e).left>=-1&&bounds(e).right<=innerWidth+1;
   const shell=bounds(document.querySelector('.workspace-shell')),heroRect=bounds(hero),panelRect=bounds(panel),copy=bounds(hero.firstElementChild),list=bounds(document.querySelector('#jobs-list'));
   const aligned=Math.abs(heroRect.left-shell.left)<2&&Math.abs(heroRect.right-shell.right)<2&&Math.abs(panelRect.left-copy.left)<2&&Math.abs(panelRect.left-list.left)<2&&Math.abs(panelRect.right-list.right)<2&&Math.abs((panelRect.left-shell.left)-(shell.right-panelRect.right))<2;
   return {aligned,scroll:document.documentElement.scrollWidth,heroBg:getComputedStyle(hero).backgroundColor,art:getComputedStyle(hero,'::before').backgroundImage,title:getComputedStyle(title).textTransform,radius:getComputedStyle(panel).borderRadius,active:getComputedStyle(document.querySelector('#navigation button.active')).backgroundColor,metrics:[...hero.querySelectorAll('.feed-metric strong')].map(e=>e.textContent),columns:getComputedStyle(row).gridTemplateColumns.split(' ').length,contained:[hero,panel,...panel.querySelectorAll('input,select,button')].every(inside)};
  });
  const dark=theme==='dark';
  if(design.scroll>width+1||!design.contained||!design.aligned||design.heroBg!=='rgba(0, 0, 0, 0)'||!design.art.includes('radial-gradient')||design.title!=='uppercase'||design.radius!=='0px'||design.active!==(dark?'rgb(255, 255, 255)':'rgb(17, 17, 17)')||design.metrics.length!==2||design.metrics.some(x=>!/^\d+$/.test(x))||design.columns!==(width<=430?1:width<=750?2:3))failures.push({job_feed_editorial:width,theme,...design});
  const search=page.locator('#job-search');
  await search.fill('unlikely-job-feed-test-query-99999');
  await page.waitForFunction(()=>document.getElementById('feed-match-count')?.textContent==='0');
  if(await search.inputValue()!=='unlikely-job-feed-test-query-99999')failures.push({job_feed_search:width,theme});
  await page.locator('[data-reset-filters]').click();
  if([375,1440].includes(width))await page.screenshot({path:'job-feed-editorial-'+theme+'-'+width+'.png',animations:'disabled'});
  await page.locator('#navigation [data-page="saved"]').click();
  await page.waitForFunction(()=>!document.body.classList.contains('jh-feed'));
 }
}

// Mobile header precedes all navigation, and every job tab is immediately available.
// Duck replaces the old in-workspace Resume route; exercise its actual link.
for(const width of [320,375,430,600,750]){
 for(const theme of ['light','dark']){
  await page.setViewportSize({width,height:812});
  await page.goto('http://127.0.0.1:8765/#jobs');
  await page.evaluate(t=>localStorage.setItem('jh-theme',t),theme);
  await page.reload();
  const toggle=page.locator('#sj-mobile-nav-toggle');
  await toggle.waitFor({state:'visible'});
  await page.locator('#sj-profile-menu summary').waitFor({state:'visible'});
  const layout=await page.evaluate(()=>{
   const header=document.querySelector('.topbar'),side=document.querySelector('#sj-workspace-sidebar'),main=document.querySelector('#main-content');
   const r=e=>e.getBoundingClientRect(),visible=e=>!!e.getClientRects().length;
   const tabs=[...side.querySelectorAll('.sj-mobile-job-tools button')];
   return {headerTop:r(header).top,headerBottom:r(header).bottom,sideTop:r(side).top,sideBottom:r(side).bottom,mainTop:r(main).top,scroll:document.documentElement.scrollWidth,tabs:tabs.length,contained:tabs.every(e=>visible(e)&&r(e).left>=0&&r(e).right<=innerWidth+1),shortcutsHidden:!visible(side.querySelector('.sj-mobile-workspace-shortcuts')),profileVisible:visible(header.querySelector('#sj-profile-menu summary'))};
  });
  if(layout.headerTop>2||layout.headerBottom>layout.sideTop+1||layout.sideBottom>layout.mainTop+1||layout.mainTop>300||layout.scroll>width+1||layout.tabs!==4||!layout.contained||!layout.shortcutsHidden||!layout.profileVisible)failures.push({compact_mobile_header:width,theme,...layout});
  await toggle.click();
  if(await toggle.getAttribute('aria-expanded')!=='true'||!await page.locator('#navigation a.duck-nav-link[href="/duck.html"]').isVisible()||!await page.locator('#account-link').isVisible())failures.push({mobile_menu_open:width,theme});
  await page.keyboard.press('Escape');
  if(await toggle.getAttribute('aria-expanded')!=='false'||await page.locator('#navigation a.duck-nav-link[href="/duck.html"]').isVisible())failures.push({mobile_menu_close:width,theme});
  await page.locator('#navigation [data-page="saved"]').click();
  await page.waitForFunction(()=>document.getElementById('page-label').textContent==='Saved Jobs');
  await page.setViewportSize({width:1440,height:900});
  await page.waitForFunction(()=>document.getElementById('sj-workspace-sidebar').parentElement.classList.contains('layout'));
  if(await toggle.isVisible()||!await page.locator('#navigation a.duck-nav-link[href="/duck.html"]').isVisible())failures.push({desktop_restoration:width,theme});
 }
}

// Unified architectural companion pages, both themes and narrow viewports.
for(const width of [320,375,768,1440]){
 for(const theme of ['light','dark']){
  for(const route of ['saved','companies','alerts']){
   await page.setViewportSize({width,height:900});
   await page.goto('http://127.0.0.1:8765/#'+route);
   await page.evaluate(t=>localStorage.setItem('jh-theme',t),theme);
   await page.reload();
   await page.waitForFunction(t=>document.documentElement.dataset.theme===t&&document.body.classList.contains('jh-editorial'),theme);
   await page.locator('#main-content .feed-metrics').waitFor({state:'visible'});
   const data=await page.evaluate(()=>{const hero=document.querySelector('#main-content>.section-top'),s=getComputedStyle(hero);return {scroll:document.documentElement.scrollWidth,bg:s.backgroundColor,art:getComputedStyle(hero,'::before').backgroundImage,title:getComputedStyle(hero.querySelector('h1')).textTransform,remove:!!document.querySelector('#main-content [data-remove]')};});
   if(data.scroll>width+1||data.bg!=='rgba(0, 0, 0, 0)'||!data.art.includes('radial-gradient')||data.title!=='uppercase'||data.remove)failures.push({companion:route,width,theme,...data});
   const surfaces=await page.evaluate(()=>[...document.querySelectorAll('#main-content .sj-editorial-summary :is(div,p,strong),#main-content p.tiny')].map(e=>getComputedStyle(e).backgroundColor));
   if(surfaces.some(bg=>bg!=='rgba(0, 0, 0, 0)'))failures.push({editorial_text_background:route,width,theme,surfaces});
   if(route==='companies'){
    const buttons=await page.locator('.company-card .company-actions a.btn').evaluateAll(els=>els.map(e=>{const s=getComputedStyle(e);return {bg:s.backgroundColor,fg:s.color,radius:s.borderRadius};}));
    if(buttons.some(b=>b.bg!==(theme==='dark'?'rgb(255, 255, 255)':'rgb(17, 17, 17)')||b.fg!==(theme==='dark'?'rgb(17, 17, 17)':'rgb(255, 255, 255)')||b.radius!=='8px'))failures.push({company_button_contrast:width,theme,buttons:buttons.slice(0,3)});
    await page.locator('#sj-company-search').fill('unlikely-company-999999');
    if(await page.locator('#main-content .company-card:visible').count())failures.push({company_search:width,theme});
    await page.locator('#sj-company-search').clear();
   }
  }
 }
}

// The Job Hunter account dropdown must retain Botfolio's neutral styling
// while the approved Champagne workspace remains unchanged.
for(const width of [375,1440]){
 for(const theme of ['light','dark']){
  await page.setViewportSize({width,height:900});
  await page.goto('http://127.0.0.1:8765/#jobs');
  await page.evaluate(t=>localStorage.setItem('jh-theme',t),theme);
  await page.reload();
  await page.waitForFunction(t=>document.documentElement.dataset.theme===t,theme);
  const menu=page.locator('#sj-profile-menu'),dropdown=menu.locator('.sj-account-menu');
  await menu.locator('summary').waitFor({state:'visible'});
  if(await dropdown.isVisible())failures.push({jobhunter_menu:'visible while closed',width,theme});
  await menu.locator('summary').click();
  await dropdown.waitFor({state:'visible'});
  const props=await dropdown.evaluate(el=>{
   const s=getComputedStyle(el),r=el.getBoundingClientRect(),link=el.querySelector('a'),a=getComputedStyle(link);
   return {width:r.width,left:r.left,right:r.right,bg:s.backgroundColor,radius:s.borderRadius,linkHeight:link.getBoundingClientRect().height,font:a.fontSize,weight:a.fontWeight,signout:getComputedStyle(el.querySelector('#sj-header-logout')).color,email:getComputedStyle(el.querySelector('#sj-member-email')).display};
  });
  if(props.left<0||props.right>width+1||Math.abs(props.width-225)>1||props.radius!=='13px'||props.bg!==(theme==='dark'?'rgb(13, 13, 13)':'rgb(255, 255, 255)')||props.font!=='13px'||props.weight!=='700'||props.linkHeight<43||props.email!=='none'||props.signout!==(theme==='dark'?'rgb(255, 156, 156)':'rgb(180, 65, 65)'))failures.push({jobhunter_menu_style:theme,width,...props});
  const links=await dropdown.locator('a').evaluateAll(els=>els.map(e=>e.getAttribute('href')));
  if(JSON.stringify(links)!==JSON.stringify(['/account.html?view=overview','/account.html?view=profile','/account.html?view=documents','/account.html?view=saved','/account.html?view=preferences','/account.html?view=admin']))failures.push({jobhunter_menu_links:links});
  // The mobile dropdown intentionally overlays the heading's center.
  // Click a genuinely uncovered, non-interactive page point instead.
  const outside=await page.evaluate(()=>{
   const menu=document.getElementById('sj-profile-menu');
   for(const y of [innerHeight*.75,innerHeight*.9,innerHeight*.5])
    for(const x of [6,16,32,innerWidth*.25]){
     const el=document.elementFromPoint(x,y);
     if(el&&!menu.contains(el)&&!el.closest('a,button,input,select,textarea,summary,[role="button"]'))return {x,y};
    }
   return null;
  });
  if(!outside)failures.push({jobhunter_menu:'no outside click target',width,theme});
  else await page.mouse.click(outside.x,outside.y);
  if(await dropdown.isVisible())failures.push({jobhunter_menu:'outside click failed',width,theme});
 }
}

// CV Holder and My Profile mirror the Home account menu, without changing other routes.
for(const width of [320,375,768,1440,2560]){
 for(const theme of ['light','dark']){
  await page.setViewportSize({width,height:900});
  await page.goto('http://127.0.0.1:8765/#home');
  await page.evaluate(t=>localStorage.setItem('jh-theme',t),theme);
  await page.reload();
  const homeMenu=page.locator('.sj-land-profile-menu'),homePopup=homeMenu.locator('.sj-land-profile-dropdown');
  await homeMenu.locator('summary').waitFor({state:'visible'});
  await homeMenu.locator('summary').click();
  await homePopup.waitFor({state:'visible'});
  const readMenu=el=>{
   const s=getComputedStyle(el),r=el.getBoundingClientRect(),a=el.querySelector('a'),as=getComputedStyle(a),signout=el.querySelector('button');
   return {bg:s.backgroundColor,border:s.borderTopColor,radius:s.borderRadius,shadow:s.boxShadow,padding:s.padding,gap:s.gap,font:as.fontSize,weight:as.fontWeight,row:a.getBoundingClientRect().height,rowRadius:as.borderRadius,color:as.color,signout:getComputedStyle(signout).color,labels:[...el.querySelectorAll('a')].filter(e=>getComputedStyle(e).display!=='none').map(e=>e.textContent.trim()),hrefs:[...el.querySelectorAll('a')].filter(e=>getComputedStyle(e).display!=='none').map(e=>e.getAttribute('href')),left:r.left,right:r.right,bottom:r.bottom};
  };
  const reference=await homePopup.evaluate(readMenu);
  for(const route of ['cv','profile']){
   await page.goto('http://127.0.0.1:8765/#'+route);
   const menu=page.locator('#sj-profile-menu'),trigger=menu.locator('summary'),popup=menu.locator('.sj-account-menu');
   await trigger.waitFor({state:'visible'});
   await page.waitForFunction(()=>document.body.classList.contains('sj-account-tools'));
   await trigger.hover();
   if(await popup.isVisible())failures.push({account_tools_menu:route,width,theme,error:'hover opened disclosure'});
   await trigger.click();await popup.waitFor({state:'visible'});
   const actual=await popup.evaluate(readMenu);
   const fields=['bg','border','radius','shadow','padding','gap','font','weight','row','rowRadius','color','signout','labels','hrefs'];
   const mismatches=fields.filter(k=>JSON.stringify(reference[k])!==JSON.stringify(actual[k]));
   if(mismatches.length||actual.left<0||actual.right>width+1||actual.bottom>900||await popup.locator('#sj-member-email').isVisible())failures.push({account_tools_menu:route,width,theme,mismatches,reference,actual});
   await popup.locator('a').first().hover();
   const hover=await popup.locator('a').first().evaluate(e=>getComputedStyle(e).backgroundColor);
   if(hover!==(theme==='dark'?'rgb(18, 18, 18)':'rgb(245, 244, 242)'))failures.push({account_tools_hover:route,width,theme,hover});
   await page.keyboard.press('Escape');
   if(await popup.isVisible())failures.push({account_tools_escape:route,width,theme});
   await trigger.click();await popup.waitFor({state:'visible'});
   await trigger.click();
   if(await popup.isVisible())failures.push({account_tools_toggle:route,width,theme});
  }
  await page.goto('http://127.0.0.1:8765/#jobs');
  await page.waitForFunction(()=>document.body.classList.contains('jh-workspace'));
  if(await page.evaluate(()=>document.body.classList.contains('sj-account-tools'))||await page.locator('#sj-profile-menu a[href="/account.html?view=overview"]').textContent()!=='Account overview')failures.push({account_tools_scope:width,theme});
 }
}
// Tools links should be transparent on the approved workspace in both themes.
for(const theme of ['light','dark']){
 await page.setViewportSize({width:1440,height:900});
 await page.goto('http://127.0.0.1:8765/#jobs');
 await page.evaluate(t=>localStorage.setItem('jh-theme',t),theme);
 await page.reload();
 await page.waitForFunction(t=>document.documentElement.dataset.theme===t&&document.body.classList.contains('jh-workspace'),theme);
 await page.mouse.move(900,40);
 const links=await page.locator('.sidebar .secondary-links a[href]').evaluateAll(els=>els.map(el=>({label:el.textContent.trim(),bg:getComputedStyle(el).backgroundColor,shadow:getComputedStyle(el).boxShadow})));
 if(links.length!==3||links.some(x=>x.bg!=='rgba(0, 0, 0, 0)'||x.shadow!=='none'))failures.push({jobhunter_tools:theme,links});
}

// The avatar wrapper must blend into the header, and all page controls
// must remain underline-free in their normal and hovered states.
for(const theme of ['light','dark']){
 await page.setViewportSize({width:1440,height:900});
 for(const path of ['/#jobs','/#home','/#hunter','/account.html?view=preferences','/botfolio.html#home','/manage-companies.html','/privacy.html','/terms.html']){
  await page.goto('http://127.0.0.1:8765'+path);
  await page.evaluate(t=>localStorage.setItem('jh-theme',t),theme);
  await page.reload();
  const state=await page.evaluate(()=>{
   const nodes=[...document.querySelectorAll('a,button,summary,[role="button"],u')].filter(e=>e.getClientRects().length);
   return {stylesheet:[...document.styleSheets].some(s=>s.href?.includes('/secretj-interaction-polish.css')),underlined:nodes.filter(e=>getComputedStyle(e).textDecorationLine.includes('underline')).slice(0,5).map(e=>e.textContent.trim().slice(0,80))};
  });
  if(!state.stylesheet||state.underlined.length)failures.push({interaction_polish:path,theme,...state});
  if(path==='/#jobs'){
   await page.locator('#sj-profile-photo').waitFor({state:'visible'});
   const avatar=page.locator('#sj-profile-menu summary');
   for(const hover of [false,true]){
    if(hover)await avatar.hover();else await page.mouse.move(900,40);
    const backgrounds=await avatar.evaluate(el=>[el,el.parentElement,el.parentElement.parentElement].map(e=>getComputedStyle(e).backgroundColor));
    if(backgrounds.some(bg=>bg!=='rgba(0, 0, 0, 0)'))failures.push({avatar_wrapper:theme,hover,backgrounds});
   }
  }
  const target=page.locator(path==='/#jobs'?'#theme-toggle':path==='/#home'||path==='/#hunter'?'[data-home-theme-toggle]':path.startsWith('/botfolio')?'#theme':'a[href]:visible').first();
  if(await target.isVisible()){
   await target.hover();
   if(await target.evaluate(el=>getComputedStyle(el).textDecorationLine.includes('underline')))failures.push({interaction_hover:path,theme});
  }
 }
}

// Botfolio-specific checks: authenticated workspace, all internal views, both themes,
// small phones through 4K, and a sidebar anchored to the viewport on desktop.
for(const w of [320,375,390,430,600,768,900,1024,1280,1440,1920,2560,3840]){
 await page.setViewportSize({width:w,height:900});
 for(const theme of ['light','dark']){
  await page.goto('http://127.0.0.1:8765/botfolio.html#home');
  await page.evaluate(t=>localStorage.setItem('jh-theme',t),theme);
  await page.reload();
  await page.waitForFunction(()=>!document.getElementById('workspace').hidden && document.getElementById('stat-total').textContent==='2');
  const heroArtwork=await page.locator('.bf-intro-hero').evaluate(el=>getComputedStyle(el,'::before').backgroundImage);
  const expectedArtwork=theme==='dark'?'jobhunter-abstract-dark.svg':'botfolio-hero-burgundy.svg';
  if(!heroArtwork.includes(expectedArtwork))failures.push({botfolio_hero:w,theme,heroArtwork,expectedArtwork});
  const asset=await page.request.get('http://127.0.0.1:8765/assets/'+expectedArtwork);
  if(!asset.ok())failures.push({botfolio_hero_asset:w,theme,status:asset.status()});
  if(theme==='light'){
   const colors=await page.locator('.bf-intro-hero').evaluate(el=>({resume:getComputedStyle(el.querySelector('h1 em')).color,send:getComputedStyle(el.querySelector('.bf-preview-prompt span')).backgroundColor}));
   if(colors.resume!=='rgb(89, 64, 71)'||colors.send!==colors.resume)failures.push({botfolio_accent:w,...colors});
   const geometry=await page.locator('.bf-intro-hero').evaluate(el=>{
    const box=e=>{const r=e.getBoundingClientRect();return {left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height};};
    const hero=box(el),main=box(document.querySelector('.bf-workspace')),copy=box(el.querySelector('.bf-intro-copy')),preview=box(el.querySelector('.bf-intro-preview'));
    const art=getComputedStyle(el,'::before'),extra=getComputedStyle(el,'::after');
    const overlap=(a,b)=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1;
    const contained=b=>b.left>=hero.left-1&&b.right<=hero.right+1&&b.top>=hero.top-1&&b.bottom<=hero.bottom+1;
    return {hero,main,copy,preview,artSize:art.backgroundSize,artImage:art.backgroundImage,artBounds:[art.top,art.right,art.bottom,art.left],extra:extra.content,overlap:overlap(copy,preview),contained:contained(copy)&&contained(preview),stacked:preview.top>=copy.bottom-1,title:getComputedStyle(el.querySelector('h1')).textTransform,button:getComputedStyle(el.querySelector('.primary')).backgroundImage,buttonColor:getComputedStyle(el.querySelector('.primary')).backgroundColor};
   });
   if(Math.abs(geometry.hero.left-geometry.main.left)>1||Math.abs(geometry.hero.right-geometry.main.right)>1||!geometry.artSize.includes('100% 100%')||geometry.artBounds.some(x=>x!=='0px')||geometry.extra!=='none'||geometry.overlap||!geometry.contained||geometry.stacked!==(geometry.hero.width<960)||geometry.artImage.includes('robot')||geometry.artImage.includes('botfolio-hero-icons.svg')!==(geometry.hero.width>=960)||geometry.title==='uppercase'||geometry.button!=='none'||geometry.buttonColor!=='rgb(21, 21, 21)')failures.push({botfolio_hero_geometry:w,...geometry});
   if(!(await page.request.get('http://127.0.0.1:8765/assets/botfolio-hero-icons.svg')).ok())failures.push({botfolio_art_asset:w});
  }else if(await page.locator('.bf-intro-hero h1').evaluate(el=>getComputedStyle(el).textTransform)!=='uppercase')failures.push({botfolio_dark_title:w});
  if([375,1440,2560].includes(w)){await page.locator('.bf-intro-hero').screenshot({path:'botfolio-hero-'+theme+'-'+w+'.png',animations:'disabled'});}
  for(const [selector,assetName] of [['.bf-intro-alt','botfolio-features-grey.svg'],['.bf-intro-close','botfolio-closing-grey.svg']]){
   const section=page.locator(selector);
   const g=await section.evaluate(el=>{
    const r=el.getBoundingClientRect(),main=document.querySelector('.bf-workspace').getBoundingClientRect(),art=getComputedStyle(el,'::before');
    const children=[...el.querySelectorAll('article,h2,.actions')].map(x=>x.getBoundingClientRect());
    const grid=el.querySelector('.bf-intro-features'),icon=grid?.querySelector('article>span');
    return {width:r.width,left:r.left,right:r.right,mainLeft:main.left,mainRight:main.right,art:art.backgroundImage,size:art.backgroundSize,extra:getComputedStyle(el,'::after').backgroundImage,contained:children.every(x=>x.left>=r.left-1&&x.right<=r.right+1),columns:grid?getComputedStyle(grid).gridTemplateColumns.split(' ').length:0,icon:icon?getComputedStyle(icon,'::before').backgroundImage:null,eyebrow:getComputedStyle(el.querySelector('.eyebrow')).color};
   });
   if(!g.contained||Math.abs(g.left-g.mainLeft)>1||Math.abs(g.right-g.mainRight)>1)failures.push({botfolio_section:selector,w,theme,...g});
   if(theme==='light'){
    if(!g.art.includes(assetName)||g.size!=='100% 100%'||g.eyebrow!=='rgb(65, 65, 65)')failures.push({botfolio_section_art:selector,w,...g});
    if(selector==='.bf-intro-alt'&&(g.columns!==(g.width>=1120?4:g.width>=600?2:1)||!g.icon.includes('data:image/svg+xml')||g.extra.includes('botfolio-features-wireframe.svg')!==(g.width>=1120)))failures.push({botfolio_feature_grid:w,...g});
    if(!(await page.request.get('http://127.0.0.1:8765/assets/'+assetName)).ok())failures.push({botfolio_section_asset:assetName,w});
   }else if(g.art.includes('-grey.svg')||g.extra.includes('botfolio-features-wireframe.svg')||(selector==='.bf-intro-close'&&!g.art.includes('jobhunter-abstract-dark.svg')))failures.push({botfolio_dark_section:selector,w,...g});
   if([375,1440,2560].includes(w))await section.screenshot({path:'botfolio-section-'+(selector.endsWith('alt')?'features':'closing')+'-'+theme+'-'+w+'.png',animations:'disabled'});
  }
  const foot=await page.locator('.bf-intro-footer').evaluate(el=>{
   const r=el.getBoundingClientRect(),main=document.querySelector('.bf-workspace').getBoundingClientRect(),grid=el.querySelector('.bf-intro-footer-inner');
   const blocks=[...grid.children].map(n=>n.getBoundingClientRect()),links=[...el.querySelectorAll('a')].map(a=>({label:a.textContent.trim(),href:a.getAttribute('href')}));
   return {width:r.width,left:r.left,right:r.right,mainLeft:main.left,mainRight:main.right,columns:getComputedStyle(grid).gridTemplateColumns.split(' ').length,background:getComputedStyle(el).backgroundColor,contained:blocks.every(b=>b.left>=r.left-1&&b.right<=r.right+1),links,legacyHidden:getComputedStyle(document.querySelector('.bf-footer')).display==='none',social:el.querySelector('.bf-footer-linkedin')?.getAttribute('aria-label')};
  });
  if(!foot.contained||Math.abs(foot.left-foot.mainLeft)>1||Math.abs(foot.right-foot.mainRight)>1||foot.columns!==(foot.width>=1040?4:foot.width>=380?2:1)||foot.background!==(theme==='dark'?'rgb(11, 11, 11)':'rgb(255, 255, 255)')||!foot.legacyHidden||foot.links.length!==11||foot.links.filter(x=>x.href==='/duck.html'&&x.label==='Duck · Beta').length!==1||!foot.social||!foot.links.some(x=>x.href==='/terms.html')||!foot.links.some(x=>x.href==='/privacy.html'))failures.push({botfolio_footer:w,theme,...foot});
  if([375,1440].includes(w))await page.locator('.bf-intro-footer').screenshot({path:'botfolio-footer-'+theme+'-'+w+'.png',animations:'disabled'});
  for(const view of ['home','botfolio','create','guides']){
   await page.locator('.bf-sidebar nav [data-bf-view="'+view+'"]').click();
   await page.waitForFunction(v=>document.querySelector('.bf-sidebar nav [aria-current="page"]')?.dataset.bfView===v,view);
   const layout=await page.evaluate(v=>{const rect=s=>document.querySelector(s).getBoundingClientRect();const side=rect('.bf-sidebar'),main=rect('.bf-workspace');return {scroll:document.documentElement.scrollWidth,width:innerWidth,sideLeft:side.left,mainRight:main.right,visible:!document.getElementById(({home:'product-home',botfolio:'portfolio-view',create:'create',guides:'guides'})[v]).hidden,theme:document.documentElement.dataset.theme,homeVisible:!document.getElementById('product-home').hidden,toolVisible:!document.getElementById('portfolio-view').hidden,favicon:document.querySelector('link[rel=icon]')?.getAttribute('href'),title:document.title}},view);
   if(layout.scroll>w+1||!layout.visible||layout.homeVisible!==(view==='home')||layout.toolVisible!==(view==='botfolio')||layout.favicon!=='/favicon.svg'||!layout.title.startsWith('Secret J')||layout.theme!==theme||(w>900&&(Math.abs(layout.sideLeft)>1||Math.abs(layout.mainRight-w)>20)))failures.push({botfolio:view,w,theme,...layout});
  }
 }
}

// Public chat: real browser interaction, long messages, theme switching, mobile and short embed.
let chatCalls=0,failChat=false;
await page.route('**/api/secretj-botfolio?action=public*',route=>route.fulfill({json:{ok:true,bot:{name:'A long professional portfolio name',headline:'AI and Software Engineer — computer vision and machine learning'}}}));
await page.route('**/api/secretj-botfolio?action=chat',async route=>{
 chatCalls++;
 const body=route.request().postDataJSON();
 if(!body.id||!body.message||!Array.isArray(body.history))throw Error('Invalid chat contract');
 return route.fulfill({status:failChat?429:200,json:failChat?{ok:false,error:'Daily limit reached'}:{ok:true,answer:'A professional answer. '.repeat(90)+'<script>not markup</script>'}});
});
for(const [w,h] of [[320,600],[375,812],[768,600],[1440,900],[1920,1080],[800,360]]){
 for(const theme of ['light','dark']){
  await page.setViewportSize({width:w,height:h});
  await page.goto('http://127.0.0.1:8765/botfolio-chat.html?id=123');
  await page.evaluate(t=>localStorage.setItem('bf-chat-theme',t),theme);await page.reload();
  await page.locator('#chat-form').waitFor({state:'visible'});
  await page.locator('#suggestions button').first().click();
  await page.waitForFunction(()=>!document.querySelector('#messages .bf-typing')&&document.querySelectorAll('#messages .bubble.assistant').length===2);
  const geometry=await page.evaluate(()=>{const b=s=>document.querySelector(s).getBoundingClientRect();return {scroll:document.documentElement.scrollWidth,theme:document.documentElement.dataset.theme,formBottom:b('#chat-form').bottom,formTop:b('#chat-form').top,messagesBottom:b('#messages').bottom,scrollable:document.querySelector('#messages').scrollHeight>document.querySelector('#messages').clientHeight,safe:!document.querySelector('#messages script'),text:document.querySelector('#messages .bubble.assistant:last-of-type')?.textContent}});
  if(geometry.scroll>w+1||geometry.theme!==theme||geometry.formBottom>h+1||geometry.formTop<0||geometry.messagesBottom>geometry.formTop||!geometry.scrollable||!geometry.safe)failures.push({public_chat:w,h,theme,...geometry});
  if([375,1440].includes(w))await page.screenshot({path:'botfolio-public-chat-'+theme+'-'+w+'.png',animations:'disabled'});
  await page.locator('#theme').click();
  if(await page.evaluate(()=>document.documentElement.dataset.theme)===theme)failures.push({public_chat_theme:w,h,theme});
 }
}
failChat=true;await page.locator('#message').fill('Retry question');await page.locator('#chat-form button').click();await page.waitForFunction(()=>document.getElementById('chat-status').textContent==='Daily limit reached');
if(await page.locator('#message').inputValue()!=='Retry question')failures.push({public_chat_retry:'message lost'});
if(chatCalls!==13)failures.push({public_chat_calls:chatCalls});
await page.unroute('**/api/secretj-botfolio?action=public*');await page.unroute('**/api/secretj-botfolio?action=chat');

// Verify actual cross-product navigation by clicking the shared brand and account link.
for(const w of [375,1440]){
 await page.setViewportSize({width:w,height:900});
 await page.goto('http://127.0.0.1:8765/botfolio.html#botfolio');
 await page.evaluate(()=>window.scrollTo(0,0));
 await page.locator('.bf-nav .brand').click();
 try{await page.waitForURL(u=>u.pathname==='/' || u.pathname==='/index.html',{waitUntil:'domcontentloaded',timeout:10000});}catch(err){throw new Error('Brand navigation failed at '+w+'; actual URL: '+page.url(),{cause:err});}
 await page.locator('#sj-landing .sj-land-logo').waitFor({state:'visible'});
 if(new URL(page.url()).hash!=='#home')failures.push({botfolio_navigation:'home',w,url:page.url()});
 await page.goto('http://127.0.0.1:8765/botfolio.html#botfolio');
 await page.locator('#bf-profile-photo').waitFor({state:'visible'});
 await page.locator('#bf-profile-menu summary').click();
 await page.locator('.bf-account-dropdown').waitFor({state:'visible'});
 const links=await page.locator('#bf-profile-menu .bf-account-dropdown a:visible').allTextContents();
 if(links.join('|')!=='Dashboard|My profile|CV & photo|Saved jobs|Settings & alerts|Admin console')failures.push({botfolio_account_links:w,links});
 const menuRect=await page.locator('.bf-account-dropdown').boundingBox();
 if(!menuRect||menuRect.x<0||menuRect.x+menuRect.width>w+1)failures.push({botfolio_account_overflow:w,menuRect});
 await page.locator('#bf-account-link').click();
 await page.waitForURL(u=>u.pathname==='/account.html'&&u.searchParams.get('view')==='overview',{waitUntil:'domcontentloaded'});
 if(!new URL(page.url()).searchParams.get('view') || new URL(page.url()).searchParams.get('view')!=='overview')failures.push({botfolio_navigation:'account',w,url:page.url()});
}
// Real footer deep links: verify the destination page and rendered target section.
for(const [label,section,hash] of [['All Products','products','#home'],['About Us','about','#home'],['How Job Hunter Works','how','#hunter']]){
 await page.goto('http://127.0.0.1:8765/botfolio.html#home');
 await page.locator('.bf-intro-footer').getByRole('link',{name:label,exact:true}).click();
 await page.waitForURL(u=>u.searchParams.get('section')===section&&u.hash===hash);
 await page.locator('#'+section).waitFor({state:'visible'});
 await page.waitForFunction(id=>{const r=document.getElementById(id)?.getBoundingClientRect();return r&&r.top<innerHeight&&r.bottom>0;},section,{timeout:15000});
}
// Member-only admin link, photo fallback, guest controls, safe signout.
await page.setViewportSize({width:375,height:812});
let mockUser={id:'member',role:'member'},logoutCalls=0;
await page.route('**/api/secretj-auth?*',async route=>{
 const action=new URL(route.request().url()).searchParams.get('action');
 if(action==='logout'){if(route.request().method()!=='POST')throw Error('Logout must POST');logoutCalls++;mockUser=null;return route.fulfill({json:{ok:true}});}
 return route.fulfill({json:{ok:true,user:mockUser}});
});
await page.route('**/api/secretj-data?scope=avatar',route=>route.fulfill({json:{ok:true,found:false}}));
await page.goto('http://127.0.0.1:8765/botfolio.html#botfolio');
await page.locator('#bf-profile-fallback').waitFor({state:'visible'});
await page.locator('#bf-profile-menu summary').click();
await page.locator('.bf-account-dropdown').waitFor({state:'visible'});
if(await page.locator('#bf-admin-link').isVisible()||!await page.locator('#bf-profile-fallback').isVisible())failures.push({botfolio_member_menu:'role or fallback'});
await page.keyboard.press('Escape');
if(await page.locator('#bf-profile-menu').evaluate(el=>el.open))failures.push({botfolio_menu:'escape'});
await page.locator('#bf-profile-menu summary').click();
await page.locator('#bf-signout').click();
await page.locator('#bf-guest-nav').waitFor({state:'visible'});
if(logoutCalls!==1||await page.locator('#bf-profile-menu').isVisible()||await page.locator('#workspace').isVisible())failures.push({botfolio_signout:logoutCalls});
await page.goto('http://127.0.0.1:8765/#home');
const explore=page.locator('#products a:has-text("Explore Botfolio")'),open=page.locator('#products a:has-text("Open Botfolio")');
if(await explore.getAttribute('href')!=='/botfolio.html#home'||await open.getAttribute('href')!=='/botfolio.html#botfolio')failures.push({botfolio_products:'incorrect routes'});
console.log(JSON.stringify(failures,null,2));if(failures.length)process.exitCode=1;await page.setViewportSize({width:375,height:812});await page.goto('http://127.0.0.1:8765/account.html?view=preferences');await page.waitForTimeout(150);await page.screenshot({path:'mobile-account.png',fullPage:true});await browser.close();})();
