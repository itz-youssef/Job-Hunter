const { chromium }=require('playwright');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 let healthReady=false,uploads=0,receivedBody='',handoff=null;
 const fixture=Buffer.from('%PDF-1.4\nNative handoff fixture\n%%EOF');
 const description='Build React components for a frontend engineering team using JavaScript and accessible interfaces.';
 const server=http.createServer((req,res)=>{
  const u=new URL(req.url,'http://localhost');
  const reply=d=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(d));};
  if(u.pathname==='/api/secretj-auth')return reply({ok:true,user:{id:'duck-test',email:'test@example.com'}});
  if(u.pathname==='/api/secretj-data'){
   if(u.searchParams.get('scope')==='cv')return reply({ok:true,found:true,file:{original_name:'Master.pdf',mime_type:'application/pdf',base64:fixture.toString('base64')}});
   if(u.searchParams.get('scope')==='avatar')return reply({ok:true,found:true,file:{mime_type:'image/png',base64:'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR2sAAAAASUVORK5CYII='}});
   if(u.searchParams.get('scope')==='saved')return reply({ok:true,jobs:[{job_key:'test-role',job_snapshot:{title:'React developer',company:'Example'}}]});
   if(u.searchParams.get('scope')==='applications')return reply({ok:true,applications:[{job_key:'test-role',company:'Example',title:'React developer',stage:'applied',notes:''}]});
  }
  if(u.pathname==='/duck/matcher/api/v1/health'){
   res.statusCode=healthReady?200:503;return reply({status:healthReady?'healthy':'unavailable'});
  }
  if(u.pathname==='/duck/matcher/api/v1/resumes/upload'){
   if(req.method!=='POST'){res.statusCode=405;return reply({});}
   uploads++;const chunks=[];req.on('data',c=>chunks.push(c));req.on('end',()=>{receivedBody=Buffer.concat(chunks).toString('utf8');reply({resume_id:'native-resume-1',processing_status:'ready'});});return;
  }
  if(u.pathname==='/duck/matcher/tailor'){
   res.setHeader('Content-Type','text/html');return res.end('<!doctype html><title>Native editor test stub</title><main>Native editor handoff</main>');
  }
  if(u.pathname==='/data.json')return reply({jobs:[]});
  const file=path.resolve('dist','.'+u.pathname);
  if(!file.startsWith(path.resolve('dist')+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.statusCode=404;return res.end();}
  res.setHeader('Content-Type',({'.js':'application/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml'})[path.extname(file)]||'text/plain');res.end(fs.readFileSync(file));
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 let browser;
 try{
  browser=await chromium.launch({headless:true});const base='http://127.0.0.1:'+server.address().port;
  for(const width of [320,375,640,768,820,821,1024,1440,1920,2560,3440]){
   const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base+'/duck.html#tailor');await page.locator('#member').waitFor({state:'visible'});
   await page.locator('#duck-profile-photo').waitFor({state:'visible'});
   const layout=await page.evaluate(()=>{
    const rect=s=>document.querySelector(s).getBoundingClientRect();
    const shell=rect('.shell'),main=rect('#workspace'),aside=rect('.shell > aside'),hero=rect('.hero');
    const panels=Array.from(document.querySelectorAll('#tailor .tiles > .panel')).map(e=>e.getBoundingClientRect());
    return {shellLeft:shell.left,shellRight:shell.right,mainLeft:main.left,mainRight:main.right,asideRight:aside.right,heroLeft:hero.left,heroRight:hero.right,heroWidth:hero.width,mainWidth:main.width,stacked:Math.abs(panels[0].left-panels[1].left)<2};
   });
   assert.ok(Math.abs(layout.shellLeft)<2 && Math.abs(layout.shellRight-width)<2,'shell must fill viewport '+width);
   assert.ok(Math.abs(layout.mainRight-width)<2,'workspace must fill available width '+width);
   if(width>820){
    assert.ok(Math.abs(layout.mainLeft-layout.asideRight)<2,'desktop sidebar adjacency '+width);
    assert.ok(layout.heroWidth>layout.mainWidth-110,'desktop hero must use available width '+width);
   }else assert.ok(Math.abs(layout.mainLeft)<2,'mobile workspace starts at viewport edge '+width);
   assert.equal(layout.stacked,width<=640||(width>820&&width<=1100),'editor layout breakpoint '+width);
   const mark=page.locator('.product .mark img[src="/assets/duck-mark.svg"]');
   await mark.waitFor({state:'visible'});
   assert.ok(await mark.evaluate(e=>e.complete&&e.naturalWidth>0&&e.getBoundingClientRect().width<=44),'Duck mark loaded and contained '+width);
   assert.equal(await page.locator('link[rel="icon"]').getAttribute('href'),'/assets/duck-mark.svg');
   assert.equal(await page.locator('#account').isVisible(),false);
   assert.equal(await page.locator('#cv-name').textContent(),'Not loaded');
   assert.equal(await page.locator('#role-state').textContent(),'No role selected');
   assert.equal(await page.locator('.tailor-steps [aria-current=step]').getAttribute('data-step'),'1');
   await page.locator('#tailor-job').selectOption('test-role');
   assert.equal(await page.locator('#role-state').textContent(),'Role selected');
   await page.locator('#tailor-job').selectOption('');
   assert.equal(await page.locator('#role-state').textContent(),'No role selected');
   const footer=page.locator('.duck-footer');
   assert.ok(await footer.isVisible(),'shared footer '+width);
   assert.equal(await footer.locator('nav').count(),3);
   assert.equal(await footer.locator('.duck-footer-linkedin').getAttribute('href'),'https://www.linkedin.com/company/secretj/home/');
   assert.equal(await footer.locator('a[href="/?section=products#home"]').count(),1);
   assert.equal(await footer.locator('a[href="/?section=how#hunter"]').count(),1);
   assert.equal(await footer.locator('a[href="/?section=about#home"]').count(),1);
   const chrome=await page.evaluate(()=>{
    const brand=document.querySelector('.duck-header .brand').getBoundingClientRect(),f=document.querySelector('.duck-footer'),r=f.getBoundingClientRect(),g=f.querySelector('.duck-footer-grid'),links=[...f.querySelectorAll('a')];
    return {brandLeft:brand.left,footerHeight:r.height,footerWidth:r.width,gridColumns:getComputedStyle(g).gridTemplateColumns.split(' ').length,contained:links.every(a=>{const b=a.getBoundingClientRect();return b.left>=r.left-1&&b.right<=r.right+1})};
   });
   assert.ok(chrome.brandLeft<=21&&chrome.brandLeft>=10,'edge-aligned brand '+width);
   assert.ok(chrome.contained&&Math.abs(chrome.footerWidth-width)<=1&&chrome.gridColumns===(width<=820?2:4),'footer responsive geometry '+width);
   assert.ok(chrome.footerHeight<(width<=820?500:330),'compact footer '+width+' '+JSON.stringify(chrome));
   const neutral=async()=>page.evaluate(()=>{
    const css=getComputedStyle(document.documentElement);
    return ['--bg','--panel','--text','--muted','--border','--button','--button-text'].every(k=>{
     let h=css.getPropertyValue(k).trim().slice(1);
     if(h.length===3)h=h.split('').map(x=>x+x).join('');
     return h.length===6&&h.slice(0,2)===h.slice(2,4)&&h.slice(2,4)===h.slice(4,6);
    });
   });
   assert.ok(await neutral(),'neutral palette '+width);
   const menu=page.locator('#duck-profile-menu'),summary=menu.locator('summary');
   const dropdown=page.locator('.duck-account-dropdown');
   await summary.hover();
   assert.equal(await dropdown.isVisible(),false,'hover must not open '+width);
   await summary.click();await dropdown.waitFor({state:'visible'});
   assert.ok(await dropdown.locator('a').first().isVisible());
   assert.equal(await dropdown.locator('#duck-admin-link').isVisible(),false,'member admin link stays hidden');
   assert.deepEqual(await dropdown.locator('a:visible').evaluateAll(links=>links.map(a=>a.getAttribute('href'))),['/account.html?view=overview','/account.html?view=profile','/account.html?view=documents','/account.html?view=saved','/account.html?view=preferences']);
   await page.mouse.move(1,1);
   assert.equal(await dropdown.isVisible(),true,'pointer leave must not close '+width);
   await summary.click();assert.equal(await dropdown.isVisible(),false);
   await summary.focus();await page.keyboard.press('Enter');await dropdown.waitFor({state:'visible'});
   await page.keyboard.press('Escape');assert.equal(await menu.getAttribute('open'),null);
   await summary.click();await dropdown.waitFor({state:'visible'});
   await page.locator('#jd').click();assert.equal(await menu.getAttribute('open'),null);
   await page.locator('#load-cv').click();
   await page.waitForFunction(()=>document.getElementById('cv-name').textContent==='Master.pdf');
   assert.equal(await page.locator('.tailor-steps [aria-current=step]').getAttribute('data-step'),'2');
   await page.locator('#jd').fill(description);
   assert.equal(await page.locator('#role-state').textContent(),'Description ready');
   assert.equal(await page.locator('.tailor-steps [aria-current=step]').getAttribute('data-step'),'3');
   assert.equal(await page.locator('#tailor-run,#draft-panel,#ai-run,#source').count(),0);
   const beforeUploads=uploads;
   await page.locator('#native-builder').click();
   await page.waitForFunction(()=>document.getElementById('status').textContent.includes('Confirm AI processing'));
   assert.equal(uploads,beforeUploads);
   await page.locator('#native-consent').check();
   healthReady=false;
   await page.locator('#native-builder').click();
   await page.waitForFunction(()=>document.getElementById('status').textContent.includes('temporarily unavailable'));
   assert.equal(uploads,beforeUploads);
   assert.equal(await page.locator('#cv-name').textContent(),'Master.pdf');
   // A mocked native endpoint verifies transport and handoff only; real parsing,
   // generation, review and PDF export are separate native runtime release gates.
   healthReady=true;
   await page.locator('#native-builder').click();
   await page.waitForURL('**/duck/matcher/tailor');
   handoff=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('secretj_duck_handoff')));
   assert.deepEqual(handoff,{resumeId:'native-resume-1',description,owner:'duck-test',autoGenerate:true});
   assert.equal(uploads,beforeUploads+1);
   assert.match(receivedBody,/filename="Master.pdf"/);
   assert.ok(receivedBody.includes(fixture.toString()));
   await page.goto(base+'/duck.html#tailor');
   await page.locator('#member').waitFor({state:'visible'});
   await page.locator('#load-cv').click();
   await page.waitForFunction(()=>document.getElementById('cv-name').textContent==='Master.pdf');
   await page.locator('#jd').fill(description);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'tailor overflow '+width);
   await page.locator('aside a[href="#applications"]').click();await page.locator('#applications').waitFor({state:'visible'});
   assert.match(await page.locator('#application-list').innerText(),/React developer/);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'tracker overflow '+width);
   await page.locator('#theme').click();
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'dark theme overflow '+width);
   assert.ok(await neutral(),'alternate neutral theme '+width);
   assert.ok(await footer.isVisible(),'tracker footer '+width);
   await footer.locator('a[href="#home"]').click();
   await page.locator('#home').waitFor({state:'visible'});
   assert.ok(await footer.isVisible(),'overview footer '+width);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overview overflow '+width);
   for(const theme of ['light','dark']){
    if(await page.evaluate(()=>document.documentElement.dataset.theme)!==theme)await page.locator('#theme').click();
    const overview=await page.evaluate(()=>{
     const r=e=>e.getBoundingClientRect(),cards=[...document.querySelectorAll('#home .overview-feature')],hero=document.querySelector('.hero'),art=hero.querySelector('.duck-overview-hero-art'),workspace=document.querySelector('#workspace'),contentWidth=workspace.clientWidth-parseFloat(getComputedStyle(workspace).paddingLeft)-parseFloat(getComputedStyle(workspace).paddingRight);
     const inside=(a,b)=>a.left>=b.left-1&&a.right<=b.right+1&&a.top>=b.top-1&&a.bottom<=b.bottom+1;
     return {contentWidth,heroArt:getComputedStyle(art).display!=='none',stacked:Math.abs(r(cards[0]).left-r(cards[1]).left)<2,layouts:cards.map(c=>{const a=c.querySelector('.feature-art'),copy=c.querySelector('.feature-copy'),ar=r(a),cr=r(copy),br=r(c);return {side:ar.left>=cr.right-1,above:ar.bottom<=cr.top+1,contained:inside(ar,br)&&inside(cr,br)&&inside(r(copy.querySelector('a')),cr),svg:!!a.querySelector('svg')&&r(a.querySelector('svg')).width>0}}),overflow:document.documentElement.scrollWidth>innerWidth+1};
    });
    const wide=overview.contentWidth>=650;
    assert.equal(overview.heroArt,theme==='dark'&&wide,'hero illustration '+theme+' '+width);
    assert.equal(overview.stacked,!wide,'overview card grid '+theme+' '+width);
    assert.ok(!overview.overflow&&overview.layouts.every(l=>l.contained&&l.svg&&(theme==='dark'&&wide?l.side:l.above)),'overview reference geometry '+theme+' '+width);
    assert.ok(await footer.isVisible(),'overview footer '+theme+' '+width);
    assert.equal(await footer.evaluate(e=>getComputedStyle(e).backgroundColor),theme==='dark'?'rgb(11, 11, 11)':'rgb(255, 255, 255)');
    await page.locator('#home .overview-feature a[href="#tailor"]').click();
    await page.locator('#tailor').waitFor({state:'visible'});
    assert.equal(await page.locator('.duck-overview-hero-art').isVisible(),false);
    assert.ok(await mark.evaluate(e=>e.complete&&e.naturalWidth>0&&e.getBoundingClientRect().width>0),'Duck mark '+theme+' '+width);
    assert.equal(await page.locator('.tailor-steps').isVisible(),theme==='dark');
    await page.evaluate(()=>window.scrollTo(0,0));
    await summary.hover();assert.equal(await dropdown.isVisible(),false);
    await summary.click();await dropdown.waitFor({state:'visible'});
    const popup=await dropdown.evaluate(e=>{
     const s=getComputedStyle(e),r=e.getBoundingClientRect(),a=e.querySelector('a'),as=getComputedStyle(a),trigger=e.previousElementSibling.getBoundingClientRect();
     return {bg:s.backgroundColor,border:s.borderTopColor,radius:s.borderRadius,shadow:s.boxShadow,width:r.width,left:r.left,right:r.right,bottom:r.bottom,gap:r.top-trigger.bottom,color:as.color,font:as.fontSize,weight:as.fontWeight,signout:getComputedStyle(e.querySelector('#duck-signout')).color,row:a.getBoundingClientRect().height};
    });
    assert.equal(popup.bg,theme==='dark'?'rgb(11, 11, 11)':'rgb(255, 255, 255)');
    assert.equal(popup.border,theme==='dark'?'rgb(52, 52, 52)':'rgb(220, 220, 220)');
    assert.equal(popup.color,theme==='dark'?'rgb(245, 245, 245)':'rgb(17, 17, 17)');
    assert.equal(popup.radius,'13px');assert.match(popup.shadow,/rgba\(0, 0, 0, 0\.13[0-9]*\).*0px 18px 50px 0px/);assert.equal(popup.font,'13px');assert.equal(popup.weight,'700');assert.equal(popup.signout,'rgb(180, 65, 65)');
    assert.ok(popup.left>=0&&popup.right<=width+1&&popup.bottom<=900&&Math.abs(popup.width-225)<=1&&Math.abs(popup.gap-8)<=1&&popup.row>=43,'profile geometry '+theme+' '+width);
    await dropdown.locator('a').first().hover();
    assert.equal(await dropdown.locator('a').first().evaluate(e=>getComputedStyle(e).backgroundColor),theme==='dark'?'rgb(18, 18, 18)':'rgb(245, 244, 242)');
    await page.keyboard.press('Escape');assert.equal(await dropdown.isVisible(),false);
    const tailor=await page.evaluate(()=>{
     const r=e=>e.getBoundingClientRect(),cards=[...document.querySelectorAll('#tailor .tailor-inputs>.panel')],steps=document.querySelector('.tailor-steps'),native=document.querySelector('.native-panel');
     const contained=cards.every(c=>[...c.querySelectorAll('svg,textarea,select,button,.tailor-state')].every(e=>r(e).left>=r(c).left-1&&r(e).right<=r(c).right+1&&r(e).top>=r(c).top-1&&r(e).bottom<=r(c).bottom+1));
     return {contained,overflow:document.documentElement.scrollWidth>innerWidth+1,stepCount:steps.children.length,nativeBelow:r(native).top>=Math.max(...cards.map(c=>r(c).bottom))-1,previewCount:cards.filter(c=>c.querySelector('.tailor-preview svg')).length};
    });
    assert.ok(tailor.contained&&!tailor.overflow&&tailor.nativeBelow&&tailor.previewCount===2&&tailor.stepCount===3,'tailor reference geometry '+theme+' '+width);
    assert.equal(await page.locator('#native-builder').innerText(),'Generate Tailored CV');
    await footer.locator('a[href="#home"]').click();
    await page.locator('#home').waitFor({state:'visible'});
    await page.locator('#home .overview-feature a[href="#applications"]').click();
    await page.locator('#applications').waitFor({state:'visible'});
    await footer.locator('a[href="#home"]').click();
    await page.locator('#home').waitFor({state:'visible'});
   }
   assert.deepEqual(errors,[]);await page.close();console.log('Duck viewport passed: '+width);
  }
  const touch=await browser.newPage({viewport:{width:320,height:360},isMobile:true,hasTouch:true});
  await touch.goto(base+'/duck.html#home');
  await touch.locator('#duck-profile-photo').waitFor({state:'visible'});
  const trigger=touch.locator('#duck-profile-menu summary'),popup=touch.locator('.duck-account-dropdown');
  await trigger.tap();await popup.waitFor({state:'visible'});
  assert.ok(await popup.evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&e.scrollHeight>e.clientHeight;}),'short touch viewport scroll containment');
  await trigger.tap();assert.equal(await popup.isVisible(),false);
  await touch.close();
 }finally{if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
