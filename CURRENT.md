# pricklypair | canonical product and mathematical research cursor
Updated: 2026-11-21. Owner: colony principal engineering. Product spelling: **pricklypair**, lowercase everywhere.
Private repo: https://github.com/colony-technology/pricklypair ; branch `main`. Mac source: `~/Developer/pricklypair`.

## Objective
A universal, public-state authority interface that lets people, agents and machines synchronize an exact operation from any network location. The public coordinate is freely copyable and never by itself grants access. An authenticated verifier socket requests fresh witnesses from one or many selected physical devices, passkeys, independent signing participants, or other supported proof factors. Every authorization checks intended versus actual effects, public world epoch, audience/receiver, independent policy graph and replay. Quantum research aims to replace some hardware extraction assumptions with experimentally checked unclonable distributed states.

## Observed source and executed evidence
- The GitHub organization repo is private and holds the full design and executable reference code.
- Exact winding/mirror involution and Unifier quotient results are available in separately published, compiled Lean research; mirror geometry is a **public exact consistency relation**, not a secret mechanism by itself.
- `examples/authority_fabric.py`: 4 distinct key groups, 2 individual authorizations, 1 atomic two-key group authorization, 6 negative cases, 2,728 exact ring involution comparisons. PASS. This file performs no cryptographic signing.
- `examples/physical_root_gate.swift`: CryptoKit Ed25519 signatures for 4 emulated tokens, 3 valid factor signatures, 2 joint policy groups and 9 negative cases. PASS. No physical authenticator used.
- `examples/public_sync_socket.swift`: one 467-byte public state coordinate copied identically; 2 actual Ed25519 device-signature checks and 11 denied adversarial requests, one authorized operation. The verifier carries zero private signing keys. PASS, operation digest `cc08c82d5fe9af2968497c4f4914324507bdec9d90b22effc8b2cf7091ff3bb4`. Device presence and receiver authentication are **simulated**.
- `research/dual_access_lattice.py`: exhaustive 189 nonconstant monotone access policies for device counts 1..4. Checks mirror dual involution, minimal outage hitting sets, no-cloning compatibility and mirror self-duality. PASS.
- `research/quantum_access_compiler.py`: exhaustive decomposition of the same 189 policies into minimum independently minted quantum-state sectors by exact disjoint-winner graph coloring. Every compiled truth table reproduces the original policy. PASS.
- `research/qss_2of3_f5.py`: classical simulation of a standard 2-of-3 quantum secret-sharing code over three five-level registers (complex dimension 125). All 75 single-share cross-state density checks, 15 two-share decoder basis checks and three arbitrary-superposition recoveries pass, with max numerical error below 3e-17. **No quantum hardware used.**
- The old chat note `research/MIRROR-SEAM-001.md` cites 450 toy signature events, 10,920 mirror comparisons and 363 small-field share-privacy checks. The corresponding standalone executable/receipt has **not been reproduced in this repository**, so those counts are historical research claims, not a checked-in acceptance proof.
- RH formal-proof certification and external replay were reported November 2026; RH is independent of this crypto/quantum security result.

## Mathematical primitive and constraints
For public world state S_pub and operation digest h, send a public coordinate binding policy, issuer, domain, audience, receiver, exact source/effect, session nonce and expiry. Authorization requires independently signed fresh, complete operation-bound witnesses. The same monotone permission graph A induces a mirror outage function M(A)(L)=1-A(D\\L), with M²=I and minimal outage sets the minimal hitting sets of the winning family.

When sharing a **single unknown quantum secret**, no two winning groups may be disjoint (quantum no-cloning). Partition the graph's minimal winners by coloring the graph where disjoint groups conflict. Each color class admits a quantum-compatible subpolicy and their OR reconstructs the original permission policy. Each quantum state sector must be **independently prepared**, never cloned. This compilation is original research integration, not a claim that the constituent no-cloning, graph-coloring or QSS theorems are new.

## Deployed
Private GitHub source only. All executables are local software research fixtures. No production signer API, FIDO/CTAP hardware verification, live cross-device session binding, quantum communication equipment, audited secret handling, production Bitcoin PSBT signing, filed BIP, paying users or live services.

## Acceptance boundaries
Public sync coordinates can be openly copied because they contain **no bearer grant**. Signed assertions and sessions can still be stolen or relayed if issued to an unauthenticated receiver. A FIDO tap confirms allowed presence, not necessarily trusted review of a human-readable transaction. A synced iPhone passkey and a device-bound FIDO key have different key-copy assumptions. A dice phrase is private authority, not public sync data. Quantum entanglement cannot send a message faster than light or create an infinite cloned set of unknown quantum states.

## Commercial
First distribution points: agent tool providers and wallets; next identity/passkey/password-manager integrations; then software deployment and infrastructure signers. Initial unlaunched tiers: free verifier/sandbox, $49 Developer, $299 Team, $1,999 Platform and $5k+ Enterprise per month. One million protected identities in one month is a distribution target, not observed customers.

## Current owner cursor: pricklypair-005
1. Formalize in Lean the dual access lattice and the graph-coloring sector decomposition with strict source/statement audit, extending the existing colony Winding/Unifier formal work.
2. Replace emulated physical factor and receiver label with **real WebAuthn/FIDO cross-device assertion and an authenticated session-binding protocol**. Demonstrate a remote client receives a copyable public state, the physical owner factor can authorize remotely, and a copied coordinate cannot authorize another session. Run adversarial first-use relay, stolen assertion, identity mismatch, expiry and recovery checks.
3. Bind the same world coordinate and policy graph to one Bitcoin Core **regtest PSBT** with fully independent exact-effect parsing, a reviewed threshold signer and independent signed receipts. Prior cursor `pricklypair-002` remains OPEN as this Bitcoin track.
4. Build/validate a tiny physical quantum witness experiment later with actual quantum apparatus. The F5 QSS is a correctly encoded simulator only. Specify a composable adversary model and benchmark vs the strongest real alternatives before claiming a novel cryptographic guarantee.

Working documents: `docs/PUBLIC-STATE.md`, `docs/PHYSICAL-ROOT.md`, `docs/QUANTUM-AUTHORITY.md`, `docs/SURFACES.md`, `docs/BITCOIN-BIP.md` and `docs/API.md`.
