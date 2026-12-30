-- Distinguish an intentionally disabled ELOS export from a failed delivery.
-- Safe to apply after 001_audit_schema.sql; does not alter existing report rows.
alter table public.audit_reports
  drop constraint if exists audit_reports_elos_status_check;

alter table public.audit_reports
  add constraint audit_reports_elos_status_check
  check (elos_status in ('pending', 'sent', 'failed', 'skipped'));
