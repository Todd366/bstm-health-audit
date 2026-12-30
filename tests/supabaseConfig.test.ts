import test from "node:test";
import assert from "node:assert/strict";
import { areAccountsEnabled, isSupabaseConfigured } from "../lib/supabase/config";

function withEnv(values: Record<string, string | undefined>, run: () => void) {
  const keys = Object.keys(values);
  const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  try {
    for (const key of keys) {
      const value = values[key];
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    run();
  } finally {
    for (const key of keys) {
      const value = previous[key];
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

test("Supabase is configured only when both public settings exist", () => {
  withEnv({
    NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: undefined,
  }, () => assert.equal(isSupabaseConfigured(), false));

  withEnv({
    NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "test-anon-key",
  }, () => assert.equal(isSupabaseConfigured(), true));
});

test("account features require explicit enablement and Supabase configuration", () => {
  withEnv({
    AUTH_ENABLED: "false",
    NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "test-anon-key",
  }, () => assert.equal(areAccountsEnabled(), false));

  withEnv({
    AUTH_ENABLED: "true",
    NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: undefined,
  }, () => assert.equal(areAccountsEnabled(), false));

  withEnv({
    AUTH_ENABLED: "true",
    NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "test-anon-key",
  }, () => assert.equal(areAccountsEnabled(), true));
});
