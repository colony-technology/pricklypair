# pricklypair | physical-root mirror gate | research candidate 002
Updated 2026-11-21. Status: new protocol composition and verified macOS CryptoKit fixture, **not** FIDO hardware, not a quantum protocol, not certified or deployed.

## What changes

The owner clarified the product root: a physical authenticator or several independent physical devices, with programmable combinations of authority. No reusable signing, recovery, or authorization secret is stored on the general-purpose workstation. The workstation is permitted to **request** an operation, never to recreate the human/device approval required by policy.

This is the primal split:

**request state** (untrusted, online, repeatable) | **authorization state** (physical, nonexportable by assumption, action-bound, expiring, revocable).

A single device can gate everything. Multiple devices can be distributed across owners, sites and purposes, with an arbitrary finite Boolean access graph. The system can have a single failure point by policy, or tolerate loss and compromise by a redundant policy. A physical FIDO credential is an *approval authenticator*, not automatically a Bitcoin signing key or a universal authenticator for all relying-party origins.

## The mathematical pair: authorization and its mirror

Let D be a finite set of independently identified devices. A monotone authorization rule is a Boolean map A: P(D) -> {0,1}, with S subset T and A(S)=1 implying A(T)=1. The family W of **minimal authorized device sets** is an antichain: no winning set strictly contains another.

Given a set S of unavailable devices, authorization is blocked if every W in the minimal winning family meets S. Its Boolean form is

    B(S) = 1 - A(D \\ S).

Define mirror operator M(A)(S) = 1 - A(D \\ S). Direct substitution gives M(M(A)) = A, an exact involution, assuming the same device universe D and policy epoch. Minimal blocking sets are hypergraph transversals of W.

This offers **two simultaneous invariants**: least devices an nonconforming peer must control to meet an approval rule; least devices whose loss makes an operation unavailable. Because both come from the same declared policy, independent clients can recompute both and catch policy configurations with weak security or poor recovery.

Example D={owner,a,b}, A=owner AND (a OR b). The minimal winning sets are {owner,a} and {owner,b}. The minimal blocking sets are {owner} and {a,b}. This policy needs at least two compromised identities to form an approval, yet losing the owner alone blocks everything. Add an independently guarded recovery branch to change the availability profile, acknowledging that the branch also changes the compromise model.

The algebra is an application of known monotone Boolean access structures and hypergraph duality. The **proposed new system primitive** is binding this dual to physically verified action-specific witnesses, a north/south semantic mirror, and a stateless verifier into one portable universal protocol. Naming a construction is not proof of cryptographic novelty; independence and performance claims require comparison with existing access-control and capability protocols.

## Action-bound physical proof

For exact raw operation bytes b, source statement source, intended effect I, independently decoded effect E, key group K, tenant T, relying audience R, policy version v, device roster epoch e, nonce n and expiry x, define

    h = H(domain || T || R || v || e || K || n || x ||
          H(b) || H(source) || O(I) || O(E)).

Require a complete observation O for all policy-relevant side effects and O(I)=O(E). A physical device d only approves this h after its own required local verification and presence checks, producing a standard signature sigma_d. The remote verifier sees only pubkey_d, sigma_d and non-secret metadata. The verifier checks h, expiry, nonce, RP/audience binding, policy, unique authenticators, recorded revocations, and the sufficient access structure.

**Required property under the defined threat model:** A workstation that holds no nonexportable device secret and cannot obtain an approved physical signing event cannot produce a fresh valid physical approval. This relies on the chosen signature's EUF-CMA assumption, hardware key extraction resistance, and a trustworthy local approval ceremony.

A public statement that no data on a workstation can ever be leaked would be false: a compromised device can expose requests, receipts and service sessions, or prompt an unaware user to approve an unintended action. A strictly hardware-only authority mode issues no reusable bearer token. An autonomous-agent mode can use very short-lived, audience-bound delegated authority only if an independent enforcement component holds and checks its authorization policy. Explicit delegation changes the security claim.

## Distinct physical tokens and nested rules

