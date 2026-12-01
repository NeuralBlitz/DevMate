import { expect, test } from "bun:test";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { downloadFile, DownloadError } from "./download-http";

const BYTES = Buffer.from([0, 255, 1, 10, 226, 152, 131]);

async function mockDownloadServer() {
  const received: string[] = [];
  const server = createServer((req, res) => {
    received.push(req.url || "");
    if (req.url?.startsWith("/redirect")) {
      res.statusCode = 302;
      res.setHeader("location", "/binary");
      res.end();
    } else if (req.url?.startsWith("/unsafe")) {
      res.statusCode = 302;
      res.setHeader("location", "http://non-loopback.example/private-token");
      res.end();
    } else if (req.url?.startsWith("/loop")) {
      res.statusCode = 302;
      res.setHeader("location", "/loop");
      res.end();
    } else if (req.url?.startsWith("/notfound")) {
      res.statusCode = 404;
      res.end("secret-provider-response");
    } else if (req.url?.startsWith("/too-large")) {
      res.statusCode = 200;
      res.setHeader("content-length", String(BYTES.length + 100));
      res.end(Buffer.alloc(BYTES.length + 100));
    } else if (req.url?.startsWith("/binary")) {
      res.statusCode = 200;
      res.setHeader("content-type", "application/octet-stream");
      res.end(BYTES);
    } else {
      res.statusCode = 200;
      res.end("small literal file; $(touch sentinel)\n");
    }
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (!address || typeof address === "string") throw Error("No mock server port");
  return {
    base: "http://127.0.0.1:" + address.port,
    received,
    close: () => new Promise<void>((resolve, reject) =>
      server.close(err => err ? reject(err) : resolve())),
  };
}

test("downloadFile preserves binary bytes and follows bounded local redirects", async () => {
  const mock = await mockDownloadServer();
  const cwd = mkdtempSync(join(tmpdir(), "devmate-download-"));
  try {
    const file = join(cwd, "image-$(touch sentinel).bin");
    const result = await downloadFile(mock.base + "/redirect", file);
    expect(result.bytes).toBe(BYTES.length);
    expect(readFileSync(file)).toEqual(BYTES);
    expect(mock.received).toEqual(["/redirect", "/binary"]);
    expect(existsSync(join(cwd, "sentinel"))).toBe(false);
    expect(readdirSync(cwd)).toEqual(["image-$(touch sentinel).bin"]);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
    await mock.close();
  }
});

test("downloadFile rejects protocol, credential, and redirect injection", async () => {
  const mock = await mockDownloadServer();
  const cwd = mkdtempSync(join(tmpdir(), "devmate-download-"));
  try {
    for (const url of [
      "file:///tmp/secrets", "http://example.com/path",
      "https://user:secret@example.com/path", "javascript:alert(1)",
      "https://example.com/path#token", "not-a-url",
    ]) {
      await expect(downloadFile(url, join(cwd, "bad.bin")))
        .rejects.toThrow(DownloadError);
    }
    await expect(downloadFile(mock.base + "/unsafe", join(cwd, "bad.bin")))
      .rejects.toThrow("Unsafe download redirect");
    await expect(downloadFile(mock.base + "/loop", join(cwd, "bad.bin")))
      .rejects.toThrow("Too many download redirects");
    expect(readdirSync(cwd)).toEqual([]);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
    await mock.close();
  }
});

test("downloadFile handles failed and oversized requests without overwriting destination", async () => {
  const mock = await mockDownloadServer();
  const cwd = mkdtempSync(join(tmpdir(), "devmate-download-"));
  const destination = join(cwd, "existing.txt");
  writeFileSync(destination, "original data");
  try {
    for (const [path, maxBytes, expected] of [
      ["/notfound", 20, "HTTP 404"],
      ["/too-large", 12, "Download exceeds configured size limit"],
      ["/binary", 3, "Download exceeds configured size limit"],
    ] as const) {
      try {
        await downloadFile(mock.base + path, destination, { maxBytes });
        throw Error("Expected failed download");
      } catch (err) {
        expect(err).toBeInstanceOf(DownloadError);
        expect((err as Error).message).toContain(expected);
        expect((err as Error).message).not.toContain("secret-provider-response");
      }
      expect(readFileSync(destination, "utf8")).toBe("original data");
      expect(readdirSync(cwd)).toEqual(["existing.txt"]);
    }
    await downloadFile(mock.base + "/binary", destination);
    expect(readFileSync(destination)).toEqual(BYTES);
    expect(readdirSync(cwd)).toEqual(["existing.txt"]);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
    await mock.close();
  }
});

test("download CLI treats output filename and URL as literal arguments", async () => {
  const mock = await mockDownloadServer();
  const cwd = mkdtempSync(join(tmpdir(), "devmate-download-cli-"));
  const filename = "literal-$(touch" + "${IFS}" + "sentinel).txt";
  try {
    const child = spawn(process.execPath, [
      "run", join(import.meta.dir, "index.ts"),
      "download", mock.base + "/text?q=$(touch" + "${IFS}" + "sentinel)", filename,
    ], {
      cwd,
      env: { ...process.env, HOME: cwd, NO_COLOR: "1" },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let output = "";
    child.stdout.on("data", part => output += part.toString("utf8"));
    child.stderr.on("data", part => output += part.toString("utf8"));
    const exit = await new Promise<number | null>((resolve, reject) => {
      child.once("error", reject);
      child.once("close", resolve);
    });
    expect(exit).toBe(0);
    expect(output).toContain("Downloaded");
    expect(readFileSync(join(cwd, filename), "utf8"))
      .toBe("small literal file; $(touch sentinel)\n");
    expect(existsSync(join(cwd, "sentinel"))).toBe(false);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
    await mock.close();
  }
}, 60_000);

test("download handler never shells out or uses curl", () => {
  const source = readFileSync(join(import.meta.dir, "index.ts"), "utf8");
  const segment = source.split('case "download": {')[1]
    ?.split("// ===== JSON QUICK =====")[0];
  expect(segment).toBeDefined();
  expect(segment).toContain("downloadFile(");
  expect(segment).not.toContain("execSync");
  expect(segment).not.toContain("curl");
});
