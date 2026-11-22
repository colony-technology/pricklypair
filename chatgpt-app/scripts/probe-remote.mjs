// Live disposable-worker probe: DCR -> OAuth checkpoint approval -> MCP tools -> revoke.
// All private factors and generated identities stay in temporary process memory.
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn,execFile} from 'node:child_process';
import {once} from 'node:events';
import {promisify} from 'node:util';
import {randomBytes,createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {scryptAsync} from '@noble/hashes/scrypt.js';
import {getPublicKeyAsync,signAsync} from '@noble/ed25519';
import {openStore,invite,unb64,b64} from '../../src/store.mjs';
import {createWorker} from '../../src/server.mjs';

const exec=promisify(execFile);
const repo=new URL('../../',import.meta.url).pathname;
const temp=mkdtempSync(join(tmpdir(),'pricklypair-chatgpt-live-'));
const env={...process.env,PRICKLYPAIR_HOME:temp};
const api='https://pricklypair.colony.technology';
const callback='http://127.0.0.1:18991/callback';
const delay=ms=>new Promise(r=>setTimeout(r,ms));
let db,server,tunnel;
let secret;
const checks=[];
function item(label){checks.push(label);}
async function fetchJson(url,body=null,headers={}) {
  const r=await fetch(url,{method:body===null?'GET':'POST',headers:body===null?headers:{'content-type':'application/json',...headers},
    body:body===null?undefined:JSON.stringify(body),signal:AbortSignal.timeout(10000)});
  const text=await r.text();
  let data;try{data=JSON.parse(text);}catch{data={text:text.slice(0,500)};}
  return {status:r.status,data,headers:r.headers};
}
async function form(url,body,headers={}) {
  return fetch(url,{method:'POST',redirect:'manual',headers:{'Content-Type':'application/x-www-form-urlencoded',...headers},
    body:new URLSearchParams(body),signal:AbortSignal.timeout(10000)});
}
async function rpc(token,id,method,params={}) {
  const r=await fetch(api+'/mcp',{method:'POST',headers:{
    'Authorization':'Bearer '+token,'Content-Type':'application/json',
    'Accept':'application/json, text/event-stream'
  },body:JSON.stringify({jsonrpc:'2.0',id,method,params}),signal:AbortSignal.timeout(12000)});
  const t=await r.text();
  let result;try{result=JSON.parse(t);}catch{
    const data=t.split('\n').filter(x=>x.startsWith('data: ')).map(x=>x.slice(6));
    try{result=JSON.parse(data.at(-1));}catch{throw Error('MCP HTTP '+r.status+': '+t.slice(0,250));}
  }
  if(r.status!==200||result.error) throw Error('MCP '+method+' '+r.status+' '+JSON.stringify(result.error||result).slice(0,300));
  return result.result;
}
async function callTool(token,id,name,args) {
  const result=await rpc(token,id,'tools/call',{name,arguments:args});
  if(result.isError) throw Error(name+': '+JSON.stringify(result.content).slice(0,350));
  const text=result.content?.find(x=>x.type==='text')?.text;
  if(!text) throw Error(name+' empty tool result');
  return JSON.parse(text);
}
async function approveSession(origin,sessionId,checkpointId) {
  const row=db.prepare('SELECT challenge FROM sessions WHERE id=?').get(sessionId);
  assert(row,'Session exists in disposable worker');
  const signed=b64(await signAsync(unb64(row.challenge),secret));
  const r=await fetchJson(origin+'/api/sessions/'+sessionId+'/dice-complete',
    {checkpoint_id:checkpointId,signature:signed});
  assert.equal(r.status,200,JSON.stringify(r.data));
  assert.equal(r.data.status,'authorized');
}
async function run() {
  const initialized=await exec(process.execPath,['bin/pricklypair.js','init','--name','temporary OAuth reviewer fixture'],
    {cwd:repo,env});
  assert.match(initialized.stdout,/World initialized/);
  db=openStore(temp);
  server=createWorker({db,host:'127.0.0.1',port:0});
  await once(server,'listening');
  const port=server.address().port;
  const localhost='http://127.0.0.1:'+port;
  db.prepare('UPDATE worlds SET origin=?').run(localhost);
  const invitation=invite(db,{kind:'dice',label:'temporary test checkpoint'});
  const inviteToken=invitation.url.split('/').at(-1);
  const opts=await fetchJson(localhost+'/api/invites/'+inviteToken+'/dice-options',{});
  const rolls=Array.from(randomBytes(60),n=>String(1+(n%6))).join('');
  secret=await scryptAsync(new TextEncoder().encode('pricklypair.dice.v1\n'+rolls),
    unb64(opts.data.salt),{N:1<<15,r:8,p:1,dkLen:32});
  const claim=await fetchJson(localhost+'/api/invites/'+inviteToken+'/dice-complete',{
    public_key:b64(await getPublicKeyAsync(secret)),salt:opts.data.salt,
    signature:b64(await signAsync(unb64(opts.data.challenge),secret))});
  assert.equal(claim.status,200,JSON.stringify(claim.data));
  const checkpointId=claim.data.checkpoint_id;
  const approved=await exec(process.execPath,['bin/pricklypair.js','approve',checkpointId],
    {cwd:repo,env});
  assert.match(approved.stdout,/Activated/);
  item('temporary CLI world with generated-roll dice checkpoint activated');
  tunnel=spawn('cloudflared',['tunnel','--no-autoupdate','--url',localhost],
    {stdio:['ignore','pipe','pipe']});
  let output='';
  const tunnelPromise=new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>reject(Error('Temporary tunnel did not announce its origin')),12000);
    const receive=x=>{
      output+=x.toString();
      const match=output.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/);
      if(match){clearTimeout(timeout);resolve(match[0]);}
      if(output.length>25000)output=output.slice(-10000);
    };
    tunnel.stderr.on('data',receive);
    tunnel.stdout.on('data',receive);
    tunnel.once('error',reject);
    tunnel.once('exit',code=>reject(Error('Tunnel exited '+code)));
  });
  const origin=await tunnelPromise;
  db.prepare('UPDATE worlds SET origin=?').run(origin);
  let healthy=false,lastStatus='unanswered';
  for(let i=0;i<16;i++){
    try{const r=await fetchJson(origin+'/api/health');lastStatus=JSON.stringify({status:r.status,data:r.data}).slice(0,350);if(r.status===200){healthy=true;break;}}catch(e){lastStatus=String(e.cause?.code||e.cause?.message||e.message);}
    await delay(450);
  }
  assert(healthy,'Disposable worker public tunnel reachable; last='+lastStatus);
  item('temporary worker tunnel reachable from network');
  const meta=await fetchJson(api+'/.well-known/oauth-authorization-server');
  assert.equal(meta.data.issuer,api);
  const client=await fetchJson(meta.data.registration_endpoint,{
    client_name:'pricklypair disposable worker E2E',
    redirect_uris:[callback],grant_types:['authorization_code','refresh_token'],
    response_types:['code'],token_endpoint_auth_method:'none'});
  assert.equal(client.status,201,JSON.stringify(client.data));
  const verifier=b64(randomBytes(32));
  const challenge=b64(createHash('sha256').update(verifier).digest());
  const url=new URL(meta.data.authorization_endpoint);
  url.search=new URLSearchParams({
    response_type:'code',client_id:client.data.client_id,redirect_uri:callback,
    scope:'pricklypair offline_access',state:'pricklypair-e2e',
    code_challenge:challenge,code_challenge_method:'S256',resource:api+'/mcp'});
  const consent=await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(10000)});
  const page=await consent.text();
  assert.equal(consent.status,200,page.slice(0,150));
  assert(page.includes('worker_origin'),'Canonical terminal worker origin field');
  assert(page.includes('Space Mono'));
  const handle=page.match(/name="handle" value="([^"]+)"/)?.[1];
  assert(handle,'Consent handle');
  const cookie=consent.headers.get('set-cookie')?.split(';')[0];
  assert(cookie,'Signed consent browser cookie');
  item('DCR and terminal OAuth consent rendered with CSRF cookie');
  const start=await form(api+'/authorize',{step:'start',handle,worker_origin:origin},{Cookie:cookie});
  const pendingPage=await start.text();
  assert.equal(start.status,200,pendingPage.slice(0,200));
  assert(pendingPage.includes('check approval'),'Waiting terminal');
  const row=db.prepare('SELECT session_id FROM agent_requests ORDER BY rowid DESC LIMIT 1').get();
  assert(row,'OAuth requested an agent connection from disposable worker');
  await approveSession(origin,row.session_id,checkpointId);
  item('OAuth pairing required and received generated dice checkpoint approval');
  const confirm=await form(api+'/authorize',{step:'check',handle},{Cookie:cookie});
  assert.equal(confirm.status,302,(await confirm.text()).slice(0,250));
  const redirect=confirm.headers.get('location');
  assert(redirect?.startsWith(callback+'?'),redirect);
  const code=new URL(redirect).searchParams.get('code');
  assert(code,'OAuth code');
  const tokenReply=await form(api+'/oauth/token',{grant_type:'authorization_code',
    client_id:client.data.client_id,code,code_verifier:verifier,
    redirect_uri:callback,resource:api+'/mcp'});
  const tokens=await tokenReply.json();
  assert.equal(tokenReply.status,200,JSON.stringify(Object.keys(tokens)));
  assert(tokens.access_token,'access token issued after checkpoint approval');
  item('OAuth 2.1 authorization-code PKCE exchange completed');
  const initializedMcp=await rpc(tokens.access_token,1,'initialize',{
    protocolVersion:'2025-11-25',capabilities:{},
    clientInfo:{name:'pricklypair-e2e',version:'1'}});
  assert(initializedMcp.serverInfo?.name==='pricklypair',JSON.stringify(initializedMcp).slice(0,220));
  const listed=await rpc(tokens.access_token,2,'tools/list');
  const names=listed.tools.map(x=>x.name);
  for(const n of ['request_permission','check_request','act','list_grants','revoke_grant'])
    assert(names.includes(n),'Missing tool '+n);
  item('authenticated remote MCP initialize and five tool registrations');
  const requested=await callTool(tokens.access_token,3,'request_permission',{
    operation:'read',resource:'account:test',amount_cents:0,max_uses:1,ttl_seconds:300});
  assert.equal(requested.status,'pending_physical_approval',JSON.stringify(requested));
  const waiting=await callTool(tokens.access_token,4,'check_request',{
    request_id:requested.request_id,session_id:requested.session_id});
  assert.equal(waiting.status,'pending_physical_approval');
  await approveSession(origin,requested.session_id,checkpointId);
  const grant=await callTool(tokens.access_token,5,'check_request',{
    request_id:requested.request_id,session_id:requested.session_id});
  assert.equal(grant.status,'approved',JSON.stringify(grant));
  item('remote MCP request permission, pending state, physical approval, redeem');
  const acted=await callTool(tokens.access_token,6,'act',{
    grant_id:grant.grant_id,operation:'read',resource:'account:test',amount_cents:0});
  assert.equal(acted.status,'authorized',JSON.stringify(acted));
  const grants=await callTool(tokens.access_token,7,'list_grants',{});
  assert(grants.grants.some(x=>x.id===grant.grant_id));
  const revoked=await callTool(tokens.access_token,8,'revoke_grant',{grant_id:grant.grant_id});
  assert.equal(revoked.status,'revoked');
  let blocked=false;
  try{await callTool(tokens.access_token,9,'act',{
    grant_id:grant.grant_id,operation:'read',resource:'account:test',amount_cents:0});}
  catch{blocked=true;}
  assert(blocked,'Revoked grant cannot authorize');
  item('remote MCP act/list/revoke; revoked grant denied');
  console.log(JSON.stringify({status:'PASS',checks:checks.length,verified:checks,
    endpoint:api+'/mcp',real_chatgpt_plugin_connected:false,
    owner_live_worker_touched:false,owner_devices_touched:false}));
}
try{await run();}
catch(e){console.error(JSON.stringify({status:'FAIL',verified:checks,reason:String(e?.stack||e).slice(0,900)}));process.exitCode=1;}
finally{
  if(tunnel){tunnel.kill('SIGTERM');}
  if(server) await new Promise(resolve=>server.close(resolve));
  if(db) db.close();
  if(secret) secret.fill(0);
  rmSync(temp,{recursive:true,force:true});
}
