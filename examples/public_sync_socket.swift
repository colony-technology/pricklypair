// pricklypair | public-coordinate verifier socket
// Public synchronization bytes are publishable. Real Ed25519 assertions bind
// a fresh session and exact operation to nonexported token private keys.
// The physical tokens are emulated in-process. This is NOT FIDO/CTAP hardware.
import Foundation
import CryptoKit

enum Denied: Error {
    case reason(String)
}
func insist(_ condition: Bool, _ text: String) throws {
    if !condition { throw Denied.reason(text) }
}
func canonical(_ object: [String: Any]) throws -> Data {
    try JSONSerialization.data(withJSONObject: object, options: [.sortedKeys])
}
func digest(_ data: Data) -> String {
    SHA256.hash(data: data).map { String(format: "%02x", $0) }.joined()
}
func compact(_ o: [String: Any]) throws -> String {
    let data = try canonical(o)
    return String(data: data, encoding: .utf8)!
}

struct PublicCoordinate {
    let world: String
    let epoch: Int
    let policyHash: String
    let sourceHash: String
    let effectHash: String
    let audience: String
    let receiver: String
    let requestID: String
    let expiry: Int
    func projection() -> [String: Any] {
        return ["schema": "pricklypair.public-state.v1", "world": world,
                "epoch": epoch, "policy_hash": policyHash,
                "source_hash": sourceHash, "effect_hash": effectHash,
                "audience": audience, "receiver": receiver,
                "request_id": requestID, "expiry": expiry]
    }
    func bytes() throws -> Data { try canonical(projection()) }
    func challenge() throws -> Data { Data(SHA256.hash(data: try bytes())) }
}
struct SignatureWitness {
    let device: String
    let signature: Data
}
final class EmulatedFactor {
    let id: String
    private let key: Curve25519.Signing.PrivateKey
    var publicBytes: Data { key.publicKey.rawRepresentation }
    init(_ id: String) { self.id = id; key = Curve25519.Signing.PrivateKey() }
    func sign(_ challenge: Data, present: Bool, userConfirmedOperation: Bool)
        throws -> SignatureWitness {
        try insist(present && userConfirmedOperation, "physical authorization not supplied")
        return SignatureWitness(device: id, signature: try key.signature(for: challenge))
    }
}
struct RemoteVerifierSocket {
    let keys: [String: Data]
    let expectedWorld: String
    let expectedPolicyHash: String
    var spentSessions = Set<String>()
    // A service checks the presented receiver against its authenticated
    // session identity. This fixture models that binding as a string argument.
    mutating func accept(_ ticket: PublicCoordinate, receiver: String,
                         operationHash: String, witnesses: [SignatureWitness],
                         now: Int) throws -> String {
        try insist(ticket.world == expectedWorld, "wrong trust world")
        try insist(ticket.policyHash == expectedPolicyHash, "wrong policy epoch")
        try insist(ticket.epoch == 1, "bad key epoch")
        try insist(ticket.audience == "remote-login:fixture", "wrong audience")
        try insist(ticket.receiver == receiver, "wrong receiver session")
        try insist(ticket.effectHash == operationHash, "wrong effect")
        try insist(now < ticket.expiry, "expired")
        try insist(!spentSessions.contains(ticket.requestID), "replay")
        let challenge = try ticket.challenge()
        var valid = Set<String>()
        for witness in witnesses {
            try insist(valid.insert(witness.device).inserted, "duplicate device")
            guard let bytes = keys[witness.device],
                  let publicKey = try? Curve25519.Signing.PublicKey(rawRepresentation: bytes)
            else { throw Denied.reason("unregistered factor") }
            try insist(publicKey.isValidSignature(witness.signature, for: challenge),
                        "wrong device signature")
        }
        // This world requires owner + one independent physical factor.
        try insist(valid.contains("fido:owner") &&
                    (!valid.isDisjoint(with: Set(["fido:backup", "iphone:passkey"]))),
                    "insufficient physically independent approvals")
        spentSessions.insert(ticket.requestID)
        return digest(try ticket.bytes())
    }
}
func expectDenied(_ name: String, _ operation: () throws -> Void) throws {
    do {
        try operation()
        throw Denied.reason("unexpected acceptance: " + name)
    } catch Denied.reason(let value) {
        if value.hasPrefix("unexpected acceptance") { throw Denied.reason(value) }
    }
}
func execute() throws {
    let owner = EmulatedFactor("fido:owner")
    let backup = EmulatedFactor("fido:backup")
    let iphone = EmulatedFactor("iphone:passkey")
    let world = "world:identity-example"
    let policy = ["all": ["fido:owner", "any(fido:backup,iphone:passkey)"]]
    let policyHash = digest(try canonical(policy))
    let opHash = digest(Data("Login to requested remote account; session A".utf8))
    let coordinate = PublicCoordinate(world: world, epoch: 1, policyHash: policyHash,
        sourceHash: digest(Data("source:trusted-rp".utf8)), effectHash: opHash,
        audience: "remote-login:fixture", receiver: "session:mac:remote-A",
        requestID: "high-entropy-server-nonce:fixture-001", expiry: 2_000_000_000)
    let copy = try coordinate.bytes()       // Arbitrarily many byte-identical copies.
    let publicPublishedCopy = try coordinate.bytes()
    try insist(copy == publicPublishedCopy, "public copying changed the state")
    var socket = RemoteVerifierSocket(keys: [
         owner.id: owner.publicBytes, backup.id: backup.publicBytes,
         iphone.id: iphone.publicBytes],
         expectedWorld: world, expectedPolicyHash: policyHash)

    try expectDenied("public copy alone") {
        _ = try socket.accept(coordinate, receiver: coordinate.receiver,
                              operationHash: opHash, witnesses: [], now: 1_800_000_000)
    }
    try expectDenied("one factor insufficient") {
        let proof = try owner.sign(try coordinate.challenge(), present: true,
                                   userConfirmedOperation: true)
        _ = try socket.accept(coordinate, receiver: coordinate.receiver,
                              operationHash: opHash, witnesses: [proof], now: 1_800_000_000)
    }
    try expectDenied("other receiver cannot take a public coordinate") {
        _ = try socket.accept(coordinate, receiver: "session:nonconforming peer",
                              operationHash: opHash, witnesses: [], now: 1_800_000_000)
    }
    try expectDenied("wrong operation") {
        _ = try socket.accept(coordinate, receiver: coordinate.receiver,
               operationHash: "modified-effect", witnesses: [], now: 1_800_000_000)
    }
    try expectDenied("physical presence required") {
        _ = try owner.sign(try coordinate.challenge(), present: false,
                            userConfirmedOperation: true)
    }
    try expectDenied("explicit operation confirmation required") {
        _ = try owner.sign(try coordinate.challenge(), present: true,
                            userConfirmedOperation: false)
    }
    let ownerProof = try owner.sign(try coordinate.challenge(), present: true,
                                    userConfirmedOperation: true)
    let phoneProof = try iphone.sign(try coordinate.challenge(), present: true,
                                    userConfirmedOperation: true)
    try expectDenied("duplicate same device") {
        _ = try socket.accept(coordinate, receiver: coordinate.receiver,
           operationHash: opHash, witnesses: [ownerProof, ownerProof],
           now: 1_800_000_000)
    }
    let falseProof = try backup.sign(try coordinate.challenge(), present: true,
                                     userConfirmedOperation: true)
    let substituted = SignatureWitness(device: owner.id, signature: falseProof.signature)
    try expectDenied("wrong device identity signature") {
        _ = try socket.accept(coordinate, receiver: coordinate.receiver,
           operationHash: opHash, witnesses: [substituted, phoneProof],
           now: 1_800_000_000)
    }
    let altered = PublicCoordinate(world: world, epoch: 1, policyHash: policyHash,
        sourceHash: coordinate.sourceHash, effectHash: opHash,
        audience: coordinate.audience, receiver: coordinate.receiver,
        requestID: "different-challenge", expiry: coordinate.expiry)
    try expectDenied("wrong session challenge") {
        _ = try socket.accept(altered, receiver: coordinate.receiver,
           operationHash: opHash, witnesses: [ownerProof, phoneProof],
           now: 1_800_000_000)
    }
    try expectDenied("expired") {
        _ = try socket.accept(coordinate, receiver: coordinate.receiver,
           operationHash: opHash, witnesses: [ownerProof, phoneProof],
           now: 2_000_000_001)
    }
    let receipt = try socket.accept(coordinate, receiver: coordinate.receiver,
        operationHash: opHash, witnesses: [ownerProof, phoneProof],
        now: 1_800_000_000)
    try expectDenied("replay after consumed") {
        _ = try socket.accept(coordinate, receiver: coordinate.receiver,
          operationHash: opHash, witnesses: [ownerProof, phoneProof],
          now: 1_800_000_000)
    }
    let output: [String: Any] = [
        "status": "PASS", "mode": "REAL_ED25519_EMULATED_PHYSICAL_FACTORS",
        "public_coordinate_copy_identical": copy == publicPublishedCopy,
        "public_coordinate_bytes": copy.count,
        "private_keys_in_socket": 0,
        "valid_device_signatures": 2,
        "denied_cases": 11,
        "accepted_operation_digest": receipt,
        "no_actual_fido_hardware": true,
        "relay_attack_protection_depends_on_authenticated_receiver": true
    ]
    print(try compact(output))
}
try execute()
