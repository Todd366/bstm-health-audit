# Health Audit production readiness snapshot

**Inspection date:** 30 December 2026  
**Repository:** `Todd366/bstm-health-audit`  
**Latest verified source commit at inspection:** `36d4312124dbe6bc4aa480f0084f40e0eae50da3`  
**Purpose:** distinguish merged source code from configured and tested production services.

## Source-code status

- Assessment scoring, diagnosis, and report generation remain in the Health Audit application.
- Account report storage is optional and gated by complete Supabase configuration.
- Local history can retain the 50 most recent completed assessments, including selected answer values, scores, and diagnosis.
- ELOS sharing defaults off; legacy unversioned settings are reset to off and require an explicit versioned opt-in.
- Signed-in users can delete an individual account report; deletion is owner-scoped and does not remove copies already sent to ELOS or Activation.
- ELOS export requires a server-only `ELOS_INGEST_KEY` of at least 32 characters.
- Activation returns use an HMAC-SHA256 signature over the timestamp and exact request body.
- Both authenticated outbound integrations require HTTPS and refuse redirects.
- The ELOS receiver in `Todd366/bstm-elos` master uses a mandatory shared key and timing-safe comparison. Missing receiver configuration returns 503; missing or incorrect caller credentials return 401.

## Production configuration inventory

The Vercel environment-variable inventory was inspected without decrypting secret values.

| Project | Variable | Inventory result |
|---|---|---|
| `bstm-health-audit` | `AUDIT_RETURN_KEY` | Present |
| `bstm-health-audit` | `ACTIVATION_URL` | Not listed; application uses its configured default |
| `bstm-health-audit` | `ELOS_API_URL` | Present |
| `bstm-health-audit` | `ELOS_INGEST_KEY` | Not listed |
| `bstm-health-audit` | Supabase URL / anon key / `AUTH_ENABLED` | Not listed |
| `bstm-v5` | `BSTM_AUDIT_RETURN_KEY` | Present |
| `bstm-elos` | `ELOS_API_URL` | Present |
| `bstm-elos` | `ELOS_INGEST_KEY` | Not listed |

"Present" means the variable name exists in the Vercel inventory. It does not establish that secret values match between projects. Secret values were not read or compared.

## Operational consequences

1. **ELOS ingestion is not configured end-to-end by the visible inventory.** The ELOS receiver requires `ELOS_INGEST_KEY`; the receiver project inventory did not list it. The Health Audit producer project inventory did not list it either. The receiver's fail-closed behavior means writes cannot be treated as operational until both projects have the same valid server-only key.
2. **Activation secret pairing is unverified.** Both corresponding variable names exist, but their values were not read or compared. A successful webhook exchange has not been observed in this inspection.
3. **Account persistence is disabled by the visible inventory.** The Supabase URL, anon key, and `AUTH_ENABLED` were not listed for the Health Audit production project. The correct Supabase project has not been identified and migrations have not been applied.
4. **Production deployment is behind source.** The latest inspected production deployment was built from commit `5607dfc0db4e4c39c555945b6c60fa15dc4c14db`, not the latest merged source commit. The latest merged changes have not been deployed.
5. **ELOS sharing is opt-in in the current source.** The previous default-on preference is not treated as explicit consent; legacy settings are reset to off until the user enables ELOS again.
6. **ELOS observation visibility is public in the current receiver.** Its unauthenticated `/api/read/list-observations` route returns records from the `business-health-audit` source, including the business profile, score, category scores, diagnosis, and timestamp. Individual question answers are not in the producer payload. Treat these ELOS fields as potentially publicly retrievable until receiver access controls are changed and verified.
7. **No formal privacy policy is established.** The repository does not establish the production retention period, operational access arrangements, or a verified privacy contact.

## Required controlled activation sequence

1. Confirm the intended Supabase project and inspect its schema and row-level security policies.
2. Apply migrations `001_audit_schema.sql` and `002_elos_skipped_status.sql` only to that confirmed project.
3. Enable account variables only after the schema and account flow are verified.
4. Generate one high-entropy ELOS ingestion secret in a secret manager and configure the same value server-side in ELOS and Health Audit.
5. Verify the Activation signing secret pair without exposing either value; then run a real signed request against a disposable/test request.
6. Deploy the tested source commit to production after deployment authorization.
7. Verify the public assessment, local history, account save/reopen, ELOS ingestion, and Activation return with controlled test data.
8. Confirm privacy contact, retention, access, and deletion arrangements before issuing a formal privacy policy.

## Change control

This snapshot records inspection findings, not authorization to mutate production. No secrets were decrypted, generated, changed, or copied. No database migration was applied. No production deployment was triggered.
