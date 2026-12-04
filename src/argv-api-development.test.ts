import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { externalInvocation } from "./external-command";
const prefixes = ["postman","insomnia","hoppscotch","wscat","grpc","grpcurl","graphql","apollo","urql","graphql-yoga","mercurius","http-server","serve","live-server","npx http-server","npx serve"];
test("API development and GraphQL tooling forwards literal argv", () => {
  const source = readFileSync(join(import.meta.dir, "index.ts"), "utf8");
  const args = ["value with spaces", "literal 'quote'", "$(printf sentinel)", "", "--flag"];
  for (const prefix of prefixes) {
    const [exe, ...fixed] = prefix.split(" ");
    expect(externalInvocation(exe, [...fixed, ...args])).toEqual({ executable: exe, argv: [...fixed, ...args] });
    expect(source).not.toContain("execSync(\u0060" + prefix + " \u0024{args.join(\u0022 \u0022)}\u0060");
    expect(source).toContain("runExternalCommand(" + JSON.stringify(exe) + ", " + (fixed.length ? "[" + fixed.map(v => JSON.stringify(v)).join(", ") + ", ...args]" : "args") + ")");
  }
});
