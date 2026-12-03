/** Native, credential-safe transport for Discord, Slack and GroupMe bot API calls. */
import { HttpClientError, requestHttp, type HttpResult } from "./http-client";

export class BotRequestError extends Error {
  constructor(message: string, public readonly status?: number) {
    super(message);
    this.name = "BotRequestError";
  }
}

export type BotApiRequest = {
  method: "GET" | "POST";
  url: string;
  headers: Record<string, string>;
  body?: string;
};

export function buildDiscordBotGet(parts: string[], token: string): BotApiRequest {
  if (!token) throw new BotRequestError("DISCORD_BOT_TOKEN is required");
  if (parts.length < 1 || parts.length > 10 ||
      parts.some(part => part === "." || part === ".." ||
        !/^[A-Za-z0-9@._-]{1,80}$/.test(part))) {
    throw new BotRequestError("Invalid Discord API path");
  }
  return {
    method: "GET",
    url: "https://discord.com/api/v10/" + parts.join("/"),
    headers: {
      authorization: "Bot " + token,
      accept: "application/json",
    },
  };
}

export function buildDiscordChannelPost(
  channelId: string, message: string, token: string,
): BotApiRequest {
  if (!token) throw new BotRequestError("DISCORD_BOT_TOKEN is required");
  if (!/^[0-9]{1,20}$/.test(channelId)) {
    throw new BotRequestError("Invalid Discord channel identifier");
  }
  if (!message || message.length > 2000) {
    throw new BotRequestError("Discord message must be 1-2000 characters");
  }
  return {
    method: "POST",
    url: "https://discord.com/api/v10/channels/" + channelId + "/messages",
    headers: {
      authorization: "Bot " + token,
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({ content: message }),
  };
}

export function buildSlackBotPost(
  method: string, text: string, token: string, channel?: string,
): BotApiRequest {
  if (!token) throw new BotRequestError("SLACK_BOT_TOKEN is required");
  if (!/^[A-Za-z][A-Za-z0-9_.]{1,79}$/.test(method) || method.includes("..")) {
    throw new BotRequestError("Invalid Slack API method");
  }
  if (channel && !/^[A-Za-z0-9#_-]{1,80}$/.test(channel)) {
    throw new BotRequestError("Invalid Slack channel");
  }
  return {
    method: "POST",
    url: "https://slack.com/api/" + method,
    headers: {
      authorization: "Bearer " + token,
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({ text, ...(channel ? { channel } : {}) }),
  };
}

/** GroupMe bot credentials belong in the JSON payload, never a shell command. */
export function buildGroupMePost(message: string, botId: string): BotApiRequest {
  if (!botId.trim()) throw new BotRequestError("GROUPME_BOT_ID is required");
  if (!message.trim()) throw new BotRequestError("GroupMe message is required");
  return {
    method: "POST",
    url: "https://api.groupme.com/v3/bots/post",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ bot_id: botId, text: message }),
  };
}

/** Do not log API response bodies or credential-bearing request details on errors. */
export async function requestBotApi(req: BotApiRequest, provider: "discord" | "slack" | "groupme"):
  Promise<HttpResult> {
  let response: HttpResult;
  try {
    response = await requestHttp({ ...req, maxBytes: 256 * 1024 });
  } catch (error) {
    throw new BotRequestError(error instanceof HttpClientError
      ? "Bot API request failed (network or timeout)" : "Bot API request failed");
  }
  if (response.status < 200 || response.status >= 300) {
    throw new BotRequestError("Bot API request rejected (HTTP " + response.status + ")", response.status);
  }
  if (provider === "slack") {
    let data: unknown;
    try { data = JSON.parse(response.text); }
    catch { throw new BotRequestError("Invalid Slack API response"); }
    if (!data || typeof data !== "object" || !("ok" in data) || data.ok !== true) {
      throw new BotRequestError("Slack API returned an unsuccessful response", response.status);
    }
  }
  return response;
}
