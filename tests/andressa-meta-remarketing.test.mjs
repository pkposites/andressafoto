import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import handler from '../netlify/functions/andressa-remarketing.mjs';
const source=fs.readFileSync(new URL('../fotografia/contact-submit.js',import.meta.url),'utf8');
let checks=0;
const check=(v,m)=>{assert.ok(v,m);checks++;};
function setup(url, consent='denied', referrer='', fbp='_fbp=fb.1.1798550000000.12345678'){
 const page=new URL(url),scripts=[],requests=[],pixels=[];
 let current=consent;
 let window={location:page,LeadHub:{consentStatus:()=>current},crypto:{randomUUID:()=>'12345678-1234-4123-8123-123456789abc'},dataLayer:[],fetch:(...a)=>{requests.push(a);return Promise.resolve({ok:true});},fbq:(...a)=>pixels.push(a)};
 const document={referrer,cookie:fbp,readyState:'complete',querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({dataset:{}}),head:{appendChild:s=>scripts.push(s)},addEventListener:()=>{}};
 vm.runInNewContext(source,{window,document,URL,URLSearchParams,Date,Math,setTimeout,clearTimeout,setInterval:()=>0,clearInterval:()=>{}});
 window.AndressaContact.installTracker({meta:false});
 const tracker=scripts.find(s=>s.src?.includes('cadeolead.com.br/tracker'));
 const accept=()=>{current='granted';window.gtag('consent','update',{ad_storage:'granted',ad_user_data:'granted'});};
 const deny=()=>{current='denied';window.gtag('consent','update',{ad_storage:'denied',ad_user_data:'denied'});};
 return {window,document,scripts,requests,pixels,tracker,accept,deny};
}
const origin='https://andressapratezfotografia.com.br';
let s=setup(origin+'/fotografia/?gclid=AbCd12');
s.tracker.onload();check(s.requests.length===0,'denied no CAPI');check(s.pixels.length===0,'denied no pixel');
s.accept();check(s.requests.length===1,'late accept one CAPI');check(s.pixels.filter(p=>p[2]==='PageView').length===1,'one browser event');
let body=JSON.parse(s.requests[0][1].body);let event=s.pixels.find(p=>p[2]==='PageView');check(body.event_id===event[4].eventID,'same event ID');
check(body.page==='/fotografia/'&&!('gclid' in body),'clean CAPI path');
check(s.scripts.filter(t=>t.src?.includes('googletagmanager.com/gtm.js')).length===1,'GTM present once');
s.accept();check(s.requests.length===1,'no duplicate on repeated consent');
s.deny();check(s.pixels.some(p=>p[0]==='consent'&&p[1]==='revoke'),'revoke');
s.accept();check(s.requests.length===1,'no duplicate regrant');
for(const p of ['/fotografia/gestante/','/fotografia/parto/','/fotografia/newborn/','/fotografia/contato/','/fotografia/?email=example%40example.com','/fotografia/?utm_campaign=GESTANTE','/fotografia/#private']){
 const t=setup(origin+p,'granted');t.tracker.onload();check(t.requests.length===0,'excluded '+p);check(t.pixels.length===0,'pixel excluded '+p);
}
const delayed=setup(origin+'/fotografia/','granted','','');delayed.tracker.onload();check(delayed.requests.length===0,'wait for first cookie');delayed.document.cookie='_fbp=fb.1.1798550000000.12345678';await new Promise(r=>setTimeout(r,260));check(delayed.requests.length===1,'send after first pixel cookie');
const noConsent=setup(origin+'/fotografia/','granted','','');noConsent.tracker.onload();noConsent.deny();await new Promise(r=>setTimeout(r,260));check(noConsent.requests.length===0,'no server send after withdrawal before first cookie');
const ref=setup(origin+'/fotografia/','granted',origin+'/fotografia/gestante/');ref.tracker.onload();check(ref.requests.length===0,'sensitive referrer not tracked');
const legacy=setup('https://andressapratezlp.netlify.app/fotografia/','granted');legacy.tracker.onload();check(legacy.requests.length===0,'legacy unaffected');
const preview=setup('https://deploy-preview-4--andressapratezlp.netlify.app/fotografia/','granted');check(!preview.tracker&&preview.requests.length===0,'preview inert');
let upstream=[];
globalThis.Netlify={env:{get:()=> 'mock-test-only'}};
globalThis.fetch=async (url,options)=>{upstream.push({url,body:JSON.parse(options.body),auth:options.headers.Authorization});return Response.json({events_received:1});};
const ctx={deploy:{context:'production'},ip:'203.0.113.5'};
const make=(data,over={})=>new Request(origin+'/.netlify/functions/andressa-remarketing',{method:'POST',headers:{origin,'content-type':'application/json','user-agent':'Mock Browser','sec-fetch-site':'same-origin',...over},body:JSON.stringify(data)});
let req=make({event_id:'12345678-1234-4123-8123-123456789abc',page:'/fotografia/',consent:true});
let res=await handler(req,ctx);check(res.status===200,'valid upstream success');
check(upstream[0].body.data[0].event_name==='PageView','PageView only');
check(upstream[0].body.data[0].event_source_url===origin+'/fotografia/','exact allowed real path');
check(upstream[0].body.data[0].event_id===body.event_id,'server/browser ID');
check(upstream[0].auth==='Bearer mock-test-only','secret in server authorization only');
let id='12345678-1234-4123-8123-123456789abc';
for(const d of [{event_id:id,page:'/fotografia/',consent:false},{event_id:id,page:'/fotografia/gestante/',consent:true},{event_id:id,page:'/fotografia/',consent:true,event_name:'Lead'},{event_id:id,page:'/fotografia/',consent:true,email:'test@example.com'},{event_id:'bad',page:'/fotografia/',consent:true}]){
 res=await handler(make(d),ctx);check(res.status===400,'reject invalid payload');
}
res=await handler(make({event_id:id,page:'/fotografia/',consent:true},{origin:'https://external.example'}),ctx);check(res.status===403,'reject external');
res=await handler(make({event_id:id,page:'/fotografia/',consent:true}),{deploy:{context:'deploy-preview'}});check(res.status===403,'reject preview');
globalThis.Netlify.env.get=()=>undefined;
res=await handler(make({event_id:id,page:'/fotografia/',consent:true}),ctx);check(res.status===503,'missing token no request');
check(upstream.length===1,'only one real mock upstream');
console.log(checks+' checks passed; all Meta requests mocked');
