# ELOS integration contract

This document records the deployment contract for the Health Audit to ELOS write integration. It contains no secrets.

## Producer

Health Audit sends a server-side POST request to the ELOS `/api/receive-audit` endpoint.

Supported endpoint environment variables, in precedence order:

1. `ELOS_ENDPOINT`
2. `ELOS_API_URL`
3. The server-owned production endpoint fallback in `lib/elosExport.ts`

The producer requires a server-only `ELOS_INGEST_KEY` of at least 32 characters. The selected destination must use HTTPS, and the producer refuses redirects. `NEXT_PUBLIC_ELOS_ENDPOINT` is not used because it is public configuration and must not determine where a server-side secret is sent. If it is missing or too short, the producer does not make the network request and reports the export as not completed. When configured, it sends the exact key in the `x-elos-api-key` header. Never expose this key through browser code or a `NEXT_PUBLIC_*` variable.

## Read-side recommendation contract

The Health Audit results page reads `GET /api/read/intelligence-report?businessId=<slug>`. The current ELOS receiver returns the stored recommendation record using the `recommendations` array; an older Health Audit client expected `recommendedDepartments`. The Health Audit client now accepts both shapes, validates the recommendation fields, and displays confidence or aggregate timeline only when the receiver actually supplies those values. For the current receiver response, the UI labels the longest individual recommendation estimate rather than inventing a full implementation estimate.

## Receiver

The ELOS receiver on the current `master` branch implements fail-closed authentication in `api/_lib/auth.js`:
- HTTP 503 when the server key is missing or shorter than 32 characters.
- HTTP 401 when the request header is missing or incorrect.
- Success only when the header matches the configured secret using a timing-safe comparison.

The current receiver's CORS preflight permits the `x-elos-api-key` header.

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
- Health Audit producer HTTPS and redirect protections were merged in PR #12.
- The ELOS receiver's fail-closed guard is present on its current `master` branch.
- The Vercel environment inventories for both producer and receiver projects did not list `ELOS_INGEST_KEY` at the 30 December 2026 inspection.
- Secret values have not been read or compared. Matching secret configuration remains unverified.
- The latest Health Audit production deployment is behind the merged source branch. Production configuration and live ingestion remain unverified.
