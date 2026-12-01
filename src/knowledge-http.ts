/** Native, credential-safe requests to Notion and Readwise legacy APIs. */
import { HttpClientError, requestHttp, type HttpResult } from "./http-client";

export class KnowledgeApiError extends Error {
  constructor(message: string, public readonly status?: number) {
    super(message);
    this.name = "KnowledgeApiError";
  }
}

export interface KnowledgeRequest {
  method: "GET" | "POST";
  url: string;
  body?: string;
  headers: Record<string, string>;
}

function safeBase(raw: string): URL {
  let url: URL;
  try { url = new URL(raw); }
  catch { throw new KnowledgeApiError("Invalid service API URL"); }
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (!(url.protocol === "https:" || (url.protocol === "http:" && loopback)) ||
      url.username || url.password || url.search || url.hash || !url.hostname) {
    throw new KnowledgeApiError("Invalid service API URL");
  }
  return url;
}

function notionId(id: string): string {
  if (!/^(?:[a-fA-F0-9]{32}|[a-fA-F0-9]{8}(?:-[a-fA-F0-9]{4}){3}-[a-fA-F0-9]{12})$/.test(id)) {
    throw new KnowledgeApiError("Invalid Notion resource identifier");
  }
  return id;
}

export function buildNotionRequest(
  type: "page" | "database-query", id: string, key: string,
  baseUrl = "https://api.notion.com/v1",
): KnowledgeRequest {
  if (!key) throw new KnowledgeApiError("NOTION_KEY is required");
  const base = safeBase(baseUrl);
  const identifier = notionId(id);
  if (type !== "page" && type !== "database-query") {
    throw new KnowledgeApiError("Invalid Notion resource type");
  }
  const suffix = type === "page" ? "/pages/" + identifier : "/databases/" + identifier + "/query";
  return {
    method: type === "page" ? "GET" : "POST",
    url: base.toString().replace(/\/+$/, "") + suffix,
    headers: {
      authorization: "Bearer " + key,
      "notion-version": "2022-06-28",
      accept: "application/json",
      ...(type === "database-query" ? { "content-type": "application/json" } : {}),
    },
    ...(type === "database-query" ? { body: "{}" } : {}),
  };
}

export function buildReadwiseHighlightsRequest(
  key: string, baseUrl = "https://readwise.io/api/v2",
): KnowledgeRequest {
  if (!key) throw new KnowledgeApiError("READWISE_KEY is required");
  const base = safeBase(baseUrl);
  return {
    method: "GET",
    url: base.toString().replace(/\/+$/, "") + "/highlights/",
    headers: {
      authorization: "Token " + key,
      accept: "application/json",
    },
  };
}

/** Provider bodies and credential-bearing URLs are deliberately excluded from exceptions. */
export async function requestKnowledgeApi(request: KnowledgeRequest): Promise<HttpResult> {
  let result: HttpResult;
  try {
    result = await requestHttp({ ...request, timeoutMs: 15_000, maxBytes: 5 * 1024 * 1024 });
  } catch (error) {
    throw new KnowledgeApiError(error instanceof HttpClientError
      ? "Knowledge API request failed (network, size or timeout)"
      : "Knowledge API request failed");
  }
  if (result.status < 200 || result.status >= 300) {
    throw new KnowledgeApiError("Knowledge API rejected request (HTTP " + result.status + ")", result.status);
  }
  return result;
}
