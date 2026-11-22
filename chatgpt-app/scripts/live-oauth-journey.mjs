import assert from 'node:assert/strict';
import {randomBytes,createHash} from 'node:crypto';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {openStore,b64} from '../../src/store.mjs';
const ctl='/tmp/pricklypair-chatgpt-e2e-control';
const st=JSON.parse(readFileSync(join(ctl,'status.json'),'utf8'));
const base='https://pricklypair.colony.technology';
const redirectUri='http://127.0.0.1:18991/callback';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const events=[];
const record=(label,details={})=>{events.push({label,...details});console.log(JSON.stringify({passed:label,...details}));};
async function json(url,payload) {
 const r=await fetch(url,{method:payload?'POST':'GET',headers:payload?{'content-type':'application/json'}:{},
  body:payload?JSON.stringify(payload):undefined,signal:AbortSignal.timeout(15000)});
 const text=await r.text();let data;
 try{data=JSON.parse(text)}catch{data={text:text.slice(0,650)}}
 return {status:r.status,data,headers:r.headers};
}
async function urlForm(url,payload,headers={}){
 return fetch(url,{method:'POST',redirect:'manual',headers:{'Content-Type':'application/x-www-form-urlencoded',...headers},
  body:new URLSearchParams(payload),signal:AbortSignal.timeout(15000)});
}
async function approveLatest(label) {
 const db=openStore(st.home);
 try {
  const row=db.prepare('SELECT id FROM sessions ORDER BY rowid DESC LIMIT 1').get();
  assert(row,'test session for '+label);
  const eventPath=join(ctl,'events.jsonl');
  const before=readFileSync(eventPath,'utf8').split('\n').filter(Boolean).length;
  const cmd=join(ctl,'approve.json');
  assert(!existsSync(cmd),'another approval in progress');
  writeFileSync(cmd,JSON.stringify({session_id:row.id}),{mode:0o600});
  for(let i=0;i<35;i++){
   await wait(300);
   const items=readFileSync(eventPath,'utf8').split('\n').filter(Boolean).slice(before).map(s=>JSON.parse(s));
   const hit=items.find(e=>e.sessionId===row.id&&(e.event==='dice-approved'||e.event==='approval-error'));
   if(hit) {
    if(hit.event==='approval-error')throw Error('approval failed: '+hit.reason);
    record('dice checkpoint signed '+label,{session_id:row.id});
    return row.id;
   }
  }
  throw Error('test dice approval did not complete for '+label);
 }finally{db.close();}
}
async function rpc(token,id,method,params={}) {
 const r=await fetch(base+'/mcp',{method:'POST',headers:{authorization:'Bearer '+token,
  'content-type':'application/json',accept:'application/json, text/event-stream'},
  body:JSON.stringify({jsonrpc:'2.0',id,method,params}),signal:AbortSignal.timeout(15000)});
 const t=await r.text();
 let d;try{d=JSON.parse(t)}catch{
  const matches=t.split('\n').filter(x=>x.startsWith('data:')).map(x=>x.slice(5).trim());
  try{d=JSON.parse(matches.at(-1))}catch{throw Error('MCP '+method+' HTTP '+r.status+' '+t.slice(0,400));}
 }
 if(r.status!==200||d.error)throw Error('MCP '+method+' '+r.status+' '+JSON.stringify(d.error||d).slice(0,300));
 return d.result;
}
async function tool(token,id,name,args){
 const r=await rpc(token,id,'tools/call',{name,arguments:args});
 const data=r.content?.find(x=>x.type==='text')?.text;
 if(!data)throw Error('Empty result from '+name);
 const parsed=JSON.parse(data);
 if(r.isError)throw Error(name+': '+data.slice(0,400));
 return parsed;
}
try {
 const health=await json(st.origin+'/api/health');
 assert.equal(health.status,200);
 assert.equal(health.data.origin,st.origin);
 record('public HTTPS disposable worker',{origin:st.origin});
 const discovery=await json(base+'/.well-known/oauth-authorization-server');
 assert.equal(discovery.data.issuer,base);
 const client=await json(discovery.data.registration_endpoint,{client_name:'pricklypair E2E generated-roll reviewer',
  redirect_uris:[redirectUri],grant_types:['authorization_code','refresh_token'],response_types:['code'],
  token_endpoint_auth_method:'none'});
 assert.equal(client.status,201,JSON.stringify(client.data));
 record('live OAuth client registration',{clientRegistered:true});
 const verifier=b64(randomBytes(32));
 const challenge=b64(createHash('sha256').update(verifier).digest());
 const auth=new URL(discovery.data.authorization_endpoint);
 auth.search=new URLSearchParams({response_type:'code',client_id:client.data.client_id,redirect_uri:redirectUri,
  scope:'pricklypair offline_access',state:'live-dice-e2e',code_challenge:challenge,
  code_challenge_method:'S256',resource:base+'/mcp'});
 const consent=await fetch(auth,{redirect:'manual',signal:AbortSignal.timeout(15000)});
 const html=await consent.text();
 assert.equal(consent.status,200,html.slice(0,250));
 assert(html.includes('worker_origin')&&html.includes('Space Mono'));
 const handle=html.match(/name="handle" value="([^"]+)"/)?.[1];
 assert(handle,'OAuth pending handle');
 const cookie=consent.headers.get('set-cookie')?.split(';')[0];
 assert(cookie,'consent cookie');
 record('OAuth terminal consent page');
 const started=await urlForm(base+'/authorize',{step:'start',handle,worker_origin:st.origin},{Cookie:cookie});
 const startedText=await started.text();
 assert.equal(started.status,200,startedText.slice(0,250));
 if(!startedText.includes('check approval')){
  const main=startedText.split('<main')[1]?.split('</main>')[0]?.replace(/<[^>]*>/g,' ').slice(0,500);
  throw Error('OAuth start: '+(main||startedText.slice(0,300)).slice(0,850));
 }
 await approveLatest('OAuth connection');
 const confirm=await urlForm(base+'/authorize',{step:'check',handle},{Cookie:cookie});
 const confirmText=await confirm.text();
 if(confirm.status!==302){
  const main=confirmText.split('<main')[1]?.split('</main>')[0]?.replace(/<[^>]*>/g,' ').slice(0,750);
  throw Error('OAuth check HTTP '+confirm.status+': '+(main||confirmText.slice(0,250)));
 }
 const callback=confirm.headers.get('location');
 assert(callback?.startsWith(redirectUri+'?'),callback);
 const code=new URL(callback).searchParams.get('code');
 assert(code,'authorization code');
 const tokenReply=await urlForm(base+'/oauth/token',{grant_type:'authorization_code',client_id:client.data.client_id,
  redirect_uri:redirectUri,code,code_verifier:verifier,resource:base+'/mcp'});
 const tok=await tokenReply.json();
 assert.equal(tokenReply.status,200,JSON.stringify(Object.keys(tok)));
 assert(tok.access_token);
 record('OAuth code PKCE token exchange');
 const hello=await rpc(tok.access_token,1,'initialize',{protocolVersion:'2025-11-25',capabilities:{},
  clientInfo:{name:'pricklypair-live-fixture',version:'0.1.0'}});
 assert.equal(hello.serverInfo?.name,'pricklypair');
 const discovered=await rpc(tok.access_token,2,'tools/list');
 for(const name of ['request_permission','check_request','act','list_grants','revoke_grant'])assert(discovered.tools.some(x=>x.name===name),name);
 record('MCP initialized; five tools available');
 const requested=await tool(tok.access_token,3,'request_permission',{
  operation:'read',resource:'account:test',amount_cents:0,max_uses:2,ttl_seconds:600});
 assert.equal(requested.status,'pending_physical_approval',JSON.stringify(requested));
 const pending=await tool(tok.access_token,4,'check_request',{request_id:requested.request_id,session_id:requested.session_id});
 assert.equal(pending.status,'pending_physical_approval',JSON.stringify(pending));
 record('request and pending status',{request_id:requested.request_id});
 await approveLatest('scoped read permission');
 const grant=await tool(tok.access_token,5,'check_request',{request_id:requested.request_id,session_id:requested.session_id});
 assert.equal(grant.status,'approved');
 record('grant redeemed',{grant_id:grant.grant_id});
 const invoked=await tool(tok.access_token,6,'act',{grant_id:grant.grant_id,operation:'read',resource:'account:test',amount_cents:0});
 assert.equal(invoked.status,'authorized');
 record('signed action authorized',{receipt:true});
 const list=await tool(tok.access_token,7,'list_grants',{});
 assert(list.grants?.some(x=>x.id===grant.grant_id));
 record('owned grant listed');
 const revoke=await tool(tok.access_token,8,'revoke_grant',{grant_id:grant.grant_id});
 assert.equal(revoke.status,'revoked');
 let blocked=false;
 try{await tool(tok.access_token,9,'act',{grant_id:grant.grant_id,operation:'read',resource:'account:test',amount_cents:0});}
 catch{blocked=true;}
 assert(blocked);
 record('revocation enforced');
 console.log(JSON.stringify({status:'PASS',checks:events.length,events,owner_factors_touched:false,chatgpt_ui_invoked:false}));
}catch(e){console.error(JSON.stringify({status:'FAIL',events,reason:String(e.stack||e).slice(0,1300)}));process.exitCode=1;}
