import { expect, test } from "bun:test";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  WhatsAppRequestError, buildWhatsAppTextRequest, sendWhatsAppText,
} from "./whatsapp-http";

async function mockWhatsApp() {
  const received: Array<{ path?: string; authorization?: string; type?: string; body: string }> = [];
  const server = createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk.toString("utf8");
    received.push({
      path: req.url, authorization: req.headers.authorization,
      type: req.headers["content-type"], body,
    });
    res.setHeader("content-type", "application/json");
    if (req.url?.includes("reject")) {
      res.statusCode = 401;
      res.end(JSON.stringify({ error: "private-provider-details" }));
    } else if (req.url?.includes("bad-json")) {
      res.statusCode = 200;
      res.end("not JSON: private-provider-details");
    } else if (req.url?.includes("no-id")) {
      res.statusCode = 200;
      res.end(JSON.stringify({ messages: [], error: "private-provider-details" }));
    } else {
      res.statusCode = 200;
      res.end(JSON.stringify({
        messaging_product: "whatsapp", messages: [{ id: "wamid.test123" }],
      }));
    }
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (!address || typeof address === "string") throw Error("Missing mock port");
  return {
    base: "http://127.0.0.1:" + address.port,
    received,
    close: () => new Promise<void>((resolve, reject) =>
      server.close(error => error ? reject(error) : resolve())),
  };
}

test("WhatsApp sends native JSON, preserving quotes Unicode and shell metacharacters", async () => {
  const mock = await mockWhatsApp();
  const message = "quote ' \" ✨ \n $(touch sentinel) & = %";
  const token = "secret-token-$(touch sentinel)";
  const phoneBase = mock.base + "/v22.0/123456789";
  try {
    const built = buildWhatsAppTextRequest(phoneBase, token, "+18005551234", message);
    expect(built.method).toBe("POST");
    expect(built.url).toBe(phoneBase + "/messages");
    expect(built.headers.authorization).toBe("Bearer " + token);
    expect(built.headers["content-type"]).toBe("application/json");
    expect(JSON.parse(built.body)).toEqual({
      messaging_product: "whatsapp", to: "18005551234",
      type: "text", text: { body: message },
    });
    const messageId = await sendWhatsAppText(phoneBase, token, "+18005551234", message);
    expect(messageId).toBe("wamid.test123");
    expect(mock.received).toHaveLength(1);
    expect(mock.received[0].authorization).toBe("Bearer " + token);
    expect(mock.received[0].path).toBe("/v22.0/123456789/messages");
    expect(JSON.parse(mock.received[0].body)).toEqual(JSON.parse(built.body));
  } finally { await mock.close(); }
});

test("WhatsApp rejects invalid numbers, oversized messages and unsafe API URLs", () => {
  const base = "https://graph.facebook.com/v22.0/123456789";
  const call = (url: string, number = "+18005551234", msg = "hello") =>
    buildWhatsAppTextRequest(url, "secret-token", number, msg);
  expect(() => call(base, "123;touch")).toThrow(WhatsAppRequestError);
  expect(() => call(base, "not-a-number")).toThrow(WhatsAppRequestError);
  expect(() => call(base, "+18005551234", "")).toThrow(WhatsAppRequestError);
  expect(() => call(base, "+18005551234", "x".repeat(4097)))
    .toThrow(WhatsAppRequestError);
  expect(() => call("http://example.com/v22.0/123")).toThrow(WhatsAppRequestError);
  expect(() => call("https://user:pass@example.com/v22.0/123"))
    .toThrow(WhatsAppRequestError);
  expect(() => call(base + "?access_token=secret")).toThrow(WhatsAppRequestError);
  expect(() => call(base + "/messages")).toThrow(WhatsAppRequestError);
  expect(() => call("https://graph.facebook.com/")).toThrow(WhatsAppRequestError);
  expect(() => buildWhatsAppTextRequest(base, "", "+18005551234", "hello"))
    .toThrow(WhatsAppRequestError);
});

test("WhatsApp rejects unsuccessful, malformed or unconfirmed API replies without leaking secrets", async () => {
  const mock = await mockWhatsApp();
  const secret = "ultra-secret-token";
  try {
    for (const [suffix, messagePart] of [
      ["/reject", "HTTP 401"],
      ["/bad-json", "Invalid WhatsApp API response"],
      ["/no-id", "did not confirm message acceptance"],
    ]) {
      try {
        await sendWhatsAppText(mock.base + suffix, secret, "+18005551234", "private message");
        throw Error("Expected WhatsApp failure");
      } catch (error) {
        expect(error).toBeInstanceOf(WhatsAppRequestError);
        expect((error as Error).message).toContain(messagePart);
        expect((error as Error).message).not.toContain(secret);
        expect((error as Error).message).not.toContain("private-provider-details");
        expect((error as Error).message).not.toContain("private message");
      }
    }
  } finally { await mock.close(); }
});

test("WhatsApp CLI never invokes curl or Python with untrusted messages", async () => {
  const source = readFileSync(join(import.meta.dir, "index.ts"), "utf8");
  const handler = source.split('case "whatsapp": case "wa":')[1]
    ?.split('case "messenger": case "fb-msg":')[0];
  expect(handler).toBeDefined();
  expect(handler).toContain("sendWhatsAppText(");
  expect(handler).not.toContain("execSync");
  expect(handler).not.toContain("curl");
  expect(handler).not.toContain("pywhatkit");

  const dir = mkdtempSync(join(tmpdir(), "devmate-whatsapp-"));
  try {
    const child = spawn(process.execPath, [
      "run", join(import.meta.dir, "index.ts"),
      "whatsapp-send", "123;touch", "malicious", "message",
    ], {
      cwd: dir,
      env: {
        ...process.env, HOME: dir, NO_COLOR: "1",
        WHATSAPP_API_URL: "http://127.0.0.1:1/v22.0/123",
        WHATSAPP_TOKEN: "ultra-secret-token",
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let output = "";
    child.stdout.on("data", chunk => output += chunk.toString());
    child.stderr.on("data", chunk => output += chunk.toString());
    const exit = await new Promise<number | null>((resolve, reject) => {
      child.once("error", reject);
      child.once("close", resolve);
    });
    expect(exit).toBe(0);
    expect(output).toContain("Recipient must be an international phone number");
    expect(output).not.toContain("ultra-secret-token");
    expect(existsSync(join(dir, "sentinel"))).toBe(false);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}, 60_000);
