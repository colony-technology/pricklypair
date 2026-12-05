// pricklypair | physical-root authorization reference
// Runs on macOS with CryptoKit. Real Ed25519 signatures. Device isolation is
// EMULATED IN PROCESS: this is not a FIDO/CTAP/WebAuthn or hardware-security test.
import Foundation
import CryptoKit

enum GateError: Error, CustomStringConvertible {
    case rejected(String)
    var description: String {
        if case let .rejected(reason) = self { return reason }
        return "rejected"
    }
}
func require(_ yes: Bool, _ reason: String) throws {
    if !yes { throw GateError.rejected(reason) }
}
func sha256(_ data: Data) -> Data { Data(SHA256.hash(data: data)) }
func hex(_ data: Data) -> String { data.map { String(format: "%02x", $0) }.joined() }
func canonical(_ o: [String: Any]) throws -> Data {
    try JSONSerialization.data(withJSONObject: o, options: [.sortedKeys, .fragmentsAllowed])
}

// A secure token would keep privateKey behind hardware and its own presence
// check. The demo retains it in RAM only so this single-file fixture can run.
final class EmulatedPhysicalToken {
    let id: String
    private let privateKey: Curve25519.Signing.PrivateKey
    var publicKey: Data { privateKey.publicKey.rawRepresentation }
    init(_ id: String) { self.id = id; self.privateKey = .init() }
    func approve(_ challenge: Data, physicalPresence: Bool) throws -> Approval {
        try require(physicalPresence, "physical token was not activated")
        return Approval(tokenID: id, challenge: challenge,
                        signature: try privateKey.signature(for: challenge))
    }
}
struct Approval {
    let tokenID: String
    let challenge: Data
    let signature: Data
}

// Quorum is an access hypergraph. OR and AND are composable; atLeast requires
// distinct physical token identities. Multiple policies bind one action hash.
indirect enum Rule {
    case token(String), all([Rule]), any([Rule]), atLeast(Int, [Rule])
}
struct Group { let name: String; let policy: Rule }

func winningWitnesses(_ rule: Rule, _ approved: Set<String>) throws -> [Set<String>] {
    switch rule {
    case let .token(id): return approved.contains(id) ? [[id]] : []
    case let .any(rules):
        return try rules.flatMap { try winningWitnesses($0, approved) }
    case let .all(rules):
        var options: [Set<String>] = [Set<String>()]
        for rule in rules {
            let next = try winningWitnesses(rule, approved)
            options = options.flatMap { prior in next.map { prior.union($0) } }
            try require(options.count <= 4096, "policy proof bound exceeded")
        }
        return options
    case let .atLeast(k, rules):
        try require(k >= 1 && k <= rules.count && rules.count <= 64,
                    "invalid threshold")
        var state: [(Int, Set<String>)] = [(0, Set<String>())]
        for rule in rules {
            let choices = try winningWitnesses(rule, approved)
            var next = state
            for (count, prior) in state where count < k {
                for choice in choices where prior.isDisjoint(with: choice) {
                    next.append((count + 1, prior.union(choice)))
                }
            }
            try require(next.count <= 4096, "policy proof bound exceeded")
            state = next
        }
        return state.filter { $0.0 >= k }.map { $0.1 }
    }
}

struct Effect {
    let tenant: String
    let audience: String
    let operation: String
    let target: String
    let amount: Int
    let epoch: Int
    let nonce: String
    let expiresAt: Int
    let sourceDigest: String
    let decodedEffectDigest: String
    // Signed authorization is bound to all critical fields.
    func message() throws -> Data {
        try canonical([
            "domain": "pricklypair.physical-root.v1", "tenant": tenant,
            "audience": audience, "operation": operation, "target": target,
            "amount": amount, "epoch": epoch, "nonce": nonce,
            "expires": expiresAt, "source_sha256": sourceDigest,
            "decoded_effect_sha256": decodedEffectDigest
        ])
    }
    func challenge() throws -> Data { sha256(try message()) }
}
struct DeviceRegistry {
    var publicKeys: [String: Data]
    // This verifier holds public keys, policies, and replay state ONLY.
    var groups: [String: Group]
    var consumed: Set<String> = []

    mutating func verify(effect: Effect, expectedIntentDigest: String,
                         groups names: [String], approvals: [Approval],
                         now: Int) throws -> [String: Any] {
        try require(now < effect.expiresAt, "expired")
        try require(effect.epoch == 1, "unexpected epoch")
        try require(effect.decodedEffectDigest == expectedIntentDigest,
                    "intent/execution disagreement")
        try require(!names.isEmpty && Set(names).count == names.count,
                    "invalid group selection")
        let key = "\(effect.tenant)|\(effect.nonce)|\(effect.epoch)"
        try require(!consumed.contains(key), "replayed request")
        let challenge = try effect.challenge()
        var seen = Set<String>()
        for proof in approvals {
            try require(seen.insert(proof.tokenID).inserted,
                        "duplicate physical identity")
            guard let publicData = publicKeys[proof.tokenID],
                  let publicKey = try? Curve25519.Signing.PublicKey(rawRepresentation: publicData)
            else { throw GateError.rejected("unregistered device") }
            try require(proof.challenge == challenge, "challenge mismatch")
            try require(publicKey.isValidSignature(proof.signature, for: challenge),
                        "invalid physical proof")
        }
        var evidence: [String: [String]] = [:]
        for name in names {
            guard let group = groups[name] else {
                throw GateError.rejected("unknown key group")
            }
            let witnesses = try winningWitnesses(group.policy, seen)
            try require(!witnesses.isEmpty, "missing required physical authority: \(name)")
            evidence[name] = (witnesses.first ?? []).sorted()
        }
        consumed.insert(key)
        return ["status": "authorized", "groups": names, "device_witnesses": evidence,
                "challenge_sha256": hex(challenge), "secrets_in_verifier": 0]
    }
}

