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
