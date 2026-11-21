# pricklypair

**Naming invariant:** spell the product `pricklypair` in lowercase in all source, API surfaces, documentation and published copy.

Private product and research repository of **colony.technology**.

**One authorization interface for many separate keys, any finite permission graph, and many credential surfaces.** The experience is a single API request for humans, AI agents and infrastructure. Independent signers check the complete operation and policy before producing a standard per-protocol signature and a portable proof receipt.

## The primitive

**North:** an authorized caller describes what an operation must do.
**South:** an independent decoder derives what the exact operation bytes will do.
**Seam:** a retained observation boundary verifies north and south equivalence, mirrored chart consistency, policy approval, replay state and threshold signer authorization. Every signer checks the contract locally.

The current mathematical basis is the formally proved Unifier quotient and Winding and Mirrored involution. The mirror identity provides a public, exact consistency witness. Cryptographic isolation comes from reviewed threshold signature shares across independent systems, not from a hidden mirror coordinate.

Each tenant can register arbitrarily many separately scoped key groups. Nested policies combine all, any and t-of-n actors and signers; policies may require several key groups jointly. One visible identity can manage many RP-specific passkeys, wallets and roles without reusing one cryptographic secret across incompatible protocols.

**Threat-model objective:** replace physical air-gap procedures for a declared threshold-compromise model through continuously connected, independently governed signers. Legacy authenticator constraints, hardware user presence and third-party controls still apply.

## Repository

- [docs/PRIMITIVE.md](docs/PRIMITIVE.md): mirrored semantic seam and cryptographic separation
- [docs/PUBLIC-STATE.md](docs/PUBLIC-STATE.md): copyable public world coordinates, fresh physical witnesses and remote verifier sockets
- [docs/PHYSICAL-ROOT.md](docs/PHYSICAL-ROOT.md): physical factor rules, mirror failure dual, and session threat model
- [docs/QUANTUM-AUTHORITY.md](docs/QUANTUM-AUTHORITY.md): compiler for arbitrary permissions into no-cloning-compatible quantum sectors
- [docs/SURFACES.md](docs/SURFACES.md): agents, Bitcoin, passkeys/FIDO, password managers, TOTP, release signing and machine identity
- [docs/BITCOIN-BIP.md](docs/BITCOIN-BIP.md): Taproot/PSBT compatibility, signer rules and possible future BIP
- [docs/API.md](docs/API.md): versioned universal API (proposed, not deployed)
- [docs/THREAT-MODEL.md](docs/THREAT-MODEL.md): assumptions and adversarial gates
- [docs/MARKET.md](docs/MARKET.md): first-party competitor evidence and price anchors
- [docs/GO-TO-MARKET.md](docs/GO-TO-MARKET.md): buyers, offers and 30-day distribution gates
- [examples/authority_fabric.py](examples/authority_fabric.py): executable multi-key authority fixture
- [examples/public_sync_socket.swift](examples/public_sync_socket.swift): real Ed25519 signatures, public copyable state, emulated physical devices and an operation-bound remote session
- [examples/physical_root_gate.swift](examples/physical_root_gate.swift): real Ed25519 signature checks under several physical-device policies, with emulated hardware
- [research/dual_access_lattice.py](research/dual_access_lattice.py): exhaustive security/availability mirror over 189 monotone access structures
- [research/quantum_access_compiler.py](research/quantum_access_compiler.py): minimally partition policies into no-cloning-compatible quantum-state sectors
- [research/qss_2of3_f5.py](research/qss_2of3_f5.py): standard 2-of-3 quantum-state-sharing simulator, all single-share and decoder checks
- [research/MIRROR-SEAM-001.md](research/MIRROR-SEAM-001.md): prior finite model receipts and research lineage
- [CURRENT.md](CURRENT.md): verified status, owner and next cursor

## Observed reference execution

Run `python3 examples/authority_fabric.py`. The in-repository model passes 4 separate key groups, 2 individual authorizations, 1 atomic two-key authorization, 6 adversarial rejection cases, distinct-actor quorum enforcement and 2,728 exact mirror-index involution checks. It emits **no cryptographic signature**; signer approvals are simulated inputs. An earlier Chat research note described 450 toy finite-field signatures, but its executable and receipt were not reproduced in this repository; those historical numbers are excluded from the current acceptance record.

## Research receipt: public synchronization and quantum access

The new `public_sync_socket.swift` reference sends an identical 467-byte public coordinate to multiple hypothetical clients and verifies that no authorization follows from the coordinate itself. Fresh operation-bound Ed25519 device signatures allow an approved session; eleven invalid requests are rejected. Its hardware and receiver-channel identity are simulated and must be verified on real authenticators.

The quantum-permission compiler checked all 189 nonconstant monotone policies on up to four devices, providing a no-cloning-compatible decomposition. The q=5 2-of-3 quantum secret sharing state-vector simulator verified 75 single-share independence equations and 15 coherent decoder equations. This is conventional quantum secret sharing mathematics composed into a new product research design, with no quantum hardware yet.

## Product gate

A production version requires reviewed FROST/DKG or equivalent protocol-compatible threshold signing, independent signer hosts, raw transaction decoders with source-bound equality checks, secure hardware/OS integration where required, a recovery process, a full adversarial assessment, real signature verification and independent pilot acceptance.

Current status: **private research and executable reference; no live signing API, no certified security properties, no revenue, no customer installs.** This README is the source of truth for product scope. See CURRENT.md for the next cursor.