func mustReject(_ label: String, _ body: () throws -> Void) throws {
    do { try body(); throw GateError.rejected("failure gate accepted: \(label)") }
    catch let e as GateError {
        if e.description.hasPrefix("failure gate accepted:") { throw e }
    }
}
func run() throws {
    let owner = EmulatedPhysicalToken("physical:owner")
    let financeA = EmulatedPhysicalToken("physical:finance-a")
    let financeB = EmulatedPhysicalToken("physical:finance-b")
    let recovery = EmulatedPhysicalToken("physical:recovery")
    let tokens = [owner, financeA, financeB, recovery]
    let group1 = Group(name: "wallet", policy: .all([
        .token(owner.id),
        .atLeast(1, [.token(financeA.id), .token(financeB.id)])
    ]))
    let group2 = Group(name: "enterprise", policy: .atLeast(3, [
        .token(owner.id), .token(financeA.id), .token(recovery.id)
    ]))
    var verifier = DeviceRegistry(publicKeys: Dictionary(uniqueKeysWithValues:
        tokens.map { ($0.id, $0.publicKey) }),
        groups: ["wallet": group1, "enterprise": group2])
    let actual = ["destination": "bitcoin-regtest:fixture",
                  "amount_sats": "1200", "chain": "regtest"]
    let operationDigest = hex(sha256(try canonical(actual)))
    let request = Effect(tenant: "fixture", audience: "bitcoin:regtest",
        operation: "authorize-exact-psbt-effect", target: "bitcoin-regtest:fixture",
        amount: 1200, epoch: 1, nonce: "nonce-001", expiresAt: 2_000_000_000,
        sourceDigest: hex(sha256(Data("fixture-PSBT-raw-bytes".utf8))),
        decodedEffectDigest: operationDigest)
    let challenge = try request.challenge()
    let approveOwner = try owner.approve(challenge, physicalPresence: true)
    let approveFinance = try financeA.approve(challenge, physicalPresence: true)
    let approveRecovery = try recovery.approve(challenge, physicalPresence: true)
    try mustReject("single token missing quorum") {
        _ = try verifier.verify(effect: request, expectedIntentDigest: operationDigest,
                                groups: ["wallet"], approvals: [approveOwner], now: 1_800_000_000)
    }
    try mustReject("duplicate token cannot form quorum") {
        _ = try verifier.verify(effect: request, expectedIntentDigest: operationDigest,
                    groups: ["wallet"], approvals: [approveOwner, approveOwner], now: 1_800_000_000)
    }
    try mustReject("different operation bytes") {
        let changed = Effect(tenant: request.tenant, audience: request.audience,
             operation: request.operation, target: request.target, amount: 2000,
             epoch: request.epoch, nonce: request.nonce,
             expiresAt: request.expiresAt, sourceDigest: request.sourceDigest,
             decodedEffectDigest: request.decodedEffectDigest)
        _ = try verifier.verify(effect: changed, expectedIntentDigest: operationDigest,
             groups: ["wallet"], approvals: [approveOwner, approveFinance],
             now: 1_800_000_000)
    }
    try mustReject("nonconforming intent mismatch") {
        _ = try verifier.verify(effect: request, expectedIntentDigest: "changed-intent",
                                groups: ["wallet"], approvals: [approveOwner, approveFinance],
                                now: 1_800_000_000)
    }
    try mustReject("no physical activation") {
        _ = try owner.approve(challenge, physicalPresence: false)
    }
    try mustReject("policy second group unsatisfied") {
        _ = try verifier.verify(effect: request, expectedIntentDigest: operationDigest,
              groups: ["wallet", "enterprise"], approvals: [approveOwner, approveFinance],
              now: 1_800_000_000)
    }
    // Two groups are authorized under the *same* intent-bound challenge.
    let result = try verifier.verify(effect: request,
          expectedIntentDigest: operationDigest, groups: ["wallet", "enterprise"],
          approvals: [approveOwner, approveFinance, approveRecovery], now: 1_800_000_000)
    try mustReject("replay after approval") {
        _ = try verifier.verify(effect: request, expectedIntentDigest: operationDigest,
             groups: ["wallet", "enterprise"],
             approvals: [approveOwner, approveFinance, approveRecovery],
             now: 1_800_000_000)
    }
    // Wrong token's signature, even with a valid tokenID.
    let invalid = Approval(tokenID: owner.id, challenge: challenge,
                          signature: approveFinance.signature)
    var cleanVerifier = DeviceRegistry(publicKeys: verifier.publicKeys, groups: verifier.groups)
    try mustReject("signature invalid proof by another device") {
        _ = try cleanVerifier.verify(effect: request, expectedIntentDigest: operationDigest,
            groups: ["wallet"], approvals: [invalid, approveFinance], now: 1_800_000_000)
    }
    try mustReject("expired operation") {
        _ = try cleanVerifier.verify(effect: request, expectedIntentDigest: operationDigest,
            groups: ["wallet"], approvals: [approveOwner, approveFinance],
            now: 2_000_000_001)
    }
    let output: [String: Any] = [
       "status": "PASS", "scope": "REAL_ED25519_EMULATED_DEVICES",
       "device_count": tokens.count, "physical_key_exported_to_verifier": false,
       "authorization_groups": result["groups"] ?? [],
       "real_signatures_verified": 3, "negative_cases": 9,
       "receipt_sha256": result["challenge_sha256"] ?? "",
       "note": "No FIDO authenticator or actual hardware tested"
    ]
    let data = try canonical(output)
    print(String(data: data, encoding: .utf8)!)
}
try run()
