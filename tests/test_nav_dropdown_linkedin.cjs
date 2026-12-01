'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const landing=fs.readFileSync('dist/assets/secretj-landing.js','utf8');
const css=fs.readFileSync('dist/assets/secretj-landing.css','utf8');
const account=fs.readFileSync('dist/account.html','utf8');
const home=fs.readFileSync('dist/index.html','utf8');
test('products menu retains Job Hunter and links to Botfolio beta',()=>{
 assert.match(landing,/class="sj-land-products-menu"/);
 assert.match(landing,/class="sj-land-products-trigger" aria-haspopup="true"/);
 assert.doesNotMatch(landing,/sj-land-nav-chevron/);
 assert.match(landing,/data-navigate="hunter"><span><svg\b[^>]*data-product-logo="jobhunter"[^>]*>[\s\S]*?<\/svg>Job Hunter/);
 assert.match(landing,/href="\/botfolio.html"><span><svg\b[^>]*data-product-logo="botfolio"[^>]*>[\s\S]*?<\/svg>Botfolio/);
});
test('landing avatar menu provides account sections and sign-out',()=>{
 assert.match(landing,/class="sj-land-profile-menu"/);
 assert.match(landing,/data-land-signout/);
 assert.match(home,/sj-header-logout/);
 assert.match(home,/closest\('\[data-land-signout\]'\)/);
});
test('account profile menu contains its original logout control',()=>{
 assert.match(account,/class="profile-dropdown-divider"/);
 assert.match(account,/id="logout" type="button" class="account-profile-signout"/);
 assert.match(account,/sj-linkedin-connect\{background:#0a66c2!important/);
});
test('brand LinkedIn CTA uses official blue and accessible white text',()=>{
 assert.match(landing,/sj-land-linkedin-cta/);
 assert.match(css,/sj-land-linkedin-cta:hover/);
 assert.match(css,/background:#0a66c2!important;color:#fff!important/);
});

test('product navigation is CSS-hover powered without requiring desktop clicks',()=>{
 assert.match(css,/\.sj-land-products-menu:hover>\.sj-land-products-dropdown/);
 assert.match(css,/\.sj-land-products-menu>\.sj-land-products-dropdown\{display:none/);
 assert.doesNotMatch(landing,/<summary>Our Products/);
 assert.match(home,/productsTrigger && matchMedia/);
});

test('Duck is absent from account dropdowns while product navigation remains',()=>{
 const menus=[[landing,'class="sj-land-dropdown sj-land-profile-dropdown"'],[home,'class="sj-account-menu"'],[account,'class="profile-dropdown"'],[fs.readFileSync('dist/duck.html','utf8'),'class="duck-account-dropdown"'],[fs.readFileSync('dist/botfolio.html','utf8'),'class="bf-account-dropdown"']];
 for(const [source,marker] of menus){const start=source.indexOf(marker);assert.ok(start>=0,marker);const end=source.indexOf('</details>',start);assert.ok(end>start,marker);const menu=source.slice(start,end);assert.doesNotMatch(menu,/href="\/duck\.html(?:[#?][^"]*)?"/,marker);assert.match(menu,/view=saved/);assert.match(menu,/view=preferences/);}
 assert.match(landing,/href="\/duck\.html#home"/);
 assert.match(home,/class="duck-nav-link" href="\/duck\.html"/);
});

test('new product icons are limited to Home cards, Products menu and existing footer links',()=>{
 const pages=[[landing,6],[fs.readFileSync('dist/duck.html','utf8'),2],[fs.readFileSync('dist/botfolio.html','utf8'),2],[home,0],[account,0]];
 for(const [source,count] of pages)assert.equal((source.match(/data-product-logo="/g)||[]).length,count);
 for(const name of ['jobhunter','botfolio'])assert.equal((landing.match(new RegExp('data-product-logo="'+name+'"','g'))||[]).length,3);
 const menu=landing.slice(landing.indexOf('class="sj-land-profile-menu"'),landing.indexOf('</details>',landing.indexOf('class="sj-land-profile-menu"')));assert.doesNotMatch(menu,/data-product-logo=/);
});
