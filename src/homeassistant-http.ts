/** Credential-safe Home Assistant API client. */
import { HttpClientError, requestHttp, type HttpResult } from "./http-client";

export class HomeAssistantRequestError extends Error {
  constructor(message: string, public readonly status?: number) {
    super(message);
    this.name = "HomeAssistantRequestError";
  }
}

export function buildHomeAssistantRequest(
  baseUrl: string,
  endpoint: string,
  token: string,
  allowInsecureHttp = false,
): { method: "GET"; url: string; headers: Record<string, string> } {
  if (!token || /[\r\n]/.test(token)) {
    throw new HomeAssistantRequestError("HOMEASSISTANT_TOKEN is required");
  }
  let base: URL;
  try { base = new URL(baseUrl); }
  catch { throw new HomeAssistantRequestError("Invalid HOMEASSISTANT_URL"); }
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(base.hostname);
  if (!(base.protocol === "https:" ||
    (base.protocol === "http:" && (loopback || allowInsecureHttp))) ||
    !base.hostname || base.username || base.password || base.search || base.hash) {
    throw new HomeAssistantRequestError(
      "Home Assistant requires HTTPS; insecure non-loopback HTTP needs explicit opt-in",
    );
  }

  const normalized = (endpoint || "states").replace(/^api\//, "").replace(/^\/api\//, "");
  const path = normalized.replace(/^\/+/, "");
  const segments = path.split("/");
  if (!path || segments.some(part => !/^[A-Za-z0-9_.-]{1,128}$/.test(part) ||
      part === "." || part === "..") || segments.length > 8) {
    throw new HomeAssistantRequestError("Invalid Home Assistant API endpoint");
  }
  const prefix = base.pathname.replace(/\/+$/, "");
  return {
    method: "GET",
    url: base.origin + prefix + "/api/" + segments.join("/"),
    headers: {
      authorization: "Bearer " + token,
      accept: "application/json",
    },
  };
}

export async function requestHomeAssistant(
  baseUrl: string,
  endpoint: string,
  token: string,
  allowInsecureHttp = false,
): Promise<HttpResult> {
  const req = buildHomeAssistantRequest(baseUrl, endpoint, token, allowInsecureHttp);
  let result: HttpResult;
  try {
    result = await requestHttp({ ...req, timeoutMs: 15_000, maxBytes: 2 * 1024 * 1024 });
  } catch (error) {
    throw new HomeAssistantRequestError(error instanceof HttpClientError
      ? "Home Assistant request failed (network, size or timeout)"
      : "Home Assistant request failed");
  }
  if (result.status < 200 || result.status >= 300) {
    throw new HomeAssistantRequestError(
      "Home Assistant API rejected request (HTTP " + result.status + ")", result.status,
    );
  }
  return result;
}
