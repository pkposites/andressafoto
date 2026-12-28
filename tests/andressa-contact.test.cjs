const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../fotografia/contact-submit.js'),'utf8');

async function runCases(create, assert) {
 const sample={name:'Teste local',telephone:'5511999999999',service:'Ensaio de família',source:'Google',register:true};
 const good=()=>({ok:true,json:async()=>({ok:true,code:'AB23'})});
 const calls=[];
 const check=(label,value)=>assert(Boolean(value),label);
 function harness(options={}){
   let ads=options.ads??true,clears=0;
   const req=[],events=[],session=new Map(),navigation=[],scripts=[];
   const env={
      location:{hostname:options.host||'andressapratezfotografia.com.br',origin:'https://'+(options.host||'andressapratezfotografia.com.br'),pathname:'/fotografia/contato/',search:'?gclid=test-click&utm_source=google&secret=not-allowed',assign:u=>navigation.push(u)},
      LeadHub:{visitorId:'visitor_123',consentStatus:()=>ads?'granted':'denied'},
      sessionStorage:{getItem:k=>session.get(k),setItem:(k,v)=>session.set(k,v)},
      crypto:{randomUUID:()=> 'fake-uuid-1234567890'}
   };
   const doc={title:'Contato',cookie:'_fbp=fb.1.1234567890123.1234',readyState:'complete',querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>({dataset:{}}),head:{appendChild:s=>scripts.push(s)}};
   const c=create(env,doc);
   const input={...sample,beforeLead:()=>{clears++;events.push(['clear']);}};
   const fetcher=async(url,opt)=>{if(opt.method==='GET'){req.push({url,options:opt});return {ok:true,json:async()=>({whatsapp_code:options.code!==false})};}req.push({url,options:opt,body:JSON.parse(opt.body)});return good();};
   const deps={fetcher,meta:(...args)=>events.push(['meta',...args]),signal:(...args)=>events.push(['signal',...args])};
   return {c,input,deps,req,events,clears:()=>clears,env,doc,session,navigation,scripts,deny:()=>ads=false};
 }
 const a=harness(); const r=await a.c.registerContact(a.input,a.deps);
 check('confirm receipt',r.confirmed&&r.advertising&&r.leadDispatched);
 check('single CRM request',a.req.filter(x=>x.options.method==='POST').length===1&&a.req[1].url==='https://cadeolead.com.br/api/collect');
 check('request attributes',a.req[1].body.type==='form_submit'&&a.req[1].body.consent===true&&a.req[1].body.attribution.gclid==='test-click'&&!JSON.stringify(a.req[1].body).includes('not-allowed'));
 check('no accidental personal source or detail',a.req[1].body.data.service==='Ensaio de família'&&!a.req[1].body.data.detail);
 check('WhatsApp text',decodeURIComponent(r.destination).includes('Teste+local')&&r.destination.startsWith('https://wa.me/5511964460083?'));
 check('official key only on official domain',a.req[1].body.key==='pk_01c43f9aa6d34efaba5b807bbaa7ee47');
 check('code appended only with valid receipt and permission',new URL(r.destination).searchParams.get('text').includes('(cód. AB23)'));
 check('clear occurs before Lead',a.events[0][0]==='clear'&&a.events[1][0]==='meta'&&a.events[1][1]==='Lead');
 check('same confirmed event ID',a.events[1][2]===a.events[2][2]&&a.events[2][1]==='andressa_lead_confirmed');
 const again=await a.c.registerContact(a.input,a.deps);
 check('repeat code CRM deduplicated and no second Lead',again.confirmed&&!again.leadDispatched&&a.events.filter(x=>x[0]==='meta').length===1);
 const b=harness();const bR=await b.c.registerContact({...b.input,register:false},b.deps);
 check('unchecked means no CRM and no Lead',!bR.confirmed&&b.req.length===0&&b.events.every(x=>x[0]!=='meta')&&bR.destination.startsWith('https://wa.me/'));
 const c=harness({ads:false});const cR=await c.c.registerContact(c.input,c.deps);
 check('CRM can register without ad cookies',cR.confirmed&&!cR.advertising&&c.req[1].body.consent===false&&c.req[1].body.ad_ids===false&&c.events.length===0&&c.session.size===0);
 check('no attribution or tracked visitor without consent',c.req[1].body.visitor_id!=='visitor_123'&&!c.req[1].body.attribution&&!c.req[1].body.url_params&&!c.req[1].body.url.includes('?'));
 const preview=harness({host:'deploy-preview-2--andressapratezlp.netlify.app'});const pr=await preview.c.registerContact(preview.input,preview.deps);
 check('preview never contacts CRM or Meta',pr.preview&&!pr.confirmed&&preview.req.length===0&&preview.events.length===0);
 preview.c.installTracker({meta:false});check('preview no tracker',preview.scripts.length===0);
 const legacy=harness({host:'andressapratezlp.netlify.app'});const lr=await legacy.c.registerContact(legacy.input,legacy.deps);
 check('legacy host preserves old key',lr.confirmed&&legacy.req[1].body.key==='pk_94406836b33f43488b00f37a39bd846c');
 const nocode=harness({code:false});const n=await nocode.c.registerContact(nocode.input,nocode.deps);
 check('code disabled preference respected',n.confirmed&&!new URL(n.destination).searchParams.get('text').includes('(cód.'));
 const tracker=harness({ads:false});tracker.c.installTracker({meta:false});tracker.c.installTracker({meta:false});
 check('one tracker on official routes',tracker.scripts.length===1&&tracker.scripts[0].dataset.key==='pk_01c43f9aa6d34efaba5b807bbaa7ee47');
 check('tracker cookie-less ad events disabled',tracker.scripts[0].dataset.minimal==='false'&&tracker.scripts[0].dataset.consent==='banner');
 check('Google consent default denied before tracking',tracker.env.dataLayer[0][0]==='consent'&&tracker.env.dataLayer[0][1]==='default'&&tracker.env.dataLayer[0][2].ad_storage==='denied'&&tracker.env.dataLayer[0][2].ad_user_data==='denied');
 tracker.scripts[0].onload();check('portfolio no Meta initialization',!tracker.env.fbq);
 const acceptedTracker=harness();acceptedTracker.c.installTracker({meta:false});acceptedTracker.scripts[0].onload();
 check('existing granted consent updates Google but no Meta on portfolio',acceptedTracker.env.dataLayer[1][1]==='update'&&acceptedTracker.env.dataLayer[1][2].ad_storage==='granted'&&!acceptedTracker.env.fbq);
 const failures=[
   ['403',async()=>({ok:false,status:403,json:async()=>({error:'LH403'})})],
   ['429',async()=>({ok:false,status:429})],
   ['500',async()=>({ok:false,status:500})],
   ['missing receipt',async()=>({ok:true,json:async()=>({ok:true,code:null})})],
   ['invalid receipt',async()=>({ok:true,json:async()=>({ok:true,code:'invalid!'})})],
   ['invalid JSON',async()=>({ok:true,json:async()=>{throw Error('not json')}})],
   ['network failure',async()=>{throw Error('network')}],
   ['timeout',async()=>new Promise(()=>{})]
 ];
 for(const [label,fetcher] of failures){
   const h=harness(),result=await h.c.registerContact(h.input,{...h.deps,fetcher,timeout:5});
   check(label+' preserves fallback, no lead',!result.confirmed&&!result.leadDispatched&&result.destination.startsWith('https://wa.me/')&&h.events.every(x=>x[0]!=='meta')&&h.clears()===0);
 }
 const d=harness();const denied=await d.c.registerContact(d.input,{...d.deps,fetcher:async()=>{d.deny();return good();}});
 check('revoking consent before receipt suppresses ad event',denied.confirmed&&!denied.advertising&&d.events.length===0);
 const e=harness();const noCallback=await e.c.registerContact({...e.input,beforeLead:undefined},e.deps);
 check('no Lead if automatic duplicate protection unavailable',noCallback.confirmed&&!noCallback.leadDispatched&&e.events.every(x=>x[0]!=='meta'));
 a.c.openResult(r,{});check('actual entry point opens composed WA only after registration',a.navigation.length===1&&a.navigation[0]===r.destination);
}

test('Andressa CRM form flow, offline (no network)',async()=>{await runCases((window,document)=>{vm.runInNewContext(source,{window,document,URL,URLSearchParams,setTimeout,clearTimeout,Date,Set});return window.AndressaContact;},assert.ok);});
