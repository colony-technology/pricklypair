# pricklypair | public exact state and witness socket | research candidate 003
Date: 2026-11-21. Status: candidate primitive; two executable classical reference journeys, no real FIDO devices, quantum link, or production API.

## 1. Owner objective

One universal coordinate can be published, copied, carried, synchronized and passed among any number of online machines. It indexes an **exact shared authorization world**. The machines carry no long-lived bearer secret merely by knowing that world. Authority resides in whichever independent private witnesses the world requires: FIDO key, device-bound passkey, several keys, independently governed signing participants, or carefully treated user-held high-entropy recovery material. A remote machine can request authority through a socket while the person retains and uses their authenticator wherever they are.

A public coordinate may safely be published on a website or social feed **only if it carries no capability to authorize**. A full signed live response, private passphrase, bearer cookie, recovery key, or authenticated session token is a different artifact and may be sensitive. Some metadata and usage correlations also require separate privacy decisions.

## 2. Mathematical construction

Let U be the set of possible operations, D the set of registered physical or other independent witness identities, P an explicit finite authorization policy, and e a versioned authority epoch.

Define a public world state
    S_pub = (world_id, P_hash, public_device_roster, epoch, protocol_schema).
It can be copied freely. Optionally distribute only a content-addressed projection:
    coord = H(domain || S_pub || scope || audience || operation_hash || nonce || expiry || receiving_session).
All authority-bearing details must be in the committed transcript, whether individually public or disclosed later to an authorized verifier.

A remote device first creates a session addressed to the intended service or recipient. The coordinator supplies a fresh nonce and the exact operation effect as interpreted by an independent parser. Each factor d must evaluate the actual operation under its own ceremony and sign a domain-separated statement:
    m = H(domain || S_pub || intent || parsed_effect || raw_bytes_hash ||
          audience || recipient_session || nonce || expiry).
If the policy requires a genuine human decision about amount or destination, the factor must offer a trusted mechanism to review that exact information; a touch-only FIDO key establishes presence, not semantic consent.

The verifier observes public keys, signed device assertions and authenticated metadata; it has **no private device signing keys**. The final allow predicate is:
    Allow(m, W) = [O(intent)=O(decoded_bytes)] AND
                  [valid, fresh and audience-bound proofs for unique factors W] AND
                  [P(W,m)=1] AND [not previously consumed(m)].
For multiple distinct cryptographic key groups, every group must independently satisfy its own authorization and execute an atomic transition.

An untrusted machine can relay the coordinate, request, and proof. It cannot synthesize a new device witness merely from the public coordinate, assuming the signature is unforgeable and keys cannot be extracted from the selected authenticators. If the verifier is fully compromised, additional independent participant checks are required. Full arbitrary API compromise and signed-capability leaks are distinct models.

### Mirror authorization/availability involution

For finite device set D, let A(S) be a monotone Boolean authorization predicate for available device set S. Define the **failure mirror**
    M(A)(L) = 1 - A(D \\ L)
where L is the set of lost or unavailable devices. M(M(A))=A exactly. This is Boolean duality, not a new claim of mathematical priority.

Minimal winning sets W are those authorized S containing no smaller authorized set. Minimal blocking sets are inclusion-minimal L with A(D \\ L)=0. Every minimal blocking L intersects every W, and the minimal blocking family is exactly the set of minimal transversals of W.

The same policy thus produces two independent operating envelopes: how many physical factors must collude to authorize; and which device losses interrupt recovery. It can be visualized with the winding research's involutive two-sheet structure but should never be mistaken for physical entanglement from that geometry alone.

**Executable mathematics:** `python3 research/dual_access_lattice.py` enumerates all nonconstant monotone policies for 1-4 factors, obtaining respectively 1, 4, 18, and 166 policies. Every case passed involution and minimal-transversal checks. Example owner AND (financeA OR financeB) gives winning sets {owner,A}, {owner,B} and minimal blocking sets {owner}, {A,B}.

## 3. Remote socket protocol

1. A remote workstation opens a session with its desired service. The actual relying-party origin and audience are authenticated and included in the context.
2. It receives a public coordinate, including the frozen operation digest, policy epoch, expected session recipient, fresh challenge and expiry.
3. The user sees the exact intended operation in a trusted verification surface on an iPhone, dedicated authenticator, or independently controlled signing device. A FIDO key attached to a local socket can be reached using a spec-compliant cross-device WebAuthn mechanism or a separate verified-device protocol, respecting RP ID/origin and user-presence rules.
4. The required factors produce fresh, session-bound evidence; the socket relays that evidence to its intended verifier over a channel that authenticates the receiver. Remote verifier checks all proofs and consumes the nonce atomically.
5. The service grants only the specific operation or a scoped short-lived session. If a persistent web session is issued, it becomes a new bearer security boundary and must be secured independently. In strict physical-root mode, every sensitive operation can require new factor proof rather than issuing broad reusable tokens.
6. A signed operation-specific receipt can be verified independently. Routine clients and the requesting workstation never hold the master key or hardware private keys.

**Important distinction:** Public coordinate bytes are safe to publish by construction. A signed response cannot simply be posted before use; a captured approval can be front-run or relayed unless the recipient session is authenticated and enforceably bound. The protocol must have a real transport/session mechanism; comparing public receiver strings alone in a local fixture is not authentication.

## 4. Many signer forms, each with its correct trust model

