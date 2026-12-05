# pricklypair | security model and acceptance gates

## Assets

Share material s_i; nonces and precomputed nonce state; signer policy; signed operation bytes; requester identity and entitlement; monotonic epoch/replay state; transcript and audit receipt; external attestation roots where used.

## Nonconforming peers

A single nonconforming coordinator with full API control; t-1 compromised participants; hostile transport and delayed or repeated messages; malformed request encodings; compromised transaction builder; parser bugs; signer crashes, lost state, nonconforming DKG contributions; service denial and forced rollback.

## Boundary

The default 2-of-3 model tolerates one compromised share for unforgeability, subject to the reviewed signature suite and correct independent signers. Two compromised shares can jointly authorize signatures. The independent semantic decoder mitigates a compromised request builder only when it checks all meaningful side effects. Public mirrored coordinates cannot hide secret material. An authenticated API and threshold signature do not confer a hardware certification level or regulatory compliance.

## Required real-world checks

1. Run a reviewed FROST ciphersuite and authentic dealerless DKG across separately administered hosts.
2. Verify exact transaction encoding under two independent implementations and freeze the observation contract.
3. Bind tenant/domain, exact byte digest, effect digest, chain or host, policy version, key epoch, signer roster, counter and expiry to every partial and receipt.
4. Crash and restart each node after nonce allocation, commitment, partial generation and completion; prove no nonce/session reuse.
5. Demonstrate nonconforming coordinator changes, stale approval, duplicate requests, rollback, wrong chain, signed-byte substitution, mismatched signer sets, corrupted DKG shares and revoked principals are rejected.
6. Test quorum availability under one offline node; implement sealed backup and independent recovery, separate from normal signing policy.
7. Independent red-team review, side-channel and randomness review, library version pinning, key management audit, logs that contain no secrets.
8. Compare plain FROST versus mirror-seam FROST using identical workloads. Count caught mismatches, CPU, memory, latency, bandwidth and operational burden.

No unattended value-bearing signing before completing these gates. An opt-in sandbox with zero-value keys is a separate acceptable distribution route.
