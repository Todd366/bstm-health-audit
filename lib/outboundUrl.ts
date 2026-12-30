/**
 * Validate administrator-configured outbound integration URLs.
 * Secrets are only sent to HTTPS destinations, and credentials/fragment URLs are rejected.
 */
export function requireHttpsEndpoint(value: string, label: string): URL {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${label} endpoint is not a valid URL`);
  }
  if (url.protocol !== "https:") {
    throw new Error(`${label} endpoint must use HTTPS`);
  }
  if (url.username || url.password || url.hash) {
    throw new Error(`${label} endpoint must not contain credentials or a fragment`);
  }
  return url;
}
