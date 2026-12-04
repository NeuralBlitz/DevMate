import { HttpClientError, requestHttp } from "./http-client";

export function buildCohereRequest(prompt: string, key: string, model = "command-a-03-2025") {
  if (!key.trim()) throw new HttpClientError("COHERE_API_KEY is required");
  if (!prompt.trim()) throw new HttpClientError("Cohere prompt is required");
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(model)) throw new HttpClientError("Invalid Cohere model");
  return { method: "POST", url: "https://api.cohere.com/v2/chat",
    headers: { authorization: "Bearer " + key, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ model, messages: [{ role: "user", content: prompt }], max_tokens: 512, stream: false }) };
}
export function requestCohere(prompt: string, env = process.env) {
  return requestHttp(buildCohereRequest(prompt, env.COHERE_API_KEY || "", env.COHERE_MODEL || undefined));
}
