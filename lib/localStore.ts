export interface LocalProfile { name: string; industry: string; location: string }
export interface LocalSettings { autoExportElos: boolean; saveHistory: boolean }
export interface HistoryEntry {
  id: string;
  createdAt: string;
  business: Record<string, any>;
  overall: number;
  categories: Record<string, number>;
  diagnosis: { strengths: string[]; weaknesses: string[] };
  answers?: Record<string, number>;
}

const KEY_PROFILE = "bstm_audit_profile";
const KEY_SETTINGS = "bstm_audit_settings";
const KEY_HISTORY = "bstm_audit_history";
const MAX_HISTORY = 50;
const SETTINGS_VERSION = 2;

function readJSON(key: string): any {
  try {
    if (typeof window === "undefined") return null;
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeJSON(key: string, value: any): boolean {
  try {
    if (typeof window === "undefined") return false;
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

const str = (v: any) => (typeof v === "string" ? v.slice(0, 200) : "");

function safeBusiness(value: any): Record<string, any> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const business: Record<string, any> = {};
  Object.entries(value).slice(0, 20).forEach(([key, item]) => {
    if (!key.trim() || key.length > 60) return;
    if (typeof item === "string") business[key] = item.slice(0, 200);
    else if (typeof item === "number" && Number.isFinite(item)) business[key] = item;
  });
  return business;
}

function safeAnswers(value: any): Record<string, number> | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const answers: Record<string, number> = {};
  Object.entries(value).slice(0, 100).forEach(([id, points]) => {
    if (id.length <= 100 && typeof points === "number" && Number.isFinite(points) && points >= 0 && points <= 100) {
      answers[id] = points;
    }
  });
  return Object.keys(answers).length ? answers : undefined;
}

function safeDate(value: unknown): string {
  if (typeof value !== "string") return new Date(0).toISOString();
  const time = Date.parse(value);
  return Number.isFinite(time) ? new Date(time).toISOString() : new Date(0).toISOString();
}

function safeScore(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.max(0, Math.min(100, value))
    : 0;
}

export function getProfile(): LocalProfile {
  const p = readJSON(KEY_PROFILE) || {};
  return { name: str(p.name), industry: str(p.industry), location: str(p.location) };
}

export function saveProfile(p: LocalProfile): boolean {
  return writeJSON(KEY_PROFILE, {
    name: str(p.name).trim(),
    industry: str(p.industry).trim(),
    location: str(p.location).trim(),
  });
}

export function getSettings(): LocalSettings {
  const s = readJSON(KEY_SETTINGS) || {};
  return {
    // Legacy settings were created while ELOS export defaulted to on.
    // Require a versioned preference so legacy implicit defaults are not treated as consent.
    autoExportElos: s.version === SETTINGS_VERSION && typeof s.autoExportElos === "boolean"
      ? s.autoExportElos
      : false,
    saveHistory: typeof s.saveHistory === "boolean" ? s.saveHistory : true,
  };
}

export function saveSettings(s: LocalSettings): boolean {
  return writeJSON(KEY_SETTINGS, {
    version: SETTINGS_VERSION,
    autoExportElos: s.autoExportElos === true,
    saveHistory: s.saveHistory === true,
  });
}

export function getHistory(): HistoryEntry[] {
  const stored = readJSON(KEY_HISTORY);
  if (!Array.isArray(stored)) return [];

  return stored
    .filter((entry: any) => entry && typeof entry.id === "string" && entry.id.length > 0)
    .map((entry: any): HistoryEntry => {
      const categories: Record<string, number> = {};
      if (entry.categories && typeof entry.categories === "object" && !Array.isArray(entry.categories)) {
        Object.entries(entry.categories).slice(0, 30).forEach(([key, value]) => {
          if (typeof value === "number" && Number.isFinite(value)) categories[key] = safeScore(value);
        });
      }

      return {
        id: entry.id.slice(0, 120),
        createdAt: safeDate(entry.createdAt),
        business: safeBusiness(entry.business),
        overall: safeScore(entry.overall),
        categories,
        answers: safeAnswers(entry.answers),
        diagnosis: {
          strengths: Array.isArray(entry.diagnosis?.strengths)
            ? entry.diagnosis.strengths.filter((value: unknown) => typeof value === "string").slice(0, 30)
            : [],
          weaknesses: Array.isArray(entry.diagnosis?.weaknesses)
            ? entry.diagnosis.weaknesses.filter((value: unknown) => typeof value === "string").slice(0, 30)
            : [],
        },
      };
    })
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, MAX_HISTORY);
}

export function addHistory(entry: Omit<HistoryEntry, "id" | "createdAt">): boolean {
  let id: string;
  try {
    id = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  } catch {
    id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }

  const next: HistoryEntry = {
    ...entry,
    id,
    createdAt: new Date().toISOString(),
    business: safeBusiness(entry.business),
    overall: safeScore(entry.overall),
    categories: Object.fromEntries(
      Object.entries(entry.categories || {}).slice(0, 30)
        .filter(([, value]) => typeof value === "number" && Number.isFinite(value))
        .map(([key, value]) => [key, safeScore(value)])
    ),
    answers: safeAnswers(entry.answers),
    diagnosis: {
      strengths: Array.isArray(entry.diagnosis?.strengths) ? entry.diagnosis.strengths.slice(0, 30) : [],
      weaknesses: Array.isArray(entry.diagnosis?.weaknesses) ? entry.diagnosis.weaknesses.slice(0, 30) : [],
    },
  };
  return writeJSON(KEY_HISTORY, [next, ...getHistory()].slice(0, MAX_HISTORY));
}

export function deleteHistory(id: string): boolean {
  return writeJSON(KEY_HISTORY, getHistory().filter((e) => e.id !== id));
}

export function clearHistory(): boolean {
  try {
    if (typeof window === "undefined") return false;
    window.localStorage.removeItem(KEY_HISTORY);
    return true;
  } catch {
    return false;
  }
}

export interface AuditDraft {
  step: number;
  business: LocalProfile | null;
  answers: Record<string, number>;
  savedAt: string;
}

const KEY_DRAFT = "bstm_audit_draft";

export function getAuditDraft(): AuditDraft | null {
  const draft = readJSON(KEY_DRAFT);
  if (!draft || typeof draft !== "object" || Array.isArray(draft)) return null;
  if (!Number.isInteger(draft.step) || draft.step < 1 || draft.step > 20) return null;
  if (!draft.answers || typeof draft.answers !== "object" || Array.isArray(draft.answers)) return null;

  const answers: Record<string, number> = {};
  Object.entries(draft.answers).slice(0, 100).forEach(([id, value]) => {
    if (id.length <= 100 && typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 100) {
      answers[id] = value;
    }
  });

  const business = draft.business && typeof draft.business === "object" && !Array.isArray(draft.business)
    ? {
        name: str(draft.business.name).trim(),
        industry: str(draft.business.industry).trim(),
        location: str(draft.business.location).trim(),
      }
    : null;

  return {
    step: draft.step,
    business,
    answers,
    savedAt: safeDate(draft.savedAt),
  };
}

export function saveAuditDraft(draft: Omit<AuditDraft, "savedAt">): boolean {
  if (!Number.isInteger(draft.step) || draft.step < 1 || draft.step > 20) return false;
  const answers: Record<string, number> = {};
  Object.entries(draft.answers || {}).slice(0, 100).forEach(([id, value]) => {
    if (id.length <= 100 && typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 100) {
      answers[id] = value;
    }
  });
  const business = draft.business
    ? {
        name: str(draft.business.name).trim(),
        industry: str(draft.business.industry).trim(),
        location: str(draft.business.location).trim(),
      }
    : null;
  return writeJSON(KEY_DRAFT, {
    step: draft.step,
    business,
    answers,
    savedAt: new Date().toISOString(),
  });
}

export function clearAuditDraft(): void {
  try {
    if (typeof window !== "undefined") window.localStorage.removeItem(KEY_DRAFT);
  } catch {}
}
