import { expect, test } from "bun:test";
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  generatePassword, parsePasswordLength, PasswordGenerationError,
  MIN_PASSWORD_LENGTH, MAX_PASSWORD_LENGTH,
} from "./password-generator";

test("password length validation is strict and defaults to 16 symbols", () => {
  expect(parsePasswordLength(undefined)).toBe(16);
  expect(parsePasswordLength("12")).toBe(MIN_PASSWORD_LENGTH);
  expect(parsePasswordLength("256")).toBe(MAX_PASSWORD_LENGTH);
  expect(parsePasswordLength("32")).toBe(32);
  for (const value of [
    "", "0", "4", "11", "-16", "257", "4096", "1e2", "12.0",
    "16;touch", "16$(touch)", "16foo", " 16", "16 ", "01", "00016",
    "NaN", "Infinity",
  ]) {
    expect(() => parsePasswordLength(value)).toThrow(PasswordGenerationError);
  }
});

test("password generation uses exact-length URL-safe alphabet and variable entropy", () => {
  const generated = new Set<string>();
  for (const length of [12, 16, 24, 64, 256]) {
    const pwd = generatePassword(length);
    expect(pwd.length).toBe(length);
    expect(pwd).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(pwd).not.toContain("\n");
  }
  for (let i = 0; i < 32; i++) generated.add(generatePassword());
  expect(generated.size).toBe(32);
  expect(() => generatePassword(1)).toThrow(PasswordGenerationError);
  expect(() => generatePassword(257)).toThrow(PasswordGenerationError);
  expect(() => generatePassword(Number.NaN)).toThrow(PasswordGenerationError);
  expect(() => generatePassword(16.5)).toThrow(PasswordGenerationError);
});

async function runCli(args: string[], cwd: string) {
  const child = spawn(process.execPath, [
    "run", join(import.meta.dir, "index.ts"), ...args,
  ], {
    cwd,
    env: { ...process.env, HOME: cwd, NO_COLOR: "1" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  child.stdout.on("data", data => output += data.toString("utf8"));
  child.stderr.on("data", data => output += data.toString("utf8"));
  const exit = await new Promise<number | null>((resolve, reject) => {
    child.once("error", reject);
    child.once("close", resolve);
  });
  return { exit, output };
}

test("passgen/password CLI aliases generate safe passwords and reject hostile lengths", async () => {
  const cwd = mkdtempSync(join(tmpdir(), "devmate-password-"));
  try {
    for (const [alias, size] of [["passgen", "16"], ["password", "24"]] as const) {
      const result = await runCli([alias, size], cwd);
      expect(result.exit).toBe(0);
      expect(result.output.trim()).toMatch(new RegExp("^[A-Za-z0-9_-]{" + size + "}$"));
    }
    const invalid = await runCli(["password", "16;touch"], cwd);
    expect(invalid.exit).toBe(0);
    expect(invalid.output).toContain("Password length must be an integer");
    expect(existsSync(join(cwd, "sentinel"))).toBe(false);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}, 60_000);

test("password CLI handler has no shell or non-cryptographic randomness fallback", () => {
  const index = readFileSync(join(import.meta.dir, "index.ts"), "utf8");
  const code = index.split('case "passgen": case "password":')[1]
    ?.split('case "timestamp":')[0];
  expect(code).toBeDefined();
  expect(code).toContain("generatePassword(");
  expect(code).not.toContain("execSync");
  expect(code).not.toContain("openssl");
  expect(code).not.toContain("Math.random");
});
