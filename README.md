# BSTM Business Health Audit System

Independent business diagnostic platform.
SCAN → SCORE → REPORT → EXPORT

Run locally:
  npm install
  npm run dev

## Returning results to BSTM Activation (v1.1.0)
Open `/audit?ref=<request id>` (the link BSTM Activation gives a business). After the audit the server signs the
result (HMAC-SHA256 of `timestamp.body`, headers `x-bstm-timestamp` and `x-bstm-signature`) and posts it to
`$ACTIVATION_URL/webhooks/health-audit`. Set `AUDIT_RETURN_KEY` to the same value as `BSTM_AUDIT_RETURN_KEY` in
the Activation project. If the return fails the person sees "Try sending again". Without `ref` nothing changes.
See `.env.example`. Tests: `npm test`.

## Runtime configuration

The public assessment flow works without account sign-in. Account-backed report history is optional and must only be enabled after configuring both Supabase values:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `AUTH_ENABLED=true`

Keep `AUTH_ENABLED=false` when those Supabase values are not configured. The dashboard and account routes require a working Supabase project; local profile, settings, and history use browser storage.

ELOS export accepts `ELOS_ENDPOINT` or the existing deployment alias `ELOS_API_URL`. Both should contain the complete audit-ingestion endpoint URL. `ELOS_INGEST_KEY` is optional when the receiving endpoint does not require an ingest key.

Never commit real environment values. Configure secrets in the deployment provider and keep the names synchronized with this file.

## Verification

The GitHub Actions workflow at `.github/workflows/ci.yml` runs the existing test suite, TypeScript validation, and a production build for pushes to the main and `health-audit/**` branches and for pull requests into main.
