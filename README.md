# BSTM Business Health Audit System

Independent business diagnostic platform.

SCAN → SCORE → REPORT → EXPORT

## Run locally

```bash
npm install
npm run dev
```

## Returning results to BSTM Activation (v1.1.0)

Open `/audit?ref=<request id>` using the request link provided by BSTM Activation. After the assessment, the server signs the result (HMAC-SHA256 of `timestamp.body`, headers `x-bstm-timestamp` and `x-bstm-signature`) and posts it to `$ACTIVATION_URL/webhooks/health-audit`.

Set `AUDIT_RETURN_KEY` to the same secret as `BSTM_AUDIT_RETURN_KEY` in the Activation project. Keep it server-side and never expose it through a `NEXT_PUBLIC_*` variable. If the return fails, the person can retry from the result screen. Without a valid reference, no Activation hand-off is attempted.

## Runtime configuration

The public assessment flow works without account sign-in. Account-backed report history is optional and is enabled only when all three conditions are true:

- `NEXT_PUBLIC_SUPABASE_URL` is configured.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` is configured.
- `AUTH_ENABLED=true`.

Keep `AUTH_ENABLED=false` until the correct Supabase project has the required schema and row-level security policies. Apply `supabase/migrations/001_audit_schema.sql` and then `supabase/migrations/002_elos_skipped_status.sql` only to the confirmed project. The second migration adds a distinct `skipped` ELOS status so a user-disabled export is not recorded as a delivery failure. The dashboard and account report routes require a working Supabase project; local profile, settings, draft, and history use browser storage.

## ELOS export

ELOS export is off by default. Legacy settings from the previous on-by-default behavior are reset to off unless the user explicitly opts in again. It is attempted only when the current versioned local preference is enabled. The server requires:

- `ELOS_INGEST_KEY`: a server-only secret of at least 32 characters.
- An endpoint configured by the server-only `ELOS_ENDPOINT` or `ELOS_API_URL`; if neither is set, the server-owned ELOS endpoint fallback is used. `NEXT_PUBLIC_ELOS_ENDPOINT` is intentionally not used because it is public configuration.

Both outbound integration destinations must use HTTPS. Redirects are refused so a shared secret is never forwarded to a redirect destination. The secret is sent only in the server-to-server `x-elos-api-key` header. The key is mandatory in the current producer implementation; a missing or short key means no network request is made and the export is reported as incomplete. A configured endpoint and key do not, by themselves, prove that the receiving service is deployed or accepting requests.

The Activation hand-off and ELOS export are separate integrations with separate secrets and destinations. A successful audit response does not mean either integration succeeded; the response reports each outcome separately.

## Data location

- Local profile, preferences, and in-progress draft are stored in this browser's local storage on this device.
- When local history saving is enabled, the 50 most recent completed assessments are stored on this device, including business details, scores, diagnosis, and the selected answer values. Older records created before answer retention was added remain viewable as summaries without detailed responses.
- When account features are enabled and the user is signed in, completed reports are stored in the configured Supabase project's `audit_reports` table, including business details, scores, diagnosis, and answers. A user can delete an individual account report from its detail page; this does not delete local history or data already delivered to ELOS or Activation.
- ELOS receives the business profile, scores, diagnosis, and timestamp. The current ELOS read API also exposes observations for the `business-health-audit` source without an API key, so these fields should be treated as potentially publicly retrievable. Individual question answers are not included in the ELOS payload. The Activation hand-off receives the reference, business profile, scores, diagnosis, and assessment answers.

The repository does not define a production retention period or a verified privacy contact. Those details must be established from the actual deployment, database operations, and business contact arrangements before publishing a legal privacy policy.

## Verification

```bash
npm test
npx tsc --noEmit
npm run build
```

GitHub Actions runs the test suite, TypeScript validation, and production build for pushes and pull requests into `main`.
