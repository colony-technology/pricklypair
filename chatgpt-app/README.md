# pricklypair ChatGPT plugin

Remote MCP server with OAuth 2.1, Dynamic Client Registration and Streamable HTTP. Own Cloudflare Worker: `pricklypair-chatgpt`. Public endpoint: `https://pricklypair.colony.technology/mcp`.

Deployed Cloudflare version `4e575134-87e0-4f54-9314-14e57c3e4266` was observed live on 22 November 2026. OAuth issuer, DCR, PKCE discovery, bearer challenge, protected-resource metadata, terminal page, same-origin terminal script and canonical Space Mono font were checked at the public domain. A private ChatGPT plugin entry was imported at https://chatgpt.com/plugins/Plugin_90aeb77f1c388191813b9ede282d2345 from package version 0.1.0. The corrected 0.1.1 package includes the support URL, a directory-length subtitle, and exactly five positive and three negative review cases. A real ChatGPT OAuth tool invocation and public directory submission remain open. The OpenAI Platform submission route redirected to an existing-account passkey challenge, an owner-only authentication gate. See `REVIEW.md` for the measured boundary and reviewer cases.

Five tools: `request_permission`, `check_request`, `act`, `list_grants`, `revoke_grant`.

Each ChatGPT OAuth connection generates a distinct Ed25519 agent identity and asks a person to approve the `connect` operation on their own self-hosted worker. Further delegated operations require new checkpoint approval. Only the worker origin and agent signing identity are retained by the OAuth provider. Grant records, factor details and authorization sessions remain on the person's own worker. Actual third-party service actions require a distinct verified adapter; `act` returns a local authorization receipt.

Run `npm test` in this folder. The integration test invokes the installed pricklypair CLI to initialize a temporary world and generates a fresh software dice checkpoint. It never opens the owner's live worker or hardware.

For deployment, create an `OAUTH_KV` namespace in the intended Cloudflare account, replace the namespace ID in `wrangler.jsonc`, then deploy `pricklypair-chatgpt` through the authorized Cloudflare account and confirm DNS. The existing `colony-site` Worker must remain unchanged. The OAuth provider library handles DCR, PKCE, signed issuer identification, resource-specific access tokens and refresh credentials.

Prepare a clean plugin ZIP containing only `plugin.json`, `mcp.json`, `assets/icon.svg`, and `assets/logo.png`. Do not put private keys, developer settings, Cloudflare tokens, temporary databases, or worker source in the public submission package.

One practical integration note: a ChatGPT connection must be able to reach each person's worker over its independently authenticated HTTPS origin. Browser approval stays on that worker. A local-only worker needs the person's own secure public tunnel.

Public mathematics and tools: `npx speedrunpapi`, colony.technology.
