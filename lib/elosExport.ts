import { requireHttpsEndpoint } from "./outboundUrl";

export async function exportToELOS(
  report: any
): Promise<{ sent: boolean; status?: number; error?: string }> {
  const payload = {
    source: "business-health-audit",
    business: report.business,
    scores: {
      overall: report.healthScore,
      categories: report.categoryScores,
    },
    diagnosis: report.diagnosis,
    timestamp: new Date().toISOString(),
  };

  const ingestKey = process.env.ELOS_INGEST_KEY;
  if (!ingestKey || ingestKey.length < 32) {
    return { sent: false, error: "ELOS_INGEST_KEY is not configured with a valid server-side secret" };
  }

  let endpoint: URL;
  try {
    endpoint = requireHttpsEndpoint(
      process.env.ELOS_ENDPOINT ||
      process.env.ELOS_API_URL ||
      "https://bstm-elos.vercel.app/api/receive-audit",
      "ELOS"
    );
  } catch (err) {
    return { sent: false, error: err instanceof Error ? err.message : "Invalid ELOS endpoint" };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      redirect: "manual",
      headers: {
        "Content-Type": "application/json",
        "x-elos-api-key": ingestKey,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (res.status >= 300 && res.status < 400) {
      return { sent: false, status: res.status, error: "ELOS endpoint redirected the signed request; redirect refused" };
    }
    if (!res.ok) return { sent: false, status: res.status, error: `ELOS responded ${res.status}` };
    return { sent: true, status: res.status };
  } catch (err: any) {
    return { sent: false, error: err?.name === "AbortError" ? "ELOS timeout" : "ELOS network request failed" };
  } finally {
    clearTimeout(timer);
  }
}
