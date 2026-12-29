import assert from 'node:assert/strict';
import handler from '../netlify/functions/andressa-remarketing.mjs';
const origin='https://andressapratezfotografia.com.br';
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++;};
let upstream=[];
globalThis.Netlify={env:{get:()=> 'mock-test-only'}};
globalThis.fetch=async (url,options)=>{upstream.push({url,body:JSON.parse(options.body),auth:options.headers.Authorization});return Response.json({events_received:1});};
const ctx={deploy:{context:'production'},ip:'203.0.113.5'};
const make=(data,over={})=>new Request(origin+'/.netlify/functions/andressa-remarketing',{method:'POST',headers:{origin,'content-type':'application/json','user-agent':'Mock Browser','sec-fetch-site':'same-origin','cookie':'andressa_ads_v2=granted',...over},body:JSON.stringify(data)});
let req=make({event_id:'12345678-1234-4123-8123-123456789abc',page:'/fotografia/',consent:true});
let res=await handler(req,ctx);check(res.status===200,'valid upstream success');
check(upstream[0].body.data[0].event_name==='PageView','PageView only');
check(upstream[0].body.data[0].event_source_url===origin+'/fotografia/','exact allowed real path');
check(upstream[0].body.data[0].event_id==='12345678-1234-4123-8123-123456789abc','server/browser ID');
check(upstream[0].auth==='Bearer mock-test-only','secret in server authorization only');
let id='12345678-1234-4123-8123-123456789abc';
for(const d of [{event_id:id,page:'/fotografia/',consent:false},{event_id:id,page:'/fotografia/gestante/',consent:true},{event_id:id,page:'/fotografia/',consent:true,event_name:'Lead'},{event_id:id,page:'/fotografia/',consent:true,email:'test@example.com'},{event_id:'bad',page:'/fotografia/',consent:true}]){
 res=await handler(make(d),ctx);check(res.status===400,'reject invalid payload');
}
res=await handler(make({event_id:id,page:'/fotografia/',consent:true},{origin:'https://external.example'}),ctx);check(res.status===403,'reject external');
res=await handler(make({event_id:id,page:'/fotografia/',consent:true}),{deploy:{context:'deploy-preview'}});check(res.status===403,'reject preview');
res=await handler(make({event_id:id,page:'/fotografia/',consent:true},{cookie:'andressa_ads_v2=denied'}),ctx);check(res.status===403,'reject withdrawn consent');
res=await handler(make({event_id:id,page:'/fotografia/',consent:true},{cookie:''}),ctx);check(res.status===403,'reject no consent preference');
const legacy='https://andressapratezlp.netlify.app';
const legacyReq=(data,cookie='andressa_ads_v2=granted')=>new Request(legacy+'/.netlify/functions/andressa-remarketing',{method:'POST',headers:{origin:legacy,'content-type':'application/json','user-agent':'Mock Browser','sec-fetch-site':'same-origin',cookie},body:JSON.stringify(data)});
res=await handler(legacyReq({event:'Lead',event_id:id,page:'/',consent:true,fbclid:'metaClick123'}),ctx);check(res.status===200,'generic legacy Lead accepted');
const lead=upstream[1].body.data[0];check(lead.event_name==='Lead'&&lead.event_source_url===legacy+'/','legacy Lead generic source');
check(lead.user_data.fbc.endsWith('.metaClick123')&&!lead.user_data.fbp&&!lead.user_data.ph&&!lead.user_data.fn&&!lead.custom_data,'legacy Lead no contact data');
for(const bad of [{event:'Lead',event_id:id,page:'/',consent:true},{event:'Lead',event_id:id,page:'/fotografia/gestante/',consent:true,fbclid:'metaClick123'},{event:'Lead',event_id:id,page:'/',consent:true,fbclid:'metaClick123',service:'gestante'},{event:'Purchase',event_id:id,page:'/',consent:true,fbclid:'metaClick123'},{event_id:id,page:'/fotografia/',consent:true}]){res=await handler(legacyReq(bad),ctx);check(res.status===400,'deny unauthorized legacy event');}
res=await handler(legacyReq({event:'Lead',event_id:id,page:'/',consent:true,fbclid:'metaClick123'},'andressa_ads_v2=denied'),ctx);check(res.status===403,'deny legacy after withdrawal');
globalThis.Netlify.env.get=()=>undefined;
res=await handler(make({event_id:id,page:'/fotografia/',consent:true}),ctx);check(res.status===503,'missing token no request');
check(upstream.length===2,'only paired PageView and generic legacy Lead mock upstream');
console.log(checks+' checks passed; all Meta requests mocked');
