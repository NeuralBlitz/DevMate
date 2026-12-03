import { expect, test } from "bun:test";
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { writeConfigJson } from "./config-store";

test("private configuration replaces atomically and leaves no temporary files", () => {
  const dir = mkdtempSync(join(tmpdir(), "devmate-config-"));
  try {
    const file = join(dir, "config.json");
    writeConfigJson(file, { value: "old" });
    writeConfigJson(file, { value: "new ✨" });
    expect(JSON.parse(readFileSync(file, "utf8"))).toEqual({ value: "new ✨" });
    if (process.platform !== "win32") expect(statSync(file).mode & 0o777).toBe(0o600);
    expect(() => writeConfigJson(file, undefined)).toThrow(TypeError);
    expect(JSON.parse(readFileSync(file, "utf8"))).toEqual({ value: "new ✨" });
    expect(readdirSync(dir)).toEqual(["config.json"]);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
