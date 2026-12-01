/** Native HTTP transport for credential-bearing transactional email commands. */
import { HttpClientError, requestHttp, type HttpResult } from "./http-client";

export class EmailRequestError extends Error {
  constructor(message: string, public readonly status?: number) {
    super(message);
    this.name = "EmailRequestError";
  }
}

export interface EmailRequest {
  method: "POST";
  url: string;
  headers: Record<string, string>;
  body: string;
}

function validEmail(value: string): boolean {
  return value.length <= 254 &&
    /^[^\s@<>\r\n]+@[A-Za-z0-9](?:[A-Za-z0-9.-]*[A-Za-z0-9])?$/.test(value) &&
    !value.includes("..");
}

function validateMail(to: string, subject: string, text: string, from: string): void {
  if (!validEmail(to) || !validEmail(from)) {
    throw new EmailRequestError("Invalid sender or recipient email address");
  }
  if (!subject.trim() || subject.length > 998 || /[\r\n]/.test(subject)) {
    throw new EmailRequestError("Invalid email subject");
  }
  if (!text || text.length > 2_000_000) {
    throw new EmailRequestError("Invalid email message body");
  }
}

export function buildSendGridEmail(
  to: string, subject: string, text: string,
  key: string, from: string,
): EmailRequest {
  if (!key) throw new EmailRequestError("SENDGRID_API_KEY is required");
  if (!from) throw new EmailRequestError("SENDGRID_FROM_EMAIL is required");
  validateMail(to, subject, text, from);
  return {
    method: "POST",
    url: "https://api.sendgrid.com/v3/mail/send",
    headers: {
      authorization: "Bearer " + key,
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({
      personalizations: [{ to: [{ email: to }] }],
      from: { email: from },
      subject,
      content: [{ type: "text/plain", value: text }],
    }),
  };
}

export function buildMailgunEmail(
  to: string, subject: string, text: string,
  key: string, domain: string,
  from = "noreply@" + domain, region: "us" | "eu" = "us",
): EmailRequest {
  if (!key) throw new EmailRequestError("MAILGUN_API_KEY is required");
  if (!/^(?=.{4,253}$)[A-Za-z0-9]+(?:[.-][A-Za-z0-9]+)+$/.test(domain) ||
      domain.includes("..") || !domain.includes(".")) {
    throw new EmailRequestError("Invalid Mailgun domain");
  }
  if (region !== "us" && region !== "eu") {
    throw new EmailRequestError("Invalid Mailgun region");
  }
  validateMail(to, subject, text, from);
  const form = new URLSearchParams({ from, to, subject, text });
  return {
    method: "POST",
    url: "https://" + (region === "eu" ? "api.eu.mailgun.net" : "api.mailgun.net") +
      "/v3/" + domain + "/messages",
    headers: {
      authorization: "Basic " + Buffer.from("api:" + key, "utf8").toString("base64"),
      "content-type": "application/x-www-form-urlencoded",
      accept: "application/json",
    },
    body: form.toString(),
  };
}

/** The response body may contain sensitive provider metadata and is never logged. */
export async function deliverEmail(request: EmailRequest): Promise<void> {
  let response: HttpResult;
  try {
    response = await requestHttp({ ...request, maxBytes: 256 * 1024 });
  } catch (error) {
    if (error instanceof HttpClientError) {
      throw new EmailRequestError("Email provider request failed (network or timeout)");
    }
    throw new EmailRequestError("Email provider request failed");
  }
  if (response.status < 200 || response.status >= 300) {
    throw new EmailRequestError("Email provider rejected request (HTTP " + response.status + ")", response.status);
  }
}