- A device-bound security key can be one required root. Hardware key isolation and user-presence controls are device-specific certified properties to verify.
- An iPhone passkey is a separately scoped WebAuthn credential. Depending on its implementation, a passkey can be device-bound or synchronized; do not assume a synced passkey is a nonexportable physical token.
- A die-generated phrase is a recovery/signing witness, **not public coordination data**. Publishing it can compromise any authority directly derived from it. Use a high-entropy witness and an appropriate protocol such as a reviewed augmented PAKE where password authentication is needed; never use raw or unsalted hash publication to claim non-leakage.
- Quantum-only hardware witness is a future interface whose non-clonability is potentially physical rather than computational. Its issuance, storage, refresh and verification need real quantum apparatus and a specific nonconforming peer theorem.
- A company may choose 1-of-1, 2-of-3, or nested policies such as (owner AND phone) OR (two independent recovery trustees AND expiry delay). Compromise and availability bounds change with that choice.

## 5. Explicit impossibility and security theorem targets

**Public-only impossibility:** if every input needed to authorize is in a freely copyable classical public transcript, an nonconforming peer with a copy can execute the same acceptance procedure. Thus some authorization witness must remain outside that transcript, or depend on a fresh interactive resource/constraint inaccessible to that nonconforming_peer. This is the core reason the public state and private witness must be different types.

**Candidate security theorem:** for a set of independent, nonexportable authenticators using an EUF-CMA secure signature scheme, distinct domain/session-bound challenges, complete effect decoding, correct policy enforcement and atomic nonce consumption, a network nonconforming peer holding only arbitrary public state coordinates cannot authorize a new session without forging at least one missing witness or obtaining authorized signing responses from enough authenticators.

Formal security would need compositional proof against chosen-message queries, nonconforming verifier sockets, adaptive corruption, compromised operating systems, relay races, phishing, credentials copied from synced devices, and implementation faults. The current reference fixtures do not establish this theorem.

## 6. The quantum research track

- Nature 2019 light-matter entanglement across 50 km: https://www.nature.com/articles/s41534-019-0186-3 . Establishes transmitted entanglement over long fibre; does not make long-distance communication instantaneous or authorize a remote signer.
- Practical quantum tokens without quantum memories: https://www.repository.cam.ac.uk/items/b4f3c30a-39db-46c2-bceb-833ae2f7a8bb . Gives a possible unclonable physical-witness direction under defined experimental assumptions.
- Unconditional Anonymous Quantum Tokens (2025): https://research.google/pubs/unconditional-anonymous-quantum-tokens/ . Classical verification features and security assumptions are relevant.
- Quantum cryptography integrating an optical quantum memory (2025): https://pmc.ncbi.nlm.nih.gov/articles/PMC12448085/ . Physical quantum money/token storage and operational error thresholds.
- Quantum spectral authentication (2026): https://www.nature.com/articles/s41598-026-68782-2 . An endpoint-presence quantum witness without disclosing the hidden state; assess its security model and practical equipment before adoption.

An unclonable quantum witness could slot into the same policy lattice if it yields an authenticated, fresh operation-specific acceptance result. A truly new quantum protocol must prove a cheating bound for two incompatible simultaneous requests and colluding verifier participants. The no-cloning theorem alone does not prove a reusable, infinitely concurrent credential. Entanglement requires classical communication for operational authorization; quantum no-signalling still applies.

## 7. Policy-to-quantum compilation and exact simulated share recovery

The candidate compilation `research/quantum_access_compiler.py` partitions any finite monotone permission graph's minimal authorized sets into intersecting quantum-compatible sectors, with the minimum number of sectors given by graph coloring of disjoint winning sets in this restricted compilation model. Executed over all 189 nonconstant policies with 1-4 factors. Distribution of minimum sector counts for 4 factors: 80 policies require 1 sector, 75 require 2, 10 require 3, and 1 requires 4. Boolean effect preservation passed for every policy and device subset.

`research/qss_2of3_f5.py` then evaluated the 2-of-3 branch as a real state-vector encoding over three 5-level registers. It verified 75 single-share information equations and 15 two-share reconstruction equations, plus random superposition recovery. No quantum hardware was used. The standard quantum sharing construction shows that compatible distributed access policies have a concrete quantum-state implementation route; it does not make a transferable, indefinite classical signed assertion intrinsically unclonable.

See `docs/QUANTUM-AUTHORITY.md`.

## 8. Observed executable receipts

`swift examples/public_sync_socket.swift` (macOS CryptoKit) returned:
- public synchronization bytes: 467; byte-identical published copy;
- 3 simulated token principals with two valid Ed25519 signatures required;
- 11 denied situations: public-only copy; incomplete quorum; wrong receiver; wrong effect; absence of physical presence; missing user confirmation; duplicate factor; factor-substitution invalid proof; wrong session challenge; expiration; replay;
- verifier contained zero private signing keys; one accepted operation-bound session;
- result `PASS`, accepted digest `cc08c82d5fe9af2968497c4f4914324507bdec9d90b22effc8b2cf7091ff3bb4`.

`swift examples/physical_root_gate.swift` returned PASS for four emulated devices, two joint approval groups, three valid Ed25519 device signatures and nine negative situations. Both use **real cryptographic signatures** in software; neither touches physical FIDO devices nor runs quantum experiments.

The public socket fixture models session authentication as a receiver string, and the factors model physical action with a Boolean. Both must be replaced with actual authenticated transport and hardware ceremonies before using this beyond a development sandbox.

## Next cursor | pricklypair-004

Build an actual local CTAP/WebAuthn cross-device demonstration with an unexported hardware key or a platform passkey. Independently check origin, RP ID, challenge, user-presence/verification flags, raw authenticator data and session binding. Relay a public coordinate to a remote workstation; verify copying it to another workstation grants no session and that a captured assertion cannot race a different receiver. Record the complete network and host boundary. Then bind a real Bitcoin regtest PSBT policy to the same ceremony; investigate a quantum token witness later as a separate experimentally verifiable track.
