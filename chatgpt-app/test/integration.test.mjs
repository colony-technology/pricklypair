import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {promisify} from 'node:util';
import {execFile} from 'node:child_process';
import {scryptAsync} from '@noble/hashes/scrypt.js';
import {getPublicKeyAsync,signAsync} from '@noble/ed25519';
import {openStore,invite,unb64,b64} from '../../src/store.mjs';
import {createWorker} from '../../src/server.mjs';
import {newIdentity,requestGrant,redeemGrant,invokeGrant,listOwnedGrants,revokeOwnedGrant,
  normalizeOrigin,signPayload,canonical,nonce,now,workerPost} from '../delegation.mjs';
const exec=promisify(execFile);
const local={allowLocal:true};

test('throwaway pricklypair CLI world: generated dice, physical approval, MCP delegation, replay and revocation',async()=>{
  const folder=mkdtempSync(join(tmpdir(),'pricklypair-chatgpt-'));
  const env={...process.env,PRICKLYPAIR_HOME:folder};
  const repo=new URL('../../',import.meta.url).pathname;
  let server,db;
  const checks=[];
  async function post(origin,path,payload) {
    const response=await fetch(origin+path,{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify(payload)});
    return {code:response.status,data:await response.json()};
  }
  try {
    const initialized=await exec(process.execPath,['bin/pricklypair.js','init','--name','throwaway-chatgpt-test'],
      {cwd:repo,env});
    assert.match(initialized.stdout,/World initialized/);
    checks.push('CLI init in temporary home');
    db=openStore(folder);
    server=createWorker({db,host:'localhost',port:0});
    await once(server,'listening');
    const origin='http://localhost:'+server.address().port;
    db.prepare('UPDATE worlds SET origin=?').run(origin);
    const invitation=invite(db,{kind:'dice',label:'generated test rolls'});
    const inviteToken=invitation.url.split('/').at(-1);
    const challenge=(await post(origin,'/api/invites/'+inviteToken+'/dice-options',{})).data;
    const rolls=Array.from(randomBytes(60), n=>String(n%6+1)).join('');
    const secret=await scryptAsync(new TextEncoder().encode('pricklypair.dice.v1\n'+rolls),
      unb64(challenge.salt),{N:1<<15,r:8,p:1,dkLen:32});
    const enrolled=await post(origin,'/api/invites/'+inviteToken+'/dice-complete',{
      public_key:b64(await getPublicKeyAsync(secret)),salt:challenge.salt,
      signature:b64(await signAsync(unb64(challenge.challenge),secret))});
    assert.equal(enrolled.code,200,JSON.stringify(enrolled.data));
    const approved=await exec(process.execPath,
      ['bin/pricklypair.js','approve',enrolled.data.checkpoint_id],{cwd:repo,env});
    assert.match(approved.stdout,/Activated/);
    checks.push('generated-roll dice enrollment + owner CLI activation');
    const identity=await newIdentity();
    const pending=await requestGrant(origin,identity,
      {actions:['read'],resources:['account:sample'],ttl:900,max_uses:2},local);
    assert.equal(new URL(pending.authorization_url).origin,origin);
    await assert.rejects(redeemGrant(origin,identity,pending.request_id,pending.session_id,local),
      /not authorized/);
    checks.push('unapproved grant denied');
    const session=db.prepare('SELECT * FROM sessions WHERE id=?').get(pending.session_id);
    const approvedSession=await post(origin,'/api/sessions/'+pending.session_id+'/dice-complete',{
      checkpoint_id:enrolled.data.checkpoint_id,
      signature:b64(await signAsync(unb64(session.challenge),secret))});
    assert.equal(approvedSession.data.status,'authorized',JSON.stringify(approvedSession.data));
    const grant=await redeemGrant(origin,identity,pending.request_id,pending.session_id,local);
    assert.equal(grant.approved_via,'physical_checkpoint');
    await assert.rejects(redeemGrant(origin,identity,pending.request_id,pending.session_id,local),
      /already consumed/);
    checks.push('physically approved grant redeemed exactly once');
    const own=await listOwnedGrants(origin,identity,local);
    assert(own.grants.some(x=>x.id===grant.id));
    const other=await newIdentity();
    await assert.rejects(listOwnedGrants(origin,other,local),/Unknown delegation/);
    await assert.rejects(revokeOwnedGrant(origin,other,grant.id,local),/Unknown delegation/);
    checks.push('signing-key isolated grant listing and revocation');
    await assert.rejects(invokeGrant(origin,identity,grant.id,{action:'delete',resource:'account:sample'},local),
      /does not cover/);
    const payload={delegation_id:grant.id,action:'read',resource:'account:sample',
      amount_cents:0,audience:'pricklypair-chatgpt',nonce:nonce(),issued_at:now()};
    const signed={payload,signature:await signPayload(identity.private_key,payload)};
    assert.equal((await post(origin,'/api/agents/invoke',signed)).code,200);
    assert.notEqual((await post(origin,'/api/agents/invoke',signed)).code,200);
    checks.push('exact operation signed; replay rejected');
    assert.equal((await invokeGrant(origin,identity,grant.id,
      {action:'read',resource:'account:sample'},local)).status,'authorized');
    await assert.rejects(invokeGrant(origin,identity,grant.id,
      {action:'read',resource:'account:sample'},local),/exhausted/);
    const revoked=await revokeOwnedGrant(origin,identity,grant.id,local);
    assert.equal(revoked.status,'revoked');
    assert((await listOwnedGrants(origin,identity,local)).grants.find(g=>g.id===grant.id).revoked);
    checks.push('use count enforced; grant revoked');
    assert.throws(()=>normalizeOrigin('http://10.1.2.3'),/HTTPS/);
    assert.throws(()=>normalizeOrigin('https://example.com/path'),/HTTPS origin/);
    checks.push('reject non-HTTPS external origin and origin with path');
    secret.fill(0);
    console.log(JSON.stringify({status:'PASS',tests:checks.length,checks,
      agent_private_factor_copied:false,owner_live_worker_touched:false}));
  } finally {
    if(server) await new Promise(resolve=>server.close(resolve));
    if(db) db.close();
    rmSync(folder,{recursive:true,force:true});
  }
});
