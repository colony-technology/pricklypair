# pricklypair | Bitcoin wallet track and proposed standards path
Status: internal design, no BIP filed, no wallet compatibility or production keys claimed.

## No-consensus-change starting point

Bitcoin Taproot uses BIP 340 secp256k1 Schnorr signatures. A reviewed threshold signer can aggregate partial shares into a normal BIP-340 signature for an existing Taproot key path; network nodes see the ordinary signature. The spend has the usual on-chain conditions. **Any additional pricklypair approvals exist at the off-chain signer policy layer unless the wallet commits enforceable conditions on-chain.**

Existing standards:
- BIP 340 Schnorr: https://bitcoin.org/bip/340/
- BIP 327 MuSig2 for n-of-n aggregation: https://bitcoin.org/bip/327/
- BIP 373 PSBT MuSig2 fields: https://bitcoin.org/bip/373/
- RFC 9591 FROST threshold signing: https://www.rfc-editor.org/rfc/rfc9591.html
- PSBT BIP 174 and PSBTv2 BIP 370: https://bitcoin.org/bip/174/ and https://bitcoin.org/bip/370/

BIP 327 is n-of-n. FROST permits t-of-n, but a Bitcoin-compatible ciphersuite and complete DKG, nonce and PSBT interop need explicit implementations. Never silently reinterpret MuSig2 PSBT fields as FROST.

## Wallet application

Accept a PSBT byte buffer, wallet descriptor and policy set. Independently parse inputs (prevouts/amounts, scripts, sequences, network), outputs (addresses/scripts, amounts), change policy, permitted fee budget, sighash modes, and ordering. Select the registered tenant key group and epoch. The north view expresses intended recipients and limits; the south view is reconstructed by an independent PSBT decoder, not a copy of the north JSON. Both views must bind to the exact PSBT hash or standardized finalized signing digest. Signers inspect actual selected sighashes and separately authorize all outputs. On a valid quorum, return signed PSBT plus receipt; do not broadcast unless there is a separately authorized broadcast action.

Compatibility and safety gates: Bitcoin Core regtest and wallet PSBT fixtures; BIP-340 verification; descriptor key path; test vector coverage; funding and spend across restarts; fees, replacement and change; corrupted UTXO input; wrong network; unknown proprietary fields; PSBT merge and replay; independent same-tx parsing. No mainnet key migration until audited.

## Potential BIP

First establish an implementation and two independent wallet integrators. Then consider an *informational/application-level* BIP for **portable, canonical threshold-policy receipt envelopes** with PSBT binding, signer-group commitments, key epochs, policy identifier, intentional effect digest, signer acknowledgments and independent verification. This is an interop proposal, not a new Bitcoin consensus rule. Existing PSBT proprietary fields are an initial experimental transport; only standardize data that cannot be expressed cleanly in existing BIPs.

**Draft title:** pricklypair: Portable Threshold Signing Intent and Evidence for PSBT.
**Not filed.** A separate standards review must determine duplication with existing MuSig2/FROST/ChillDKG drafts and work with bitcoin-dev reviewers before choosing a BIP number.

## User experience

A person manages one visible identity/control surface across many Bitcoin wallets and role groups. Each wallet retains its own cryptographic key group and chain-bound policy; recovery is explicit and independent from a single online provider. Agents submit signing requests via one API and receive a signature and verifiable evidence.
