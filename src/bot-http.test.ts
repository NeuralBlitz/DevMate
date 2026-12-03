import { expect, test } from "bun:test";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { BotRequestError, buildDiscordBotGet, buildDiscordChannelPost,
  buildSlackBotPost, buildGroupMePost, requestBotApi } from "./bot-http";

async function startMock() {
  const requests: Array<{ method?: string; path?: string; auth?: string; body: string }> = [];
  const server = createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk.toString("utf8");
    requests.push({ method: req.method, path: req.url,
      auth: req.headers.authorization, body });
    res.setHeader("content-type", "application/json");
    if (req.url === "/unauthorized") {
      res.statusCode = 403;
      res.end(JSON.stringify({ error: "private-response-token" }));
    } else if (req.url === "/groupme-accepted") {
      res.statusCode = 202;
      res.end();
    } else if (req.url === "/groupme-redirect") {
      res.statusCode = 302;
      res.setHeader("location", "/unexpected");
      res.end("private-response-token");
    } else if (req.url === "/slack-null") {
      res.end("null");
    } else if (req.url === "/slack-error") {
      res.statusCode = 200;
      res.end(JSON.stringify({ ok: false, error: "private-response-token" }));
    } else {
      res.statusCode = 200;
      res.end(JSON.stringify({ ok: true }));
    }
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (!address || typeof address === "string") throw Error("Missing test port");
  return {
    url: "http://127.0.0.1:" + address.port,
    requests,
    close: () => new Promise<void>((resolve, reject) =>
      server.close(err => err ? reject(err) : resolve())),
  };
}

test("Discord bot GET and channel POST preserve credentials and literal JSON", async () => {
  const api = await startMock();
  try {
    const token = "secret-$(touch sentinel)";
    const get = buildDiscordBotGet(["users", "@me"], token);
    expect(get.url).toBe("https://discord.com/api/v10/users/@me");
    expect(get.headers.authorization).toBe("Bot " + token);
    await requestBotApi({ ...get, url: api.url + "/get" }, "discord");
    expect(api.requests[0]).toMatchObject({
      method: "GET", path: "/get", auth: "Bot " + token, body: "",
    });

    const message = "quote ' \" ✨ \n $(touch sentinel)";
    const post = buildDiscordChannelPost("123456789", message, token);
    expect(post.url).toBe("https://discord.com/api/v10/channels/123456789/messages");
    expect(JSON.parse(post.body!)).toEqual({ content: message });
    await requestBotApi({ ...post, url: api.url + "/post" }, "discord");
    expect(api.requests[1]).toMatchObject({
      method: "POST", path: "/post", auth: "Bot " + token, body: post.body,
    });
  } finally { await api.close(); }
});

test("Slack bot rejects HTTP 200 with ok:false and encodes the channel/text safely", async () => {
  const api = await startMock();
  try {
    const token = "secret-slack-$(touch sentinel)";
    const msg = "hello ' \" \n✨ $(touch sentinel)";
    const post = buildSlackBotPost("chat.postMessage", msg, token, "C123456789");
    expect(post.url).toBe("https://slack.com/api/chat.postMessage");
    expect(JSON.parse(post.body!)).toEqual({ text: msg, channel: "C123456789" });
    await requestBotApi({ ...post, url: api.url + "/slack-ok" }, "slack");
    expect(api.requests[0]?.auth).toBe("Bearer " + token);
    try {
      await requestBotApi({ ...post, url: api.url + "/slack-error" }, "slack");
      throw Error("Expected Slack rejection");
    } catch (err) {
      expect(err).toBeInstanceOf(BotRequestError);
      expect((err as Error).message).not.toContain("private-response-token");
      expect((err as Error).message).not.toContain(token);
    }
    try {
      await requestBotApi({ ...post, url: api.url + "/unauthorized" }, "slack");
      throw Error("Expected HTTP rejection");
    } catch (err) {
      expect((err as BotRequestError).status).toBe(403);
      expect((err as Error).message).not.toContain("private-response-token");
    }
  } finally { await api.close(); }
});

test("bot HTTP builders reject malicious API path segments and invalid IDs", () => {
  expect(() => buildDiscordBotGet(["users", "../secret"], "token"))
    .toThrow(BotRequestError);
  expect(() => buildDiscordBotGet(["@me", "$(touch sentinel)"], "token"))
    .toThrow(BotRequestError);
  expect(() => buildDiscordChannelPost("123;echo", "hello", "token"))
    .toThrow(BotRequestError);
  expect(() => buildDiscordChannelPost("123", "x".repeat(2001), "token"))
    .toThrow(BotRequestError);
  expect(() => buildSlackBotPost("../bad", "msg", "token")).toThrow(BotRequestError);
  expect(() => buildSlackBotPost("chat.postMessage", "msg", "token", "C123;echo"))
    .toThrow(BotRequestError);
});

