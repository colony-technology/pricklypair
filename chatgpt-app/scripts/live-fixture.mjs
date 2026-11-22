import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,existsSync,unlinkSync,rmSync,chmodSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomBytes} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {scryptAsync} from '@noble/hashes/scrypt.js';
import {getPublicKeyAsync,signAsync} from '@noble/ed25519';
import {openStore,invite,unb64,b64} from '../../src/store.mjs';
import {createWorker} from '../../src/server.mjs';

const exec=promisify(execFile);
const repo=new URL('../../',import.meta.url).pathname;
const controlDir='/tmp/pricklypair-chatgpt-e2e-control';
if(existsSync(join(controlDir,'status.json')))throw Error('A fixture is already running.');
if(!existsSync(controlDir))mkdirSync(controlDir,{mode:0o700});
chmodSync(controlDir,0o700);
const home=mkdtempSync(join(tmpdir(),'pricklypair-chatgpt-generated-'));
const env={...process.env,PRICKLYPAIR_HOME:home};
const origin='https://pricklypair-e2e.colony.technology';
let db,server,secret,checkpointId;
let healthy=false;
const report=(event,fields={})=>{
 const item={at:new Date().toISOString(),event,...fields};
 const path=join(controlDir,'events.jsonl');
 const {appendFileSync}=requireFs();
 appendFileSync(path,JSON.stringify(item)+'\n',{mode:0o600});
 console.log(JSON.stringify(item));
};
function requireFs(){return {appendFileSync:(path,content,options)=>{
 // fs import below is synchronous and explicit for trace
 writeFileSync(path,(existsSync(path)?readFileSync(path,'utf8'):'')+content,{mode:options.mode});
}}}
async function post(port,path,body){
 const response=await fetch('http://127.0.0.1:'+port+path,
  {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
 const data=await response.json();
 if(!response.ok)throw Error('Fixture HTTP '+response.status+': '+JSON.stringify(data).slice(0,220));
 return data;
}
async function approveId(sessionId){
 const row=db.prepare('SELECT id,challenge FROM sessions WHERE id=?').get(sessionId);
 if(!row)throw Error('Unrecognized session ID');
 const signature=b64(await signAsync(unb64(row.challenge),secret));
 const response=await fetch(origin+'/api/sessions/'+row.id+'/dice-complete',{
  method:'POST',headers:{'content-type':'application/json'},
  body:JSON.stringify({checkpoint_id:checkpointId,signature}),signal:AbortSignal.timeout(15000)});
 const result=await response.json();
 if(!response.ok)throw Error('Fixture public HTTP '+response.status+': '+JSON.stringify(result).slice(0,200));
 if(result.status!=='authorized')throw Error('Checkpoint approval returned '+JSON.stringify(result));
 report('dice-approved',{sessionId,result:result.status});
}
try {
 const start=await exec(process.execPath,['bin/pricklypair.js','init','--name','ChatGPT disposable E2E worker'],{cwd:repo,env});
 assert.match(start.stdout,/World initialized/);
 db=openStore(home);
 server=createWorker({db,host:'127.0.0.1',port:62400});
 await new Promise(resolve=>server.once('listening',resolve));
 const port=server.address().port;
 db.prepare('UPDATE worlds SET origin=?').run('http://127.0.0.1:'+port);
 const inviteData=invite(db,{kind:'dice',label:'generated throwaway dice checkpoint'});
 const token=inviteData.url.split('/').at(-1);
 const opts=await post(port,'/api/invites/'+token+'/dice-options',{});
 const rolls=Array.from(randomBytes(60),n=>String(1+n%6)).join('');
 secret=await scryptAsync(new TextEncoder().encode('pricklypair.dice.v1\n'+rolls),
   unb64(opts.salt),{N:1<<15,r:8,p:1,dkLen:32});
 const enrolled=await post(port,'/api/invites/'+token+'/dice-complete',{
  public_key:b64(await getPublicKeyAsync(secret)),salt:opts.salt,
  signature:b64(await signAsync(unb64(opts.challenge),secret))
 });
 checkpointId=enrolled.checkpoint_id;
 const approved=await exec(process.execPath,['bin/pricklypair.js','approve',checkpointId],{cwd:repo,env});
 assert.match(approved.stdout,/Activated/);
 db.prepare('UPDATE worlds SET origin=?').run(origin);
 writeFileSync(join(controlDir,'status.json'),JSON.stringify({pid:process.pid,port,origin,home,kind:'temporary_generated_dice_worker'},null,2),{mode:0o600});
 report('ready',{port,origin,kind:'throwaway CLI worker / generated-roll dice checkpoint',checkpointActivated:true});
 healthy=true;
 let busy=false;
 const interval=setInterval(async()=>{
  if(busy)return;
  const command=join(controlDir,'approve.json');
  if(!existsSync(command))return;
  busy=true;
  try {
    const raw=readFileSync(command,'utf8');
    unlinkSync(command);
    const requested=JSON.parse(raw);
    if(typeof requested.session_id!=='string'||!requested.session_id)throw Error('Missing session_id');
    await approveId(requested.session_id);
  }catch(e){report('approval-error',{reason:String(e.message||e)});}
  busy=false;
 },400);
 async function stop(){
  clearInterval(interval);
  report('stopping');
  if(secret)secret.fill(0);
  await new Promise(resolve=>server.close(resolve));
  if(db)db.close();
  rmSync(home,{recursive:true,force:true});
  unlinkSync(join(controlDir,'status.json'));
  process.exit(0);
 }
 process.on('SIGINT',stop);process.on('SIGTERM',stop);
}catch(e){
 console.error('Fixture creation failed: '+String(e.stack||e));
 if(secret)secret.fill(0);
 if(server) await new Promise(resolve=>server.close(resolve));
 if(db)db.close();
 rmSync(home,{recursive:true,force:true});
 if(!healthy)rmSync(controlDir,{recursive:true,force:true});
 process.exit(1);
}
