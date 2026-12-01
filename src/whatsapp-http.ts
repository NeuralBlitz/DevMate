/** Credential-safe WhatsApp Cloud API transport. No shell execution or logging of message bodies. */
import { HttpClientError, requestHttp } from "./http-client";

export class WhatsAppRequestError extends Error {
  constructor(message: string, public readonly status?: number) {
    super(message);
    this.name = "WhatsAppRequestError";
  }
}

export type WhatsAppRequest = {
  method: "POST";
  url: string;
  headers: Record<string, string>;
  body: string;
};

/**
 * WA_API_URL is the complete Graph API phone-number base, e.g.
 * https://graph.facebook.com/vXX.X/PHONE_NUMBER_ID (without /messages).
 * Only TLS (or explicit local test hosts) is accepted for token-bearing calls.
 */
export function buildWhatsAppTextRequest(
  apiBase: string, token: string, recipient: string, message: string,
): WhatsAppRequest {
  if (!token.trim()) throw new WhatsAppRequestError("WHATSAPP_TOKEN is required");
  let url: URL;
  try {
    url = new URL(apiBase);
  } catch {
    throw new WhatsAppRequestError("Invalid WHATSAPP_API_URL");
  }
  const isLoopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if ((url.protocol !== "https:" && !(url.protocol === "http:" && isLoopback)) ||
      url.username || url.password || url.search || url.hash ||
      !url.hostname || url.pathname === "/" ||
      url.pathname.replace(/\/+$/, "").endsWith("/messages")) {
    throw new WhatsAppRequestError("Invalid WHATSAPP_API_URL");
  }
  if (!/^\+?[1-9]\d{6,14}$/.test(recipient)) {
    throw new WhatsAppRequestError("Recipient must be an international phone number");
  }
  const chars = Array.from(message).length;
  if (chars === 0 || chars > 4096) {
    throw new WhatsAppRequestError("WhatsApp text message must be 1-4096 characters");
  }
  url.pathname = url.pathname.replace(/\/+$/, "") + "/messages";
  return {
    method: "POST",
    url: url.toString(),
    headers: {
      authorization: "Bearer " + token,
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: recipient.replace(/^\+/, ""),
      type: "text",
      text: { body: message },
    }),
  };
}

/**
 * A provider-issued message ID confirms API acceptance, not delivery or reading.
 * Deliberately never expose Graph API response text, URLs or access tokens on error.
 */
export async function sendWhatsAppText(
  apiBase: string, token: string, recipient: string, message: string,
): Promise<string> {
  const req = buildWhatsAppTextRequest(apiBase, token, recipient, message);
  let response;
  try {
    response = await requestHttp({ ...req, maxBytes: 256 * 1024 });
  } catch (error) {
    throw new WhatsAppRequestError(error instanceof HttpClientError
      ? "WhatsApp request failed (network or timeout)"
      : "WhatsApp request failed");
  }
  if (response.status < 200 || response.status >= 300) {
    throw new WhatsAppRequestError(
      "WhatsApp API rejected request (HTTP " + response.status + ")", response.status,
    );
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(response.text);
  } catch {
    throw new WhatsAppRequestError("Invalid WhatsApp API response");
  }
  if (typeof parsed !== "object" || !parsed ||
      !("messages" in parsed) ||
      !Array.isArray(parsed.messages) ||
      typeof parsed.messages[0]?.id !== "string" ||
      parsed.messages[0].id.length === 0) {
    throw new WhatsAppRequestError("WhatsApp API did not confirm message acceptance");
  }
  return parsed.messages[0].id;
}
