import { expect, test } from "bun:test";
import { parseCommand, parseArgvCommand } from "./command-parser";

test("normalizes command names while preserving argument tokens", () => {
  expect(parseCommand("  GiT    status  --short  ")).toEqual({
    resolved: "GiT    status  --short",
    cmd: "git",
    args: ["status", "--short"],
  });
});

test("empty command is safely represented", () => {
  expect(parseCommand(" \t ")).toEqual({ resolved: "", cmd: "", args: [] });
});

test("applies built-in and custom aliases before tokenization", () => {
  expect(parseCommand("GS -sb")).toEqual({
    resolved: "git status -sb",
    cmd: "git",
    args: ["status", "-sb"],
  });
  expect(parseCommand("gs --porcelain", { gs: "git status --short" })).toEqual({
    resolved: "git status --short --porcelain",
    cmd: "git",
    args: ["status", "--short", "--porcelain"],
  });
});

test("does not expand inherited properties or invalid alias values", () => {
  expect(parseCommand("constructor")).toEqual({
    resolved: "constructor", cmd: "constructor", args: [],
  });
  expect(parseCommand("gs -sb", { gs: null })).toEqual({
    resolved: "gs -sb", cmd: "gs", args: ["-sb"],
  });
});

test("preserves the legacy whitespace-only treatment of quoted strings", () => {
  expect(parseCommand('gcm "hello world"')).toEqual({
    resolved: 'git commit -m "hello world"',
    cmd: "git",
    args: ["commit", "-m", '"hello', 'world"'],
  });
});


test("noninteractive argv parsing preserves whitespace and special characters", () => {
  const url = "https://example.com/files?search=$(touch sentinel) ✨";
  const filename = "literal output $(touch sentinel).txt";
  expect(parseArgvCommand(["download", url, filename])).toEqual({
    resolved: "download " + url + " " + filename,
    cmd: "download",
    args: [url, filename],
  });
  expect(parseArgvCommand(["api", "POST", "https://example.com/api",
    '{"text":"hello world ✨"}'])).toMatchObject({
    cmd: "api", args: ["POST", "https://example.com/api", '{"text":"hello world ✨"}'],
  });
  expect(parseArgvCommand([""])).toEqual({ resolved: "", cmd: "", args: [] });
});

test("noninteractive aliases expand only prefix while preserving literal argv entries", () => {
  expect(parseArgvCommand(["gcm", "fix issue with spaces"])).toEqual({
    resolved: "git commit -m fix issue with spaces",
    cmd: "git",
    args: ["commit", "-m", "fix issue with spaces"],
  });
  expect(parseArgvCommand(["gs", "--porcelain", "quoted 'literal' arg"], {
    gs: "git status --short",
  })).toMatchObject({
    cmd: "git",
    args: ["status", "--short", "--porcelain", "quoted 'literal' arg"],
  });
  expect(parseArgvCommand(["constructor", "literal parameter"])).toMatchObject({
    cmd: "constructor",
    args: ["literal parameter"],
  });
  expect(parseArgvCommand(["gs", "a b"], { gs: null })).toMatchObject({
    cmd: "gs",
    args: ["a b"],
  });
});

test("interactive parser retains legacy whitespace splitting independently", () => {
  expect(parseCommand("download url filename with spaces").args).toEqual([
    "url", "filename", "with", "spaces",
  ]);
});

test("alias values cannot produce an empty command or leading empty argv token", () => {
  expect(parseArgvCommand(["gs", "x"], { gs: "  git status  " }).args).toEqual(["status", "x"]);
  expect(parseArgvCommand(["gs", "x"], { gs: "  " }).cmd).toBe("gs");
  expect(parseCommand("gs x", { gs: "  git status " }).cmd).toBe("git");
});
