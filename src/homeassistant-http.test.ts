import { expect, test } from "bun:test";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  buildHomeAssistantRequest, HomeAssistantRequestError, requestHomeAssistant,
} from "./homeassistant-http";

async function mockApi() {
  const calls: Array<{ url: string; method: string; auth: string | undefined }> = [];
  const server = createServer((req, res) => {
    calls.push({ url: req.url || "", method: req.method || "",
      auth: req.headers.authorization });
    res.setHeader("content-type", "application/json");
    if (req.url === "/api/reject") {
      res.statusCode = 403;
      res.end('{"error":"private-provider-secret"}');
    } else if (req.url === "/api/redirect") {
      res.statusCode = 302;
      res.setHeader("location", "https://example.com/private-provider-secret");
      res.end();
    } else {
      res.statusCode = 200;
      res.end('{"entity_id":"sensor.test","state":"on"}');
    }
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const addr = server.address();
  if (!addr || typeof addr === "string") throw Error("No mock HTTP listener");
  return {
    url: "http://127.0.0.1:" + addr.port,
    calls,
    close: () => new Promise<void>((resolve, reject) =>
      server.close(e => e ? reject(e) : resolve())),
  };
}

test("Home Assistant builds normalized native GET with token only in headers", async () => {
  const mock = await mockApi();
  const token = "secret-token-$(touch sentinel)";
  try {
    for (const [endpoint, expectedPath] of [
      ["", "/api/states"],
      ["states", "/api/states"],
      ["api/states", "/api/states"],
      ["/api/states/sensor.front_door", "/api/states/sensor.front_door"],
      ["config", "/api/config"],
    ]) {
      const req = buildHomeAssistantRequest(mock.url, endpoint, token);
      expect(req.method).toBe("GET");
      expect(req.url).toBe(mock.url + expectedPath);
      expect(req.headers.authorization).toBe("Bearer " + token);
      expect(req.url).not.toContain(token);
      const response = await requestHomeAssistant(mock.url, endpoint, token);
      expect(JSON.parse(response.text).state).toBe("on");
      expect(mock.calls.at(-1)).toMatchObject({
        url: expectedPath, method: "GET", auth: "Bearer " + token,
      });
    }
  } finally { await mock.close(); }
});

test("Home Assistant validates endpoints, URL credentials and non-TLS remote access", () => {
  const base = "https://home.example.com";
  for (const bad of [
    "../secrets", "states/../../config", "states;touch", "api/states?token=private",
    "states/#unsafe", "%2e%2e", "a//b",
  ]) {
    expect(() => buildHomeAssistantRequest(base, bad, "secret"))
      .toThrow("Invalid Home Assistant API endpoint");
  }
  for (const unsafe of [
    "file:///etc/passwd", "http://home.example.com:8123",
    "https://admin:secret@home.example.com",
    "https://home.example.com?token=secret",
  ]) {
    expect(() => buildHomeAssistantRequest(unsafe, "states", "secret"))
      .toThrow(HomeAssistantRequestError);
  }
  const optedIn = buildHomeAssistantRequest("http://192.168.1.40:8123",
    "api/states", "secret", true);
  expect(optedIn.url).toBe("http://192.168.1.40:8123/api/states");
  expect(() => buildHomeAssistantRequest(base, "states", ""))
    .toThrow("HOMEASSISTANT_TOKEN");
});

test("Home Assistant handles 403 and redirect errors without exposing responses or tokens", async () => {
  const mock = await mockApi();
  const token = "super-secret-token";
  try {
    for (const [endpoint, expected] of [
      ["reject", "HTTP 403"], ["redirect", "HTTP 302"],
    ]) {
      try {
        await requestHomeAssistant(mock.url, endpoint, token);
        throw Error("Expected error");
      } catch (error) {
        expect(error).toBeInstanceOf(HomeAssistantRequestError);
        expect((error as Error).message).toContain(expected);
        expect((error as Error).message).not.toContain(token);
        expect((error as Error).message).not.toContain("private-provider-secret");
        expect((error as Error).message).not.toContain(mock.url);
      }
    }
  } finally { await mock.close(); }
});

test("Home Assistant CLI passes literal endpoints and never invokes a shell", async () => {
  const src = readFileSync(join(import.meta.dir, "index.ts"), "utf8");
  const handler = src.split('case "homeassistant-cmd": case "ha": {')[1]
    ?.split('case "mqtt-sub": case "mqttsub": {')[0];
  expect(handler).toContain("requestHomeAssistant(");
  expect(handler).not.toContain("execSync");
  expect(handler).not.toContain("curl");
  const mock = await mockApi();
  const cwd = mkdtempSync(join(tmpdir(), "devmate-ha-"));
  try {
    const child = spawn(process.execPath, [
      "run", join(import.meta.dir, "index.ts"), "ha", "api/states",
    ], {
      cwd,
      env: { ...process.env, HOME: cwd, NO_COLOR: "1",
        HOMEASSISTANT_URL: mock.url, HOMEASSISTANT_TOKEN: "private-key" },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let output = "";
    child.stdout.on("data", d => output += d.toString());
    child.stderr.on("data", d => output += d.toString());
    const exit = await new Promise<number | null>((resolve, reject) => {
      child.once("error", reject);
      child.once("close", resolve);
    });
    expect(exit).toBe(0);
    expect(output).toContain('"entity_id": "sensor.test"');
    expect(output).not.toContain("private-key");
    expect(mock.calls.at(-1)?.url).toBe("/api/states");
    expect(mock.calls.at(-1)?.auth).toBe("Bearer private-key");
  } finally {
    rmSync(cwd, { recursive: true, force: true });
    await mock.close();
  }
}, 60_000);
