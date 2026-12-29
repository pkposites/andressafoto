const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../fotografia/contact-submit.js'),'utf8');
const SITE='https://andressapratezfotografia.com.br';
function harness(url=SITE+'/fotografia/',opt={}){
 let u=new URL(url),reloads=0;
 const scripts=[],requests=[],navigations=[],buttons=[],events=[],storage=new Map(Object.entries(opt.sessionStorage||{})),local=new Map(Object.entries(opt.localStorage||{})),cookies=new Map(Object.entries(opt.cookies||{}));
 const listeners={};
 function elem(tag){
  const node={tagName:tag,dataset:{},attrs:{},children:[],listeners:{},hidden:false,textContent:'',setAttribute(k,v){this.attrs[k]=v},appendChild(n){this.children.push(n);if(n.tagName==='script')scripts.push(n);return n},append(...ns){ns.forEach(n=>this.appendChild(n))},addEventListener(k,f){this.listeners[k]=f},focus(){},click(){this.listeners.click?.()}};
  if(tag==='button')buttons.push(node);return node;
 }
 const doc={referrer:opt.referrer||'',title:'Contato',readyState:'complete',head:elem('head'),body:elem('body'),footer:elem('footer'),createElement:elem,querySelector(s){return s==='footer,.footer,.rodape,main'?this.footer:null},addEventListener(k,f){listeners[k]=f;}};
 Object.defineProperty(doc,'cookie',{get(){return [...cookies].map(([k,v])=>k+'='+v).join('; ')},set(s){const v=s.split(';')[0],n=v.indexOf('='),key=v.slice(0,n),value=v.slice(n+1);if(/Max-Age=0/.test(s))cookies.delete(key);else cookies.set(key,value)}});
 const location={get href(){return u.href},get search(){return u.search},get hash(){return u.hash},get pathname(){return u.pathname},get origin(){return u.origin},get hostname(){return u.hostname},assign(v){navigations.push(v)},reload(){reloads++}};
 const storageApi=m=>({getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k),key:i=>[...m.keys()][i],get length(){return m.size}});
 const w={location,history:{state:null,replaceState(s,t,v){u=new URL(v)}},crypto:require('node:crypto').webcrypto,sessionStorage:storageApi(storage),localStorage:storageApi(local),fetch:(url,options)=>{requests.push({url,options,body:options.body?JSON.parse(options.body):null});return Promise.resolve({ok:true,json:async()=>options.method==='GET'?{whatsapp_code:true}:{ok:true,code:'AB23'}})},addEventListener(k,f){listeners[k]=f},removeEventListener(k){delete listeners[k]},dispatchEvent(e){events.push(e.type)}};
 vm.runInNewContext(source,{window:w,document:doc,URL,URLSearchParams,Date,Math,Event,setTimeout,clearTimeout,Set});
 w.AndressaContact.installTracker();
 const q=label=>buttons.find(b=>b.textContent===label);
 const choice=v=>q(v==='grant'?'Aceitar publicidade':'Somente necessários').click();
 const f=w.AndressaContact;
 return {w,doc,f,buttons,choice,requests,scripts,cookies,storage,local,navigations,events,reloads:()=>reloads,url:()=>u,fire:k=>listeners[k]?.()};
}
const sample={name:'Teste local (simulado)',telephone:'5511999999999',service:'Ensaio de gestante',detail:'Saúde SIMULADA, não enviar',source:'Google',register:true};
const adScripts=h=>h.scripts.filter(s=>/googletagmanager|connect.facebook/.test(s.src||''));
const post=h=>h.requests.filter(x=>x.options.method==='POST');
test('initial/declined consent, never remote tracker, direct WA independent of registration',async()=>{
 const h=harness(SITE+'/fotografia/contato/?servico=gestante&gclid=opaque123',{localStorage:{lh_consent:'granted',lh_attr:'old',unrelated:'keep'},sessionStorage:{lh_answers:'old',lh_contact:'old',andressa_sent_legacy:'1'}});
 assert.equal(h.f.consentStatus(),'pending');assert.ok(!h.local.has('lh_consent')&&!h.local.has('lh_attr')&&!h.storage.has('lh_answers')&&!h.storage.has('lh_contact')&&!h.storage.has('andressa_sent_legacy'));assert.equal(h.local.get('unrelated'),'keep');assert.equal(adScripts(h).length,0);assert.equal(h.requests.length,0);
 assert.ok(h.buttons.some(b=>b.textContent==='Preferências de cookies'));
 assert.equal(h.f.landingParams().get('servico'),'gestante');
 h.choice('deny');assert.equal(h.f.consentStatus(),'denied');assert.equal(h.cookies.get('andressa_ads_v2'),'denied');
 assert.equal(h.f.safeAttribution().size,0);assert.equal(adScripts(h).length,0);
 const r=await h.f.registerContact({...sample,register:false});
 assert.equal(r.confirmed,false);assert.equal(h.requests.length,0);assert.match(r.destination,/https:\/\/wa.me\/5511964460083/);
});
test('explicit CRM registration without ads consent; no service, details, attribution or Meta',async()=>{
 const h=harness(SITE+'/fotografia/contato/?servico=gestante&gclid=opaque123');h.choice('deny');
 const r=await h.f.registerContact(sample);assert.ok(r.confirmed);assert.equal(r.advertising,false);assert.equal(r.leadDispatched,false);
 const body=post(h)[0].body;assert.equal(body.consent,false);assert.equal(body.ad_ids,false);
 assert.equal(body.name,sample.name);assert.equal(body.phone,sample.telephone);assert.equal(body.data.service,'Fotografia');
 assert.equal(body.url,SITE+'/fotografia/contato/');assert.equal(Object.keys(body.data).length,2);
 assert.ok(!JSON.stringify(body).includes('gestante')&&!JSON.stringify(body).includes('Saúde')&&!JSON.stringify(body).includes('opaque123'));
 assert.equal(adScripts(h).length,0);assert.ok(new URL(r.destination).searchParams.get('text').includes('(cód. AB23)'));
});
test('Google click retained; confirmed contact only with opt-in, sanitized URLs, internal attribution and opaque conversion',async()=>{
 const h=harness(SITE+'/fotografia/contato/?servico=gestante&origem=%2Ffotografia%2Fgestante%2F&gclid=opaque123&utm_campaign=gestante&utm_id=123456&email=hidden@example.org');
 h.choice('grant');assert.equal(h.f.consentStatus(),'granted');assert.equal(h.url().searchParams.get('gclid'),'opaque123');assert.equal(h.url().searchParams.get('utm_id'),'123456');assert.equal(h.url().searchParams.get('servico'),null);assert.equal(h.url().searchParams.get('email'),null);assert.equal(h.url().searchParams.get('utm_campaign'),null);
 assert.equal(h.f.landingParams().get('servico'),'gestante');assert.equal(adScripts(h).length,1);assert.match(adScripts(h)[0].src,/GTM-W6JCJHDZ/);
 const emits=[];let clears=0;
 const r=await h.f.registerContact({...sample,beforeLead:()=>{clears++}},{signal:(...x)=>emits.push(x)});
 const b=post(h)[0].body;assert.equal(b.consent,false);assert.equal(b.ad_ids,false);assert.equal(b.data.canal_origem,'Google');assert.equal(b.data.origem_gclid,'opaque123');assert.equal(b.data.origem_utm_id,'123456');
 assert.ok(!b.attribution&&!b.url_params&&!JSON.stringify(b).includes('gestante')&&!JSON.stringify(b).includes('hidden@example.org')&&!JSON.stringify(b).includes('Saúde'));
 assert.ok(r.confirmed&&r.advertising&&r.leadDispatched);assert.equal(clears,1);assert.equal(emits[0][0],'andressa_lead_confirmed');assert.match(emits[0][1],/^[0-9a-f-]{36}$/);assert.ok(!emits[0][1].includes('AB23'));assert.equal(h.w.fbq,undefined);
 const again=await h.f.registerContact({...sample,beforeLead:()=>clears++},{signal:(...x)=>emits.push(x)});assert.equal(again.leadDispatched,false);
});
test('Google actual dataLayer event waits boundedly and no private fields in payload',async()=>{
 const h=harness(SITE+'/fotografia/contato/?gclid=opaque123&servico=parto');h.choice('grant');
 const p=h.f.registerContact({...sample,beforeLead:()=>{}});
 let item;
 for(let i=0;i<50;i++){item=h.w.dataLayer.find(x=>x.event==='andressa_lead_confirmed');if(item)break;await new Promise(r=>setTimeout(r,5));}
 assert.ok(item);assert.equal(item.eventTimeout,800);assert.ok(!JSON.stringify(item).includes('gestante')&&!JSON.stringify(item).includes('5511999999999')&&!JSON.stringify(item).includes('AB23'));
 item.eventCallback();assert.equal((await p).confirmed,true);
});
test('no lead on CRM error or revoked before CRM receipt; graceful WhatsApp fallback',async()=>{
 const h=harness(SITE+'/fotografia/contato/?gclid=opaque123');h.choice('grant');const events=[];
 const bad=await h.f.registerContact({...sample,beforeLead:()=>{}},{fetcher:async()=>({ok:false,status:403}),signal:(...a)=>events.push(a)});
 assert.ok(!bad.confirmed&&!bad.leadDispatched&&bad.destination.startsWith('https://wa.me/'));assert.ok(!events.some(e=>e[0]==='andressa_lead_confirmed'));
 const revoked=await h.f.registerContact({...sample,beforeLead:()=>{}},{fetcher:async(url,opt)=>{if(opt.method==='GET')return{ok:true,json:async()=>({whatsapp_code:true})};h.choice('deny');return{ok:true,json:async()=>({ok:true,code:'AB23'})}},signal:(...a)=>events.push(a)});
 assert.ok(revoked.confirmed&&!revoked.advertising&&!revoked.leadDispatched);assert.equal(h.reloads(),1);assert.ok(!events.some(e=>e[0]==='andressa_lead_confirmed'));
});
test('generic remarketing accepts safe address; paired browser/CAPI PageView; removal and no new ad on revoke',async()=>{
 const h=harness(SITE+'/fotografia/?gclid=opaque123&utm_campaign=gestante&email=hidden@example.org',{cookies:{_fbp:'fb.1.1798550000000.12345678',_gcl_aw:'test'}});
 h.choice('grant');assert.equal(adScripts(h).length,2);assert.equal(h.url().searchParams.has('email'),false);assert.equal(h.url().searchParams.has('utm_campaign'),false);
 const req=post(h)[0];const evt=h.w.fbq.queue.find(x=>x[2]==='PageView');
 assert.equal(req.body.page,'/fotografia/');assert.equal(req.body.event_id,evt[4].eventID);assert.ok(!JSON.stringify(req.body).includes('gclid')&&!JSON.stringify(req.body).includes('gestante'));
 h.choice('grant');assert.equal(post(h).length,1);
 h.choice('deny');assert.equal(h.reloads(),1);assert.equal(h.cookies.has('_fbp'),false);assert.equal(h.cookies.has('_gcl_aw'),false);assert.equal(h.cookies.get('andressa_ads_v2'),'denied');
 assert.ok(h.w.fbq.queue.some(x=>x[0]==='consent'&&x[1]==='revoke'));
 const fresh=harness(h.url().href,{cookies:Object.fromEntries(h.cookies)});
 assert.equal(fresh.f.consentStatus(),'denied');assert.equal(adScripts(fresh).length,0);assert.equal(fresh.requests.length,0);
});
test('sensitive routes, detailed referrers, legacy quiz and preview are inert; consent does not leak service',async()=>{
 for(const p of ['/','/fotografia/gestante/','/fotografia/parto/','/fotografia/newborn/','/fotografia/blog/ensaio-newborn-como-funciona/','/fotografia/privacidade/']){
  const h=harness(SITE+p,{cookies:{andressa_ads_v2:'granted'}});assert.equal(adScripts(h).length,0,p);assert.equal(h.requests.length,0,p);
 }
 const ref=harness(SITE+'/fotografia/',{cookies:{andressa_ads_v2:'granted'},referrer:SITE+'/fotografia/gestante/?secret=abc'});assert.equal(adScripts(ref).length,0);
 const legacy=harness('https://andressapratezlp.netlify.app/',{cookies:{andressa_ads_v2:'granted'}});const l=await legacy.f.registerContact(sample);assert.ok(l.confirmed);assert.equal(adScripts(legacy).length,0);assert.equal(post(legacy)[0].body.key,'pk_94406836b33f43488b00f37a39bd846c');
 const p=harness('https://deploy-preview-5--andressapratezlp.netlify.app/fotografia/contato/');p.choice('grant');const r=await p.f.registerContact(sample);assert.ok(r.preview&&!r.confirmed);assert.equal(p.requests.length,0);assert.equal(adScripts(p).length,0);
});
test('CAPI waits for cookie only while consent stays granted; withdrawal before send cancels',async()=>{
 const h=harness(SITE+'/fotografia/');h.choice('grant');assert.equal(post(h).length,0);h.choice('deny');await new Promise(r=>setTimeout(r,260));assert.equal(post(h).length,0);assert.equal(h.reloads(),1);
});
test('legacy Meta ad click receives only consented confirmed generic server Lead, no pixel or private data',async()=>{
 const domain='https://andressapratezlp.netlify.app';
 const family={...sample,service:'Ensaio em Família',detail:'Prefiro seleção menor'};
 const h=harness(domain+'/?fbclid=metaClick123&ensaio=familia&utm_campaign=123456');
 h.choice('grant');const r=await h.f.registerContact(family);
 assert.ok(r.confirmed&&r.metaLeadQueued);assert.equal(adScripts(h).length,0);
 const e=post(h).find(x=>x.url.includes('netlify/functions'));assert.equal(e.body.event,'Lead');assert.equal(e.body.page,'/');assert.equal(e.body.fbclid,'metaClick123');
 assert.ok(!JSON.stringify(e.body).includes('gestante')&&!JSON.stringify(e.body).includes('AB23')&&!JSON.stringify(e.body).includes('5511999999999')&&!JSON.stringify(e.body).includes(sample.name));
 assert.equal((await h.f.registerContact(family)).metaLeadQueued,false);
 const denied=harness(domain+'/?fbclid=metaClick123');denied.choice('deny');assert.equal((await denied.f.registerContact(family)).metaLeadQueued,false);
 assert.ok(!post(denied).some(x=>x.url.includes('netlify/functions')));
 const noClick=harness(domain+'/',{cookies:{andressa_ads_v2:'granted'}});assert.equal((await noClick.f.registerContact(family)).metaLeadQueued,false);
 const noCrm=harness(domain+'/?fbclid=metaClick123',{cookies:{andressa_ads_v2:'granted'}});assert.equal((await noCrm.f.registerContact({...family,register:false})).metaLeadQueued,false);
 const fail=harness(domain+'/?fbclid=metaClick123',{cookies:{andressa_ads_v2:'granted'}});const f=await fail.f.registerContact(family,{fetcher:async()=>({ok:false,status:403})});assert.equal(f.metaLeadQueued,false);
 for(const service of ['Ensaio de Gestante','Fotografia de Parto','Ensaio Newborn']){const hs=harness(domain+'/?fbclid=metaClick123',{cookies:{andressa_ads_v2:'granted'}});assert.equal((await hs.f.registerContact({...sample,service})).metaLeadQueued,false,service);assert.ok(!post(hs).some(x=>x.url.includes('netlify/functions')));}
 const sensitiveUrl=harness(domain+'/?fbclid=metaClick123&utm_campaign=gestante',{cookies:{andressa_ads_v2:'granted'}});assert.equal((await sensitiveUrl.f.registerContact(family)).metaLeadQueued,false);
});
