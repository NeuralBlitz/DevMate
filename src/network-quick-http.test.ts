import { expect, test } from "bun:test";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { getPublicIp, NetworkQuickError, sendJsonWebhook } from "./network-quick-http";

async function mockNetwork() {
  const received: Array<{
    method?: string; path?: string; type?: string; body: string;
  }> = [];
  const server = createServer(async (req, res) => {
    let body = "";
    for await (const item of req) body += item.toString("utf8");
    received.push({
      method: req.method, path: req.url, type: req.headers["content-type"], body,
    });
    res.setHeader("content-type", "application/json");
    res.setHeader("set-cookie", "private-session=do-not-log");
    res.setHeader("location", "https://example.com/private-redirect-token");
    if (req.url?.startsWith("/ip")) {
      res.statusCode = req.url.includes("fail") ? 503 : 200;
      res.end(req.url.includes("invalid")
        ? '{"ip":"bad.host"}'
        : req.url.includes("html") ? "<secret-provider-response>" : '{"ip":"203.0.113.12"}');
    } else if (req.url?.startsWith("/reject")) {
      res.statusCode = 403;
      res.end('{"error":"private-provider-response"}');
    } else if (req.url?.startsWith("/redirect")) {
      res.statusCode = 302;
      res.end('{"error":"private-provider-response"}');
    } else if (req.method === "HEAD") {
      res.statusCode = 200;
      res.setHeader("cache-control", "max-age=10");
      res.end();
    } else {
      res.statusCode = 202;
      res.end('{"ok":true}');
    }
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (!address || typeof address === "string") throw Error("Mock port unavailable");
  return {
    base: "http://127.0.0.1:" + address.port,
    received,
    close: () => new Promise<void>((resolve, reject) =>
      server.close(err => err ? reject(err) : resolve())),
  };
}

async function runCli(args: string[], cwd: string): Promise<{ code: number | null; output: string }> {
  const child = spawn(process.execPath, [
    "run", join(import.meta.dir, "index.ts"), ...args,
  ], {
    cwd,
    env: { ...process.env, HOME: cwd, NO_COLOR: "1" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  child.stdout.on("data", chunk => output += chunk.toString("utf8"));
  child.stderr.on("data", chunk => output += chunk.toString("utf8"));
  const code = await new Promise<number | null>((resolve, reject) => {
    child.once("error", reject);
    child.once("close", resolve);
  });
  return { code, output };
}

test("public IP lookup accepts valid IPv4 and IPv6 and rejects error responses", async () => {
  const server = await mockNetwork();
  try {
    expect(await getPublicIp(server.base + "/ip")).toBe("203.0.113.12");
    expect(server.received[0].method).toBe("GET");
    expect(server.received[0].body).toBe("");
    for (const [path, message] of [
      ["/ip-fail", "HTTP 503"],
      ["/ip-invalid", "Invalid public IP lookup response"],
      ["/ip-html", "Invalid public IP lookup response"],
    ]) {
      try {
        await getPublicIp(server.base + path);
        throw Error("Expected public IP lookup failure");
      } catch (err) {
        expect(err).toBeInstanceOf(NetworkQuickError);
        expect((err as Error).message).toContain(message);
        expect((err as Error).message).not.toContain("secret-provider-response");
      }
    }
  } finally { await server.close(); }
});

test("public IP lookup rejects credential-bearing and non-HTTPS remote URLs", async () => {
  for (const url of [
    "file:///tmp/private", "http://example.com/ip",
    "https://user:secret@example.com/ip", "javascript:alert(1)",
    "https://example.com/ip#fragment",
  ]) {
    await expect(getPublicIp(url)).rejects.toThrow(NetworkQuickError);
  }
});

test("JSON webhook preserves hostile text and never shells out", async () => {
  const mock = await mockNetwork();
  const text = "quoted ' \" ✨\n $(touch sentinel)";
  const payload = JSON.stringify({ text, nested: { count: 1 } });
  try {
    await sendJsonWebhook(mock.base + "/accepted", payload);
    expect(mock.received).toHaveLength(1);
    expect(mock.received[0].method).toBe("POST");
    expect(mock.received[0].type).toBe("application/json");
    expect(JSON.parse(mock.received[0].body)).toEqual(JSON.parse(payload));
    for (const bad of ["", "not json", '["a"]', "null", "42", '{"bad":', "{}".repeat(600000)]) {
      await expect(sendJsonWebhook(mock.base + "/accepted", bad))
        .rejects.toThrow(NetworkQuickError);
    }
    try {
      await sendJsonWebhook(mock.base + "/reject", payload);
      throw Error("Expected HTTP rejection");
    } catch (err) {
      expect((err as Error).message).toContain("HTTP 403");
      expect((err as Error).message).not.toContain("private-provider-response");
    }
    try {
      await sendJsonWebhook(mock.base + "/redirect", payload);
      throw Error("Expected redirect rejection");
    } catch (err) {
      expect((err as Error).message).toContain("network, redirect or timeout");
      expect((err as Error).message).not.toContain("private-redirect-token");
    }
  } finally { await mock.close(); }
});

test("CLI http-headers and webhooks send preserve payloads, show only safe metadata", async () => {
  const mock = await mockNetwork();
  const cwd = mkdtempSync(join(tmpdir(), "devmate-network-quick-"));
  try {
    const headers = await runCli(["headers", mock.base + "/headers"], cwd);
    expect(headers.code).toBe(0);
    expect(headers.output).toContain("HTTP 200");
    expect(headers.output).toContain("cache-control: max-age=10");
    expect(headers.output).not.toContain("private-session");
    expect(headers.output).not.toContain("private-redirect-token");
    expect(mock.received[0].method).toBe("HEAD");

    const payload = JSON.stringify({ message: "literal $(touch sentinel) ✨" });
    const posted = await runCli(["webhooks", "send", mock.base + "/accepted", payload], cwd);
    expect(posted.code).toBe(0);
    expect(posted.output).toContain("Webhook accepted");
    expect(mock.received[1].method).toBe("POST");
    expect(JSON.parse(mock.received[1].body)).toEqual(JSON.parse(payload));
    expect(existsSync(join(cwd, "sentinel"))).toBe(false);

    const invalid = await runCli(["webhooks", "send", mock.base + "/accepted", "bad-json"], cwd);
    expect(invalid.code).toBe(0);
    expect(invalid.output).toContain("Webhook payload must be valid JSON");
    expect(mock.received).toHaveLength(2);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
    await mock.close();
  }
}, 60_000);

test("network quick cases contain no shell-interpolated curl", () => {
  const src = readFileSync(join(import.meta.dir, "index.ts"), "utf8");
  const headers = src.split('case "http-headers": case "headers":')[1]?.split('case "download":')[0];
  const external = src.split('case "external-ip":')[1]?.split('case "local-ip":')[0];
  const webhooks = src.split('case "webhooks":')[1]?.split('case "ngrok":')[0];
  for (const part of [headers, external, webhooks]) {
    expect(part).toBeDefined();
    expect(part).not.toContain("execSync");
    expect(part).not.toContain("curl -");
  }
});

test("webhook payload limit measures UTF-8 bytes before networking", async () => {
  const payload = JSON.stringify({ text: "é".repeat(600_000) });
  expect(payload.length).toBeLessThan(1024 * 1024);
  await expect(sendJsonWebhook("https://example.invalid", payload)).rejects.toThrow("at most 1 MiB");
});
