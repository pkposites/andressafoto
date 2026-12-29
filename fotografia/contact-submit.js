(function(global){'use strict';
 const isPreview = () => !['andressapratezlp.netlify.app','andressapratezfotografia.com.br','www.andressapratezfotografia.com.br'].includes(global.location.hostname);
 const officialProject='pk_01c43f9aa6d34efaba5b807bbaa7ee47';
 const legacyProject='pk_94406836b33f43488b00f37a39bd846c';
 const project=global.location.hostname==='andressapratezlp.netlify.app'?legacyProject:officialProject;
 // No analytics tag is installed here. This queue sets Google Consent Mode
 // defaults synchronously before any future GTM/Google tag, then the tracker
 // updates consent when the visitor makes a choice.

 const gtmId='GTM-W6JCJHDZ';
 let gtmInstalled=false;
 global.dataLayer=global.dataLayer||[];
 const existingGtag=typeof global.gtag==='function'?global.gtag:null;
 global.gtag=function(){
   if(existingGtag)existingGtag.apply(global,arguments);else global.dataLayer.push(arguments);
   // The Cadê o Lead banner invokes this update AFTER recording the choice.
   // Unlike a finite polling interval, it also supports a later opt-in.
   const permissions=arguments[2];
   if(arguments[0]==='consent'&&arguments[1]==='update'){
     if(permissions?.ad_storage==='granted'&&permissions?.ad_user_data==='granted'){startGtm();startRemarketing();}
     else if(remarketingSent&&typeof global.fbq==='function'&&(permissions?.ad_storage==='denied'||permissions?.ad_user_data==='denied'))global.fbq('consent','revoke');
   }
 };
 function googleConsent(value,mode){try{global.gtag('consent',mode,{ad_storage:value,analytics_storage:value,ad_user_data:value,ad_personalization:value,...(mode==='default'?{wait_for_update:500}:{})});}catch(_){}}
 function safePageContext(){
   const page_location=global.location.origin+global.location.pathname;
   let page_referrer='';
   try{if(document.referrer)page_referrer=new URL(document.referrer).origin;}catch(_){}
   return {page_location,page_referrer};
 }
 function startGtm(){
   if(global.location.hostname!=='andressapratezfotografia.com.br'||!advertisingAllowed(resolveHub()))return false;
   if(gtmInstalled)return true;
   try{
     if(document.querySelector('script[src*="googletagmanager.com/gtm.js"][src*="'+gtmId+'"]')){gtmInstalled=true;return true;}
     gtmInstalled=true;
     // Do not send location.search, hash, form data, or a detailed referrer.
     // Keep the browser address intact for the form and conversion linker.
     const clean=safePageContext();
     global.gtag('set',clean);
     global.dataLayer.push({andressa_page_location:clean.page_location,andressa_page_referrer:clean.page_referrer});
     global.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});
     const script=document.createElement('script');
     script.async=true;script.referrerPolicy='origin';
     script.src='https://www.googletagmanager.com/gtm.js?id='+gtmId;
     document.head.appendChild(script);
     return true;
   }catch(_){gtmInstalled=false;return false;}
 }
 googleConsent('denied','default');
 const wa='5511964460083';
 const pixel='2163257197549501';
 const services={gestante:'Ensaio de gestante',parto:'Fotografia de parto',newborn:'Ensaio newborn',familia:'Ensaio em família',natal:'Ensaio em família'};
 const attr=['gclid','gbraid','wbraid','dclid','fbclid','msclkid','utm_source','utm_medium','utm_campaign','utm_id','utm_term','utm_content'];
 const serviceLabel=key=>services[key]||'Fotografia';
 function phone(value){const d=String(value||'').replace(/\D/g,'');if(/^[1-9]\d{9,10}$/.test(d))return '55'+d;if(/^55[1-9]\d{9,10}$/.test(d))return d;return '';}
 function origin(value){return /^\/fotografia\/(?:gestante\/|newborn\/|familia\/|parto\/|natal\/|blog\/(?:[a-z0-9-]+\/)?)?$/.test(value||'')?value:'site';}
 function campaignOrigin(){const q=new URLSearchParams(global.location.search);return q.has('gclid')||q.has('gbraid')||q.has('wbraid')||/^google$/i.test(q.get('utm_source')||'')?'Google':q.has('fbclid')||/^(facebook|instagram|meta)$/i.test(q.get('utm_source')||'')?'Meta':q.has('utm_source')?'Campanha digital':'Site';}
 function compose({name,telephone,service,detail,source}){const base='Oi, Andressa! Meu nome é '+name+'. Meu WhatsApp é +'+telephone+'. Vim pelo site ('+source+'). Tenho interesse em '+service+'.';return base+(detail?' '+detail:'')+' Você pode me passar as opções e datas?';}
 function direct(message){const u=new URL('https://wa.me/'+wa);u.searchParams.set('text',message);return u.href;}
 function id(){try{if(typeof global.crypto?.randomUUID==='function')return global.crypto.randomUUID();}catch(_){}return 'lead_'+Date.now()+'_'+Math.random().toString(36).slice(2,12);}
 function resolveHub(){return global.LeadHub;}
 function advertisingAllowed(hub){try{return hub?.consentStatus?.()==='granted';}catch(_){return false;}}
 let pixelReady=false,remarketingSent=false;
 // Generic commercial pages only. Never segment visitors by pregnancy, birth or infant-related interests.
 // Leave the old landing and its existing capture flow untouched.
 const remarketingPaths=new Set(['/fotografia/','/fotografia/estudio-zona-sul/','/fotografia/familia/','/fotografia/blog/']);
 const opaqueParams=new Set(['gclid','gbraid','wbraid','dclid','fbclid','msclkid']);
 const safeParams={utm_source:/^(google|facebook|instagram|meta|fb|ig)$/i,utm_medium:/^(cpc|ppc|paid_social|paid_search|organic|referral)$/i};
 function remarketingPage(){
   if(global.location.hostname!=='andressapratezfotografia.com.br'||!remarketingPaths.has(global.location.pathname))return false;
   try{
     for(const [key,value] of new URLSearchParams(global.location.search)){
       if(opaqueParams.has(key)&&/^[A-Za-z0-9._-]{1,500}$/.test(value))continue;
       if(safeParams[key] instanceof RegExp&&safeParams[key].test(value))continue;
       return false; // unknown parameters, personal details, or campaign labels are not sent to Meta.
     }
     if(global.location.hash&&!/^#(?:localizacao|portfolio|contato|sobre|servicos|diario)$/.test(global.location.hash))return false;
     if(document.referrer){
       const ref=new URL(document.referrer);
       if(ref.origin===global.location.origin&&(!remarketingPaths.has(ref.pathname)||ref.search||ref.hash))return false;
       if(ref.origin!==global.location.origin&&(ref.pathname!=='/'||ref.search||ref.hash))return false;
     }
     return true;
   }catch(_){return false;}
 }
 function sendRemarketingPageView(){
   if(remarketingSent||!remarketingPage()||!advertisingAllowed(resolveHub()))return;
   remarketingSent=true;
   const eventId=id();
   global.fbq('trackSingle',pixel,'PageView',{}, {eventID:eventId});
   // Same event_name and event_id in the browser and on the server.
   // No form fields, CRM IDs, service details or URLs with parameters.
   // Give the browser pixel a bounded chance to create its first-party _fbp
   // cookie, especially for first-time Google visitors. A navigation flushes
   // immediately; withdrawal before the request suppresses the server event.
   let transmitted=false,timer;
   function transmit(){
     if(transmitted)return;
     transmitted=true;
     if(timer)clearTimeout(timer);
     global.removeEventListener?.('pagehide',transmit);
     if(!advertisingAllowed(resolveHub())||!remarketingPage())return;
     try{
       const q=new URLSearchParams(global.location.search);
       const fbclid=q.get('fbclid')||'';
       const payload={event_id:eventId,page:global.location.pathname,consent:true};
       if(/^[A-Za-z0-9_-]{4,500}$/.test(fbclid))payload.fbclid=fbclid;
       const promise=global.fetch('/.netlify/functions/andressa-remarketing',{method:'POST',credentials:'same-origin',keepalive:true,
         referrerPolicy:'origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
       if(promise&&typeof promise.catch==='function')promise.catch(()=>{});
     }catch(_){}
   }
   let ticks=0;
   function awaitCookie(){
     if(transmitted)return;
     if(!advertisingAllowed(resolveHub())){transmit();return;}
     if(/^fb\.\d\.\d{10,16}\.\d{1,30}$/.test(cookie('_fbp'))||++ticks>=5){transmit();return;}
     timer=setTimeout(awaitCookie,200);
   }
   global.addEventListener?.('pagehide',transmit,{once:true});
   awaitCookie();
 }
 function startRemarketing(){
   if(!remarketingPage()||!advertisingAllowed(resolveHub()))return false;
   if(remarketingSent){if(typeof global.fbq==='function')global.fbq('consent','grant');return true;}
   return startMeta();
 }
 function startMeta(){if(isPreview()||!advertisingAllowed(resolveHub()))return false;if(pixelReady)return true;if(!global.fbq){const q=function(){if(q.callMethod)q.callMethod.apply(q,arguments);else q.queue.push(arguments)};q.push=q;q.loaded=true;q.version='2.0';q.queue=[];global.fbq=global._fbq=q;const s=document.createElement('script');s.async=true;s.src='https://connect.facebook.net/en_US/fbevents.js';s.referrerPolicy='strict-origin';document.head.appendChild(s);}global.fbq('set','autoConfig',false,pixel);global.fbq('init',pixel);pixelReady=true;if(remarketingPage()){global.fbq('consent','grant');sendRemarketingPageView();}else global.fbq('trackSingle',pixel,'PageView');return true;}
 function event(name,eventId){try{if(!startMeta())return;global.fbq('trackSingle',pixel,name,{}, {eventID:eventId});}catch(_){}}

 function signal(eventName,eventId){
   try{
     const entry={event:eventName,event_id:eventId};
     if(eventName==='andressa_lead_confirmed'&&startGtm()){
       // dataLayer buffers even while gtm.js is loading. Give the container
       // a bounded chance to dispatch before the WhatsApp navigation without
       // ever making the contact dependent on Google or on a configured tag.
       return new Promise(resolve=>{
         let timer;const finish=()=>{clearTimeout(timer);resolve();};
         timer=setTimeout(finish,800);
         global.dataLayer.push({...entry,eventCallback:finish,eventTimeout:800});
       });
     }
     global.dataLayer.push(entry);
   }catch(_){}
 }

 let trackerInstalled=false;
 function syncPrivacyLinks(){
   try{
     document.querySelectorAll('a[href^="https://cadeolead.com.br/privacidade/"]').forEach(a=>{
       const url='https://cadeolead.com.br/privacidade/';
       if(a.getAttribute('href')===url+officialProject||a.getAttribute('href')===url+legacyProject)a.href=url+project;
     });
   }catch(_){}
 }
 function installTracker(options={}){
   if(isPreview()||trackerInstalled)return;
   trackerInstalled=true;
   if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',syncPrivacyLinks,{once:true});
   else syncPrivacyLinks();
   // Do not re-install another copy if the shell already has the tracker.
   if(global.LeadHub?.__loaded||document.querySelector('script[src="https://cadeolead.com.br/tracker.js"][data-key]'))return;
   const s=document.createElement('script');s.src='https://cadeolead.com.br/tracker.js';
   s.dataset.key=project;s.dataset.consent='banner';
   // Preserve the legacy domain's existing CRM measurement preference; the
   // newly authorized institutional host requires explicit ad consent.
   if(project===officialProject)s.dataset.minimal='false';
   s.dataset.privacyUrl='https://cadeolead.com.br/privacidade/'+project;s.async=true;
   s.onload=()=>{
     if(advertisingAllowed(resolveHub()))googleConsent('granted','update');
     // Preserve existing Meta PageView behavior on the two contact routes;
     // portfolio and articles gain CRM visit measurement only.
     if(options.meta===false){startRemarketing();return;}
     startMeta();let n=0;const timer=setInterval(()=>{if(startMeta()||++n>=60)clearInterval(timer);},1000);
   };
   document.head.appendChild(s);
 }

 const collectEndpoint='https://cadeolead.com.br/api/collect';

 let codeSetting;
 function readCodeSetting(fetcher){
   if(codeSetting)return codeSetting;
   // The configured preference is read from the official public endpoint.
   // No contact or attribution enters this request; failure defaults to no code.
   codeSetting=(async()=>{
     try{
       const response=await fetcher(collectEndpoint+'?key='+encodeURIComponent(project),
         {method:'GET',mode:'cors',credentials:'omit',cache:'no-store'});
       if(response?.ok){const config=await response.json();return config?.whatsapp_code===true;}
     }catch(_){}
     return false;
   })();
   return codeSetting;
 }
 async function codePermitted(promise){let timer;try{
   return await Promise.race([promise,new Promise(resolve=>{timer=setTimeout(()=>resolve(false),250);})]);
 }finally{clearTimeout(timer);}}
 const codePattern=/^[2-9A-HJ-NP-Z]{4,8}$/i;
 const visitorPattern=/^[a-z0-9_-]{6,64}$/i;
 const sentLeads=new Set();
 function cookie(name){try{const found=document.cookie.match(new RegExp('(?:^|; )'+name+'=([^;]*)'));return found?decodeURIComponent(found[1]):'';}catch(_){return '';}}
 function campaignData(){
   const q=new URLSearchParams(global.location.search),out={};
   attr.forEach(k=>{const v=q.get(k);if(v)out[k]=v.slice(0,500);});
   const fbp=cookie('_fbp'),fbc=cookie('_fbc');
   if(fbp&&/^fb\.\d\.\d+\.\d+$/.test(fbp))out.fbp=fbp;
   if(fbc&&/^fb\.1\.\d{10,16}\.[A-Za-z0-9_-]{4,500}$/.test(fbc))out.fbc=fbc;
   else if(out.fbclid&&/^[A-Za-z0-9_-]{4,500}$/.test(out.fbclid))out.fbc='fb.1.'+Date.now()+'.'+out.fbclid;
   return out;
 }
 // Deployed Cadê o Lead /api/collect supports form_submit and returns a CRM
 // code only after lh_collect stored/updated a lead. A beacon or an HTTP
 // status alone cannot confirm that the contact exists.
 async function collectContact(input,hub,fetcher,timeout){
   const consent=advertisingAllowed(hub);
   const visitor=consent&&visitorPattern.test(hub?.visitorId||'')?hub.visitorId:id();
   const landing=global.location.origin+global.location.pathname;
   const body={key:project,type:'form_submit',visitor_id:visitor,url:landing,
     title:String(document.title||'Andressa Pratez Fotografia').slice(0,300),
     name:input.name.slice(0,120),phone:input.telephone,
     consent,data:{via:'formulario',service:String(input.service||'Fotografia').slice(0,120)}};
   if(consent){
     const tracking=campaignData();
     body.attribution={...tracking,landing_url:landing};
     body.url_params=Object.fromEntries(attr.filter(k=>tracking[k]).map(k=>[k,tracking[k]]));
   }else body.ad_ids=false; // CRM authorization is independent of ad consent.
   let timer;
   try{
     const operation=(async()=>{
       const response=await fetcher(collectEndpoint,{method:'POST',mode:'cors',credentials:'omit',
         keepalive:true,headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(body)});
       if(!response?.ok)return null;
       const result=await response.json();
       if(result?.ok!==true||typeof result.code!=='string'||!codePattern.test(result.code))return null;
       return {code:result.code.toUpperCase(),visitor,consent};
     })();
     return await Promise.race([operation,new Promise(resolve=>{timer=setTimeout(()=>resolve(null),timeout);})]);
   }finally{clearTimeout(timer);}
 }
 // CRM deduplicates by phone/visitor; only one Lead event per confirmed code
 // and visitor in this tab/session. Meta receives a stable event ID.
 function firstLead(key){
   if(sentLeads.has(key))return false;
   try{
     const storageKey='andressa_sent_'+key;
     if(global.sessionStorage?.getItem(storageKey)==='1')return false;
     global.sessionStorage?.setItem(storageKey,'1');
   }catch(_){}
   sentLeads.add(key);return true;
 }
 async function registerContact(input,deps={}){
   const message=compose(input),eventId=id();let destination=direct(message);
   const preview=deps.preview??isPreview(),hub=deps.hub??resolveHub();
   let confirmed=false,advertising=false,leadDispatched=false;
   try{
     if(!preview&&input.register===true){
       const fetcher=deps.fetcher??global.fetch?.bind(global);
       if(typeof fetcher==='function'){
         const setting=readCodeSetting(fetcher);
         const receipt=await collectContact(input,hub,fetcher,deps.timeout??4500);
         confirmed=Boolean(receipt);
         if(confirmed&&await codePermitted(setting))destination=direct(message+' (cód. '+receipt.code+')');
         advertising=confirmed&&receipt.consent&&advertisingAllowed(hub);
         if(advertising){
           // The legacy tracker observes browser Lead pixels and scans the
           // phone field. Clear those submitted inputs only AFTER receipt,
           // before signaling, to prevent a second CRM capture. Navigation
           // uses the already composed WhatsApp message, never these inputs.
           const key='andressa.'+receipt.visitor+'.'+receipt.code;
           if(typeof input.beforeLead==='function'){
             input.beforeLead();
             if(firstLead(key)){
               (deps.meta??event)('Lead',key);await (deps.signal??signal)('andressa_lead_confirmed',key);
               leadDispatched=true;
             }
           }
         }
       }
     }
   }catch(_){/* A lost or refused CRM response must never block WhatsApp. */}
   if(!preview&&advertisingAllowed(hub)){try{(deps.signal??signal)('andressa_whatsapp_intent',eventId);}catch(_){}}
   return {destination,confirmed,advertising,leadDispatched,preview};
 }
 function openResult(result,status){if(result.preview){status.textContent='Prévia: nenhum contato ou evento foi enviado. ';const a=document.createElement('a');a.href=result.destination;a.rel='noopener';a.textContent='Abrir WhatsApp com a mensagem';status.appendChild(a);}else global.location.assign(result.destination);}
 global.AndressaContact={installTracker,phone,origin,campaignOrigin,serviceLabel,registerContact,openResult,isPreview,attr};
})(window);
