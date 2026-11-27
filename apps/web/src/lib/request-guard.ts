const LOOPBACK_HOST = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;

export function isLoopbackHost(host: string | null): boolean {
  return host !== null && LOOPBACK_HOST.test(host);
}

export function isSameOriginJson(headers: Headers): boolean {
  if (!headers.get("content-type")?.trim().toLowerCase().startsWith("application/json")) return false;
  if (!isLoopbackHost(headers.get("host"))) return false;
  const fetchSite = headers.get("sec-fetch-site");
  if (fetchSite !== null && fetchSite !== "same-origin" && fetchSite !== "none") return false;
  const origin = headers.get("origin");
  if (origin === null) return true;
  try {
    return new URL(origin).host === headers.get("host");
  } catch {
    return false;
  }
}

export const appFetch = (path: string, init: Omit<RequestInit, "headers"> = {}): Promise<Response> => fetch(path, { ...init, headers: { "Content-Type": "application/json" } });

export const refuse = (status: number, message: string): Response => Response.json({ message }, { status });

export const refuseForeign = (what: "request" | "search" | "question" = "request"): Response => refuse(403, `This ${what} did not come from the app.`);
