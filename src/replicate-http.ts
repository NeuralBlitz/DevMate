import { HttpClientError, requestHttp } from "./http-client";

export function buildReplicateRequest(version: string, prompt: string, token: string) {
  if (!token.trim()) throw new HttpClientError("REPLICATE_API_TOKEN is required");
  const id = /^[a-f0-9]{64}$/i.test(version);
  const named = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+(?::[a-f0-9]{64})?$/i.test(version);
  if ((!id && !named) || version.length > 200) throw new HttpClientError("Invalid Replicate model or version");
  if (!prompt.trim()) throw new HttpClientError("Replicate prompt is required");
  return { method: "POST", url: "https://api.replicate.com/v1/predictions",
    headers: { authorization: "Bearer " + token, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ version, input: { prompt } }) };
}
export function requestReplicate(version: string, prompt: string, token: string) {
  return requestHttp(buildReplicateRequest(version, prompt, token));
}
