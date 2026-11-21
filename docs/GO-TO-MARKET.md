# pricklypair | customer, pricing, and distribution program
Date: 2026-11-21. Research/pre-launch. Zero paid customers and zero production users verified.

## Primary job

Replace manual transfer of requests between isolated signing devices, human approval tools and credential managers with **one typed, independently checked authorization interface**. The economic counterfactual is time and error from manual air-gapped approval, credential fragmentation, and brittle agent-to-human workflow. Existing online MPC custody, KMS, authenticator and password-manager platforms remain substitutes, integrations and potential partners. Do not claim monopoly without empirical comparison.

## Buyer map

First integrators:
1. Agent platforms and tool vendors that need constrained machine actions with proof of exact intent.
2. Bitcoin wallet teams, treasury/custody providers and PSBT tools with painful offline approvals and complex recovery.
3. Password managers and enterprise IAM platforms that could embed our universal interface as a controlled extension.
4. CI/build systems and device identity providers needing multi-party approvals for high-impact operations.
5. Banks, fintechs and industrial platforms after protocol, legal and independent security qualification.

Individual end users are usually protected identities inside partner applications rather than direct contract customers. A million protected identities through a handful of OEM contracts is a different target from a million paying organizations. The latter would require enormous independently demonstrated distribution and operational capacity.

## Proposed USD commercial model (NOT LIVE)

- **Individual / offline verifier:** $0, local verification and low-value sandbox, no live value-bearing threshold signing promise.
- **Developer:** $49/month per organization for up to 10k authorized sign operations; $0.005 extra.
- **Team:** $299/month, up to 100k operations; $0.003 extra; configurable human/agent permissions and audit export.
- **Platform/OEM:** $1,999/month, up to 1m operations plus integration minimum; tiered overage by volume, dedicated tenant policies.
- **Enterprise/self-hosted:** from $5,000/month plus audited deployment and signer-infrastructure cost. One-time migrations/integrations priced separately.
- **Open verifier / common schemas:** published for independent verification with permission from owner. This private repository is not itself an open-source release.

Example **arithmetical scenarios, not forecasts**: 100 Developer organizations produce $4,900 monthly base; 20 Teams produce $5,980; 10 Platform contracts produce $19,990. Combined base $30,870/month before usage and cost. One million protected identities from 10 platforms averaging 100k each can produce as little as $19,990/month on the quoted platform base, not $49m in consumer subscriptions. Validate host, cryptographic ceremony, bandwidth and human support cost before adopting prices.

## Fastest defensible sequence

**Gate A:** stand up a zero-value agent and Bitcoin Core regtest demonstrator using a production-reviewed cryptographic library across 3 actual independent signing hosts; restore and revoke from different devices.
**Gate B:** a third-party parser finds at least one signed-operation mismatch that an ordinary threshold policy accepted, or establish what extra benefit the seam provides. Publish raw reproducible evidence.
**Gate C:** get three technical design partners to run adversarial pilots with zero real assets.
**Gate D:** first paid organization chooses a narrow controlled integration; record approval, agreement, stable operation and settled payment.
**Gate E:** distribute OEM SDK and local verifier via agents, wallet tooling and password-manager partner extensions. Count organizations, protected users, attempted actions, accepted actions and denial reasons in distinct metrics.

A 30-day target of one million protected identities is a *stretch scenario* gated on major distribution partners and actual activation evidence. It is not a sales forecast.

## Practical pitch

'Keep your existing wallets, devices and password managers. pricklypair gives each person or agent one call to request an operation. Independent signing participants verify the exact effect, check their permission graph, and return a standard signature plus a receipt anyone can check. Your security boundary becomes an independently operated cryptographic quorum, with the same interface across applications.'