A policy can be any finite composition of AND, OR, k-of-n and predicates over action type, amount, origin, device integrity, time, epoch and signer/key group. The policy must name exact credential IDs, not just role labels; one device in two roles cannot satisfy a two-distinct-device threshold. Device-group rules and cryptographic money-signing thresholds are different functions.

For multiple key groups K1 ... Km, the whole request succeeds only if **every selected key group** has a valid signing path and the joint physical predicate passes, all over the same operation h. Failure in one group leaves the operation unconsumed. Multi-group authorization requires a transactional shared nonce and independently replayable receipt.

## Secure UX contract

The physical device must authorize the *same operation* that the human can understand. FIDO touch alone confirms user presence, not agreement with a displayed Bitcoin destination or transfer amount. Authenticators that cannot display full intent should be paired with an independent trusted display, a trusted transaction-confirmation application, or an explicit high-assurance second device. Bind the statement displayed to the signed challenge. If this is not possible, the system cannot claim transaction-content consent by the human.

A lost device is not a security incident equivalent to compromise. Enrollment, revocation and recovery need their own independently approved ceremonies. A 1-of-1 policy has a single availability failure point. A 2-of-3 policy survives one unavailable token; its compromise threshold remains 2 under an ideal signature/hardware model.

FIDO integration must follow W3C WebAuthn and FIDO CTAP2 contracts: relying party ID and origin, challenge, UV/UP indicators, attestation policy and supported transport. There is no general-purpose WebAuthn facility that makes an arbitrary FIDO key directly emit a Bitcoin BIP-340 signature. For Bitcoin, FIDO is an approval gate around a separately protected and reviewed Bitcoin-capable signer, or a specialized device actually supports the Bitcoin signing algorithm.

Sources: https://www.w3.org/TR/webauthn-3/ ; https://fidoalliance.org/specs/fido-v2.2-ps-20250714/fido-client-to-authenticator-protocol-v2.2-ps-20250714.html ; https://www.rfc-editor.org/rfc/rfc9591.html .

## Quantum research track

The owner's Nature paper, https://www.nature.com/articles/s41534-019-0186-3 , experimentally demonstrates light-matter entanglement across 50 km fibre; it does **not** implement a usable quantum authentication key, distributed signing or airgap removal.

Closer constructions include *Practical quantum tokens without quantum memories and experimental tests* (npj Quantum Information 2022, https://www.nature.com/articles/s41534-022-00524-4), *Uncloneable encryption from decoupling* (Nature Physics 2026, https://www.nature.com/articles/s41567-025-03154-7), and *Demonstration of quantum-digital payments* (Nature Communications 2023, https://www.nature.com/articles/s41467-023-39519-w). These suggest a **physics-root** adapter whose limited-use authority is constrained by quantum state cloning/monogamy rather than hardware extraction assumptions.

Research challenge: replace classical device signature witnesses with quantum-token verification transcripts meeting the same operation-bound, distinct-device access structure; derive a cheating bound for an nonconforming peer trying to satisfy two incompatible verification locations and joint policies. Explicitly account for losses, imperfect sources, quantum memory, classical authenticated communication and verifier collusion. No such theorem or field hardware evidence exists in this repo. No instantaneous action at a distance or faster-than-light signal is implied by entanglement.

## Observed receipt

`swift examples/physical_root_gate.swift` uses native macOS CryptoKit and real Ed25519 signatures from **in-process emulated physical tokens**. It reports PASS with four simulated devices, three valid device signatures over one challenge, two successful joint policy groups and nine rejection cases. The verification database holds public keys, policy and nonce state; token private keys remain inside the emulated-token objects. This is a rigorous functional fixture for message/signature/policy binding, not proof of physical key nonextractability.

Future acceptance: actually enroll two distinct certified authenticators, inspect their user-presence and user-verification flags, bind a real WebAuthn ceremony to exact source bytes and independently displayed intent; test a nonconforming client with valid sessions; then perform cross-host Bitcoin regtest and formalize the dual policy theorem in Lean. The next research implementations are documented in docs/PUBLIC-STATE.md and docs/QUANTUM-AUTHORITY.md. A quantum-access hardware experiment remains a separate physics track.
