import { expect, test } from "bun:test";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { EmailRequestError, buildMailgunEmail, buildSendGridEmail, deliverEmail } from "./email-http";

async function startApi() {
  const requests: Array<{
    method?: string; path?: string; authorization?: string; body: string; contentType?: string;
  }> = [];
  const server = createServer(async (req, res) => {
    let body = "";
    for await (const c of req) body += c.toString("utf8");
    requests.push({
      method: req.method, path: req.url,
      authorization: req.headers.authorization, body,
      contentType: req.headers["content-type"],
    });
    res.statusCode = req.url?.startsWith("/rejected") ? 401 : 202;
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify({ error: "super-secret-response-payload" }));
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (!address || typeof address === "string") throw Error("Missing mock port");
  return {
    url: "http://127.0.0.1:" + address.port,
    requests,
    close: () => new Promise<void>((resolve, reject) =>
      server.close(err => err ? reject(err) : resolve())),
  };
}

test("SendGrid builds valid JSON with Unicode, quotes and shell metacharacters", async () => {
  const api = await startApi();
  const message = "quoted ' \" 你好 ✨ \n $(touch sentinel)";
  const key = "secret-key-$(touch sentinel)";
  try {
    const built = buildSendGridEmail("user@example.com", "Test ✨", message, key,
      "verified@example.com");
    expect(built.url).toBe("https://api.sendgrid.com/v3/mail/send");
    expect(built.headers.authorization).toBe("Bearer " + key);
    expect(JSON.parse(built.body)).toEqual({
      personalizations: [{ to: [{ email: "user@example.com" }] }],
      from: { email: "verified@example.com" },
      subject: "Test ✨",
      content: [{ type: "text/plain", value: message }],
    });
    await deliverEmail({ ...built, url: api.url + "/success" });
    expect(api.requests).toHaveLength(1);
    expect(api.requests[0].body).toBe(built.body);
    expect(api.requests[0].contentType).toBe("application/json");
    expect(api.requests[0].authorization).toBe("Bearer " + key);
  } finally { await api.close(); }
});

test("Mailgun builds form encoding and Basic auth without shell execution", async () => {
  const api = await startApi();
  const text = "hey &=+' \"\n✨ $(touch sentinel)";
  const key = "unsafe-'$(touch sentinel)";
  try {
    const built = buildMailgunEmail(
      "recipient@example.com", "Quarterly report", text, key, "mg.example.com",
      "sender@example.com", "eu",
    );
    expect(built.url).toBe("https://api.eu.mailgun.net/v3/mg.example.com/messages");
    expect(built.headers.authorization).toBe(
      "Basic " + Buffer.from("api:" + key).toString("base64"),
    );
    expect(built.headers["content-type"]).toBe("application/x-www-form-urlencoded");
    expect(Object.fromEntries(new URLSearchParams(built.body))).toEqual({
      from: "sender@example.com", to: "recipient@example.com",
      subject: "Quarterly report", text,
    });
    await deliverEmail({ ...built, url: api.url + "/success" });
    expect(api.requests[0].authorization).toBe(built.headers.authorization);
    expect(api.requests[0].body).toBe(built.body);
  } finally { await api.close(); }
});

test("email requests reject invalid inputs and redact provider errors", async () => {
  expect(() => buildSendGridEmail("to@example.com", "subject", "body", "token", ""))
    .toThrow("SENDGRID_FROM_EMAIL is required");
  expect(() => buildSendGridEmail("bad\nrecipient", "subject", "body", "token",
    "sender@example.com")).toThrow(EmailRequestError);
  expect(() => buildMailgunEmail("user@example.com", "subject", "body",
    "token", "evil.example.com/path")).toThrow(EmailRequestError);
  expect(() => buildMailgunEmail("user@example.com", "subject", "body",
    "token", "mg.example.com", "sender@example.com", "other" as "eu"))
    .toThrow(EmailRequestError);
  const api = await startApi();
  try {
    const req = buildSendGridEmail("to@example.com", "subject", "body",
      "secret-key", "sender@example.com");
    await expect(deliverEmail({ ...req, url: api.url + "/rejected" }))
      .rejects.toThrow("Email provider rejected request (HTTP 401)");
    try {
      await deliverEmail({ ...req, url: api.url + "/rejected" });
      throw Error("Expected rejection");
    } catch (err) {
      expect((err as Error).message).not.toContain("secret-key");
      expect((err as Error).message).not.toContain("super-secret-response-payload");
      expect((err as EmailRequestError).status).toBe(401);
    }
  } finally { await api.close(); }
});

test("email CLI handlers use native transport without shell interpolation", async () => {
  const src = readFileSync(join(import.meta.dir, "index.ts"), "utf8");
  const emailHandlers = src.split('case "sendgrid-send": case "sgs":')[1]
    ?.split("// ===== CLOUD SERVICES =====")[0];
  expect(emailHandlers).toBeDefined();
  expect(emailHandlers).toContain("deliverEmail(");
  expect(emailHandlers).not.toContain("execSync");
  expect(emailHandlers).not.toContain("curl -");
  const cwd = mkdtempSync(join(tmpdir(), "devmate-email-"));
  try {
    const child = spawn(process.execPath, [
      "run", join(import.meta.dir, "index.ts"),
      "sendgrid-send", "recipient@example.com", "subject", "payload",
    ], {
      cwd,
      env: {
        ...process.env, HOME: cwd, NO_COLOR: "1",
        SENDGRID_API_KEY: "secret-token", SENDGRID_FROM_EMAIL: "",
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let output = "";
    child.stdout.on("data", data => output += data.toString());
    child.stderr.on("data", data => output += data.toString());
    const exit = await new Promise<number | null>((resolve, reject) => {
      child.once("error", reject);
      child.once("close", resolve);
    });
    expect(exit).toBe(0);
    expect(output).toContain("SENDGRID_FROM_EMAIL");
    expect(output).not.toContain("secret-token");
    expect(existsSync(join(cwd, "sentinel"))).toBe(false);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}, 60_000);
