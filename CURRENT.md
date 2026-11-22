# pricklypair | canonical product cursor

Date: 2026-11-21. Owner: colony engineering. Product spelling: **pricklypair**, lowercase throughout.
Repository: https://github.com/colony-technology/pricklypair. Public-source publication is the active release gate.
Developer source: ~/Developer/pricklypair. Canonical company website source: colony-technology/colony-technology, site/src/index.ts and site/public/pricklypair/.
Pricing decision: **$7 USD per month per operator, one product, no feature tiers**. Payment activation requires matching the **correct** colony Stripe account and a verified, source-bound self-hosted license receipt. An erroneous payment link created in a different Stripe account was disabled on 2026-11-21. No customer payment is attributed to that incident.

## Objective
Build a self-hosted universal authorization system with a public state coordinate, many factor/key combinations, and an agent-first CLI. A short-lived enrollment link lets a recipient attach a FIDO key, phone passkey or privately held dice-derived factor; the worker owner activates the new checkpoint. A request link shows exact intended operation and permission policy. Clients can request temporary authority or an explicitly scoped autonomous agent grant. Long-lived private factors remain on their original devices or in an operator-controlled encrypted vault. Copyable world/session references have no bearer authority on their own.

## Implemented and observed
- A self-hosted Node worker persists world metadata, one-use invitation claims, nonexportable WebAuthn registration public credentials, distinct-factor permissions, challenge-bound session approvals, replay state, and local authorization receipts.
- Browser client and CLI: init, worker, demo tunnel, invite, checkpoints, approve/revoke, request, policy, sessions, agent controls, encrypted vault controls.
- Human enrollment offers universal link with choice of FIDO, phone passkey and a dice-derived factor.
- HTTP test: full one-use dice enrollment, two independent Ed25519 signatures, physical checkpoint activation, 2-of-2 operation authorization, fake credential, origin mismatch, replay, expiry, limited delegated-agent authority, and local AES-GCM vault plus sealed X25519 export. PASS.
- Real browser simulation: Chromium virtual CTAP2 FIDO authenticator registration and WebAuthn assertion, with local owner CLI activation and operation authorization. PASS. **No physical FIDO key or iPhone exercised yet.**
- Mathematical experiments: mirror dual for 189 monotone access policies, quantum-sector compilation across those policies, 2-of-3 q=5 classical quantum state-vector simulation with 75 independence and 15 coherent reconstruction checks. PASS within stated models, not a field quantum protocol.
- Software distribution through colony website previously deployed as an isolated product-specific Cloudflare route. Canonical consolidation into the pre-existing colony-site worker is an active gate. Release version under preparation: 0.2.0.

## Security scope
The public coordination object may be copied freely because it contains no bearer grant. One-time enrollment invitation links are sensitive until claimed because they permit a recipient to propose a checkpoint. Device signatures require authenticated recipient binding, origin/issuer validation, freshness and replay protection. A signed live assertion or an actual password is not public coordination data. Current remote-access test fixtures and demo tunnels do not establish adversarial relay resistance. A passphrase or dice roll sequence is private authority and must not be published. Export of a reusable credential into an agent environment makes that credential copyable; operator approval and later rotation are distinct responsibilities.

The development worker holds no FIDO signing private key; its self-hosted vault is an experimental AES-256-GCM JSON store protected by an operator recovery phrase. Browser autofill, audited vault backup/recovery, standards-compliant passwordless logins to outside services, actual FIDO hardware tests, audited DKG/FROST, production Bitcoin signing and quantum hardware authorization remain open.

## Canonicalization requirements
1. Keep this repository as the authoritative publicly inspectable pricklypair source. Never commit credentials, Stripe account keys, private operator state, or local worker databases.
2. Add the product route and install assets to the **existing** colony-site source. Do not replace the original shell, existing site routes, checkout, mathematics engine or branding.
3. Retire the separate pricklypair Cloudflare route after the canonical site route has passed external readback, with a consistent public installer and archive SHA.
4. Preserve the worker as operator-controlled. The colony website distributes the software and documentation only.
5. Rebuild product from source and prove local install and end-to-end receipts, then exercise owner's hardware.

## Next cursor: pricklypair-006
Finish public repository and canonical website integration; check release 0.2.0 installer and archive from actual public URL; deliver an HTTPS worker invitation to the owner for physical FIDO + iPhone passkey + dice test. Confirm each accepted factor via CLI readback and one joint policy session. After that build an independently authenticated receiver session and the first external provider adapter. The owner-requested browser extensions for Chromium/Brave, Firefox and Safari are a separate concrete delivery track.

Commercial: $7/month flat; correct Stripe account and paid entitlement verification OPEN. No customer charge claimed.
