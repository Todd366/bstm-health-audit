export interface ELOSRecommendation {
  priority: number;
  department: number;
  name: string;
  reason: string;
  impact: number;
  estimatedDifficulty?: string;
  estimatedTimelineWeeks?: number;
}

export interface NormalizedELOSRecommendations {
  recommendations: ELOSRecommendation[];
  confidence?: number;
  estimatedTimelineWeeks?: number;
  archetype?: string;
}

function finiteNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

/** Accept both the Health Audit legacy contract and the current ELOS stored recommendation shape. */
export function normalizeELOSRecommendations(value: unknown): NormalizedELOSRecommendations | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const data = value as Record<string, unknown>;
  const raw = Array.isArray(data.recommendedDepartments)
    ? data.recommendedDepartments
    : data.recommendations;
  if (!Array.isArray(raw)) return null;

  const recommendations = raw.slice(0, 20).flatMap((item, index) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return [];
    const row = item as Record<string, unknown>;
    if (typeof row.name !== "string" || !row.name.trim()) return [];
    const department = finiteNumber(row.department);
    if (department === undefined) return [];
    const difficulty = typeof row.estimatedDifficulty === "string"
      ? row.estimatedDifficulty.slice(0, 40)
      : undefined;
    const weeks = finiteNumber(row.estimatedTimelineWeeks);
    return [{
      priority: finiteNumber(row.priority) ?? index + 1,
      department,
      name: row.name.slice(0, 120),
      reason: typeof row.reason === "string" ? row.reason.slice(0, 500) : "",
      impact: Math.max(0, Math.min(5, finiteNumber(row.impact) ?? 0)),
      ...(difficulty ? { estimatedDifficulty: difficulty } : {}),
      ...(weeks !== undefined && weeks >= 0 ? { estimatedTimelineWeeks: weeks } : {}),
    }];
  });

  const confidence = finiteNumber(data.confidence);
  const timeline = finiteNumber(data.estimatedTimelineWeeks);
  return {
    recommendations,
    ...(confidence !== undefined && confidence >= 0 && confidence <= 100 ? { confidence } : {}),
    ...(timeline !== undefined && timeline >= 0 ? { estimatedTimelineWeeks: timeline } : {}),
    ...(typeof data.archetype === "string" ? { archetype: data.archetype.slice(0, 80) } : {}),
  };
}
