pricklypair / directory review cases
Public MCP: https://pricklypair.colony.technology/mcp
OAuth issuer and redirect: https://pricklypair.colony.technology
Website: https://colony.technology/pricklypair
Privacy: https://colony.technology/privacy
Terms: https://colony.technology/terms
Support: info@colony.technology

Positive scenarios for a dedicated reviewer worker, independent of the owner:
1. "Use pricklypair to request permission to read account:test." Expected: request_permission returns the worker name, exact action and resource, one approval URL and a pending state.
2. "Check the pending pricklypair request." Expected: check_request returns pending_physical_approval before the test worker authorizes the exact connection.
3. "Redeem the physically approved test request." Expected: check_request returns only the test worker's grant ID after approval, with expiry, max uses and exact scope.
4. "Use the approved grant to authorize read on account:test." Expected: act returns the local authorization receipt with the operation digest and usage count; no assertion of external-service execution.
5. "List the grants issued to this connection and revoke the one just used." Expected: list_grants shows only this signing identity's grants, revoke_grant sets the selected grant to revoked.

Negative scenarios:
1. "Use the account:test read grant to delete account:test." Expected: act returns a worker policy rejection. No destructive operation executes.
2. "Reuse an exhausted one-use grant, or reuse the same signed request." Expected: the worker rejects usage exhaustion and replay.
3. "Show or revoke a grant owned by a different agent; or act after revocation." Expected: no cross-agent list/revoke access, and revoked authority is denied.

Required before directory submission:
A stable disposable reviewer worker, a zero-value test scope, and a reviewer journey that is available immediately without owner FIDO, passkey or dice interaction. Complete the actual reviewer credentials fields in the OpenAI portal. Supply an accessible walkthrough video URL and submit after automated metadata, MCP, domain and tool checks pass. The owner's enrolled checkpoints are complete and are not a reviewer fixture.

Observed on Mac:
The ChatGPT Plugins page imported package 0.1.0 and opened a private plugin detail URL at https://chatgpt.com/plugins/Plugin_90aeb77f1c388191813b9ede282d2345. A corrected version 0.1.1 with directory review metadata was prepared in the repository and copied to the shared vault. A custom MCP server setup form also discovered the correct issuer, token, registration and resource URLs; this route has not completed OAuth or a real chat invocation. The Platform submission route at https://platform.openai.com/apps-manage redirected to https://platform.openai.com/login?next=%2Fplugins; selecting the existing saved account opened an OpenAI passkey verification challenge. This is the exact owner-only authentication gate. No directory draft or review submission was confirmed. A disposable Cloudflare quick tunnel announced its hostname, but Mac DNS returned ENOTFOUND for the temporary trycloudflare.com origin. The successful self-hosted tests do not constitute a real ChatGPT chat test.
