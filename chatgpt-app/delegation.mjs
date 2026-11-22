// Browser/Workers-compatible signed delegation client. No operator factor is read or copied.
const enc = new TextEncoder();
const context = 'pricklypair.agent.proof.v1';
export const canonical = x => JSON.stringify(sort(x));
function sort(x) {
  return Array.isArray(x) ? x.map(sort) : x && typeof x === 'object'
    ? Object.fromEntries(Object.entries(x).sort(([a],[b])=>a.localeCompare(b,'en')).map(([k,v])=>[k,sort(v)]))
    : x;
}
export const b64 = bytes => {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let s=''; for (const n of arr) s+=String.fromCharCode(n);
  return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
};
export const unb64 = text => Uint8Array.from(atob(text.replace(/-/g,'+').replace(/_/g,'/')), c=>c.charCodeAt(0));
export const nonce = () => b64(crypto.getRandomValues(new Uint8Array(24)));
export const now = () => Math.floor(Date.now()/1000);
export function normalizeOrigin(origin, {allowLocal=false}={}) {
  const u = new URL(origin);
  if (u.username || u.password || u.pathname!=='/' || u.search || u.hash ||
      !((u.protocol==='https:' && u.port==='') ||
        (allowLocal && u.protocol==='http:' && ['localhost','127.0.0.1'].includes(u.hostname))))
    throw Error('Use the worker HTTPS origin, with no path, credentials or query');
  if (u.hostname==='localhost' || /^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(u.hostname))
    if (!allowLocal) throw Error('A public worker origin is required');
  return u.origin;
}
export async function newIdentity() {
  const keys = await crypto.subtle.generateKey('Ed25519', true, ['sign','verify']);
  return {private_key:b64(await crypto.subtle.exportKey('pkcs8',keys.privateKey)),
    public_key:b64(await crypto.subtle.exportKey('spki',keys.publicKey))};
}
export async function signPayload(private_key,payload) {
  const key=await crypto.subtle.importKey('pkcs8',unb64(private_key),'Ed25519',false,['sign']);
  const signature=await crypto.subtle.sign('Ed25519',key,enc.encode(context+'\n'+canonical(payload)));
  return b64(signature);
}
export async function workerPost(origin,path,body,{allowLocal=false,fetcher=fetch}={}) {
  const base=normalizeOrigin(origin,{allowLocal});
  if (!/^\/api\/agents\/(request|redeem|invoke|grants|revoke)$/.test(path))
    throw Error('Unrecognized pricklypair agent route');
  const response=await fetcher(base+path,{method:'POST',redirect:'manual',
    headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(body),
    signal:AbortSignal.timeout(10000)});
  if (!response.ok) {
    let reason='Worker rejected request';
    try { const data=await response.json(); reason=String(data.error||reason).slice(0,250); } catch {}
    throw Error('pricklypair worker '+response.status+': '+reason);
  }
  return await response.json();
}
export async function requestGrant(origin,identity,{actions,resources,max_amount_cents=0,ttl=3600,max_uses=1},opts) {
  if (!Array.isArray(actions)||!actions.length||!Array.isArray(resources)||!resources.length)
    throw Error('An exact action and resource are required');
  const input={public_key:identity.public_key,scope:{actions,resources,max_amount_cents},
    audience:'pricklypair-chatgpt',ttl,max_uses,nonce:nonce(),issued_at:now()};
  return workerPost(origin,'/api/agents/request',
    {...input,signature:await signPayload(identity.private_key,{kind:'request-delegation',...input})},opts);
}
export async function redeemGrant(origin,identity,request_id,session_id,opts) {
  const payload={kind:'redeem-delegation',request_id,session_id,nonce:nonce(),issued_at:now()};
  return workerPost(origin,'/api/agents/redeem',{request_id,nonce:payload.nonce,
    issued_at:payload.issued_at,signature:await signPayload(identity.private_key,payload)},opts);
}
export async function invokeGrant(origin,identity,delegation_id,{action,resource,amount_cents=0},opts) {
  if (typeof action!=='string'||!action||typeof resource!=='string'||!resource)
    throw Error('An exact action and resource are required');
  const payload={delegation_id,action,resource,nonce:nonce(),issued_at:now(),
    amount_cents,audience:'pricklypair-chatgpt'};
  return workerPost(origin,'/api/agents/invoke',
    {payload,signature:await signPayload(identity.private_key,payload)},opts);
}
export async function listOwnedGrants(origin,identity,opts) {
  const payload={kind:'list-agent-grants',public_key:identity.public_key,nonce:nonce(),issued_at:now()};
  return workerPost(origin,'/api/agents/grants',{...payload,
    signature:await signPayload(identity.private_key,payload)},opts);
}
export async function revokeOwnedGrant(origin,identity,delegation_id,opts) {
  const payload={kind:'revoke-agent-grant',public_key:identity.public_key,delegation_id,nonce:nonce(),issued_at:now()};
  return workerPost(origin,'/api/agents/revoke',{...payload,
    signature:await signPayload(identity.private_key,payload)},opts);
}
