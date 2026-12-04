/** Shell-free public IP lookup and safe generic JSON webhook handling. */
import { isIP } from "node:net";
import { HttpClientError, requestHttp } from "./http-client";
import { postWebhookJson, WebhookRequestError } from "./webhook-http";

export class NetworkQuickError extends Error {
  constructor(message: string, public readonly status?: number) {
    super(message);
    this.name = "NetworkQuickError";
  }
}

const PUBLIC_IP_URL = "https://api.ipify.org?format=json";

/** urlOverride exists for local mock tests. Do not put tokens in this URL. */
export async function getPublicIp(urlOverride = PUBLIC_IP_URL): Promise<string> {
  let url: URL;
  try {
    url = new URL(urlOverride);
  } catch {
    throw new NetworkQuickError("Invalid public IP lookup URL");
  }
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (!(url.protocol === "https:" || (url.protocol === "http:" && loopback)) ||
      url.username || url.password || url.hash) {
    throw new NetworkQuickError("Invalid public IP lookup URL");
  }
  let response;
  try {
    response = await requestHttp({
      method: "GET", url: url.toString(), timeoutMs: 8000, maxBytes: 1024,
    });
  } catch (error) {
    throw new NetworkQuickError(error instanceof HttpClientError
      ? "Public IP lookup failed (network or timeout)"
      : "Public IP lookup failed");
  }
  if (response.status !== 200) {
    throw new NetworkQuickError(
      "Public IP lookup rejected (HTTP " + response.status + ")",
      response.status,
    );
  }
  let data: unknown;
  try {
    data = JSON.parse(response.text);
  } catch {
    throw new NetworkQuickError("Invalid public IP lookup response");
  }
  if (!data || typeof data !== "object" || !("ip" in data) ||
      typeof data.ip !== "string" || !isIP(data.ip)) {
    throw new NetworkQuickError("Invalid public IP lookup response");
  }
  return data.ip;
}

/** Accept one JSON object; do not relay untrusted raw text as shell arguments. */
export async function sendJsonWebhook(
  rawUrl: string, payload: string,
): Promise<void> {
  if (!payload || Buffer.byteLength(payload, "utf8") > 1024 * 1024) {
    throw new NetworkQuickError("Webhook payload must be JSON object, at most 1 MiB");
  }
  let body: unknown;
  try {
    body = JSON.parse(payload);
  } catch {
    throw new NetworkQuickError("Webhook payload must be valid JSON");
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new NetworkQuickError("Webhook payload must be a JSON object");
  }
  try {
    await postWebhookJson(rawUrl, body as Record<string, unknown>);
  } catch (error) {
    throw error instanceof WebhookRequestError ? error
      : new NetworkQuickError("Webhook request failed");
  }
}
