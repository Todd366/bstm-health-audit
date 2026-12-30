# ELOS integration contract

This document records the deployment contract for the Health Audit to ELOS write integration. It contains no secrets.

## Producer

Health Audit sends a server-side POST request to the ELOS `/api/receive-audit` endpoint.

Supported endpoint environment variables, in precedence order:

1. `ELOS_ENDPOINT`
2. `ELOS_API_URL`
3. The server-owned production endpoint fallback in `lib/elosExport.ts`

The producer requires a server-only `ELOS_INGEST_KEY` of at least 32 characters. The selected destination must use HTTPS, and the producer refuses redirects. `NEXT_PUBLIC_ELOS_ENDPOINT` is not used because it is public configuration and must not determine where a server-side secret is sent. If it is missing or too short, the producer does not make the network request and reports the export as not completed. When configured, it sends the exact key in the `x-elos-api-key` header. Never expose this key through browser code or a `NEXT_PUBLIC_*` variable.

## Receiver

The ELOS security branch `security/fail-closed-ingestion` changes `api/_lib/auth.js` to fail closed:
- HTTP 503 when the server key is missing or shorter than 32 characters.
- HTTP 401 when the request header is missing or incorrect.
- Success only when the header matches the configured secret using a timing-safe comparison.

The ELOS branch also updates CORS preflight to permit the `x-elos-api-key` header.

## Required coordinated deployment

1. Inventory every ELOS write producer and verify its server-side header support.
2. Generate a high-entropy secret in a deployment secret manager. Never commit it to Git, put it in a public variable, or paste it into source files.
3. Set the same `ELOS_INGEST_KEY` value as a server-only environment variable in ELOS and every producer deployment.
4. Deploy producer updates and the ELOS receiver in a coordinated window.
5. Confirm valid requests succeed, missing/incorrect keys are rejected, and expected ingestion continues from every producer.
6. Confirm Health Audit report submission still completes when ELOS is temporarily unavailable, while the UI accurately reports that the export did not complete.
7. Rotate the key if it is exposed. Update all deployments together.

## Current verification boundary

- Health Audit producer code now refuses to send without a valid server-side key.
- ELOS receiver fail-closed implementation and unit tests exist on an isolated branch.
- ELOS unit-test workflow passed for the fail-closed guard and CORS preflight.
- Previously inspected deployment environment inventories did not show `ELOS_INGEST_KEY` on either deployment.
- Secret values have not been read, compared, generated, or changed.
- The Health Audit producer change is proposed in PR #12 and has not yet been merged or deployed. The ELOS receiver branch remains separate. Production configuration and current ELOS production behaviour remain unchanged.
