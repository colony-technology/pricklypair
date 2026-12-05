# pricklypair | agent authority without credential copying
Date: 2026-11-21. Status: self-hosted CLI + HTTP prototype, verified with software factors; independent hardware and external-service adapters pending.

## Functional model

An operator selects a finite, explicit authority envelope for an agent. An enrolled physical checkpoint authorizes the delegation once. The agent's own Ed25519 public key is written into that approved operation. The worker stores that public key, policy, usage counter, expiry and revocation state. The agent keeps the matching private key in its own environment. Every use signs a *new* canonical request containing world ID, grant ID, exact requested operation, audience, environment claim, resource, amount, unique request ID and short expiration.

The worker verifies the signature, enforces policy, increments a usage counter atomically and returns a decision receipt. No master password, seed phrase, FIDO key or long-lived user credential is copied into the agent environment. A delegated agent signing key remains a private security asset, and must be protected or hardware-backed. The current CLI stores it locally in a mode-0600 PEM file.

This is a **bounded capability**. It can permit a single operation, a fixed number of operations, a limited window or persistent permission with expiry and explicit revocation. It can combine multiple predicates with finite all/any/at_least expressions. The initial reference implementation limits grants to one year and 1,000,000 uses to keep state bounded; it is not an unlimited eternal bearer grant.

## CLI route

Create the agent's own key in its environment:
`pricklypair agent-keygen --file ./agent.pem`
Send only `agent.pem.pub` to the operator.

The operator writes a closed conditional policy and generates a physical authorization request:

`pricklypair delegate --public-key "$(cat ./agent.pem.pub)" --rule ./rules.json --ttl 2592000 --max-uses 200`

The operator approves the returned temporary session through the registered FIDO, passkey or dice checkpoint. Once the physical session is authorized, the agent, from its own environment, executes:

`pricklypair agent-activate --key ./agent.pem --session https://WORKER/s/SESSION_ID`

The agent receives a grant ID. It writes a typed operation JSON file and invokes:

`pricklypair agent-act --key ./agent.pem --origin https://WORKER --grant GRANT_ID --action ./action.json`

The response is a self-hosted policy decision, including a digest of the exact action and its usage index. The operator can inspect `pricklypair grants` and immediately run `pricklypair grant-revoke GRANT_ID`.

No signup or centralized credential database. The worker can run on any operator-controlled compatible system with a stable HTTPS origin. Agents can run on independent machines, as long as they can reach the worker and safely hold their own signing key.

## Example institutional policy

```json
{
  "all": [
    { "operation_in": ["login", "read"] },
    { "audience_in": ["example.app"] },
    { "environment_in": ["agent:sandbox"] },
    { "resource_prefix": "account:" },
    { "amount_lte": 0 },
    { "time_before": 2000000000 }
  ]
}
```

The operation must have exactly the fields `operation`, `audience`, `resource`, `environment` and `amount_minor`. Values are compared to the closed policy. A rule may use `all`, `any` or `at_least` to express bounded finite conditions.

**Environment attribution caveat:** In this prototype, `environment` and `resource` are statements signed by the agent, not independently attested host state. Real machine-bound rules require device attestation, workload identity, service-side token exchange, or a trusted connector that verifies the resource. To make an institutional policy enforceable, the relying service must accept only a verified worker authorization result and must execute the *same operation* that was approved. The local decision receipt is not a signed third-party service credential.

## Agent-managed login

An agent can independently prepare a login operation under an already approved grant. The worker returns an authorization receipt. A service-specific adapter would then validate the receipt, origin, workload context and resource before issuing a session scoped to that service. Those adapters have not been built into this 0.2 prototype; the current worker itself does not log into third-party sites.

A long-lived, general-purpose session cookie would reintroduce a transferable bearer credential. Preferred adapters use sender-constrained, short-lived access tokens or a signed proxy operation bound to the agent key. A browser or legacy account may still require its own protocol and anti-phishing controls.

## Password manager and credential transfer

The universal CLI is the control plane for the intended full password-manager replacement: encrypted local credentials, strong password generation, autofill, TOTP, passkeys, recovery, history, device synchronization, controlled import and export, and agents. These features have distinct engineering gates; the current release implements checkpoint enrollment and scoped agent authorization but **not** a password vault or browser autofill.

There are two structurally distinct routes:

1. **Preferred:** a customer-owned credential broker uses the requested credential internally to perform the approved operation and returns only the service response. The agent does not receive a password or API key. The broker must have an authenticated service adapter that validates the source operation and enforces the exact policy. This avoids moving reusable secrets into the agent environment.
2. **Explicit export:** a person approves transfer of one credential to a particular agent-controlled recipient. A sealed envelope uses the recipient's authenticated encryption key, never a raw token in a public coordinate. Once the agent decrypts it, the credential can be copied and must be treated as leaked if its environment is compromised. That mode needs distinct audit, limits, expiry and revocation at the *target service*, not only at pricklypair.

The operator controls both modes. No implicit credential export occurs in the prototype.

## Threat model

An nonconforming peer who copies public session metadata cannot authorize without the required physical witness or private agent key. Once a grant is activated, compromise of that **agent key** permits use within its remaining scope until expiry or revocation. A compromised worker could issue dishonest receipts or change policy; real trust-independent verification requires signer attestations and auditable policy roots. A compromised target service has separate consequences.

Physical checkpoint approval, fresh signatures, permission policy and transport/source validation must form one complete verified journey. A URL or a local JSON receipt alone is not the security proof.

## Observed proof

The reproducible `test/agent-delegation.test.mjs` executed an HTTP worker with an actual Ed25519 signature path, an approved dice-derived owner checkpoint, a one-time grant activation, two independent signed agent actions and the following rejections: activation before approval, wrong key, duplicate activation, prohibited operation, wrong audience, declared wrong environment, replay, usage exhaustion and revoked grant. The worker stored only the public agent key.

The reference has no real FIDO hardware, no external app authentication, no independent host attestation and no production-grade security audit. It is the exact starting point for the cross-environment agent adapter and full password-manager roadmap.
