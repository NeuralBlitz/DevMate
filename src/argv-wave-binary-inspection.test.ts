import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { externalInvocation } from "./external-command";
const prefixes = ["objdump","readelf","nm","ldd"];
test("binary-inspection forwards arguments literally", () => {
  const source = readFileSync(join(import.meta.dir, "index.ts"), "utf8");
  const args = ["with spaces", "", "literal 'quote'", "$(printf sentinel)"];
  for (const prefix of prefixes) {
    const [exe, ...fixed] = prefix.split(" ");
    expect(externalInvocation(exe, [...fixed, ...args])).toEqual({ executable: exe, argv: [...fixed, ...args] });
    expect(source).not.toContain("execSync(\u0060" + prefix + " \u0024{args.join(\u0022 \u0022)}\u0060");
    expect(source).toContain("runExternalCommand(" + JSON.stringify(exe) + ", " + (fixed.length ? "[" + fixed.map(x => JSON.stringify(x)).join(", ") + ", ...args]" : "args") + ")");
  }
});
