"""pricklypair | 2-of-3 quantum-secret-sharing simulation over F5.

Classical simulation of a 3-register, 5-level quantum system (125 complex
amplitudes). It checks exact polynomial-code indexing, erasure recovery,
single-share independence for ALL 25 computational-basis coherences, and
factorization after decoding any one erased share.

This code does NOT run on quantum hardware or generate quantum networking.
Reference: Cleve-Gottesman-Lo, Phys Rev Lett 83, 648 (1999).
"""
import json
import numpy as np

Q = 5
X = (1, 2, 3)  # Nonzero distinct evaluation points in F5.


def encode_basis(s: int) -> np.ndarray:
    tensor = np.zeros((Q, Q, Q), dtype=np.complex128)
    for a in range(Q):
        labels = tuple((s + a * x) % Q for x in X)
        tensor[labels] += 1 / np.sqrt(Q)
    assert abs(np.linalg.norm(tensor) - 1.0) < 1e-13
    return tensor


BASIS = [encode_basis(s) for s in range(Q)]


def encode(psi: np.ndarray) -> np.ndarray:
    return np.einsum("s,sijk->ijk", psi, np.stack(BASIS, axis=0))


def reduced_single_cross(s: int, sp: int, retained: int) -> np.ndarray:
    keep = [retained] + [i for i in range(3) if i != retained]
    left = np.transpose(BASIS[s], keep).reshape(Q, Q*Q)
    right = np.transpose(BASIS[sp], keep).reshape(Q, Q*Q)
    return left @ right.conj().T


def recover_to_decoupled_state(encoded: np.ndarray, missing: int) -> np.ndarray:
    """Permute two accessible qudits to (secret, EPR register)."""
    have = [i for i in range(3) if i != missing]
    i, j = have
    xi, xj, xk = X[i], X[j], X[missing]
    invdiff = pow((xj - xi) % Q, -1, Q)
    output = np.zeros((Q, Q, Q), dtype=np.complex128)
    for indices in np.ndindex((Q, Q, Q)):
        yi, yj, lost_value = indices[i], indices[j], indices[missing]
        slope = ((yj - yi) * invdiff) % Q
        secret = (yi - xi * slope) % Q
        other_half = (secret + xk * slope) % Q
        output[secret, other_half, lost_value] += encoded[indices]
    return output


def target_decoded(psi: np.ndarray) -> np.ndarray:
    target = np.zeros((Q, Q, Q), dtype=np.complex128)
    for s in range(Q):
        for u in range(Q):
            target[s, u, u] = psi[s] / np.sqrt(Q)
    return target


def run() -> dict:
    tolerance = 1e-12
    overlap = np.array([[np.vdot(BASIS[i], BASIS[j])
                         for j in range(Q)] for i in range(Q)])
    isometry_error = float(np.max(np.abs(overlap - np.eye(Q))))
    assert isometry_error < tolerance

    unauthorized_error = 0.0
    independent_cross_checks = 0
    for missing in range(3):
        for s in range(Q):
            for sp in range(Q):
                reduced = reduced_single_cross(s, sp, missing)
                target = (np.eye(Q) / Q if s == sp else np.zeros((Q,Q)))
                error = float(np.max(np.abs(reduced - target)))
                unauthorized_error = max(unauthorized_error, error)
                assert error < tolerance
                independent_cross_checks += 1

    # Proving the basis relation implies the result for every quantum
    # superposition by linearity, including arbitrary unknown phases.
    decoder_basis_error = 0.0
    decoder_basis_checks = 0
    for missing in range(3):
        for s in range(Q):
            vector = np.zeros(Q, dtype=np.complex128)
            vector[s] = 1
            decoded = recover_to_decoupled_state(BASIS[s], missing)
            expected = target_decoded(vector)
            error = float(np.max(np.abs(decoded - expected)))
            decoder_basis_error = max(decoder_basis_error, error)
            assert error < tolerance
            decoder_basis_checks += 1

    rng = np.random.default_rng(20261121)
    arbitrary = rng.standard_normal(Q) + 1j * rng.standard_normal(Q)
    arbitrary /= np.linalg.norm(arbitrary)
    max_random_error = 0.0
    for missing in range(3):
        error = float(np.max(np.abs(
            recover_to_decoupled_state(encode(arbitrary), missing) -
            target_decoded(arbitrary))))
        max_random_error = max(max_random_error, error)
        assert error < tolerance

    return {
        "status": "PASS", "scope": "CLASSICAL_STATE_VECTOR_SIMULATION",
        "state_dimension": 125,
        "quantum_register_count": 3, "local_dimension_each": Q,
        "threshold": "2-of-3",
        "unknown_secret_dimension": Q,
        "isometry_max_error": isometry_error,
        "single_share_information_cross_checks": independent_cross_checks,
        "single_share_independence_max_error": unauthorized_error,
        "two_share_decoder_basis_checks": decoder_basis_checks,
        "two_share_decoder_max_error": decoder_basis_error,
        "random_superposition_decoder_max_error": max_random_error,
        "qubit_equivalent_per_qudit": float(np.log2(Q)),
        "hardware_run": False,
        "note": "Exact finite-field index map with floating quantum amplitudes"
    }


if __name__ == "__main__":
    print(json.dumps(run(), indent=2, sort_keys=True))
