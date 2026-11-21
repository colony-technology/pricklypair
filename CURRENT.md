# pricklypair | product and engineering cursor
Updated: 2026-11-21. Owner: colony principal engineering lane.
Repo: https://github.com/colony-technology/pricklypair (PRIVATE). Branch: main. Naming invariant: `pricklypair` is always lowercase across code, copy and receipts.

## Intent
Replace manual air-gap approval and fragmented credential workflows with one verifiable authorization interface spanning many key groups, nested human/agent/device permissions, Bitcoin, passkeys, password managers, legacy OTP, CI signing and infrastructure. Specify and measure the security model against existing online signing and credential products.

## Observed
- The private GitHub organization repository is created and locally cloned.
- Unifier quotient and Winding and Mirrored exact involution/reciprocal charts have separate Lean proofs. Mirror pairing alone is a public integrity representation, not key entropy.
- Previous MIRROR-SEAM-001 reference model recorded 450 toy 2-of-3 Schnorr signatures, 10,920 mirror checks and 363 share privacy counts in Chat sandbox; not a production library.
- New repo code `examples/authority_fabric.py`: 4 independent key groups, arbitrary finite nested approval graphs, 2 accepted single-key effects, 1 atomic two-key joint approval, distinct-person enforcement, 6 rejected adversarial inputs, 2,728 mirrored-index checks. Actual execution result: PASS, SHA-256 receipt digest 2eed82ec58b37f688510610f87c019b1e44f2a293200a2b7e3abc701762f751a. This reference performs no real signing.
- Standards and adapter map are in docs/SURFACES.md and docs/BITCOIN-BIP.md. Pricing and distribution candidates in docs/GO-TO-MARKET.md.

## Deployed
Private GitHub repository only. No public or production signing endpoint. No third-party services connected or credentials extracted. No funds or live authenticator operations.

## Accepted
Product name: pricklypair. Architecture: one identity/control plane over many independent key spaces, finite arbitrary permission graph, two-view semantic verification and cryptographic threshold signature bound to an auditable receipt. Product opportunity: unify workflows now involving separate airgap, credential and manual approval steps.

## Open
Implement production-reviewed secp256k1-compatible signing and authenticated DKG, per-signer strict policy verification, multiple independent hosts, independent raw PSBT decoder and deterministic parsing rules, key recovery, authenticator provider/CTAP APIs, WebAuthn browser integration, OTP and password-vault vendor permissions, failure injection, formal seam proof, operator economics and third-party audit. A new BIP is a draft candidate only.

## Next cursor pricklypair-002
Build an independently decoded Bitcoin Core regtest PSBT signing journey and an agent-facing single-call endpoint on top of a reviewed threshold signature implementation, with multiple key groups and a complete semantic authorization transcript. Compare against ordinary FROST and manual airgap flow. Require full byte-level receipt and negative-path evidence before claiming a security or time advantage. The same typed core must then serve a real WebAuthn adapter.

## Commercial
Primary counterfactual: air-gap workflow and password/approval fragmentation; existing online custody/IAM products are technology alternatives or integration partners. First buyers: agent platforms, Bitcoin wallet vendors, identity/password-manager vendors and CI/machine identity platforms. Suggested unlaunched prices: Free verifier, $49 Developer, $299 Team, $1,999 Platform and $5k+ Enterprise monthly. One million protected identities in 30 days is a partner-distribution stretch objective, not a booked customer forecast. No revenue or customer adoption observed.
