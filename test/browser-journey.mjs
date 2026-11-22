// pricklypair browser E2E with a Chromium virtual FIDO authenticator.
// No real physical hardware; exercises the real page, authenticator APIs,
// registration cryptography, owner approval, and operation authorization.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
import { openStore, initWorld, invite, createSession } from '../src/store.mjs';
import { createWorker } from '../src/server.mjs';

const playwrightPath = process.env.PRICKLYPAIR_PLAYWRIGHT_MODULE ||
  '/Users/justinmebes/Developer/colony-site/node_modules/playwright/index.mjs';
const { chromium } = await import('file://' + playwrightPath);
const root = mkdtempSync(join(tmpdir(), 'pricklypair-browser-'));
const db = openStore(root);
initWorld(db, 'browser e2e');
const server = createWorker({ db, host: 'localhost', port: 0 });
await once(server, 'listening');
const origin = 'http://localhost:' + server.address().port;
db.prepare('UPDATE worlds SET origin=?').run(origin);
let browser;
try {
  browser = await chromium.launch({
    executablePath: '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
    headless: true,
    args: ['--disable-features=AutofillEnableAccountWalletStorage']
  });
  const context = await browser.newContext();
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('WebAuthn.enable');
  await cdp.send('WebAuthn.addVirtualAuthenticator', {
    options: {
      protocol: 'ctap2', transport: 'usb', hasResidentKey: true,
      hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true
    }
  });
  const invitation = invite(db, { kind: 'any', label: 'virtual physical key', ttl: 900 });
  await page.goto(invitation.url);
  await page.getByRole('button', { name: 'FIDO security key' }).click();
  await page.getByRole('button', { name: 'Connect security key' }).click();
  await page.getByText('Checkpoint recorded').waitFor({timeout:30000});
  const record = db.prepare('SELECT * FROM checkpoints WHERE status=?').get('pending');
  assert(record);
  assert.equal(record.kind, 'fido');
  assert(record.credential_id);
  assert(record.public_key);
  const approved = spawnSync(process.execPath, ['bin/pricklypair.js','approve',record.id],
    { cwd: new URL('../',import.meta.url).pathname,
      env: {...process.env,PRICKLYPAIR_HOME:root},encoding:'utf8' });
  assert.equal(approved.status,0,approved.stderr);
  assert.equal(db.prepare('SELECT status FROM checkpoints WHERE id=?').get(record.id).status,'active');
  const request = createSession(db, {
    operation: 'remote-device-login', app: 'virtual browser fixture', intent: 'no assets'
  }, 'browser-e2e',300);
  await page.goto(request.url);
  await page.getByRole('button', { name: 'Approve with FIDO / passkey' }).click();
  await page.waitForTimeout(1800);
  console.log('AUTH_DEBUG', JSON.stringify({notice:await page.locator('#notice').innerText(), text:(await page.locator('#workspace').innerText()).slice(-1000),session:db.prepare('SELECT status FROM sessions WHERE id=?').get(request.id)}));
  await page.getByText('AUTHORIZED.', {exact:false}).waitFor({timeout:8000});
  const session = db.prepare('SELECT * FROM sessions WHERE id=?').get(request.id);
  assert.equal(session.status,'authorized');
  const used = db.prepare('SELECT count(*) as n FROM proofs WHERE session_id=?').get(request.id).n;
  assert.equal(used,1);
  console.log(JSON.stringify({status:'PASS',scope:'BROWSER_FIDO_VIRTUAL_AUTHENTICATOR_E2E',
    real_webauthn_registration_verified:true, real_webauthn_assertion_verified:true,
    exact_operation_authorized:true, owner_cli_approval_required:true,
    passkey_or_fido_hardware_physically_present:false,proof_count:used,
    receiver_origin:origin},null,2));
} finally {
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
  db.close();
  rmSync(root,{recursive:true,force:true});
}
