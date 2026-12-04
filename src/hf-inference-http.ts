import { HttpClientError, requestHttp } from "./http-client";

export function buildHfInferenceRequest(model: string, prompt: string, token: string) {
  if (!token.trim()) throw new HttpClientError("HF_TOKEN or HF_INFERENCE_TOKEN is required");
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,95}\/[A-Za-z0-9][A-Za-z0-9._-]{0,95}$/.test(model)) throw new HttpClientError("Invalid Hugging Face model identifier");
  if (!prompt.trim()) throw new HttpClientError("Hugging Face input is required");
  return { method: "POST", url: "https://router.huggingface.co/hf-inference/models/" + model,
    headers: { authorization: "Bearer " + token, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ inputs: prompt }) };
}
export function requestHfInference(model: string, prompt: string, token: string) {
  return requestHttp(buildHfInferenceRequest(model, prompt, token));
}
