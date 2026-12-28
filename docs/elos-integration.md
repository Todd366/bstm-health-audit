# ELOS integration contract

This document records the deployment contract for the Health Audit to ELOS write integration. It does not contain secrets.

## Producer

Health Audit sends a server-side POST request to the ELOS `/api/receive-audit` endpoint.

Supported endpoint environment variables, in precedence order:

1. `ELOS_ENDPOINT`
2. `ELOS_API_URL`
3. `NEXT_PUBLIC_ELOS_ENDPOINT`
4. The existing production endpoint fallback in `lib/elosExport.ts`

The producer sends the JSON report payload and, when configured, the `x-elos-api-key` header using the server-only `ELOS_INGEST_KEY` variable.

## Receiver

The ELOS receiver reads `ELOS_INGEST_KEY` in `api/_lib/auth.js`. The currently inspected receiver implementation permits write requests when this variable is absent (fail-open compatibility mode). When it is present, the receiver requires an exact matching `x-elos-api-key` header.

This means the integration is **not authenticated** until the receiver is changed to fail closed or the shared key is configured and verified on both deployments.

## Required coordinated deployment

1. Generate a high-entropy secret in the deployment secret manager. Never commit it to Git, put it in a public variable, or paste it into source files.
2. Set the same `ELOS_INGEST_KEY` value as a server-only environment variable in the ELOS deployment and the Health Audit deployment.
3. Update the ELOS receiver to fail closed when the key is missing. Preserve the existing header contract and return HTTP 401 for missing or incorrect keys.
4. Deploy the receiver and producer in a coordinated window. Confirm a valid producer request succeeds and a request with a missing or incorrect key receives HTTP 401.
5. Confirm the Health Audit report submission still completes when ELOS is temporarily unavailable, while the UI accurately reports that the export did not complete.
6. Rotate the key if it is exposed. Update both deployments together.

## Current verification boundary

- The Health Audit producer supports the shared-key header when `ELOS_INGEST_KEY` is configured.
- The ELOS receiver source currently contains fail-open behaviour when its key is absent.
- Deployment environment inventories previously inspected did not show `ELOS_INGEST_KEY` on either deployment.
- Secret values have not been read, compared, generated, or changed.
- This repository change does not alter production environment settings or the ELOS receiver.