test("bot CLI command dispatchers never interpolate into a host shell", async () => {
  const src = readFileSync(join(import.meta.dir, "index.ts"), "utf8");
  const discord = src.split('case "discord-bot": case "dcbot":')[1]
    ?.split('case "slack":')[0];
  const slack = src.split('case "slack-bot": case "slack-api":')[1]
    ?.split('case "whatsapp": case "wa":')[0];
  for (const segment of [discord, slack]) {
    expect(segment).toBeDefined();
    expect(segment).toContain("requestBotApi");
    expect(segment).not.toContain("execSync");
    expect(segment).not.toContain("curl");
  }
  const cwd = mkdtempSync(join(tmpdir(), "devmate-bots-"));
  try {
    const child = spawn(process.execPath,
      ["run", join(import.meta.dir, "index.ts"),
       "discord-channel", "bad;touch", "hello"],
      { cwd, env: { ...process.env, HOME: cwd, NO_COLOR: "1",
        DISCORD_BOT_TOKEN: "secret-token" }, stdio: ["ignore", "pipe", "pipe"] },
    );
    let output = "";
    child.stdout.on("data", data => output += data.toString());
    child.stderr.on("data", data => output += data.toString());
    const exit = await new Promise<number | null>((resolve, reject) => {
      child.once("error", reject);
      child.once("close", resolve);
    });
    expect(exit).toBe(0);
    expect(output).toContain("Invalid Discord channel identifier");
    expect(output).not.toContain("secret-token");
    expect(existsSync(join(cwd, "sentinel"))).toBe(false);
  } finally { rmSync(cwd, { recursive: true, force: true }); }
}, 60_000);

test("GroupMe posts literal JSON and accepts an empty 202 response", async () => {
  const api = await startMock();
  try {
    const botId = "secret-groupme-'\"";
    const message = "quote ' \" ✨ \n $(touch sentinel)";
    const post = buildGroupMePost(message, botId);
    expect(post.url).toBe("https://api.groupme.com/v3/bots/post");
    expect(post.headers["content-type"]).toBe("application/json");
    expect(JSON.parse(post.body!)).toEqual({ bot_id: botId, text: message });
    const result = await requestBotApi({ ...post, url: api.url + "/groupme-accepted" }, "groupme");
    expect(result.status).toBe(202);
    expect(result.text).toBe("");
    expect(api.requests[0]).toMatchObject({
      method: "POST", path: "/groupme-accepted", body: post.body,
    });
  } finally { await api.close(); }
});

test("GroupMe rejects missing inputs, non-2xx responses and redirects without leaking credentials", async () => {
  expect(() => buildGroupMePost("hello", "")).toThrow(BotRequestError);
  expect(() => buildGroupMePost("   ", "token")).toThrow(BotRequestError);
  const api = await startMock();
  try {
    const botId = "groupme-private-bot-id";
    const post = buildGroupMePost("hello", botId);
    for (const [path, status] of [["/unauthorized", 403], ["/groupme-redirect", 302]] as const) {
      try {
        await requestBotApi({ ...post, url: api.url + path }, "groupme");
        throw Error("Expected GroupMe rejection");
      } catch (err) {
        expect(err).toBeInstanceOf(BotRequestError);
        expect((err as BotRequestError).status).toBe(status);
        expect((err as Error).message).not.toContain(botId);
        expect((err as Error).message).not.toContain("private-response-token");
      }
    }
    expect(api.requests.map(req => req.path)).toEqual(["/unauthorized", "/groupme-redirect"]);
  } finally { await api.close(); }
});

test("GroupMe CLI dispatch uses the native API helper without shell interpolation", () => {
  const src = readFileSync(join(import.meta.dir, "index.ts"), "utf8");
  const groupme = src.split('case "groupme":')[1]?.split('case "manychat":')[0];
  expect(groupme).toBeDefined();
  expect(groupme).toContain("requestBotApi(buildGroupMePost");
  expect(groupme).not.toContain("execSync");
  expect(groupme).not.toContain("encodeURIComponent");
  expect(groupme).not.toContain("curl");
});

test("Slack null response is rejected as a typed provider error", async () => {
  const api = await startMock();
  try {
    const req = buildSlackBotPost("chat.postMessage", "hello", "test-key");
    await expect(requestBotApi({ ...req, url: api.url + "/slack-null" }, "slack")).rejects.toBeInstanceOf(BotRequestError);
  } finally { await api.close(); }
});
