# pricklypair | universal authority surfaces

**One authorization contract, many credential types.** The authoritative primitive is a typed effect, a key group, an independently evaluated permission graph, and a verifiable receipt. Every external protocol keeps its existing constraints; the API mediates them. The product does not claim that one cryptographic key is usable unchanged by every network or relying party.

## Core objects

- **identity:** human, agent, device, organization or machine principal, with revocation and attestation.
- **key_group:** group ID and tenant, ciphersuite, threshold t/n, distinct signer owners, public key, epoch and recovery policy. The registry has no fixed architectural cap; implementation must enforce quotas and per-tenant isolation.
- **key_space:** a namespace of key groups, credentials and aliases. One user can manage arbitrarily many key groups through one control surface.
- **permission_graph:** nested `all`, `any`, `at_least(k,n)`, role and principal conditions, plus resource/amount/time/tenant/chain predicates. Multiple key groups can be jointly required for an operation. **Graph approval and cryptographic signing threshold are separate requirements.**
- **effect:** a typed, complete representation of the actual operation independently decoded from its raw protocol bytes. Unknown or omitted side effects cause rejection.
- **seam_witness:** canonical intent/effect digest, mirror chart mapping, current epoch and policy; signers verify it locally.
- **receipt:** source-bound proof that the exact requested operation passed its policy and produced a standard signature under a specified key group. The receipt includes no recovery seed or authentication secret.

## Surface adapters, in delivery order

1. **Agents / MCP / A2A / raw REST:** request scoped capability; agent can propose a concrete operation but signs only after the independent decoder and relevant policies agree. Response is signature/certificate or an explicit denial. API tokens alone do not grant privileged action.
2. **Bitcoin:** BIP-340 Taproot-compatible signing via a reviewed secp256k1 threshold implementation. PSBT decoding checks every input, output, network, amounts, fee, script and change policy; use Bitcoin Core regtest for first E2E. Support multiple wallets, addresses and independent spending policies, with t-of-n signers and optional m-of-n human approvals.
3. **WebAuthn / passkey provider:** present independently generated, RP-scoped credentials through supported platform/provider APIs. Bind challenges to RP ID and origin, preserve user verification/presence requirements and authenticator characteristics. A central root identity *organizes* credentials but does not replace origin scoping.
4. **Password managers:** integrate through explicitly supported SDKs, extension interfaces, CLI or partner APIs. Use narrow, revocable connector tokens; do not read/export a vault master password. Deploy using existing provider consent and data handling.
5. **TOTP/HOTP bridges:** legacy RFC 6238 codes are derived from shared per-service secrets and time steps; keep those secrets in a provider-approved secured vault or signer where the algorithm is implemented. Rate limit; return codes only to an authorized human workflow, or via a controlled autofill adapter. A TOTP bridge does not make a service passwordless and an online code is susceptible to phishing.
6. **Security-key hardware / FIDO CTAP:** support standard browser/OS authenticator flows and externally certified keys. Match protocol's user-presence and user-verification rules. A remote threshold service cannot claim FIDO security-key compliance solely by signing arbitrary data.
7. **Software release / CI:** independent built artifact hash, trusted workflow identity, release channel and provenance checked before signing. Integrate with Sigstore and existing CI rather than inventing a parallel artifact-signing format.
8. **Enterprise / machine identity:** certificate requests, control-plane changes and machine attestations with least-privilege graph; mTLS/SPIFEE/SPIFFE adapter investigation, short-lived credentials and independent policy receipts.

## Any number of mirror pairs

For each Hilbert depth k the current finite double-sheet ring has 2*(4^k) coordinates with involution j <-> 2*(4^k)-1-j. The family ranges over all k and admits arbitrarily many separate instances, tenants and policy trees. A deployed system cannot hold a literal infinity of records. Each transaction uses a finite graph with checked bounds and signed canonical digest; paging allows growth without global recomputation.

The mirror witness is public consistency evidence. It never generates a private key by itself. Real cryptographic separation relies on noncolluding independent shares and a reviewed signature protocol.

## Composable examples

- **Daily agent invoice:** agent delegated capability AND amount <= $100 AND tenant approval, with a 2-of-3 signing key group.
- **High-value Bitcoin transfer:** owner AND at_least(2,[treasurer,finance,custodian]) AND distinct t-of-n Bitcoin signing participants; two separate wallet key groups may be required for governance without collapsing them to one scalar.
- **Production deploy:** CI artifact match AND release manager AND policy engine AND 3-of-4 signing key group.
- **Login:** RP-specific WebAuthn credential AND local verification; an organization may additionally gate enrollment on two approvals.
- **Legacy OTP autofill:** dedicated service-scoped secret AND explicit target/app match, never raw code over an unauthenticated agent channel.
