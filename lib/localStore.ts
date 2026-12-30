export interface LocalProfile { name: string; industry: string; location: string }
export interface LocalSettings { autoExportElos: boolean; saveHistory: boolean }
export interface HistoryEntry {
  id: string;
  createdAt: string;
  business: Record<string, any>;
  overall: number;
  categories: Record<string, number>;
  diagnosis: { strengths: string[]; weaknesses: string[] };
}

const KEY_PROFILE = "bstm_audit_profile";
const KEY_SETTINGS = "bstm_audit_settings";
const KEY_HISTORY = "bstm_audit_history";
const MAX_HISTORY = 50;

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
    autoExportElos: typeof s.autoExportElos === "boolean" ? s.autoExportElos : true,
    saveHistory: typeof s.saveHistory === "boolean" ? s.saveHistory : true,
  };
}

export function saveSettings(s: LocalSettings): boolean {
  return writeJSON(KEY_SETTINGS, {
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

export function clearHistory(): void {
  try {
    if (typeof window !== "undefined") window.localStorage.removeItem(KEY_HISTORY);
  } catch {}
}
