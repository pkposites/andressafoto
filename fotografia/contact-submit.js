(function(global){'use strict';
 const isPreview = () => !['andressapratezlp.netlify.app','andressapratezfotografia.com.br','www.andressapratezfotografia.com.br'].includes(global.location.hostname);
 const project='pk_94406836b33f43488b00f37a39bd846c';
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
 let pixelReady=false;
 function startMeta(){if(isPreview()||!advertisingAllowed(resolveHub()))return false;if(pixelReady)return true;if(!global.fbq){const q=function(){if(q.callMethod)q.callMethod.apply(q,arguments);else q.queue.push(arguments)};q.push=q;q.loaded=true;q.version='2.0';q.queue=[];global.fbq=global._fbq=q;const s=document.createElement('script');s.async=true;s.src='https://connect.facebook.net/en_US/fbevents.js';s.referrerPolicy='strict-origin';document.head.appendChild(s);}global.fbq('set','autoConfig',false,pixel);global.fbq('init',pixel);pixelReady=true;global.fbq('trackSingle',pixel,'PageView');return true;}
 function event(name,eventId){try{if(!startMeta())return;global.fbq('trackSingle',pixel,name,{}, {eventID:eventId});}catch(_){}}
 function signal(eventName,eventId){try{global.dataLayer=global.dataLayer||[];global.dataLayer.push({event:eventName,event_id:eventId});}catch(_){}}
 function installTracker(){if(isPreview())return;const s=document.createElement('script');s.src='https://cadeolead.com.br/tracker.js';s.dataset.key=project;s.dataset.consent='banner';s.async=true;s.onload=()=>{startMeta();let n=0;const timer=setInterval(()=>{if(startMeta()||++n>=60)clearInterval(timer);},1000);};document.head.appendChild(s);}
 async function registerContact(input,deps={}){
   const message=compose(input);const original=direct(message);const eventId=id();
   const preview=deps.preview??isPreview();const hub=deps.hub??resolveHub();let destination=original;let confirmed=false;let advertising=false;let timer;
   try{
     if(!preview && input.register && typeof hub?.submitWhatsApp==='function'){
       const operation=hub.submitWhatsApp(original,{name:input.name.slice(0,120),phone:input.telephone,service:input.service,eventId});
       const result=await Promise.race([operation,new Promise(resolve=>{timer=setTimeout(()=>resolve(null),deps.timeout??4500);})]);
       confirmed=result?.confirmed===true;
       advertising=confirmed&&result?.advertising===true&&advertisingAllowed(hub);
       if(confirmed && typeof result?.url==='string'){
         // Accept only the same destination; do not redirect to arbitrary hosts.
         try{const u=new URL(result.url);if(u.protocol==='https:'&&u.hostname==='wa.me'&&u.pathname==='/'+wa&&u.searchParams.has('text'))destination=u.href;}catch(_){}
       }
     }
     if(!preview && advertising){(deps.meta??event)('Lead',eventId);(deps.signal??signal)('andressa_lead_confirmed',eventId);}
   }catch(_){/* WhatsApp must remain available even if tracking fails. */}
   finally{clearTimeout(timer);}
   if(!preview && advertisingAllowed(hub)){try{(deps.signal??signal)('andressa_whatsapp_intent',eventId);}catch(_){}}
   return {destination,confirmed,advertising,preview};
 }
 function openResult(result,status){if(result.preview){status.textContent='Prévia: nenhum contato ou evento foi enviado. ';const a=document.createElement('a');a.href=result.destination;a.rel='noopener';a.textContent='Abrir WhatsApp com a mensagem';status.appendChild(a);}else global.location.assign(result.destination);}
 global.AndressaContact={installTracker,phone,origin,campaignOrigin,serviceLabel,registerContact,openResult,isPreview,attr};
})(window);
