// Andressa site: consented generic PageView + legacy root confirmed Lead (server-only).
// Strict event/path/origin allowlist; never accepts personal contact data, custom data, arbitrary URLs or dataset.
const ORIGIN='https://andressapratezfotografia.com.br';
const LEGACY_ORIGINS=new Set([ORIGIN,'https://andressapratezlp.netlify.app']);
const DATASET='2163257197549501';
const PATHS=new Set(['/fotografia/','/fotografia/estudio-zona-sul/','/fotografia/familia/','/fotografia/blog/']);
const ID=/^(?:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|lead_\d{10,16}_[a-z0-9]{1,16})$/i;
const FBP=/^fb\.\d\.\d{10,16}\.\d{1,30}$/;
const FBC=/^fb\.1\.\d{10,16}\.[A-Za-z0-9_-]{4,500}$/;
const CLICK=/^[A-Za-z0-9_-]{4,500}$/;
function result(status,message){return Response.json({status:message},{status,headers:{'Cache-Control':'no-store'}});}
function cookie(header,key){
  for(const item of String(header||'').split(';')){
    const i=item.indexOf('=');if(i===-1||item.slice(0,i).trim()!==key)continue;
    try{return decodeURIComponent(item.slice(i+1).trim());}catch{return '';}
  }
  return '';
}
export default async function handler(request,context){
  if(request.method!=='POST')return result(405,'method_not_allowed');
  const requestOrigin=new URL(request.url).origin;
  if(!LEGACY_ORIGINS.has(requestOrigin)||request.headers.get('origin')!==requestOrigin||context.deploy?.context!=='production')return result(403,'origin_not_allowed');
  const fetchSite=request.headers.get('sec-fetch-site');
  if(fetchSite&&fetchSite!=='same-origin')return result(403,'origin_not_allowed');
  if(!/^application\/json(?:;|$)/i.test(request.headers.get('content-type')||''))return result(415,'content_type');
  const length=Number(request.headers.get('content-length')||'0');
  if(length>2048)return result(413,'payload_too_large');
  let data;
  try{
    // Also cap actual bytes so an absent Content-Length cannot evade the limit.
    const reader=request.body?.getReader();if(!reader)return result(400,'invalid_payload');
    const decoder=new TextDecoder();let size=0,raw='';
    while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>2048){await reader.cancel();return result(413,'payload_too_large');}raw+=decoder.decode(value,{stream:true});}
    raw+=decoder.decode();data=JSON.parse(raw);
  }catch{return result(400,'invalid_payload');}
  if(!data||typeof data!=='object'||Array.isArray(data)||Object.keys(data).some(k=>!['event','event_id','page','consent','fbclid'].includes(k))||data.consent!==true||typeof data.event_id!=='string'||!ID.test(data.event_id))return result(400,'invalid_payload');
  const event=data.event===undefined?'PageView':data.event;
  if(event==='PageView'&&(requestOrigin!==ORIGIN||!PATHS.has(data.page)))return result(400,'invalid_payload');
  if(event==='Lead'&&(data.page!=='/'||!CLICK.test(data.fbclid||'')))return result(400,'invalid_payload');
  if(!['PageView','Lead'].includes(event))return result(400,'invalid_payload');
  if('fbclid' in data&&(typeof data.fbclid!=='string'||!CLICK.test(data.fbclid)))return result(400,'invalid_payload');
  if(cookie(request.headers.get('cookie'),'andressa_ads_v2')!=='granted')return result(403,'consent_not_granted');
  const token=Netlify.env.get('ANDRESSA_META_CAPI_TOKEN');
  if(!token)return result(503,'not_configured');
  const ua=request.headers.get('user-agent')||'';
  if(!ua||ua.length>1024)return result(400,'missing_user_agent');
  const user_data={client_user_agent:ua};
  if(context.ip)user_data.client_ip_address=context.ip;
  const cookies=request.headers.get('cookie');
  const fbp=cookie(cookies,'_fbp'),fbc=cookie(cookies,'_fbc');
  if(event==='Lead'){
    // Legacy Lead is one generic server event only, with current click ID;
    // do not reuse a stored historical fbc/fbp or send service/contact data.
    user_data.fbc='fb.1.'+Date.now()+'.'+data.fbclid;
  }else{
    if(FBP.test(fbp))user_data.fbp=fbp;
    if(FBC.test(fbc))user_data.fbc=fbc;
    else if(data.fbclid)user_data.fbc='fb.1.'+Date.now()+'.'+data.fbclid;
  }
  const body={data:[{event_name:event,event_id:data.event_id,event_time:Math.floor(Date.now()/1000),action_source:'website',event_source_url:requestOrigin+data.page,user_data}]};
  try{
    const response=await fetch('https://graph.facebook.com/v24.0/'+DATASET+'/events',{
      method:'POST',headers:{'Authorization':'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify(body),signal:AbortSignal.timeout(8000)
    });
    if(!response.ok)return result(502,'upstream_failed');
    const receipt=await response.json();
    return receipt?.events_received===1?result(200,'accepted'):result(502,'upstream_failed');
  }catch{return result(502,'upstream_failed');}
}
export const config={rateLimit:{action:'rate_limit',aggregateBy:['ip','domain'],windowSize:60,windowLimit:20}};
