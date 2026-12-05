import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { keygen,signAction,grant,listGrants } from '../src/delegation.mjs';
import { initVault,putVault,getVault,listVault,sealForAgent,openAgentEnvelope } from '../src/vault.mjs';
import { openStore, initWorld, invite, createSession, now, unb64, b64 } from '../src/store.mjs';
import { createWorker } from '../src/server.mjs';
import { scryptAsync } from '@noble/hashes/scrypt.js';
import { getPublicKeyAsync, signAsync } from '@noble/ed25519';

const codeRoot = new URL('../', import.meta.url);
const pause = async (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function runJourney() {
  const temp = mkdtempSync(join(tmpdir(), 'pricklypair-e2e-'));
  const db = openStore(temp);
  initWorld(db, 'reference world');
  const server = createWorker({ db, host: 'localhost', port: 0 });
  await once(server, 'listening');
  const port = server.address().port;
  const origin = 'http://localhost:' + port;
  const host = 'http://localhost:' + port;
  db.prepare('UPDATE worlds SET origin=?').run(origin);
  const outcomes = {};
  async function call(path, method = 'GET', data = null, extra = {}) {
    const response = await fetch(host + path, {
      method, headers: { Connection: 'close', Host: 'localhost:' + port, ...(data ? { 'Content-Type': 'application/json' } : {}), ...extra },
      body: data ? JSON.stringify(data) : undefined
    });
    const body = await response.json();
    return { code: response.status, body };
  }
  async function claimDice(label, rolls) {
    const invitation = invite(db, { kind: 'any', label });
    const token = invitation.url.split('/').at(-1);
    const info = await call('/api/invites/' + token);
    assert.equal(info.code, 200);
    assert.equal(info.body.kind, 'any');
    const ch = await call('/api/invites/' + token + '/dice-options', 'POST', {});
    assert.equal(ch.code, 200);
    const seed = await scryptAsync(new TextEncoder().encode('pricklypair.dice.v1\n' + rolls),
      unb64(ch.body.salt), { N: 1 << 15, r: 8, p: 1, dkLen: 32 });
    try {
      const pub = b64(await getPublicKeyAsync(seed));
      const sig = b64(await signAsync(unb64(ch.body.challenge), seed));
      const bad = await call('/api/invites/' + token + '/dice-complete', 'POST',
        { salt: ch.body.salt, public_key: pub, signature: b64(new Uint8Array(64)) });
      assert.equal(bad.code, 403);
      const claimed = await call('/api/invites/' + token + '/dice-complete', 'POST',
        { salt: ch.body.salt, public_key: pub, signature: sig });
      assert.equal(claimed.code, 200);
      assert.equal(claimed.body.status, 'pending_owner_approval');
      const consumed = await call('/api/invites/' + token);
      assert.equal(consumed.code, 410);
      const factor = db.prepare('SELECT * FROM checkpoints WHERE id=?').get(claimed.body.checkpoint_id);
      assert.equal(factor.status, 'pending');
      assert.equal(factor.kind, 'dice');
      assert(!factor.public_key.includes(rolls));
      const cli = spawnSync(process.execPath, ['bin/pricklypair.js', 'approve', factor.id],
        { cwd: new URL('../', import.meta.url).pathname,
          env: { ...process.env, PRICKLYPAIR_HOME: temp }, encoding: 'utf8' });
      assert.equal(cli.status, 0, cli.stderr);
      assert.match(cli.stdout, /Activated dice checkpoint/);
      return { id: factor.id, seed };
    } catch (error) { seed.fill(0); throw error; }
  }
  try {
    const health = await call('/api/health');
    assert.equal(health.code, 200);
    assert.equal(health.body.webauthn_enrollment, true);
    const crossOrigin = await call('/api/health', 'GET', null, { Origin: 'https://untrusted-origin.example' });
    assert.equal(crossOrigin.code, 403);
    outcomes.local_worker_online = true;
    outcomes.cross_origin_denied = true;
    assert.equal(statSync(join(temp, 'worker.sqlite')).mode & 0o777, 0o600);

    // A fake registration cannot produce a physical checkpoint.
    const webInvite = invite(db, { kind: 'fido', label: 'hardware device' });
    const webToken = webInvite.url.split('/').at(-1);
    const webOptions = await call('/api/invites/' + webToken + '/options', 'POST', {});
    assert.equal(webOptions.code, 200);
    assert.equal(webOptions.body.rp.id, 'localhost');
    assert.equal(webOptions.body.authenticatorSelection.userVerification, 'required');
    const badWebAuthn = await call('/api/invites/' + webToken + '/complete', 'POST',
      { id: 'not-a-real-credential', response: {} });
    assert.notEqual(badWebAuthn.code, 200);
    outcomes.webauthn_options_created_for_real_origin = true;
    outcomes.fake_fido_registration_denied = true;

    const A = await claimDice('owner dice', '123456'.repeat(9));
    const B = await claimDice('recovery dice', '654321'.repeat(9));
    outcomes.two_real_ed25519_dice_checkpoints_approved_locally = true;

    const policy = { at_least: { k: 2, of: 'active' } };
    db.prepare('UPDATE worlds SET policy=?').run(JSON.stringify(policy));
    const request = createSession(db,
      { operation: 'authorize-demo', audience: 'remote-terminal', amount: '0' },
      'local-e2e', 300);
    const sid = request.id;
    const path = '/api/sessions/' + sid;
    const initial = await call(path);
    assert.equal(initial.body.status, 'pending');
    assert.equal(initial.body.checkpoints.length, 2);
    // Public invite/session metadata must be insufficient to authorize.
    assert.equal(initial.body.receipt, null);
    const noPermission = await call(path + '/dice-complete', 'POST',
      { checkpoint_id: A.id, signature: b64(new Uint8Array(64)) });
    assert.equal(noPermission.code, 403);
    const options = await call(path + '/dice-options', 'POST', {});
    assert.equal(options.code, 200);
    const proofA = b64(await signAsync(unb64(options.body.challenge), A.seed));
    const acceptedA = await call(path + '/dice-complete', 'POST',
      { checkpoint_id: A.id, signature: proofA });
    assert.equal(acceptedA.code, 200);
    assert.equal(acceptedA.body.status, 'pending_more_factors');
    assert.equal((await call(path)).body.status, 'pending');
    const replayA = await call(path + '/dice-complete', 'POST',
      { checkpoint_id: A.id, signature: proofA });
    assert.equal(replayA.code, 409);
    const proofB = b64(await signAsync(unb64(options.body.challenge), B.seed));
    const acceptedB = await call(path + '/dice-complete', 'POST',
      { checkpoint_id: B.id, signature: proofB });
    assert.equal(acceptedB.code, 200);
    assert.equal(acceptedB.body.status, 'authorized');
    assert.equal(acceptedB.body.receipt.checkpoint_ids.length, 2);
    const final = await call(path);
    assert.equal(final.body.status, 'authorized');
    const afterConsumption = await call(path + '/dice-complete', 'POST',
      { checkpoint_id: B.id, signature: proofB });
    assert.equal(afterConsumption.code, 410);
    outcomes.two_factor_real_ed25519_session_accepted = true;
    outcomes.copied_public_session_no_permission = true;
    outcomes.replay_rejected = true;
    outcomes.one_factor_denied = true;

    const expiry = createSession(db, { operation: 'expiring' }, 'test', 60);
    db.prepare('UPDATE sessions SET expires=? WHERE id=?').run(now()-1,expiry.id);
    assert.equal((await call('/api/sessions/'+expiry.id)).body.status, 'expired');
    assert.equal((await call('/api/sessions/'+expiry.id+'/dice-options','POST',{})).code,410);
    outcomes.expired_session_rejected = true;
    // Remote agent receives a delegation only after physical checkpoint approval.
    const keys=keygen(join(temp,'agent-alpha'));
    const scope={actions:['login'],resources:['service:example.org'],max_amount_cents:0};
    const nonce=b64(randomBytes(24));
    const issued_at=now();
    const requested={public_key:keys.signing_public_key,scope,audience:'service:example.org',
      ttl:3600,max_uses:2,nonce,issued_at};
    const requestedProof=signAction(keys.signing_private_file,{kind:'request-delegation',...requested});
    const grantRequest=await call('/api/agents/request','POST',{...requested,signature:requestedProof});
    assert.equal(grantRequest.code,200,JSON.stringify(grantRequest.body));
    const requestedSession=grantRequest.body.session_id;
    const approvalOptions=await call('/api/sessions/'+requestedSession+'/dice-options','POST',{});
    assert.equal(approvalOptions.code,200,JSON.stringify(approvalOptions.body));
    for(const [factor,seed] of [[A.id,A.seed],[B.id,B.seed]]){
      const signature=b64(await signAsync(unb64(approvalOptions.body.challenge),seed));
      const response=await call('/api/sessions/'+requestedSession+'/dice-complete','POST',
        {checkpoint_id:factor,signature});
      assert.equal(response.code,200,JSON.stringify(response.body));
    }
    const redeemNonce=b64(randomBytes(24)),redeemTime=now();
    const redeemPayload={kind:'redeem-delegation',request_id:grantRequest.body.request_id,
      session_id:requestedSession,nonce:redeemNonce,issued_at:redeemTime};
    const redeemed=await call('/api/agents/redeem','POST',{
      request_id:grantRequest.body.request_id,nonce:redeemNonce,issued_at:redeemTime,
      signature:signAction(keys.signing_private_file,redeemPayload)
    });
    assert.equal(redeemed.code,200,JSON.stringify(redeemed.body));
    assert.equal(redeemed.body.approved_via,'physical_checkpoint');
    const duplicateRedeem=await call('/api/agents/redeem','POST',{
      request_id:grantRequest.body.request_id,nonce:redeemNonce,issued_at:redeemTime,
      signature:signAction(keys.signing_private_file,redeemPayload)
    });
    assert.notEqual(duplicateRedeem.code,200);
    outcomes.remote_grant_physically_approved_and_single_redeem=true;
    const grantID=redeemed.body.id;
    const invoke=async (action,resource,nonce=b64(randomBytes(24)))=>{
      const payload={delegation_id:grantID,action,resource,nonce,issued_at:now(),
        amount_cents:0,audience:'service:example.org'};
      return call('/api/agents/invoke','POST',
        {payload,signature:signAction(keys.signing_private_file,payload)});
    };
    const signedLogin=await invoke('login','service:example.org');
    assert.equal(signedLogin.code,200,JSON.stringify(signedLogin.body));
    assert.equal(signedLogin.body.status,'authorized');
    assert.notEqual((await invoke('login','service:other.org')).code,200);
    assert.notEqual((await invoke('credential:export','service:example.org')).code,200);
    const repeatedNonce=b64(randomBytes(24));
    assert.equal((await invoke('login','service:example.org',repeatedNonce)).code,200);
    assert.notEqual((await invoke('login','service:example.org',repeatedNonce)).code,200);
    assert.notEqual((await invoke('login','service:example.org')).code,200);
    outcomes.agent_limited_to_scope_and_max_uses=true;
    outcomes.agent_replay_and_cross_resource_rejected=true;
    const direct=grant(db,{public_key:keys.signing_public_key,scope,
      audience:'service:example.org',ttl:3600,max_uses:10});
    assert.equal(listGrants(db).length,2);
    db.prepare('UPDATE delegations SET revoked=1 WHERE id=?').run(direct.id);
    const revokedPayload={delegation_id:direct.id,action:'login',
      resource:'service:example.org',nonce:b64(randomBytes(24)),issued_at:now(),
      amount_cents:0,audience:'service:example.org'};
    assert.notEqual((await call('/api/agents/invoke','POST',
      {payload:revokedPayload,signature:signAction(keys.signing_private_file,revokedPayload)})).code,200);
    outcomes.direct_admin_revocation_rejected=true;

    // Vault ciphertext stays local; an explicit export is encrypted to the agent.
    const phrase='fixture-only 50+ unbiased dice rolls 123456234561345612456123561234';
    assert.equal(initVault(db,phrase).status,'initialized');
    const fakeCredential={site:'service:example.org',username:'local-fixture',
      password:'DEMONSTRATION-SECRET-491327'};
    putVault(db,phrase,'example',fakeCredential);
    assert.deepEqual(getVault(db,phrase,'example'),fakeCredential);
    assert.equal(listVault(db,phrase).length,1);
    assert.throws(()=>getVault(db,'incorrect phrase with enough length','example'));
    const ciphertext=db.prepare('SELECT ciphertext FROM vault_items WHERE id=?').get('example').ciphertext;
    assert(!ciphertext.includes('DEMONSTRATION-SECRET'));
    const envelope=sealForAgent(fakeCredential,keys.encryption_public_key);
    const recovered=openAgentEnvelope(envelope,readFileSync(keys.encryption_private_file));
    assert.deepEqual(recovered,fakeCredential);
    outcomes.local_encrypted_vault_and_explicit_x25519_export=true;
    A.seed.fill(0); B.seed.fill(0);
    return { status: 'PASS', mode: 'REAL_HTTP_E2E_SOFTWARE_FACTORS',
      outcomes, checkpoint_count: 2, source: 'test/full-journey.test.mjs',
      note: 'WebAuthn options validated; no real hardware ceremony performed' };
  } finally {
    await new Promise(resolve => server.close(resolve));
    db.close();
    rmSync(temp, { recursive: true, force: true });
  }
}

test('complete self-hosted invitation to permission quorum journey', async () => {
  console.log(JSON.stringify(await runJourney(), null, 2));
});
