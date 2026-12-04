/** Shell-free, bounded HTTP integrations for DevMate's core AI commands. */
import { HttpClientError, requestHttp, type HttpResult } from "./http-client";

export type CoreAiProvider = "openai" | "anthropic" | "gemini" | "openrouter" | "kimi" | "together" | "perplexity";

export interface CoreAiRequest {
  method: "POST";
  url: string;
  headers: Record<string, string>;
  body: string;
}

const PROVIDERS = {
  openai: {
    key: "OPENAI_API_KEY", model: "OPENAI_MODEL", defaultModel: "gpt-4.1-mini",
  },
  anthropic: {
    key: "ANTHROPIC_API_KEY", model: "ANTHROPIC_MODEL", defaultModel: "claude-sonnet-4-5",
  },
  gemini: {
    key: "GEMINI_API_KEY", model: "GEMINI_MODEL", defaultModel: "gemini-2.5-flash",
  },
  openrouter: {
    key: "OPENROUTER_API_KEY", model: "OPENROUTER_MODEL", defaultModel: "openai/gpt-3.5-turbo",
  },
  kimi: {
    key: "KIMI_API_KEY", model: "KIMI_MODEL", defaultModel: "kimi-chat",
  },
  together: {
    key: "TOGETHER_API_KEY", model: "TOGETHER_MODEL", defaultModel: "mistralai/Mixtral-8x7B-Instruct-v0.1",
  },
  perplexity: {
    key: "PERPLEXITY_KEY", model: "PERPLEXITY_MODEL", defaultModel: "llama-3-sonar-small-32k-online",
  },
} as const;

/** Offline configuration diagnostic; never return credentials or model override values. */
export function coreProviderStatus(env: Record<string, string | undefined> = process.env) {
  return (Object.keys(PROVIDERS) as CoreAiProvider[]).map(provider => {
    const spec = PROVIDERS[provider];
    const keyNames = provider === "perplexity" ? [spec.key, "PERPLEXITY_API_KEY"] : [spec.key];
    const credentialPresent = keyNames.some(name => Boolean(env[name]?.trim()));
    let configuration: "missing-credential" | "invalid-model" | "configured" = "missing-credential";
    if (credentialPresent) {
      try { buildCoreAiRequest(provider, "configuration check", env); configuration = "configured"; }
      catch { configuration = "invalid-model"; }
    }
    return { provider, configuration, credentialVariables: keyNames, modelVariable: spec.model,
      modelOverridePresent: Boolean(env[spec.model]), connectivity: "not-tested" as const };
  });
}

// Fixed endpoints preserve the existing provider contracts; model IDs are JSON data.
const COMPATIBLE_ENDPOINTS = {
  openrouter: "https://openrouter.ai/api/v1/chat/completions",
  kimi: "https://api.moonshot.cn/v1/chat/completions",
  together: "https://api.together.xyz/v1/chat/completions",
  perplexity: "https://api.perplexity.ai/chat/completions",
} as const;

export function buildCoreAiRequest(
  provider: CoreAiProvider,
  prompt: string,
  env: Record<string, string | undefined> = process.env,
  maxTokens = 2048,
): CoreAiRequest {
  if (!Object.prototype.hasOwnProperty.call(PROVIDERS, provider)) throw new HttpClientError("Unsupported AI provider");
  const spec = PROVIDERS[provider];
  if (!spec) throw new HttpClientError("Unsupported AI provider");
  if (typeof prompt !== "string" || !prompt.trim()) {
    throw new HttpClientError("AI prompt is required");
  }
  const key = env[spec.key] || (provider === "perplexity" ? env.PERPLEXITY_API_KEY : undefined);
  if (!key) throw new HttpClientError(`Missing ${spec.key} environment variable`);
  const model = env[spec.model] || spec.defaultModel;
  const compatible = provider === "openrouter" || provider === "kimi" ||
    provider === "together" || provider === "perplexity";
  const validModel = compatible
    ? model.length <= 200 && /^[A-Za-z0-9][A-Za-z0-9._:-]*(?:\/[A-Za-z0-9][A-Za-z0-9._:-]*)*$/.test(model)
    : /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/.test(model);
  if (!validModel) {
    throw new HttpClientError("Invalid AI model identifier");
  }
  if (!Number.isSafeInteger(maxTokens) || maxTokens < 1 || maxTokens > 16_384) {
    throw new HttpClientError("Invalid max tokens");
  }

  const headers: Record<string, string> = {
    accept: "application/json",
    "content-type": "application/json",
  };
  if (provider === "openai") {
    headers.authorization = `Bearer ${key}`;
    return {
      method: "POST",
      url: "https://api.openai.com/v1/chat/completions",
      headers,
      body: JSON.stringify({
        model,
        messages: [{ role: "user", content: prompt }],
        max_tokens: maxTokens,
      }),
    };
  }
  if (provider === "anthropic") {
    headers["x-api-key"] = key;
    headers["anthropic-version"] = "2023-06-01";
    return {
      method: "POST",
      url: "https://api.anthropic.com/v1/messages",
      headers,
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        messages: [{ role: "user", content: prompt }],
      }),
    };
  }
  if (provider === "openrouter" || provider === "kimi" ||
      provider === "together" || provider === "perplexity") {
    headers.authorization = `Bearer ${key}`;
    return {
      method: "POST",
      url: COMPATIBLE_ENDPOINTS[provider],
      headers,
      body: JSON.stringify({ model, messages: [{ role: "user", content: prompt }], max_tokens: maxTokens }),
    };
  }
  // Gemini keys belong in a header, never a query string or an executable argv.
  headers["x-goog-api-key"] = key;
  return {
    method: "POST",
    url: `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    headers,
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
  };
}

/** Preserve all characters in prompts; sanitize transport exceptions. */
export function requestCoreAi(
  provider: CoreAiProvider,
  prompt: string,
  env: Record<string, string | undefined> = process.env,
  maxTokens = 2048,
): Promise<HttpResult> {
  return requestHttp(buildCoreAiRequest(provider, prompt, env, maxTokens));
}
