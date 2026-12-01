import { expect, test } from "bun:test";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { readFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  KnowledgeApiError, buildNotionRequest, buildReadwiseHighlightsRequest, requestKnowledgeApi,
} from "./knowledge-http";

const ID = "01234567-89ab-cdef-0123-456789abcdef";

async function mockKnowledgeApi() {
  const received: Array<{
    method?: string; path?: string; auth?: string; version?: string; contentType?: string; body: string;
  }> = [];
  const server = createServer(async (req, res) => {
    let body = "";
    for await (const part of req) body += part.toString("utf8");
    received.push({
      method: req.method, path: req.url, auth: req.headers.authorization,
      version: req.headers["notion-version"], contentType: req.headers["content-type"],
      body,
    });
    res.setHeader("content-type", "application/json");
    if (req.url?.startsWith("/reject")) {
      res.statusCode = 403;
      res.end(JSON.stringify({ error: "secret-provider-response" }));
    } else {
      res.statusCode = 200;
      res.end(JSON.stringify({ object: "list", results: [{ id: "mock" }] }));
    }
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const addr = server.address();
  if (!addr || typeof addr === "string") throw Error("Mock port missing");
  return {
    url: "http://127.0.0.1:" + addr.port,
    received,
    close: () => new Promise<void>((resolve, reject) =>
      server.close(e => e ? reject(e) : resolve())),
  };
}

test("Notion pages and legacy database queries use header credentials and literal UUIDs", async () => {
  const api = await mockKnowledgeApi();
  const key = "secret-$(touch sentinel)";
  try {
    const page = buildNotionRequest("page", ID, key, api.url + "/v1");
    expect(page.url).toBe(api.url + "/v1/pages/" + ID);
    expect(page.method).toBe("GET");
    expect(page.body).toBeUndefined();
    expect(page.headers.authorization).toBe("Bearer " + key);
    expect(page.headers["notion-version"]).toBe("2022-06-28");
    await requestKnowledgeApi(page);
    expect(api.received[0]).toMatchObject({
      method: "GET", path: "/v1/pages/" + ID,
      auth: "Bearer " + key, version: "2022-06-28", body: "",
    });
    const query = buildNotionRequest("database-query", ID, key, api.url + "/v1");
    expect(query.url).toBe(api.url + "/v1/databases/" + ID + "/query");
    expect(query.method).toBe("POST");
    expect(query.body).toBe("{}");
    await requestKnowledgeApi(query);
    expect(api.received[1]).toMatchObject({
      method: "POST", path: "/v1/databases/" + ID + "/query",
      auth: "Bearer " + key, version: "2022-06-28",
      contentType: "application/json", body: "{}",
    });
  } finally { await api.close(); }
});

test("Readwise highlights use token header and never embed secrets in URLs", async () => {
  const api = await mockKnowledgeApi();
  const key = "reader-key-$(touch sentinel)";
  try {
    const request = buildReadwiseHighlightsRequest(key, api.url + "/api/v2");
    expect(request.url).toBe(api.url + "/api/v2/highlights/");
    expect(request.headers.authorization).toBe("Token " + key);
    expect(request.method).toBe("GET");
    const response = await requestKnowledgeApi(request);
    expect(JSON.parse(response.text).results).toHaveLength(1);
    expect(api.received[0]).toMatchObject({
      method: "GET", path: "/api/v2/highlights/", auth: "Token " + key,
      body: "",
    });
  } finally { await api.close(); }
});

test("Notion and Readwise resource builders reject unsafe paths, URLs and missing tokens", () => {
  for (const id of ["", "../pages/secret", "bad;touch", ID + "/../../", "hello world"]) {
    expect(() => buildNotionRequest("page", id, "test")).toThrow(KnowledgeApiError);
  }
  expect(() => buildNotionRequest("page", ID, "")).toThrow("NOTION_KEY");
  expect(() => buildReadwiseHighlightsRequest("")).toThrow("READWISE_KEY");
  for (const base of [
    "file:///tmp/key", "http://example.com/v1",
    "https://user:secret@example.com/v1", "https://example.com/v1?key=secret",
  ]) {
    expect(() => buildNotionRequest("page", ID, "key", base))
      .toThrow(KnowledgeApiError);
    expect(() => buildReadwiseHighlightsRequest("key", base))
      .toThrow(KnowledgeApiError);
  }
});

test("provider failures redact response bodies, API keys and bearer-token URLs", async () => {
  const api = await mockKnowledgeApi();
  const key = "super-secret-token";
  try {
    const request = buildNotionRequest("page", ID, key, api.url + "/v1");
    try {
      await requestKnowledgeApi({ ...request, url: api.url + "/reject" });
      throw Error("Expected failed HTTP response");
    } catch (err) {
      expect(err).toBeInstanceOf(KnowledgeApiError);
      expect((err as KnowledgeApiError).status).toBe(403);
      expect((err as Error).message).not.toContain(key);
      expect((err as Error).message).not.toContain("secret-provider-response");
      expect((err as Error).message).not.toContain(api.url);
    }
  } finally { await api.close(); }
});

test("Notion and Readwise CLI handlers use no shell and reject malformed resource IDs", async () => {
  const src = readFileSync(join(import.meta.dir, "index.ts"), "utf8");
  const notionHandler = src.split('case "notion": case "notion-db": case "notion-page":')[1]
    ?.split('case "obsidian":')[0];
  const readwiseHandler = src.split('case "readwise":')[1]?.split('case "logseq":')[0];
  for (const section of [notionHandler, readwiseHandler]) {
    expect(section).toBeDefined();
    expect(section).toContain("requestKnowledgeApi(");
    expect(section).not.toContain("execSync");
    expect(section).not.toContain("curl");
  }
  const cwd = mkdtempSync(join(tmpdir(), "devmate-knowledge-"));
  try {
    const child = spawn(process.execPath, [
      "run", join(import.meta.dir, "index.ts"), "notion", "../bad;touch",
    ], {
      cwd,
      env: { ...process.env, HOME: cwd, NO_COLOR: "1", NOTION_KEY: "super-secret-token" },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let output = "";
    child.stdout.on("data", data => output += data.toString("utf8"));
    child.stderr.on("data", data => output += data.toString("utf8"));
    const status = await new Promise<number | null>((resolve, reject) => {
      child.once("error", reject);
      child.once("close", resolve);
    });
    expect(status).toBe(0);
    expect(output).toContain("Invalid Notion resource identifier");
    expect(output).not.toContain("super-secret-token");
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}, 60_000);
