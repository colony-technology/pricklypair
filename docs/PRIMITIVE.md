# pricklypair | formal primitive

## Physical objective

A caller can obtain a cryptographic signature over an authorized message without a physical network air gap and without giving a complete private signing scalar to the API service or any individual signer. This security objective needs independent signer failure domains, threshold cryptography, authenticated requests, policies, nonce persistence, and an nonconforming peer budget below the signing threshold.

The research adds a **semantic seam**: agreement between a caller's description of what should happen and an independent decoder's description of what the signed bytes will actually do.

## The proven mirrored geometry

The winding research defines z(t) = tanh(c t / 2), involution M(z) = -z, and Möbius chart W(z) = (1+z)/(1-z). For ordinary non-pole coordinates, W(M(z)) = 1/W(z). In the extended projective plane, zero and infinity are exchanged. Its discrete two-sheet Hilbert ring satisfies C(2*4^k - 1 - j) = mu(C(j)). The mathematical proof is in the separately built Lean paper: https://doi.org/10.5281/zenodo.24417767 .

These identities are deterministic and publicly computable. Knowing one mirrored coordinate reveals the other. This is an **exact consistency representation**, not a secret channel or one-way function.

## A new joint-state signing contract

Let raw request bytes be b. Let an authorized caller assert intended effect I(b), and let independent decoder D(b) produce executable effect E(b). Let O be the defined observation vector required by policy: target, network, asset, amount, recipient, contract, method, byte digest, deployment hash, identity, expiry, counter.

Define quotient q_O(x) = [x] under equivalence x~y iff O(x)=O(y). The operation passes the seam if and only if:

1. Syntax and canonicalization are accepted by independent parsers and their input bytes are bound.
2. q_O(I(b)) = q_O(E(b)); all security-relevant effects are included in O.
3. The north and south chart witnesses agree by the involution and are bound to the same request hash.
4. Independent policies accept the canonical effect with the current signer epoch and replay counter.
5. At least t distinct private signing shares sign the same canonical message.

In symbols, A(b) = [q_O(I(b))=q_O(E(b))] AND P_N(b) AND P_S(b) AND Mirror(b) AND Quorum_t(b).

**The decisive engineering research question** is whether this construction catches intent/execution mismatches or source-drift failures that a plain threshold-signing flow misses. Benchmark with identical real signing algorithms and policy rules.

## Cryptographic signing

DKG distributes shares s_i=f(i) over a prime-order field without creating a durable assembled scalar. For uniformly random degree-(t-1) f, fewer than t shares give no information about an *a priori fixed* secret prior to publishing the public key. After public-key publication, hiding x additionally depends on discrete logarithm hardness. Standard FROST combines threshold partial Schnorr signatures so that zG = R + H(R,Y,m)Y; its secure real implementation must perform two-round nonce binding, authenticated DKG, local policy, share checking, unique sessions and persistent anti-replay.

Standard: https://www.rfc-editor.org/rfc/rfc9591.html . Use the Zcash Foundation's FROST code as a candidate reviewed implementation: https://github.com/ZcashFoundation/frost .

## Why the two charts matter

A signature alone answers whether a private key authorized particular bytes. A **semantic seam** answers whether the authorized bytes encode the intended operation, as witnessed by independent observers. It can detect a compromised coordinator swapping the recipient, token contract, build artifact, command or model endpoint **if** the decoders and policies are genuinely independent, the observation set includes all relevant effects, and signing nodes verify the seam themselves.

This is application-level authorization assurance. A nonconforming signing quorum, identical software bugs on both sides or an incorrect observation model can defeat it. Mirror geometry makes the correspondence regular and formally checkable; its standalone secrecy gain is zero.

## Riemann hypothesis adjudication

The 2026-11-21 independently reported RH proof is a mathematical milestone: https://math.mit.edu/~drew/grh/ . RH and Dirichlet statements can support bounded modulus selection and deterministic analytic estimates as separate work. They do not establish the entropy or hardness of a signature scheme; use standard reviewed cryptography for those properties. The visible mirror structure in the design is motivated by the user's geometry and independently testable, not asserted to be a physical long-range sensor.

## What to prove next

Formalize a minimal-adequate observation map for one application, such as an AI agent's signed transfer. Prove every executable effect is represented and the seam predicate implies equality of policy-relevant decoded effects. Supply two independently implemented decoders, run hostile re-encoding examples, measure false acceptance and rejection; then integrate an RFC 9591 implementation across real independent hosts.

Current results are restricted to the finite reference model and published geometric proof. A new cross-domain security theorem and deployment receipt are OPEN.
