import { expect, test } from "bun:test";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { coreProviderStatus, buildCoreAiRequest, type CoreAiProvider } from "./core-ai-http";
import { HttpClientError, requestHttp } from "./http-client";

async function localEndpoint() {
  const calls: Array<{ method?: string; headers: Record<string, string | string[] | undefined>; body: string }> = [];
  const server = createServer(async (req, res) => {
    let body = "";
    for await (const chunk of req) body += chunk.toString("utf8");
    calls.push({ method: req.method, headers: req.headers, body });
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify({ ok: true }));
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (!address || typeof address === "string") throw Error("Local test port missing");
  return {
    url: `http://127.0.0.1:${address.port}/echo`,
    calls,
    close: () => new Promise<void>((resolve, reject) =>
      server.close(e => e ? reject(e) : resolve())),
  };
}

import { buildCohereRequest } from "./cohere-http";

test("Cohere v2 request preserves literal prompt and validates model and key", () => {
  const prompt = "hello ' \" ✨";
  const req = buildCohereRequest(prompt, "test-token");
  expect(req.url).toBe("https://api.cohere.com/v2/chat");
  expect(req.headers.authorization).toBe("Bearer test-token");
  expect(JSON.parse(req.body)).toMatchObject({ messages: [{ role: "user", content: prompt }], max_tokens: 512 });
  expect(() => buildCohereRequest(prompt, "")).toThrow(HttpClientError);
  expect(() => buildCohereRequest(prompt, "test-token", "../bad")).toThrow(HttpClientError);
});

test("core AI provider requests preserve literal prompts and credential headers", async () => {
  const endpoint = await localEndpoint();
  const prompt = "quoted \"double\" and 'single'\n\t✨ $(touch${IFS}sentinel); echo no-shell";
  const env = {
    OPENAI_API_KEY: "openai-TEST-'$(touch${IFS}sentinel)",
    ANTHROPIC_API_KEY: "anthropic-test",
    GEMINI_API_KEY: "gemini-test",
    OPENAI_MODEL: "gpt-4.1-mini",
    ANTHROPIC_MODEL: "claude-sonnet-4-5",
    GEMINI_MODEL: "gemini-2.5-flash",
  };
  const cwd = mkdtempSync(join(tmpdir(), "devmate-ai-http-"));
  try {
    const providers: CoreAiProvider[] = ["openai", "anthropic", "gemini"];
    for (const provider of providers) {
      const options = buildCoreAiRequest(provider, prompt, env);
      expect(options.method).toBe("POST");
      expect(options.url.startsWith("https://")).toBe(true);
      expect(options.url).not.toContain("test");
      const body = JSON.parse(options.body);
      const text = provider === "gemini"
        ? body.contents[0].parts[0].text : body.messages[0].content;
      expect(text).toBe(prompt);
      const response = await requestHttp({ ...options, url: endpoint.url });
      expect(response.status).toBe(200);
      expect(endpoint.calls.at(-1)?.method).toBe("POST");
      expect(endpoint.calls.at(-1)?.body).toBe(options.body);
    }
    expect(endpoint.calls[0]?.headers.authorization).toBe("Bearer " + env.OPENAI_API_KEY);
    expect(endpoint.calls[1]?.headers["x-api-key"]).toBe(env.ANTHROPIC_API_KEY);
    expect(endpoint.calls[1]?.headers["anthropic-version"]).toBe("2023-06-01");
    expect(endpoint.calls[2]?.headers["x-goog-api-key"]).toBe(env.GEMINI_API_KEY);
    expect(endpoint.calls[2]?.headers.authorization).toBeUndefined();
    expect(existsSync(join(cwd, "sentinel"))).toBe(false);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
    await endpoint.close();
  }
});

import { buildReplicateRequest } from "./replicate-http";

test("Replicate prediction request supports version IDs and named models", () => {
  const prompt = "literal ' \" ✨";
  for (const id of ["a".repeat(64), "owner/model", "owner/model:" + "b".repeat(64)]) {
    const req = buildReplicateRequest(id, prompt, "test-token");
    expect(req.url).toBe("https://api.replicate.com/v1/predictions");
    expect(req.headers.authorization).toBe("Bearer test-token");
    expect(JSON.parse(req.body)).toEqual({ version: id, input: { prompt } });
  }
  expect(() => buildReplicateRequest("https://invalid.test", prompt, "test-token")).toThrow(HttpClientError);
});

test("core AI requests reject invalid model IDs without exposing secrets", () => {
  expect(() => buildCoreAiRequest("openai", "hello", {})).toThrow(
    "Missing OPENAI_API_KEY",
  );
  expect(() => buildCoreAiRequest("gemini", "", { GEMINI_API_KEY: "hidden" }))
    .toThrow(HttpClientError);
  for (const model of ["bad/model", "quoted \" model", "bad$(touch /tmp/sentinel)"]) {
    try {
      buildCoreAiRequest("anthropic", "hello", {
        ANTHROPIC_API_KEY: "private-key-123", ANTHROPIC_MODEL: model,
      });
      throw Error("Expected invalid model");
    } catch (e) {
      expect(e).toBeInstanceOf(HttpClientError);
      expect((e as Error).message).not.toContain("private-key-123");
    }
  }
  expect(() => buildCoreAiRequest("openai", "test", {
    OPENAI_API_KEY: "private",
  }, 100_000)).toThrow(HttpClientError);
});

import { buildHfInferenceRequest } from "./hf-inference-http";

test("HF Inference router request validates model path and preserves input", () => {
  const text = "hello ' \" ✨";
  const req = buildHfInferenceRequest("org/model", text, "test-token");
  expect(req.url).toBe("https://router.huggingface.co/hf-inference/models/org/model");
  expect(req.headers.authorization).toBe("Bearer test-token");
  expect(JSON.parse(req.body)).toEqual({ inputs: text });
  for (const model of ["../model", "org/../secret", "https://host/model", "org/model?token=x"]) {
    expect(() => buildHfInferenceRequest(model, text, "test-token")).toThrow(HttpClientError);
  }
});

test("all core AI CLI handlers are shell-free", () => {
  const source = readFileSync(join(import.meta.dir, "index.ts"), "utf8");
  const gemini = source.split('case "gemini": case "google-ai":')[1]
    ?.split('case "google-auth":')[0];
  const core = source.split('case "openai": case "chatgpt":')[1]
    ?.split('case "huggingface": case "hf":')[0];
  expect(gemini).toBeDefined();
  expect(core).toBeDefined();
  expect(gemini).not.toContain("execSync");
  expect(core).not.toContain("execSync");
  expect(gemini).toContain('requestCoreAi("gemini"');
  expect(core).toContain('requestCoreAi("openai"');
  expect(core).toContain('requestCoreAi("anthropic"');
});

async function runCli(args: string[], cwd: string, env: Record<string, string>) {
  const child = spawn(process.execPath, ["run", join(import.meta.dir, "index.ts"), ...args], {
    cwd, env: { ...process.env, HOME: cwd, NO_COLOR: "1", ...env },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  child.stdout.on("data", data => output += data.toString());
  child.stderr.on("data", data => output += data.toString());
  const code = await new Promise<number | null>((resolve, reject) => {
    child.once("error", reject);
    child.once("close", resolve);
  });
  return { code, output };
}

test("CLI rejects unsafe model identifiers without invoking providers or leaking keys", async () => {
  const cwd = mkdtempSync(join(tmpdir(), "devmate-ai-cli-"));
  try {
    const cases = [
      { cmd: "openai", key: "OPENAI_API_KEY", model: "OPENAI_MODEL" },
      { cmd: "claude", key: "ANTHROPIC_API_KEY", model: "ANTHROPIC_MODEL" },
      { cmd: "gemini", key: "GEMINI_API_KEY", model: "GEMINI_MODEL" },
      { cmd: "anthropic-api", key: "ANTHROPIC_API_KEY", model: "ANTHROPIC_MODEL" },
    ];
    for (const item of cases) {
      const output = await runCli([item.cmd, "hello"], cwd, {
        [item.key]: "secret-api-key-unique",
        [item.model]: "bad/model",
      });
      expect(output.code).toBe(0);
      expect(output.output).toContain("Invalid AI model identifier");
      expect(output.output).not.toContain("secret-api-key-unique");
    }
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}, 60_000);

test("compatible AI providers use fixed HTTPS endpoints and preserve literal JSON prompts", async () => {
  const endpoint = await localEndpoint();
  const prompt = "quotes ' \" and Unicode ✨\n$(touch sentinel)";
  const cases = [
    ["openrouter", "OPENROUTER_API_KEY", "OPENROUTER_MODEL", "openai/example:free", "https://openrouter.ai/api/v1/chat/completions"],
    ["kimi", "KIMI_API_KEY", "KIMI_MODEL", "moonshot-example", "https://api.moonshot.cn/v1/chat/completions"],
    ["together", "TOGETHER_API_KEY", "TOGETHER_MODEL", "org/example-v1", "https://api.together.xyz/v1/chat/completions"],
    ["perplexity", "PERPLEXITY_API_KEY", "PERPLEXITY_MODEL", "sonar", "https://api.perplexity.ai/chat/completions"],
  ] as const;
  try {
    for (const [provider, key, modelKey, model, url] of cases) {
      const secret = "private-key-" + provider;
      const req = buildCoreAiRequest(provider, prompt, { [key]: secret, [modelKey]: model }, 512);
      expect(req.url).toBe(url);
      expect(req.headers.authorization).toBe("Bearer " + secret);
      expect(JSON.parse(req.body)).toEqual({ model, messages: [{ role: "user", content: prompt }], max_tokens: 512 });
      const response = await requestHttp({ ...req, url: endpoint.url });
      expect(response.status).toBe(200);
      expect(endpoint.calls.at(-1)?.headers.authorization).toBe("Bearer " + secret);
      expect(endpoint.calls.at(-1)?.body).toBe(req.body);
      for (const invalid of ["https://evil.example/model", "../secret", "org//model", "a b", "a".repeat(201)]) {
        expect(() => buildCoreAiRequest(provider, prompt, { [key]: secret, [modelKey]: invalid }))
          .toThrow("Invalid AI model identifier");
      }
      expect(() => buildCoreAiRequest(provider, prompt, {})).toThrow(HttpClientError);
    }
    const legacy = buildCoreAiRequest("perplexity", prompt, { PERPLEXITY_KEY: "legacy-key" });
    expect(legacy.headers.authorization).toBe("Bearer legacy-key");
  } finally { await endpoint.close(); }
});

test("compatible AI CLI dispatchers use native transport", () => {
  const source = readFileSync(join(import.meta.dir, "index.ts"), "utf8");
  for (const provider of ["openrouter", "kimi", "together", "perplexity"]) {
    const segment = source.split('case "' + provider + '":')[1]?.split(/\n    case "/)[0];
    expect(segment).toBeDefined();
    expect(segment).toContain('requestCoreAi("' + provider + '"');
    expect(segment).not.toContain("execSync");
    expect(segment).not.toContain("curl");
  }
});

import { buildFlowiseRequest, buildDataRobotRequest } from "./deployment-http";

test("configurable deployment requests validate bases, preserve literal JSON and isolate credentials", async () => {
  const endpoint = await localEndpoint();
  const text = "quotes ' \" and Unicode ✨\n$(touch sentinel)";
  try {
    const flow = buildFlowiseRequest("https://flow.example.test/prefix/", "flow-123", text, "flow-key");
    expect(flow.url).toBe("https://flow.example.test/prefix/api/v1/prediction/flow-123");
    expect(JSON.parse(flow.body)).toEqual({ question: text, streaming: false });
    expect(flow.headers.authorization).toBe("Bearer flow-key");
    expect(buildFlowiseRequest("http://localhost:3000", "flow", "question").headers.authorization).toBeUndefined();
    const result = await requestHttp({ ...flow, url: endpoint.url });
    expect(result.status).toBe(200);
    expect(endpoint.calls.at(-1)?.body).toBe(flow.body);
    const data = buildDataRobotRequest("https://data.example.test/api/v2/", "data-key");
    expect(data.url).toBe("https://data.example.test/api/v2/");
    expect(data.headers.authorization).toBe("Bearer data-key");
    expect((await requestHttp({ ...data, url: endpoint.url })).status).toBe(200);
    expect(endpoint.calls.at(-1)?.headers.authorization).toBe("Bearer data-key");
    for (const base of ["http://remote.example.test", "https://u:p@example.test", "https://example.test?key=secret", "file:///tmp/x"]) {
      expect(() => buildDataRobotRequest(base, "private-key")).toThrow(HttpClientError);
      expect(() => buildFlowiseRequest(base, "flow", text)).toThrow(HttpClientError);
    }
    for (const id of ["../secret", "a/b", "%2e", "bad?token=1"]) {
      expect(() => buildFlowiseRequest("https://flow.example.test", id, text)).toThrow(HttpClientError);
    }
    expect(() => buildDataRobotRequest("https://data.example.test", "")).toThrow(HttpClientError);
  } finally { await endpoint.close(); }
});

test("Flowise and DataRobot handlers use native transport", () => {
  const source = readFileSync(join(import.meta.dir, "index.ts"), "utf8");
  for (const [name, helper] of [["flowise", "requestFlowise"], ["datarobot", "requestDataRobot"]]) {
    const segment = source.split('case "' + name + '":')[1]?.split(/\n    case "/)[0];
    expect(segment).toContain(helper);
    expect(segment).not.toContain("execSync");
    expect(segment).not.toContain("curl");
test("core provider status is offline, deterministic and secret-free", () => {
  const result = coreProviderStatus({
    OPENAI_API_KEY: "do-not-print-key",
    OPENAI_MODEL: "do-not-print-model",
    ANTHROPIC_API_KEY: "private-token",
    ANTHROPIC_MODEL: "../invalid",
    PERPLEXITY_API_KEY: "alternate-token",
    GEMINI_API_KEY: "   ",
  });
  expect(result.length).toBe(7);
  expect(result.find(p => p.provider === "openai")?.configuration).toBe("configured");
  expect(result.find(p => p.provider === "anthropic")?.configuration).toBe("invalid-model");
  expect(result.find(p => p.provider === "perplexity")?.configuration).toBe("configured");
  expect(result.find(p => p.provider === "gemini")?.configuration).toBe("missing-credential");
  expect(result.every(p => p.connectivity === "not-tested")).toBe(true);
  for (const secret of ["do-not-print-key", "do-not-print-model", "private-token", "alternate-token", "../invalid"]) {
    expect(JSON.stringify(result)).not.toContain(secret);
  }
});
