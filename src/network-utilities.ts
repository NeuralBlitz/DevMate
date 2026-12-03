/** Shell-free network quick actions for weather and URL redirect inspection. */
import { HttpClientError, requestHttp } from "./http-client";

export class NetworkUtilityError extends Error {
  constructor(message: string, public readonly status?: number) {
    super(message);
    this.name = "NetworkUtilityError";
  }
}

function safeUrl(raw: string): URL {
  let url: URL;
  try { url = new URL(raw); }
  catch { throw new NetworkUtilityError("Invalid URL"); }
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (!(url.protocol === "https:" || (url.protocol === "http:" && loopback)) ||
      !url.hostname || url.username || url.password || url.hash) {
    throw new NetworkUtilityError("URL requires HTTPS or loopback HTTP without credentials");
  }
  return url;
}

export async function getWeatherSummary(
  rawUrl = "https://wttr.in/?format=3",
): Promise<string> {
  const url = safeUrl(rawUrl);
  let response;
  try {
    response = await requestHttp({
      method: "GET", url: url.toString(), timeoutMs: 10_000, maxBytes: 4096,
    });
  } catch (error) {
    throw new NetworkUtilityError(error instanceof HttpClientError
      ? "Weather lookup failed (network, size or timeout)" : "Weather lookup failed");
  }
  if (response.status !== 200) {
    throw new NetworkUtilityError(
      "Weather lookup rejected (HTTP " + response.status + ")", response.status,
    );
  }
  const summary = response.text
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, "")
    .trim();
  if (!summary) throw new NetworkUtilityError("Empty weather response");
  return summary;
}

/**
 * Inspect the final URL in an ordinary GET redirect chain. This is not a URL
 * shortening service. Refuses credential-bearing URLs and unsafe redirects.
 * Never exposes URLs or server response bodies in error messages.
 */
export async function resolveRedirectTarget(
  rawUrl: string, options: { maxRedirects?: number; timeoutMs?: number } = {},
): Promise<string> {
  const limit = Number.isSafeInteger(options.maxRedirects) &&
    (options.maxRedirects ?? -1) >= 0 && (options.maxRedirects ?? 0) <= 10
    ? options.maxRedirects! : 5;
  const timeout = Number.isSafeInteger(options.timeoutMs) &&
    (options.timeoutMs ?? 0) > 0 ? options.timeoutMs! : 10_000;
  const signal = AbortSignal.timeout(timeout);
  let url = safeUrl(rawUrl);
  for (let count = 0; count <= limit; count++) {
    let response: Response;
    try {
      response = await fetch(url.toString(), {
        method: "GET",
        redirect: "manual",
        signal,
        headers: { accept: "*/*" },
      });
    } catch {
      throw new NetworkUtilityError("URL resolution failed (network or timeout)");
    }
    try {
      if ([301, 302, 303, 307, 308].includes(response.status)) {
        if (count === limit) throw new NetworkUtilityError("Too many URL redirects");
        const location = response.headers.get("location");
        if (!location) throw new NetworkUtilityError("URL redirect missing target");
        let next: URL;
        try { next = safeUrl(new URL(location, url).toString()); }
        catch { throw new NetworkUtilityError("Unsafe URL redirect"); }
        if (url.protocol === "https:" && next.protocol !== "https:") {
          throw new NetworkUtilityError("Unsafe URL redirect");
        }
        url = next;
        continue;
      }
      if (response.status < 200 || response.status >= 300) {
        throw new NetworkUtilityError("URL request rejected (HTTP " + response.status + ")", response.status);
      }
      return url.toString();
    } finally {
      await response.body?.cancel().catch(() => {});
    }
  }
  throw new NetworkUtilityError("Too many URL redirects");
}
