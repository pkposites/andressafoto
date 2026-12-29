(function(global){'use strict';
// Isolated Andressa privacy layer. No auto-capture tracker: explicit form
// submission is the only CRM write, independent of advertising consent.
const officialHost='andressapratezfotografia.com.br';
const hosts=new Set(['andressapratezlp.netlify.app',officialHost,'www.'+officialHost]);
const isPreview=()=>!hosts.has(global.location.hostname);
const project=global.location.hostname==='andressapratezlp.netlify.app'?'pk_94406836b33f43488b00f37a39bd846c':'pk_01c43f9aa6d34efaba5b807bbaa7ee47';
const cookieKey='andressa_ads_v2';
const privacyUrl='/fotografia/privacidade/';
const initialParams=new URLSearchParams(global.location.search);
const wa='5511964460083', pixel='2163257197549501', gtmId='GTM-W6JCJHDZ';
const services={gestante:'Ensaio de gestante',parto:'Fotografia de parto',newborn:'Ensaio newborn',familia:'Ensaio em família',natal:'Ensaio em família'};
const opaqueParams=new Set(['gclid','gbraid','wbraid','dclid','fbclid','msclkid']);
const numeric=/^[0-9]{1,25}$/;
const safeParams={utm_source:/^(google|facebook|instagram|meta|fb|ig)$/i,utm_medium:/^(cpc|ppc|paid_social|paid_search|organic|referral)$/i,utm_id:numeric,utm_campaign:numeric,utm_content:numeric,utm_term:numeric,campaign_id:numeric,adset_id:numeric,ad_id:numeric};
const attr=[...opaqueParams,...Object.keys(safeParams)];
const remarketingPaths=new Set(['/fotografia/','/fotografia/estudio-zona-sul/','/fotografia/familia/','/fotografia/blog/']);
const googlePaths=new Set([...remarketingPaths,'/fotografia/contato/']);
const serviceLabel=key=>services[key]||'Fotografia';
function phone(value){const d=String(value||'').replace(/\D/g,'');if(/^[1-9]\d{9,10}$/.test(d))return '55'+d;if(/^55[1-9]\d{9,10}$/.test(d))return d;return '';}
function origin(value){return /^\/fotografia\/(?:gestante\/|newborn\/|familia\/|parto\/|natal\/|blog\/(?:[a-z0-9-]+\/)?)?$/.test(value||'')?value:'site';}
function campaignOrigin(){const q=initialParams;return q.has('gclid')||q.has('gbraid')||q.has('wbraid')||/^google$/i.test(q.get('utm_source')||'')?'Google':q.has('fbclid')||/^(facebook|instagram|meta)$/i.test(q.get('utm_source')||'')?'Meta':q.has('utm_source')?'Campanha digital':'Site';}
function compose({name,telephone,service,detail,source}){const base='Oi, Andressa! Meu nome é '+name+'. Meu WhatsApp é +'+telephone+'. Vim pelo site ('+source+'). Tenho interesse em '+service+'.';return base+(detail?' '+detail:'')+' Você pode me passar as opções e datas?';}
function direct(message){const u=new URL('https://wa.me/'+wa);u.searchParams.set('text',message);return u.href;}
function id(){try{if(typeof global.crypto?.randomUUID==='function')return global.crypto.randomUUID();}catch(_){}return 'lead_'+Date.now()+'_'+Math.random().toString(36).slice(2,12);}
function cookie(name){try{const item=String(document.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(name+'='));return item?decodeURIComponent(item.slice(name.length+1)):'';}catch(_){return '';}}
let choice=(()=>{const saved=cookie(cookieKey);return ['granted','denied'].includes(saved)?saved:null;})();
function advertisingAllowed(){return choice==='granted';}
function putChoice(value){try{document.cookie=cookieKey+'='+value+'; Path=/; Max-Age=15552000; SameSite=Lax; Secure';}catch(_){}}
function clearLegacyTracking(){
 try{for(const key of ['lh_consent','lh_vid','lh_attr','lh_code','lh_code_enabled'])global.localStorage?.removeItem(key);}catch(_){}
 try{for(const key of ['lh_answers','lh_contact'])global.sessionStorage?.removeItem(key);
   for(let i=(global.sessionStorage?.length||0)-1;i>=0;i--){const key=global.sessionStorage.key(i);if(/^andressa_sent_/.test(key||''))global.sessionStorage.removeItem(key);}
 }catch(_){}
}
function clearConfirmedDedup(){try{for(let i=(global.sessionStorage?.length||0)-1;i>=0;i--){const key=global.sessionStorage.key(i);if(/^andressa_confirmed_/.test(key||''))global.sessionStorage.removeItem(key);}}catch(_){}}
function deleteAdCookies(){
 try{for(const item of String(document.cookie||'').split(';')){
   const key=item.split('=')[0].trim();
   if(!/^(?:_fbp|_fbc|_gcl_[a-z0-9_]+|_ga(?:_[A-Za-z0-9]+)?|_gid|_gat(?:_.*)?|_gac_.*|_dc_gtm_.*)$/i.test(key))continue;
   const parts=global.location.hostname.split('.');
   const domains=['',global.location.hostname,'.'+global.location.hostname];
   if(parts.length>2&&global.location.hostname.endsWith('.'+officialHost))domains.push(officialHost,'.'+officialHost);
   for(const domain of domains)for(const path of ['/','/fotografia/','/fotografia/contato/'])
     document.cookie=key+'=; Max-Age=0; Path='+path+'; SameSite=Lax; Secure'+(domain?'; Domain='+domain:'');
 }}catch(_){}
}
function safeAttribution(){
 const q=new URLSearchParams();
 if(!advertisingAllowed())return q;
 for(const [k,v] of initialParams){
   if(opaqueParams.has(k)&&/^[A-Za-z0-9._-]{1,500}$/.test(v))q.set(k,v);
   else if(safeParams[k] instanceof RegExp&&safeParams[k].test(v))q.set(k,v);
 }
 return q;
}
function landingParams(){return new URLSearchParams(initialParams);}
function referrerOkay(){
 // New pages send no Referrer; reject previously cached/foreign detailed
 // referrers instead of allowing tags to rediscover a sensitive URL.
 try{if(!document.referrer)return true;const r=new URL(document.referrer);
 return r.pathname==='/'&&!r.search&&!r.hash;}catch(_){return false;}
}
function cleanAddress(){
 // Preserve site-intent values only in first-party memory. Never expose
 // service, origin path, free-text UTMs or arbitrary hashes to advertising JS.
 try{
   const u=new URL(global.location.href||global.location.origin+global.location.pathname+global.location.search);
   u.search=advertisingAllowed()?safeAttribution().toString():'';
   if(!/^#(?:localizacao|portfolio|contato|sobre|servicos|diario|experiencia)$/.test(u.hash))u.hash='';
   if(u.href!==global.location.href)global.history.replaceState(global.history.state,'',u.href);
   return global.location.search===u.search&&global.location.hash===u.hash;
 }catch(_){return false;}
}
let gtmInstalled=false,pixelReady=false,remarketingSent=false,trackerInstalled=false;
global.dataLayer=global.dataLayer||[];
global.gtag=function(){global.dataLayer.push(arguments);};
function googleConsent(value,mode){try{global.gtag('consent',mode,{ad_storage:value,analytics_storage:'denied',ad_user_data:value,ad_personalization:'denied',...(mode==='default'?{wait_for_update:500}:{})});}catch(_){}}
googleConsent('denied','default');
function canLoadGoogle(){
 return global.location.hostname===officialHost&&advertisingAllowed()&&googlePaths.has(global.location.pathname)&&referrerOkay()&&cleanAddress();
}
function startGtm(){
 if(!canLoadGoogle())return false;
 if(gtmInstalled)return true;
 try{
   gtmInstalled=true;
   googleConsent('granted','update');
   const clean={page_location:global.location.origin+global.location.pathname,page_referrer:''};
   global.gtag('set',clean);
   global.dataLayer.push({andressa_page_location:clean.page_location,andressa_page_referrer:clean.page_referrer});
   global.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});
   const script=document.createElement('script');script.async=true;script.referrerPolicy='no-referrer';
   script.src='https://www.googletagmanager.com/gtm.js?id='+gtmId;
   document.head.appendChild(script);return true;
 }catch(_){gtmInstalled=false;return false;}
}
function remarketingPage(){
 return global.location.hostname===officialHost&&remarketingPaths.has(global.location.pathname)&&advertisingAllowed()&&referrerOkay()&&cleanAddress();
}
 function sendRemarketingPageView(){
   if(remarketingSent||!remarketingPage()||!advertisingAllowed())return;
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
     if(!advertisingAllowed()||!remarketingPage())return;
     try{
       const q=safeAttribution();
       const fbclid=q.get('fbclid')||'';
       const payload={event_id:eventId,page:global.location.pathname,consent:true};
       if(/^[A-Za-z0-9_-]{4,500}$/.test(fbclid))payload.fbclid=fbclid;
       const promise=global.fetch('/.netlify/functions/andressa-remarketing',{method:'POST',credentials:'same-origin',keepalive:true,
         referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
       if(promise&&typeof promise.catch==='function')promise.catch(()=>{});
     }catch(_){}
   }
   let ticks=0;
   function awaitCookie(){
     if(transmitted)return;
     if(!advertisingAllowed()){transmit();return;}
     if(/^fb\.\d\.\d{10,16}\.\d{1,30}$/.test(cookie('_fbp'))||++ticks>=5){transmit();return;}
     timer=setTimeout(awaitCookie,200);
   }
   global.addEventListener?.('pagehide',transmit,{once:true});
   awaitCookie();
 }
function startRemarketing(){
 if(!remarketingPage()||remarketingSent)return false;
 if(!pixelReady){
   if(!global.fbq){
     const q=function(){if(q.callMethod)q.callMethod.apply(q,arguments);else q.queue.push(arguments)};
     q.push=q;q.loaded=true;q.version='2.0';q.queue=[];global.fbq=global._fbq=q;
     const script=document.createElement('script');script.async=true;script.src='https://connect.facebook.net/en_US/fbevents.js';script.referrerPolicy='no-referrer';document.head.appendChild(script);
   }
   global.fbq('set','autoConfig',false,pixel);global.fbq('init',pixel);pixelReady=true;
 }
 global.fbq('consent','grant');sendRemarketingPageView();return true;
}
function signal(eventName,eventId){
 if(!advertisingAllowed()||!startGtm())return;
 try{
   const entry={event:eventName,event_id:eventId};
   if(eventName==='andressa_lead_confirmed'){
     return new Promise(resolve=>{
       let timer;const finish=()=>{clearTimeout(timer);resolve();};
       timer=setTimeout(finish,800);
       global.dataLayer.push({...entry,eventCallback:finish,eventTimeout:800});
     });
   }
   global.dataLayer.push(entry);
 }catch(_){}
}
function notifyChoice(){try{global.dispatchEvent(new Event('andressa-privacy-change'));}catch(_){}}
function applyChoice(value){
 if(!['granted','denied'].includes(value))return;
 const previous=choice;choice=value;putChoice(value);
 if(value==='denied'){
   deleteAdCookies();clearLegacyTracking();clearConfirmedDedup();
   // Do not resume tracking after a previously granted page: stop future
   // events, revoke loaded tags and immediately reload with a denied default.
   if(previous==='granted'){
     if(gtmInstalled)googleConsent('denied','update');
     if(pixelReady&&typeof global.fbq==='function')global.fbq('consent','revoke');
     try{
       if(global.location.pathname==='/fotografia/contato/'){
         const u=new URL(global.location.href);
         u.search='';
         const svc=initialParams.get('servico'),prev=origin(initialParams.get('origem'));
         if(['gestante','parto','newborn','familia','natal','geral'].includes(svc))u.searchParams.set('servico',svc);
         if(prev!=='site')u.searchParams.set('origem',prev);
         global.history.replaceState(global.history.state,'',u.href);
       }else if(googlePaths.has(global.location.pathname))cleanAddress();
       global.location.reload();
     }catch(_){}
   }
 }else if(!isPreview()){startGtm();startRemarketing();}
 notifyChoice();
}
function renderPrivacy(){
 if(document.querySelector('[data-andressa-privacy-root]'))return;
 const style=document.createElement('style');
 style.textContent='[data-andressa-privacy-root]{font:400 14px/1.45 system-ui,sans-serif;color:#48342b}[data-andressa-privacy-pref]{position:static;color:inherit;background:transparent;border:0;text-decoration:underline;text-underline-offset:3px;font:inherit;cursor:pointer;padding:5px}[data-andressa-privacy-panel]{position:fixed;z-index:2147483000;bottom:14px;left:14px;right:14px;max-width:720px;max-height:75vh;overflow:auto;margin:auto;background:#fffdf9;color:#48342b;padding:16px 18px;border:1px solid #d0c1ab;border-radius:14px;box-shadow:0 8px 32px #48342b26;text-align:left}[data-andressa-privacy-panel][hidden]{display:none}body:has([data-andressa-privacy-panel]:not([hidden])){padding-bottom:calc(var(--andressa-privacy-panel-height,220px) + 28px)!important}@media(max-width:480px){body:has([data-andressa-privacy-panel]:not([hidden])){padding-bottom:calc(var(--andressa-privacy-panel-height,270px) + 28px)!important}}[data-andressa-privacy-panel] p{margin:7px 0 12px;color:inherit;font:inherit}[data-andressa-privacy-panel] a{color:#60343b;text-decoration:underline}[data-andressa-privacy-panel] button{background:#60343b;color:#fff;border:1px solid #60343b;border-radius:8px;padding:10px 12px;cursor:pointer;font:600 14px/1.2 system-ui,sans-serif;flex:1;min-height:44px}[data-andressa-privacy-panel] button:focus-visible,[data-andressa-privacy-pref]:focus-visible{outline:3px solid #9f6e41;outline-offset:2px}[data-andressa-privacy-actions]{display:flex;gap:10px;flex-wrap:wrap}@media(max-width:360px){[data-andressa-privacy-actions]{flex-direction:column}}';
 document.head.appendChild(style);
 const root=document.createElement('div');root.setAttribute('data-andressa-privacy-root','');
 const panel=document.createElement('div');panel.setAttribute('data-andressa-privacy-panel','');panel.setAttribute('role','region');panel.setAttribute('aria-label','Preferências de privacidade');panel.id='andressa-privacy-panel';panel.hidden=choice!==null;
 const label=document.createElement('strong');label.textContent='Sua privacidade';
 const desc=document.createElement('p');desc.textContent='Utilizamos cookies necessários para guardar sua escolha. Com sua autorização, Google Ads e Meta medem anúncios e visitas apenas nas páginas e nos eventos permitidos. Não é necessário aceitar para consultar o portfólio ou conversar pelo WhatsApp. Ao retirar uma autorização anterior, a página pode ser recarregada. ';
 const policy=document.createElement('a');policy.href=privacyUrl;policy.textContent='Política de privacidade';desc.appendChild(policy);
 const actions=document.createElement('div');actions.setAttribute('data-andressa-privacy-actions','');
 const pref=document.createElement('button');pref.type='button';pref.setAttribute('data-andressa-privacy-pref','');pref.textContent='Preferências de cookies';pref.setAttribute('aria-controls',panel.id);pref.setAttribute('aria-expanded',String(!panel.hidden));
 function syncPadding(){try{if(!panel.hidden){const height=Math.ceil(panel.getBoundingClientRect().height);if(height>0)document.documentElement.style.setProperty('--andressa-privacy-panel-height',height+'px');}}catch(_){}}
 function show(value){panel.hidden=!value;pref.setAttribute('aria-expanded',String(value));syncPadding();}
 for(const [title,value] of [['Somente necessários','denied'],['Aceitar publicidade','granted']]){
   const b=document.createElement('button');b.type='button';b.textContent=title;b.addEventListener('click',()=>{applyChoice(value);show(false);pref.focus({preventScroll:true});});actions.appendChild(b);
 }
 pref.addEventListener('click',()=>show(panel.hidden));
 panel.append(label,desc,actions);root.appendChild(panel);
 const foot=document.querySelector('footer,.footer,.rodape')||document.querySelector('main');
 if(foot)foot.appendChild(pref);else root.appendChild(pref);
 document.body.appendChild(root);syncPadding();
 if(typeof global.ResizeObserver==='function'){try{new global.ResizeObserver(syncPadding).observe(panel);}catch(_){}}
}
function installTracker(){
 if(trackerInstalled)return;trackerInstalled=true;
 clearLegacyTracking();
 // Force a new explicit choice; old LeadHub preference is not reused.
 // No external JS or cookieless marketing measurement before opt-in.
 if(!isPreview()&&advertisingAllowed()){startGtm();startRemarketing();}
 if(choice==='denied')deleteAdCookies();
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',renderPrivacy,{once:true});else renderPrivacy();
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
         {method:'GET',mode:'cors',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'});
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
 const sentLeads=new Set();
// Explicit registration enters CRM without advertising cookies, campaign
// identifiers, service/health preferences or detailed landing context.
async function collectContact(input,fetcher,timeout){
 const consent=advertisingAllowed();
 // Store allowlisted attribution only as internal CRM fields. Deliberately
 // do NOT use the CRM's standard consent=true or attribution fields: its
 // downstream conversion sender otherwise hashes and transmits contact data.
 const data={via:'formulario',service:'Fotografia'};
 if(consent){const tracking=safeAttribution();data.canal_origem=campaignOrigin();
   for(const k of ['utm_source','utm_medium','utm_id','utm_campaign','utm_content','utm_term','campaign_id','adset_id','ad_id','gclid','gbraid','wbraid']){
     if(tracking.has(k))data['origem_'+k]=tracking.get(k);
   }
 }
 const body={key:project,type:'form_submit',visitor_id:id(),url:global.location.origin+(global.location.pathname==='/'?'/':'/fotografia/contato/'),
   title:'Contato — Andressa Pratez Fotografia',
   name:input.name.slice(0,120),phone:input.telephone,consent:false,ad_ids:false,
   data};
 let timer;
 try{
   const operation=(async()=>{
     const response=await fetcher(collectEndpoint,{method:'POST',mode:'cors',credentials:'omit',
       keepalive:true,referrerPolicy:'no-referrer',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(body)});
     if(!response?.ok)return null;
     const result=await response.json();
     if(result?.ok!==true||typeof result.code!=='string'||!codePattern.test(result.code))return null;
     return {code:result.code.toUpperCase(),consent};
   })();
   return await Promise.race([operation,new Promise(resolve=>{timer=setTimeout(()=>resolve(null),timeout);})]);
 }finally{clearTimeout(timer);}
}
function queueLegacyMetaLead(receipt,input){
 // Retain the existing Meta campaign's generic Lead signal without
 // loading advertising JS where a health-related quiz is present.
 // Attribution only via an explicit Meta ad click, no site field/CRM code.
 if(isPreview()||!advertisingAllowed()||!receipt?.consent||global.location.pathname!=='/'||!['andressapratezlp.netlify.app',officialHost].includes(global.location.hostname))return false;
 // Only family or generic contact. Never signal pregnancy, birth, newborn,
 // or a URL carrying a sensitive label, even if consent was granted.
 if(!/^(?:Ensaio em Fam[ií]lia|Fotografia)$/i.test(String(input?.service||'')))return false;
 for(const [key,value] of initialParams){
   if(key==='fbclid'&&/^[A-Za-z0-9_-]{4,500}$/.test(value))continue;
   if(safeParams[key] instanceof RegExp&&safeParams[key].test(value))continue;
   if(key==='ensaio'&&/^(familia|geral)$/i.test(value))continue;
   return false;
 }
 const fbclid=initialParams.get('fbclid')||'';
 if(!/^[A-Za-z0-9_-]{4,500}$/.test(fbclid)||typeof global.fetch!=='function')return false;
 if(!firstLead('meta_'+receipt.code))return false;
 try{
   const payload={event:'Lead',event_id:id(),page:'/',consent:true,fbclid};
   global.fetch('/.netlify/functions/andressa-remarketing',{method:'POST',credentials:'same-origin',keepalive:true,referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})?.catch?.(()=>{});
   return true;
 }catch(_){return false;}
}
function firstLead(key){
 if(sentLeads.has(key))return false;
 try{
   const storageKey='andressa_confirmed_'+key;
   if(global.sessionStorage?.getItem(storageKey)==='1')return false;
   global.sessionStorage?.setItem(storageKey,'1');
 }catch(_){}
 sentLeads.add(key);return true;
}
async function registerContact(input,deps={}){
 const message=compose(input);let destination=direct(message);
 const preview=deps.preview??isPreview();let confirmed=false,advertising=false,leadDispatched=false,metaLeadQueued=false;
 try{
   if(!preview&&input.register===true){
     const fetcher=deps.fetcher??global.fetch?.bind(global);
     if(typeof fetcher==='function'){
       const setting=readCodeSetting(fetcher);
       const receipt=await collectContact(input,fetcher,deps.timeout??4500);
       confirmed=Boolean(receipt);
       if(confirmed&&await codePermitted(setting))destination=direct(message+' (cód. '+receipt.code+')');
       if(confirmed)metaLeadQueued=queueLegacyMetaLead(receipt,input);
       advertising=confirmed&&receipt.consent&&advertisingAllowed()&&canLoadGoogle();
       if(advertising&&typeof input.beforeLead==='function'){
         input.beforeLead();
         // CRM code is used solely as a local tab/session dedup key; send
         // a fresh opaque event ID to Google, never the CRM code or service.
         if(firstLead(receipt.code)){await (deps.signal??signal)('andressa_lead_confirmed',id());leadDispatched=true;}
       }
     }
   }
 }catch(_){/* Any CRM failure must leave a direct WhatsApp path. */}
 if(!preview&&advertisingAllowed()&&canLoadGoogle()){try{(deps.signal??signal)('andressa_whatsapp_intent',id());}catch(_){}}
 return {destination,confirmed,advertising,leadDispatched,metaLeadQueued,preview};
}
function openResult(result,status){if(result.preview){status.textContent='Prévia: nenhum contato ou evento foi enviado. ';const a=document.createElement('a');a.href=result.destination;a.rel='noopener';a.textContent='Abrir WhatsApp com a mensagem';status.appendChild(a);}else global.location.assign(result.destination);}
global.AndressaContact={installTracker,phone,origin,campaignOrigin,serviceLabel,registerContact,openResult,isPreview,attr,safeAttribution,landingParams,consentStatus:()=>choice||'pending'};
})(window);
