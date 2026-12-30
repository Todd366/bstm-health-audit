const REPORT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Only allow known same-origin account destinations after magic-link sign-in. */
export function safeAccountRedirect(value: unknown): string {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    /[\u0000-\u001f\u007f]/.test(value)
  ) {
    return "/dashboard";
  }
  if (value === "/dashboard") return value;
  const reportMatch = value.match(/^\/reports\/([^/?#]+)$/);
  if (reportMatch && REPORT_ID.test(reportMatch[1])) return value;
  return "/dashboard";
}
