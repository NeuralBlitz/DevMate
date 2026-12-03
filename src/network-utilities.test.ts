import { expect, test } from "bun:test";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  getWeatherSummary, resolveRedirectTarget, NetworkUtilityError,
} from "./network-utilities";

async function mockHttp() {
  const urls: string[] = [];
  const server = createServer((req, res) => {
    const path = new URL(req.url || "/", "http://localhost").pathname;
    urls.push(req.url || "");
    if (path === "/weather") {
      res.statusCode = 200;
      res.end("Kansas City: 10C and clear\n");
    } else if (path === "/weather-error") {
      res.statusCode = 503;
      res.end("do-not-display-provider-secret");
    } else if (path === "/weather-empty") {
      res.statusCode = 200;
      res.end("  \n");
    } else if (path === "/weather-large") {
      res.statusCode = 200;
      res.end("x".repeat(5000));
    } else if (path === "/start") {
      res.statusCode = 302;
      res.setHeader("location", "/middle");
      res.end();
    } else if (path === "/middle") {
      res.statusCode = 301;
      res.setHeader("location", "/end");
      res.end();
    } else if (path === "/unsafe") {
      res.statusCode = 302;
      res.setHeader("location", "http://example.com/secret-url");
      res.end();
    } else if (path === "/loop") {
      res.statusCode = 302;
      res.setHeader("location", "/loop");
      res.end();
    } else if (path === "/missing-target") {
      res.statusCode = 301;
      res.end();
    } else if (path === "/failure") {
      res.statusCode = 401;
      res.end("do-not-display-provider-secret");
    } else {
      res.statusCode = 200;
      res.end("body should never be printed by resolver");
    }
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const addr = server.address();
  if (!addr || typeof addr === "string") throw new Error("Missing port");
  return {
    base: "http://127.0.0.1:" + addr.port,
    urls,
    close: () => new Promise<void>((resolve, reject) =>
      server.close(e => e ? reject(e) : resolve())),
  };
}

test("weather reads short plain-text forecasts through native HTTP", async () => {
  const mock = await mockHttp();
  try {
    expect(await getWeatherSummary(mock.base + "/weather")).toBe("Kansas City: 10C and clear");
    expect(mock.urls).toEqual(["/weather"]);
    await expect(getWeatherSummary(mock.base + "/weather-error"))
      .rejects.toThrow("HTTP 503");
    await expect(getWeatherSummary(mock.base + "/weather-empty"))
      .rejects.toThrow("Empty weather response");
    await expect(getWeatherSummary(mock.base + "/weather-large"))
      .rejects.toThrow("Weather lookup failed");
  } finally {
    await mock.close();
  }
});

test("redirect inspector follows bounded GET redirects and returns only final URL", async () => {
  const mock = await mockHttp();
  try {
    const target = await resolveRedirectTarget(mock.base + "/start");
    expect(target).toBe(mock.base + "/end");
    expect(mock.urls).toEqual(["/start", "/middle", "/end"]);
    await expect(resolveRedirectTarget(mock.base + "/loop"))
      .rejects.toThrow("Too many URL redirects");
    await expect(resolveRedirectTarget(mock.base + "/missing-target"))
      .rejects.toThrow("URL redirect missing target");
    await expect(resolveRedirectTarget(mock.base + "/unsafe"))
      .rejects.toThrow("Unsafe URL redirect");
    await expect(resolveRedirectTarget(mock.base + "/failure"))
      .rejects.toThrow("URL request rejected (HTTP 401)");
  } finally {
    await mock.close();
  }
});

test("network shortcuts refuse unsafe schemes, credentials and remote cleartext", async () => {
  for (const url of [
    "file:///etc/passwd", "http://example.com/file",
    "https://user:secret@example.com/private", "ftp://example.com/file",
    "javascript:alert(1)", "not-a-url", "https://example.com/file#token",
  ]) {
    await expect(resolveRedirectTarget(url)).rejects.toThrow(NetworkUtilityError);
    await expect(getWeatherSummary(url)).rejects.toThrow(NetworkUtilityError);
  }
});

test("CLI URL shortcut never executes input through a host shell", async () => {
  const mock = await mockHttp();
  const dir = mkdtempSync(join(tmpdir(), "devmate-short-url-"));
  try {
    const malicious = "$(touch" + "$" + "{IFS}sentinel)";
    const child = spawn(process.execPath, [
      "run", join(import.meta.dir, "index.ts"),
      "short", mock.base + "/start?value=" + malicious,
    ], {
      cwd: dir,
      env: { ...process.env, HOME: dir, NO_COLOR: "1" },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let output = "";
    child.stdout.on("data", value => output += value.toString("utf8"));
    child.stderr.on("data", value => output += value.toString("utf8"));
    const status = await new Promise<number | null>((resolve, reject) => {
      child.once("error", reject);
      child.once("close", resolve);
    });
    expect(status).toBe(0);
    expect(output.trim()).toBe(mock.base + "/end");
    expect(existsSync(join(dir, "sentinel"))).toBe(false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
    await mock.close();
  }
}, 60_000);

test("shortcut handlers contain no curl subprocess or undefined error variable", () => {
  const source = readFileSync(join(import.meta.dir, "index.ts"), "utf8");
  const block = source.split('case "weather":')[1]?.split('case "qr":')[0];
  expect(block).toContain("getWeatherSummary(");
  expect(block).toContain("resolveRedirectTarget(");
  expect(block).not.toContain("execSync");
  expect(block).not.toContain("curl");
  expect(block).not.toContain('handleError("weather", e');
  expect(block).not.toContain('handleError("shorten", e');
});
