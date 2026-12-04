/** Bounded, atomic HTTP download without shell commands or URL-bearing process argv. */
import { randomBytes } from "node:crypto";
import { open, rename, unlink } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";

export class DownloadError extends Error {
  constructor(message: string, public readonly status?: number) {
    super(message);
    this.name = "DownloadError";
  }
}

export interface DownloadResult {
  bytes: number;
}

function parseDownloadUrl(raw: string): URL {
  let url: URL;
  try { url = new URL(raw); }
  catch { throw new DownloadError("Invalid download URL"); }
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (!(url.protocol === "https:" || (url.protocol === "http:" && local)) ||
      url.username || url.password || url.hash || !url.hostname) {
    throw new DownloadError("Download requires HTTPS or loopback HTTP without credentials");
  }
  return url;
}

/** Never include response bodies, URLs or filesystem paths in thrown messages. */
export async function downloadFile(
  rawUrl: string,
  outputPath: string,
  options: { maxBytes?: number; timeoutMs?: number } = {},
): Promise<DownloadResult> {
  if (!outputPath || outputPath.includes("\0")) {
    throw new DownloadError("Invalid download destination");
  }
  const maxBytes = Number.isSafeInteger(options.maxBytes) &&
    (options.maxBytes ?? 0) > 0 ? options.maxBytes! : 64 * 1024 * 1024;
  const timeout = Number.isSafeInteger(options.timeoutMs) &&
    (options.timeoutMs ?? 0) > 0 ? options.timeoutMs! : 20_000;
  const initial = parseDownloadUrl(rawUrl);
  let url = initial;
  let response: Response | undefined;
  const signal = AbortSignal.timeout(timeout);
  for (let redirects = 0; redirects <= 5; redirects++) {
    try {
      response = await fetch(url.toString(), {
        method: "GET",
        headers: { accept: "*/*" },
        redirect: "manual",
        signal,
      });
    } catch {
      throw new DownloadError("Download request failed (network or timeout)");
    }
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      await response.body?.cancel().catch(() => {});
      if (redirects === 5) throw new DownloadError("Too many download redirects");
      const location = response.headers.get("location");
      if (!location) throw new DownloadError("Download redirect missing target");
      let next: URL;
      try { next = parseDownloadUrl(new URL(location, url).toString()); }
      catch { throw new DownloadError("Unsafe download redirect"); }
      if (url.protocol === "https:" && next.protocol !== "https:") {
        throw new DownloadError("Unsafe download redirect");
      }
      url = next;
      continue;
    }
    break;
  }
  if (!response || response.status !== 200) {
    await response?.body?.cancel().catch(() => {});
    throw new DownloadError(
      "Download request rejected (HTTP " + (response?.status ?? "unknown") + ")",
      response?.status,
    );
  }
  const sizeHint = response.headers.get("content-length");
  if (sizeHint !== null && /^\d+$/.test(sizeHint) && Number(sizeHint) > maxBytes) {
    await response.body?.cancel().catch(() => {});
    throw new DownloadError("Download exceeds configured size limit");
  }
  const target = resolve(outputPath);
  const temp = join(dirname(target), "." + basename(target) + "." +
    randomBytes(10).toString("hex") + ".part");
  let handle: Awaited<ReturnType<typeof open>> | undefined;
  let bytes = 0;
  try {
    handle = await open(temp, "wx", 0o600);
    const reader = response.body?.getReader();
    if (reader) {
      while (true) {
        let chunk: ReadableStreamReadResult<Uint8Array>;
        try {
          chunk = await reader.read();
        } catch {
          throw new DownloadError("Download interrupted");
        }
        if (chunk.done) break;
        const part = chunk.value;
        bytes += part.byteLength;
        if (bytes > maxBytes) {
          await reader.cancel().catch(() => {});
          throw new DownloadError("Download exceeds configured size limit");
        }
        let offset = 0;
        while (offset < part.length) {
          const result = await handle.write(part, offset, part.length - offset);
          if (result.bytesWritten <= 0) throw new DownloadError("Download file write failed");
          offset += result.bytesWritten;
        }
      }
    }
    await handle.close();
    handle = undefined;
    await rename(temp, target);
    return { bytes };
  } catch (error) {
    if (error instanceof DownloadError) throw error;
    throw new DownloadError("Download failed (file or network error)");
  } finally {
    if (handle) await handle.close().catch(() => {});
    await unlink(temp).catch(() => {});
  }
}
