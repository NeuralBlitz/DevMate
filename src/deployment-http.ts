/** Native requests for configurable Flowise and DataRobot deployments. */
import { HttpClientError, requestHttp } from "./http-client";

function deploymentBase(raw: string): string {
  let url: URL;
  try { url = new URL(raw); } catch { throw new HttpClientError("Invalid deployment URL"); }
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (!(url.protocol === "https:" || (url.protocol === "http:" && local)) ||
      !url.hostname || url.username || url.password || url.search || url.hash) {
    throw new HttpClientError("Deployment URL requires HTTPS or loopback HTTP without credentials, query or fragment");
  }
  return url.origin + url.pathname.replace(/\/+$/, "");
}

export function buildFlowiseRequest(base: string, flowId: string, question: string, key = "") {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(flowId)) throw new HttpClientError("Invalid Flowise flow identifier");
  if (!question.trim()) throw new HttpClientError("Flowise question is required");
  const headers: Record<string, string> = { accept: "application/json", "content-type": "application/json" };
  if (key) headers.authorization = "Bearer " + key;
  return { method: "POST", url: deploymentBase(base) + "/api/v1/prediction/" + flowId,
    headers, body: JSON.stringify({ question, streaming: false }) };
}

export function buildDataRobotRequest(base: string, key: string) {
  if (!key.trim()) throw new HttpClientError("DATAROBOT_KEY or DATAROBOT_API_TOKEN is required");
  const root = deploymentBase(base);
  const api = root.endsWith("/api/v2") ? root : root + "/api/v2";
  return { method: "GET", url: api + "/", headers: { authorization: "Bearer " + key, accept: "application/json" } };
}

export function requestFlowise(flowId: string, question: string, env = process.env) {
  return requestHttp(buildFlowiseRequest(env.FLOWISE_URL || "http://localhost:3000", flowId, question, env.FLOWISE_API_KEY || ""));
}

export function requestDataRobot(env = process.env) {
  return requestHttp(buildDataRobotRequest(env.DATAROBOT_URL || "https://app.datarobot.com", env.DATAROBOT_KEY || env.DATAROBOT_API_TOKEN || ""));
}
